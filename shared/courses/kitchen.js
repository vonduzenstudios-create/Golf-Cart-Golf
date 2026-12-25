// Kitchen Counter: breakfast time, and you are the size of a sugar cube. The worktop runs round three sides of the
// kitchen. Bank off the baguettes past the cereal, cross the chopping board over the double sink, swing round the big
// wooden salad bowl, then pick a toaster slot: the cold one leads out among the burners of the hob, the hot one pops you
// clean over them. Choose a lane through the plate rack and time the whisk to reach the breakfast plate.
import { SURF, DT } from '../constants.js';
import { smoothstep } from '../math.js';
import { polyLen, clamp01, rectDist, blobDist, solidsKit, pools, rect, lanesDist, strips } from './household.js';

const tee = { x: 0, z: 0 }, hole = { x: -186, z: 10 };
// Three runs of worktop, 56 m deep: out along the sink, across under the window, back along the far wall.
const TOP = { x0: -214, x1: 28, z0: -28, z1: 204, inX: -28, inX2: -158, inZ: 148, endZ: -20 };
const lanes = [rect(TOP.inX, TOP.x1, TOP.z0, TOP.z1), rect(TOP.x0, TOP.x1, TOP.inZ, TOP.z1), rect(TOP.x0, TOP.inX2, TOP.endZ, TOP.z1)];
const laneDist = lanesDist(lanes);
const kit = solidsKit();

// The double sink, with a chopping board bridging the strip between the basins.
const BOARD = { x0: -7, x1: 7, z0: 90, z1: 142, lift: 2.6 };
const SINKS = [{ x0: 8, x1: 26, z0: 98, z1: 134 }, { x0: -26, x1: -8, z0: 98, z1: 134 }];
const SINK = { depth: 6, bank: 7, level: -1.3 };
const sinkDist = (s, x, z) => rectDist(x, z, s.x0, s.x1, s.z0, s.z1);
const waters = SINKS.map((s) => {
  const inset = (-SINK.level / SINK.depth) * SINK.bank;
  return { box: { minX: s.x0 - 2, maxX: s.x1 + 2, minZ: s.z0 - 2, maxZ: s.z1 + 2 }, level: SINK.level, dist: (x, z) => sinkDist(s, x, z) + inset };
});
// A quarter of a huge salad bowl banks the first corner.
const BOWL = { x: -28, z: 148, r0: 32, r1: 56, lift: 6.5 };
const PLATE = { x: hole.x, z: hole.z, r: 23, rim: 1.1 };
const spills = [
  { kind: 'milk', x: -17, z: 14, r: 8, seed: 1 },
  { kind: 'syrup', x: -198, z: 80, r: 7, seed: 4 },
  { kind: 'syrup', x: -205, z: 42, r: 6.5, seed: 2.6 },
  { kind: 'milk', x: -166, z: 40, r: 7, seed: 5.1 },
];
// The hob: four burners that light in alternate pairs and blow a ball away while they are lit.
const HOB = { x0: -146, x1: -82, z0: 152, z1: 200, r: 10, period: 5, lit: 0.55 };
const burners = [[-98, 164, 0], [-98, 189, 0.5], [-130, 164, 0.5], [-130, 189, 0]].map(([x, z, offset]) => ({ x, z, offset }));
const burnerLit = (b, tick) => ((tick * DT) / HOB.period + b.offset) % 1 < HOB.lit;

