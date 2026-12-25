// Candy Land: a long putt-putt hole made of sweets. Rattle through the springy gumdrops, aim upstream to cross the
// chocolate river, climb the cake to the gumball machine and choose a coloured chute, or walk round past the turning
// lollipops and the liquorice slalom. Jawbreakers roll across the last lane, and the cup is inside a doughnut that turns.
import { SURF } from '../constants.js';
import { fbm, mulberry32, smoothstep } from '../math.js';
import { scatter } from './wild.js';
import { obstacles, pipe, puzzleHole, R } from './puzzle.js';

const seed = 41;
const o = obstacles();
const TOP = 5; // the top of the cake

// 1. Gumdrops that throw a ball back.
const drops = [[-5.5, 24], [5.5, 24], [0, 36], [-9.4, 38], [9.4, 38], [-5, 50], [5, 50]];
const posts = drops.map(([x, z], i) => ({ x, y: 0, z, r: 1.7, h: 2.6, kick: 15, v: i }));

// 2. The chocolate river flows to the left (+x). It carries a slow ball down to the wafer-cone drain.
const RIVER = { z0: 66, z1: 88 };

// 3. The gumball machine on top of the cake: three chutes between candy canes, and the way round on the left.
const CAKE = { x0: 30, x1: 42, chutes: 83 };
for (const z of [109, 116.3, 123.6, 131]) o.box(CAKE.chutes - 6, CAKE.chutes + 1, TOP, TOP + 3, z - 0.6, z + 0.6, 'cane');
o.box(CAKE.chutes - 0.2, CAKE.chutes + 1, TOP, TOP + 9, 109, 131, 'machine');

// 5. Liquorice slalom.
o.wall(81, 206, 93.5, 206, 'liquorice'); o.wall(103, 220, 90.5, 220, 'liquorice'); o.wall(81, 234, 93.5, 234, 'liquorice');

const hole = { x: -6, z: 256 };
const DONUT = { r: 10.5, tube: 1.5 };
// The doughnut: eight pieces of ring with two gaps, turning slowly round the cup.
const donut = [];
for (let k = 0; k < 16; k++) {
  if (k === 0 || k === 1 || k === 8 || k === 9) continue;
  const a = ((k + 0.5) / 16) * Math.PI * 2;
  donut.push({ x: Math.cos(a) * DONUT.r, y: 0, z: Math.sin(a) * DONUT.r, hx: DONUT.tube * 0.8, hy: 1.5, hz: DONUT.r * Math.tan(Math.PI / 16) + 0.25, q: { x: 0, y: Math.sin(-a / 2), z: 0, w: Math.cos(-a / 2) } });
}
const jaw = (x, offset, r) => ({ id: 'jawbreaker', x, y: r, z: 247.5, slide: { x: 0, y: 0, z: 17 }, period: 5.5, offset, r, boxes: [{ x: 0, y: 0, z: 0, r }] });
const movers = [
  { id: 'lolly', x: 92, y: 1.7, z: 172, axis: { x: 0, y: 1, z: 0 }, spin: 1, phase: 0, boxes: [{ x: 0, y: 0, z: 0, hx: 6.5, hy: 1, hz: 0.5 }, { x: 0, y: 0, z: 0, hx: 0.5, hy: 1, hz: 6.5 }] },
  { id: 'donut', x: hole.x, y: 1.3, z: hole.z, axis: { x: 0, y: 1, z: 0 }, spin: 0.22, phase: 0, boxes: donut },
  jaw(62, 0, 2.3), jaw(44, 0.4, 2.6), jaw(28, 0.75, 2.1),
];

function floor(x, z) {
  if (z < 134 && x > 20) return TOP * smoothstep(CAKE.x0, CAKE.x1, x);
  if (x > 70) return TOP * (1 - smoothstep(136, 156, z));
  return 0;
}
// Candy hills: frosting by the lanes, then rolling pink.
const land = (x, z, d) => Math.max(0, floor(x, z)) * (1 - smoothstep(3, 16, d)) + 0.8 + smoothstep(6, 26, d) * (3 + fbm(x / 30, z / 30, seed) * 7) + fbm(x / 12, z / 12, seed + 2) * smoothstep(5, 12, d) + Math.max(0, d - 32) ** 2 * 0.1;

