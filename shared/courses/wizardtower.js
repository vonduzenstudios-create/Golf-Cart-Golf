// Wizard's Tower: a school of magic floating in the night sky. The way winds round and up, one floor higher at every
// side of the square: past the books that glide about the library, through the potion room, by two enchanted brooms and
// over a gap in the skybridge, to the cup under the great orrery at the top.
// Two bits of magic can save strokes. The rune gate at the end of the library changes colour as it changes where it
// leads: gold goes on to the broom hall, blue to the skybridge and red back to the tee. The levitation rune at the edge
// of the skybridge throws a ball over the gap; the ledge along the wall is the slow way.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { smoothstep, lerp } from '../math.js';
import { collector, cupDish } from './adventure-kit.js';
import { R, inRect, ground, stronghold } from './stronghold.js';

const tee = { x: 0, z: 0 };
const hole = { x: 50, z: 50 };
const F = [0, 3, 6, 9, 11]; // floor heights: library, potions, brooms, skybridge, orrery
const climb = (i, t) => lerp(F[i], F[i + 1], smoothstep(0, 1, t));
const LIBRARY = R(-11, 11, -21, 111), POTIONS = R(-11, 111, 89, 111), BROOMS = R(89, 111, -21, 111), SKYBRIDGE = R(15, 111, -21, 1), CROWN = R(15, 85, 5, 85);
const GAP = R(52, 74, -22, -6);
const g = ground({
  tee, pits: [GAP], pitY: -9, margin: 6,
  rects: [
    { ...LIBRARY, y: (x, z) => climb(0, (z - 60) / 18) }, { ...POTIONS, y: (x) => climb(1, (x - 57) / 18) }, { ...BROOMS, y: (x, z) => climb(2, (44 - z) / 18) },
    { ...SKYBRIDGE, y: F[3] }, R(17, 35, 1, 5, F[3]), { ...CROWN, y: (x, z) => climb(3, (z - 8) / 14) + cupDish(x, z, hole) },
  ],
  land: (x, z) => floorNear(x, z) - 0.4,
});
function floorNear(x, z) { return g.plan.floorAt(x, z); }

const { decks, solids, post, planWalls, bank } = collector();
const walls = planWalls(g.plan, (e) => ({ h: 4.6, t: 2, foot: e.nz === -1 && e.z0 === -21 && e.x1 > 20 ? 20 : 4, kind: 'spire' }));
bank(-11, 111, 1, -1, 13, F[1], 4); bank(111, 111, -1, -1, 13, F[2], 4); bank(111, -21, -1, 1, 13, F[3], 4); bank(15, -21, 1, 1, 13, F[3], 4);
for (const [x, z, ix, iz] of [[15, 85, 1, -1], [85, 85, -1, -1], [85, 5, -1, 1]]) bank(x, z, ix, iz, 15, x === 85 && z === 5 ? F[3] : F[4], 4, 'bank', { bounce: 0.8 });

// Potion bottles on the floor of the potion room: each one pops a ball away.
const bottles = [[20, 95], [31, 105], [42, 95], [51, 105]];
const posts = bottles.map(([x, z], i) => ({ x, z, y: F[1], r: 1.7, h: 5, kick: 14, brew: i }));
const cauldron = { x: 81, z: 106, r: 2.4 };
post(cauldron.x, cauldron.z, cauldron.r, F[2], 3.4, 'cauldron', { bounce: 0.8 });
const crystals = [[27, 38], [38, 74], [70, 72], [74, 28]];
for (const [x, z] of crystals) post(x, z, 1.5, F[4] - 0.5, 7, 'crystal', { bounce: 1 });

// ------------------------------------------------------------------ magic
const RUNE_PERIOD = 3;
const exits = [
  { x: 100, z: 88, y: F[2], yaw: Math.PI, color: '#ffd23f' }, // the broom hall
  { x: 0, z: -14, y: 0, yaw: 0, color: '#ff5a5a' }, // back to the tee
  { x: 86, z: -10, y: F[3], yaw: -Math.PI / 2, color: '#59b7ff' }, // the skybridge
  { x: 0, z: -14, y: 0, yaw: 0, color: '#ff5a5a' },
];
const portals = [{ x: 6.4, z: 108.6, y: F[1], yaw: 0, r: 2.6, to: exits[0], cycle: { period: RUNE_PERIOD, to: exits } }];
const pads = [{ x: 79.5, z: -12, y: F[3], r: 2.8, to: { x: 43, z: -10, y: F[3] }, T: 2.3 }];

