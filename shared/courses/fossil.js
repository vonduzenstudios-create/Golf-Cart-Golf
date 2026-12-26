// Fossil Dig: mini golf in a desert quarry where a museum team is digging up dinosaurs. Six puzzles:
//   1. Weave down a line of giant vertebrae standing in the lane, then bank round the slate.
//   2. Two spoil belts side by side. One runs with you, the other against you, and they swap over every few seconds.
//   3. The chamber: a T. rex skull opens and shuts its jaws. A ball that goes in comes out at the ammonite.
//   4. Or take the trench: three plank baffles to weave through, or to bank off.
//   5. A crane swings a thigh bone across the last straight.
//   6. The ammonite: a spiral shell. A ball rolled in along its outer wall curls round and round into the middle.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, lerp, smoothstep, mulberry32 } from '../math.js';
import { rect, disc, teeBox, pathLen, contourWalls, scatter, post, inGate, cutCorners, onCut } from './wild.js';

const seed = 230;
const W = 8;
const tee = { x: 0, z: 0 };
const corners = [{ x: 0, z: 72, nx: -1, nz: 1 }, { x: 66, z: 72, nx: 1, nz: -1 }, { x: -10, z: 122, nx: -1, nz: -1 }, { x: -10, z: 170, nx: -1, nz: 1 }];
const BELTS = { x0: 26, x1: 54, z: 72, half: 7.2, speed: 15, swap: 4.5 };
const CHAMBER = { x: 66, z: 122, r: 15 };
const SKULL = { x: 66, z: 148, y: 6.2, len: 10, w: 3.7, open: 0.5 }; // the jaw's hinge, and how far it reaches back to the mouth
const BAFFLES = [{ x: 34, z0: 113, z1: 121.4 }, { x: 19, z0: 122.6, z1: 131 }, { x: 4, z0: 113, z1: 121.4 }];

// The ammonite. At angle t past its mouth the outer wall is `wallR(t)` from the middle, and it winds in as t grows.
const SHELL = { x: 34, z: 192.5, r: 28, pitch: 11, t0: Math.PI * 2 - 0.5, t1: Math.PI * 2 + 2.6 };
const TAU = Math.PI * 2;
const wallR = (t) => SHELL.r - (SHELL.pitch * t) / TAU;
const shellAt = (t, r = wallR(t)) => [SHELL.x + Math.sin(t) * r, SHELL.z - Math.cos(t) * r];
const shellT = (x, z) => (Math.atan2(x - SHELL.x, SHELL.z - z) + TAU) % TAU;
const shellD = (x, z) => Math.hypot(x - SHELL.x, z - SHELL.z);
const hole = { x: SHELL.x, z: SHELL.z };
const LANE_IN = { z0: SHELL.z - SHELL.r, z1: SHELL.z - SHELL.r + SHELL.pitch };
const bounds = { minX: -92, maxX: 136, minZ: -70, maxZ: 278 };

const out = (x, z) => cutCorners(Math.min(
  teeBox(x, z, W), rect(x, z, -W, W, -20, 72 + W), rect(x, z, -W, 66 + W, 72 - W, 72 + W), rect(x, z, 66 - W, 66 + W, 72 - W, CHAMBER.z),
  disc(x, z, CHAMBER.x, CHAMBER.z, CHAMBER.r), rect(x, z, SKULL.x - SKULL.w, SKULL.x + SKULL.w, CHAMBER.z, 145),
  rect(x, z, -10 - W, CHAMBER.x, 122 - W, 122 + W), rect(x, z, -10 - W, -10 + W, 122 - W, 170 + W),
  rect(x, z, -10 - W, SHELL.x + 1, LANE_IN.z0, LANE_IN.z1), shellD(x, z) - wallR(shellT(x, z)),
), corners, W, x, z);

// Three floors, 3 m apart, joined by short steep steps.
function floorAt(x, z) {
  const upper = 9 - 3 * smoothstep(14, 20, x), lower = 3 * smoothstep(43, 49, x) * (1 - smoothstep(150, 160, z));
  return lerp(upper, lower, smoothstep(86, 92, z));
}
const TOP = 17;
function heightAt(x, z) {
  const o = out(x, z), base = floorAt(x, z);
  if (o < 0.6) return base - 2.6 * (1 - smoothstep(3.4, 25, shellD(x, z)));
  // The sides of the quarry are cut in steps, up to the desert.
  const lip = base + 3.4 * smoothstep(2.4, 4, o), q = Math.max(0, (o - 4) / 4.5), n = Math.floor(q);
  const up = lip + 3.4 * (n + smoothstep(0.62, 1, q - n));
  const desert = TOP + fbm(x / 26, z / 26, seed) * 3.5 + Math.max(0, o - 40) * 0.12;
  return Math.min(up, Math.max(desert, lip));
}
function surfaceAt(x, z) {
  if (out(x, z) > 0.8) return SURF.ROCK;
  if (shellD(x, z) < SHELL.r && z > LANE_IN.z1 - 1) return SURF.GREEN;
  if (shellD(x, z) < SHELL.r && x > SHELL.x) return SURF.GREEN;
  if (z > -20 && z < 7) return SURF.TEE;
  return SURF.FAIRWAY;
}
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ && out(x, z) < 62;

