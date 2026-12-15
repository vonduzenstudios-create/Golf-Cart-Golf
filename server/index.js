// Golf Cart Golf server: serves the built client and runs authoritative rooms over WebSocket.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { initPhysics } from '../shared/sim.js';
import { Match, decodeInput } from '../shared/match.js';
import { TICK_RATE, SNAPSHOT_EVERY, RULES } from '../shared/constants.js';
import { WEATHER_CHOICES } from '../shared/weather.js';
import { cleanLighting } from '../shared/lighting.js';
import { COURSE_SETS, courseSetById } from '../shared/courses/index.js';

const PORT = Number(process.env.PORT) || 3000;
const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.map': 'application/json' };

// The cart thread ships a dependency-free sanitizer; fall back to a strict generic one until it lands.
let sanitizeCart = (c) => {
  const out = {};
  if (!c || typeof c !== 'object') return out;
  for (const [k, v] of Object.entries(c).slice(0, 32)) {
    if (typeof k !== 'string' || k.length > 24) continue;
    if (typeof v === 'string' && v.length <= 32) out[k] = v;
    else if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
    else if (typeof v === 'boolean') out[k] = v;
  }
  return out;
};
try {
  const mod = await import('../src/cart/config.js');
  if (typeof mod.sanitizeCartConfig === 'function') sanitizeCart = mod.sanitizeCartConfig;
} catch { /* module not present yet */ }

