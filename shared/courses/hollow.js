// Hickory Hollow: a nine-hole parkland course, par 36, laid out the way a real front nine is.
// It opens with a gentle par 4, mixes two par 3s and two par 5s through the round, and finishes with
// water down the right of the last. Doglegs alternate, hazards sit where tee shots and lay-ups land,
// and every green is guarded from a different side.
//
// Distances are scaled to the game: a full-speed boosted ram carries a giant ball roughly 150 m, so a
// par 3 is one big hit (140-175 m), a par 4 two (280-345 m) and a par 5 three (480-510 m).
//
// Layouts below are written with +x on the golfer's RIGHT (as you would draw them on a yardage book).
// In the game, looking down +z, +x is on the left, so every hole is mirrored once at the end (flip()).
import { makeLinksHole } from './links.js';

const PARKLAND = ['tree', 'tree', 'tree', 'birch', 'pine'];

/** The usual dressing: trees lining the rough, woods on the hillsides, shrubs, flowers and long grass. */
function woods({ trees = PARKLAND, lining = 60, forest = 170, rocks = 14, shore = false } = {}) {
  const list = [
    { kind: trees, count: lining, min: 13, max: 42, pad: 8, s0: 0.85, s1: 1.3 },
    { kind: trees, count: forest, min: 40, max: 92, pad: 6.5, s0: 0.9, s1: 1.45 },
    { kind: 'bush', count: 45, min: 6, max: 50, pad: 3.5, s0: 0.8, s1: 1.3, zone: 'deco' },
    { kind: 'flowers', count: 55, min: 5, max: 44, pad: 2.5, s0: 0.9, s1: 1.3, zone: 'deco' },
    { kind: 'grass', count: 150, min: 3, max: 48, pad: 2, s0: 0.9, s1: 1.4, zone: 'deco' },
    { kind: 'plant', count: 30, min: 8, max: 50, pad: 2.5, s0: 0.9, s1: 1.3, zone: 'deco' },
    { kind: 'rock', count: rocks, min: 16, max: 70, pad: 8, s0: 0.8, s1: 1.8 },
    { kind: ['stump', 'log'], count: 8, min: 18, max: 60, pad: 7, s0: 0.9, s1: 1.2 },
  ];
  if (shore) list.push(
    { kind: 'lilypad', count: 26, zone: 'water', min: -14, max: -1.5, pad: 3, s0: 0.8, s1: 1.5 },
    { kind: ['grass', 'plant'], count: 50, zone: 'shore', min: -0.6, max: 3.5, pad: 2, s0: 0.9, s1: 1.4 },
    { kind: 'willow', count: 6, zone: 'shore', min: 5, max: 14, pad: 10, s0: 1, s1: 1.3 },
    { kind: 'rock', count: 8, zone: 'shore', min: 0.5, max: 4, pad: 5, s0: 0.6, s1: 1.1 },
  );
  return list;
}

