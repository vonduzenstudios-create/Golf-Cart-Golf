// Cart configuration: the small serializable object that fully describes how
// a player's cart looks and sounds. This file imports no libraries on purpose, so the
// Node server can import it to validate configs received from clients.
// (world-sets.js is plain data, also without imports.)

import { WORLD_SETS } from './world-sets.js';

export const CART_CONFIG_VERSION = 1;

/**
 * Nominal cart size in metres. The visuals are built to fit inside this box
 * whatever the body style, so physics can use one collider for every cart.
 * Origin is on the ground under the cart centre, +Z is forward, +Y is up.
 */
export const CART_DIMENSIONS = Object.freeze({
  length: 2.4, // bumper to bumper; the golf bag overhangs the rear by about 0.15
  width: 1.29,
  height: 1.92, // with a roof fitted
  bodyHeight: 1.12, // seat back, without a roof
  wheelRadius: 0.23,
  wheelWidth: 0.2,
  axleFrontZ: 0.73,
  axleRearZ: -0.73,
  wheelBase: 1.46,
  track: 1.08, // distance between left and right wheel centres
  groundClearance: 0.16,
});
const opt = (id, label, group) => (group ? { id, label, group } : { id, label });

/** The world cart sets' options for one key. They carry `world`: they are earned by playing it. */
const fromWorlds = (key) => WORLD_SETS.flatMap((s) => s.items.filter((i) => i.key === key).map((i) => ({ id: i.id, label: i.label, world: s.world })));

/**
 * Every selectable option. Those with a `world` are earned (see src/customizer/unlocks.js); the rest are always there.
 * Earning is only enforced in the player's own garage: it is cosmetic, so everything here is valid from anyone.
 */