await initPhysics();

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/healthz') { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ ok: true, rooms: rooms.size })); return; }
  let file = path.normalize(path.join(DIST, decodeURIComponent(url.pathname)));
  if (!file.startsWith(DIST)) { res.writeHead(403); res.end(); return; }
  fs.stat(file, (err, st) => {
    if (err || st.isDirectory()) file = path.join(DIST, 'index.html');
    fs.readFile(file, (e2, data) => {
      if (e2) { res.writeHead(404, { 'content-type': 'text/plain' }); res.end('Golf Cart Golf server is running. Build the client with "npm run build" to serve it from here.'); return; }
      const ext = path.extname(file);
      res.writeHead(200, { 'content-type': MIME[ext] || 'application/octet-stream', 'cache-control': file.includes(`${path.sep}assets${path.sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache' });
      res.end(data);
    });
  });
});

const rooms = new Map();
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
function newCode() {
  for (;;) {
    let c = '';
    for (let i = 0; i < 4; i++) c += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    if (!rooms.has(c)) return c;
  }
}
const cleanName = (n) => (String(n || '').replace(/[^\p{L}\p{N} _\-.!]/gu, '').trim().slice(0, 14)) || 'Golfer';
const send = (ws, msg) => { if (ws.readyState === 1) ws.send(typeof msg === 'string' ? msg : JSON.stringify(msg)); };

let nextId = 1;

// Lobby browser: sockets on the Join screen subscribe with {t:'rooms'} and get the list of open rooms,
// pushed again whenever it changes. Only rooms that can be joined right now are listed: public, still
// waiting to start, and not full.
const browsers = new Set();
let listTimer = null;
function openRooms() {
  const list = [];
  for (const r of rooms.values()) {
    if (r.private || r.state !== 'lobby' || r.clients.size >= RULES.maxPlayers) continue;
    let hostName = 'Golfer';
    for (const p of r.clients.values()) if (p.id === r.host) hostName = p.name;
    list.push({ code: r.code, host: hostName, mode: r.mode, course: r.course, n: r.clients.size, max: RULES.maxPlayers, state: 'waiting' });
    if (list.length >= 50) break;
  }
  return JSON.stringify({ t: 'rooms', rooms: list });
}
function roomsChanged() {
  if (listTimer || !browsers.size) return;
  listTimer = setTimeout(() => {
    listTimer = null;
    if (!browsers.size) return;
    const s = openRooms();
    for (const ws of browsers) send(ws, s);
  }, 100);
}

class Room {
  constructor(code) {
    this.code = code;
    this.clients = new Map(); // ws -> player
    this.mode = 'classic';
    this.course = COURSE_SETS[0].id; // which set of holes the room plays
    this.weather = 'auto'; // host's pick: the hole's own weather, random, or one kind for the round
    this.lighting = 'day'; // host's pick: day or night (visual only)
    this.private = false;
    this.state = 'lobby';
    this.match = null;
    this.host = null;
    this.timer = null;
    this.holeMsg = null;
  }

  broadcast(msg) {
    if (msg.t === 'room') roomsChanged();
    const s = JSON.stringify(msg);
    for (const ws of this.clients.keys()) send(ws, s);
  }

  info() {
    return { t: 'room', code: this.code, host: this.host, mode: this.mode, course: this.course, weather: this.weather, lighting: this.lighting, private: this.private, state: this.state, players: [...this.clients.values()].map((p) => ({ id: p.id, name: p.name, slot: p.slot, cart: p.cart })) };
  }

  join(ws, name, cart) {
    if (this.clients.size >= RULES.maxPlayers) return send(ws, { t: 'err', msg: 'That room is full.' });
    if (this.state !== 'lobby') return send(ws, { t: 'err', msg: 'That game has already started. Ask them for a new round.' });
    const used = new Set([...this.clients.values()].map((p) => p.slot));
    let slot = 0;
    while (used.has(slot)) slot++;
    const player = { id: 'p' + nextId++, name: cleanName(name), cart: sanitizeCart(cart), slot, queue: [], input: null, ack: 0 };
    this.clients.set(ws, player);
    browsers.delete(ws);
    ws.room = this;
    if (!this.host) this.host = player.id;
    send(ws, { t: 'you', id: player.id });
    this.broadcast(this.info());
  }

  leave(ws) {
    const p = this.clients.get(ws);
    if (!p) return;
    this.clients.delete(ws);
    ws.room = null;
    if (this.match) this.match.removePlayer(p.id);
    if (!this.clients.size) { this.stop(); rooms.delete(this.code); roomsChanged(); return; }
    if (this.host === p.id) this.host = this.clients.values().next().value.id;
    this.broadcast(this.info());
  }

  start() {
    if (this.state !== 'lobby') return;
    this.state = 'playing';
    for (const p of this.clients.values()) { p.queue.length = 0; p.input = null; }
    this.match = new Match({
      mode: this.clients.size === 1 && this.mode !== 'chaos' ? 'solo' : this.mode,
      players: [...this.clients.values()].map((p) => ({ id: p.id, slot: p.slot })),
      weather: this.weather,
      lighting: this.lighting,
      holes: courseSetById(this.course).holes,
      emit: (msg) => { if (msg.t === 'hole') this.holeMsg = msg; this.broadcast(msg); },
    });
    this.broadcast(this.info());
    this.match.start();
    let last = performance.now(), acc = 0;
    const step = 1000 / TICK_RATE;
    this.timer = setInterval(() => {
      const now = performance.now();
      acc = Math.min(acc + now - last, 250);
      last = now;
      while (acc >= step) { acc -= step; this.tick(); }
    }, 8);
  }

  tick() {
    const m = this.match;
    if (!m) return;
    if (m.over) { this.endMatch(); return; }
    for (const p of this.clients.values()) {
      if (p.queue.length > 14) p.queue.splice(0, p.queue.length - 4);
      const next = p.queue.shift();
      if (next) { p.input = next.i; p.ack = next.s; }
      if (p.input) m.game.setInput(p.id, p.input);
    }
    m.step();
    if (m.game && m.game.tick % SNAPSHOT_EVERY === 0) {
      const body = JSON.stringify(m.game.serialize());
      for (const [ws, p] of this.clients) send(ws, `{"t":"s","a":${p.ack},"s":${body}}`);
    }
  }

  endMatch() {
    this.stop();
    this.state = 'lobby';
    this.broadcast(this.info());
  }

  stop() {
    clearInterval(this.timer);
    this.timer = null;
    if (this.match && this.match.game) this.match.game.free();
    this.match = null;
  }
}

// permessage-deflate shrinks the JSON snapshots about 2x. The default threshold (1 KB) would skip them, so compress from 256 bytes.
const wss = new WebSocketServer({
  server, path: '/ws', maxPayload: 16 * 1024,
  perMessageDeflate: { threshold: 256, zlibDeflateOptions: { level: 1 } },
});
wss.on('connection', (ws) => {
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', (raw) => {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    const room = ws.room;
    const me = room && room.clients.get(ws);
    switch (m.t) {
      case 'create': {
        if (room) room.leave(ws);
        const r = new Room(newCode());
        if (m.mode === 'chaos' || m.mode === 'together') r.mode = m.mode;
        if (WEATHER_CHOICES.includes(m.weather)) r.weather = m.weather;
        r.lighting = cleanLighting(m.lighting);
        if (COURSE_SETS.some((s) => s.id === m.course)) r.course = m.course;
        if (m.private === true) r.private = true;
        rooms.set(r.code, r);
        r.join(ws, m.name, m.cart);
        break;
      }
      case 'join': {
        if (room) room.leave(ws);
        const r = rooms.get(String(m.code || '').toUpperCase().trim());
        if (!r) return send(ws, { t: 'err', msg: 'No room with that code. Check the code and try again.' });
        r.join(ws, m.name, m.cart);
        break;
      }
      case 'mode':
        if (me && room.host === me.id && room.state === 'lobby' && (m.mode === 'classic' || m.mode === 'chaos' || m.mode === 'together')) { room.mode = m.mode; room.broadcast(room.info()); }
        break;
      case 'course':
        if (me && room.host === me.id && room.state === 'lobby' && COURSE_SETS.some((s) => s.id === m.course)) { room.course = m.course; room.broadcast(room.info()); }
        break;
      case 'weather':
        if (me && room.host === me.id && room.state === 'lobby' && WEATHER_CHOICES.includes(m.weather)) { room.weather = m.weather; room.broadcast(room.info()); }
        break;
      case 'lighting':
        if (me && room.host === me.id && room.state === 'lobby') { room.lighting = cleanLighting(m.lighting); room.broadcast(room.info()); }
        break;
      case 'private':
        if (me && room.host === me.id) { room.private = m.on === true; room.broadcast(room.info()); }
        break;
      case 'rooms':
        if (!room) { browsers.add(ws); send(ws, openRooms()); }
        break;
      case 'cart':
        if (me && room.state === 'lobby') { me.cart = sanitizeCart(m.cart); if (m.name) me.name = cleanName(m.name); room.broadcast(room.info()); }
        break;
      case 'start':
        if (me && room.host === me.id) room.start();
        break;
      case 'in':
        if (me && room.state === 'playing' && Array.isArray(m.i) && Number.isInteger(m.s)) me.queue.push({ s: m.s, i: decodeInput(m.i) });
        break;
      case 'leave':
        if (room) room.leave(ws);
        break;
      case 'ping':
        send(ws, { t: 'pong', c: m.c });
        break;
    }
  });
  ws.on('close', () => { browsers.delete(ws); if (ws.room) ws.room.leave(ws); });
  ws.on('error', () => {});
});
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false;
    ws.ping();
  }
}, 15000);

server.listen(PORT, () => console.log(`Golf Cart Golf server listening on :${PORT}`));
