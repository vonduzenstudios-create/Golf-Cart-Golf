// Ninja Dojo: a walled garden on a mountain top at sunset. Past two bamboo turnstiles, bounce off the giant taiko drums
// at each corner, cross the koi pond by its arched bridge, slip under a swinging temple log, climb the temple steps and
// thread two rows of sliding screens to the sumo ring where the cup is. A moon gate behind the second turnstile is
// the ninja's way round the pond and the steps.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, smoothstep, mulberry32, lerp, qFromAxisAngle } from '../math.js';
import { PUTT_LOFT, collector, cupDish, floorPlan, polyLen, roundRectDist } from './adventure-kit.js';

const tee = { x: 0, z: 0 };
const hole = { x: -32, z: 184 };
const HIGH = 4; // the temple terrace
const STEPS = { z0: 128, z1: 142 };
const POND = { x0: 23, x1: 67, z0: 79, z1: 101, bed: -4, bank: 11 };
const POND_Y = -1.7;
const RING = { r: 10, foot: 14, y: 0.9 }; // the sumo ring

const pondY = (x) => POND.bed * Math.min(smoothstep(POND.x0, POND.x0 + POND.bank, x), 1 - smoothstep(POND.x1 - POND.bank, POND.x1, x));
const ringY = (x, z) => HIGH + RING.y * (1 - smoothstep(RING.r, RING.foot, Math.hypot(x - hole.x, z - hole.z))) + cupDish(x, z, hole, 0.35, 8);
const GARDEN = { x0: -13, x1: 13, z0: -21, z1: 101 };
const STREAM = { x0: -13, x1: 107, z0: 79, z1: 101, y: pondY };
const CLIMB = { x0: 85, x1: 107, z0: 79, z1: 203, y: (x, z) => HIGH * smoothstep(STEPS.z0, STEPS.z1, z) };
const HALL = { x0: 1, x1: 107, z0: 181, z1: 203, y: HIGH };
const COURT = { x0: -57, x1: -3, z0: 159, z1: 209, y: ringY };
const plan = floorPlan([GARDEN, STREAM, CLIMB, HALL, { x0: -3, x1: 1, z0: 183, z1: 201, y: HIGH }, COURT]);
const inRect = (x, z, r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;

const maskAt = (x, z) => Math.min(plan.dist(x, z) - 9, roundRectDist(x, z, { x0: 13, x1: 90, z0: 95, z1: 185 }, 4)) < fbm(x / 7, z / 7, 3) * 1.6;
const heightAt = (x, z) => (plan.dist(x, z) < 1.6 ? plan.floorAt(x, z) : HIGH * smoothstep(118, 160, z));
const SAND = { x0: 87, x1: 105, z0: 96, z1: 124 };
function surfaceAt(x, z) {
  if (plan.dist(x, z) > 1) return SURF.ROUGH;
  if (inRect(x, z, POND)) return SURF.ROCK;
  if (Math.abs(x) < 10 && z > -16 && z < 6) return SURF.TEE;
  if (roundRectDist(x, z, SAND, 6) < 0) return SURF.SAND;
  return SURF.GREEN;
}
const WET = { x0: POND.x0 + 4.9, x1: POND.x1 - 4.9 };
const wetDist = (x, z) => (z < POND.z0 - 1.5 || z > POND.z1 + 1.5 ? 3 : Math.max(WET.x0 - x, x - WET.x1));
const waters = [{ level: POND_Y, depth: POND_Y - POND.bed, box: { minX: POND.x0, maxX: POND.x1, minZ: POND.z0 - 1, maxZ: POND.z1 + 1 }, contains: (x, z) => wetDist(x, z) < 0, dist: wetDist }];

// ------------------------------------------------------------------ colliders
const { decks, solids, box, wall, plank, post, planWalls, bank } = collector();
const walls = planWalls(plan, () => ({ h: 3.4, t: 2, cap: 0.9, foot: 4.5, kind: 'gardenwall' }));
// Giant drums across the corners throw a ball on down the next lane.
const drum = (x, z, x2, z2, y) => ({ x, z, x2, z2, y, r: 0.8, h: 5.2, kick: 24 });
const posts = [drum(-13, 87, 1, 101, 0), drum(93, 79, 107, 93, 0), drum(107, 189, 93, 203, HIGH)];
// A steep bank fills the corner behind each one, so nothing can land there and get stuck.
for (const [x, z, ix, iz, y] of [[-13, 101, 1, -1, 0], [107, 79, -1, 1, 0], [107, 203, -1, -1, HIGH]]) bank(x, z, ix, iz, 14, y, 5.2, 'drumbank', { bounce: 0.6, friction: 0.2 });

// The arched bridge.
const ARCH = { x0: 20, x1: 70, z: 90, hw: 3.4, rise: 3.4, n: 18 };
const archY = (x) => 0.1 + ARCH.rise * (1 - ((2 * x - ARCH.x0 - ARCH.x1) / (ARCH.x1 - ARCH.x0)) ** 2);
for (let i = 0; i < ARCH.n; i++) {
  const w = (ARCH.x1 - ARCH.x0) / ARCH.n, xa = ARCH.x0 + w * i, xb = xa + w;
  const a = { x: xa, y: archY(xa), z: ARCH.z }, b = { x: xb, y: archY(xb), z: ARCH.z };
  plank(a, b, ARCH.hw, 'arch');
  for (const s of [-1, 1]) plank(a, b, 0.25, 'archrail', { t: 1.7, up: 1.7, side: s * (ARCH.hw + 0.2), friction: 0.2 });
}
// The pond's current brings a ball back to the near bank and up on to the grass.
const ballPush = (x, z) => {
  if (x < POND.x0 - 2 || x > POND.x1 - 6 || z < POND.z0 || z > POND.z1) return null;
  const off = z - ARCH.z;
  if (x < WET.x0 + 5) return Math.abs(off) < ARCH.hw + 0.9 ? null : { x: -1, z: 0, a: 24, max: 7 };
  return Math.abs(off) < 6 ? { x: -0.5, z: off < 0 ? -0.86 : 0.86, a: 14, max: 8 } : { x: -1, z: 0, a: 14, max: 8 };
};

// Rocks in the raked sand, stone lanterns, cherry trees.
const rocks = [[91, 101, 1.9], [101, 119, 2.1], [102, 100, 1.3]];
for (const [x, z, r] of rocks) solids.push({ shape: 'ball', x, y: r * 0.3, z, r, kind: 'rock' });
const lanterns = [[-9, 66], [9, 66], [16, 82], [16, 98], [74, 82], [74, 98], [88, 146], [104, 146], [-8, 164], [-8, 204], [-52, 164], [-52, 204]];
for (const [x, z] of lanterns) post(x, z, 1.1, heightAt(x, z), 4.4, 'lantern', { bounce: 0.7 });
const torii = { x: 96, z: 110, hw: 9.6, h: 13 };
for (const s of [-1, 1]) post(torii.x + s * torii.hw, torii.z, 0.7, 0, torii.h, 'torii');

// Two rows of screens across the hall. Each row has two doorways and one sliding screen, so one side is always open.
const ROWS = [70, 34], DOORS = [187, 197], BAY = 8;
for (const x of ROWS) for (const [z0, z1] of [[181, 183], [191, 193], [201, 203]]) box(x - 0.7, x + 0.7, HIGH, HIGH + 7, z0, z1, 'pillar', { bounce: 0.7 });

// Straw bales round the sumo ring, open in three places but not on the straight line from the door.
const bales = [], GAPS = [60, 182, 300];
const DOOR_A = Math.atan2(-3 - hole.x, 192 - hole.z);
for (let i = 0; i < 26; i++) {
  const a = DOOR_A + (i / 26) * Math.PI * 2, k = ((i / 26) * 360 + 360) % 360;
  if (GAPS.some((g) => Math.abs(k - g) < 25)) continue;
  bales.push({ x: hole.x + Math.sin(a) * RING.r, z: hole.z + Math.cos(a) * RING.r, a });
}
for (const b of bales) post(b.x, b.z, 0.95, HIGH + 0.2, 2.6, 'bale', { bounce: 0.4 });

// ------------------------------------------------------------------ the moon gate
const portals = [{ x: 7.5, z: GARDEN.z1 - 2, y: 0, yaw: 0, r: 2.7, to: { x: 96, z: 150, y: HIGH, yaw: 0 } }];

// ------------------------------------------------------------------ moving parts
const arms = (n, len, hy = 0.6) => Array.from({ length: n }, (_, i) => ({ x: 0, y: 0, z: 0, hx: len, hy, hz: 0.32, q: qFromAxisAngle({ x: 0, y: 1, z: 0 }, (i * Math.PI) / n) }));
const movers = [
  { id: 'turnstile', x: -5, y: 1.7, z: 28, axis: { x: 0, y: 1, z: 0 }, spin: 0.6, phase: 0.3, boxes: arms(2, 6) },
  { id: 'turnstile', x: 5, y: 1.7, z: 48, axis: { x: 0, y: 1, z: 0 }, spin: -0.6, phase: 0.9, boxes: arms(2, 6) },
  { id: 'log', x: torii.x, y: 12, z: torii.z, axis: { x: 0, y: 0, z: 1 }, swing: 0.62, period: 4.4, boxes: [{ x: 0, y: -9.7, z: 0, hx: 2.6, hy: 1.1, hz: 1.1 }] },
  ...ROWS.map((x, i) => ({ id: 'shoji', x, y: HIGH + 3.3, z: DOORS[0], slide: { x: 0, y: 0, z: DOORS[1] - DOORS[0] }, period: 12, offset: i * 0.5, boxes: [{ x: 0, y: 0, z: 0, hx: 0.22, hy: 3.1, hz: BAY / 2 - 0.1 }] })),
  { id: 'dummy', x: -14, y: HIGH + 1.8, z: 192, axis: { x: 0, y: 1, z: 0 }, spin: 1.1, boxes: arms(3, 3.4, 0.45) },
];
post(-14, 192, 0.9, HIGH, 5.4, 'dummy');

// ------------------------------------------------------------------ scenery
const rng = mulberry32(47);
const props = [];
const cherries = [[-19, 14, 1.1], [19, 34, 1], [-19, 70, 1.2], [22, 110, 1.3], [60, 110, 1.1], [78, 134, 1.2], [70, 172, 1.2], [20, 172, 1.3], [-62, 154, 1.1], [112, 140, 1], [112, 86, 1.1], [26, 72, 1]];
for (const [x, z, s] of cherries) post(x, z, 0.8 * s, heightAt(x, z), 5 * s, 'cherry');
for (let i = 0; i < 400 && props.length < 70; i++) {
  const x = lerp(-66, 114, rng()), z = lerp(-28, 214, rng());
  if (plan.dist(x, z) < 4 || !maskAt(x - 2, z - 2) || !maskAt(x + 2, z + 2) || Math.hypot(x - 48, z - 140) < 17) continue;
  props.push({ kind: ['plant', 'grass', 'bush', 'rock'][Math.floor(rng() * 4)], x, z, y: heightAt(x, z), s: 0.7 + rng() * 0.5, rot: rng() * 6, v: Math.floor(rng() * 1000) });
}
for (const [x, z] of [[31, 82], [36, 98], [44, 81.5], [52, 97.5], [58, 83], [40, 85], [55, 100]]) props.push({ kind: 'lilypad', x, z, y: POND_Y + 0.06, s: 1.2, rot: rng() * 6, v: 0 });

const path = [[0, 0], [0, 90], [96, 90], [96, 192], [-3, 192], [hole.x, hole.z]];
const cartPath = [[7, 24], [6, 34], [-7, 44], [-7, 54], [0, 66], [4, 84], [14, 90], [72, 90], [90, 95], [96, 110], [96, 144], [96, 180], [88, 189], [78, 187], [70, 187], [52, 191], [34, 197], [12, 194], [-2, 194], [-12, 201], [-20, 200], [-31, 187]];
function aimAt(x, z) {
  const to = (a, b) => ({ x: a, z: b });
  if (x < 14 && z < 80) return z < 28 ? to(7, 34) : z < 48 ? to(-7, 54) : to(-6, 94);
  if (z < 102 && x < 18) return to(20, 90);
  if (z < 102 && x < 84) return to(100, 90);
  if (x > 84 && z < 181) return to(z > 104 && z < 125 ? 96 : 98, z < 100 ? 125 : 196);
  if (x > 1) { const next = ROWS.find((r) => r < x - 1); return next ? to(next, Math.abs(z - DOORS[0]) < Math.abs(z - DOORS[1]) ? DOORS[0] : DOORS[1]) : to(-3, 192); }
  // Outside the bales, point at the nearest way in.
  if (Math.hypot(x - hole.x, z - hole.z) < RING.r) return to(hole.x, hole.z);
  const a = Math.atan2(x - hole.x, z - hole.z), off = (g) => Math.abs(Math.atan2(Math.sin(a - DOOR_A - g * Math.PI / 180), Math.cos(a - DOOR_A - g * Math.PI / 180)));
  const g = DOOR_A + GAPS.reduce((p, q) => (off(q) < off(p) ? q : p)) * Math.PI / 180, r = off((g - DOOR_A) * 180 / Math.PI) < 0.35 ? RING.r - 2 : RING.r + 6;
  return to(hole.x + Math.sin(g) * r, hole.z + Math.cos(g) * r);
}

export default {
  id: 'dojo', name: 'Ninja Dojo', par: 7, theme: 'dojo', music: 'sky', decor: 'dojo',
  describe: 'Bounce off giant taiko drums, cross the koi pond, climb the temple steps and thread the sliding screens to the sumo ring.',
  look: {
    swatch: 'linear-gradient(#f7a48b 42%, #d8433b 42% 50%, #3a9bb5 50% 66%, #6fae5a 66%)',
    sky: ['#5f74c0', '#fbd0c0', '#ffe9d2'], fog: ['#f7d3c4', 220, 800], sun: '#ffd3a0', sunDir: [-0.42, 0.75, 0.38], hemi: ['#ffe6dc', '#76805e', 1.1], sunI: 2.0,
    cliff: '#7a6d66', clouds: { n: 70, y: [-55, -28], color: '#ffe3d6' }, sea: true,
    surf: { [SURF.ROUGH]: '#5d9450', [SURF.FAIRWAY]: '#6fb457', [SURF.GREEN]: '#74b95b', [SURF.TEE]: '#b8372f', [SURF.PATH]: '#a9a59c', [SURF.SAND]: '#efe6d2', [SURF.ROCK]: '#8b9385' },
    // Moss lawns below, stone steps, tatami mats in the hall and packed clay in the sumo ring.
    tint(x, z, s) {
      if (s !== SURF.GREEN) return null;
      if (inRect(x, z, COURT)) { const d = Math.hypot(x - hole.x, z - hole.z); return d < RING.foot ? (d < 9 ? '#d9b27c' : '#c99f68') : (Math.floor(x / 4) + Math.floor(z / 4)) & 1 ? '#a7a093' : '#9d9689'; }
      if (z > 180 && x < 84) return (Math.floor(x / 4) + Math.floor(z / 8)) & 1 ? '#c9c27a' : '#bdb56c';
      if (x > 84 && z > STEPS.z0 - 1) return z < STEPS.z1 + 1 ? (Math.floor(z / 2) & 1 ? '#b7b1a5' : '#8f897e') : (Math.floor(x / 4) + Math.floor(z / 4)) & 1 ? '#aaa498' : '#9f998d';
      return null;
    },
    flag: '#e23b2e',
  },
  length: Math.round(polyLen(path)), bounds: { minX: -72, maxX: 122, minZ: -36, maxZ: 224 }, cell: 2, loft: PUTT_LOFT,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, aimAt,
  killY: -14, waterY: null, waters, ponds: [], lakes: [], path, cartPath,
  waterAt: (x, z) => (wetDist(x, z) < 0.4 ? POND_Y : null), inWater: (x, z) => wetDist(x, z) < 3,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt,
  props, decks, solids, movers, portals, posts, ballPush,
  walls, pond: POND, pondY: POND_Y, high: HIGH, steps: STEPS, rows: ROWS, doors: DOORS, bay: BAY, hall: HALL, court: COURT, ring: RING, bales, drums: posts, lanterns, rocks, cherries, torii, sand: SAND, arch: ARCH, archY,
};
