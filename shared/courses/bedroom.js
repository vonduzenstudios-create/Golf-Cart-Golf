// Kid's Bedroom: lights out, night-light on. Bank through the building bricks past the jack-in-the-box, get round teddy
// without meeting the train, then choose: through the toy castle and up the storybook, or squeeze on to the race track
// and be fired straight on to the bed. On the quilt, roll round the blankets, mind the cat's tail and find the way into
// the pillow fort.
import { SURF } from '../constants.js';
import { polyLen, solidsKit, DRY, rect, disc, quad, lanesDist, strips, cupDish } from './household.js';

const tee = { x: 0, z: -40 }, hole = { x: 150, z: -92 };
const ROOM = { x0: -60, x1: 196, z0: -124, z1: 156 };
const kit = solidsKit();

const RAIL = { x: 0, z: 98, r: 25 }; // the railway's centre line
const RUG_R = 36;
const BED = { x0: 92, x1: 176, z0: -112, z1: 44, h: 10 };
const BOOK = { x0: 115, x1: 141, z0: 44, z1: 82 }; // the storybook ramp, climbing towards -z
// The race track leaves the rug at 45 degrees and ends in a spring launcher.
const TRACK = { x: 24, z: 74, len: 48, hw: 5.5 }, d45 = Math.SQRT1_2;
const onTrack = (u, v) => [TRACK.x + (u + v) * d45, TRACK.z - (u - v) * d45]; // u along, v across
const lanes = [
  rect(-13, 13, -60, 66), disc(RAIL.x, RAIL.z, RUG_R), rect(30, 141, 85, 111), rect(BOOK.x0, BOOK.x1, 42, 111), rect(BED.x0, BED.x1, BED.z0, BED.z1),
  quad(onTrack(-4, -TRACK.hw), onTrack(TRACK.len, -TRACK.hw), onTrack(TRACK.len, TRACK.hw), onTrack(-4, TRACK.hw)),
];
const laneDist = lanesDist(lanes);

const onBed = (x, z) => x > BED.x0 - 2 && x < BED.x1 + 2 && z > BED.z0 - 2 && z < BED.z1;
const onBook = (x, z) => x > BOOK.x0 - 1 && x < BOOK.x1 + 1 && z >= BOOK.z0 && z < BOOK.z1;
const trackUV = (x, z) => [((x - TRACK.x) - (z - TRACK.z)) * d45, ((x - TRACK.x) + (z - TRACK.z)) * d45];
const inTrack = (x, z) => { const [u, v] = trackUV(x, z); return Math.abs(v) < TRACK.hw + 0.5 && u > 0 && u < TRACK.len && Math.hypot(x - RAIL.x, z - RAIL.z) > RUG_R - 1; };
// Folds in the quilt: soft ridges across the bed that bend a slow ball's line.
const FOLDS = [{ x: 118, z: 22, r: 9, h: 1.3 }, { x: 152, z: 30, r: 8, h: 1.2 }, { x: 160, z: -16, r: 9, h: 1.4 }, { x: 118, z: -12, r: 8, h: 1.2 }, { x: 122, z: -54, r: 9, h: 1.4 }, { x: 160, z: -52, r: 8, h: 1.2 }];
function heightAt(x, z) {
  if (onBed(x, z)) {
    let y = BED.h;
    for (const f of FOLDS) { const k = Math.max(0, 1 - ((x - f.x) ** 2 + (z - f.z) ** 2) / (f.r * f.r)); y += f.h * k * k * (3 - 2 * k); }
    return y + cupDish(hole, x, z, 0.7, 14);
  }
  if (onBook(x, z)) return ((BOOK.z1 - z) / (BOOK.z1 - BOOK.z0)) * BED.h;
  return 0;
}
function surfaceAt(x, z) {
  if (onBed(x, z)) return SURF.GREEN;
  if (onBook(x, z)) return SURF.BRIDGE;
  if (Math.hypot(x - RAIL.x, z - RAIL.z) < RUG_R) return SURF.FAIRWAY;
  if (inTrack(x, z)) return SURF.ICE; // smooth plastic
  if (laneDist(x, z) < 1) return z < -32 ? SURF.TEE : SURF.PATH;
  return SURF.ROCK; // floorboards
}
const maskAt = (x, z) => x > ROOM.x0 && x < ROOM.x1 && z > ROOM.z0 && z < ROOM.z1;

// ------------------------------------------------------------------ colliders
for (const [x0, x1, z0, z1] of [[ROOM.x0 - 3, ROOM.x0, ROOM.z0, ROOM.z1], [ROOM.x1, ROOM.x1 + 3, ROOM.z0, ROOM.z1], [ROOM.x0, ROOM.x1, ROOM.z0 - 3, ROOM.z0], [ROOM.x0, ROOM.x1, ROOM.z1, ROOM.z1 + 3]]) kit.box(x0, x1, 0, 70, z0, z1, 'room');

