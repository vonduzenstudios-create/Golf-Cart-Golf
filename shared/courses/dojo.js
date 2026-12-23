// Ninja Dojo: a walled mountain-top garden at sunset, played as a U round a koi pond. Slip past two bamboo turnstiles,
// then choose: over the arched bridge, or the long way through the raked sand under a swinging temple log. The cup is in
// the dojo's training yard, behind sliding screens that nearly always leave a doorway open. A hole for touch, not
// power: anything over the garden wall drops into the clouds.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, smoothstep, mulberry32, lerp, qFromAxisAngle } from '../math.js';
import { collector, cupDish, polyLen, rectDist, roundRectDist } from './adventure-kit.js';

const tee = { x: 0, z: 0 };
const hole = { x: 60, z: 4 };
const GARDEN = { x0: -17, x1: 77, z0: -24, z1: 95 };
const POND = { x0: 17, x1: 43, z0: -10, z1: 58, rad: 11, bed: -3, bank: 8 };
const POND_Y = -0.7, SHORE = 2.62; // the bank meets the water this far in from the pond's edge
const HALL = { x0: 46, x1: 74, z0: -16, z1: 32, wallH: 9 };
const SAND = { x0: 6, x1: 54, z0: 69, z1: 89 };

const pondEdge = (x, z) => roundRectDist(x, z, POND, POND.rad);
const maskAt = (x, z) => roundRectDist(x, z, GARDEN, 6) < 4 + fbm(x / 7, z / 7, 3);
const inHall = (x, z) => x > HALL.x0 - 1 && x < HALL.x1 + 1 && z > HALL.z0 && z < HALL.z1 + 2;
function heightAt(x, z) {
  const d = pondEdge(x, z);
  if (d < 0) return POND.bed * smoothstep(0, POND.bank, -d);
  return inHall(x, z) ? cupDish(x, z, hole) : 0;
}
function surfaceAt(x, z) {
  if (inHall(x, z)) return SURF.GREEN;
  if (pondEdge(x, z) < 1) return SURF.ROCK;
  if (Math.abs(x) < 10 && z > -16 && z < 6) return SURF.TEE;
  if (roundRectDist(x, z, SAND, 6) < 0) return SURF.SAND;
  if (rectDist(x, z, GARDEN) > 0) return SURF.ROUGH;
  return z > 60 || (x > 43 && z < 40) ? SURF.PATH : SURF.FAIRWAY;
}
const wetDist = (x, z) => pondEdge(x, z) + SHORE;
const waters = [{ level: POND_Y, depth: POND_Y - POND.bed, box: { minX: 16, maxX: 44, minZ: -11, maxZ: 59 }, contains: (x, z) => wetDist(x, z) < 0, dist: wetDist }];

// ------------------------------------------------------------------ colliders
const { decks, solids, box, wall, plank, post, hull } = collector();
// The garden wall. Bamboo screens behind the long shots make it taller where balls fly.
const G = GARDEN;
wall(G.x0, G.z0, G.x1, G.z0, 'gardenwall', { h: 3.4, t: 1.2 });
wall(G.x0, G.z0, G.x0, G.z1, 'gardenwall', { h: 3.4, t: 1.2 });
wall(G.x1, G.z0, G.x1, G.z1, 'gardenwall', { h: 3.4, t: 1.2 });
wall(G.x0, G.z1, G.x1, G.z1, 'gardenwall', { h: 3.4, t: 1.2 });
wall(G.x0, G.z1, G.x1, G.z1, 'bamboo', { y: 3.4, h: 7.6, t: 0.8 });
wall(G.x1, G.z0, G.x1, G.z1, 'bamboo', { y: 3.4, h: 5.6, t: 0.8 });
wall(G.x0, 20, G.x0, G.z1, 'bamboo', { y: 3.4, h: 5.6, t: 0.8 });
// Smooth the two far corners so a firm putt carries round.
wall(G.x0, 78, 0, G.z1, 'gardenwall', { h: 3.4, t: 1.2, bounce: 0.7 });
wall(60, G.z1, G.x1, 78, 'gardenwall', { h: 3.4, t: 1.2, bounce: 0.7 });

