// Smuggler's Grotto: a long putt-putt hole through sea caves lit by lanterns and glowing crystal. Get under the dripstone
// gates, then choose the crystal passage or let the underground river carry the ball. Both reach the whirlpool: sink the
// ball in its eye to be spat out by the vault, or stay on the ledge and go the long way over the chasm. A portcullis and
// a skeleton with a pair of oars guard the gold.
import { SURF } from '../constants.js';
import { fbm, lerp, mulberry32, smoothstep } from '../math.js';
import { alongPath, rounded, scatter } from './wild.js';
import { obstacles, pipe, puzzleHole, within, R } from './puzzle.js';

const o = obstacles();
const FORK = { x: 0, z: 88, r: 21 }, POOL = { x: 0, z: 178, r: 29, water: 17, eye: 3.4 }, VAULT = { x: 88, z: 78, r: 25 };
const hole = { x: 88, z: 70 };
const ENTRY = rounded([[0, -10], [0, 30], [7, 48], [-2, 66], [0, 84]], 3);
const DRY = rounded([[11, 98], [32, 118], [34, 140], [16, 162]], 3), RIVER = rounded([[-11, 98], [-32, 118], [-34, 140], [-16, 162]], 3);
const LONG = rounded([[20, 190], [44, 206], [74, 206], [88, 192], [88, 168], [88, 96]], 3);

function floor(x, z) {
  const west = 9 - 4 * smoothstep(40, 64, z) - 3 * smoothstep(106, 146, z);
  return lerp(west, 0, smoothstep(42, 60, x));
}

// 1. Dripstone gates: rows of fangs. The loose ones in the gaps drop and lift, two by turns and then one in the middle.
const GATES = [{ z: 16, fangs: [-8.8, 0, 8.8], loose: [-4.4, 4.4] }, { z: 31, fangs: [-4.4, 4.4], loose: [0] }];
for (const g of GATES) for (const x of g.fangs) o.post(x, g.z, 1.35, 9, 3.4, 'fang', { bounce: 0.8 });
// 2. The rock that splits the way, and crystals on the bends of the dry passage that throw a ball on.
o.post(0, 97, 4, 5, 6, 'splitter', { bounce: 0.8 });
const crystals = [[37.6, 122, 1.5], [26, 131, 1.4], [38.6, 141, 1.5], [-10, 84, 1.3], [10, 84, 1.3]];
const posts = crystals.map(([x, z, r], i) => ({ x, z, r, y: floor(x, z), h: 3.2, kick: 13, v: i }));
// 3. The chasm on the long way round, with a plank bridge and a cage swinging across it.
const BRIDGE = R(84, 92, 153, 171), CHASM = R(74, 102, 156, 168, { keep: [BRIDGE] });
// 4. The vault: the portcullis, heaps of gold and the skeleton.
const GATE = { z: 108, hw: 4.4 };
for (const s of [-1, 1]) o.box(88 + Math.min(s * GATE.hw, s * 12), 88 + Math.max(s * GATE.hw, s * 12), 0, 9, GATE.z - 1.2, GATE.z + 1.2, 'gatewall');
const heaps = [[74, 68, 2.4], [102, 66, 2.6], [76, 88, 1.9], [101, 87, 2]];
for (const [x, z, r] of heaps) o.post(x, z, r, 0, 2.8, 'heap', { bounce: 0.6 });

const movers = [
  ...GATES.flatMap((g) => g.loose.map((x, i) => ({ id: 'dripstone', x, y: 10.6, z: g.z, slide: { x: 0, y: 5.2, z: 0 }, period: 5, offset: 0.1 + i * 0.5, boxes: [{ x: 0, y: 0, z: 0, hx: 1.2, hy: 1.6, hz: 1.2 }] }))),
  { id: 'cage', x: 88, y: 13, z: 162, axis: { x: 0, y: 0, z: 1 }, swing: 0.66, period: 4.8, offset: 0, boxes: [{ x: 0, y: -10.8, z: 0, hx: 1.5, hy: 1.7, hz: 1.5 }] },
  { id: 'portcullis', x: 88, y: 2, z: GATE.z, slide: { x: 0, y: 8, z: 0 }, period: 6.4, offset: 0.1, boxes: [{ x: 0, y: 0, z: 0, hx: GATE.hw, hy: 2, hz: 0.4 }] },
  { id: 'oars', x: 88, y: 1.5, z: 88, axis: { x: 0, y: 1, z: 0 }, spin: 0.85, phase: 0.3, boxes: [{ x: 0, y: 0, z: 0, hx: 7.6, hy: 0.8, hz: 0.45 }] },
];

