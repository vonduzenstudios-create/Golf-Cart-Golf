// Kitchen Counter: breakfast time, and you are the size of a sugar cube. Weave through spilled cereal, keep clear of
// the milk and the maple syrup, climb the chopping board that bridges the double sink, then go through the toaster
// (the left slot is still hot) to the breakfast plate. The right-hand side of the counter is a long way up.
import { SURF } from '../constants.js';
import { smoothstep } from '../math.js';
import { polyLen, clamp01, rectDist, blobDist, solidsKit, pools } from './household.js';

const tee = { x: 0, z: 0 }, hole = { x: 0, z: 186 };
// The worktop. x1 is the tiled splashback and z1 the side of the fridge; x0 is the open edge.
const TOP = { x0: -30, x1: 32, z0: -28, z1: 212 };
const kit = solidsKit();

// The double sink, with a chopping board laid over the strip between the two basins as a ramp.
const BOARD = { x0: -6, x1: 6, z0: 74, z1: 118, lift: 3 };
const SINKS = [{ x0: 7, x1: 27, z0: 82, z1: 114 }, { x0: -27, x1: -7, z0: 82, z1: 114 }];
const SINK = { depth: 6, bank: 8, level: -1.3 };
const sinkDist = (s, x, z) => rectDist(x, z, s.x0, s.x1, s.z0, s.z1);
const waters = SINKS.map((s) => {
  const inset = (-SINK.level / SINK.depth) * SINK.bank;
  return { box: { minX: s.x0 - 2, maxX: s.x1 + 2, minZ: s.z0 - 2, maxZ: s.z1 + 2 }, level: SINK.level, dist: (x, z) => sinkDist(s, x, z) + inset };
});

const PLATE = { x: hole.x, z: hole.z, r: 20 };
const spills = [
  { kind: 'milk', x: -13, z: 52, r: 10, seed: 1 },
  { kind: 'syrup', x: 15, z: 58, r: 7.5, seed: 4 },
  { kind: 'syrup', x: -13, z: 156, r: 6, seed: 2.6 },
];

function heightAt(x, z) {
  if (x > BOARD.x0 && x < BOARD.x1 && z > BOARD.z0 && z < BOARD.z1) return ((z - BOARD.z0) / (BOARD.z1 - BOARD.z0)) * BOARD.lift;
  for (const s of SINKS) { const e = sinkDist(s, x, z); if (e < 0) return -SINK.depth * clamp01(-e / SINK.bank); }
  // The plate: up over a raised rim, then down into a shallow dish around the cup.
  const r = Math.hypot(x - PLATE.x, z - PLATE.z);
  return 0.9 * (smoothstep(8, PLATE.r - 3, r) - smoothstep(PLATE.r - 3, PLATE.r + 0.5, r));
}

function surfaceAt(x, z) {
  if (Math.hypot(x - PLATE.x, z - PLATE.z) < PLATE.r) return SURF.GREEN;
  if (x > BOARD.x0 && x < BOARD.x1 && z > BOARD.z0 && z < BOARD.z1) return SURF.BRIDGE;
  if (SINKS.some((s) => sinkDist(s, x, z) < 1)) return SURF.ROCK;
  for (const b of spills) if (blobDist(b, x, z) < 0) return b.kind === 'milk' ? SURF.MILK : SURF.SYRUP;
  if (Math.abs(x) < 14 && z > -18 && z < 6) return SURF.TEE;
  return SURF.PATH;
}
const maskAt = (x, z) => x > TOP.x0 && x < TOP.x1 && z > TOP.z0 && z < TOP.z1;

// ------------------------------------------------------------------ colliders
// The splashback, the fridge and the side of the cooker close three sides of the counter.
kit.box(TOP.x1, TOP.x1 + 4, 0, 60, TOP.z0 - 4, TOP.z1 + 4, 'room');
kit.box(TOP.x0 - 4, TOP.x1 + 4, 0, 60, TOP.z1, TOP.z1 + 4, 'room');
kit.box(TOP.x0, TOP.x1, 0, 14, TOP.z0 - 4, TOP.z0, 'room');
// Wooden spoons lie along the open edge. The gap beside the toaster is the short way round, with nothing to stop you.
const EDGE_X = -28;
for (const [a, b] of [[-26, 14], [16, 48], [50, 80], [82, 116], [150, 178], [180, 210]]) kit.wall(EDGE_X, a, EDGE_X, b, { kind: 'spoon' });

// Cereal hoops, big enough to bounce a ball.
const hoops = [[-8, 30, 0], [8, 36, 1], [1, 48, 2], [-20, 34, 3], [21, 43, 1], [5, 63, 0], [-10, 69, 2]].map(([x, z, v]) => ({ x, z, v, r: 2.7 }));
for (const h of hoops) kit.cyl(h.x, h.z, h.r, 1.9, { bounce: 0.75 });
// The cereal box, tipped over on its side against the splashback.
const cereal = { x: 24, z: 24, yaw: 0.22, hx: 6, hy: 3, hz: 9 };
kit.decks.push({ ...cereal, y: cereal.hy, pitch: 0, kind: 'cereal' });

