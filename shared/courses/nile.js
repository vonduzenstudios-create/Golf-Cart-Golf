// Nile Crossing: down one bank of the river, over it, along the flood plain and back again, then out to an island temple.
// Three irrigation canals start it: a timed sluice gate that leads under the river, a slow one that runs against you, and
// a fast one that fires you at the Nile whether the ferry is in or not. After that come the hippo pool, a ford held by
// crocodiles, the water wheel, and a last stretch of open river that carries the ball sideways, so aim upstream.
// In game you look down +z, so +x is on your left. The river runs along x and flows towards -x.
import { SURF } from '../constants.js';
import { fbm, lerp, mulberry32, smoothstep } from '../math.js';
import { scatter } from './wild.js';
import { obstacles, pipe, puzzleHole, strip, within, R } from './puzzle.js';

const seed = 1902;
const RIVER = { z0: 84, z1: 98, y: -1.3, bed: -5 };
const o = obstacles();

// 1. The canals: three channels between mud-brick banks.
const CANAL = { z0: 26, z1: 66, walls: [-3.7, 3.7] };
for (const x of CANAL.walls) o.wall(x, CANAL.z0, x, CANAL.z1, 'mudwall', { h: 1.9, t: 1 });
// The left canal is a dead end but for the culvert behind the sluice gate.
o.wall(4.2, CANAL.z1, 11.4, CANAL.z1, 'mudwall', { h: 3, t: 1.4 });
const GATE = { x: 7.6, z: 58 };

// 2. First crossing: the ferry on the right, a narrow causeway on the left.
const CAUSEWAY = R(1.9, 8.1, RIVER.z0 - 1, RIVER.z1 + 1);
const CROSS1 = R(-12, 12, RIVER.z0, RIVER.z1, { keep: [CAUSEWAY] });

// 3. The hippo pool.
const POOL = R(25, 61, 104, 124);

// 4. Second crossing: two causeways, a crocodile lying in wait beside each.
const FORDS = [R(73.9, 80.1, RIVER.z0 - 1, RIVER.z1 + 1), R(83.9, 90.1, RIVER.z0 - 1, RIVER.z1 + 1)];
const CROSS2 = R(70, 94, RIVER.z0, RIVER.z1, { keep: FORDS });

// 5. The water wheel turns in a gap in the dyke. There is a longer way round through the opening at the side.
const WHEEL = { x: 82, z: 52, r: 4.6 };
o.wall(70.6, WHEEL.z, 72, WHEEL.z, 'mudwall', { h: 2.6, t: 1.6 });
o.wall(86.4, WHEEL.z, 93.4, WHEEL.z, 'mudwall', { h: 2.6, t: 1.6 });
o.wall(77.6, WHEEL.z, 77.6, WHEEL.z - 9, 'mudwall', { h: 2.6, t: 1 });

// 6. Bales and jars on the quay, set so that the straight ball down the middle is not the best one.
const jars = [[104, 17], [104, 26], [114, 21.5], [124, 15.5], [124, 27.5]];
for (const [x, z] of jars) o.post(x, z, 1.35, 0, 3, 'jar', { bounce: 0.9 });
const reeds = [[-5, 14], [5, 14], [0, 74]];
for (const [x, z] of reeds) o.post(x, z, 1.1, 0, 3, 'reedpost', { bounce: 0.8 });

// 7. The last crossing is a wide shallow ford. A colonnade with three gaps stands on the far side.
const FORD = R(131, 153, RIVER.z0 - 2, RIVER.z1);
const ISLAND = { x: 142, z: 119, r: 22 };
const hole = { x: 142, z: 122 };
for (const [a, b] of [[130.6, 131.6], [138.3, 138.8], [145.2, 145.7], [152.4, 153.4]]) o.wall(a, 101, b, 101, 'plinth', { h: 2.2, t: 0.8 });
const columns = [];
for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * Math.PI * 2, x = hole.x + Math.cos(a) * 11, z = hole.z + Math.sin(a) * 11; columns.push([x, z]); o.post(x, z, 0.95, 0, 9, 'kiosk', { bounce: 0.8 }); }

