// Living Room: games night by the fire. Bank between the playing cards, cross the chessboard while the pieces are on the
// move, slip past the pendulum of the grandfather clock, then climb the sheet music (or take the springy cushion) on to
// the piano. A run of notes sweeps along the keys and carries a ball with it. The cup is in the middle of a record that
// starts and stops, with the tone arm swinging over it.
import { SURF, DT } from '../constants.js';
import { polyLen, solidsKit, DRY, rect, lanesDist, strips, cupDish } from './household.js';

const RECORD = { x: 124, z: -62, r: 30, label: 9, period: 9, on: 0.55 };
const tee = { x: 0, z: 0 }, hole = { x: RECORD.x, z: RECORD.z };
const ROOM = { x0: -64, x1: 206, z0: -134, z1: 190 };
const UP = 10; // the height of the keyboard and the record player
const kit = solidsKit();

const BOARD = { x0: -32, x1: 32, z0: 96, z1: 160, cell: 8 };
const HALL = { x0: 32, x1: 92, z0: 138, z1: 160 };
const RAMP = { x0: 90, x1: 128, z0: 138, z1: 160 };
const KEYS = { x0: 128, x1: 154, z0: -22, z1: 128, n: 35, black: 140 };
const CORNER = { x0: 126, x1: 154, z0: 126, z1: 160 };
const DECK = { x0: 90, x1: 158, z0: -104, z1: -20 };
const NOOK = { x0: 72, x1: 88, z0: 120, z1: 140 };
const R = (r) => rect(r.x0, r.x1, r.z0, r.z1);
const lanes = [rect(-14, 14, -24, 98), R(BOARD), rect(30, HALL.x1, HALL.z0, HALL.z1), R(RAMP), R(CORNER), R(KEYS), R(DECK), R(NOOK)];
const laneDist = lanesDist(lanes);
const inR = (r, x, z, p = 0) => x > r.x0 - p && x < r.x1 + p && z > r.z0 - p && z < r.z1 + p;
const recordR = (x, z) => Math.hypot(x - RECORD.x, z - RECORD.z);

const onTop = (x, z) => inR(KEYS, x, z, 1) || inR(CORNER, x, z, 1) || inR(DECK, x, z, 1);
function heightAt(x, z) {
  if (x >= RAMP.x0 && x < RAMP.x1 && z > RAMP.z0 - 1 && z < RAMP.z1 + 1) return Math.min(1, (x - RAMP.x0) / (RAMP.x1 - 2 - RAMP.x0)) * UP;
  if (onTop(x, z)) return UP + cupDish(hole, x, z, 0.5, 9);
  return 0;
}
function surfaceAt(x, z) {
  if (recordR(x, z) < RECORD.r) return SURF.GREEN;
  if (inR(RAMP, x, z, 1)) return SURF.BRIDGE;
  if (inR(KEYS, x, z, 1)) return SURF.ICE; // polished ivory
  if (onTop(x, z)) return SURF.BRIDGE;
  if (inR(BOARD, x, z)) return SURF.FAIRWAY;
  if (laneDist(x, z) < 1) return z < 8 && z > -20 ? SURF.TEE : SURF.PATH;
  return SURF.ROCK; // floorboards
}
const maskAt = (x, z) => inR(ROOM, x, z);

// ------------------------------------------------------------------ colliders
for (const [x0, x1, z0, z1] of [[ROOM.x0 - 3, ROOM.x0, ROOM.z0, ROOM.z1], [ROOM.x1, ROOM.x1 + 3, ROOM.z0, ROOM.z1], [ROOM.x0, ROOM.x1, ROOM.z0 - 3, ROOM.z0], [ROOM.x0, ROOM.x1, ROOM.z1, ROOM.z1 + 3]]) kit.box(x0, x1, 0, 70, z0, z1, 'room');