const Y = { x: 0, y: 1, z: 0 };
// One after another, so a firm shot that gets by the first has a fair chance at the rest.
const book = (z, x0, dx, period, offset) => ({ id: 'book', x: x0, y: 2.1, z, slide: { x: dx, y: 0, z: 0 }, period, offset, boxes: [{ x: 0, y: 0, z: 0, hx: 2.5, hy: 1.9, hz: 0.7 }] });
const broom = (z, spin, phase) => ({ id: 'broom', x: 100, y: F[2] + 1.6, z, axis: Y, spin, phase, boxes: [{ x: 0, y: 0, z: 0, hx: 7.6, hy: 0.4, hz: 0.4 }, { x: 6.4, y: 0, z: 0, hx: 1.6, hy: 1, hz: 1 }] });
/** The orrery's arms turn at floor level round the cup. */
const PLANETS = [
  { id: 'orbit', spin: 0.55, phase: 0, list: [[9, 1.5, '#ff8a4f']] },
  { id: 'orbit', spin: -0.38, phase: 1.2, list: [[14.5, 1.9, '#4fb7ff'], [-14.5, 1.6, '#c58bff']] },
  { id: 'orbit', spin: 0.24, phase: 2.6, list: [[20.5, 2.5, '#ffd97a']] },
];
const movers = [
  book(18, -7.6, 15.2, 5, 0), book(34, 7.6, -15.2, 5, -0.09), book(50, -7.6, 15.2, 5, -0.2),
  broom(76, 0.9, 0), broom(57, -0.9, 0.8),
  ...PLANETS.map((p) => ({ id: p.id, x: hole.x, y: F[4], z: hole.z, axis: Y, spin: p.spin, phase: p.phase, list: p.list, boxes: p.list.map(([x, r]) => ({ x, y: r + 0.15, z: 0, r })) })),
];

const path = [[0, 0], [0, 100], [100, 100], [100, -10], [26, -10], [26, 10], [hole.x, hole.z]];
const cartPath = [[0, 12], [0, 60], [0, 84], [3, 92], [12, 100], [25, 100.5], [36, 99], [46, 101], [60, 100], [84, 99], [97, 94], [103, 84], [108, 76], [106, 66], [92.5, 57], [97, 44], [100, 10], [98, -4], [90, -5], [82, -2.6], [76, -2.4], [50, -2.4], [38, -5], [27, -2], [25, 8], [24, 24], [29, 29]];
export default stronghold({
  id: 'wizardtower', name: "Wizard's Tower", par: 8, theme: 'wizardtower', music: 'sky', decor: 'wizardtower',
  describe: 'Climb a floating school of magic: gliding books, popping potions, sweeping brooms and a rune gate whose colour says where it leads, up to a cup ringed by planets.',
  look: {
    swatch: 'linear-gradient(#0f1238, #4a2f8f 45%, #8f7bd8 45% 60%, #2f8f8a 60%)',
    sky: ['#0a0c2c', '#33297a', '#8a4fa8'], fog: ['#3a2f7a', 210, 800], sun: '#d9ccff', sunDir: [0.42, 0.8, -0.4], hemi: ['#c3b4ff', '#4a3a78', 1.35], sunI: 1.6,
    cliff: '#5a4a7a', clouds: { n: 60, y: [-70, -34], color: '#6a57b4' }, night: true, sea: true,
    surf: { [SURF.ROUGH]: '#4c6a7a', [SURF.FAIRWAY]: '#5a4a9a', [SURF.GREEN]: '#5a4a9a', [SURF.TEE]: '#c9a13a', [SURF.PATH]: '#8a7ac0', [SURF.SAND]: '#d9c08a', [SURF.ROCK]: '#221a44' },
    // A different floor on every storey: red library carpet, green potion tiles, broom hall boards, star-dusted stone.
    tint(x, z, s) {
      if (s !== SURF.GREEN) return null;
      const chk = (Math.floor(x / 4) + Math.floor(z / 4)) & 1;
      if (inRect(x, z, LIBRARY) && z < 89) return Math.abs(x) > 8 ? '#d9a93a' : chk ? '#9a2f4f' : '#8c2a47';
      if (inRect(x, z, POTIONS) && x < 89) return chk ? '#3f9a86' : '#e0e6d8';
      if (inRect(x, z, BROOMS) && z > 1) return Math.floor(x / 2.75) & 1 ? '#a5764a' : '#946840';
      if (inRect(x, z, SKYBRIDGE)) return chk ? '#7a8ad0' : '#6c7bc2';
      const d = Math.hypot(x - hole.x, z - hole.z);
      if (d < 7) return '#3fae9a';
      return d < 26 ? (chk ? '#2f3a8a' : '#2a337c') : chk ? '#5b4aa6' : '#52429a';
    },
    flag: '#59e0ff',
  },
  bounds: { minX: -26, maxX: 126, minZ: -36, maxZ: 126 }, killY: -24, tee, hole, ground: g, path, cartPath,
  aims: [
    [R(-12, 12, -30, 88), 0, 99], [R(-12, 88, 88, 112), 100, 100], [R(88, 112, 12, 112), 100, -8], [R(88, 112, -30, 12), 79.5, -12], [R(75, 88, -30, 2), 79.5, -12], [R(34, 75, -30, 2), 24, -11], [R(14, 34, -30, 5), 27, 20],
  ],
  decks, solids, posts, pads, portals, movers,
  walls, floors: F, gap: GAP, bottles: posts, cauldron, crystals, runes: { period: RUNE_PERIOD, exits }, planets: PLANETS, crown: CROWN,
});
