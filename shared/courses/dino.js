// Dinosaur Valley: mini golf in the jungle, 66 million years ago. Six puzzles:
//   1. Drive through a giant ribcage.
//   2. The egg slope: the ball drops through rows of eggs into one of three ways on. The hollow log on the right comes
//      out beyond the valley, the middle runs through tar to the longneck, the left leads to the trail.
//   3. Over the longneck (up its tail, along its back, down its neck) or round the trail, under a T. rex's swinging tail.
//   4. A brachiosaur is walking on the spot across the lane. Get between its legs.
//   5. The tar river: a log bridge, or a slow wade.
//   6. An ankylosaur swings its club in front of the nest, and the cup is in among the eggs.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, noise2, lerp, smoothstep, mulberry32 } from '../math.js';
import { rect, disc, alongPath, pathLen, rounded, contourWalls, scatter, post, inGate, cutCorners, onCut } from './wild.js';

const seed = 66;
const W = 10;
const tee = { x: 0, z: 0 };
const START_Y = 8;
const SLOPE = { z0: 62, z1: 102, w: 15 };
const SPLIT = { z0: 106, z1: 120, x: 5.2 }; // two log walls at +-x make three ways out
const MEADOW = 16;
const TURN = { x: -76, z: 232 };
const corners = [{ x: 0, z: TURN.z, nx: 1, nz: 1 }, { x: TURN.x, z: TURN.z, nx: -1, nz: 1 }];
const TRAIL_W = 8.5;
const trail = rounded([[10, 112], [30, 124], [46, 148], [43, 180], [24, 202], [4, 208]]);
const RIVER = { z0: 184, z1: 206, log: TURN.x + 4, logW: 2.6 };
const NEST = { x: TURN.x, z: 122, r: 17, y: 2.4 };
const hole = { x: NEST.x - 3, z: NEST.z - 4 };
const PITS = [{ x: 0, z: 113, rx: 3.6, rz: 5 }, { x: 47, z: 166, rx: 4.6, rz: 6 }];
const bounds = { minX: -140, maxX: 122, minZ: -64, maxZ: 304 };

// The longneck: a ridge you can drive along. Height of its spine and half width of its flat back, by z.
const BACK = { z0: 124, z1: 204, up: 148, down: 174, top: 6.4 };
const backTop = (z) => BACK.top * Math.min(smoothstep(BACK.z0 - 4, BACK.up, z), 1 - smoothstep(BACK.down, BACK.z1 + 4, z));
const backHalf = (z) => (z < 160 ? lerp(3.7, 5.7, smoothstep(BACK.z0, 150, z)) : lerp(5.7, 3.8, smoothstep(172, 192, z)));
const onBack = (x, z) => z > BACK.z0 && z < BACK.z1 && Math.abs(x) < backHalf(z) + 0.3;

const out = (x, z) => cutCorners(Math.min(
  rect(x, z, -11, 11, -20, 16), rect(x, z, -W, W, -20, 58), rect(x, z, -SLOPE.w, SLOPE.w, 56, SPLIT.z1),
  rect(x, z, -MEADOW, MEADOW, SPLIT.z1 - 1, 212), rect(x, z, -W, W, 205, TURN.z + W), alongPath(x, z, trail).d - TRAIL_W,
  rect(x, z, TURN.x - W, W, TURN.z - W, TURN.z + W), rect(x, z, TURN.x - W, TURN.x + W, NEST.z, TURN.z + W), disc(x, z, NEST.x, NEST.z, NEST.r),
), corners, W, x, z);
const pitE = (p, x, z) => Math.hypot((x - p.x) / p.rx, (z - p.z) / p.rz) + noise2(x / 3, z / 3, seed) * 0.08;
// Metres into the tar river, inside the lane: positive in the tar. The log is dry.
const riverIn = (x, z) => (Math.abs(x - TURN.x) > W + 4 ? -9 : Math.min(z - RIVER.z0, RIVER.z1 - z, Math.abs(x - RIVER.log) - RIVER.logW));

