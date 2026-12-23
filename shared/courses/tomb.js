// Pharaoh's Tomb: a sunken maze cut into the desert. Stone corridors zigzag round a pyramid, with gilded corner slabs
// that bank a well struck ball round the bend. A giant boulder rolls the first passage, quicksand fills the second and
// two sliding stone blocks guard the last, before the burial chamber. Balls that fly out land in heavy sand; ramps let
// carts drive up after them.
import { SURF } from '../constants.js';
import { fbm, smoothstep, lerp, mulberry32, pathDist } from '../math.js';
import { collector, cupDish, polyLen, rectDist } from './adventure-kit.js';

const tee = { x: 0, z: 0 };
const hole = { x: -5, z: 108 };
const TOP = 3.6; // the desert above the corridor floor

// Corridor edges sit on odd metres and the terrain grid on even ones, so the ground steps up inside the 3 m thick walls.
const A = { x0: -13, x1: 13, z0: -21, z1: 61 }, B = { x0: -13, x1: 61, z0: 39, z1: 61 };
const C = { x0: 39, x1: 61, z0: 39, z1: 119 }, D = { x0: 13, x1: 61, z0: 97, z1: 119 };
const CHAMBER = { x0: -23, x1: 15, z0: 89, z1: 127 };
const ROOMS = [A, B, C, D, CHAMBER];
const CUT = 15;
// Outer corners cut off at 45 degrees: [corner x, corner z, inward x, inward z].
const CORNERS = [[-13, 61, 1, -1], [61, 39, -1, 1], [61, 119, -1, -1]];
const cutDepth = (x, z) => Math.max(...CORNERS.map(([cx, cz, ix, iz]) => {
  const a = (x - cx) * ix, b = (z - cz) * iz;
  return a > -6 && b > -6 && a < CUT && b < CUT ? (CUT - a - b) / Math.SQRT2 : -99;
}));
/** Metres outside the tomb floor: 0 inside. */
const outDist = (x, z) => Math.max(0, Math.min(...ROOMS.map((r) => rectDist(x, z, r))), cutDepth(x, z));

// Ramps from the floor up to the desert: a strip `w` wide running `len` metres from a wall in direction (dx, dz).
const RAMPS = [
  { x: -13, z: 18, dx: -1, dz: 0 }, { x: 26, z: 39, dx: 0, dz: -1 }, { x: 61, z: 84, dx: 1, dz: 0 }, { x: 30, z: 119, dx: 0, dz: 1 }, { x: -4, z: 127, dx: 0, dz: 1 },
].map((r) => ({ ...r, w: 7, len: 17 }));
function rampAt(x, z) {
  for (const r of RAMPS) {
    const along = (x - r.x) * r.dx + (z - r.z) * r.dz, across = Math.abs((x - r.x) * r.dz + (z - r.z) * r.dx);
    if (along > -1 && along < r.len && across <= r.w / 2 + 0.5) return Math.max(0, along / r.len) * TOP;
  }
  return null;
}
function heightAt(x, z) {
  const ramp = rampAt(x, z);
  if (ramp !== null) return ramp;
  const out = outDist(x, z);
  if (out < 1.6 || (cutDepth(x, z) > 0 && out < 3)) return cupDish(x, z, hole);
  // Level sand round the tomb, then dunes, then a bowl that keeps balls in.
  const over = Math.max(0, out - 30);
  return TOP + (fbm(x / 24, z / 24, 77) * 3.2 + 1.2) * smoothstep(12, 26, out) + Math.min(30, (over / 9) ** 2 * 3);
}
const QUICKSAND = { x: 50, z: 78, rx: 6.6, rz: 13 };
function surfaceAt(x, z) {
  if (rampAt(x, z) !== null) return SURF.PATH;
  const out = outDist(x, z);
  if (out > 1.6) return out < 14 ? SURF.ROUGH : SURF.SAND;
  if (rectDist(x, z, CHAMBER) <= 1) return SURF.GREEN;
  if (Math.abs(x) < 10 && z > -16 && z < 6) return SURF.TEE;
  if (((x - QUICKSAND.x) / QUICKSAND.rx) ** 2 + ((z - QUICKSAND.z) / QUICKSAND.rz) ** 2 < 1) return SURF.SAND;
  return SURF.FAIRWAY;
}
const bounds = { minX: -90, maxX: 128, minZ: -90, maxZ: 196 };
const path = [[0, 0], [0, 50], [50, 50], [50, 108], [-5, 108]];
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ && pathDist(x, z, path).d < 68;