// The dojo: a tall hall wall on the pond side, a front with three doorways, and a tiled roof over the front.
const H = HALL;
box(H.x0 - 1.2, H.x0, -0.5, H.wallH, H.z0, H.z1 + 2, 'hall');
box(H.x1, G.x1, -0.5, 6.5, H.z1 - 1, H.z1 + 2, 'hall');
wall(H.x0 - 1.2, H.z0, G.x1, H.z0, 'hall', { h: 5, t: 1.2 });
const BAY = 28 / 3, bays = [0, 1, 2].map((i) => H.x0 + BAY * (i + 0.5));
for (const x of [H.x0 + BAY, H.x0 + BAY * 2]) box(x - 0.6, x + 0.6, 0, 6.5, H.z1 - 1, H.z1 + 2, 'pillar');
box(H.x0, H.x1, 6.5, 8, H.z1 - 1, H.z1 + 2, 'hall');
hull([H.z1 - 4.5, H.z1 + 5.5].flatMap((z) => [[H.x0 - 3, 8, z], [G.x1 + 0.5, 8, z]]).concat([[H.x0 - 1, 13, H.z1 + 0.5], [G.x1 - 1.5, 13, H.z1 + 0.5]]), 'roof');
// Training posts in the yard.
const dummies = [[60, 17], [51.5, 9], [68.5, 9]];
for (const [x, z] of dummies) post(x, z, 0.9, 0, 5, 'dummy');

// The arched bridge.
const ARCH = { x0: 14, x1: 46, z: 47, hw: 3.3, rise: 3.2, n: 14 };
const archY = (x) => 0.1 + ARCH.rise * (1 - ((2 * x - ARCH.x0 - ARCH.x1) / (ARCH.x1 - ARCH.x0)) ** 2);
for (let i = 0; i < ARCH.n; i++) {
  const w = (ARCH.x1 - ARCH.x0) / ARCH.n, xa = ARCH.x0 + w * i, xb = xa + w;
  const a = { x: xa, y: archY(xa), z: ARCH.z }, b = { x: xb, y: archY(xb), z: ARCH.z };
  plank(a, b, ARCH.hw, 'arch');
  for (const s of [-1, 1]) plank(a, b, 0.25, 'archrail', { t: 1.7, up: 1.7, side: s * (ARCH.hw + 0.2), friction: 0.2 });
}
// Stone lanterns and garden rocks.
const lanterns = [[52, 52], [69, 47], [-14, 6], [14, 66], [46, 66], [14, -14], [72, 72]];
for (const [x, z] of lanterns) post(x, z, 1.1, 0, 4.4, 'lantern');
const rocks = [[16, 79, 2.4], [42, 84, 2.1], [45, 74, 1.7], [13, 86, 1.4]];
for (const [x, z, r] of rocks) solids.push({ shape: 'ball', x, y: r * 0.35, z, r, kind: 'rock' });
const cherries = [[-12, 62, 1.1], [71, 58, 1], [12, -20, 1], [-13, 88, 1.2], [73, 90, 1.2], [38, -18, 1.1], [10, 58, 0.9]];
for (const [x, z, s] of cherries) post(x, z, 0.8 * s, 0, 5 * s, 'cherry');
const torii = { x: 30, z: 79, hw: 11.5, h: 13 };
for (const s of [-1, 1]) post(torii.x, torii.z + s * torii.hw, 0.8, 0, torii.h, 'torii');