const onBoard = (x, z) => x > BOARD.x0 && x < BOARD.x1 && z > BOARD.z0 && z < BOARD.z1;
const inBowl = (x, z) => x > BOWL.x && z > BOWL.z && Math.hypot(x - BOWL.x, z - BOWL.z) < BOWL.r1 + 2;
function heightAt(x, z) {
  if (onBoard(x, z)) return BOARD.lift * smoothstep(BOARD.z0, BOARD.z0 + 20, z) * (1 - smoothstep(BOARD.z1 - 20, BOARD.z1, z));
  for (const s of SINKS) { const e = sinkDist(s, x, z); if (e < 0) return -SINK.depth * clamp01(-e / SINK.bank); }
  if (x > BOWL.x && z > BOWL.z) {
    const r = Math.min(Math.hypot(x - BOWL.x, z - BOWL.z), BOWL.r1), a = Math.atan2(z - BOWL.z, x - BOWL.x), k = clamp01((r - BOWL.r0) / (BOWL.r1 - BOWL.r0));
    return BOWL.lift * k * k * smoothstep(0.02, 0.4, a) * smoothstep(0.02, 0.4, Math.PI / 2 - a);
  }
  // The plate: up over a raised rim, then down into a shallow dish around the cup.
  const r = Math.hypot(x - PLATE.x, z - PLATE.z);
  return PLATE.rim * (smoothstep(7, PLATE.r - 4, r) - smoothstep(PLATE.r - 4, PLATE.r + 0.5, r));
}
function surfaceAt(x, z) {
  if (Math.hypot(x - PLATE.x, z - PLATE.z) < PLATE.r) return SURF.GREEN;
  if (onBoard(x, z) || inBowl(x, z)) return SURF.BRIDGE;
  if (SINKS.some((s) => sinkDist(s, x, z) < 1)) return SURF.ROCK;
  if (rectDist(x, z, HOB.x0, HOB.x1, HOB.z0, HOB.z1) < 0) return SURF.FAIRWAY;
  for (const b of spills) if (blobDist(b, x, z) < 0) return b.kind === 'milk' ? SURF.MILK : SURF.SYRUP;
  if (Math.abs(x) < 14 && z > -20 && z < 8) return SURF.TEE;
  return SURF.PATH;
}
const maskAt = (x, z) => laneDist(x, z) < 2;

// ------------------------------------------------------------------ colliders
// Tiles, cupboards and the fridge close the outer sides. Wooden spoons lie along the open edge, with two gaps to fall through.
const DROPS = [{ x0: -124, x1: -106, z0: 140, z1: 150 }, { x0: -160, x1: -150, z0: 98, z1: 122 }];
kit.rails(lanes, {
  open: (x, z) => DROPS.some((d) => x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1),
  style: (x, z, e) => {
    const openEdge = (e.nx < -0.5 && x > -30) || (e.nz < -0.5 && z > 100) || (e.nx > 0.5 && x < 0);
    return openEdge ? { kind: 'spoon', h: 2.4, t: 1.6 } : { kind: 'room', h: 60, t: 4 };
  },
});

// The first zigzag: breakfast packets stand right across the counter, with a baguette in each corner to bank off.
const packs = [
  { x0: -6, x1: 28, z: 40, d: 4, items: ['cereal', 'flour', 'pasta'] },
  { x0: -28, x1: 6, z: 80, d: 4, items: ['oats', 'cereal', 'tea'] },
];
for (const p of packs) kit.box(p.x0, p.x1, 0, 14, p.z - p.d / 2, p.z + p.d / 2, 'pack', { slick: true, bounce: 0.6 });
kit.bank(-28.7, 49.3, -2, 76, { loaf: 1 });
kit.bank(5, 43, 28.7, 66.7, { loaf: 1 });
// Cereal hoops, big enough to bounce a ball.
const hoops = [[11, 20, 0], [-2, 24, 1], [20, 28, 2], [-20, 34, 3], [-11, 88, 0], [-21, 91, 2]].map(([x, z, v]) => ({ x, z, v, r: 2.6 }));
for (const h of hoops) kit.cyl(h.x, h.z, h.r, 1.9, { bounce: 0.75 });

// Over the board, a rolling pin rolls to and fro across the way out, between two rows of jars.
const jars = [[-25, 146, 3], [-18.5, 146, 3], [18.5, 146, 3], [25, 146, 3]].map(([x, z, r], i) => ({ x, z, r, h: 8 + (i % 2) * 2, v: i }));
kit.box(-28, -14.5, 0, 9, 144.5, 147.5, 'jar', { slick: true, bounce: 0.5 });
kit.box(14.5, 28, 0, 9, 144.5, 147.5, 'jar', { slick: true, bounce: 0.5 });
const PIN = { id: 'pin', x: -7.5, y: 2.1, z: 146, slide: { x: 15, y: 0, z: 0 }, period: 5.5, offset: 0.2, boxes: [{ x: 0, y: 0, z: 0, hx: 6.4, hy: 1.9, hz: 1.7 }] };

// The rim of the salad bowl holds the ball in, and a pepper mill stands on the inside of the bend.
for (let i = 0; i < 14; i++) {
  const at = (q) => { const a = (q / 14) * (Math.PI / 2); return [BOWL.x + Math.cos(a) * (BOWL.r1 + 0.8), BOWL.z + Math.sin(a) * (BOWL.r1 + 0.8)]; };
  kit.wall(...at(i), ...at(i + 1), { kind: 'bowlrim', h: 10, t: 1.6, slick: true, bounce: 0.9 });
}