const gates = [{ x: 11, z: 6, r: 2.4 }, { x: -11, z: 6, r: 2.4 }];
const rails = [];
const inShell = (x, z) => shellD(x, z) < SHELL.r + 2 && (x > SHELL.x || z > LANE_IN.z1 + 1);
const decks = contourWalls({
  out, bounds, heightAt, rails, skip: (x, z) => inGate(gates, x, z) || (Math.abs(x - SKULL.x) < 5 && z > 138),
  style: (x, z) => (onCut(corners, W, x, z) >= 0 ? { kind: 'slab', h: 4, bounce: 1.3, slick: true } : inShell(x, z) ? { kind: 'shellwall', h: 2.6, bounce: 0.2, slick: true } : null),
});
// The inner turn of the shell.
const coil = [];
for (let t = SHELL.t0; t < SHELL.t1; t += 0.1) coil.push(shellAt(t));
for (let i = 0; i < coil.length - 1; i++) {
  const [ax, az] = coil[i], [bx, bz] = coil[i + 1];
  decks.push({ kind: 'coil', x: (ax + bx) / 2, y: 1, z: (az + bz) / 2, yaw: Math.atan2(bx - ax, bz - az), pitch: 0, hx: 0.45, hy: 1.6, hz: Math.hypot(bx - ax, bz - az) / 2 + 0.1, bounce: 0.2, slick: true });
}
// The kerb between the belts, the baffles in the trench, and the cheeks of the skull.
decks.push({ kind: 'kerb', x: (BELTS.x0 + BELTS.x1) / 2, y: 6.6, z: BELTS.z, yaw: 0, pitch: 0, hx: (BELTS.x1 - BELTS.x0) / 2, hy: 1.1, hz: 0.4, friction: 0.2 });
for (const b of BAFFLES) decks.push({ kind: 'baffle', x: b.x, y: 1.2, z: (b.z0 + b.z1) / 2, yaw: 0, pitch: 0, hx: 0.45, hy: 1.7, hz: (b.z1 - b.z0) / 2, bounce: 0.7, friction: 0.2 });
for (const s of [-1, 1]) decks.push({ kind: 'cheek', x: SKULL.x + s * (SKULL.w + 0.1), y: 5, z: 142, yaw: 0, pitch: 0, hx: 0.6, hy: 2.6, hz: 4.6, friction: 0.2 });

const CRANE = { x: -10, z: 146, y: 15, len: 12.4 };
const movers = [
  // The upper jaw hinges behind the mouth. Shut, its teeth reach the floor.
  { id: 'jaw', x: SKULL.x, y: SKULL.y, z: SKULL.z, axis: { x: 1, y: 0, z: 0 }, swing: SKULL.open / 2, phase: SKULL.open / 2, hold: 1.7, period: 7, boxes: [{ x: 0, y: -1.1, z: -SKULL.len, hx: 3.3, hy: 1.6, hz: 0.5 }, { x: 0, y: 2.6, z: -SKULL.len / 2, hx: 3.3, hy: 1.4, hz: SKULL.len / 2 }] },
  { id: 'femur', x: CRANE.x, y: CRANE.y, z: CRANE.z, axis: { x: 0, y: 0, z: 1 }, swing: 0.5, period: 4.4, phase: 0, boxes: [{ x: 0, y: -CRANE.len, z: 0, hx: 2.9, hy: 0.8, hz: 0.8 }, { x: -3.2, y: -CRANE.len, z: 0, r: 1.4 }, { x: 3.2, y: -CRANE.len, z: 0, r: 1.4 }] },
];
/** +1 while the belt on the near side (z below the kerb) runs forwards, -1 while the far one does. */
const beltWay = (tick = 0) => (Math.floor(tick / 60 / BELTS.swap) % 2 ? -1 : 1);
const beltSide = (x, z) => (x > BELTS.x0 && x < BELTS.x1 && Math.abs(z - BELTS.z) < BELTS.half ? (z < BELTS.z ? 1 : -1) : 0);

/** Sand trickles down the grooves of the ammonite: a ball in its outer turns is nudged on round, and a little inwards. */
function shellPush(x, z) {
  const r = shellD(x, z);
  if (r < 10.5 || r > SHELL.r || !inShell(x, z)) return null;
  const nx = (x - SHELL.x) / r, nz = (z - SHELL.z) / r, k = Math.hypot(1, 0.3);
  return { x: (-nz - nx * 0.3) / k, z: (nx - nz * 0.3) / k, a: 9, max: 9 };
}

