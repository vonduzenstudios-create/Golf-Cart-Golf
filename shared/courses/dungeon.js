// Dungeon Escape: break out from the deepest cell to the castle yard. Three portcullises rise and fall along the cell
// block, one after the other, so a well-timed shot runs under all three. The guard room's floor has trapdoors: straight
// across is quick while they are shut, and the way round the edge is safe. Stone rams punch out of the walls of the next
// passage, then the sewer river carries a ball along for nothing, if it can be got into the water. Two flights of
// stairs lead up to the yard, where two guards march up and down in front of the cup.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { smoothstep, mulberry32, lerp } from '../math.js';
import { collector, cupDish } from './adventure-kit.js';
import { R, inRect, ground, stronghold } from './stronghold.js';

const tee = { x: 0, z: 0 };
const TOP = 7; // the castle yard, level with the rock the dungeon is cut from
const hole = { x: -34, z: 284 };
const CELLS = R(-13, 13, -21, 75), GUARD = R(-27, 41, 79, 129), RAMS = R(45, 67, 107, 207), SEWER = R(-45, 67, 185, 207), STAIRS = R(-45, -23, 185, 249), YARD = R(-61, -7, 249, 303);
const FLIGHTS = [[211, 225], [231, 245]];
const stairY = (x, z) => (TOP / 2) * (smoothstep(...FLIGHTS[0], z) + smoothstep(...FLIGHTS[1], z));
// The river down the middle of the sewer, flowing towards -x and running out up a slope.
const RIVER = { x0: -16, x1: 44, z0: 191, z1: 201, bed: -2.6, level: -0.7 };
const riverY = (x, z) => RIVER.bed * smoothstep(0, 2, Math.min(z - RIVER.z0, RIVER.z1 - z)) * smoothstep(RIVER.x0 - 2, RIVER.x0 + 9, x) * (1 - smoothstep(RIVER.x1 - 5, RIVER.x1, x));
const wetDist = (x, z) => Math.max(RIVER.z0 + 0.8 - z, z - RIVER.z1 + 0.8, RIVER.x0 + 1.5 - x, x - RIVER.x1 + 1.5);
const TRAPS = [R(6, 18, 88, 106), R(22, 34, 98, 116)];
const g = ground({
  tee, pits: TRAPS, pitY: -14, margin: 26,
  rects: [CELLS, R(-9, 9, 75, 79), GUARD, R(41, 45, 109, 127), RAMS, { ...STAIRS, y: stairY }, { ...SEWER, y: riverY }, { ...YARD, y: (x, z) => TOP + cupDish(x, z, hole) }],
  land: (x, z, d) => TOP + (z > 236 ? 0 : 1.2 * smoothstep(3, 10, d) * (0.5 + 0.5 * Math.sin(x / 7) * Math.cos(z / 9))),
  surf: (x, z) => (inRect(x, z, SEWER) && wetDist(x, z) < 0.5 ? SURF.ROCK : null),
});

const { decks, solids, box, wall, post, planWalls, bank } = collector();
const walls = planWalls(g.plan, (e) => ({ h: e.z1 > 250 && e.z0 >= 249 ? 4.2 : TOP + 0.6, t: 2, cap: 0.8, foot: e.z0 >= 75 && e.z1 <= 129 && e.x0 < 42 ? 6 : 4, kind: 'dungeonwall' }));
bank(-27, 129, 1, -1, 13, 0, 5); bank(67, 107, -1, 1, 13, 0, 5); bank(67, 207, -1, -1, 13, 0, 5); bank(-45, 185, 1, 1, 13, 0, 5);
for (const [x, z, ix, iz] of [[-61, 249, 1, 1], [-61, 303, 1, -1], [-7, 249, -1, 1], [-7, 303, -1, -1]]) bank(x, z, ix, iz, 11, TOP, 3.6, 'bank', { bounce: 0.7 });
// Valve wheels on the sewer's ledges, barrels in the guard room, and crates and stocks in the yard.
const valves = [[30, 188], [6, 204], [-6, 188]];
for (const [x, z] of valves) post(x, z, 1.1, 0, 4, 'valve', { bounce: 0.7 });
const barrels = [[-20, 90], [-23, 93.5], [36, 84]];
for (const [x, z] of barrels) post(x, z, 1.7, 0, 3.4, 'barrel', { bounce: 1 });
const crates = [[-50, 262, 2.2], [-17, 264, 2.2], [-52, 288, 2], [-15, 290, 2]];
for (const [x, z, s] of crates) box(x - s, x + s, TOP, TOP + s * 2 + 2, z - s, z + s, 'crate', { bounce: 0.6 });
wall(-39, 295, -29, 295, 'wagon', { y: TOP, h: 5, t: 4, bounce: 0.5 });