// The toaster fills the counter from side to side. One slot is a cold tunnel; the other is hot and springs whatever
// rolls into it over the hob on the far side.
const TOASTER = { x0: -72, x1: -56, h: 19, cold: 189, hot: 163, hw: 5, tunnelH: 8.5 };
{
  const T = TOASTER, wall = { slick: true, bounce: 0.6 };
  kit.box(T.x0, T.x1, 0, T.h, TOP.inZ, T.hot - T.hw, 'toaster', wall);
  kit.box(T.x0, T.x1, 0, T.h, T.hot + T.hw, T.cold - T.hw, 'toaster', wall);
  kit.box(T.x0, T.x1, 0, T.h, T.cold + T.hw, TOP.z1, 'toaster', wall);
  kit.box(T.x0, T.x1, T.tunnelH, T.h, T.cold - T.hw, T.cold + T.hw, 'toaster', wall);
}
const pads = [{ x: -61, z: TOASTER.hot, y: 0, r: 4.4, to: { x: -176, z: 180, y: 0 }, T: 2.9 }];
// Sugar cubes narrow the way into the hot slot.
const cubes = [[-46, 157, 0.2], [-46, 169.5, -0.3], [-40, 173, 0.6]].map(([x, z, yaw]) => ({ x, z, yaw, r: 2.2 }));
for (const c of cubes) kit.decks.push({ x: c.x, y: c.r, z: c.z, yaw: c.yaw, pitch: 0, hx: c.r, hy: c.r, hz: c.r, kind: 'cube', slick: true, bounce: 0.6 });

const things = {
  pepper: { x: -16, z: 160, r: 3, h: 15 }, salt: { x: -114, z: 177, r: 3, h: 10 }, kettle: { x: -150, z: 197, r: 6, h: 13 },
  mug: { x: -179, z: 139, r: 3.6, h: 8 }, apple: { x: -207, z: -12, r: 4.6 }, orange: { x: -165, z: -12, r: 4.4 }, egg: { x: -209, z: 20, r: 3.4 },
};
for (const k of ['pepper', 'salt', 'kettle', 'mug']) kit.cyl(things[k].x, things[k].z, things[k].r, things[k].h, { bounce: 0.7 });
for (const k of ['apple', 'orange', 'egg']) kit.ball(things[k].x, things[k].r * 0.92, things[k].z, things[k].r, { bounce: 0.6 });

// The far corner: one long baguette turns a straight drive down the last side.
kit.bank(-214.7, 167.3, -177.3, 204.7, { loaf: 1 });

// The plate rack: four lanes between standing plates. The first is a dead end with a springy sponge in it, the second
// runs out into syrup, the third is clean but has a mug at its mouth, and the last lies along the open edge.
const RACK = { z0: 94, z1: 130, xs: [-200, -186, -172] };
for (const x of RACK.xs) kit.box(x - 0.9, x + 0.9, 0, 11, RACK.z0, RACK.z1, 'plates', { slick: true, bounce: 0.5 });
const SPONGE = { x0: -214, x1: -200.9, z0: 94, z1: 99, h: 4.5 };
kit.box(SPONGE.x0, SPONGE.x1, 0, SPONGE.h, SPONGE.z0, SPONGE.z1, 'sponge', { slick: true, bounce: 1.1 });

// The whisk turns in the only gap between the cartons.
const WHISK = { x: -186, z: 60, r: 8.6, spin: 0.85 };
const cartons = [{ x0: -214, x1: -196.5, items: ['milk', 'juice'] }, { x0: -175.5, x1: -158, items: ['juice', 'milk'] }].map((c) => ({ ...c, z: WHISK.z, d: 5 }));
for (const c of cartons) kit.box(c.x0, c.x1, 0, 16, c.z - c.d / 2, c.z + c.d / 2, 'carton', { slick: true, bounce: 0.6 });
const arm = (a) => ({ x: Math.sin(a) * WHISK.r * 0.55, y: 1.9, z: Math.cos(a) * WHISK.r * 0.55, hx: 0.7, hy: 1.7, hz: WHISK.r * 0.45, q: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) } });
const movers = [PIN, { id: 'whisk', x: WHISK.x, y: 0, z: WHISK.z, axis: { x: 0, y: 1, z: 0 }, spin: WHISK.spin, phase: 0, boxes: [0, 1].map((i) => arm(i * Math.PI)) }];

