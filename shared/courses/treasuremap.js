// The Captain's Map: a putt-putt hole played on the treasure map itself, spread out on the captain's desk by candlelight.
// Follow the dashed line. Get past five-finger-fillet daggers and a bony hand, over the open logbook, across the compass rose
// with its turning needle, through the candle wax or down the brass spyglass, past the walking dividers to X.
import { SURF } from '../constants.js';
import { obstacles, pipe, puzzleHole, within, R } from './puzzle.js';

const o = obstacles();
const hole = { x: -50, z: 30 };
// 1. Three daggers that stab the map in turn, then a skeleton's hand with its fingertips planted across the lane.
const DAGGERS = { z: 30, xs: [-7.3, 0, 7.3] };
const FINGERS = [[-9.2, 56, 0.9], [-3.5, 60, 0.8], [2.3, 60, 0.8], [8, 57, 0.8]];
for (const [x, z, r] of FINGERS) o.post(x, z, r, 0, 4, 'finger', { bounce: 0.85 });
o.decks.push({ kind: 'ring', x: 0, y: 1.3, z: 78, yaw: Math.PI / 4, pitch: 0, hx: 1.6, hy: 1.3, hz: 1.6, slick: true, bounce: 0.9 }); // the gem of a dropped ring
// 2. The open logbook: a ridge right across the lane.
const BOOK = { x: -40, hw: 15, h: 3 };
// 3. The compass rose.
const ROSE = { x: -84, z: 96, r: 19, turn: 15 };
// 4. Candles in pools of wax.
const candles = [[-115.5, 70, 1.9, 3.8], [-124, 55, 1.6, 3.4], [-113.5, 47, 1.3, 2.8]];
for (const [x, z, r] of candles) o.post(x, z, r, 0, 7, 'candle', { bounce: 0.6 });
// 6. Stacks of doubloons round the X.
const stacks = [0.5, 1.75, 2.95, 4.15, 5.55].map((a, i) => [hole.x + Math.cos(a) * 9.5, hole.z + Math.sin(a) * 9.5, 1.5, 2.4 + (i % 3) * 0.7]);
for (const [x, z, r, h] of stacks) o.post(x, z, r, 0, h, 'coins', { bounce: 0.8 });
const INK = { x: -76, z: 21.5, r: 5 }; // spilt ink in the way in

const floor = (x, z) => (z > 80 && z < 112 ? BOOK.h * Math.max(0, 1 - Math.abs(x - BOOK.x) / BOOK.hw) : 0);
const movers = [
  ...DAGGERS.xs.map((x, i) => ({ id: 'dagger', x, y: 8.6, z: DAGGERS.z, slide: { x: 0, y: -6.6, z: 0 }, period: 4.8, offset: [0, 0.36, 0.68][i], piston: true, boxes: [{ x: 0, y: 0, z: 0, hx: 2, hy: 2, hz: 0.45 }] })),
  { id: 'needle', x: ROSE.x, y: 1.5, z: ROSE.z, axis: { x: 0, y: 1, z: 0 }, spin: -0.6, phase: 0.6, boxes: [{ x: 0, y: 0, z: 0, hx: 10.5, hy: 0.9, hz: 0.6 }] },
  { id: 'dividers', x: -92, y: 2, z: 30, axis: { x: 0, y: 1, z: 0 }, spin: 1, phase: 0, boxes: [-1, 1].map((s) => ({ x: s * 5.4, y: 0, z: 0, r: 1.3 })) },
];
// The rose turns under a rolling ball; one that has nearly stopped is left to settle.
const push = (x, z, tick, y, speed) => {
  const dx = x - ROSE.x, dz = z - ROSE.z, d = Math.hypot(dx, dz);
  return d > 1 && d < ROSE.turn && speed > 4 ? { x: -dz / d, z: dx / d, a: 7, max: 9 } : null;
};
export default puzzleHole({
  id: 'treasuremap', name: "The Captain's Map", par: 7, theme: 'pirate', music: 'sky', sheltered: true, decor: 'treasuremap',
  describe: "Play across the treasure map on the captain's desk. Daggers, a bony hand, a spinning compass needle and hot wax stand between you and the X.",
  tee: { x: 0, z: 0 }, hole, o, movers, push, floor, land: (x, z, d) => floor(x, z) * Math.max(0, 1 - d / 5), landSurf: SURF.PATH,
  lanes: [R(-11, 11, -21, 107), R(-131, 11, 85, 107), { x: ROSE.x, z: ROSE.z, r: ROSE.r }, R(-131, -109, 19, 107), R(-131, -50, 19, 41), { x: hole.x, z: hole.z, r: 23 }],
  corners: [{ x: 0, z: 96, nx: 1, nz: 1 }, { x: -120, z: 96, nx: -1, nz: 1 }, { x: -120, z: 30, nx: -1, nz: -1 }],
  greens: [{ x: hole.x, z: hole.z, r: 23 }],
  // The spyglass: in at the big lens, out of the eyepiece round the corner.
  pipes: [pipe(-128.6, 69, -Math.PI / 2, { x: -112, z: 30, yaw: Math.PI / 2 }, '#d9a520', { lens: true })],
  surf: (x, z, d) => (d < 1 && (candles.some(([cx, cz, , w]) => within({ x: cx, z: cz, r: w }, x, z)) || within(INK, x, z)) ? SURF.SAND : null),
  path: [[0, 0], [0, 30], [0, 58], [-5, 78], [0, 96], [-40, 96], [-64, 96], [-84, 108], [-102, 96], [-120, 96], [-122, 64], [-119, 52], [-120, 30], [-92, 37], [-74, 31], [hole.x, hole.z]],
  cartPath: [[0, 12], [0, 40], [-0.6, 60], [-6, 74], [-5, 86], [-14, 96], [-62, 96], [-74, 106], [-88, 109], [-100, 101], [-112, 96], [-120, 86], [-122, 72], [-119, 58], [-119, 44], [-116, 32], [-104, 33], [-94, 38], [-80, 34], [-66, 31]],
  aimNear: 24, killY: -5, pitY: -9, margin: 40,
  daggers: DAGGERS, fingers: FINGERS, book: BOOK, rose: ROSE, candles, stacks, ink: INK,
  look: {
    swatch: 'linear-gradient(#3a2416 35%, #ecd6a4 35% 78%, #c0392b 78%)',
    sky: ['#1a0f0a', '#4a2c1a', '#8a5a34'], fog: ['#4a2f1e', 200, 640], sun: '#ffdca0', sunDir: [0.42, 0.82, -0.36], hemi: ['#ffe6c0', '#6a4a30', 1.25], sunI: 1.9,
    cliff: '#7a4c2a', clouds: { n: 0 }, night: true, sea: true, flag: '#c0392b',
    // Off the edge of the map lies the desk.
    tint: (x, z) => (x < -157 || x > 37 || z < -29 || z > 125 ? '#7a4526' : null),
    surf: { [SURF.PATH]: '#e6cf9c', [SURF.FAIRWAY]: '#ecd6a4', [SURF.GREEN]: '#ecd6a4', [SURF.TEE]: '#ecd6a4', [SURF.SAND]: '#fff3d8', [SURF.ROCK]: '#e6cf9c' },
  },
});
