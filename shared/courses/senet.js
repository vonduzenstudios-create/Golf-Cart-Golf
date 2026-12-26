// The Pharaoh's Board Game: Senet, a real game from about 3100 BC, with you as the piece. The board has thirty squares in
// three rows of ten and is played in an S: up the first row, back down the second, up the third.
// Weave through the pieces, time the spinning throwing sticks, bank through the ankh door, ride the arrow squares, keep clear
// of the royal cat, and then the five special houses that end the real game: Happiness, Water, the Three Truths, Re-Atum
// and Horus, where the cup is.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { obstacles, pipe, puzzleHole, strip, R } from './puzzle.js';

const o = obstacles();
const Z0 = -21, SQ = 15.2, rowX = [0, -26, -52], HW = 11;
const BLUE = '#3f78bf';
const hole = { x: rowX[2], z: 119 };
/** Square n (1..30) of the board: its middle, row and heading. */
export function square(n) {
  const row = Math.floor((n - 1) / 10), k = (n - 1) % 10, up = row !== 1;
  return { n, row, x: rowX[row], z: Z0 + SQ * ((up ? k : 9 - k) + 0.5), dir: up ? 1 : -1 };
}
const squares = Array.from({ length: 30 }, (_, i) => square(i + 1));

// Row 1. Cones and spools are the two players' pieces.
const pieces = [[-5, 17, 0], [5, 17, 1], [0, 27, 0], [-8, 40, 1], [8, 40, 0], [-32, 74, 1], [-20.5, 70, 0], [-46, 10, 0], [-57.5, 12, 1], [-52, 21, 0], [-44, 100, 1], [-60, 100, 0]];
for (const [x, z, k] of pieces) o.post(x, z, 1.7, 0, k ? 3 : 4, k ? 'spool' : 'cone', { bounce: 0.9 });
// The ankh door in the divider, and the slanted ivory bar that banks a straight ball into it.
const DOOR = { x: -9.3, z: 93 };
const BAR = [-1, 98.75, 11.4, 86.35];
o.wall(...BAR, 'ivory', { h: 2.6, t: 1, bounce: 1.4 });

// Row 2, the arrow squares: half of each runs with you and half against you, and the good half changes sides.
const f = 1; // a little space round each arrow panel
const half = (n, side, dir) => { const s = square(n); return strip(s.x + (side < 0 ? -HW + f : 0.4), s.x + (side < 0 ? -0.4 : HW - f), s.z - SQ / 2 + f, s.z + SQ / 2 - f, 0, dir, dir < 0 ? 15 : 11, dir < 0 ? 20 : 10); };
const across = (n, dir) => { const s = square(n); return strip(s.x - HW + f, s.x + HW - f, s.z - SQ / 2 + f, s.z + SQ / 2 - f, dir, 0, 9, 8); };
const happy = square(26);
const arrows = [half(13, 1, -1), half(13, -1, 1), half(16, -1, -1), half(16, 1, 1), across(17, -1), half(18, 1, -1), half(18, -1, 1),
  strip(happy.x - 4, happy.x + 4, happy.z - 6.6, happy.z + 6.6, 0, 1, 24, 32, { happy: true })];

// Row 3. The House of Water: only the two edges are dry.
const WATER = R(-64, -40, 66, 78, { keep: [R(-64, -57, 65, 79), R(-47, -40, 65, 79)] });
// The House of Three Truths: three gates in a wall.
const TRUTHS = { z: 86, posts: [-56, -48] };
for (const x of TRUTHS.posts) o.box(x - 0.9, x + 0.9, 0, 4.4, TRUTHS.z - 1.2, TRUTHS.z + 1.2, 'truthpost');
const truth = (x, offset) => ({ id: 'truth', x, y: -1.9, z: TRUTHS.z, slide: { x: 0, y: 3.8, z: 0 }, period: 4.8, offset, boxes: [{ x: 0, y: 0, z: 0, hx: x === -52 ? 3 : 3.4, hy: 1.8, hz: 0.5 }] });

