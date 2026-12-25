// A session feeds the renderer with a Game to draw. LocalSession runs the real thing in the browser
// (solo play). NetSession predicts ahead of the server and rolls back to each snapshot it receives.
import { Game } from '../../shared/sim.js';
import { Match, encodeInput } from '../../shared/match.js';
import { courseById } from '../../shared/courses/index.js';
import { DT } from '../../shared/constants.js';

const ZERO = { throttle: 0, steer: 0, pitch: 0, roll: 0, jump: false, boost: false, brake: false, horn: false, reset: false, lineup: false };

/** Game server address: ?server= override, then the build-time VITE_SERVER_URL, then the page's own host. */
export function serverUrl() {
  let u = new URLSearchParams(location.search).get('server') || import.meta.env.VITE_SERVER_URL || '';
  if (!u) return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
  u = u.trim().replace(/^http/, 'ws');
  if (!/^wss?:\/\//.test(u)) u = 'wss://' + u;
  const parsed = new URL(u);
  if (parsed.pathname === '/' || parsed.pathname === '') parsed.pathname = '/ws';
  return parsed.toString();
}

/**
 * Watches the server's list of open rooms for the Join screen. Calls onList(rooms) on every change and
 * onStatus('connecting' | 'live' | 'offline'). Keeps retrying until the returned stop() is called.
 */
export function watchRooms(onList, onStatus = () => {}) {
  let ws = null, retry = null, stopped = false;
  const open = () => {
    if (stopped) return;
    onStatus('connecting');
    try { ws = new WebSocket(serverUrl()); } catch { onStatus('offline'); return; }
    const mine = ws;
    mine.onopen = () => mine.send('{"t":"rooms"}');
    mine.onmessage = (ev) => {
      if (stopped) return;
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (m.t === 'rooms' && Array.isArray(m.rooms)) { onStatus('live'); onList(m.rooms); }
    };
    mine.onclose = () => { if (stopped || ws !== mine) return; onStatus('offline'); retry = setTimeout(open, 4000); };
    mine.onerror = () => {};
  };
  open();
  return () => { stopped = true; clearTimeout(retry); if (ws) { ws.onclose = null; ws.close(); } };
}

class Base {
  constructor() { this.handlers = {}; this.acc = 0; this.game = null; this.players = []; this.myId = null; this.card = {}; }
  on(type, fn) { (this.handlers[type] ||= []).push(fn); return this; }
  fire(type, arg) { for (const fn of this.handlers[type] || []) fn(arg); }
  get alpha() { return this.acc / DT; }
}

export class LocalSession extends Base {
  constructor({ holes, name, cart, weather, lighting }) {
    super();
    this.myId = 'me';
    this.online = false;
    this.players = [{ id: 'me', name, slot: 1, cart }];
    this.match = new Match({ mode: 'solo', players: [{ id: 'me', slot: 1 }], holes, weather, lighting, emit: (m) => this.onMsg(m) });
  }
  start() { this.match.start(); }
  onMsg(m) {
    if (m.card) this.card = m.card;
    if (m.t === 'hole') { this.game = this.match.game; this.fire('hole', m); }
    else if (m.t === 'ev') for (const e of m.e) this.fire('event', e);
    else this.fire(m.t, m);
  }
  update(dt, input) {
    this.acc = Math.min(this.acc + dt, 0.25);
    while (this.acc >= DT) {
      this.acc -= DT;
      if (this.match.over) return;
      this.match.game.setInput('me', input);
      this.match.step();
      this.game = this.match.game;
      this.fire('tick');
    }
  }
  close() { if (this.match.game) this.match.game.free(); this.match.over = true; }
}

export class NetSession extends Base {
  constructor() {
    super();
    this.online = true;
    this.room = null;
    this.seq = 0;
    this.pending = [];
    this.snap = null;
    this.lastTick = -1;
    this.localHitAt = 0;
    this.ws = null;
  }

  connect() {
    return new Promise((resolve, reject) => {
      const url = serverUrl();
      const ws = (this.ws = new WebSocket(url));
      const timer = setTimeout(() => reject(new Error('timeout')), 70000);
      ws.onopen = () => { clearTimeout(timer); resolve(); };
      ws.onerror = () => { clearTimeout(timer); reject(new Error('connect')); };
      ws.onclose = () => { this.fire('closed'); };
      ws.onmessage = (ev) => this.onMsg(JSON.parse(ev.data));
    });
  }
  send(m) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); }
  close() { if (this.ws) { this.ws.onclose = null; this.ws.close(); } if (this.game) { this.game.free(); this.game = null; } }

  onMsg(m) {
    switch (m.t) {
      case 'you': this.myId = m.id; break;
      case 'room':
        this.room = m;
        this.players = m.players;
        if (this.game) for (const id of [...this.game.players.keys()]) if (!m.players.some((p) => p.id === id)) this.game.removePlayer(id);
        if (m.state === 'lobby' && this.game) { this.game.free(); this.game = null; }
        this.fire('room', m);
        break;
      case 'hole': {
        if (this.game) this.game.free();
        this.game = new Game(courseById(m.course), { mode: m.mode, authoritative: false, weather: m.wx });
        for (const p of this.players) this.game.addPlayer(p.id, p.slot);
        this.pending.length = 0; this.snap = null; this.lastTick = -1;
        this.card = m.card;
        this.fire('hole', m);
        break;
      }
      case 's':
        if (this.game && m.s.k > this.lastTick) this.snap = m;
        break;
      case 'ev':
        for (const e of m.e) {
          // Our own cart's moment-to-moment events were already played from the prediction.
          if (e.id === this.myId && (e.t === 'jump' || e.t === 'flip' || e.t === 'land' || e.t === 'lineup')) continue;
          if (e.t === 'hit' && e.id === this.myId && performance.now() - this.localHitAt < 700) { this.fire('event', { ...e, quiet: true }); continue; }
          this.fire('event', e);
        }
        break;
      case 'holeEnd': case 'matchEnd':
        this.card = m.card;
        this.fire(m.t, m);
        break;
      case 'err': this.fire('error', m.msg); break;
    }
  }

  update(dt, input) {
    const g = this.game;
    if (!g) return;
    if (this.snap) {
      const m = this.snap;
      this.snap = null;
      this.lastTick = m.s.k;
      g.applyState(m.s);
      while (this.pending.length && this.pending[0].s <= m.a) this.pending.shift();
      for (const p of g.players.values()) if (p.id !== this.myId) g.setInput(p.id, p.cart.netInput || ZERO);
      for (const pin of this.pending) { g.setInput(this.myId, pin.i); g.step(); }
      g.events.length = 0;
      this.fire('corrected');
    }
    this.acc = Math.min(this.acc + dt, 0.25);
    while (this.acc >= DT) {
      this.acc -= DT;
      const inp = { ...input };
      this.seq++;
      this.send({ t: 'in', s: this.seq, i: encodeInput(inp) });
      this.pending.push({ s: this.seq, i: inp });
      if (this.pending.length > 90) this.pending.shift();
      g.setInput(this.myId, inp);
      g.step();
      for (const e of g.events) {
        if (e.id !== this.myId) continue;
        if (e.t === 'hit') { this.localHitAt = performance.now(); this.fire('event', { ...e, predicted: true }); }
        else if (e.t === 'jump' || e.t === 'flip' || e.t === 'land' || e.t === 'lineup') this.fire('event', e);
      }
      g.events.length = 0;
      this.fire('tick');
    }
  }
}
