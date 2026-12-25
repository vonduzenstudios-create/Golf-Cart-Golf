// Mad Science Lab: steel platforms over a vat of glowing acid. Past the flasks is the mixing room: the big screen shows
// two colours, and the teleporter that matches their mixture jumps ahead while the others lead to the centrifuge. Then
// comes a rack of five test tubes, each full of something different, a magnet bridge with no rails that drags the ball
// from side to side, and a bubbling volcano with the cup at the top.
// In game you look down +z, so +x is on your left.
import { SURF, DT } from '../constants.js';
import { smoothstep, qYaw } from '../math.js';
import { boxKit, polyLen, funnel } from './boxkit.js';
import { RECT, DISC, inside, ground, outline, aimer, boundsOf, PLAIN, CART_GAP } from './track.js';

const tee = { x: 0, z: 0 };
const hole = { x: 121, z: 275 };
const ACID_Y = -4.5;
const DISH = { x: 0, z: 147, r: 28 };
const CONE = { r0: 6.5, r1: 15, h: 2.4 }; // the volcano: crater rim radius, foot radius, height
const dDish = (x, z) => Math.hypot(x - DISH.x, z - DISH.z), dHole = (x, z) => Math.hypot(x - hole.x, z - hole.z);
const RACK = { x0: 47, x1: 103, z0: 133, z1: 161, n: 5 };
const MAG = RECT(113, 129, 161, 249, { surf: SURF.BRIDGE, edge: null });
const areas = [
  DISC(DISH.x, DISH.z, DISH.r, { surf: SURF.FAIRWAY, y: (x, z) => -1.2 * (1 - smoothstep(7, 24, dDish(x, z))) }),
  DISC(121, 271, 27, { surf: SURF.GREEN, y: (x, z) => CONE.h * (1 - smoothstep(CONE.r0, CONE.r1, dHole(x, z))) + funnel(hole, x, z, 0.8, CONE.r0) }),
  RECT(-13, 13, -19, 61, { surf: SURF.FAIRWAY }),
  RECT(-19, 19, 61, 105, { surf: SURF.PATH }),
  RECT(-9, 9, 105, 125, { surf: SURF.BRIDGE }),
  RECT(23, 135, 133, 161, { surf: SURF.FAIRWAY }),
  MAG,
];
const { at, heightAt, maskAt } = ground(areas);

// ------------------------------------------------------------------ test tubes: across the rack, lowest z first
const TW = (RACK.z1 - RACK.z0) / RACK.n;
const tubes = [
  { id: 'back', color: '#49c8ff', push: -1 }, { id: 'goo', color: '#ff5ad1' }, { id: 'fizz', color: '#7dff4a', push: 1 }, { id: 'back', color: '#49c8ff', push: -1 }, { id: 'plain', color: '#e8eef8' },
].map((t, i) => ({ ...t, z0: RACK.z0 + i * TW, z1: RACK.z0 + (i + 1) * TW }));
const tubeAt = (x, z) => (x > RACK.x0 && x < RACK.x1 ? tubes.find((t) => z >= t.z0 && z < t.z1) : null);
function surfaceAt(x, z) {
  if (Math.abs(x) < 10 && z < 8) return SURF.TEE;
  if (tubeAt(x, z)?.id === 'goo') return SURF.SYRUP;
  return at(x, z)?.surf ?? SURF.ROCK;
}
// The magnets: four stretches of the bridge, each pulling the opposite way to its neighbours, all swapping over in time.
const MAGNET = { z0: 169, len: 18, n: 4, period: 8, a: 5, max: 8 };
export const magnetPull = (i, tick) => (i % 2 ? -1 : 1) * Math.sin(((tick * DT) / MAGNET.period) * Math.PI * 2);
function ballPush(x, z, tick = 0) {
  const t = tubeAt(x, z);
  if (t?.push) return { x: t.push, z: 0, a: t.push > 0 ? 30 : 16, max: t.push > 0 ? 30 : 11 };
  const i = Math.floor((z - MAGNET.z0) / MAGNET.len);
  if (!inside(MAG, x, z) || i < 0 || i >= MAGNET.n) return null;
  const k = magnetPull(i, tick);
  return { x: Math.sign(k), z: 0, a: Math.abs(k) * MAGNET.a, max: MAGNET.max };
}

// ------------------------------------------------------------------ teleporters
// The recipe on the screen changes every few seconds. Slot k of the cycle has mixture k, and only portal k jumps ahead.
const MIX = { period: 14, recipes: [['#ff4b3e', '#ffd23f'], ['#ffd23f', '#3f8fe8'], ['#ff4b3e', '#3f8fe8']] };
const AHEAD = { x: 29, y: 0, z: 147, yaw: Math.PI / 2, speed: 14 }, SIDE = { x: 0, y: 0, z: 107, yaw: 0, speed: 20 };
const portals = [['#ff8a1c', 11.5], ['#3fdc5a', 0], ['#b04bff', -11.5]].map(([color, x], i) => ({
  x, y: 0, z: 101.6, yaw: 0, r: 3, only: 'ball', color, to: AHEAD, cycle: { period: MIX.period, to: MIX.recipes.map((_, k) => (k === i ? AHEAD : SIDE)) },
}));

