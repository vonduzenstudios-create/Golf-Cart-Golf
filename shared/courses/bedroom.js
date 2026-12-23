// Kid's Bedroom: lights out, night-light on. Zigzag through the building bricks on the play mat, time your shot across
// the toy railway (the train really is going round), then hit the glow stars to fly up the storybook and onto the bed.
import { SURF } from '../constants.js';
import { polyLen, polyDist, rectDist, solidsKit, DRY } from './household.js';

const tee = { x: 0, z: 0 }, hole = { x: 20, z: 186 };
const ROOM = { x0: -78, x1: 82, z0: -48, z1: 208 };
const kit = solidsKit();

const RAIL = { x: 0, z: 92, r: 22 }; // the railway's centre line
const RUG_R = 31;
const BED = { x0: -34, x1: 50, z0: 156, z1: 208, h: 9 };
const BOOK = { hw: 9.5, z0: 122, z1: 156 }; // the storybook ramp

// The way in and out of the round rug, where its edge meets the lanes.
const MAT_HW = 14, joinIn = RAIL.z - Math.sqrt(RUG_R ** 2 - MAT_HW ** 2), joinOut = RAIL.z + Math.sqrt(RUG_R ** 2 - BOOK.hw ** 2);
const arc = (a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [RAIL.x + Math.sin(a) * RUG_R, RAIL.z + Math.cos(a) * RUG_R]; });
const aIn = Math.PI - Math.asin(MAT_HW / RUG_R), aOut = Math.asin(BOOK.hw / RUG_R);
const leftSide = [[MAT_HW, -20], ...arc(aIn, aOut, 20), [BOOK.hw, BOOK.z1]];
const rightSide = leftSide.map(([x, z]) => [-x, z]);
const outline = [...leftSide, ...rightSide.slice().reverse()];

const onBed = (x, z) => x > BED.x0 && x < BED.x1 && z >= BED.z0;
const onBook = (x, z) => Math.abs(x) < BOOK.hw + 0.6 && z > BOOK.z0 && z < BOOK.z1;
function heightAt(x, z) {
  if (onBed(x, z)) return BED.h;
  if (onBook(x, z)) return ((z - BOOK.z0) / (BOOK.z1 - BOOK.z0)) * BED.h;
  return 0;
}
function surfaceAt(x, z) {
  if (onBed(x, z)) return SURF.GREEN;
  if (onBook(x, z)) return SURF.BRIDGE;
  if (Math.hypot(x - RAIL.x, z - RAIL.z) < RUG_R) return SURF.FAIRWAY;
  if (polyDist(x, z, outline) < 0) return z < 6 && z > -16 ? SURF.TEE : SURF.PATH;
  return SURF.ROCK; // floorboards
}
const maskAt = (x, z) => x > ROOM.x0 && x < ROOM.x1 && z > ROOM.z0 && z < ROOM.z1;

// ------------------------------------------------------------------ colliders
for (const [x0, x1, z0, z1] of [[ROOM.x0 - 3, ROOM.x0, ROOM.z0, ROOM.z1], [ROOM.x1, ROOM.x1 + 3, ROOM.z0, ROOM.z1], [ROOM.x0, ROOM.x1, ROOM.z0 - 3, ROOM.z0], [ROOM.x0, ROOM.x1, ROOM.z1, ROOM.z1 + 3]]) kit.box(x0, x1, 0, 70, z0, z1, 'room');

// Building-brick walls round the lane and the rug. The storybook has plain covers instead.
kit.wall(MAT_HW + 0.8, -20, -MAT_HW - 0.8, -20, { kind: 'brick' });
for (const side of [leftSide, rightSide]) {
  const s = Math.sign(side[0][0]);
  for (let i = 1; i < side.length - 1; i++) {
    const [ax, az] = side[i - 1], [bx, bz] = side[i];
    kit.wall(ax + s * 0.8, az, bx + s * 0.8, bz, { kind: 'brick' });
  }
  const slope = Math.atan2(BED.h, BOOK.z1 - BOOK.z0), zm = (BOOK.z0 + BOOK.z1) / 2;
  kit.decks.push({ x: s * (BOOK.hw + 0.5), y: BED.h / 2 + 0.6, z: zm, yaw: 0, pitch: -slope, hx: 0.5, hy: 1.4, hz: (BOOK.z1 - BOOK.z0) / 2 / Math.cos(slope), kind: 'cover' });
}
// Two tall brick baffles make the zigzag.
kit.wall(MAT_HW, 24, -1, 24, { kind: 'brick', h: 4.8 });
kit.wall(-MAT_HW, 43, 1, 43, { kind: 'brick', h: 4.8 });

