// Golf Cart Golf client entry: boots physics, owns the session lifecycle and the frame loop.
import './style.css';
import { initPhysics } from '../shared/sim.js';
import { GameView } from './game/game.js';
import { loadBallAsset } from './game/entities.js';
import { loadNatureAsset } from './game/props.js';
import { Input } from './game/input.js';
import { LocalSession, NetSession, watchRooms } from './game/session.js';
import { UI } from './ui/ui.js';
import { cartMod, customizerMod, sound, loadCart, saveCart } from './optional.js';

const canvas = document.getElementById('game');
const uiRoot = document.getElementById('ui');
const loading = document.createElement('div');
loading.className = 'screen';
loading.innerHTML = '<div class="logo">GOLF <span>CART</span><br>GOLF</div><div class="tag">Warming up the carts…</div>';
uiRoot.appendChild(loading);

await initPhysics();
await Promise.all([loadBallAsset(), loadNatureAsset()]);
if (cartMod?.loadCartAssets) { try { await cartMod.loadCartAssets(); } catch (e) { console.warn('cart assets', e); } }
loading.remove();

let cart = loadCart();
let session = null;
let paused = false;
let playing = false;
let finalShown = false;
let garageOpen = false;
let soloHoles = null;
let soloWeather = 'auto';
let soloLighting = 'day';

const input = new Input(canvas);
const actions = {
  solo(holes, weather = soloWeather, lighting = soloLighting) {
    soloHoles = holes; soloWeather = weather; soloLighting = lighting;
    endSession();
    session = new LocalSession({ holes, name: ui.getName(), cart, weather, lighting });
    wire(session);
    session.start();
  },
  create(isPrivate) { goOnline({ t: 'create', name: ui.getName(), cart, private: !!isPrivate, course: localStorage.getItem('gcg.course') }); },
  watchRooms,
  setPrivate(on) { session?.send?.({ t: 'private', on: !!on }); },
  join(code) { goOnline({ t: 'join', code, name: ui.getName(), cart }); },
  setMode(mode) { session?.send?.({ t: 'mode', mode }); },
  setWeather(weather) { session?.send?.({ t: 'weather', weather }); },
  setLighting(lighting) { session?.send?.({ t: 'lighting', lighting }); },
  setCourse(course) { session?.send?.({ t: 'course', course }); },
  lineUp() { input.lineUp(); },
  start() { session?.send?.({ t: 'start' }); },
  resume() { paused = false; input.enabled = true; ui.clearScreen(); },
  leave() { toMenu(); },
  backToLobby() { finalShown = false; if (session?.room) ui.lobby(session.room, session.myId); else toMenu(); },
  garage(back) {
    const done = (cfg) => {
      cart = cfg; saveCart(cfg);
      garageOpen = false;
      if (session?.online) session.send({ t: 'cart', cart, name: ui.getName() });
      back();
    };
    garageOpen = true;
    if (customizerMod?.createCustomizer) {
      ui.clearScreen();
      const c = customizerMod.createCustomizer({
        container: document.body,
        onDone: (cfg) => { c.close(); c.dispose?.(); done(cfg || cart); },
        onChange: () => {},
        onSound: (name) => sound.play(name),
        playHorn: (id) => sound.horn(id),
      });
      c.open();
    } else ui.simpleGarage(cart, done);
  },
};
const ui = new UI(uiRoot, actions);
const view = new GameView(canvas, input, ui);

function wire(s) {
  view.setSession(s);
  s.on('event', (e) => {
    if (e.t !== 'holed' || e.id !== s.myId || !s.game) return;
    const won = customizerMod?.recordHole?.(s.game.course.id) || [];
    if (won.length) ui.unlocked(won);
  });
  s.on('hole', () => { playing = true; paused = false; finalShown = false; input.enabled = true; });
  s.on('holeEnd', (m) => {
    const g = s.game;
    const mode = g ? g.mode : 'classic';
    let headline = `Hole ${m.i + 1} complete`;
    if (mode === 'chaos') headline = m.winner ? `${m.winner === s.myId ? 'You win' : (s.players.find((p) => p.id === m.winner)?.name || 'Someone') + ' wins'} the hole!` : "Time's up! Nobody holed out";
    ui.holeEnd({ players: s.players, card: m.card, mode, myId: s.myId, last: m.last, headline });
  });
  s.on('matchEnd', (m) => {
    playing = false; finalShown = true;
    const players = s.players.slice();
    view.showBackdrop(0);
    sound.music('menu');
    ui.final({
      players, card: m.card, mode: m.mode, myId: s.myId,
      solo: !s.online,
      menuLabel: s.online ? 'Back to lobby' : 'Play again',
      again: () => (s.online ? actions.backToLobby() : actions.solo(soloHoles)),
    });
  });
  s.on('room', (room) => { if (room.state === 'lobby' && !finalShown && !garageOpen) { playing = false; ui.hideHud(); ui.lobby(room, s.myId); if (!view.backdrop) { view.showBackdrop(0); sound.music('menu'); } } });
  s.on('error', (msg) => { endSession(); ui.online(msg); });
  s.on('closed', () => { if (session === s) toMenu('Lost connection to the server.'); });
}

async function goOnline(first) {
  endSession();
  ui.connecting();
  const net = new NetSession();
  try { await net.connect(); } catch { ui.online('Could not reach the game server. Try again in a moment.'); return; }
  session = net;
  wire(net);
  net.send(first);
}

function endSession() {
  if (session) { session.send?.({ t: 'leave' }); session.close(); }
  session = null; playing = false; paused = false; finalShown = false; garageOpen = false; input.enabled = true;
  view.setSession(null);
}
function toMenu(message) {
  endSession();
  view.showBackdrop(0);
  sound.music('menu');
  ui.menu(message);
}

sound.init();
toMenu();

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  if (playing && input.take('menu')) {
    if (paused) actions.resume();
    else { paused = true; input.enabled = false; ui.pause(!!session?.online); }
  }
  input.pressed.delete('menu');
  if (session && !(paused && !session.online)) session.update(dt, input.sample());
  view.frame(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Handy for debugging and automated checks.
window.__gcg = { view, input, ui, get session() { return session; } };