const croc = (x, side, offset) => ({ id: 'croc', x: x + side * 5.6, y: 0.9, z: 91, side, slide: { x: -side * 3.6, y: 0, z: 0 }, period: 4.6, offset, piston: true, boxes: [{ x: 0, y: 0, z: 0, hx: 2.4, hy: 0.9, hz: 1.3 }] });
const hippo = (x, z, offset) => ({ id: 'hippo', x, y: -2.2, z, slide: { x: 0, y: 3, z: 0 }, period: 5.4, offset, boxes: [{ x: 0, y: 0, z: 0, hx: 2.3, hy: 1.2, hz: 1.9 }] });
const movers = [
  { id: 'gate', x: GATE.x, y: 1.5, z: GATE.z, slide: { x: 0, y: 4.6, z: 0 }, period: 5, offset: 0.25, boxes: [{ x: 0, y: 0, z: 0, hx: 3.3, hy: 1.5, hz: 0.4 }] },
  // The ferry waits at the landing for a while, then drifts downstream and comes back.
  { id: 'ferry', x: -6.6, y: -0.42, z: 91, slide: { x: -15, y: 0, z: 0 }, period: 9, boxes: [{ x: 0, y: 0, z: 0, hx: 3.9, hy: 0.4, hz: 6.95 }] },
  hippo(31, 109, 0), hippo(37, 118.5, 0.4), hippo(45, 110.5, 0.75), hippo(54, 117, 0.2),
  croc(77, -1, 0.3), croc(87, 1, 0.8),
  { id: 'wheel', x: WHEEL.x, y: 4.9, z: WHEEL.z, axis: { x: 1, y: 0, z: 0 }, spin: 0.9, phase: 0, boxes: [0, 1, 2, 3].map((k) => { const a = (k * Math.PI) / 2; return { x: 0, y: Math.cos(a) * 3.5, z: Math.sin(a) * 3.5, hx: 3.6, hy: 1.1, hz: 0.25, q: { x: Math.sin(a / 2), y: 0, z: 0, w: Math.cos(a / 2) } }; }) },
];

// Outside the lanes: fields by the river, desert further off, and the river itself right across the map.
const riverAt = (x, z) => {
  const edge = 1.6 * (fbm(x / 18, 3, seed) - 0.5) * smoothstep(14, 30, Math.abs(x)) * 2;
  const band = Math.max(RIVER.z0 + edge - z, z - RIVER.z1 - edge);
  return Math.min(band, Math.hypot(x - ISLAND.x, z - ISLAND.z) - ISLAND.r - 15); // the river opens into a lagoon round the island
};
function land(x, z, d) {
  const w = riverAt(x, z);
  if (w < 0) return RIVER.bed;
  const bank = 0.5 + fbm(x / 16, z / 16, seed + 2) * 1.4 * smoothstep(3, 12, d);
  const dunes = smoothstep(20, 44, w) * smoothstep(8, 26, d) * (2 + fbm(x / 30, z / 30, seed + 5) * 9);
  // Everything slopes down to the flat desert at the edge of the map.
  return lerp(Math.min(bank + dunes, -1 + w * 1.4 + 0.4), -3, smoothstep(32, 43, d));
}
const landSurf = (x, z, d) => { const w = riverAt(x, z); return w < 1.2 ? SURF.SAND : w < 26 + fbm(x / 10, z / 10, 9) * 12 ? SURF.ROUGH : SURF.SAND; };