// Books line the floor, with gaps a cart can squeeze through but a ball cannot. The piano has a wooden rail with one gap
// in it, where a ball can fall off the keys.
const GATES = [[-14, -16], [14, 84], [-32, 104], [0, 160], [44, 138]];
const FALL = { x: KEYS.x0, z0: 46, z1: 57 };
kit.rails(lanes, {
  heightAt,
  open: (x, z) => GATES.some(([gx, gz]) => Math.hypot(x - gx, z - gz) < 1.4) || (Math.abs(x - FALL.x) < 0.5 && z > FALL.z0 && z < FALL.z1),
  style: (x, z, e) => {
    const ix = x - e.nx, iz = z - e.nz;
    if (inR(DECK, ix, iz)) return { kind: 'plinth', h: 2.4, t: 1.6 };
    if (inR(KEYS, ix, iz) || inR(CORNER, ix, iz)) return x > KEYS.x1 - 1 ? { kind: 'piano', h: 12, t: 3 } : { kind: 'slip', h: 2.4, t: 1.6 };
    if (inR(RAMP, ix, iz)) return { kind: 'cover', h: 2.8, t: 1 };
    if (inR(NOOK, ix, iz) && z < HALL.z0) return { kind: 'bolster', h: 3, t: 2.4 };
    return { kind: 'book', h: 2.4, t: 1.6 };
  },
});

// 1. Playing cards. The first row has a gap either side of the king; the second only opens on the left, so the way
// through is off the side wall. The other side meets a springy cushion.
const cards = [[-14, -11.6, 32], [-4, 4, 32], [11.6, 14, 32], [-14, 5, 52]].map(([x0, x1, z]) => ({ x0, x1, z, d: 1.4, h: 9 }));
for (const c of cards) kit.box(c.x0, c.x1, 0, c.h, c.z - c.d / 2, c.z + c.d / 2, 'card', { slick: true, bounce: c.z > 40 ? 1 : 0.6 });
// A big glass marble rolls to and fro behind them.
const MARBLE = { x: -10, z: 72, dx: 20, r: 2.7 };

// 2. Chess. The rook, bishop and queen keep moving; the rest stand where they are. A folded game box banks the corner.
const sq = (file, rank) => ({ x: BOARD.x0 + (file + 0.5) * BOARD.cell, z: BOARD.z0 + (rank + 0.5) * BOARD.cell });
const pieces = [['pawn', 3, 2, 0], ['pawn', 4, 2, 0], ['pawn', 6, 3, 0], ['knight', 5, 5, 1], ['king', 7, 0, 1], ['pawn', 2, 5, 1]].map(([kind, f, r, side]) => ({ kind, side, r: 2.2, ...sq(f, r) }));
for (const p of pieces) kit.cyl(p.x, p.z, p.r, 9, { bounce: 0.8 });
const slides = [['rook', 2.5, 4, 7, 4, 0, 6], ['bishop', 0, 1, 2, 3, 1, 5], ['queen', 7, 5, 7, 7, 1, 5.5]].map(([id, f0, r0, f1, r1, side, period]) => ({ id, side, period, a: sq(f0, r0), b: sq(f1, r1) }));
kit.bank(-32.7, 137.3, -9.3, 160.7, { kind: 'gamebox' });

// 3. The grandfather clock stands over the hall, its pendulum swinging across the way through.
const CLOCK = { x: 56, z: 149, d: 9, gap: 7.5, h: 11, pivot: 25, len: 21.5, bob: 2.8 };
for (const s of [-1, 1]) kit.box(CLOCK.x - CLOCK.d / 2, CLOCK.x + CLOCK.d / 2, 0, CLOCK.h, s > 0 ? CLOCK.z + CLOCK.gap : HALL.z0, s > 0 ? HALL.z1 : CLOCK.z - CLOCK.gap, 'clock', { slick: true, bounce: 0.6 });

// 4. Marbles before the ramp, and round the corner a cushion that springs a ball straight on to the piano.
const marbles = [[83, 143, 2.3], [84, 155, 2.3]].map(([x, z, r], i) => ({ x, z, r, v: i }));
for (const m of marbles) kit.ball(m.x, m.r, m.z, m.r, { bounce: 0.8 });
const pads = [{ x: 80, z: 126.5, y: 0, r: 5, to: { x: 134, z: 66, y: UP }, T: 2.2 }];
kit.bank(126 - 0.5, 160.5, 154.7, 131.3, { kind: 'lid', y: UP });