export const CART_OPTIONS = Object.freeze({
  body: [
    opt('stock', 'Stock'),
    opt('sport', 'Sport'),
    opt('offroad', 'Off-road'),
    opt('hotrod', 'Hot Rod'),
    opt('cruiser', 'Cruiser'),
    opt('sleigh', 'Sleigh'),
    ...fromWorlds('body'),
  ],
  // `group` is the heading the garage files the driver under
  driver: [
    opt('none', 'Nobody', 'Nobody'),
    opt('casual', 'Hoodie Guy', 'Everyday'),
    opt('casual-f', 'Hoodie Gal', 'Everyday'),
    opt('casual-bald', 'Baldy', 'Everyday'),
    opt('casual2', 'Tee Guy', 'Everyday'),
    opt('casual2-f', 'Tee Gal', 'Everyday'),
    opt('casual3', 'Jacket Guy', 'Everyday'),
    opt('casual3-f', 'Jacket Gal', 'Everyday'),
    opt('suit', 'Suit Guy', 'Everyday'),
    opt('suit-f', 'Suit Gal', 'Everyday'),
    opt('classy', 'Gentleman', 'Everyday'),
    opt('classy-f', 'Lady', 'Everyday'),
    opt('worker', 'Builder', 'At work'),
    opt('worker-f', 'Builder Gal', 'At work'),
    opt('chef', 'Chef', 'At work'),
    opt('chef-hat', 'Head Chef', 'At work'),
    opt('chef-f', 'Chef Gal', 'At work'),
    opt('doctor', 'Doc', 'At work'),
    opt('doctor-f', 'Doc Gal', 'At work'),
    opt('doctor-old', 'Old Doc', 'At work'),
    opt('doctor-old-f', 'Old Doc Gal', 'At work'),
    opt('cowboy', 'Cowboy', 'At work'),
    opt('cowboy-hair', 'Outlaw', 'At work'),
    opt('cowboy-f', 'Cowgirl', 'At work'),
    opt('soldier', 'Soldier', 'At work'),
    opt('soldier-f', 'Soldier Gal', 'At work'),
    opt('soldier-blue', 'Blue Soldier', 'At work'),
    opt('soldier-blue-f', 'Blue Soldier Gal', 'At work'),
    opt('pirate', 'Pirate', 'Legends'),
    opt('pirate-m', 'Buccaneer', 'Legends'),
    opt('viking', 'Viking', 'Legends'),
    opt('viking-helmet', 'Horned Viking', 'Legends'),
    opt('viking-f', 'Shieldmaiden', 'Legends'),
    opt('knight', 'Knight', 'Legends'),
    opt('knight-gold', 'Gold Knight', 'Legends'),
    opt('knight-gold-f', 'Gold Knight Gal', 'Legends'),
    opt('ninja', 'Ninja', 'Legends'),
    opt('ninja-m', 'Masked Ninja', 'Legends'),
    opt('ninja-hair', 'Teal Ninja', 'Legends'),
    opt('ninja-sand', 'Sand Ninja', 'Legends'),
    opt('ninja-sand-f', 'Sand Ninja Gal', 'Legends'),
    opt('kimono', 'Kimono Guy', 'Legends'),
    opt('kimono-f', 'Kimono Gal', 'Legends'),
    opt('cow', 'Cow', 'Creatures and magic'),
    opt('pug', 'Pug', 'Creatures and magic'),
    opt('wizard', 'Wizard', 'Creatures and magic'),
    opt('witch', 'Witch', 'Creatures and magic'),
    opt('elf', 'Elf', 'Creatures and magic'),
    opt('goblin', 'Goblin', 'Creatures and magic'),
    opt('goblin-f', 'Goblin Gal', 'Creatures and magic'),
    opt('zombie', 'Zombie', 'Creatures and magic'),
    opt('zombie-f', 'Zombie Gal', 'Creatures and magic'),
    opt('dummy', 'Dummy', 'Creatures and magic'),
  ],
  finish: [
    opt('gloss', 'Gloss'),
    opt('matte', 'Matte'),
    opt('metallic', 'Metallic'),
    opt('pearl', 'Pearl'),
    opt('chrome', 'Chrome'),
    opt('neon', 'Neon'),
  ],
  decal: [
    opt('none', 'None'),
    opt('stripe', 'Racing Stripe'),
    opt('flames', 'Flames'),
    opt('checker', 'Checkers'),
    opt('stars', 'Stars'),
    opt('bolt', 'Lightning'),
    opt('argyle', 'Argyle'),
    opt('number', 'Number'),
  ],
  rims: [
    opt('stock', 'Stock'),
    opt('five', 'Five Spoke'),
    opt('turbine', 'Turbine'),
    opt('star', 'Star'),
    opt('dish', 'Deep Dish'),
    opt('wire', 'Wire'),
    ...fromWorlds('rims'),
  ],
  tires: [
    opt('standard', 'Standard'),
    opt('offroad', 'Off-road'),
    opt('slick', 'Slick'),
    opt('whitewall', 'Whitewall'),
    opt('balloon', 'Balloon'),
  ],
  roof: [
    opt('none', 'None'),
    opt('canopy', 'Canopy'),
    opt('surrey', 'Surrey'),
    opt('rollcage', 'Roll Cage'),
    opt('safari', 'Safari Rack'),
    opt('umbrella', 'Umbrella'),
    ...fromWorlds('roof'),
  ],
  accessory: [
    opt('none', 'None'),
    opt('golfbag', 'Golf Bag'),
    opt('flag', 'Whip Flag'),
    opt('cooler', 'Cooler'),
    opt('wing', 'Wing'),
    opt('reindeer', 'Reindeer'),
    ...fromWorlds('accessory'),
  ],
  underglow: [
    opt('off', 'Off'),
    opt('on', 'On'),
  ],
  trail: [
    opt('none', 'None'),
    opt('flame', 'Flame'),
    opt('plasma', 'Plasma'),
    opt('rainbow', 'Rainbow'),
    opt('bubbles', 'Bubbles'),
    opt('confetti', 'Confetti'),
    opt('snow', 'Snow'),
    opt('smoke', 'Smoke'),
    opt('stars', 'Stars'),
    ...fromWorlds('trail'),
  ],
  horn: [
    opt('beep', 'Beep Beep'),
    opt('aooga', 'Aooga'),
    opt('clown', 'Clown'),
    opt('truck', 'Big Rig'),
    opt('duck', 'Duck'),
    opt('cucaracha', 'Fiesta'),
    opt('sleigh', 'Sleigh Bells'),
    opt('laser', 'Laser'),
  ],
});

/** Suggested swatches for the colour pickers (any #rrggbb is valid). */
export const PAINT_SWATCHES = Object.freeze([
  '#f4f1e8', '#1d2230', '#e63946', '#ff7b1c', '#ffc93c', '#7bd389',
  '#1fa67a', '#2ec4e6', '#3a6ff7', '#7b4dff', '#ff5fa2', '#8a5a3c',
  '#9aa5b1', '#c8f31d', '#12c7b5', '#b3122d',
]);