// ------------------------------------------------------------------ the river's current
const ballPush = (x, z, tick, y) => (wetDist(x, z) < 0.6 && x < RIVER.x1 && y < 2.4 ? { x: -1, z: 0, a: 22, max: x < 0 ? 17 : 13 } : null);

// ------------------------------------------------------------------ moving parts
const GATES = [26, 44, 62], GATE = { low: 1.95, lift: 4.4, period: 6 };
// The bars stop short of the floor: a cart can duck under a shut gate, a ball cannot.
const gate = (z, i) => ({ id: 'portcullis', x: 0, y: GATE.low + 2.5, z, slide: { x: 0, y: GATE.lift, z: 0 }, period: GATE.period, offset: -i * 0.11, boxes: [{ x: 0, y: 0, z: 0, hx: 12.8, hy: 2.5, hz: 0.45 }] });
const HATCH = { period: 8, thick: 0.3 };
// Hinged along one long side: shut for half the time, then hanging straight down.
const hatch = (t, offset) => ({ id: 'hatch', x: t.x0, y: 0, z: (t.z0 + t.z1) / 2, axis: { x: 0, y: 0, z: 1 }, phase: -0.76, swing: 0.76, hold: 4, period: HATCH.period, offset, w: t.x1 - t.x0, d: t.z1 - t.z0,
  boxes: [{ x: (t.x1 - t.x0) / 2, y: -HATCH.thick, z: 0, hx: (t.x1 - t.x0) / 2, hy: HATCH.thick, hz: (t.z1 - t.z0) / 2 }] });
const ram = (z, s, offset) => ({ id: 'ram', x: 56 + s * 18, y: 2.8, z, side: s, slide: { x: -s * 11.5, y: 0, z: 0 }, piston: true, period: 5, offset, boxes: [{ x: 0, y: 0, z: 0, hx: 7, hy: 2.7, hz: 3 }] });
const guard = (z, offset) => ({ id: 'guard', x: -46, y: TOP + 1.9, z, slide: { x: 24, y: 0, z: 0 }, period: 9, offset, boxes: [{ x: 0, y: 0, z: 0, hx: 1.5, hy: 1.9, hz: 1.2 }] });
const movers = [
  ...GATES.map(gate), hatch(TRAPS[0], 0), hatch(TRAPS[1], -0.1),
  ram(136, 1, 0), ram(150, -1, 0.35), ram(164, 1, 0.7), guard(258, 0), guard(270, 0.5),
];

// ------------------------------------------------------------------ scrub up on the rock
const props = [];
const rng = mulberry32(1215);
for (const [kind, n, pad, s0, s1] of [['rock', 26, 6, 0.8, 1.6], ['deadtree', 9, 12, 0.8, 1.1], ['stump', 8, 8, 0.8, 1.2]]) {
  for (let i = 0, placed = 0; i < n * 40 && placed < n; i++) {
    const x = lerp(-80, 90, rng()), z = lerp(-44, 322, rng());
    if (g.plan.dist(x, z) < 7 || !g.maskAt(x + 3, z) || !g.maskAt(x - 3, z) || !g.maskAt(x, z + 3) || !g.maskAt(x, z - 3) || props.some((p) => Math.hypot(p.x - x, p.z - z) < pad)) continue;
    props.push({ kind, x, z, y: g.heightAt(x, z), s: lerp(s0, s1, rng()), rot: rng() * 6.28, v: Math.floor(rng() * 1000) });
    placed++;
  }
}