function heightAt(x, z) {
  const o = out(x, z);
  let h = smoothstep(1.5, 12, o) * (fbm(x / 18, z / 18, seed) * 2.8 + 1.2) + Math.min(36, (Math.max(0, o - 22) / 8) ** 2 * 1.7);
  h += START_Y * (1 - smoothstep(SLOPE.z0, SLOPE.z1, z)) * (1 - smoothstep(24, 60, o));
  // Its back is slightly dished, so a straight shot stays on.
  const w = backHalf(z), top = backTop(z), ax = Math.abs(x);
  if (top > 0) h = Math.max(h, (top - 0.55 * (top / BACK.top) * (1 - Math.min(1, ax / w) ** 2)) * (1 - smoothstep(w, w + 2, ax)));
  for (const p of PITS) h -= 0.5 * (1 - smoothstep(0.5, 1, pitE(p, x, z)));
  h -= 1.3 * smoothstep(0, 2, riverIn(x, z));
  // The nest is up on a bank, and dips in to the cup.
  if (z < 160 && x < -40) h += NEST.y * (1 - smoothstep(NEST.r - 2, NEST.r + 9, Math.hypot(x - NEST.x, z - NEST.z)));
  h -= 0.7 * (1 - smoothstep(3.6, 12, Math.hypot(x - hole.x, z - hole.z)));
  return h;
}
function surfaceAt(x, z) {
  if (PITS.some((p) => pitE(p, x, z) < 0.92) || (riverIn(x, z) > 0.4 && out(x, z) < 0.8)) return SURF.SAND;
  if (Math.hypot(x - NEST.x, z - NEST.z) < NEST.r) return SURF.GREEN;
  if (Math.abs(x) < 11.5 && z > -20 && z < 7) return SURF.TEE;
  if (onBack(x, z)) return SURF.BRIDGE;
  if (Math.abs(x) < MEADOW && z > BACK.z0 + 4 && z < 200) return SURF.ROUGH;
  return out(x, z) < 0.8 ? SURF.FAIRWAY : SURF.ROUGH;
}
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ && out(x, z) < 58;

const gates = [{ x: 11, z: 6, r: 2.4 }, { x: -11, z: 6, r: 2.4 }];
const rails = [];
const decks = contourWalls({
  out, bounds, heightAt, rails, skip: (x, z) => inGate(gates, x, z),
  style: (x, z) => (onCut(corners, W, x, z) >= 0 ? { kind: 'slab', h: 4, bounce: 1.3, slick: true } : null),
});

// The ribcage over the tee lane. The ribs stand closer together than a ball is wide, so balls run along them.
const RIBS = { z0: 22, n: 9, gap: 3.2, hw: 6.4, h: 9.5 };
for (let i = 0; i < RIBS.n; i++) for (const side of [-1, 1]) decks.push({ kind: 'rib', x: side * RIBS.hw, y: START_Y + 2.8, z: RIBS.z0 + i * RIBS.gap, yaw: 0, pitch: 0, hx: 0.4, hy: 3.2, hz: 0.5, friction: 0.2 });
decks.push({ kind: 'spine', x: 0, y: START_Y + RIBS.h, z: RIBS.z0 + ((RIBS.n - 1) * RIBS.gap) / 2, yaw: 0, pitch: 0, hx: 0.7, hy: 0.6, hz: (RIBS.n * RIBS.gap) / 2 + 1 });
// Logs split the foot of the slope three ways, and a rock face closes the right-hand one off round the hollow log.
for (const s of [-1, 1]) decks.push({ kind: 'divider', x: s * SPLIT.x, y: 0.9, z: (SPLIT.z0 + SPLIT.z1) / 2, yaw: 0, pitch: 0, hx: 0.7, hy: 1.3, hz: (SPLIT.z1 - SPLIT.z0) / 2, bounce: 0.6, friction: 0.2 });
decks.push({ kind: 'logback', x: -(SPLIT.x + MEADOW) / 2, y: 1.8, z: SPLIT.z1 - 1, yaw: 0, pitch: 0, hx: (MEADOW - SPLIT.x) / 2, hy: 2.4, hz: 0.7, friction: 0.2 });
// Scales along both edges of the longneck's back.
for (let z = 131; z < 196; z += 2.4) {
  const y0 = heightAt(backHalf(z - 1.2) - 0.3, z - 1.2), y1 = heightAt(backHalf(z + 1.2) - 0.3, z + 1.2);
  for (const side of [-1, 1]) {
    const x0 = side * backHalf(z - 1.2), x1 = side * backHalf(z + 1.2);
    decks.push({ kind: 'scale', x: (x0 + x1) / 2, y: (y0 + y1) / 2 + 0.35, z, yaw: Math.atan2(x1 - x0, 2.4), pitch: -Math.atan2(y1 - y0, 2.4), hx: 0.25, hy: 0.6, hz: 1.3, friction: 0.1 });
  }
}
// The longneck's head lies beside the end of its neck.
const solids = [{ shape: 'ball', x: -9.6, y: 1.4, z: 200.5, r: 2.1 }];
const LOG = { x: -10.4, z: 115.5, y: 0, yaw: 0, r: 2.7, to: { x: -4.5, z: 209, y: heightAt(-4.5, 209), yaw: 0 } };