// Building-brick walls round the lanes, with gaps a cart can squeeze through but a ball cannot. The storybook has
// covers, the race track its own kerbs and the bed a rolled blanket.
const GATES = [[-13, -30], [13, 44], [-36, 98], [60, 111], [100, 85]];
kit.rails(lanes, {
  heightAt, open: (x, z) => GATES.some(([gx, gz]) => Math.hypot(x - gx, z - gz) < 1.4),
  style: (x, z, e) => {
    if (onBed(x - e.nx, z - e.nz) && z < BED.z1 + 0.1) return z < BED.z0 + 1 ? null : { kind: 'blanket', h: 2.4, t: 2 };
    if (z < BOOK.z1 && x > BOOK.x0 - 2) return { kind: 'cover', h: 3, t: 1 };
    if (Math.abs(e.nx) > 0.6 && Math.abs(e.nx) < 0.8 && inTrack(x - e.nx, z - e.nz)) return { kind: 'kerb', h: 2.4, t: 0.8 };
    if (!e.arc && Math.abs(Math.abs(e.nx) - Math.abs(e.nz)) < 0.01) return { kind: 'kerb', h: 2.4, t: 0.8 };
    return { kind: 'brick', h: 2.4, t: 1.6 };
  },
});

// 1. The brick zigzag. Two parallel slanted boards make a bank shot through both gaps.
kit.wall(-13, -14, 2, -14, { kind: 'brick', h: 4.8, slick: true, bounce: 0.7 });
kit.wall(-2, 9, 13, 9, { kind: 'brick', h: 4.8, slick: true, bounce: 0.7 });
kit.bank(13.7, -7, -1.3, 8, { kind: 'ruler' });
kit.bank(-13.7, 2, 1.3, -13, { kind: 'ruler' });
// 2. A jack-in-the-box punches a boxing glove across the lane.
const JACK = { x: 17.5, z: 27, reach: 17 };
kit.box(14.6, 21, 0, 8, JACK.z - 4, JACK.z + 4, 'jack');
// 3. Skittles, set up in the lane.
const skittles = [[0, 46], [-5, 53], [5, 53], [-10, 60], [10, 60]].map(([x, z]) => ({ x, z, r: 1.4 }));
for (const s of skittles) kit.cyl(s.x, s.z, s.r, 7, { bounce: 0.95 });

// 4. Teddy sits in the middle of the railway, so there is no straight line across it.
const teddy = { x: RAIL.x, z: RAIL.z, r: 6 };
kit.cyl(teddy.x, teddy.z, teddy.r, 16, { bounce: 0.8 });

// 5. Alphabet blocks, then the toy castle across the lane with a portcullis that rises and falls.
const letters = [[50, 91, 'G'], [50, 105, 'O'], [64, 98, 'L'], [106, 91, 'F']].map(([x, z, c], i) => ({ x, z, c, r: 2.6, yaw: [0.3, -0.2, 0.7, 0.15][i] }));
for (const b of letters) kit.decks.push({ x: b.x, y: b.r, z: b.z, yaw: b.yaw, pitch: 0, hx: b.r, hy: b.r, hz: b.r, kind: 'letter', slick: true, bounce: 0.7 });
const CASTLE = { x: 84, z: 98, d: 7, gate: 5.5, h: 13, gateH: 8 };
for (const s of [-1, 1]) kit.box(CASTLE.x - CASTLE.d / 2, CASTLE.x + CASTLE.d / 2, 0, CASTLE.h, CASTLE.z + (s > 0 ? CASTLE.gate : -13), CASTLE.z + (s > 0 ? 13 : -CASTLE.gate), 'castle', { slick: true, bounce: 0.6 });
kit.box(CASTLE.x - CASTLE.d / 2, CASTLE.x + CASTLE.d / 2, CASTLE.gateH, CASTLE.h, CASTLE.z - CASTLE.gate, CASTLE.z + CASTLE.gate, 'castle');
kit.bank(122, 111.7, 141.7, 92, { kind: 'ruler' });

// The storybook's glow stars and the race track's boosters carry a ball along.
const STARS = { x0: 122, x1: 134, z0: BOOK.z0 + 3, z1: BOOK.z1 + 2, x: 0, z: -1, a: 44, max: 18, kind: 'stars' };
const push = strips([STARS]);
const BOOST = { a: 34, max: 26 };
const ballPush = (x, z) => (inTrack(x, z) ? { x: d45, z: -d45, ...BOOST } : push(x, z));
const [px, pz] = onTrack(TRACK.len - 5, 0);
const pads = [{ x: px, z: pz, y: 0, r: 5, to: { x: 112, z: 26, y: BED.h }, T: 2.1 }];
kit.wall(...onTrack(TRACK.len + 0.4, -TRACK.hw - 1), ...onTrack(TRACK.len + 0.4, TRACK.hw + 1), { kind: 'buffer', h: 3, slick: true, bounce: 0.5 });