const player = (z, dir, offset, kind) => ({ id: 'player', kind, x: dir * -7, y: 1.9, z, slide: { x: dir * 14, y: 0, z: 0 }, period: 6, offset, boxes: [{ x: 0, y: 0, z: 0, hx: 1.6, hy: 1.9, hz: 1.6 }] });
const sticks = (x, z, len, spin, phase = 0) => ({ id: 'sticks', x, y: 1.3, z, len, axis: { x: 0, y: 1, z: 0 }, spin, phase, boxes: [{ x: 0, y: 0, z: 0, hx: len, hy: 0.8, hz: 0.55 }] });
const PAW = { z: 38, reach: 13 };
const movers = [
  player(48, 1, 0, 0), player(56, -1, 0.25, 1),
  sticks(0, 72, 7, 0.9),
  { id: 'paw', x: -67.5, y: 1.7, z: PAW.z, slide: { x: PAW.reach, y: 0, z: 0 }, period: 4.5, offset: 0.2, piston: true, boxes: [{ x: 0, y: 0, z: 0, hx: 2.2, hy: 1.5, hz: 2 }] },
  truth(-59.8, 0), truth(-52, 0.35), truth(-44.2, 0.7),
  sticks(-57, 104.5, 3.6, 1.2), sticks(-47, 104.5, 3.6, -1.2, 0.8),
];

const course = puzzleHole({
  id: 'senet', name: "The Pharaoh's Board Game", par: 8, theme: 'tomb', music: 'menu', decor: 'senet',
  describe: 'You are a piece on a giant Senet board. Follow the S of thirty squares: ride the arrows, look for the ankh door, dodge the royal cat and pass the five houses at the end.',
  look: {
    swatch: 'linear-gradient(#3a2430 34%, #ffb648 34% 44%, #f1e3c4 44% 62%, #2358b0 62% 80%, #7a4526 80%)',
    sky: ['#1d1420', '#4b2d2c', '#8a5534'], fog: ['#4a2e2c', 260, 900], sun: '#ffd9a0', sunDir: [0.42, 0.82, -0.3], hemi: ['#ffe2bc', '#6e4a3c', 1.15], sunI: 1.95,
    cliff: '#7a4a2a', clouds: { n: 0 }, sea: true,
    surf: { [SURF.ROUGH]: '#7a4526', [SURF.FAIRWAY]: '#f1e3c4', [SURF.GREEN]: '#2a9d8f', [SURF.TEE]: '#f1e3c4', [SURF.ROCK]: '#5c321c', [SURF.BRIDGE]: '#e8d5ae' },
    // Ivory all over: the scenery lays the blue squares on top. Only the cup's square is painted here.
    tint(x, z, s) {
      if (s === SURF.ROCK || s === SURF.ROUGH) return null;
      return x < -39 && z > Z0 + SQ * 9 ? BLUE : '#f1e3c4';
    },
    flag: '#c9452f',
  },
  tee: { x: 0, z: 0 }, hole, o, movers,
  lanes: [R(-11, 11, -21, 131), R(-37, 11, 109, 131), R(-37, -15, -21, 131), R(-63, -15, -21, 1), R(-63, -41, -21, 131)],
  corners: [{ x: 0, z: 120, nx: 1, nz: 1 }, { x: -26, z: 120, nx: -1, nz: 1 }, { x: -26, z: -10, nx: 1, nz: -1 }, { x: -52, z: -10, nx: -1, nz: -1 }],
  pits: [WATER], strips: arrows,
  pipes: [pipe(DOOR.x, DOOR.z, -Math.PI / 2, { x: -26, z: 88, yaw: Math.PI }, '#e0a21c', { ankh: true })],
  path: [[0, 0], [2.5, 22], [2.5, 34], [0, 60], [0, 82], [-5, 92], [-5, 102], [0, 120], [-26, 120], [-21, 92], [-26, 62], [-31, 48], [-21, 24], [-26, -10], [-52, -10], [-52, 14], [-48, 22], [-52, 44], [-59.8, 60], [-59.8, 86], [-52, 97], [-52, 110], [hole.x, hole.z]],
  cartPath: [[0, 14], [4.6, 27], [4, 34], [0, 42], [0, 60], [8.6, 70], [8.6, 77], [2, 86], [-4, 92], [-5, 100], [-3, 110], [-6, 118], [-20, 118], [-26, 110], [-26, 84], [-26, 60], [-26, 8], [-29, -6], [-36, -10], [-46, -8], [-51, 0], [-51.5, 14], [-47, 20], [-47.5, 28], [-46, 36], [-46, 46], [-44, 60], [-44, 80], [-44.2, 90], [-51, 97], [-52, 106], [-52, 113]],
  aimNear: 18, deepPits: 0, roll: 0.75, sheltered: true, killY: -4, pitY: -9, dish: 0.3,
  squares, square, BLUE, SQ, Z0, rowX, HW, pieces, door: DOOR, bar: BAR, arrows, water: WATER, truths: TRUTHS, paw: PAW,
});
export default course;