// ------------------------------------------------------------------ walls and flasks
const { decks, wall, post } = boxKit();
outline(areas, heightAt, decks, { slick: true, bounce: 0.75, open: [] });
for (const d of decks) if (d.z > 161 || dDish(d.x, d.z) < DISH.r + 1) d.kind = 'glass';
// The bridge has rails only along its two ends.
for (const x of [113.3, 128.7]) for (const [a, b] of [[161, MAGNET.z0 + MAGNET.len], [MAGNET.z0 + MAGNET.len * 3, 247]]) wall(x, a, x, b, { kind: 'piperail', h: 1.6, t: 0.5, slick: true });
wall(-19, 104.4, 19, 104.4, { h: 6, kind: 'backwall', gaps: [-5.75, 5.75].map((x) => [19 + x - CART_GAP / 2, 19 + x + CART_GAP / 2]) });
const BANK = { kind: 'bank', h: 2.8, slick: true, bounce: 0.95 };
wall(116, 133.4, 134.6, 152, BANK);
for (let i = 1; i < RACK.n; i++) wall(RACK.x0, RACK.z0 + i * TW, RACK.x1, RACK.z0 + i * TW, { kind: 'tube', h: 2.2, t: 0.4, slick: true });
// Bubbling flasks stand about the tee lane as bumpers.
const flasks = [[0, 20, 2.3, '#7dff4a'], [-7.6, 31, 1.9, '#ff5ad1'], [7.6, 31, 1.9, '#ffb52e'], [0, 43, 2.1, '#49c8ff'], [-6.4, 54, 1.7, '#b48cff']].map(([x, z, r, color]) => ({ x, z, r, color }));
for (const f of flasks) post(f.x, f.z, f.r, 3.4, 'flask');

// ------------------------------------------------------------------ machines
const ROTOR = { arms: 3, len: 14 };
const rotorBoxes = [];
for (let k = 0; k < ROTOR.arms; k++) {
  const a = (k / ROTOR.arms) * Math.PI * 2, c = ROTOR.len / 2 + 0.6;
  rotorBoxes.push({ x: Math.sin(a) * c, y: 0, z: Math.cos(a) * c, hx: 0.7, hy: 1.25, hz: ROTOR.len / 2 - 0.6, q: qYaw(a) });
}
rotorBoxes.push({ x: 0, y: 0.4, z: 0, hx: 1.6, hy: 1.7, hz: 1.6 });
const PEND = { len: 10.4, r: 1.5 };
const movers = [
  // A stirring rod sweeps the mixing room.
  { id: 'stirrer', part: 'stirrer', x: 0, y: 1.5, z: 82, axis: { x: 0, y: 1, z: 0 }, spin: 0.9, len: 8, boxes: [{ x: 0, y: 0, z: 0, hx: 8, hy: 1, hz: 0.6 }] },
  { id: 'rotor', part: 'rotor', x: DISH.x, y: 0.45, z: DISH.z, axis: { x: 0, y: 1, z: 0 }, spin: 0.75, ...ROTOR, boxes: rotorBoxes },
  // The electrode swings across the foot of the volcano.
  { id: 'electrode', part: 'electrode', x: 121, y: 12.4, z: 250, axis: { x: 0, y: 0, z: 1 }, swing: 0.7, period: 3.6, ...PEND, boxes: [{ x: 0, y: -PEND.len, z: 0, hx: PEND.r, hy: PEND.r, hz: PEND.r * 0.8 }, { x: 0, y: -PEND.len / 2, z: 0, hx: 0.2, hy: PEND.len / 2 - 1, hz: 0.2 }] },
];

const path = [[0, -10], [0, 147], [121, 147], [121, 275]];
const cartPath = [[0, 8], [5.4, 20], [0, 31], [4.6, 43], [2, 56], [10, 70], [13, 84], [5.75, 97], [5.75, 107], [0, 116], [10, 126], [20, 136], [30, 146], [40, 157], [106, 158], [118, 160], [121, 172], [121, 240], [121, 262]];
const look = {
  sky: ['#070b12', '#12303a', '#1f6b4a'], fog: ['#143a36', 150, 640], sun: '#d6ffe8', sunDir: [0.35, 0.85, -0.4], hemi: ['#b8ffe0', '#3a2a66', 1.2], sunI: 1.5,
  cliff: '#39424f', clouds: { n: 0 }, night: true, sea: true, aurora: false,
  surf: { [SURF.ROCK]: '#39424f', [SURF.PATH]: '#8a7cc0', [SURF.FAIRWAY]: '#5a6b8c', [SURF.GREEN]: '#48c79a', [SURF.TEE]: '#8f6bd6', [SURF.BRIDGE]: '#7d879c', [SURF.SYRUP]: '#d94fae' },
  flag: '#9dff3a', swatch: 'linear-gradient(#12303a 40%, #c04bff 40% 48%, #5a6b8c 48% 78%, #7dff4a 78%)',
};
const aimAt = aimer([
  [RECT(-13, 13, -30, 61), [0, 66]], [RECT(-19, 19, 61, 105), [0, 100]], [RECT(-28, 24, 105, 176), [32, 147]], [RECT(24, 108, 133, 161), [122, 147]],
  [RECT(108, 135, 133, 161), [121, 172]], [RECT(114, 128, 161, 244), [121, 250]],
], hole);

export default {
  ...PLAIN,
  id: 'lab', name: 'Mad Science Lab', par: 7, theme: 'lab', music: 'haunted', look, decor: 'lab', loft: 0.2,
  describe: 'Mix the two colours on the screen to find the right teleporter, choose a test tube, hold your line on the magnet bridge and climb the volcano to the cup.',
  length: Math.round(polyLen(path) - 10), bounds: boundsOf(areas),
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, killY: ACID_Y - 2.5, acidY: ACID_Y, path, cartPath, aimAt,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt,
  decks, movers, portals, ballPush, flasks, areas, dish: DISH, mix: MIX, rack: RACK, tubes, magnet: MAGNET, bridge: MAG, cone: CONE,
};