// ------------------------------------------------------------------ colliders
const { decks, solids, box, wall, post, hull } = collector();
/** A corridor wall along one edge, 3 m thick on the outside, with openings where ramps leave. */
function edge(x0, z0, x1, z1, nx, nz) {
  const L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L;
  let from = 0;
  const cuts = RAMPS.filter((r) => Math.abs((r.x - x0) * nx + (r.z - z0) * nz) < 0.1 && r.dx === nx && r.dz === nz).map((r) => (r.x - x0) * dx + (r.z - z0) * dz).filter((a) => a > 0 && a < L).sort((a, b) => a - b);
  for (const c of [...cuts, null]) {
    const to = c === null ? L : c - 3.5;
    const ax = x0 + dx * from, az = z0 + dz * from, bx = x0 + dx * to, bz = z0 + dz * to;
    box(Math.min(ax, bx, ax + nx * 3), Math.max(ax, bx, ax + nx * 3), -1, TOP, Math.min(az, bz, az + nz * 3), Math.max(az, bz, az + nz * 3), 'tombwall');
    from = c === null ? L : c + 3.5;
  }
}
edge(A.x0, A.z0, A.x1, A.z0, 0, -1);
edge(A.x0, A.z0, A.x0, A.z1 - CUT, -1, 0);
edge(A.x1, A.z0, A.x1, B.z0, 1, 0);
edge(A.x1, B.z0, B.x1 - CUT, B.z0, 0, -1);
edge(A.x0 + CUT, B.z1, C.x0, B.z1, 0, 1);
edge(C.x0, B.z1, C.x0, D.z0, -1, 0);
edge(C.x1, C.z0 + CUT, C.x1, C.z1 - CUT, 1, 0);
edge(CHAMBER.x1, D.z0, C.x0, D.z0, 0, -1);
edge(CHAMBER.x1, D.z1, D.x1 - CUT, D.z1, 0, 1);
edge(CHAMBER.x0, CHAMBER.z0, CHAMBER.x1, CHAMBER.z0, 0, -1);
edge(CHAMBER.x0, CHAMBER.z1, CHAMBER.x1, CHAMBER.z1, 0, 1);
edge(CHAMBER.x0, CHAMBER.z0, CHAMBER.x0, CHAMBER.z1, -1, 0);
// Gatehouse pylons narrow the way into the chamber.
box(CHAMBER.x1, CHAMBER.x1 + 3, -1, 8.5, CHAMBER.z0 - 3, 101, 'pylon');
box(CHAMBER.x1, CHAMBER.x1 + 3, -1, 8.5, 115, CHAMBER.z1 + 3, 'pylon');
// Gilded bank slabs across the outer corners, springy enough to carry a shot round the bend.
for (const [cx, cz, ix, iz] of CORNERS) {
  const t = 5, off = t / 2 / Math.SQRT2;
  wall(cx + ix * CUT - ix * off, cz - iz * off, cx - ix * off, cz + iz * CUT - iz * off, 'bank', { y: -1, h: TOP + 1, t, bounce: 1.25, friction: 0 }); // averaged with the ball's own bounce
}
// The pyramid fills the ground between the first passage and the chamber, so nobody flies straight there.
const PYRAMID = { x: -4, z: 75, half: 13.5, y: TOP - 0.5, h: 22 };
{
  const P = PYRAMID;
  hull([[P.x - P.half, P.y, P.z - P.half], [P.x + P.half, P.y, P.z - P.half], [P.x - P.half, P.y, P.z + P.half], [P.x + P.half, P.y, P.z + P.half], [P.x, P.y + P.h, P.z]], 'pyramid');
}
const obelisks = [[-10.4, 27], [10.4, 27]];
for (const [x, z] of obelisks) post(x, z, 1.3, 0, 11, 'obelisk');
const columns = [[-15, 98], [5, 98], [-15, 118], [5, 118]];
for (const [x, z] of columns) post(x, z, 1.5, 0, 9, 'column');
box(-21, -17, 0, 2.4, 104.5, 111.5, 'sarcophagus');