/** Which config keys are colours. */
export const COLOR_KEYS = Object.freeze([
  'paint', 'accent', 'decalColor', 'rimColor', 'roofColor', 'glowColor', 'trailColor',
]);

export const DEFAULT_CART_CONFIG = Object.freeze({
  v: CART_CONFIG_VERSION,
  body: 'stock',
  driver: 'cow',
  paint: '#f4f1e8',
  accent: '#96d7c3',
  finish: 'gloss',
  decal: 'none',
  decalColor: '#eb7364',
  number: 7,
  rims: 'stock',
  rimColor: '#d9dde3',
  tires: 'standard',
  roof: 'canopy',
  roofColor: '#96d7c3',
  accessory: 'golfbag',
  underglow: 'off',
  glowColor: '#2ec4e6',
  trail: 'flame',
  trailColor: '#ff7b1c',
  horn: 'beep',
});

const HEX = /^#[0-9a-f]{6}$/;

function cleanColor(value, fallback) {
  if (typeof value !== 'string') return fallback;
  let s = value.trim().toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(s)) s = '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
  return HEX.test(s) ? s : fallback;
}

/**
 * Returns a complete, valid config from any input. Unknown keys are dropped
 * and bad values fall back to defaults, so it is safe to call on data from
 * the network or from localStorage.
 * @param {unknown} input
 * @returns {typeof DEFAULT_CART_CONFIG}
 */
export function sanitizeCartConfig(input) {
  const src = input && typeof input === 'object' ? /** @type {any} */ (input) : {};
  const out = { ...DEFAULT_CART_CONFIG };
  for (const key of Object.keys(CART_OPTIONS)) {
    const value = src[key];
    if (typeof value === 'string' && CART_OPTIONS[key].some((o) => o.id === value)) {
      out[key] = value;
    }
  }
  for (const key of COLOR_KEYS) out[key] = cleanColor(src[key], DEFAULT_CART_CONFIG[key]);
  const n = Number(src.number);
  out.number = Number.isFinite(n) ? Math.min(99, Math.max(0, Math.round(n))) : DEFAULT_CART_CONFIG.number;
  out.v = CART_CONFIG_VERSION;
  return out;
}

/**
 * A random but valid config. Pass a seeded random function to get the same
 * cart on every machine (handy for bots or default player carts).
 * World options are left out unless `allowed` lets them in.
 * @param {() => number} [random]
 * @param {(option: object, key: string) => boolean} [allowed]
 */
export function randomCartConfig(random = Math.random, allowed = (o) => !o.world) {
  const pick = (list) => list[Math.floor(random() * list.length) % list.length];
  const hsl = (h, s, l) => {
    const a = s * Math.min(l, 1 - l);
    const f = (n) => {
      const k = (n + h * 12) % 12;
      const c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
      return Math.round(c * 255).toString(16).padStart(2, '0');
    };
    return `#${f(0)}${f(8)}${f(4)}`;
  };
  const hue = random();
  const out = { ...DEFAULT_CART_CONFIG };
  for (const key of Object.keys(CART_OPTIONS)) out[key] = pick(CART_OPTIONS[key].filter((o) => allowed(o, key))).id;
  out.paint = random() < 0.25 ? pick(PAINT_SWATCHES) : hsl(hue, 0.55 + random() * 0.4, 0.42 + random() * 0.2);
  out.accent = hsl((hue + 0.45 + random() * 0.2) % 1, 0.6, 0.45 + random() * 0.15);
  out.decalColor = hsl((hue + 0.3 + random() * 0.4) % 1, 0.8, 0.55);
  out.rimColor = random() < 0.5 ? pick(['#d9dde3', '#1d2230', '#ffc93c', '#f4f1e8']) : hsl(random(), 0.7, 0.55);
  out.roofColor = random() < 0.5 ? out.paint : pick(PAINT_SWATCHES);
  out.glowColor = hsl(random(), 0.9, 0.6);
  out.trailColor = hsl(random(), 0.9, 0.58);
  out.number = Math.floor(random() * 100);
  return sanitizeCartConfig(out);
}

/** Small deterministic random generator, for seeded carts. */
export function seededRandom(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function cartConfigsEqual(a, b) {
  const x = sanitizeCartConfig(a);
  const y = sanitizeCartConfig(b);
  return Object.keys(x).every((k) => x[k] === y[k]);
}