// The bed. Two rolled blankets make a switchback, the cat's tail sweeps the second gap, and a pillow fort hides the cup.
kit.wall(BED.x0, 6, 148, 6, { kind: 'blanket', y: BED.h, h: 2.6, t: 2.6, slick: true, bounce: 0.8 });
kit.wall(120, -34, BED.x1, -34, { kind: 'blanket', y: BED.h, h: 2.6, t: 2.6, slick: true, bounce: 0.8 });
kit.bank(BED.x1 + 0.7, -14, 156, -33.7, { kind: 'pillowbank', y: BED.h });
kit.bank(BED.x0 - 0.7, -14, 112, 5.3, { kind: 'pillowbank', y: BED.h });
const cat = { x: 131, z: -22, r: 6.5, tail: { x: 124, z: -27, len: 21 } };
kit.cyl(cat.x, cat.z, cat.r, 8, { y: BED.h, bounce: 0.6 });
const FORT = { z: -72, d: 5, h: 8 };
const pillows = [[92, 110], [122, 150], [165, 176]].map(([x0, x1]) => ({ x0, x1, z: FORT.z, d: FORT.d, h: FORT.h }));
for (const p of pillows) kit.box(p.x0, p.x1, BED.h, BED.h + p.h, p.z - p.d / 2, p.z + p.d / 2, 'pillow', { slick: true, bounce: 0.9 });
kit.box(BED.x0, BED.x1, BED.h - 2, BED.h + 12, BED.z0 - 4, BED.z0, 'headboard', { slick: true, bounce: 0.8 });
kit.bank(BED.x0 - 0.7, -92, 112, -112.7, { kind: 'pillowbank', y: BED.h });
const bunny = { x: 126, z: -92, r: 3.4 }; // a toy rabbit on guard inside the fort
kit.cyl(bunny.x, bunny.z, bunny.r, 9, { y: BED.h, bounce: 0.8 });

// Toys on the floorboards, outside the lane.
const toys = { box: { x: 46, z: -30, hx: 16, hy: 9, hz: 11 }, blocks: [[-38, 4, 5], [-48, 9, 5], [-42, 6, 5, 10]], ball: { x: -44, z: 44, r: 8 }, lamp: { x: 68, z: -100, r: 6, h: 26 } };
kit.box(toys.box.x - 16, toys.box.x + 16, 0, 18, toys.box.z - 11, toys.box.z + 11);
for (const [x, z, h, y = 0] of toys.blocks) kit.box(x - h, x + h, y, y + h * 2, z - h, z + h);
kit.ball(toys.ball.x, toys.ball.r, toys.ball.z, toys.ball.r);
kit.cyl(toys.lamp.x, toys.lamp.z, toys.lamp.r, toys.lamp.h);

// ------------------------------------------------------------------ moving parts
// Engine and three trucks on a round track: one mover turning about the track's centre, with a box for each vehicle.
const TRAIN = { spin: 0.4, gap: 0.27, cars: [{ kind: 'engine', hx: 2, hy: 2.6, hz: 3.2 }, { kind: 'truck', hx: 1.9, hy: 1.7, hz: 2.6 }, { kind: 'truck', hx: 1.9, hy: 1.7, hz: 2.6 }, { kind: 'truck', hx: 1.9, hy: 1.7, hz: 2.6 }] };
TRAIN.cars.forEach((c, i) => { c.a = -i * TRAIN.gap; });
const half = (a) => ({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) });
const movers = [
  {
    id: 'train', x: RAIL.x, y: 0, z: RAIL.z, axis: { x: 0, y: 1, z: 0 }, spin: TRAIN.spin, phase: Math.PI / 2,
    // Each vehicle's length lies along the track.
    boxes: TRAIN.cars.map((c) => ({ x: Math.sin(c.a) * RAIL.r, y: 0.5 + c.hy, z: Math.cos(c.a) * RAIL.r, hx: c.hx, hy: c.hy, hz: c.hz, q: half(c.a + Math.PI / 2) })),
  },
  { id: 'glove', x: JACK.x, y: 2.6, z: JACK.z, slide: { x: -JACK.reach, y: 0, z: 0 }, piston: true, period: 4.6, offset: 0.1, boxes: [{ x: 0, y: 0, z: 0, hx: 2.6, hy: 2.2, hz: 2.3 }] },
  { id: 'gate', x: CASTLE.x, y: 3.9, z: CASTLE.z, slide: { x: 0, y: 7, z: 0 }, period: 6.5, offset: 0.1, boxes: [{ x: 0, y: 0, z: 0, hx: 0.5, hy: 3.8, hz: CASTLE.gate }] },
  // The tail turns about the cat's hip and sweeps the way past.
  { id: 'tail', x: cat.tail.x, y: BED.h, z: cat.tail.z, axis: { x: 0, y: 1, z: 0 }, phase: -Math.PI / 2 - 0.35, swing: 0.75, period: 4.4, boxes: [{ x: 0, y: 1.5, z: cat.tail.len / 2, hx: 0.9, hy: 1.1, hz: cat.tail.len / 2 }] },
];