const push = (x, z) => {
  // The whirlpool turns a ball round and draws it in to the eye.
  const dx = POOL.x - x, dz = POOL.z - z, d = Math.hypot(dx, dz);
  if (d < POOL.water) { const k = 0.62, ux = dx / (d || 1), uz = dz / (d || 1), px = ux * k - uz * (1 - k), pz = uz * k + ux * (1 - k), l = Math.hypot(px, pz); return { x: px / l, z: pz / l, a: 13, max: 12 }; }
  // The river runs down its passage into the pool.
  if (z > 100 && z < 172 && x < -4) { const r = alongPath(x, z, RIVER); if (r.d < 8.4) return { x: r.tx, z: r.tz, a: 15, max: 17 }; }
  return null;
};

const seed = 219;
// Rock all round: a ledge beside the way, then walls that climb out of the lantern light.
const land = (x, z, d) => floor(x, z) + 0.6 + smoothstep(2.4, 11, d) * (9 + fbm(x / 13, z / 13, seed) * 8) + smoothstep(12, 30, d) * 9 + fbm(x / 5, z / 5, seed + 3) * 1.2;

const course = puzzleHole({
  id: 'smugglers', name: "Smuggler's Grotto", par: 7, theme: 'pirate', music: 'haunted', sheltered: true, decor: 'smugglers',
  describe: 'Under the dripstones, then ride the underground river or bounce through the crystals. Sink the ball in the eye of the whirlpool to drop in beside the vault.',
  tee: { x: 0, z: 0 }, hole, o, movers, posts, push, floor, land, landSurf: (x, z, d) => (d < 2.6 ? SURF.PATH : SURF.ROCK),
  lanes: [R(-11, 11, -21, 36), { pts: ENTRY, w: 10 }, { ...FORK }, { pts: DRY, w: 8 }, { pts: RIVER, w: 8 }, { x: POOL.x, z: POOL.z, r: POOL.r }, { pts: LONG, w: 10 }, { ...VAULT }],
  pits: [CHASM], greens: [VAULT],
  pipes: [pipe(POOL.x, POOL.z, 0, { x: 88, z: 142, yaw: Math.PI, speed: 15 }, '#7df0ff', { r: POOL.eye, drain: true })],
  surf: (x, z, d) => (d < 1 && within({ x: POOL.x, z: POOL.z, r: POOL.water }, x, z) ? SURF.PATH : null),
  path: [[0, 0], [4.2, 16], [-4.2, 31], [3, 48], [0, 72], [8, 92], ...DRY.filter((_, i) => i % 4 === 0), [16, 162], [0, 178], [88, 142], [88, 108], [94, 92], [hole.x, hole.z]],
  cartPath: [[0, 6], [4.2, 14], [2, 23], [-4.2, 31], [2, 44], [3, 52], [0, 66], [6, 82], [11, 96], ...DRY.slice(6, -4), [17, 164], [24, 174], [24, 188], ...LONG.slice(6), [88, 98], [98, 93], [99, 80], [92, 71]],
  aimNear: 24, killY: -3.5, pitY: -15, margin: 40,
  gates: GATES, crystals, heaps, pool: POOL, fork: FORK, vault: VAULT, gate: GATE, river: RIVER, bridge: BRIDGE, chasm: CHASM, long: LONG, dry: DRY, entry: ENTRY,
  look: {
    swatch: 'linear-gradient(#10243a 40%, #2fd0d8 40% 52%, #3f5a6a 52% 80%, #ffc93f 80%)',
    sky: ['#050d18', '#0f2a3e', '#1d4a58'], fog: ['#123044', 70, 330], sun: '#bfe6ff', sunDir: [0.3, 0.85, 0.35], hemi: ['#a8d4e6', '#4a5664', 1.6], sunI: 1.7,
    cliff: '#43586a', clouds: { n: 0 }, night: true, sea: true, flag: '#ffc93f',
    surf: { [SURF.ROCK]: '#4c6072', [SURF.PATH]: '#5f7482', [SURF.FAIRWAY]: '#3b8f86', [SURF.GREEN]: '#48ad92', [SURF.TEE]: '#b8683a', [SURF.BRIDGE]: '#8a5a34' },
  },
});
// Loose rock along the foot of the walls.
scatter(course.props, mulberry32(seed), course.bounds, course.heightAt, { kind: 'rock', count: 60, pad: 5, s0: 0.7, s1: 1.7, ok: (x, z) => { const d = course.out(x, z); return d > 3.4 && d < 16 && course.maskAt(x, z); } });
export default course;
