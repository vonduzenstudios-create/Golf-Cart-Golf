// Bone Catacombs: a putt-putt hole deep under the graveyard. Roll down the steps into a hall with three great skulls in its
// far wall. Each swallows a ball and spits it out somewhere else, and only the one whose eyes burn is worth trusting. On
// foot the way is over a broken bridge, through the jaws of a giant skull, past rolling heads and crypts whose drawers
// shoot open, to a cup in the palm of a skeleton's hand.
import { SURF } from '../constants.js';
import { smoothstep } from '../math.js';
import { obstacles, pipe, puzzleHole, R } from './puzzle.js';

const o = obstacles();
const TOP = 7; // the tee, up at the level of the graves

// 1. The hall: bone pillars, an old well and a sarcophagus that slides across in front of the skulls.
const HALL = R(-35, 35, 45, 97);
for (const x of [-20, 20]) for (const z of [58, 78]) o.post(x, z, 1.6, 0, 9, 'bonepillar', { bounce: 0.8 });
const WELL = R(-4, 4, 62, 70, { well: true });

// 2. The broken bridge: two planks of bone that do not line up, with a rock to land on between them.
const CHASM = R(44, 76, 56, 84, { keep: [R(42, 56, 60, 68), R(54, 66, 54, 86), R(64, 78, 72, 80)] });

// 3. The giant skull. Its cheeks narrow the lane and its teeth snap shut from both sides.
const SKULL = { x: 96, z0: 106, z1: 116, half: 6 };
for (const s of [-1, 1]) { const a = SKULL.x + s * SKULL.half, b = SKULL.x + s * 11.4; o.box(Math.min(a, b), Math.max(a, b), 0, 7, SKULL.z0, SKULL.z1, 'cheek'); }

// 4. Ribs to weave between.
o.wall(85, 172, 95, 174, 'rib', { t: 1.4, h: 2.4 }); o.wall(107, 188, 97, 186, 'rib', { t: 1.4, h: 2.4 });

// 5. The hand round the cup: four fingers and a thumb, all pointing the way the ball comes from.
const hole = { x: -8, z: 200 };
const fingers = [[-20, 15.5], [20, 16], [-60, 13.5], [60, 15], [112, 13]].map(([deg, r1], v) => {
  const a = (deg * Math.PI) / 180, r0 = 9;
  const f = { x0: hole.x + Math.cos(a) * r0, z0: hole.z + Math.sin(a) * r0, x1: hole.x + Math.cos(a) * r1, z1: hole.z + Math.sin(a) * r1, v };
  o.wall(f.x0, f.z0, f.x1, f.z1, 'finger', { t: 1.4, h: 1.8, v });
  return f;
});

const drawer = (x, side, offset) => ({ id: 'drawer', side, x, y: 1.9, z: 200 + side * 17.4, slide: { x: 0, y: 0, z: -side * 12.5 }, piston: true, period: 4.4, offset, boxes: [{ x: 0, y: 0, z: 0, hx: 2.7, hy: 1.8, hz: 5.6 }] });
const head = (z, offset) => ({ id: 'head', x: 87.6, y: 2.1, z, slide: { x: 16.8, y: 0, z: 0 }, period: 5, offset, boxes: [{ x: 0, y: 0, z: 0, r: 2.1 }] });
const movers = [
  { id: 'sarcophagus', x: -24, y: 1.8, z: 86, slide: { x: 48, y: 0, z: 0 }, period: 9, offset: 0, boxes: [{ x: 0, y: 0, z: 0, hx: 4.6, hy: 1.8, hz: 1.7 }] },
  ...[-1, 1].map((s) => ({ id: 'teeth', side: s, x: SKULL.x + s * 9, y: 2.4, z: SKULL.z0 + 1.4, slide: { x: -s * 6, y: 0, z: 0 }, piston: true, period: 3.6, offset: 0.1, boxes: [{ x: 0, y: 0, z: 0, hx: 2.95, hy: 2.3, hz: 0.6 }] })),
  head(130, 0), head(144, 0.5),
  drawer(76, 1, 0), drawer(58, -1, 0.35), drawer(40, 1, 0.7),
];

