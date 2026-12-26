// Dragon's Hoard: a ruined castle on a crag at sunset, and its new owners. A broken causeway has lost a corner on each
// side, so cross it on the diagonal. In the den the big dragon sleeps, but her tail does not. Two treasure chests take
// turns at being a mimic: the honest one leads to the vault, the one with eyes spits the ball back. Her youngster guards
// the long hall and breathes fire down it, so shoot while it takes a breath. The cup is in the nest on top of the gold.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { smoothstep } from '../math.js';
import { collector, cupDish } from './adventure-kit.js';
import { R, inRect, ground, stronghold, phaseAt } from './stronghold.js';

const tee = { x: 0, z: 0 };
const hole = { x: -33, z: 260 };
const NEST = { y: 2.6, r0: 13, r1: 22 };
const START = R(-13, 13, -21, 109), DEN = R(-35, 35, 113, 169), HALL = R(39, 61, 113, 271), VAULT = R(-5, 61, 249, 271), LAIR = R(-57, -9, 235, 285);
const nestY = (x, z) => NEST.y * (1 - smoothstep(NEST.r0, NEST.r1, Math.hypot(x - hole.x, z - hole.z))) + cupDish(x, z, hole);
const PITS = [R(-14, 2, 72, 80), R(0, 14, 98, 106)];
const DRIFTS = [R(20, 31, 249, 258), R(4, 14, 262, 271), R(39, 46, 146, 158)];
const g = ground({
  tee, pits: PITS, pitY: -20, margin: 11,
  rects: [START, R(-9, 9, 109, 113), DEN, R(35, 39, 117, 137), HALL, VAULT, R(-9, -5, 251, 269), { ...LAIR, y: nestY }],
  land: (x, z, d) => -Math.max(0, d - 7) * 0.7,
  surf: (x, z) => (DRIFTS.some((r) => inRect(x, z, r)) ? SURF.SAND : null),
});

const { decks, solids, wall, post, planWalls, bank, hull } = collector();
const walls = planWalls(g.plan, (e) => ({ h: e.z1 < 112 ? 4.5 : 6.5, t: 2.4, foot: Math.max(e.z0, e.z1) < 112 ? 16 : 4, kind: 'ruin' }));
bank(61, 113, -1, 1, 13, 0, 5); bank(61, 271, -1, -1, 13, 0, 5);
for (const [x, z, ix, iz] of [[-57, 235, 1, 1], [-57, 285, 1, -1], [-9, 235, -1, 1], [-9, 285, -1, -1]]) bank(x, z, ix, iz, 11, 0, 5, 'bank', { bounce: 0.7 });

// Fallen columns and rubble on the way to the causeway.
const columns = [[-7, 30, 1.6], [6, 44, 1.6], [-5, 58, 1.6]];
for (const [x, z, r] of columns) post(x, z, r, 0, 6, 'column', { bounce: 0.8 });
// The sleeping dragon, curled up at the back of the den: smooth sloping sides, so nothing rests on her.
const DRAGON = { x: -14, z: 157, tail: { x: 3, z: 148, len: 28 } };
const cone = (x, z, r, top, h) => { const pts = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; pts.push([x + Math.sin(a) * r, -1, z + Math.cos(a) * r], [x + Math.sin(a) * r * 0.92, 3, z + Math.cos(a) * r * 0.92], [x + Math.sin(a) * top, h, z + Math.cos(a) * top]); } hull(pts, 'dragon', { hx: r, hz: r, bounce: 0.7 }); };
cone(DRAGON.x, DRAGON.z, 10, 1, 9); cone(DRAGON.x + 12, DRAGON.z, 5.5, 0.6, 6);
wall(-34.2, 160, -22, 168.2, 'rubble', { h: 6, t: 3 }); // fills the pocket behind her
wall(4, 168.4, 9, 162, 'rubble', { h: 6, t: 3 });

// Pillars to shelter behind in the hall, goblets that throw a ball about in the vault, and eggs round the nest.
const pillars = [[43, 176], [57, 192], [43, 208], [57, 224]];
for (const [x, z] of pillars) post(x, z, 1.7, 0, 9, 'pillar', { bounce: 0.8 });
const posts = [[34, 264], [22, 263], [10, 256]].map(([x, z]) => ({ x, z, y: 0, r: 1.7, h: 5, kick: 15 }));
const eggs = Array.from({ length: 7 }, (_, i) => { const a = Math.PI / 2 + ((i + 0.5) / 7) * Math.PI * 2; return { x: hole.x + Math.sin(a) * 11.5, z: hole.z + Math.cos(a) * 11.5 }; });
for (const e of eggs) post(e.x, e.z, 1.6, NEST.y - 1, 4, 'egg', { bounce: 0.9 });

