// Temple of the Sun: a sunbeam comes in over the gate and is passed from mirror to mirror through the whole temple.
// A ball played along the beam banks exactly as the light does. The first mirror turns: one way sends you on, the other
// into the sundial court, whose door leads somewhere else every few seconds. Then the hall of columns, the two-mirror step
// across the sacred lake, the sun barge, and the bronze doors of the shrine.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, lerp, mulberry32, smoothstep } from '../math.js';
import { scatter } from './wild.js';
import { obstacles, pipe, puzzleHole, within, R } from './puzzle.js';

const seed = 1353;
const o = obstacles();
const hole = { x: 80, z: 72 };

// The beam, corner by corner. Every bend has a mirror or a gold bank on it.
const beam = [[0, -14], [0, 90], [-40, 90], [-40, 158], [18, 158], [18, 150], [58, 150], [58, 72], [80, 72]];

// 1. The avenue of rams, an obelisk in the middle of it, and the pylon gate.
const rams = [[-7, 16], [7, 16], [-7, 32], [7, 32], [-7, 48], [7, 48]];
for (const [x, z] of rams) o.box(x - 1.5, x + 1.5, 0, 2.6, z - 2.6, z + 2.6, 'ram', { bounce: 0.8 });
const PYLON = { z: 61, gap: 4.2, h: 15 };
for (const s of [-1, 1]) o.box(Math.min(s * PYLON.gap, s * 12), Math.max(s * PYLON.gap, s * 12), 0, PYLON.h, 59, 63, 'pylon');

// 2. The hall of mirrors.
const HALL = R(-53, 33, 61, 117);
const MIRROR = { hl: 4.6, h: 4.6 };
/** A fixed mirror. It stands a ball's radius back from the bend it serves, so a ball turns exactly where the beam does. */
// The ball gives back about half of a bounce, so a true mirror has to give back more than all of its own.
const mirrors = [];
function mirror([bx, bz], [ix, iz], [ox, oz], hl = MIRROR.hl, y = 0) {
  const x = bx + (ix - ox) * 1.56, z = bz + (iz - oz) * 1.56, k = (ix - ox) * (iz - oz) > 0 ? -1 : 1, c = hl * Math.SQRT1_2;
  mirrors.push({ x, z, k, hl, y });
  o.wall(x - c, z - k * c, x + c, z + k * c, 'mirror', { h: MIRROR.h, t: 0.8, bounce: 1.43, y });
}
mirror([-40, 90], [-1, 0], [0, 1]);
mirror([24, 90], [1, 0], [0, 1]);
// Screens that close off the easy diagonal to the way out.
const screens = [[-27, 117.6, -27, 99], [12, 117.6, 12, 99]];
for (const s of screens) o.wall(...s, 'screen', { h: 4, t: 1.2 });
const hallColumns = [[-16, 75], [-30, 73], [-46, 74], [16, 75], [28, 73], [-14, 106], [0, 111]];
for (const [x, z] of hallColumns) o.post(x, z, 1.5, 0, 11, 'column', { bounce: 0.85 });
const DIAL = { x: 24, z: 111.5, period: 3 };

// 3. The hall of columns.
const HYPO = R(-63, -17, 123, 167);
const hypoColumns = [];
for (const x of [-57, -48.5, -31.5, -23]) for (const z of [129.5, 139, 164]) hypoColumns.push([x, z]);
hypoColumns.push([-57, 151], [-52, 159]);
for (const [x, z] of hypoColumns) o.post(x, z, 1.7, 0, 13, 'column', { bounce: 0.9 });
mirror([-40, 158], [0, 1], [1, 0]);

// 4. The sacred lake: over one bridge, across the island by its two mirrors, over the other bridge.
const POOL1 = R(-6, 8, 142, 166, { keep: [R(-7, 9, 155, 165)] }), POOL2 = R(26, 38, 142, 166, { keep: [R(25, 39, 143, 153)] });
mirror([18, 158], [1, 0], [0, -1], 3.3);
mirror([18, 150], [0, -1], [1, 0], 3.3);

// 5. The barge sails across the way down to the shrine. The shrine's floor is raised.
const FLOOR = 2.5;
const BARGE = { x: 58, z: 118 };

const door = (z, side) => ({ id: 'door', x: 68, y: FLOOR + 2, z, side, slide: { x: 0, y: 0, z: side * 4.2 }, period: 5.5, offset: 0.1, boxes: [{ x: 0, y: 0, z: 0, hx: 0.5, hy: 2, hz: 2.2 }] });
for (const s of [-1, 1]) o.box(67, 69, FLOOR - 1, FLOOR + 7, s < 0 ? 62.6 : 76.6, s < 0 ? 67.4 : 81.4, 'shrinewall');
const movers = [
  // The turning mirror: it rests at one slant, swings over to the other and rests there.
  { id: 'turnmirror', x: 0, y: 2.3, z: 93.1, axis: { x: 0, y: 1, z: 0 }, phase: 0, swing: Math.PI / 4, hold: 2.6, period: 9, offset: 0.25, boxes: [{ x: 0, y: 0, z: 0, hx: MIRROR.hl, hy: 2.3, hz: 0.4, bounce: 1.43, slick: true }] },
  { id: 'shutter', x: -40, y: -2, z: 139, slide: { x: 0, y: 4, z: 0 }, period: 5, offset: 0.4, boxes: [{ x: 0, y: 0, z: 0, hx: 5.6, hy: 1.9, hz: 0.6 }] },
  { id: 'barge', x: 53.7, y: 1.8, z: BARGE.z, slide: { x: 8.6, y: 0, z: 0 }, period: 8, offset: 0.2, boxes: [{ x: 0, y: 0, z: 0, hx: 4.4, hy: 1.6, hz: 1.7 }] },
  door(69.8, -1), door(74.2, 1),
];

