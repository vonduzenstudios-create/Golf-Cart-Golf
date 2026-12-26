// The Unfinished Pyramid: a square spiral that climbs from the builders' yard to the gold cap, eighteen metres up.
// Dodge the sledges and take the ramp, or slip through the shaft the builders left open. Then line up with a plank over the
// gap, keep off the open edge while the wall punches stones at you, bank through the zigzag, climb the grand gallery
// (the gutter beside it brings you back down) and get past the capstan to the summit.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, lerp, mulberry32, smoothstep, clamp } from '../math.js';
import { rect, scatter } from './wild.js';
import { obstacles, pipe, puzzleHole, strip, R } from './puzzle.js';

const seed = 2560;
const o = obstacles();
const ramp = (v, a, b, y0, y1) => lerp(y0, y1, clamp((v - a) / (b - a), 0, 1));
const hole = { x: -60, z: 34 };

// The floors of the spiral, from the yard up. Each lane has its own height profile.
const ALLEY = { x0: -11, x1: -4, z: 55 }; // beside the first ramp, down at yard level, with the shaft at its end
const GALLERY = { x0: -36, x1: -29, z0: 18, z1: 44, gutter: 45 }; // the climb is only this wide; the gutter runs beside it
const LANES = [
  R(-11, 11, -21, 107, { y: (x, z) => (x < ALLEY.x1 && z > 38 ? (z < ALLEY.z ? 0 : 4) : ramp(z, 40, 56, 0, 4)) }),
  R(-97, 11, 87, 105, { y: (x) => ramp(-x, 52, 66, 4, 7) }),
  R(-97, -79, -5, 105, { y: (x, z) => ramp(-z, -60, -46, 7, 10) }),
  R(-97, -19, -5, 13, { y: () => 10 }),
  R(-37, -19, -5, 77, { y: (x, z) => (x > GALLERY.x1 && z > GALLERY.z0 ? (z < GALLERY.gutter ? 10 : 16) : ramp(z, GALLERY.z0, GALLERY.z1, 10, 16)) }),
  R(-69, -19, 59, 77, { y: () => 16 }),
  R(-69, -51, 32, 77, { y: (x, z) => ramp(-z, -58, -50, 16, 18) }),
  R(-73, -47, 23, 47, { y: () => 18 }),
];
const laneY = (l, x, z) => l.y(clamp(x, l.x0, l.x1), clamp(z, l.z0, l.z1));
const laneD = (l, x, z) => rect(x, z, l.x0, l.x1, l.z0, l.z1);
function floor(x, z) {
  let best = Infinity, y = 0;
  for (const l of LANES) { const d = laneD(l, x, z); if (d < best - 1e-6) { best = d; y = laneY(l, x, z); } }
  return y;
}
const summit = (x, z) => x < -48 && x > -72 && z < 50 && z > 24;

// 1. The yard: stone blocks on sledges cross the lane.
const sledge = (z, dir, offset) => ({ id: 'sledge', x: dir * -7.4, y: 1.7, z, dir, slide: { x: dir * 14.8, y: 0, z: 0 }, period: 7, offset, boxes: [{ x: 0, y: 0, z: 0, hx: 2.6, hy: 1.7, hz: 1.8 }] });
// The wall between the ramp and the alley to the shaft.
o.box(ALLEY.x1 - 0.5, ALLEY.x1 + 0.5, -0.5, 6.2, 39, 57, 'parapet');
const SHAFT = { x: -7.6, z: 52.4 };

// 2. The gap in the masonry: two planks, one of them under a block that swings from a crane.
const PLANKS = [R(-39, -23, 89, 95), R(-39, -23, 99, 107)];
const GAP = R(-38, -24, 84, 108, { keep: PLANKS });

// 3. The open edge. Stones shoot out of the pyramid's side; there is nothing to stop a ball on the other.
const EDGE = { z0: 14, z1: 43 };
const punch = (z, offset) => ({ id: 'punch', x: -76.4, y: 11.5, z, slide: { x: -8.5, y: 0, z: 0 }, period: 5, offset, piston: true, boxes: [{ x: 0, y: 0, z: 0, hx: 2.6, hy: 1.4, hz: 1.7 }] });