const props = [];
for (const [x, z] of [[-2.3, 24], [2.3, 35], [-2.3, 46], [2.3, 57]]) props.push(post('vertebra', x, z, heightAt(x, z), 1.5, { high: 4.4, rot: x }));
for (const [x, z] of [[56, 131], [74, 113]]) props.push(post('jacket', x, z, heightAt(x, z), 1.9, { v: props.length }));
const rng = mulberry32(seed * 101);
const clear = (x, z) => Math.hypot(x - SKULL.x, z - SKULL.z - 4) > 16 && Math.hypot(x - 30, z - 100) > 14 && Math.hypot(x - CRANE.x + 17, z - CRANE.z) > 9;
const rim = (min, max) => (x, z) => { const o = out(x, z); return o > min && o < max && maskAt(x, z) && clear(x, z); };
scatter(props, rng, bounds, heightAt, { kind: 'cactus', count: 60, pad: 8, s0: 0.8, s1: 1.7, ok: rim(19, 58) });
scatter(props, rng, bounds, heightAt, { kind: 'sandstone', count: 60, pad: 6, s0: 0.8, s1: 2.4, ok: rim(4, 58) });
scatter(props, rng, bounds, heightAt, { kind: 'deadtree', count: 14, pad: 12, s0: 1, s1: 1.6, ok: rim(20, 50) });
scatter(props, rng, bounds, heightAt, { kind: 'bonebit', count: 46, pad: 5, s0: 0.8, s1: 1.8, ok: rim(3.4, 24), y: -0.1 });

const path = [[0, 0], [0, 72], [66, 72], [66, 122], [-10, 122], [-10, 170], [34, 170], ...[0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((t) => shellAt(t, wallR(t) - 5)), [hole.x, hole.z]];
export default {
  id: 'fossil', name: 'Fossil Dig', par: 6, theme: 'fossil', music: 'green', decor: 'fossil',
  describe: 'Weave through giant vertebrae, catch the right spoil belt, roll into a T. rex skull before it shuts, and curl round the spiral of a great ammonite.',
  length: Math.round(pathLen(path)), bounds, cell: 2, loft: 0.22, roll: 0.3, aimNear: 13, aimAhead: 24,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) },
  killY: -30, waterY: null, ponds: [], lakes: [], waters: [],
  outOfPlay: (x, z) => out(x, z) > 2.5,
  path,
  cartPath: [[0, 14], [1, 18], [4.4, 24], [0, 30], [-4.2, 35], [0, 41], [4.4, 46], [0, 52], [-4.2, 57], [0, 64], [10, 72], [22, 75.5], [56, 75.5], [66, 84], [66, 112], [58, 121], [44, 126], [36, 127.2], [31, 126], [22, 117.4], [16, 117.4], [7, 127.2], [1, 127.2], [-8, 127], [-10, 134], [-10, 160], [-2, 170], [34, 170], ...[0.5, 1, 1.5, 2, 2.5, 3].map((t) => shellAt(t, wallR(t) - 5)), [hole.x + 3, hole.z + 2]],
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, inWater: () => false,
  ballPush: (x, z, tick) => {
    const s = beltSide(x, z) * beltWay(tick);
    return s ? { x: s, z: 0, a: 26, max: BELTS.speed } : shellPush(x, z);
  },
  props, decks, rails, movers, corners,
  portals: [{ x: SKULL.x, z: 142.5, y: 3, yaw: 0, r: 3, to: { x: 4, z: 170, y: 0, yaw: Math.PI / 2 } }],
  out, belts: BELTS, beltWay, beltSide, skull: SKULL, chamber: CHAMBER, crane: CRANE, baffles: BAFFLES, shell: { ...SHELL, wallR, at: shellAt }, coil, floorAt,
  look: {
    sky: ['#2f8fe0', '#bfe4f2', '#ffe6b8'], fog: ['#f3d9ae', 170, 680], sun: '#fff0cc', sunDir: [0.55, 0.8, 0.3], hemi: ['#fff4dc', '#c08a58', 1.1], sunI: 2.1,
    cliff: '#c97b4a', clouds: { n: 9, y: [100, 150], color: '#ffffff' },
    // Bands of rock, by height.
    tint: (x, z, s) => (s === SURF.ROCK ? ['#d98a52', '#e3a064', '#c9713f', '#eebb7c', '#d58148', '#e8ae70'][Math.floor((heightAt(x, z) + fbm(x / 14, z / 14, 5) * 0.8 + 20) / 1.7) % 6] : null),
    surf: { [SURF.ROCK]: '#d98a52', [SURF.FAIRWAY]: '#ecc98a', [SURF.GREEN]: '#7fc4b4', [SURF.TEE]: '#3f8f8a', [SURF.ROUGH]: '#d98a52' },
    flag: '#1f9f96',
    swatch: 'linear-gradient(#bfe4f2 36%, #e3a064 36% 50%, #c9713f 50% 62%, #ecc98a 62% 84%, #f1e8d2 84%)',
  },
};
