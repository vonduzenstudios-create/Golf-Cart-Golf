// DOM user interface: menus, lobby, HUD, scorecards.
import { COURSES, COURSE_SETS, courseSetById } from '../../shared/courses/index.js';
import { WORLD_SIZE, worldOfCourse } from '../../shared/worlds/index.js';
import { PLAYER_COLORS, RULES } from '../../shared/constants.js';
import { customizerMod, sound } from '../optional.js';
import { WEATHER_CHOICES, choiceName, cleanChoice } from '../../shared/weather.js';
import { LIGHTING_CHOICES, LIGHTING_NAMES, cleanLighting } from '../../shared/lighting.js';
import { BAND_CHOICES, getCel, setCel, resetCel, celRange } from '../gfx/cel.js';

/** How much of a world's cart set the player has earned, for its card in the picker. */
const cartSetLine = (world) => {
  const p = customizerMod?.setProgress?.(world);
  return p ? `<em>🔓 Cart set: ${p.items.filter((i) => i.unlocked).length} of ${p.items.length}</em>` : '';
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const SWATCH = { green: 'linear-gradient(#bfe6ff 45%, #6ec24f 45%)', sky: 'linear-gradient(#9fd6ff 55%, #fff 55% 62%, #78cc55 62%)', christmas: 'linear-gradient(#2b3f7a 45%, #f2f7ff 45%)',
  parkland: 'linear-gradient(#c4e8ff 45%, #70c651 45% 70%, #4b9a40 70%)', autumn: 'linear-gradient(#d8e6f0 45%, #e9742b 45% 60%, #86c052 60%)', dusk: 'linear-gradient(#f2a66b 45%, #3aaee4 45% 60%, #78bf52 60%)',
  pirate: 'linear-gradient(#a6e4ff 45%, #3ccf9a 45% 60%, #f6e2a8 60%)',
  haunted: 'linear-gradient(#3a2460 45%, #f07c1e 45% 55%, #6b4ea0 55%)',
  space: 'linear-gradient(#140a33 50%, #29f3ff 50% 55%, #3a2c8f 55% 92%, #ff3df2 92%)',
  putt: 'linear-gradient(#aee0ff 40%, #2e9fd8 40% 55%, #2fae58 55% 80%, #c4553f 80%)' };

// A world still being built says how many of its five holes are ready.
const holeCount = (s) => (s.world && s.holes.length < WORLD_SIZE ? `${s.holes.length} of ${WORLD_SIZE} holes` : `${s.holes.length} holes`);
const parOf = (s) => s.holes.reduce((a, i) => a + COURSES[i].par, 0);

const WX_ICON = { clear: '☀️', rain: '🌧️', snow: '❄️', wind: '💨', fog: '🌫️' };
const MODE_NAME = { classic: 'Classic', together: 'Together', chaos: 'Chaos', solo: 'Solo' };
const MODE_BLURB = {
  classic: 'Classic: take turns, fewest strokes wins.',
  together: 'Together: classic stroke play, but everyone plays their own ball at the same time. No collisions.',
  chaos: 'Chaos: everyone at once, first ball in the hole wins.',
};
const weatherSelect = (value, disabled = false) => `<label class="field wxpick">Weather<select class="text" id="wx" ${disabled ? 'disabled' : ''}>${WEATHER_CHOICES.map((c) => `<option value="${c}" ${c === value ? 'selected' : ''}>${WX_ICON[c] ? WX_ICON[c] + ' ' : ''}${esc(choiceName(c))}</option>`).join('')}</select></label>`;

const LIGHT_ICON = { day: '☀️', night: '🌙' };
const lightingSelect = (value, disabled = false) => `<label class="field wxpick">Lighting<select class="text" id="lt" ${disabled ? 'disabled' : ''}>${LIGHTING_CHOICES.map((c) => `<option value="${c}" ${c === value ? 'selected' : ''}>${LIGHT_ICON[c]} ${esc(LIGHTING_NAMES[c])}</option>`).join('')}</select></label>`;

const CONTROLS = `
<table class="keys">
<tr><td><kbd>W</kbd> <kbd>S</kbd></td><td>Drive and reverse. In the air: tilt forward and back</td></tr>
<tr><td><kbd>A</kbd> <kbd>D</kbd></td><td>Steer. In the air: turn</td></tr>
<tr><td><kbd>Shift</kbd> or left click</td><td>Boost</td></tr>
<tr><td><kbd>Space</kbd> or right click</td><td>Jump. Press again in the air for a double jump, or with a direction for a flip</td></tr>
<tr><td><kbd>C</kbd></td><td>Drift on the ground. In the air: hold with <kbd>A</kbd> <kbd>D</kbd> to roll (or <kbd>Q</kbd> <kbd>E</kbd>)</td></tr>
<tr><td><kbd>G</kbd></td><td>Line up your shot: near your ball, swings your cart round behind it, facing the aim arrows. Needs room behind the ball</td></tr>
<tr><td><kbd>V</kbd></td><td>Camera on or off the ball, even mid-flight</td></tr>
<tr><td><kbd>X</kbd></td><td>Hold to look behind you</td></tr>
<tr><td><kbd>R</kbd></td><td>Reset your cart</td></tr>
<tr><td><kbd>H</kbd></td><td>Horn</td></tr>
<tr><td><kbd>Tab</kbd></td><td>Scorecard</td></tr>
<tr><td><kbd>Esc</kbd></td><td>Pause menu</td></tr>
</table>
<p class="muted">Gamepad: left stick steers, right trigger drives, left trigger reverses, right stick swings the camera, press right stick in to look behind you, A jumps, B or RB boosts, X or LB drifts and air rolls, Y toggles ball cam, D-pad left lines up your shot, Start pauses.</p>`;

export class UI {
  constructor(root, actions) {
    this.root = root;
    this.actions = actions;
    this.screen = null;
    this.hudEl = null;
    this.parByHole = [];
    this.name = localStorage.getItem('gcg.name') || '';
    this.lastHudKey = '';
  }

  clearScreen() { if (this.cleanup) { const c = this.cleanup; this.cleanup = null; c(); } if (this.screen) { this.screen.remove(); this.screen = null; } }
  show(node) { this.clearScreen(); this.screen = node; this.root.appendChild(node); const f = node.querySelector('[autofocus]') || node.querySelector('button'); if (f) f.focus({ preventScroll: true }); return node; }
  click(node, sel, fn) { for (const b of node.querySelectorAll(sel)) b.addEventListener('click', (e) => { sound.play('click'); fn(e, b); }); }
  getName() { return this.name.trim() || 'Golfer'; }

  // ------------------------------------------------------------ menus

  menu(message = '') {
    this.hideHud();
    const n = this.show(el(`
      <div class="screen">
        <div class="logo">GOLF <span>CART</span><br>GOLF</div>
        <div class="tag">Ram a giant golf ball with a golf cart. Get it in the hole.</div>
        <div class="err">${esc(message)}</div>
        <label class="field" style="color:#fff;text-shadow:0 2px 0 #1a1a22">Your name<input class="text" id="name" maxlength="14" placeholder="Golfer" value="${esc(this.name)}"></label>
        <div class="col">
          <button class="btn" data-a="solo" autofocus>Play solo</button>
          <button class="btn alt" data-a="online">Play online</button>
          <button class="btn plain" data-a="garage">Garage</button>
          <button class="btn plain" data-a="how">How to play</button>
          <button class="btn plain" data-a="gfx">Graphics</button>
        </div>
        ${sound.available ? `<div class="row" style="color:#fff;font-weight:800;text-shadow:0 2px 0 #1a1a22">Music <input type="range" id="vm" min="0" max="1" step="0.05" value="${sound.getVolume('music')}"> Sound <input type="range" id="vs" min="0" max="1" step="0.05" value="${sound.getVolume('sfx')}"></div>` : ''}
      </div>`));
    n.querySelector('#name').addEventListener('input', (e) => { this.name = e.target.value; localStorage.setItem('gcg.name', this.name); });
    n.querySelector('#vm')?.addEventListener('input', (e) => sound.setVolume('music', Number(e.target.value)));
    n.querySelector('#vs')?.addEventListener('input', (e) => sound.setVolume('sfx', Number(e.target.value)));
    this.click(n, '[data-a]', (e, b) => ({ solo: () => this.solo(), online: () => this.online(), garage: () => this.actions.garage(() => this.menu()), how: () => this.how(() => this.menu()), gfx: () => this.graphics(() => this.menu()) })[b.dataset.a]());
  }

  how(back) {
    const n = this.show(el(`
      <div class="screen"><div class="panel">
        <h2>How to play</h2>
        <p><b>Classic:</b> take turns. Drive into your ball to hit it; every ram is a stroke. Whoever is farthest from the hole goes next, once the ball has stopped. Fewest strokes wins.</p>
        <p><b>Chaos:</b> everyone drives at once. Carts and balls all collide. First ball in the hole wins the hole.</p>
        <p><b>Weather:</b> rain makes carts slide and balls skid on. Snow slows everything down. Wind carries balls in the air, so check the arrow. Fog hides the hole. Lakes are not out of bounds: your ball floats and you drive in after it.</p>
        <p>Hit the ball faster to send it farther. Boost into it for a monster drive, tap it gently to putt.</p>
        ${CONTROLS}
        <div class="row" style="margin-top:12px"><button class="btn" data-a="back" autofocus>Back</button></div>
      </div></div>`));
    this.click(n, '[data-a]', back);
  }

  /** Solo, step one: choose a world, or one of the other courses. */
  solo() {
    const last = localStorage.getItem('gcg.course');
    const card = (s) => `<button class="card world" data-c="${s.id}" ${s.id === last ? 'autofocus' : ''}><span class="swatch" style="background:${s.swatch}"><i>${s.icon}</i></span><b>${esc(s.name)}</b><em>${holeCount(s)} · par ${parOf(s)}</em>${s.world ? cartSetLine(s.id) : ''}<small>${esc(s.describe)}</small></button>`;
    const n = this.show(el(`
      <div class="screen"><div class="panel wide">
        <h2>Choose a world</h2>
        <div class="cards worlds">${COURSE_SETS.filter((s) => s.world).map(card).join('')}</div>
        <h3>Other courses</h3>
        <div class="cards worlds">${COURSE_SETS.filter((s) => !s.world).map(card).join('')}</div>
        <div class="row" style="margin-top:16px"><button class="btn plain" data-a="back">Back</button></div>
      </div></div>`));
    this.click(n, '[data-c]', (e, b) => { localStorage.setItem('gcg.course', b.dataset.c); this.soloHoles(b.dataset.c); });
    this.click(n, '[data-a]', () => this.menu());
  }

  /** Solo, step two: play the whole world, or one hole of it. */
  soloHoles(setId) {
    const set = courseSetById(setId);
    const n = this.show(el(`
      <div class="screen"><div class="panel">
        <h2>${set.icon} ${esc(set.name)}</h2>
        <p>${esc(set.describe)}${set.holes.length > 1 ? ' Play the round, or pick a hole.' : ''}</p>
        <div class="row" style="margin:14px 0"><button class="btn" data-h="all" autofocus>${set.holes.length > 1 ? `Play all ${set.holes.length} holes` : 'Play'} (par ${parOf(set)})</button></div>
        <div class="cards">${set.holes.map((i, k) => { const c = COURSES[i]; return `<button class="card" data-h="${i}"><div class="swatch" style="background:${SWATCH[c.theme] || c.look?.swatch || set.swatch}"></div><b>${set.holes.length > 1 ? `${k + 1}. ` : ''}${esc(c.name)}</b>Par ${c.par}${c.length ? ` · ${c.length} m` : ''}<small>${esc(c.describe || '')}</small></button>`; }).join('')}</div>
        <div class="row" style="margin-top:14px">${weatherSelect(cleanChoice(localStorage.getItem('gcg.weather')))}${lightingSelect(cleanLighting(localStorage.getItem('gcg.lighting')))}</div>
        <div class="row" style="margin-top:16px"><button class="btn plain" data-h="back">Back to worlds</button></div>
      </div></div>`));
    const pick = n.querySelector('#wx');
    pick.addEventListener('change', () => localStorage.setItem('gcg.weather', pick.value));
    const lt = n.querySelector('#lt');
    lt.addEventListener('change', () => localStorage.setItem('gcg.lighting', lt.value));
    this.click(n, '[data-h]', (e, b) => {
      const h = b.dataset.h;
      if (h === 'back') this.solo();
      else this.actions.solo(h === 'all' ? set.holes : [Number(h)], pick.value, lt.value);
    });
  }

  online(message = '') {
    const priv = localStorage.getItem('gcg.private') === '1';
    const n = this.show(el(`
      <div class="screen"><div class="panel online">
        <h2>Play online</h2>
        <p>Join an open room below, enter a friend's room code, or start your own. 2 to 4 players.</p>
        <h3>Open rooms</h3>
        <div class="rooms" id="rooms" aria-live="polite"><p class="muted">Looking for open rooms…</p></div>
        <div class="row" style="margin-top:14px"><input class="text code" id="code" maxlength="4" placeholder="CODE" aria-label="Room code"><button class="btn alt small" data-a="join">Join with code</button></div>
        <div class="err" id="err">${esc(message)}</div>
        <div class="row"><button class="btn" data-a="create" autofocus>Create a room</button></div>
        <div class="row" style="margin-top:8px"><label class="check"><input type="checkbox" id="priv" ${priv ? 'checked' : ''}> Private room (join by code only)</label></div>
        <div class="row" style="margin-top:10px"><button class="btn plain small" data-a="back">Back</button></div>
      </div></div>`));
    const code = n.querySelector('#code');
    const box = n.querySelector('#rooms');
    const privBox = n.querySelector('#priv');
    privBox.addEventListener('change', () => localStorage.setItem('gcg.private', privBox.checked ? '1' : '0'));
    const join = () => { const c = code.value.trim().toUpperCase(); if (c.length !== 4) { n.querySelector('#err').textContent = 'Enter the 4-letter room code.'; return; } this.actions.join(c); };
    code.addEventListener('keydown', (e) => { if (e.key === 'Enter') join(); });
    this.click(n, '[data-a]', (e, b) => ({ create: () => this.actions.create(privBox.checked), join, back: () => this.menu() })[b.dataset.a]());

    // Live list of open rooms. Rows are rebuilt on every update; one delegated listener handles the joins.
    let live = false;
    box.addEventListener('click', (e) => { const b = e.target.closest('[data-code]'); if (b) { sound.play('click'); this.actions.join(b.dataset.code); } });
    const render = (rooms) => {
      const focused = document.activeElement?.dataset?.code;
      box.innerHTML = rooms.length ? rooms.map((r) => `
        <div class="room">
          <div class="who"><b>${esc(r.host)}'s room</b><span class="muted">${MODE_NAME[r.mode] || 'Classic'} · ${courseSetById(r.course).icon} ${esc(courseSetById(r.course).name)} · ${r.state === 'waiting' ? 'Waiting to start' : esc(r.state)}</span></div>
          <div class="seats" title="Players">${Array.from({ length: r.max }, (_, i) => `<span class="dot" style="background:${i < r.n ? PLAYER_COLORS[i % 4] : 'transparent'}"></span>`).join('')}<b>${r.n}/${r.max}</b></div>
          <button class="btn small" data-code="${esc(r.code)}" aria-label="Join ${esc(r.host)}'s room">Join</button>
        </div>`).join('') : '<p class="muted">No open rooms right now. Create one and it will show up here for everyone.</p>';
      if (focused) box.querySelector(`[data-code="${focused}"]`)?.focus({ preventScroll: true });
    };
    const stop = this.actions.watchRooms?.(render, (st) => {
      if (st === 'live') { live = true; return; }
      if (st === 'offline') live = false;
      if (!live) box.innerHTML = `<p class="muted">${st === 'offline' ? 'Could not reach the game server. Trying again…' : 'Looking for open rooms… If the server was asleep it can take up to a minute to wake up.'}</p>`;
    });
    if (stop) this.cleanup = stop;
    else box.innerHTML = '<p class="muted">Room list is unavailable.</p>';
  }

  connecting() {
    this.show(el('<div class="screen"><div class="panel"><h2>Connecting…</h2><p>If the server was asleep it can take up to a minute to wake up.</p></div></div>'));
  }

  lobby(room, myId) {
    const host = room.host === myId;
    const set = courseSetById(room.course);
    // The lobby is rebuilt on every change to the room, so keep the host's place in it.
    const scroll = this.screen?.dataset.lobby ? this.screen.scrollTop : 0;
    const focused = this.screen?.contains(document.activeElement) ? document.activeElement.dataset.course : null;
    const tile = (s) => `<button class="tile ${s.id === set.id ? 'on' : ''}" data-course="${s.id}" aria-pressed="${s.id === set.id}"><span class="swatch" style="background:${s.swatch}"><i>${s.icon}</i></span><b>${esc(s.name)}</b></button>`;
    const n = this.show(el(`
      <div class="screen" data-lobby="1"><div class="panel ${host ? 'wide host' : ''}">
        <h2>Room code</h2>
        <div class="code-big">${esc(room.code)}</div>
        <p class="muted" style="text-align:center">${room.private ? 'Private room. Friends open this page, choose Play online, and enter the code.' : 'This room is listed under Play online for anyone to join. Friends can also enter the code.'}</p>
        <ul class="plist">${room.players.map((p) => `<li><span class="dot" style="background:${PLAYER_COLORS[p.slot % 4]}"></span>${esc(p.name)}${p.id === room.host ? ' <span class="muted">host</span>' : ''}${p.id === myId ? ' <span class="muted">(you)</span>' : ''}</li>`).join('')}</ul>
        <div class="row"><button class="btn small ${room.mode === 'classic' ? 'on' : 'plain'}" data-a="classic" ${host ? '' : 'disabled'}>Classic</button><button class="btn small ${room.mode === 'together' ? 'on' : 'plain'}" data-a="together" ${host ? '' : 'disabled'}>Together</button><button class="btn small ${room.mode === 'chaos' ? 'on' : 'plain'}" data-a="chaos" ${host ? '' : 'disabled'}>Chaos</button></div>
        <p class="muted" style="text-align:center">${MODE_BLURB[room.mode] || MODE_BLURB.classic}</p>
        <div class="picked"><span class="swatch" style="background:${set.swatch}"><i>${set.icon}</i></span><div><b>${esc(set.name)}</b><span>${holeCount(set)} · par ${parOf(set)}</span><small>${esc(set.describe)}</small></div></div>
        ${host ? `<div class="tiles" role="group" aria-label="World">${[...COURSE_SETS.filter((s) => s.world), ...COURSE_SETS.filter((s) => !s.world)].map(tile).join('')}</div>` : ''}
        <div class="row">${weatherSelect(cleanChoice(room.weather), !host)}${lightingSelect(cleanLighting(room.lighting), !host)}</div>
        <div class="row" style="margin-top:10px">
          ${host ? '<button class="btn" data-a="start" autofocus>Start game</button>' : '<p><b>Waiting for the host to start…</b></p>'}
        </div>
        <div class="row" style="margin-top:10px">${host ? `<button class="btn plain small" data-a="private" aria-pressed="${room.private ? 'true' : 'false'}">${room.private ? 'Private: code only' : 'Public: listed'}</button>` : ''}<button class="btn plain small" data-a="garage">Garage</button><button class="btn warn small" data-a="leave">Leave</button></div>
      </div></div>`));
    n.querySelector('#wx').addEventListener('change', (e) => this.actions.setWeather(e.target.value));
    n.querySelector('#lt').addEventListener('change', (e) => this.actions.setLighting?.(e.target.value));
    if (focused) n.querySelector(`[data-course="${focused}"]`)?.focus({ preventScroll: true });
    n.scrollTop = scroll;
    this.click(n, '[data-course]', (e, b) => { localStorage.setItem('gcg.course', b.dataset.course); this.actions.setCourse?.(b.dataset.course); });
    this.click(n, '[data-a]', (e, b) => ({
      classic: () => this.actions.setMode('classic'), chaos: () => this.actions.setMode('chaos'), together: () => this.actions.setMode('together'), start: () => this.actions.start(), private: () => this.actions.setPrivate(!room.private),
      garage: () => this.actions.garage(() => this.actions.backToLobby()), leave: () => this.actions.leave(),
    })[b.dataset.a]());
  }

  pause(online) {
    const n = this.show(el(`
      <div class="screen"><div class="panel">
        <h2>Paused</h2>
        ${online ? '<p class="muted">The game keeps going for the other players.</p>' : ''}
        ${CONTROLS}
        <div class="row" style="margin-top:12px"><button class="btn" data-a="resume" autofocus>Resume</button><button class="btn plain" data-a="gfx">Graphics</button><button class="btn warn" data-a="quit">Quit to menu</button></div>
      </div></div>`));
    this.click(n, '[data-a]', (e, b) => ({ resume: () => this.actions.resume(), gfx: () => this.graphics(() => this.pause(online)), quit: () => this.actions.leave() })[b.dataset.a]());
  }

  /** Cel-shading settings. The panel sits to one side so the scene behind it previews every change live. */
  graphics(back) {
    const c = getCel();
    const pct = (v) => `${Math.round(v * 100)}%`;
    const SLIDERS = {
      contrast: ['Shading depth', 0.05, pct],
      outlineWidth: ['Outline thickness', 0.05, (v) => `${v.toFixed(2)}×`],
      shadowSoftness: ['Shadow softness', 0.05, pct],
      shadowStrength: ['Shadow strength', 0.05, pct],
      saturation: ['Colour saturation', 0.05, pct],
      brightness: ['Brightness', 0.05, pct],
    };
    const slider = (k) => { const [label, step, fmt] = SLIDERS[k]; const [lo, hi] = celRange(k);
      return `<label class="gfx-row" for="cel-${k}"><span>${label}</span><output id="out-${k}">${fmt(c[k])}</output></label>
        <input type="range" id="cel-${k}" data-k="${k}" min="${lo}" max="${hi}" step="${step}" value="${c[k]}">`; };
    const n = this.show(el(`
      <div class="screen clear gfx-screen"><div class="panel gfx">
        <h2>Graphics</h2>
        <p class="muted">Cel shading. Changes show live behind this panel and are saved on this device.</p>
        <h3>Shading bands</h3>
        <div class="gfx-bands" role="radiogroup" aria-label="Shading bands">${BAND_CHOICES.map((b) => `<button class="btn small ${b.id === c.bands ? 'on' : 'plain'}" role="radio" aria-checked="${b.id === c.bands}" data-band="${b.id}">${esc(b.name)}</button>`).join('')}</div>
        ${slider('contrast')}
        <h3>Ink outlines</h3>
        <label class="check"><input type="checkbox" id="cel-outline" ${c.outline ? 'checked' : ''}> Show outlines</label>
        ${slider('outlineWidth')}
        <label class="gfx-row" for="cel-outlineColor"><span>Outline colour</span><input type="color" id="cel-outlineColor" value="${esc(c.outlineColor)}"></label>
        <h3>Shadows</h3>
        ${slider('shadowSoftness')}
        ${slider('shadowStrength')}
        <h3>Colour</h3>
        ${slider('saturation')}
        ${slider('brightness')}
        <div class="row gfx-actions"><button class="btn small" data-a="back" autofocus>Done</button><button class="btn small plain" data-a="reset">Reset to default</button></div>
      </div></div>`));
    const sync = () => {
      const s = getCel();
      for (const b of n.querySelectorAll('[data-band]')) { const on = b.dataset.band === s.bands; b.classList.toggle('on', on); b.classList.toggle('plain', !on); b.setAttribute('aria-checked', String(on)); }
      for (const k of Object.keys(SLIDERS)) { n.querySelector(`#cel-${k}`).value = s[k]; n.querySelector(`#out-${k}`).textContent = SLIDERS[k][2](s[k]); }
      n.querySelector('#cel-outline').checked = s.outline;
      n.querySelector('#cel-outlineColor').value = s.outlineColor;
      n.querySelector('#cel-outlineWidth').disabled = !s.outline;
      n.querySelector('#cel-outlineColor').disabled = !s.outline;
    };
    for (const r of n.querySelectorAll('input[type=range][data-k]')) r.addEventListener('input', () => { setCel({ [r.dataset.k]: Number(r.value) }); sync(); });
    n.querySelector('#cel-outline').addEventListener('change', (e) => { setCel({ outline: e.target.checked }); sync(); });
    n.querySelector('#cel-outlineColor').addEventListener('input', (e) => setCel({ outlineColor: e.target.value }));
    this.click(n, '[data-band]', (e, b) => { setCel({ bands: b.dataset.band }); sync(); });
    this.click(n, '[data-a]', (e, b) => { if (b.dataset.a === 'reset') { resetCel(); sync(); } else back(); });
    sync();
  }

  /** Fallback garage used only when the customizer module is not in the build. */
  simpleGarage(cfg, onDone) {
    const n = this.show(el(`
      <div class="screen"><div class="panel">
        <h2>Garage</h2>
        <div class="row"><label class="field">Paint<input type="color" id="p" value="${esc(cfg.paint || '#f4f1e8')}"></label><label class="field">Accent<input type="color" id="a" value="${esc(cfg.accent || '#2e7d32')}"></label></div>
        <div class="row" style="margin-top:14px"><button class="btn" data-a="ok" autofocus>Done</button></div>
      </div></div>`));
    this.click(n, '[data-a]', () => onDone({ ...cfg, paint: n.querySelector('#p').value, accent: n.querySelector('#a').value }));
  }

  // ------------------------------------------------------------ HUD

  showHud() {
    this.clearScreen();
    if (this.hudEl) return;
    this.hudEl = el(`
      <div class="hud">
        <div class="tl"><b id="h-name"></b><span id="h-sub"></span><span class="wx" id="h-wx"></span></div>
        <div class="tc" id="h-turn" hidden></div>
        <div class="tr" id="h-players"></div>
        <div class="bl"><b id="h-strokes"></b><span id="h-dist"></span></div>
        <div class="br"><span id="h-speed"></span><div class="boostbar"><i id="h-boost"></i></div></div>
        <div class="shot" id="h-shot" hidden></div>
        <button class="lineup" id="h-lineup" tabindex="-1" hidden></button>
        <div class="hint" id="h-hint"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> drive · <kbd>Shift</kbd> boost · <kbd>Space</kbd> jump · <kbd>V</kbd> ball cam · <kbd>Esc</kbd> more</div>
        <div class="toasts" id="h-toasts"></div>
        <div class="overlay" id="h-overlay"></div>
      </div>`);
    this.root.appendChild(this.hudEl);
    this.q = (id) => this.hudEl.querySelector('#' + id);
    // Act on the press, and never take keyboard focus: Space is jump.
    this.q('h-lineup').addEventListener('pointerdown', (e) => { e.preventDefault(); if (e.button === 0) this.actions.lineUp(); });
    this.q('h-lineup').addEventListener('mousedown', (e) => e.preventDefault());
    setTimeout(() => { if (this.hudEl) this.q('h-hint').style.opacity = 0; }, 14000);
  }
  hideHud() { if (this.hudEl) { this.hudEl.remove(); this.hudEl = null; } this.lastHudKey = ''; this.lastShotKey = ''; this.lastLineKey = ''; }

  /** The "can I hit my ball?" prompt. state: 'ready' | 'blocked' | 'moving' | 'locked' | 'none'. */
  setShot(state, text) {
    if (!this.hudEl) return;
    const key = state + '|' + text;
    if (key === this.lastShotKey) return;
    this.lastShotKey = key;
    const pill = this.q('h-shot');
    pill.hidden = state === 'none' || !text;
    pill.className = 'shot ' + state;
    pill.textContent = text;
  }

  /** The line-up button. state: 'yes' (press it) | 'no' (something is in the way) | 'none' (hidden). */
  setLineUp(state, key) {
    if (!this.hudEl || this.lastLineKey === state + key) return;
    this.lastLineKey = state + key;
    const b = this.q('h-lineup');
    b.hidden = state === 'none';
    b.className = 'lineup ' + state;
    b.innerHTML = state === 'no' ? 'No room to line up' : `<kbd>${key}</kbd> Line up shot`;
  }

  setHole({ index, total, course, mode, wx }) {
    this.showHud();
    // Weather chip. The arrow and speed are filled in every frame by setWind().
    const chip = this.q('h-wx');
    chip.hidden = !wx || (wx.id === 'clear' && !wx.s);
    chip.innerHTML = wx ? `${WX_ICON[wx.id] || ''} ${esc(wx.name)}${wx.s > 0 ? ' · <i class="windarrow" id="h-windarrow">↑</i> <span id="h-windspeed"></span>' : ''}` : '';
    this.lastWind = '';
    this.q('h-name').textContent = course.name;
    const world = total > 1 ? worldOfCourse(course.id) : null;
    this.q('h-sub').textContent = `${world ? `${world.name} · ` : ''}Hole ${index + 1} of ${total} · Par ${course.par} · ${MODE_NAME[mode] || 'Classic'}`;
    this.q('h-overlay').innerHTML = '';
    this.q('h-overlay').style.pointerEvents = 'none';
    this.holeInfo = { index, total, course, mode };
    if (index === 0) { this.parByHole = []; this.won = []; }
    this.parByHole[index] = course.par;
  }

  /** rel: wind heading relative to the camera's, in radians (0 = blowing away from you). speed in m/s. */
  setWind(rel, speed) {
    if (!this.hudEl) return;
    const deg = Math.round((rel * 180) / Math.PI / 3) * 3, kmh = Math.round(speed * 3.6);
    const key = deg + '|' + kmh;
    if (key === this.lastWind) return;
    this.lastWind = key;
    const arrow = this.q('h-windarrow');
    if (!arrow) return;
    arrow.style.transform = `rotate(${deg}deg)`;
    this.q('h-windspeed').textContent = `${kmh} km/h`;
  }

  toast(text, kind = '') {
    if (!this.hudEl) return;
    const box = this.q('h-toasts');
    const t = el(`<div class="toast ${kind}">${esc(text)}</div>`);
    box.appendChild(t);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => t.remove(), kind.includes('long') ? 6000 : 2700);
  }
  countdown(text) {
    if (!this.hudEl) return;
    const c = el(`<div class="count">${esc(text)}</div>`);
    this.hudEl.appendChild(c);
    setTimeout(() => c.remove(), 950);
  }

  update(s) {
    if (!this.hudEl) return;
    const r = s.rules;
    this.q('h-boost').style.width = s.boost.toFixed(0) + '%';
    const mine = r.strokes[s.myId] || 0;
    // Throttle text updates to when something changed.
    const key = [Math.round(s.speed), s.dist === null ? 'x' : Math.round(s.dist), r.phase, r.turn, r.turnPhase, Math.ceil(r.turnClock), r.pp && r.pp[s.myId], r.pc && Math.ceil(r.pc[s.myId] || 0), JSON.stringify(r.strokes), JSON.stringify(r.done), s.showScores, Math.ceil(s.time), s.players.length].join('|');
    if (key === this.lastHudKey) return;
    this.lastHudKey = key;
    this.q('h-speed').textContent = `${Math.round(s.speed * 3.6)} km/h`;
    this.q('h-dist').textContent = s.dist === null ? 'In the hole' : `${Math.round(s.dist)} m to the hole`;
    this.q('h-strokes').textContent = s.mode === 'chaos' ? `${mine} hit${mine === 1 ? '' : 's'}` : `Strokes: ${mine}`;
    const turn = this.q('h-turn');
    if (r.phase !== 'play') turn.hidden = true;
    else if (s.mode === 'chaos') { turn.hidden = false; turn.className = 'tc'; const t = Math.ceil(s.time); turn.textContent = `First ball in wins · ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; }
    else if (s.mode === 'solo') turn.hidden = true;
    else if (s.mode === 'together') {
      // Everyone plays their own ball at once, so the pill shows my own shot clock and how many are still out.
      const ph = r.pp ? r.pp[s.myId] : null;
      const left = s.players.filter((p) => !r.done[p.id]).length;
      const out = left ? ` · ${left} still playing` : '';
      turn.hidden = false; turn.className = 'tc' + (ph === 'aim' ? ' mine' : '');
      turn.textContent = r.done[s.myId] ? `You're done${out}` : ph === 'aim' ? `Your shot · ${Math.max(0, Math.ceil(r.pc[s.myId] || 0))}s${out}` : `Ball in play${out}`;
    }
    else if (r.turn === null || r.turnPhase === 'wait') turn.hidden = true;
    else {
      turn.hidden = false;
      const me = r.turn === s.myId;
      const nm = me ? 'Your turn' : `${(s.players.find((p) => p.id === r.turn) || { name: '?' }).name}'s turn`;
      turn.className = 'tc' + (me ? ' mine' : '');
      turn.textContent = r.turnPhase === 'aim' ? `${nm} · ${Math.max(0, Math.ceil(r.turnClock))}s` : `${nm} · ball in play`;
    }
    this.q('h-players').innerHTML = s.players.length < 2 ? '' : s.players.map((p) => {
      const tot = (s.card[p.id] || []).reduce((a, b) => a + (b || 0), 0);
      const val = s.mode === 'chaos' ? `${tot} won` : `${r.strokes[p.id] || 0}${r.done[p.id] ? ' ✓' : ''} <span class="muted">(${tot + (r.strokes[p.id] || 0)})</span>`;
      return `<div class="${r.turn === p.id ? 'turn' : ''}">${esc(p.name)} · ${val}<span class="dot" style="background:${PLAYER_COLORS[p.slot % 4]}"></span></div>`;
    }).join('');
    const ov = this.q('h-overlay');
    if (!this.cardPinned) ov.innerHTML = s.showScores ? `<div class="panel">${this.cardHtml(s.players, s.card, s.mode, s.myId, 'Scorecard', r)}</div>` : '';
  }

  cardHtml(players, card, mode, myId, title, liveRules) {
    const n = this.holeInfo ? this.holeInfo.total : COURSES.length;
    const chaos = mode === 'chaos';
    const cell = (v, i) => {
      if (v === undefined || v === null) return '–';
      if (chaos) return v ? '★' : '·';
      return v > RULES.maxStrokes ? `${RULES.maxStrokes}+` : String(v);
    };
    const rows = players.map((p) => {
      const col = card[p.id] || [];
      const total = col.reduce((a, b) => a + (b || 0), 0);
      return { p, col, total };
    }).sort((a, b) => (chaos ? b.total - a.total : a.total - b.total));
    void liveRules;
    return `<h2>${esc(title)}</h2><table class="score"><tr><th>Player</th>${Array.from({ length: n }, (_, i) => `<th>${i + 1}</th>`).join('')}<th>${chaos ? 'Wins' : 'Total'}</th></tr>
      ${rows.map(({ p, col, total }) => `<tr class="${p.id === myId ? 'me' : ''}"><td><span class="dot" style="background:${PLAYER_COLORS[p.slot % 4]}"></span> ${esc(p.name)}</td>${Array.from({ length: n }, (_, i) => `<td>${cell(col[i], i)}</td>`).join('')}<td class="total">${total}</td></tr>`).join('')}
      </table>`;
  }

  /** Cart pieces the player just earned, from the customizer's recordHole(). */
  unlocked(items) {
    this.won = [...(this.won || []), ...items];
    sound.play('confirm');
    this.toast(`🔓 Unlocked: ${items.map((i) => i.label).join(', ')} (${items[0].name} cart set)`, 'big long');
  }

  wonHtml() {
    return this.won?.length ? `<p class="won">🔓 New in your garage: ${this.won.map((i) => esc(i.label)).join(', ')}</p>` : '';
  }

  holeEnd({ players, card, mode, myId, last, headline }) {
    if (!this.hudEl) return;
    this.cardPinned = true;
    this.q('h-overlay').innerHTML = `<div class="panel">${this.cardHtml(players, card, mode, myId, headline)}${this.wonHtml()}<p class="muted" style="text-align:center">${last ? 'Final results coming up…' : 'Next hole starting…'}</p></div>`;
    setTimeout(() => { this.cardPinned = false; }, (RULES.holeEndDelay - 0.3) * 1000);
  }

  final(args) {
    const { players, card, mode, myId, again, menuLabel, solo } = args;
    this.cardPinned = false;
    const chaos = mode === 'chaos';
    const totals = players.map((p) => ({ p, t: (card[p.id] || []).reduce((a, b) => a + (b || 0), 0) })).sort((a, b) => (chaos ? b.t - a.t : a.t - b.t));
    let headline = 'Round complete';
    if (players.length > 1 && totals.length) {
      const tie = totals.length > 1 && totals[0].t === totals[1].t;
      headline = tie ? "It's a tie!" : totals[0].p.id === myId ? 'You win!' : `${totals[0].p.name} wins!`;
    } else if (totals.length && !chaos) {
      const par = this.parByHole.slice(0, this.holeInfo ? this.holeInfo.total : 0).reduce((a, b) => a + (b || 0), 0);
      const d = totals[0].t - par;
      headline = `Round complete: ${totals[0].t} stroke${totals[0].t === 1 ? '' : 's'} (${d === 0 ? 'level par' : d > 0 ? `${d} over par` : `${-d} under par`})`;
    }
    this.hideHud();
    const n = this.show(el(`<div class="screen"><div class="panel">${this.cardHtml(players, card, mode, myId, headline)}${this.wonHtml()}
      <div class="row" style="margin-top:16px"><button class="btn" data-a="again" autofocus>${esc(menuLabel)}</button>${this.won?.length ? '<button class="btn alt" data-a="garage">Garage</button>' : ''}${solo ? '<button class="btn alt" data-a="worlds">Choose a world</button>' : ''}<button class="btn plain" data-a="menu">Main menu</button></div></div></div>`));
    this.click(n, '[data-a]', (e, b) => ({
      again, garage: () => this.actions.garage(() => this.final(args)), menu: () => this.actions.leave(), worlds: () => { this.actions.leave(); this.solo(); },
    })[b.dataset.a]());
  }
}