// ------------------------------------------------------------------ the chests take turns
const SWAP = 5;
const vault = { x: 44, z: 260, y: 0, yaw: -Math.PI / 2 };
const chest = (z, first) => {
  const spit = { x: -31, z, y: 0, yaw: Math.PI / 2, speed: 30 };
  return { x: -33, z, y: 0, yaw: -Math.PI / 2, r: 2.7, to: vault, cycle: { period: SWAP, to: first ? [vault, spit] : [spit, vault] } };
};
const portals = [chest(122, true), chest(138, false)];

// ------------------------------------------------------------------ fire
const FIRE = { x: 50, half: 6.5, z0: 176, z1: 212, period: 6.5, from: 0.5, to: 0.95 };
const breathing = (tick) => { const u = phaseAt(tick, FIRE.period); return u > FIRE.from && u < FIRE.to; };
const ballPush = (x, z, tick) => (Math.abs(x - FIRE.x) < FIRE.half && z > FIRE.z0 && z < FIRE.z1 && breathing(tick) ? { x: 0, z: -1, a: 42, max: 16 } : null);

const T = DRAGON.tail;
const movers = [
  // Swings between pointing at the way in and at the back wall. Its own length runs along +z before it turns.
  { id: 'tail', x: T.x, y: 1.7, z: T.z, axis: { x: 0, y: 1, z: 0 }, phase: 2.3, swing: 0.75, period: 7, hold: 1.2, boxes: [
    { x: 0, y: 0, z: T.len * 0.25, hx: 1.6, hy: 1.5, hz: T.len * 0.25 }, { x: 0, y: -0.2, z: T.len * 0.75, hx: 0.9, hy: 1.2, hz: T.len * 0.25 }, { x: 0, y: 0, z: T.len, r: 1.6 }] },
];

const path = [[0, 0], [7, 62], [0, 89], [-5, 104], [0, 124], [50, 126], [50, 260], [-5, 260], [hole.x, hole.z]];
const cartPath = [[0, 14], [2, 30], [-2, 44], [4, 58], [8, 66], [8, 82], [0, 89], [-7, 97], [-6, 107], [0, 114], [14, 120], [37, 126], [50, 130], [50, 150], [50, 244], [47, 257], [38, 257], [28, 261], [17, 260], [8, 262], [0, 260], [-10, 260], [-19, 260], [-30, 260]];
export default stronghold({
  id: 'dragonhoard', name: "Dragon's Hoard", par: 7, theme: 'dragonhoard', music: 'haunted', decor: 'dragonhoard',
  describe: 'Cross a broken causeway, slip past a sleeping dragon\'s tail, tell the treasure chest from the mimic, and run the fire hall while the youngster takes a breath.',
  look: {
    swatch: 'linear-gradient(#5b4a8c, #ff9a5c 45%, #6d5a5c 45% 66%, #ffc933 66%)',
    sky: ['#5a62b0', '#ffc09a', '#ffe0b0'], fog: ['#f6c4a0', 200, 760], sun: '#ffd09a', sunDir: [-0.5, 0.62, -0.45], hemi: ['#ffd9c0', '#7a5f63', 1.15], sunI: 2.1,
    cliff: '#6b5a58', clouds: { n: 60, y: [-62, -34], color: '#ffe6d2' }, sea: true,
    surf: { [SURF.ROUGH]: '#7a7050', [SURF.FAIRWAY]: '#8f8480', [SURF.GREEN]: '#8f8480', [SURF.TEE]: '#a8332f', [SURF.PATH]: '#a2938c', [SURF.SAND]: '#ffd23f', [SURF.ROCK]: '#4a3c42' },
    tint(x, z, s) {
      if (s !== SURF.GREEN) return null;
      const chk = (Math.floor(x / 4) + Math.floor(z / 4)) & 1;
      if (inRect(x, z, LAIR)) { const d = Math.hypot(x - hole.x, z - hole.z); return d < 10 ? '#c99a5c' : d < NEST.r1 ? (chk ? '#ffce38' : '#f0b429') : chk ? '#a08a84' : '#93807b'; }
      // Scorch marks down the middle of the hall show how far the fire reaches.
      if (inRect(x, z, HALL) && Math.abs(x - FIRE.x) < FIRE.half && z > FIRE.z0 && z < FIRE.z1) return chk ? '#5c4a48' : '#524240';
      return chk ? '#a39690' : '#94877f';
    },
    flag: '#ffd23f',
  },
  bounds: { minX: -74, maxX: 78, minZ: -38, maxZ: 302 }, killY: -40, tee, hole, ground: g, path, cartPath,
  aims: [
    [R(-13, 13, -30, 56), 7.5, 64], [R(-13, 13, 56, 86), -2, 98], [R(-13, 13, 86, 108), -5, 116], [R(-35, 12, 108, 141), 38, 122], [R(-35, 39, 108, 170), 40, 127],
    [R(39, 61, 113, 246), 50, 262], [R(-9, 61, 246, 272), -12, 260],
  ],
  decks, solids, posts, movers, portals, ballPush,
  walls, columns, pillars, goblets: posts, eggs, dragon: DRAGON, drifts: DRIFTS, fire: FIRE, breathing, swap: SWAP, nest: NEST, hall: HALL,
});