// The coils pull a ball into the hot slot, and a draught carries one through the cold tunnel.
const runs = [
  { x0: TOASTER.x0, x1: TOASTER.x1 + 3, z0: TOASTER.hot - 4, z1: TOASTER.hot + 4, x: -1, z: 0, a: 40, max: 16, kind: 'coil' },
  { x0: TOASTER.x0 - 3, x1: TOASTER.x1, z0: TOASTER.cold - 4, z1: TOASTER.cold + 4, x: -1, z: 0, a: 70, max: 38, kind: 'draught' },
];
const push = strips(runs);
function ballPush(x, z, tick = 0) {
  for (const b of burners) {
    const dx = x - b.x, dz = z - b.z, r = Math.hypot(dx, dz);
    if (r < HOB.r && r > 0.8 && burnerLit(b, tick)) return { x: dx / r, z: dz / r, a: 48, max: 15 };
  }
  return push(x, z);
}

const path = [[0, 0], [-17, 38], [-16, 56], [17, 62], [17, 84], [0, 94], [0, 146], [-2, 170], [-24, 188], [-150, 189], [-182, 178], [-179, 146], [-179, 90], [-186, 72], [-186, 10]];
const cartPath = [[0, 0], [-10, 26], [-17, 40], [-15, 52], [4, 62], [17, 72], [17, 82], [4, 88], [0, 94], [0, 142], [0, 160], [-12, 182], [-30, 189], [-112, 190], [-148, 186], [-176, 176], [-189, 160], [-191, 138], [-179, 128], [-179, 92], [-181, 78], [-180, 60], [-184, 36], [-186, 16]];

export default {
  id: 'kitchen', name: 'Kitchen Counter', par: 7, theme: 'household', music: 'green', decor: 'kitchen', loft: 0.25, aimNear: 45, aimAhead: 34, lowG: 1,
  describe: 'Breakfast at toy scale, right round the kitchen. Bank off the baguettes, cross the sink, then risk the hot toaster slot or thread the burners.',
  look: {
    sky: ['#fff4dc', '#ffe9c4', '#f6d8a8'], fog: ['#ffe9c4', 380, 1300], sun: '#ffe9bd', sunDir: [-0.35, 0.8, 0.45], hemi: ['#fff3dc', '#c79a6a', 1.1], sunI: 2.0,
    cliff: '#cfc4b4', clouds: { n: 0 }, sea: true, flag: '#ff4b3e',
    surf: { [SURF.PATH]: '#e8dfd0', [SURF.TEE]: '#5fa8d8', [SURF.GREEN]: '#f7fbff', [SURF.BRIDGE]: '#d49a58', [SURF.ROCK]: '#b9c3cc', [SURF.FAIRWAY]: '#2c333d', [SURF.MILK]: '#e8dfd0', [SURF.SYRUP]: '#e8dfd0' },
    // Speckled stone, a woven placemat under the tee, blue bands on the plate and wood grain on the board and bowl.
    tint(x, z, s) {
      if (s === SURF.TEE) return (Math.floor(x / 4) + Math.floor(z / 4)) % 2 ? '#4f97cc' : '#f2f6f8';
      if (s === SURF.GREEN) return Math.hypot(x - PLATE.x, z - PLATE.z) > PLATE.r - 2.5 ? '#e8dfd0' : '#eef4fa';
      if (s === SURF.FAIRWAY) return '#2c333d';
      if (inBowl(x, z)) return ['#c98d4e', '#d9a062', '#b97c40'][Math.floor(Math.hypot(x - BOWL.x, z - BOWL.z) / 5) % 3];
      if (s === SURF.BRIDGE) return ['#d9a062', '#c98d4e', '#e0ab6e'][Math.floor((x + 8) / 4) % 3];
      return null;
    },
    swatch: 'linear-gradient(#ffe9c4 40%, #9fc7d8 40% 55%, #e8dfd0 55% 82%, #d49a58 82%)',
  },
  length: Math.round(polyLen(path)), bounds: { minX: TOP.x0 - 2, maxX: TOP.x1 + 2, minZ: TOP.z0 - 2, maxZ: TOP.z1 + 2 }, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, killY: -26, path, cartPath,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, ...pools(waters), props: [], decks: kit.decks, solids: kit.solids, movers, pads, ballPush,
  // For the decor module.
  top: TOP, sinks: SINKS, board: BOARD, bowl: BOWL, plate: PLATE, spills, packs, hoops, jars, pin: PIN, toaster: TOASTER, cubes, hob: HOB, burners, burnerLit, rack: RACK, sponge: SPONGE, whisk: WHISK, cartons, things, runs,
};