const REX = { x: 66, z: 156, tail: 21 };
const BRACHIO = { x: -38, z: TURN.z, hip: 13.5, legs: [[-6, -5, 0], [-6, 5, 0.5], [6, -5, 0.5], [6, 5, 0]] };
const ANKY = { x: TURN.x + 17.5, z: 160, tail: 15 };
const movers = [
  // The tails swing above the walls and above a cart's roof, but a ball stands tall enough to be swatted.
  { id: 'rextail', x: REX.x, y: 3.4, z: REX.z, axis: { x: 0, y: 1, z: 0 }, swing: 0.7, period: 5.5, phase: Math.PI, boxes: [{ x: REX.tail / 2, y: 0, z: 0, hx: REX.tail / 2, hy: 0.85, hz: 0.8 }] },
  { id: 'ankytail', x: ANKY.x, y: 3.1, z: ANKY.z, axis: { x: 0, y: 1, z: 0 }, swing: 0.75, period: 4.2, phase: Math.PI, boxes: [{ x: ANKY.tail / 2, y: 0.4, z: 0, hx: ANKY.tail / 2, hy: 0.5, hz: 0.5 }, { x: ANKY.tail + 1.2, y: 0, z: 0, r: 1.9 }] },
  // It stands across the lane. Its legs swing from the hip, opposite corners together, the way things walk.
  ...BRACHIO.legs.map(([dx, dz, offset], n) => ({ id: 'leg', n, x: BRACHIO.x + dx, y: BRACHIO.hip, z: BRACHIO.z + dz, axis: { x: 1, y: 0, z: 0 }, swing: 0.27, period: 4.4, phase: 0, offset, boxes: [{ x: 0, y: -BRACHIO.hip / 2 - 0.3, z: 0, hx: 1.5, hy: BRACHIO.hip / 2 - 0.8, hz: 1.5 }] })),
];