// 4. The zigzag: two smooth slabs set across the lane.
const zigzag = [[-73, -5.6, -63.5, 3.6], [-54.5, 13.6, -45, 4.4]];
for (const w of zigzag) o.wall(...w, 'zigzag', { y: 10, h: 3, t: 1.2, bounce: 0.95 });

// 5. The balustrade between the grand gallery and its gutter.
o.plank({ x: GALLERY.x1 + 0.5, y: 12.3, z: GALLERY.z0 - 0.4 }, { x: GALLERY.x1 + 0.5, y: 18.3, z: GALLERY.z1 + 1.4 }, 0.55, 'balustrade', { t: 9, slick: true, bounce: 0.6 });

// 7. The summit: a gold block on each corner of the platform.
const caps = [[-69, 27], [-51, 27], [-70, 43.5], [-50, 43.5]];
for (const [x, z] of caps) o.post(x, z, 1.7, 18, 3.4, 'cap', { bounce: 0.9 });

const movers = [
  sledge(17, 1, 0), sledge(29, -1, 0.3),
  { id: 'slab', x: SHAFT.x, y: 2.3, z: SHAFT.z - 2, slide: { x: 0, y: 5, z: 0 }, period: 5, offset: 0.2, boxes: [{ x: 0, y: 0, z: 0, hx: 3.1, hy: 2.2, hz: 0.45 }] },
  { id: 'crane', x: -31, y: 18, z: 101.5, axis: { x: 0, y: 0, z: 1 }, swing: 0.7, period: 4.2, offset: 0.1, boxes: [{ x: 0, y: -11.6, z: 0, hx: 1.5, hy: 1.5, hz: 1.9 }] },
  punch(37, 0), punch(29, 0.33), punch(21, 0.66),
  { id: 'capstan', x: -45, y: 17.3, z: 68, axis: { x: 0, y: 1, z: 0 }, spin: 0.75, phase: 0, boxes: [{ x: 0, y: 0, z: 0, hx: 6.6, hy: 0.7, hz: 0.4 }, { x: 0, y: 0, z: 0, hx: 0.4, hy: 0.7, hz: 6.6 }, { x: 0, y: 0.4, z: 0, hx: 1.1, hy: 1.7, hz: 1.1 }] },
  // The gold capstone, hanging on its rope in front of the cup.
  { id: 'capstone', x: -60, y: 32, z: 45.5, axis: { x: 0, y: 0, z: 1 }, swing: 0.55, period: 4.6, offset: 0.4, boxes: [{ x: 0, y: -11.6, z: 0, hx: 1.7, hy: 1.4, hz: 1.7 }] },
];

const dune = (x, z, d) => smoothstep(8, 26, d) * (0.4 + fbm(x / 22, z / 22, seed) * 4.5);
/** The pyramid's own stepped face: every floor of the spiral slopes away to the desert or to the floor below. */
function land(x, z, d) {
  let y = lerp(0.3 + dune(x, z, d), -1.6, smoothstep(30, 43, d)); // down to the flat desert at the edge of the map
  for (const l of LANES) { const k = laneD(l, x, z), top = laneY(l, x, z); if (top > 0) y = Math.max(y, top - Math.max(0, k - 2.4) * 1.5); }
  return y;
}

