// The cart models, customizer and audio are separate modules that may not be present in every build.
// import.meta.glob returns an empty object when a file is missing, so the game runs with fallbacks.
const first = (o) => Object.values(o)[0] || null;
export const cartMod = first(import.meta.glob('./cart/index.js', { eager: true }));
export const customizerMod = first(import.meta.glob('./customizer/index.js', { eager: true }));
const audioMod = first(import.meta.glob('./audio/index.js', { eager: true }));
export const audio = audioMod ? audioMod.audio || audioMod.default : null;

const safe = (fn) => { try { return fn(); } catch (e) { console.warn('[audio]', e); return undefined; } };
/** Safe audio facade: every call is a no-op when the audio module is missing or throws. */
export const sound = {
  init: () => audio && safe(() => audio.init()),
  play: (name, opts) => audio && safe(() => audio.play(name, opts)),
  horn: (type) => audio && safe(() => (audio.playHorn ? audio.playHorn(type) : audio.play('horn', { type }))),
  engine: (speed, opts) => audio && audio.setEngine && safe(() => audio.setEngine(speed, opts)),
  stopEngine: (id) => audio && audio.stopEngine && safe(() => audio.stopEngine(id)),
  boost: (on, id) => audio && audio.setBoost && safe(() => audio.setBoost(on, id)),
  ballRoll: (speed, opts) => audio && audio.setBallRoll && safe(() => audio.setBallRoll(speed, opts)),
  weather: (id, opts) => audio && audio.setWeather && safe(() => audio.setWeather(id, opts)),
  stopLoops: () => audio && audio.stopAllLoops && safe(() => audio.stopAllLoops()),
  music: (id) => audio && safe(() => (id ? audio.playMusic(id) : audio.stopMusic())),
  setVolume: (bus, v) => audio && audio.setVolume && safe(() => audio.setVolume(bus, v)),
  getVolume: (bus) => (audio && audio.getVolume ? safe(() => audio.getVolume(bus)) ?? 0.8 : 0.8),
  available: !!audio,
};

const KEY = 'gcg.cart.v1';
export const DEFAULT_CART = cartMod?.DEFAULT_CART_CONFIG || { paint: '#f4f1e8', accent: '#2e7d32', horn: 'beep' };
export function loadCart() {
  if (customizerMod?.loadCartConfig) { try { return customizerMod.loadCartConfig(); } catch { /* fall through */ } }
  try { return { ...DEFAULT_CART, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...DEFAULT_CART }; }
}
export function saveCart(cfg) {
  if (customizerMod?.saveCartConfig) { try { customizerMod.saveCartConfig(cfg); return; } catch { /* fall through */ } }
  try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch { /* storage unavailable */ }
}