const path = [[0, -40], [8, -14], [-8, 7], [0, 27], [0, 62], [18, 84], [30, 98], [124, 98], [128, 84], [128, 40], [140, 20], [161, 8], [160, -14], [110, -18], [105, -34], [114, -60], [117, -74], [150, -92]];
const cartPath = [[0, -40], [7, -22], [8, -13], [0, -3], [-7, 6], [-7, 14], [-2, 28], [0, 38], [-6, 46], [0, 55], [0, 64], [17, 78], [18, 90], [34, 98], [56, 97], [66, 104], [76, 98], [96, 98], [116, 100], [127, 92], [128, 82], [128, 40], [136, 22], [156, 14], [162, 6], [160, -6], [146, -12], [124, -8], [106, -16], [105, -34], [113, -56], [116, -70], [117, -80], [138, -84], [146, -90]];

export default {
  id: 'bedroom', name: "Kid's Bedroom", par: 7, theme: 'household', music: 'sky', decor: 'bedroom', loft: 0.25, aimNear: 40, aimAhead: 32, lowG: 1,
  describe: 'After lights out. Dodge the jack-in-the-box and the train, storm the castle or ride the race track, then sneak past the cat into the pillow fort.',
  look: {
    night: true, sea: true, sky: ['#0c1030', '#1f2456', '#3a2f63'], fog: ['#262a5c', 210, 760], sun: '#c3ccff', sunDir: [0.45, 0.8, 0.3], hemi: ['#a9b2f0', '#4a3f6a', 1.4], sunI: 1.3,
    cliff: '#5d548c', clouds: { n: 0 }, flag: '#ffd23f',
    surf: { [SURF.ROCK]: '#8a6a58', [SURF.PATH]: '#4f9f7a', [SURF.TEE]: '#5fb58a', [SURF.FAIRWAY]: '#d06a7a', [SURF.BRIDGE]: '#f4ead2', [SURF.GREEN]: '#6a8fd8', [SURF.ICE]: '#f07a2a' },
    // Floorboards, a ringed rug, foam play-mat squares and a patchwork quilt.
    tint(x, z, s) {
      if (s === SURF.ROCK) return ['#8d6c59', '#7e5f4e', '#967462', '#84644f'][(((Math.floor(x / 6) * 7 + Math.floor((z + (Math.floor(x / 6) & 1) * 16) / 32) * 3) % 4) + 4) % 4];
      if (s === SURF.FAIRWAY) return '#c85f72';
      if (s === SURF.PATH || s === SURF.TEE) return ['#58a97f', '#4b90b8', '#c9a24a', '#b86a86'][(((Math.floor(x / 8) + Math.floor(z / 8) * 3) % 4) + 4) % 4];
      if (s === SURF.GREEN) return ['#6a8fd8', '#e9d9b8', '#c96f86', '#7dbb92', '#8a78c4'][(((Math.floor(x / 12) * 2 + Math.floor(z / 12) * 3) % 5) + 5) % 5];
      return null;
    },
    swatch: 'linear-gradient(#1f2456 45%, #c96f86 45% 60%, #6a8fd8 60% 80%, #8a6a58 80%)',
  },
  length: Math.round(polyLen(path)), bounds: { minX: ROOM.x0 - 2, maxX: ROOM.x1 + 2, minZ: ROOM.z0 - 2, maxZ: ROOM.z1 + 2 }, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, killY: -20, path, cartPath,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, outOfPlay: (x, z) => laneDist(x, z) > 1.5, ...DRY, props: [], decks: kit.decks, solids: kit.solids, movers, pads, ballPush,
  // For the decor module.
  room: ROOM, rail: RAIL, rugR: RUG_R, bed: BED, book: BOOK, track: { ...TRACK, at: onTrack }, folds: FOLDS, jack: JACK, skittles, train: TRAIN, teddy, letters, castle: CASTLE, cat, fort: FORT, pillows, bunny, toys, stars: STARS,
};