const floor = (x, z) => (Math.abs(x) < 14 && z < 45 ? TOP * (1 - smoothstep(14, 40, z)) : 0);
// Rough cave floor and walls close round the lanes.
const land = (x, z, d) => floor(x, z) + 2 + smoothstep(3, 11, d) * 9 + Math.max(0, d - 10) * 1.1 + Math.sin(x * 0.7 + z * 0.3) * 0.7 + Math.sin(z * 0.9 - x * 0.2) * 0.6;

const FACE = HALL.z1 - 1.6;
const course = puzzleHole({
  id: 'catacombs', name: 'Bone Catacombs', par: 7, theme: 'haunted', music: 'haunted', decor: 'catacombs', sheltered: true,
  describe: 'Three skulls swallow a ball and spit it out somewhere else. Trust the one whose eyes burn, or cross the broken bridge and time the snapping jaws.',
  tee: { x: 0, z: 0 }, hole, o, movers, floor, land, pits: [WELL, CHASM], margin: 20,
  landSurf: SURF.ROCK,
  lanes: [R(-11, 11, -21, 47), HALL, R(33, 107, 59, 81), R(85, 107, 59, 211), R(0, 107, 189, 211), { x: hole.x, z: hole.z, r: 21 }],
  corners: [{ x: 96, z: 70, nx: 1, nz: -1 }, { x: 96, z: 200, nx: 1, nz: 1 }],
  greens: [{ x: hole.x, z: hole.z, r: 21 }],
  pipes: [
    pipe(-22, FACE, 0, { x: 96, z: 154, yaw: 0 }, '#5dffd0', { lit: true }),
    pipe(0, FACE, 0, { x: 96, z: 84, yaw: 0 }, '#7a86c8'),
    pipe(22, FACE, 0, { x: 0, z: 2, yaw: 0 }, '#7a86c8'),
  ],
  surf: (x, z, d) => (d < 1 && ((x > 42 && x < 56 && z > 59 && z < 69) || (x > 64 && x < 78 && z > 71 && z < 81)) ? SURF.BRIDGE : null),
  path: [[0, 0], [0, 48], [8, 60], [12, 68], [30, 66], [44, 64], [56, 64], [64, 76], [80, 75], [96, 80], [96, 130], [96, 164], [101, 173], [91, 187], [96, 200], [20, 200], [hole.x, hole.z]],
  cartPath: [[0, 10], [0, 50], [9, 60], [12, 68], [30, 66], [42, 64], [55, 64], [60, 69], [65, 76], [80, 76], [92, 78], [96, 88], [96, 160], [101, 168], [101, 176], [91, 184], [91, 192], [86, 199], [60, 200], [20, 200], [11, 200]],
  aimNear: 20, killY: -3.5, hall: HALL, well: WELL, chasm: CHASM, skull: SKULL, fingers, top: TOP,
  look: {
    sky: ['#0a0706', '#1c1210', '#2c1a14'], fog: ['#22150f', 45, 230], sun: '#ffd9a8', sunDir: [0.3, 0.9, -0.35], hemi: ['#e0b48c', '#4a3430', 1.25], sunI: 1.25,
    cliff: '#5a463c', clouds: { n: 0 }, night: true, sea: true, aurora: false,
    surf: { [SURF.ROUGH]: '#5a463c', [SURF.FAIRWAY]: '#8d7864', [SURF.GREEN]: '#4f8f7a', [SURF.TEE]: '#6f8f6a', [SURF.PATH]: '#6a5546', [SURF.BRIDGE]: '#d8c9a4', [SURF.ROCK]: '#57443b' },
    flag: '#5dffd0', swatch: 'linear-gradient(#1c1210 45%, #efe6cf 45% 55%, #8d7864 55%)',
  },
});
export default course;