// 5. The piano. Black keys fill the back of the keyboard: a ball that strays among them gets stuck in the gaps.
const PITCH = (KEYS.z1 - KEYS.z0) / KEYS.n;
const blacks = [];
for (let i = 1; i < KEYS.n; i++) if ([1, 2, 4, 5, 6].includes(i % 7)) blacks.push(KEYS.z1 - i * PITCH);
// The colliders stand taller than the keys, so that a ball cannot come to rest on top of them.
for (const z of blacks) kit.box(KEYS.black, KEYS.x1, UP, UP + 8, z - 1.25, z + 1.25, 'black', { slick: true, bounce: 0.6 });
const METRO = { x: 131.4, z: 22, r: 3 }, CANDLE = { x: 137.4, z: -4, r: 2 };
kit.cyl(METRO.x, METRO.z, METRO.r, 11, { y: UP, bounce: 0.7 });
kit.cyl(CANDLE.x, CANDLE.z, CANDLE.r, 9, { y: UP, bounce: 0.7 });
// The run of notes: a stretch of keys that go down together, moving along the keyboard.
const RUN = { period: 7, speed: 26, len: 17 };
const runAt = (tick) => KEYS.z1 + 6 - (((tick * DT) % RUN.period) * RUN.speed);
const inRun = (z, tick) => { const d = z - runAt(tick); return d > 0 && d < RUN.len; };

// 6. The record player.
const ARM = { x: 151, z: -94, len: 35 };
const turning = (tick) => ((tick * DT) / RECORD.period) % 1 < RECORD.on;

kit.cyl(ARM.x, ARM.z, 3, 7, { y: UP, bounce: 0.5 });

// Big things on the floor, well outside the lanes.
const things = { chair: { x: 56, z: -58, hx: 24, hz: 22 }, table: { x: 66, z: 24, r: 21, h: 17 }, dog: { x: 66, z: 84, r: 15 }, basket: { x: -46, z: 30, r: 10 }, lamp: { x: -44, z: -96, r: 8 } };
kit.box(things.chair.x - 24, things.chair.x + 24, 0, 40, things.chair.z - 22, things.chair.z + 22);
kit.cyl(things.table.x, things.table.z, 4, 17);
for (const s of [-1, 0, 1]) kit.ball(things.dog.x + s * 10, 4, things.dog.z, 8);
kit.cyl(things.basket.x, things.basket.z, things.basket.r, 12);
kit.cyl(things.lamp.x, things.lamp.z, things.lamp.r, 6);
kit.box(-52, 52, 0, 60, 172, ROOM.z1, 'solid'); // the hearth

const movers = [
  { id: 'marble', x: MARBLE.x, y: MARBLE.r, z: MARBLE.z, slide: { x: MARBLE.dx, y: 0, z: 0 }, period: 5, offset: 0.2, boxes: [{ x: 0, y: 0, z: 0, r: MARBLE.r }] },
  ...slides.map((s, i) => ({ id: s.id, x: s.a.x, y: 0, z: s.a.z, slide: { x: s.b.x - s.a.x, y: 0, z: s.b.z - s.a.z }, period: s.period, offset: i * 0.3, boxes: [{ x: 0, y: 4, z: 0, hx: 1.9, hy: 3.9, hz: 1.9 }] })),
  { id: 'pendulum', x: CLOCK.x, y: CLOCK.pivot, z: CLOCK.z, axis: { x: 1, y: 0, z: 0 }, phase: 0, swing: 0.42, period: 4, boxes: [{ x: 0, y: -CLOCK.len, z: 0, hx: 0.8, hy: CLOCK.bob, hz: CLOCK.bob }] },
  { id: 'arm', x: ARM.x, y: UP, z: ARM.z, axis: { x: 0, y: 1, z: 0 }, phase: -0.7 + 0.52, swing: 0.24, period: 8, boxes: [{ x: 0, y: 1.9, z: ARM.len / 2, hx: 0.6, hy: 0.9, hz: ARM.len / 2 }] },
];

// Notes on the sheet music carry a ball up to the piano.
const NOTES = { x0: RAMP.x0 - 2, x1: RAMP.x1 - 2, z0: 142, z1: 156, x: 1, z: 0, a: 42, max: 18 };
const push = strips([NOTES]);
function ballPush(x, z, tick = 0) {
  const r = recordR(x, z);
  if (r < RECORD.r) return r > RECORD.label && turning(tick) ? { x: (z - RECORD.z) / r, z: -(x - RECORD.x) / r, a: 22, max: 9 } : null;
  if (inR(KEYS, x, z)) return inRun(z, tick) ? { x: 0, z: -1, a: 46, max: 24 } : null;
  return push(x, z);
}