// ------------------------------------------------------------------ moving parts
const arms = (n, len) => Array.from({ length: n }, (_, i) => ({ x: 0, y: 0, z: 0, hx: len, hy: 0.6, hz: 0.32, q: qFromAxisAngle({ x: 0, y: 1, z: 0 }, (i * Math.PI) / n) }));
const movers = [
  { id: 'turnstile', x: -6, y: 1.7, z: 21, axis: { x: 0, y: 1, z: 0 }, spin: 0.6, phase: 0.3, boxes: arms(2, 7) },
  { id: 'turnstile', x: 6, y: 1.7, z: 36, axis: { x: 0, y: 1, z: 0 }, spin: -0.6, phase: 0.9, boxes: arms(2, 7) },
  { id: 'log', x: torii.x, y: 12, z: torii.z, axis: { x: 1, y: 0, z: 0 }, swing: 0.8, period: 4.4, boxes: [{ x: 0, y: -9.7, z: 0, hx: 1.1, hy: 1.1, hz: 2.6 }] },
  // Each screen slides between two of the three doorways, on its own track.
  { id: 'shoji', x: bays[0], y: 3.25, z: H.z1 - 0.2, slide: { x: BAY, y: 0, z: 0 }, period: 10, boxes: [{ x: 0, y: 0, z: 0, hx: BAY / 2 - 0.3, hy: 3.15, hz: 0.22 }] },
  { id: 'shoji', x: bays[1], y: 3.25, z: H.z1 + 1.2, slide: { x: BAY, y: 0, z: 0 }, period: 10, offset: 0.25, boxes: [{ x: 0, y: 0, z: 0, hx: BAY / 2 - 0.3, hy: 3.15, hz: 0.22 }] },
];

const rng = mulberry32(47);
const props = [];
for (let i = 0; i < 26; i++) {
  const a = rng() * 2 * (26 + 68), side = rng() < 0.5; // plants round the pond's edge
  const x = a < 26 ? POND.x0 + a : side ? POND.x0 + 1 : POND.x1 - 1, z = a < 26 ? (side ? POND.z0 + 1 : POND.z1 - 1) : lerp(POND.z0 + 8, POND.z1 - 8, rng());
  if (Math.abs(z - ARCH.z) < 6 || pondEdge(x, z) > 1) continue;
  props.push({ kind: rng() < 0.6 ? 'plant' : 'grass', x, z, y: heightAt(x, z), s: 0.8 + rng() * 0.5, rot: rng() * 6, v: Math.floor(rng() * 1000) });
}
for (const [x, z] of [[24, 10], [35, 22], [27, 34], [36, 4], [25, 20]]) props.push({ kind: 'lilypad', x, z, y: POND_Y + 0.06, s: 1.2, rot: rng() * 6, v: 0 });

const path = [[0, 0], [0, 62], [6, 64], [54, 64], [60, 60], [60, 4]];
const cartPath = [[7, 8], [8, 22], [0, 30], [-9, 36], [-6, 52], [4, 63], [50, 63], [60, 56], [60, 34], [60, 26], [56, 16], [59, 6]];

export default {
  id: 'dojo', name: 'Ninja Dojo', par: 4, theme: 'dojo', music: 'sky', decor: 'dojo',
  describe: 'Round the koi pond with a light touch: bamboo turnstiles, a swinging log, an arched bridge and sliding dojo doors.',
  look: {
    swatch: 'linear-gradient(#f7a48b 42%, #d8433b 42% 50%, #3a9bb5 50% 66%, #6fae5a 66%)',
    sky: ['#5f74c0', '#fbd0c0', '#ffe9d2'], fog: ['#f7d3c4', 200, 760], sun: '#ffd3a0', sunDir: [-0.5, 0.6, 0.45], hemi: ['#ffe6dc', '#76805e', 1.1], sunI: 2.0,
    cliff: '#7a6d66', clouds: { n: 70, y: [-55, -28], color: '#ffe3d6' }, sea: true,
    surf: { [SURF.ROUGH]: '#5d9450', [SURF.FAIRWAY]: '#6fb457', [SURF.GREEN]: '#c9c27a', [SURF.TEE]: '#b8372f', [SURF.PATH]: '#a9a59c', [SURF.SAND]: '#efe6d2', [SURF.ROCK]: '#8b9385' },
    flag: '#e23b2e',
  },
  length: Math.round(polyLen(path)), bounds: { minX: -28, maxX: 88, minZ: -36, maxZ: 106 }, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, aimNear: 45, aimAhead: 34,
  killY: -14, waterY: null, waters, ponds: [], lakes: [], path, cartPath,
  waterAt: (x, z) => (wetDist(x, z) < 0.4 ? POND_Y : null), inWater: (x, z) => wetDist(x, z) < 3,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt,
  props, decks, solids, movers,
  pond: POND, pondY: POND_Y, hall: HALL, bays, bay: BAY, dummies, lanterns, rocks, cherries, torii, sand: SAND, garden: GARDEN, arch: ARCH,
};