const course = puzzleHole({
  id: 'pyramid', name: 'The Unfinished Pyramid', par: 8, theme: 'tomb', music: 'menu', decor: 'pyramid',
  describe: 'Climb a half-built pyramid to the cup on top. Line up with the planks, mind the edge with no wall, and only the narrow side of the grand gallery goes up.',
  look: {
    swatch: 'linear-gradient(#f79a5c 40%, #ffd48a 40% 52%, #d79a50 52% 70%, #b9773c 70%)',
    sky: ['#6f86d6', '#ffcfa6', '#ffe9c6'], fog: ['#f7d3a4', 200, 760], sun: '#ffe0b0', sunDir: [0.62, 0.5, -0.45], hemi: ['#ffeeda', '#b08a68', 1.1], sunI: 2.2,
    cliff: '#d0a064', clouds: { n: 14, y: [80, 125], color: '#ffe2c8' },
    surf: { [SURF.ROUGH]: '#ecc58a', [SURF.FAIRWAY]: '#e6c899', [SURF.GREEN]: '#f0c23c', [SURF.TEE]: '#c2563a', [SURF.PATH]: '#dcae72', [SURF.SAND]: '#f2cf98', [SURF.ROCK]: '#8a5c34', [SURF.BRIDGE]: '#b07a42' },
    // Paving slabs, and a gold checkerboard on top.
    tint(x, z, s) {
      if (s === SURF.GREEN) return (Math.floor(x / 4) + Math.floor(z / 4)) & 1 ? '#f4c93f' : '#e6b22e';
      if (s === SURF.FAIRWAY) return ['#e8cc9e', '#dfc08e', '#efd6ac'][Math.abs(Math.floor(x / 4) * 7 + Math.floor(z / 4) * 5) % 3];
      return null;
    },
    flag: '#c2352a', sea: true,
  },
  tee: { x: 0, z: 0 }, hole, o, movers, land, floor, landSurf: (x, z, d) => (d < 24 && LANES.slice(1).some((l) => laneD(l, x, z) < 14) ? SURF.PATH : SURF.SAND),
  lanes: LANES,
  corners: [{ x: 0, z: 96, nx: 1, nz: 1, w: 11 }, { x: -88, z: 96, nx: -1, nz: 1, w: 9 }, { x: -88, z: 4, nx: -1, nz: -1, w: 9 }, { x: -28, z: 4, nx: 1, nz: -1, w: 9 }, { x: -28, z: 68, nx: 1, nz: 1, w: 9 }, { x: -60, z: 68, nx: -1, nz: 1, w: 9 }],
  pits: [GAP],
  wallSkip: (x, z) => x < -96 && z > EDGE.z0 && z < EDGE.z1,
  surf: (x, z, d) => (d > 1 ? null : summit(x, z) ? SURF.GREEN : x < -22 && x > -40 && z > 84 && z < 108 ? SURF.BRIDGE : null),
  pipes: [pipe(SHAFT.x, SHAFT.z, 0, { x: -44, z: 96, yaw: -Math.PI / 2 }, '#ff9d2e', { shaft: true })],
  // The gutter beside the gallery runs back down.
  strips: [strip(GALLERY.x1 + 1, -19, GALLERY.z0 + 2, GALLERY.gutter - 1, 0, -1, 9, 8)],
  path: [[0, 0], [0, 34], [3.6, 42], [3.6, 60], [0, 96], [-22, 92], [-40, 92], [-88, 96], [-88, 4], [-66, 8], [-46, 0], [-31, 4], [-32.5, 18], [-32.5, 46], [-28, 68], [-60, 68], [hole.x, hole.z]],
  cartPath: [[0, 10], [0, 32], [3.6, 42], [3.6, 58], [2, 80], [-2, 91], [-20, 92], [-42, 92], [-60, 96], [-80, 95], [-89.5, 88], [-91.5, 50], [-91.5, 14], [-86, 6], [-72, 8], [-62, 8.5], [-54, 3], [-45, -0.5], [-37, 3], [-33, 12], [-32.5, 18], [-32.5, 48], [-30, 61], [-37, 73.8], [-53, 73.8], [-60, 64], [-60, 40]],
  aimNear: 18, deepPits: 4, killY: -3, pitY: -8, dish: 0.3,
  floors: LANES, laneY, laneD, gallery: GALLERY, alley: ALLEY, shaft: SHAFT, planks: PLANKS, gap: GAP, edge: EDGE, zigzag, caps, summit: { x: hole.x, z: hole.z, y: 18 },
});

// Over the open edge is gone, even on the narrow kerb beyond it.
const off = course.outOfPlay;
course.outOfPlay = (x, z) => off(x, z) || (x < -97.4 && z > EDGE.z0 && z < EDGE.z1);

const rng = mulberry32(seed * 977);
const ok = (min, max) => (x, z) => { const d = course.out(x, z); return d > min && d < max && course.maskAt(x, z) && !LANES.slice(1).some((l) => laneD(l, x, z) < 17); };
scatter(course.props, rng, course.bounds, course.heightAt, { kind: 'palm', count: 26, pad: 7, s0: 0.8, s1: 1.3, ok: ok(7, 40) });
scatter(course.props, rng, course.bounds, course.heightAt, { kind: 'rock', count: 40, pad: 6, s0: 0.6, s1: 1.6, ok: ok(5, 42) });
export default course;