const floor = (x, z) => (x > 40 ? FLOOR * (1 - smoothstep(92, 104, z)) : 0);
// The precinct outside the walls, sloping down to the flat desert at the edge of the map.
const land = (x, z, d) => lerp(floor(x, z) * (1 - smoothstep(6, 20, d)) + 0.6 + fbm(x / 20, z / 20, seed) * 3.4 * smoothstep(8, 24, d), -2, smoothstep(30, 43, d));

const course = puzzleHole({
  id: 'suntemple', name: 'Temple of the Sun', par: 7, theme: 'tomb', music: 'sky', decor: 'suntemple',
  describe: 'Follow the sunbeam: a ball played along it banks off the mirrors just as the light does. Wait for the first mirror to turn your way, or read the sundial to see where its door leads.',
  look: {
    swatch: 'linear-gradient(#7fc4e8 36%, #ffe9b0 36% 50%, #f3e3c0 50% 72%, #23a596 72%)',
    sky: ['#3a78c8', '#bfe0f0', '#ffe6b8'], fog: ['#f4e2c0', 190, 720], sun: '#ffeeb8', sunDir: [0.12, 0.75, -0.62], hemi: ['#fff6e0', '#b9a070', 1.1], sunI: 2.1,
    cliff: '#c8a878', clouds: { n: 8, y: [90, 130], color: '#fff6e4' },
    surf: { [SURF.ROUGH]: '#e4c78e', [SURF.FAIRWAY]: '#f0e0bc', [SURF.GREEN]: '#23a596', [SURF.TEE]: '#c9452f', [SURF.PATH]: '#d9c49a', [SURF.SAND]: '#efd7a0', [SURF.ROCK]: '#6fa8a0', [SURF.BRIDGE]: '#d8c296' },
    tint(x, z, s) {
      if (s === SURF.GREEN) return (Math.floor(x / 4) + Math.floor(z / 4)) & 1 ? '#27ad9d' : '#1f9a8c';
      if (s !== SURF.FAIRWAY) return null;
      const chk = (Math.floor(x / 4) + Math.floor(z / 4)) & 1;
      if (within(HALL, x, z, -1.5)) return chk ? '#3f73b8' : '#3868aa';
      if (within(HYPO, x, z, -1.5)) return chk ? '#d98d62' : '#cf8257';
      return chk ? '#f0e0bc' : '#e6d3aa';
    },
    flag: '#ffb400', sea: true,
  },
  tee: { x: 0, z: 0 }, hole, o, movers, land, floor,
  lanes: [R(-11, 11, -21, 63), HALL, R(-49, -31, 115, 125), HYPO, R(-19, 67, 145, 163), R(49, 67, 63, 163), R(49, 91, 63, 81)],
  corners: [{ x: 58, z: 150, nx: 1, nz: 1, w: 13 }, { x: 58, z: 72, nx: -1, nz: -1, w: 9 }],
  pits: [POOL1, POOL2], greens: [R(69, 93, 61, 83)],
  surf: (x, z, d) => (d < 1 && z > 142 && ((x > -8 && x < 10) || (x > 24 && x < 40)) ? SURF.BRIDGE : null),
  pipes: [pipe(DIAL.x, DIAL.z, 0, { x: -10, z: 158, yaw: Math.PI / 2 }, '#ffb400', { dial: true })],
  path: [[0, 0], [0, 86], [-40, 92], [-40, 158], [-8, 158], [12, 158], [14, 154], [22, 154], [24, 150], [58, 150], [58, 72], [hole.x, hole.z]],
  cartPath: [[0, 14], [0, 76], [-6, 82], [-12, 90], [-32, 96], [-40, 104], [-41, 126], [-49, 131], [-53, 136], [-53, 143], [-46, 146], [-34, 151], [-25, 156], [-12, 158], [-4, 158], [9, 158], [13, 155], [18, 154], [23, 152.5], [27, 150], [50, 150], [59, 143], [63, 132], [63, 108], [59, 96], [58, 80], [64, 72.5], [74, 72]],
  aimNear: 20, deepPits: 0, roll: 0.7, killY: -3.5, pitY: -10,
  beam, rams, pylon: PYLON, mirrors, mirrorSize: MIRROR, screens, columns: [...hallColumns, ...hypoColumns], hall: HALL, hypo: HYPO, dial: DIAL, pools: [POOL1, POOL2], shrine: { y: FLOOR }, barge: BARGE,
});
// The sundial's door moves on every few seconds: the lake, back to the gate, or the hall of columns.
course.portals[0].cycle = { period: DIAL.period, to: [course.portals[0].to, { x: 0, z: 4, y: 0, yaw: 0 }, { x: -40, z: 117, y: 0, yaw: 0 }] };

const rng = mulberry32(seed * 977);
const ok = (min, max) => (x, z) => { const d = course.out(x, z); return d > min && d < max && course.maskAt(x, z); };
scatter(course.props, rng, course.bounds, course.heightAt, { kind: 'palm', count: 58, pad: 7, s0: 0.9, s1: 1.4, ok: ok(6, 38) });
scatter(course.props, rng, course.bounds, course.heightAt, { kind: ['bush', 'plant', 'rock'], count: 60, pad: 4, s0: 0.6, s1: 1.2, ok: ok(5, 38) });
export default course;