// Painted sun strips on the floor after each bend carry a banked ball on down the next passage.
const strips = [{ x0: 4, x1: 15, z0: 42, z1: 58, x: 1, z: 0 }, { x0: 42, x1: 58, z0: 55, z1: 64, x: 0, z: 1 }, { x0: 43, x1: 54, z0: 100, z1: 116, x: -1, z: 0 }];
function ballPush(x, z) {
  const s = strips.find((k) => x > k.x0 && x < k.x1 && z > k.z0 && z < k.z1);
  return s ? { x: s.x, z: s.z, a: 55, max: 28 } : null;
}

// ------------------------------------------------------------------ moving parts
const BOULDER = 3.4;
const movers = [
  { id: 'boulder', x: 17, y: BOULDER, z: 50, slide: { x: 27, y: 0, z: 0 }, period: 9, boxes: [{ x: 0, y: 0, z: 0, r: BOULDER }] },
  { id: 'block', x: 37, y: 2.3, z: 101.2, slide: { x: 0, y: 0, z: 13.6 }, period: 8, boxes: [{ x: 0, y: 0, z: 0, hx: 1.6, hy: 2.3, hz: 4.2 }] },
  { id: 'block', x: 24, y: 2.3, z: 101.2, slide: { x: 0, y: 0, z: 13.6 }, period: 8, offset: 0.5, boxes: [{ x: 0, y: 0, z: 0, hx: 1.6, hy: 2.3, hz: 4.2 }] },
];

// ------------------------------------------------------------------ scenery
const props = [];
const rng = mulberry32(1922);
const clear = (x, z) => outDist(x, z) > 5 && rampAt(x, z) === null && Math.hypot(x - PYRAMID.x, z - PYRAMID.z) > 22 && !RAMPS.some((r) => Math.hypot(x - r.x - r.dx * 17, z - r.z - r.dz * 17) < 7);
for (const [kind, n, pad, s0, s1] of [['palm', 34, 7, 0.8, 1.3], ['rock', 24, 6, 0.6, 1.3], ['deadtree', 6, 9, 0.7, 1]]) {
  for (let i = 0, placed = 0; i < n * 30 && placed < n; i++) {
    const x = lerp(-62, 104, rng()), z = lerp(-60, 165, rng());
    if (!maskAt(x, z) || !clear(x, z) || props.some((p) => Math.hypot(p.x - x, p.z - z) < pad)) continue;
    props.push({ kind, x, z, y: heightAt(x, z), s: lerp(s0, s1, rng()), rot: rng() * 6.28, v: Math.floor(rng() * 1000) });
    placed++;
  }
}

const cartPath = [[0, 24], [0, 42], [10, 44], [42, 44], [50, 54], [58, 66], [58, 92], [54, 104], [42, 108], [8, 108], [-3, 108]];

export default {
  id: 'tomb', name: "Pharaoh's Tomb", par: 4, theme: 'tomb', music: 'haunted', decor: 'tomb',
  describe: 'Bank shots off the golden corners of a sunken maze. Mind the rolling boulder, the quicksand and the sliding blocks.',
  look: {
    swatch: 'linear-gradient(#ffd9a0 42%, #e0b266 42% 60%, #c9a26a 60% 80%, #1f9e95 80%)',
    sky: ['#3d7fc4', '#ffdca6', '#ffc983'], fog: ['#f3d3a0', 170, 640], sun: '#ffe9b8', sunDir: [-0.45, 0.72, -0.4], hemi: ['#fff0d2', '#b98d52', 1.05], sunI: 2.15,
    cliff: '#c99a5c', clouds: { n: 6, y: [90, 130], color: '#fff2da' },
    surf: { [SURF.ROUGH]: '#e6be78', [SURF.FAIRWAY]: '#c8a878', [SURF.GREEN]: '#2aa79c', [SURF.TEE]: '#2f6fb8', [SURF.PATH]: '#d3ab6c', [SURF.SAND]: '#f0cd86', [SURF.ROCK]: '#b88d57' },
    flag: '#1f56c4',
  },
  length: Math.round(polyLen(path)), bounds, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, aimNear: 58, aimAhead: 45,
  killY: -30, waterY: null, waters: [], ponds: [], lakes: [], path, cartPath,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, inWater: () => false,
  props, decks, solids, movers, ballPush, strips,
  pyramid: PYRAMID, columns, obelisks, quicksand: QUICKSAND, boulder: BOULDER, chamber: CHAMBER, top: TOP, corners: CORNERS, cut: CUT,
};