// Teddy sits in the middle of the railway, so there is no straight line across it.
const teddy = { x: RAIL.x, z: RAIL.z, r: 6 };
kit.cyl(teddy.x, teddy.z, teddy.r, 16, { bounce: 0.7 });

// The bed: a rolled blanket along the open sides, and springy pillows against the headboard.
kit.wall(BED.x0 + 1, BED.z0, BED.x0 + 1, BED.z1, { kind: 'blanket', y: BED.h, h: 2.2, t: 2 });
kit.wall(BED.x1 - 1, BED.z0, BED.x1 - 1, BED.z1, { kind: 'blanket', y: BED.h, h: 2.2, t: 2 });
kit.wall(BED.x0 + 1, BED.z0 + 1, -BOOK.hw - 1.6, BED.z0 + 1, { kind: 'blanket', y: BED.h, h: 2.2, t: 2 });
kit.wall(BOOK.hw + 1.6, BED.z0 + 1, BED.x1 - 1, BED.z0 + 1, { kind: 'blanket', y: BED.h, h: 2.2, t: 2 });
const pillows = [{ x: -13, w: 17 }, { x: 28, w: 17 }].map((p) => ({ ...p, z: 202, d: 5.5, h: 8 }));
for (const p of pillows) kit.box(p.x - p.w, p.x + p.w, BED.h, BED.h + p.h, p.z - p.d, p.z + p.d, 'pillow', { bounce: 0.9 });
const bunny = { x: -8, z: 178, r: 3.4 }; // a toy rabbit left on the quilt
kit.cyl(bunny.x, bunny.z, bunny.r, 9, { y: BED.h, bounce: 0.7 });

// Toys on the floorboards, outside the lane.
const toys = { box: { x: 58, z: 40, hx: 13, hy: 8, hz: 9 }, blocks: [[-34, 26, 5], [-45, 30, 5], [-39, 28, 5, 10]], ball: { x: -46, z: 66, r: 8 }, lamp: { x: 66, z: 184, r: 6, h: 26 } };
kit.decks.push({ x: toys.box.x, y: toys.box.hy, z: toys.box.z, yaw: 0, pitch: 0, hx: toys.box.hx, hy: toys.box.hy, hz: toys.box.hz, kind: 'solid' });
for (const [x, z, h, y = 0] of toys.blocks) kit.box(x - h, x + h, y, y + h * 2, z - h, z + h, 'solid');
kit.ball(toys.ball.x, toys.ball.r, toys.ball.z, toys.ball.r);
kit.cyl(toys.lamp.x, toys.lamp.z, toys.lamp.r, toys.lamp.h);

// ------------------------------------------------------------------ the train
// Engine and three trucks on a round track: one mover turning about the track's centre, with a box for each vehicle.
const TRAIN = { spin: 0.42, gap: 0.3, cars: [{ kind: 'engine', hx: 2, hy: 2.6, hz: 3.2 }, { kind: 'truck', hx: 1.9, hy: 1.7, hz: 2.6 }, { kind: 'truck', hx: 1.9, hy: 1.7, hz: 2.6 }, { kind: 'truck', hx: 1.9, hy: 1.7, hz: 2.6 }] };
TRAIN.cars.forEach((c, i) => { c.a = -i * TRAIN.gap; });
const movers = [{
  id: 'train', x: RAIL.x, y: 0, z: RAIL.z, axis: { x: 0, y: 1, z: 0 }, spin: TRAIN.spin, phase: Math.PI / 2,
  boxes: TRAIN.cars.map((c) => ({
    x: Math.sin(c.a) * RAIL.r, y: 0.5 + c.hy, z: Math.cos(c.a) * RAIL.r, hx: c.hx, hy: c.hy, hz: c.hz,
    // Each vehicle's length lies along the track.
    q: { x: 0, y: Math.sin((c.a + Math.PI / 2) / 2), z: 0, w: Math.cos((c.a + Math.PI / 2) / 2) },
  })),
}];