const props = [];
for (const [x, z] of [[-9.8, 148], [9.8, 148], [-9.8, 172], [9.8, 172]]) props.push(post('dinofoot', x, z, heightAt(x, z), 1.9, { high: 5 }));
const EGG_ROWS = [[68, [-10, -2, 6]], [77, [-6, 2, 10]], [86, [-10, -2, 6]], [95, [-5.2, 5.2, 12.6]]];
for (const [z, xs] of EGG_ROWS) for (const x of xs) props.push(post('egg', x, z, heightAt(x, z), 1.25, { v: props.length, bounce: 0.8 }));
for (const [dx, dz, r] of [[9, 3, 2], [7, -9.5, 1.8], [-11.5, 6, 1.9]]) props.push(post('egg', NEST.x + dx, NEST.z + dz, heightAt(NEST.x + dx, NEST.z + dz), r, { v: props.length }));
const rng = mulberry32(seed * 101);
const clear = (x, z) => Math.hypot(x - REX.x - 6, z - REX.z) > 17 && Math.hypot(x - ANKY.x - 6, z - ANKY.z) > 12 && !(Math.abs(x - BRACHIO.x) < 9 && Math.abs(z - BRACHIO.z) < 40);
const wildOk = (min, max) => (x, z) => { const o = out(x, z); return o > min && o < max && maskAt(x, z) && clear(x, z); };
scatter(props, rng, bounds, heightAt, { kind: ['palm', 'palm', 'tree'], count: 130, pad: 8, s0: 1.2, s1: 2, ok: wildOk(6, 52) });
scatter(props, rng, bounds, heightAt, { kind: 'fern', count: 130, pad: 3.4, s0: 0.9, s1: 2, ok: wildOk(2.8, 34) });
scatter(props, rng, bounds, heightAt, { kind: ['bush', 'plant'], count: 90, pad: 3.4, s0: 0.9, s1: 1.6, ok: wildOk(2.8, 40) });
scatter(props, rng, bounds, heightAt, { kind: 'rock', count: 36, pad: 7, s0: 0.9, s1: 2.2, ok: wildOk(4, 46) });
scatter(props, rng, bounds, heightAt, { kind: 'grass', count: 80, pad: 1.6, s0: 0.9, s1: 1.4, ok: (x, z) => z > 128 && z < 198 && Math.abs(x) > 8.8 && Math.abs(x) < 15 });

const path = [[0, 0], [0, TURN.z], [TURN.x, TURN.z], [TURN.x, 140], [hole.x, hole.z]];
export default {
  id: 'dino', name: 'Dinosaur Valley', par: 6, theme: 'dino', music: 'green', decor: 'dino',
  describe: 'Through a ribcage, down a slope of eggs, over a longneck or under a T. rex’s tail, between a brachiosaur’s feet and across a tar river to the nest.',
  length: Math.round(pathLen(path)), bounds, cell: 2, loft: 0.25, roll: 0.3, aimNear: 26, aimAhead: 26,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) },
  killY: -30, waterY: null, ponds: [], lakes: [], waters: [],
  outOfPlay: (x, z) => out(x, z) > 2.5,
  path, cartPath: [[0, 14], [0, 60], [0, 74], [6, 90], [9.5, 102], [10, 112], ...trail.filter((p, i) => i > 4 && i % 3 === 0 && i < trail.length - 4), [2, 212], [0, 224], [-8, TURN.z], [-68, TURN.z], [TURN.x + 1, 222], [RIVER.log, 208], [RIVER.log, 182], [TURN.x, 164], [TURN.x, 140], [hole.x + 1, hole.z + 3]],
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, inWater: () => false,
  props, decks, rails, solids, movers, portals: [LOG],
  out, ribs: RIBS, rex: REX, brachio: BRACHIO, anky: ANKY, startY: START_Y, back: { ...BACK, topAt: backTop, halfAt: backHalf }, trail, pits: PITS, pitE, river: RIVER, riverIn, nest: NEST, split: SPLIT, corners,
  look: {
    sky: ['#3f9ad8', '#c9ecd8', '#fff0c0'], fog: ['#cfe6c4', 150, 620], sun: '#fff0c4', sunDir: [0.5, 0.8, -0.3], hemi: ['#eefbe0', '#5f8a4a', 1.1], sunI: 2.1,
    cliff: '#8a6a48', clouds: { n: 14, y: [90, 140], color: '#fffdf0' },
    surf: { [SURF.ROUGH]: '#3f8a3c', [SURF.FAIRWAY]: '#8fc24a', [SURF.GREEN]: '#d9b56a', [SURF.TEE]: '#c9793f', [SURF.PATH]: '#c69a62', [SURF.BRIDGE]: '#5fa8a0', [SURF.SAND]: '#1f1a22', [SURF.ROCK]: '#8a7a68' },
    flag: '#ff5a2c',
    swatch: 'linear-gradient(#c9ecd8 40%, #5fa8a0 40% 58%, #8fc24a 58% 80%, #c69a62 80%)',
  },
};