const HOLES = [
  {
    id: 'hh1', name: 'Opening Drive', par: 4, seed: 101,
    describe: 'A friendly start: a gentle dogleg right. Favour the left side; bunkers guard the corner and the green.',
    path: [[0, 0], [0, 150], [34, 292]],
    profile: [[0, 2], [70, 0], [200, 1.5], [296, 3]], teeLift: 1.5,
    fairway: [[0, 0], [34, 0], [42, 17], [150, 19], [240, 15], [270, 13], [278, 0]],
    green: { x: 34, z: 292, rx: 15, rz: 19, lift: 0.9, tilt: [0.01, -0.02] }, pin: { x: 30, z: 297 },
    bunkers: [
      { x: 21, z: 166, rx: 7, rz: 12, rot: 0.25 }, { x: -12, z: 208, rx: 6, rz: 10, rot: 0.2 },
      { x: 20, z: 277, rx: 7, rz: 5, rot: 0.4 }, { x: 52, z: 293, rx: 5.5, rz: 10, rot: 0.2 }, { x: 25, z: 313, rx: 8, rz: 4, rot: 0.3 },
    ],
    lakes: [{ x: -48, z: 104, rx: 13, rz: 21, rot: 0.2 }],
    mounds: [{ x: 40, z: 120, r: 16, h: 3 }, { x: -36, z: 250, r: 18, h: 2.5 }],
    cartPath: [[-18, -14], [-23, 90], [-21, 200], [4, 300], [32, 326]],
    scatter: woods({ shore: true }),
  },
  {
    id: 'hh2', name: 'Twin Creek', par: 5, seed: 102,
    describe: 'A long S-bend. Drive to the right of the corner, then decide: carry Twin Creek or lay up short of it. Uphill to a bunkered green.',
    path: [[0, 0], [0, 170], [-50, 320], [-30, 475]],
    profile: [[0, 3], [120, 0], [290, -2], [330, -1.5], [484, 5]], teeLift: 1.4,
    fairway: [[0, 0], [36, 0], [44, 18], [250, 18], [280, 12], [286, 0], [318, 0], [326, 14], [440, 15], [460, 0]],
    green: { x: -30, z: 475, rx: 14, rz: 20, lift: 1.3, tilt: [0, -0.025] }, pin: { x: -27, z: 483 },
    bunkers: [
      { x: -20, z: 150, rx: 7, rz: 11, rot: -0.1 },
      { x: -57, z: 398, rx: 8, rz: 6, rot: -0.3 }, { x: -22, z: 420, rx: 6, rz: 8, rot: 0.2 },
      { x: -46, z: 468, rx: 6, rz: 9, rot: 0.1 }, { x: -13, z: 487, rx: 5, rz: 8, rot: -0.1 },
    ],
    lakes: [{ pts: [[-150, 258], [-90, 280], [-40, 296], [0, 311], [60, 318], [150, 302]], w: 6, depth: 3, shore: 7 }],
    mounds: [{ x: 30, z: 90, r: 16, h: 3 }, { x: -80, z: 200, r: 22, h: 4 }],
    cartPath: [[18, -14], [22, 170], [-8, 300], [0, 400], [6, 470], [-8, 508]],
    scatter: woods({ shore: true }),
  },
  {
    id: 'hh3', name: 'The Peninsula', par: 3, seed: 103,
    describe: 'An elevated tee over the lake to a green on a peninsula. The safe play is left, short of the water; the causeway takes carts across.',
    path: [[0, 0], [-6, 80], [6, 150]],
    profile: [[0, 6], [40, 1], [150, 0]], teeLift: 1.2, corridor: 66,
    fairway: [[0, 0], [48, 0], [56, 14], [90, 14], [100, 0]],
    green: { x: 6, z: 152, rx: 14, rz: 12, lift: 0.7, tilt: [-0.015, -0.01] }, pin: { x: 9, z: 155 },
    bunkers: [{ x: 18, z: 164, rx: 4.5, rz: 3.2, rot: 0.6, depth: 1.1 }, { x: -30, z: 92, rx: 7, rz: 5, rot: -0.4 }],
    lakes: [{
      x: 20, z: 135, rx: 44, rz: 34, rot: 0.2, depth: 4,
      keep: [{ x: 6, z: 152, rx: 21, rz: 18 }, { pts: [[6, 154], [-45, 162]], w: 8 }],
    }],
    cartPath: [[-18, -14], [-30, 60], [-46, 128], [-42, 160], [-12, 157]],
    scatter: woods({ shore: true, lining: 45 }),
  },
  {
    id: 'hh4', name: 'Cape Lake', par: 4, seed: 104,
    describe: 'A cape hole bending left around the lake. Bite off as much water as you dare; the more you carry, the shorter the approach.',
    path: [[0, 0], [0, 175], [-110, 285]],
    profile: [[0, 1.5], [180, 0.5], [331, 1.5]], teeLift: 1.4,
    fairway: [[0, 0], [38, 0], [46, 18], [175, 20], [250, 16], [300, 14], [312, 0]],
    green: { x: -110, z: 285, rx: 15, rz: 18, lift: 1, tilt: [0.012, -0.01] }, pin: { x: -114, z: 291 },
    bunkers: [
      { x: 24, z: 192, rx: 8, rz: 12, rot: 0.3 },
      { x: -94, z: 268, rx: 8, rz: 5, rot: -0.8 }, { x: -129, z: 296, rx: 5, rz: 8, rot: -0.7 },
    ],
    lakes: [{ x: -57, z: 150, rx: 36, rz: 50, rot: -0.5, depth: 4.2 }],
    mounds: [{ x: 40, z: 250, r: 20, h: 4 }],
    cartPath: [[18, -14], [27, 170], [6, 222], [-78, 306], [-112, 315]],
    scatter: woods({ shore: true }),
  },
  {
    id: 'hh5', name: 'Ridgeback', par: 4, seed: 105,
    describe: 'Drive off the ridge into the valley, then climb to a plateau green with a false front. Pot bunkers punish anything loose.',
    path: [[0, 0], [0, 140], [-18, 290]],
    profile: [[0, 16], [25, 15], [105, 0], [200, 0.5], [255, 7], [291, 8]], teeLift: 1.5,
    fairway: [[0, 0], [62, 0], [70, 16], [230, 17], [256, 13], [262, 0]],
    green: { x: -18, z: 290, rx: 14, rz: 17, lift: 1.7, ramp: 9, tilt: [0, -0.03] }, pin: { x: -15, z: 296 },
    bunkers: [
      { x: 9, z: 178, rx: 4.5, rz: 4.5, depth: 2 }, { x: -15, z: 206, rx: 4, rz: 4, depth: 2 },
      { x: -31, z: 268, rx: 5, rz: 4, depth: 1.9 }, { x: -3, z: 270, rx: 5, rz: 4, depth: 1.9 }, { x: -4, z: 304, rx: 3.5, rz: 5, depth: 1.6 },
    ],
    mounds: [{ x: 36, z: 30, r: 22, h: 6 }, { x: -40, z: 50, r: 20, h: 5 }],
    cartPath: [[-18, -14], [-26, 40], [-30, 110], [-40, 200], [-42, 280], [-28, 314]],
    scatter: woods({ trees: ['pine', 'pine', 'tree', 'birch'], rocks: 30 }),
  },
  {
    id: 'hh6', name: 'Old Quarry', par: 3, seed: 106,
    describe: 'Straight down off the quarry rim, over a sandy waste of boulders. A pond waits left of the green.',
    path: [[0, 0], [0, 172]],
    profile: [[0, 14], [28, 13], [62, 4], [110, 0], [172, 0]], teeLift: 1.2, corridor: 58,
    fairway: [[0, 0], [126, 0], [134, 15], [150, 15], [156, 0]],
    green: { x: 0, z: 172, rx: 16, rz: 14, lift: 0.6, tilt: [0.012, 0] }, pin: { x: 5, z: 176 },
    bunkers: [
      { x: 2, z: 92, rx: 30, rz: 26, depth: 0.45, lip: 0, rot: 0.2 }, { x: -20, z: 118, rx: 15, rz: 11, depth: 0.45, lip: 0, rot: -0.4 },
      { x: 23, z: 169, rx: 5, rz: 9, rot: 0.1 },
    ],
    lakes: [{ x: -39, z: 168, rx: 13, rz: 18, rot: 0.15, depth: 3.5 }],
    mounds: [{ x: 42, z: 82, r: 20, h: 9 }, { x: -46, z: 62, r: 18, h: 8 }, { x: 38, z: 140, r: 12, h: 4 }],
    props: [
      { kind: 'rock', x: -10, z: 84, s: 2.6 }, { kind: 'rock', x: 14, z: 100, s: 2.2 }, { kind: 'rock', x: -4, z: 112, s: 1.6 },
      { kind: 'rock', x: 22, z: 76, s: 1.9 }, { kind: 'rock', x: -26, z: 104, s: 2.4 }, { kind: 'rock', x: 6, z: 70, s: 1.3 },
      { kind: 'rock', x: 36, z: 92, s: 3 }, { kind: 'rock', x: -40, z: 90, s: 2.8 }, { kind: 'rock', x: 44, z: 120, s: 2.2 },
    ],
    cartPath: [[-18, -14], [-34, 60], [-62, 130], [-66, 200], [-20, 200]],
    scatter: woods({ trees: ['pine', 'tree', 'deadtree', 'birch'], rocks: 40, shore: true }),
  },
  {
    id: 'hh7', name: 'Long Shore', par: 5, seed: 107,
    describe: 'The longest hole bends right along the lake shore. Every shot is a choice between the safe left side and a shorter line by the water.',
    path: [[0, 0], [0, 220], [50, 370], [58, 500]],
    profile: [[0, 2], [200, 0], [380, -0.5], [508, 1.5]], teeLift: 1.3,
    fairway: [[0, 0], [38, 0], [46, 19], [220, 20], [300, 17], [380, 11], [470, 13], [488, 0]],
    green: { x: 58, z: 500, rx: 15, rz: 18, lift: 0.9, tilt: [0.015, -0.01] }, pin: { x: 62, z: 505 },
    bunkers: [
      { x: -21, z: 236, rx: 9, rz: 14, rot: 0.15 }, { x: 37, z: 432, rx: 7, rz: 5, rot: 0.3 },
      { x: 47, z: 480, rx: 7, rz: 4, rot: 0.2 }, { x: 43, z: 517, rx: 6, rz: 5, rot: 0.1 },
    ],
    lakes: [{ pts: [[56, 222], [80, 300], [100, 390], [104, 470], [96, 525]], w: 20, depth: 4, shore: 7 }],
    mounds: [{ x: -40, z: 120, r: 20, h: 4 }, { x: -10, z: 380, r: 18, h: 3 }],
    cartPath: [[-18, -14], [-24, 220], [22, 380], [28, 470], [42, 536]],
    scatter: woods({ shore: true }),
  },
  {
    id: 'hh8', name: 'Birch Alley', par: 4, seed: 108, theme: 'autumn',
    describe: 'A narrow uphill chute through the birches to a two-tier green. Hit it straight; the trees do not forgive.',
    path: [[0, 0], [0, 140], [6, 280]],
    profile: [[0, 0], [280, 9]], teeLift: 1, corridor: 48,
    fairway: [[0, 0], [34, 0], [42, 13], [240, 13], [262, 0]],
    green: { x: 6, z: 280, rx: 15, rz: 20, lift: 0.8, tier: { dir: [0, 1], at: 0, h: 1.1 } }, pin: { x: 8, z: 290 },
    bunkers: [{ x: 14, z: 160, rx: 5, rz: 9 }, { x: -11, z: 272, rx: 5, rz: 8 }, { x: 23, z: 276, rx: 5, rz: 7 }],
    cartPath: [[18, -14], [27, 140], [35, 250], [30, 306]],
    scatter: woods({ trees: ['birch', 'birch', 'autumntree', 'autumntree', 'tree'], lining: 95, forest: 150 }),
  },
  {
    id: 'hh9', name: 'Homeward', par: 4, seed: 109, theme: 'dusk',
    describe: 'The closing hole doglegs right with water all the way down the right and hard against the green. Bunker left. Finish strong.',
    path: [[0, 0], [0, 175], [55, 335]],
    profile: [[0, 3], [150, 0], [344, 1.5]], teeLift: 1.5,
    fairway: [[0, 0], [38, 0], [46, 18], [200, 19], [290, 14], [310, 0]],
    green: { x: 55, z: 335, rx: 15, rz: 18, lift: 0.9, tilt: [0.015, -0.015] }, pin: { x: 59, z: 340 },
    bunkers: [{ x: -19, z: 192, rx: 8, rz: 12, rot: 0.1 }, { x: 37, z: 327, rx: 6, rz: 9, rot: 0.3 }, { x: 44, z: 354, rx: 7, rz: 4, rot: 0.3 }],
    lakes: [{ pts: [[38, 158], [72, 235], [86, 300], [91, 355], [80, 385]], w: 13, depth: 4, shore: 6 }],
    mounds: [{ x: -36, z: 100, r: 18, h: 3 }],
    cartPath: [[-18, -14], [-26, 180], [14, 300], [28, 352], [52, 368]],
    scatter: woods({ shore: true }),
  },
];

// Mirror a layout drawn with +x on the right into game space, where +x is on the golfer's left.
const fx = (p) => [-p[0], p[1]];
function flip(def) {
  const shape = (s) => (s.pts ? { ...s, pts: s.pts.map(fx) } : { ...s, x: -s.x, rot: -(s.rot || 0) });
  return {
    ...def,
    path: def.path.map(fx),
    cartPath: def.cartPath && def.cartPath.map(fx),
    green: { ...def.green, x: -def.green.x, tilt: def.green.tilt && [-def.green.tilt[0], def.green.tilt[1]], tier: def.green.tier && { ...def.green.tier, dir: [-def.green.tier.dir[0], def.green.tier.dir[1]] } },
    pin: { x: -def.pin.x, z: def.pin.z },
    bunkers: (def.bunkers || []).map(shape),
    lakes: (def.lakes || []).map((l) => ({ ...shape(l), keep: l.keep && l.keep.map(shape) })),
    mounds: (def.mounds || []).map((m) => ({ ...m, x: -m.x })),
    props: (def.props || []).map((p) => ({ ...p, x: -p.x })),
  };
}

export const HOLLOW = HOLES.map((h) => makeLinksHole({ ...flip(h), course: 'hollow' }));
export default HOLLOW;