// The toaster stands across the counter with a tunnel under each slot.
const TOASTER = { x0: -14, x1: 19, z0: 134, z1: 148, h: 19, tunnelH: 8, tunnels: [9.5, -4.5], hw: 4.6 };
{
  const T = TOASTER, [a, b] = T.tunnels;
  kit.box(T.x0, b - T.hw, 0, T.h, T.z0, T.z1, 'toaster');
  kit.box(b + T.hw, a - T.hw, 0, T.h, T.z0, T.z1, 'toaster');
  kit.box(a + T.hw, T.x1, 0, T.h, T.z0, T.z1, 'toaster');
  kit.box(T.x0, T.x1, T.tunnelH, T.h, T.z0, T.z1, 'toaster');
}
const things = {
  mug: { x: 26, z: 141, r: 5, h: 10 }, kettle: { x: 24, z: -14, r: 6.5, h: 13 },
  salt: { x: -22, z: 128, r: 2.2, h: 8 }, pepper: { x: 11, z: 158, r: 2.2, h: 8 },
  apple: { x: 24, z: 176, r: 4.6 }, orange: { x: -20, z: 202, r: 4.4 }, egg: { x: 25, z: 200, r: 3.6 },
};
for (const k of ['mug', 'kettle', 'salt', 'pepper']) kit.cyl(things[k].x, things[k].z, things[k].r, things[k].h);
for (const k of ['apple', 'orange', 'egg']) kit.ball(things[k].x, things[k].r * 0.92, things[k].z, things[k].r, { bounce: 0.6 });

// The left slot is still hot: its coils fire a ball out of the far side.
const COIL = { x0: TOASTER.tunnels[0] - 4, x1: TOASTER.tunnels[0] + 4, z0: TOASTER.z0 - 2, z1: TOASTER.z1 };
const ballPush = (x, z) => (x > COIL.x0 && x < COIL.x1 && z > COIL.z0 && z < COIL.z1 ? { x: 0, z: 1, a: 70, max: 27 } : null);

const path = [[0, 0], [0, 118], [-4.5, 130], [-4.5, 152], [0, 170], [0, 186]];
const cartPath = [[0, 0], [0, 22], [14, 30], [15, 40], [9, 48], [-4, 57], [-3, 66], [0, 76], [0, 122], [-4.5, 130], [-4.5, 152], [0, 168], [0, 180]];

export default {
  id: 'kitchen', name: 'Kitchen Counter', par: 3, theme: 'household', music: 'green', decor: 'kitchen',
  describe: 'Breakfast at toy scale. Dodge the spills, climb the chopping board over the sink and go through the toaster to the plate.',
  look: {
    sky: ['#fff4dc', '#ffe9c4', '#f6d8a8'], fog: ['#ffe9c4', 320, 1100], sun: '#ffe9bd', sunDir: [-0.55, 0.8, -0.25], hemi: ['#fff3dc', '#c79a6a', 1.1], sunI: 2.0,
    cliff: '#cfc4b4', clouds: { n: 0 }, sea: true, flag: '#ff4b3e',
    surf: { [SURF.PATH]: '#e8dfd0', [SURF.TEE]: '#5fa8d8', [SURF.GREEN]: '#f7fbff', [SURF.BRIDGE]: '#d49a58', [SURF.ROCK]: '#b9c3cc', [SURF.MILK]: '#e8dfd0', [SURF.SYRUP]: '#e8dfd0' },
    // A woven placemat under the tee, blue bands on the plate and planks along the chopping board.
    tint(x, z, s) {
      if (s === SURF.TEE) return (Math.floor(x / 4) + Math.floor(z / 4)) % 2 ? '#4f97cc' : '#f2f6f8';
      if (s === SURF.GREEN) { const r = Math.hypot(x - PLATE.x, z - PLATE.z); return r > 15 && r < 18 ? '#3f86d0' : '#eef4fa'; }
      if (s === SURF.BRIDGE) return ['#d9a062', '#c98d4e', '#e0ab6e'][Math.floor((x + 6) / 4) % 3];
      return null;
    },
    swatch: 'linear-gradient(#ffe9c4 40%, #9fc7d8 40% 55%, #e8dfd0 55% 82%, #d49a58 82%)',
  },
  length: Math.round(polyLen(path)), bounds: { minX: -32, maxX: 34, minZ: -30, maxZ: 214 }, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, killY: -26, path, cartPath,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, ...pools(waters), props: [], decks: kit.decks, solids: kit.solids, ballPush,
  // For the decor module.
  top: TOP, sinks: SINKS, board: BOARD, plate: PLATE, spills, hoops, cereal, toaster: TOASTER, coil: COIL, things,
};