const path = [[0, 0], [0, 88], [43, 117], [56, 118], [56, 196], [-34, 196], [hole.x, hole.z]];
const cartPath = [[0, 20], [0, 82], [-6, 92], [-6, 110], [0, 121], [16, 123], [36, 122], [46, 118], [53, 122], [56, 128], [51, 137], [56, 143], [61, 150], [56, 157], [51, 164], [56, 176], [56, 187], [46, 203.8], [14, 200], [0, 197], [-20, 196], [-32, 198], [-34, 210], [-34, 250], [-34, 274]];
export default stronghold({
  id: 'dungeon', name: 'Dungeon Escape', sheltered: true, par: 8, theme: 'dungeon', music: 'haunted', decor: 'dungeon',
  describe: 'Break out of the deepest cell: under three portcullises, over the trapdoors, past the stone rams, down the sewer river and up the stairs past the marching guards.',
  look: {
    swatch: 'linear-gradient(#1c2440 35%, #5d6478 35% 60%, #ff9d3c 60% 68%, #3f8f7a 68%)',
    sky: ['#101a3c', '#3c4f86', '#e09a7a'], fog: ['#3d4a70', 130, 560], sun: '#ffd9b0', sunDir: [-0.35, 0.8, -0.42], hemi: ['#c9d0f0', '#5f5a62', 1.35], sunI: 1.5,
    cliff: '#4d5162', clouds: { n: 12, y: [70, 110], color: '#5a6390' }, night: true, sea: true,
    surf: { [SURF.ROUGH]: '#56664f', [SURF.FAIRWAY]: '#7a8090', [SURF.GREEN]: '#7a8090', [SURF.TEE]: '#b9843f', [SURF.PATH]: '#8a8578', [SURF.SAND]: '#d9c08a', [SURF.ROCK]: '#3f5f56' },
    // Worn flagstones below, chalk arrows round the trapdoors, cobbles and a lit lawn up in the yard.
    tint(x, z, s) {
      if (s !== SURF.GREEN) return null;
      const chk = (Math.floor(x / 4) + Math.floor(z / 4)) & 1;
      if (inRect(x, z, YARD)) return Math.hypot(x - hole.x, z - hole.z) < 11 ? '#6fc25a' : chk ? '#a39a88' : '#948b7a';
      if (inRect(x, z, GUARD)) return chk ? '#9a7f63' : '#8a7056';
      if (inRect(x, z, SEWER) && x > -23 && x < 45) return chk ? '#5f8a7c' : '#557d70';
      if (inRect(x, z, STAIRS)) return FLIGHTS.some(([a, b]) => z > a && z < b) ? (Math.floor(z / 2) & 1 ? '#a9adba' : '#7d8293') : chk ? '#8b90a0' : '#7f8494';
      return chk ? '#838999' : '#767c8c';
    },
    flag: '#ff9d3c',
  },
  bounds: { minX: -92, maxX: 98, minZ: -52, maxZ: 334 }, killY: -30, tee, hole, ground: g, path, cartPath,
  aims: [
    [R(-13, 13, -30, 80), 0, 100], [R(-28, 20, 78, 104), 4, 122], [R(-28, 41, 78, 131), 52, 119], [R(40, 68, 106, 184), 56, 200], [R(-22, 68, 184, 208), -38, 196], [R(-46, -22, 184, 249), -34, 262],
  ],
  waters: [{ level: RIVER.level, depth: RIVER.level - RIVER.bed, box: { minX: RIVER.x0 - 4, maxX: RIVER.x1 + 2, minZ: RIVER.z0 - 1, maxZ: RIVER.z1 + 1 }, contains: (x, z) => wetDist(x, z) < 0, dist: wetDist }],
  waterAt: (x, z) => (wetDist(x, z) < 0.4 ? RIVER.level : null), inWater: (x, z) => wetDist(x, z) < 0.5,
  props, decks, solids, movers, ballPush,
  walls, top: TOP, cells: CELLS, yard: YARD, stairs: STAIRS, river: RIVER, valves, barrels, crates, gates: GATES, gate: GATE, traps: TRAPS, wagon: { x: -34, z: 295 },
});