const course = puzzleHole({
  id: 'candy', name: 'Candy Land', par: 7, theme: 'candy', music: 'sky', decor: 'candy',
  describe: 'Springy gumdrops, a chocolate river that sweeps you downstream, a gumball machine with three chutes and a cup inside a turning doughnut.',
  tee: { x: 0, z: 0 }, hole, o, movers, posts, floor, land,
  landSurf: (x, z, d) => (d < 5 + fbm(x / 7, z / 7, 9) * 3 ? SURF.ROCK : SURF.ROUGH),
  lanes: [R(-11, 11, -21, 131), R(-11, 103, 109, 131), R(81, 103, 109, 267), R(-6, 103, 245, 267), { x: hole.x, z: hole.z, r: 21 }],
  corners: [{ x: 0, z: 120, nx: -1, nz: 1 }, { x: 92, z: 256, nx: 1, nz: 1 }],
  greens: [{ x: hole.x, z: hole.z, r: 21 }],
  push: (x, z) => (z > RIVER.z0 && z < RIVER.z1 && Math.abs(x) < 11 ? { x: 1, z: 0, a: 20, max: 12 } : null),
  pipes: [
    pipe(8.8, 77, Math.PI / 2, { x: -6, z: 58, yaw: 0 }, '#d39a52', { drain: true }),
    pipe(CAKE.chutes - 2.4, 112.6, Math.PI / 2, { x: 92, z: 186, yaw: 0 }, '#ffd23f'),
    pipe(CAKE.chutes - 2.4, 120, Math.PI / 2, { x: 78, z: 256, yaw: -Math.PI / 2 }, '#ff4f6d'),
    pipe(CAKE.chutes - 2.4, 127.3, Math.PI / 2, { x: 92, z: 140, yaw: 0 }, '#3fa7ff'),
  ],
  surf: (x, z, d) => (d < 0.1 && z > RIVER.z0 && z < RIVER.z1 && Math.abs(x) < 12 ? SURF.PATH : null),
  path: [[0, 0], [3, 36], [0, 60], [0, 92], [0, 120], [30, 120], [80, 127], [92, 140], [98, 172], [98, 206], [86, 220], [98, 234], [92, 256], [30, 256], [hole.x, hole.z]],
  cartPath: [[0, 10], [0, 26], [4.7, 36], [0, 46], [0, 60], [-3, 77], [0, 96], [4, 112], [14, 120], [60, 120], [72, 127.3], [80, 127.3], [92, 140], [92, 156], [100.5, 172], [98, 190], [98, 207], [86, 219], [86, 224], [98, 233], [98, 240], [88, 254], [60, 256], [20, 256]],
  aimNear: 20, cliffs: { cake: CAKE, top: TOP }, river: RIVER, drops, donut: DONUT,
  look: {
    sky: ['#6fbcff', '#ffcdea', '#fff1c9'], fog: ['#ffd9ef', 190, 700], sun: '#fff1e0', sunDir: [0.4, 0.85, 0.35], hemi: ['#fff0fa', '#d08ab8', 1.1], sunI: 2.0,
    cliff: '#c68bd8', clouds: { n: 22, y: [70, 120], color: '#ffd0ea' },
    surf: { [SURF.ROUGH]: '#f6a9cf', [SURF.FAIRWAY]: '#8fe3c4', [SURF.GREEN]: '#a9f0a0', [SURF.SAND]: '#fff6fb', [SURF.TEE]: '#ffd36e', [SURF.ROCK]: '#fff1f8', [SURF.PATH]: '#6b3d22' },
    flag: '#ff3d8b',
    swatch: 'linear-gradient(#ffd3ee 45%, #8fe3c4 45% 70%, #f6a9cf 70%)',
  },
});

const rng = mulberry32(seed * 977);
const ok = (min, max) => (x, z) => { const d = course.out(x, z); return d > min && d < max && course.maskAt(x, z) && !(x > 60 && x < 125 && z > 96 && z < 134); };
const put = (kind, count, pad, s0, s1, min, max) => scatter(course.props, rng, course.bounds, course.heightAt, { kind, count, pad, s0, s1, ok: ok(min, max) });
put('cupcake', 9, 16, 1, 1.8, 11, 30); put('icecream', 8, 14, 1, 1.6, 9, 30); put('lollipop', 34, 9, 0.8, 1.3, 5, 26);
put('cottontree', 60, 6, 0.8, 1.5, 9, 38); put('gumdropdeco', 26, 6, 0.7, 1.6, 6, 34); put('candy', 16, 8, 0.9, 1.4, 4, 24); put('peppermint', 36, 4, 0.7, 1.3, 3.5, 26); put('sprinkle', 90, 1.8, 0.7, 1.3, 3, 24);
export default course;

/** Colliders for this hole's own scenery (null for kinds it does not own). */
export function candySolids(p) {
  const s = p.s || 1;
  switch (p.kind) {
    case 'gumdropdeco': return [{ shape: 'ball', x: p.x, y: p.y + 0.2 * s, z: p.z, r: 2.3 * s }];
    case 'lollipop': return [{ shape: 'cyl', x: p.x, y: p.y + 4 * s, z: p.z, r: 0.35 * s, hh: 4 * s }];
    case 'cottontree': return [{ shape: 'cyl', x: p.x, y: p.y + 2.5 * s, z: p.z, r: 0.5 * s, hh: 2.5 * s }];
    case 'cupcake': return [{ shape: 'cyl', x: p.x, y: p.y + 3 * s, z: p.z, r: 4.2 * s, hh: 3 * s }];
    case 'icecream': return [{ shape: 'cyl', x: p.x, y: p.y + 5 * s, z: p.z, r: 2.6 * s, hh: 5 * s }];
    case 'peppermint': case 'sprinkle': return [];
    default: return null;
  }
}