const path = [[0, 0], [8, 32], [12, 44], [10, 54], [-4, 100], [-20, 128], [-18, 149], [30, 149], [130, 149], [137, 138], [135, 40], [138, 22], [132, -4], [136, -24], [124, -62]];
const cartPath = [[0, 0], [2, 20], [7.8, 28], [7.8, 38], [9.5, 48], [9.5, 60], [4, 84], [-4, 102], [-12, 110], [-12, 128], [-20, 138], [-14, 148], [8, 150], [40, 149], [62, 149], [84, 149], [124, 149], [134, 140], [134, 40], [137.4, 28], [137.4, 16], [133, 4], [131.6, -8], [134, -24], [132, -44]];

export default {
  id: 'livingroom', name: 'Living Room', par: 7, theme: 'household', sheltered: true, music: 'green', decor: 'livingroom', loft: 0.25, aimNear: 40, aimAhead: 32, lowG: 1,
  describe: 'Games night by the fire. Bank past the cards, cross the chessboard, beat the clock, ride the piano keys and putt on to a spinning record.',
  look: {
    sea: true, sky: ['#5a2f2a', '#8a4a34', '#c77a48'], fog: ['#a8623f', 300, 1100], sun: '#ffd9a0', sunDir: [-0.35, 0.8, -0.4], hemi: ['#ffe2bd', '#8a5140', 1.15], sunI: 1.8,
    cliff: '#5a3426', clouds: { n: 0 }, flag: '#ffd23f',
    surf: { [SURF.ROCK]: '#9a6240', [SURF.PATH]: '#a83a44', [SURF.TEE]: '#2f6f73', [SURF.FAIRWAY]: '#f0dcb4', [SURF.BRIDGE]: '#6e3b26', [SURF.GREEN]: '#26242c', [SURF.ICE]: '#fbf6e8' },
    // Floorboards, a patterned rug along the lanes and the chessboard's squares.
    tint(x, z, s) {
      if (s === SURF.ROCK) return ['#9a6240', '#8c573a', '#a56b47', '#925d3c'][(((Math.floor(z / 6) * 7 + Math.floor((x + (Math.floor(z / 6) & 1) * 16) / 32) * 3) % 4) + 4) % 4];
      if (s === SURF.FAIRWAY) return (Math.floor((x - BOARD.x0) / 8) + Math.floor((z - BOARD.z0) / 8)) & 1 ? '#f3e2bd' : '#7a4630';
      if (s === SURF.BRIDGE) return '#7a4330';
      if (s === SURF.PATH) { const u = Math.min(((x + 400) % 14), 14 - ((x + 400) % 14)), v = Math.min((z + 400) % 14, 14 - ((z + 400) % 14)); return u + v < 5 ? '#e0a94a' : u + v < 9 ? '#8c2c3a' : '#b5444c'; }
      if (s === SURF.TEE) return '#2f7a7c';
      if (s === SURF.ICE) return '#4a2519'; // under the keys, which the decor draws
      return null;
    },
    swatch: 'linear-gradient(#8a4a34 40%, #f3e2bd 40% 55%, #26242c 55% 70%, #b5444c 70%)',
  },
  length: Math.round(polyLen(path)), bounds: { minX: ROOM.x0 - 2, maxX: ROOM.x1 + 2, minZ: ROOM.z0 - 2, maxZ: ROOM.z1 + 2 }, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, killY: -20, path, cartPath,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, outOfPlay: (x, z) => laneDist(x, z) > 1.5, ...DRY, props: [], decks: kit.decks, solids: kit.solids, movers, pads, ballPush,
  // For the decor module.
  room: ROOM, up: UP, board: BOARD, hall: HALL, ramp: RAMP, keys: { ...KEYS, pitch: PITCH, blacks }, corner: CORNER, deck: DECK, nook: NOOK, record: RECORD, turning, cards, marble: MARBLE, pieces, slides,
  clock: CLOCK, marbles, metro: METRO, candle: CANDLE, run: RUN, runAt, inRun, arm: ARM, notes: NOTES, fall: FALL, things,
};