// Glow stars up the storybook carry a ball to the top.
const STARS = { z0: BOOK.z0 - 2, z1: BOOK.z1 - 3 };
const ballPush = (x, z) => (Math.abs(x) < 6 && z > STARS.z0 && z < STARS.z1 ? { x: 0, z: 1, a: 42, max: 17 } : null);

const path = [[0, 0], [-7, 24], [7, 43], [14, 76], [14, 106], [0, 122], [0, 160], [20, 186]];
const cartPath = [[0, 0], [-7, 14], [-8, 26], [-2, 33], [7, 38], [8, 48], [12, 62], [14, 78], [14, 104], [4, 116], [0, 124], [0, 162], [12, 176], [18, 182]];

export default {
  id: 'bedroom', name: "Kid's Bedroom", par: 4, theme: 'household', music: 'sky', decor: 'bedroom',
  describe: 'After lights out. Zigzag the building bricks, time your run across the toy railway and ride the storybook up to the bed.',
  look: {
    night: true, sea: true, sky: ['#0c1030', '#1f2456', '#3a2f63'], fog: ['#262a5c', 170, 620], sun: '#c3ccff', sunDir: [0.55, 0.75, -0.3], hemi: ['#a9b2f0', '#4a3f6a', 1.35], sunI: 1.25,
    cliff: '#5d548c', clouds: { n: 0 }, flag: '#ffd23f',
    surf: { [SURF.ROCK]: '#8a6a58', [SURF.PATH]: '#4f9f7a', [SURF.TEE]: '#5fb58a', [SURF.FAIRWAY]: '#d06a7a', [SURF.BRIDGE]: '#f4ead2', [SURF.GREEN]: '#6a8fd8' },
    // Floorboards, a ringed rug, foam play-mat squares and a patchwork quilt.
    tint(x, z, s) {
      if (s === SURF.ROCK) return ['#8d6c59', '#7e5f4e', '#967462', '#84644f'][(((Math.floor(x / 6) * 7 + Math.floor((z + (Math.floor(x / 6) & 1) * 16) / 32) * 3) % 4) + 4) % 4];
      if (s === SURF.FAIRWAY) { const r = Math.hypot(x - RAIL.x, z - RAIL.z); return r > 28 ? '#f2d58a' : r > 17.5 ? '#c85f72' : r > 13 ? '#f2d58a' : '#4f86c0'; }
      if (s === SURF.PATH || s === SURF.TEE) return ['#58a97f', '#4b90b8', '#c9a24a', '#b86a86'][(((Math.floor(x / 8) + Math.floor(z / 8) * 3) % 4) + 4) % 4];
      if (s === SURF.GREEN) return ['#6a8fd8', '#e9d9b8', '#c96f86', '#7dbb92', '#8a78c4'][(((Math.floor(x / 8) * 2 + Math.floor(z / 8) * 3) % 5) + 5) % 5];
      return null;
    },
    swatch: 'linear-gradient(#1f2456 45%, #c96f86 45% 60%, #6a8fd8 60% 80%, #8a6a58 80%)',
  },
  length: Math.round(polyLen(path)), bounds: { minX: ROOM.x0 - 2, maxX: ROOM.x1 + 2, minZ: ROOM.z0 - 2, maxZ: ROOM.z1 + 2 }, cell: 2,
  tee, hole: { ...hole, y: BED.h }, killY: -20, path, cartPath,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, ...DRY, props: [], decks: kit.decks, solids: kit.solids, movers, ballPush,
  room: ROOM, rail: RAIL, bed: BED, book: BOOK, train: TRAIN, teddy, bunny, pillows, toys, joinIn, joinOut, rugR: RUG_R, stars: STARS,
};