const course = puzzleHole({
  id: 'nile', name: 'Nile Crossing', par: 8, theme: 'tomb', music: 'sky', decor: 'nile',
  describe: 'Three canals: one is slow, one is a trap and one goes under the river. Catch the ferry, dodge hippos and crocodiles, and aim upstream on the last ford to reach the island temple.',
  look: {
    swatch: 'linear-gradient(#8fd8f5 38%, #e9c988 38% 52%, #2f9fc4 52% 68%, #57b84f 68%)',
    sky: ['#2f8fe0', '#a8e2f7', '#fff0cc'], fog: ['#d5ecec', 200, 760], sun: '#fff0c8', sunDir: [0.45, 0.82, -0.35], hemi: ['#ecf8ff', '#9aa35a', 1.08], sunI: 2.15,
    cliff: '#b98f58', clouds: { n: 9, y: [85, 130], color: '#ffffff' },
    surf: { [SURF.ROUGH]: '#6bb04a', [SURF.FAIRWAY]: '#e0b872', [SURF.GREEN]: '#4fc478', [SURF.TEE]: '#cf5a3c', [SURF.PATH]: '#c79a5c', [SURF.SAND]: '#f0d596', [SURF.ROCK]: '#a87f4e', [SURF.BRIDGE]: '#cfc0a0', [SURF.MILK]: '#c99e5a' },
    flag: '#1f6fd4', sea: true,
  },
  tee: { x: 0, z: 0 }, hole, o, movers, land, landSurf,
  lanes: [R(-11, 11, -21, 125), R(-11, 93, 103, 125), R(71, 93, 10, 125), R(71, 153, 10, 32), R(131, 153, 10, 103), { x: ISLAND.x, z: ISLAND.z, r: ISLAND.r }],
  corners: [{ x: 0, z: 114, nx: -1, nz: 1 }, { x: 82, z: 114, nx: 1, nz: 1 }, { x: 82, z: 21, nx: -1, nz: -1 }, { x: 142, z: 21, nx: 1, nz: -1 }],
  pits: [CROSS1, CROSS2], greens: [{ x: ISLAND.x, z: ISLAND.z, r: ISLAND.r + 2 }],
  // No walls over the open water: the ferry comes and goes there.
  wallSkip: (x, z) => z > RIVER.z0 - 0.6 && z < RIVER.z1 + 0.6 && x < 100,
  // Between the banks there is only river, inside the lanes and out, but for the causeways.
  floor: (x, z) => (x < 100 && z > RIVER.z0 && z < RIVER.z1 && ![CAUSEWAY, ...FORDS].some((k) => within(k, x, z, -0.01)) ? RIVER.bed : x > 128 && z > FORD.z0 - 4 && z < FORD.z1 + 4 ? -0.7 * smoothstep(FORD.z0 - 4, FORD.z0, z) * (1 - smoothstep(FORD.z1, FORD.z1 + 4, z)) : 0),
  surf: (x, z, d) => {
    if (d > 1) return null;
    if (z > RIVER.z0 - 2 && z < RIVER.z1 + 2 && x < 100) return SURF.BRIDGE;
    return within(POOL, x, z) || within(FORD, x, z) || (z > CANAL.z0 && z < CANAL.z1 && x < 12) ? SURF.PATH : null;
  },
  pipes: [pipe(GATE.x, CANAL.z1 - 2.4, 0, { x: 14, z: 114, yaw: Math.PI / 2 }, '#2fa6c9', { culvert: true })],
  strips: [
    strip(-3.2, 3.2, CANAL.z0 + 1, CANAL.z1 - 1, 0, -1, 9, 9),
    strip(-11, -4.2, CANAL.z0 + 1, CANAL.z1 - 1, 0, 1, 22, 26),
    strip(FORD.x0, FORD.x1, FORD.z0 + 1, FORD.z1 - 1, -1, 0, 14, 12),
  ],
  path: [[0, 0], [0, 26], [0, 68], [5, 82], [5, 100], [0, 114], [28, 114], [82, 114], [76, 100], [76, 82], [82, 66], [74.8, 53], [75, 42], [82, 21], [109, 21], [142, 21], [146, 84], [142, 101], [hole.x, hole.z]],
  cartPath: [[0, 14], [0, 68], [4, 76], [5, 82], [5, 100], [4, 108], [12, 114], [26, 114], [40, 113.8], [58, 112], [69, 112.5], [76, 108], [78.3, 101], [78.3, 82], [78, 66], [74.8, 57], [74.8, 42], [78, 30], [86, 21.5], [102, 21.5], [109, 25], [118, 21.5], [134, 21], [142, 30], [142, 116]],
  aimNear: 22, deepPits: 0, killY: -3, pitY: -6,
  river: RIVER, canal: CANAL, gate: GATE, pool: POOL, fords: FORDS, causeway: CAUSEWAY, wheel: WHEEL, jars, reeds, ford: FORD, island: ISLAND, columns, riverAt,
});

const rng = mulberry32(seed * 977);
const ok = (min, max, low, high = 99) => (x, z) => { const d = course.out(x, z), w = riverAt(x, z); return d > min && d < max && w > low && w < high && course.maskAt(x, z); };
const put = (kind, count, pad, s0, s1, test, y = 0) => scatter(course.props, rng, course.bounds, course.heightAt, { kind, count, pad, s0, s1, y, ok: test });
put('palm', 74, 6.5, 0.9, 1.5, ok(5, 34, 5));
put(['bush', 'plant'], 90, 3, 0.7, 1.2, ok(4, 30, 3, 34));
put('rock', 26, 6, 0.6, 1.4, ok(6, 40, 20));
export default course;
