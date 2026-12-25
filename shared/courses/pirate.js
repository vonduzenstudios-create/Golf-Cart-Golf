// Pirate Cove: a long putt-putt hole across a pirate island. Slip between the barrels, go in through the stern of the
// wreck and pick the right side of its hold, cross the creek by the rope bridge or under the swinging log, run the gauntlet
// of the cannon battery, time the jaw of Skull Cave and roll into the big cannon, which fires you over the lagoon to
// Treasure Island. The kraken is waiting round the cup.
import { SURF } from '../constants.js';
import { fbm, mulberry32, smoothstep, qFromAxisAngle } from '../math.js';
import { scatter } from './wild.js';
import { obstacles, pipe, puzzleHole, within, R } from './puzzle.js';

const SEA_Y = -2.4;
const o = obstacles();

// 1. Barrels on the beach.
const barrels = [[-4.5, 20], [4.5, 20], [0, 30], [-8.6, 31], [8.6, 31]];
for (const [x, z] of barrels) o.post(x, z, 1.3, 0, 2.9, 'barrel', { bounce: 0.9 });

// 2. The wreck: the lane runs through its broken hull. The cargo down the middle splits the hold in two. The right side
// (-x) is shut by a bulkhead with a hatch in it that drops you back on the beach; the left side is open to the bow.
const SHIP = { x: 0, z0: 42, z1: 78, hw: 10.5 };
o.box(-1.4, 1.4, 0, 3.4, 50, 72, 'cargo');
o.wall(-11, 72, -0.4, 72, 'bulkhead', { h: 5 });
// The fallen mast lies across the way out and kicks a straight ball aside.
o.wall(10.9, 78, 5, 85, 'mast', { h: 2.4, t: 1.4 });

// 3. The creek, with a rope bridge on the right and a wide stone ford on the left under a swinging log.
const BRIDGE = R(-9, -3, 89, 103), FORD = R(1, 9, 89, 103);
const CREEK = R(-14, 14, 90, 102, { keep: [BRIDGE, FORD] });

// 5. Skull Cave: a wall of rock with the mouth in the middle. Its lower teeth rise and fall.
const SKULL = { x: 92, z: 176, mouth: 3.4 };
for (const s of [-1, 1]) o.box(SKULL.x + Math.min(s * SKULL.mouth, s * 11.5), SKULL.x + Math.max(s * SKULL.mouth, s * 11.5), -1, 11, SKULL.z - 2, SKULL.z + 3, 'rockface');
o.box(SKULL.x - SKULL.mouth, SKULL.x + SKULL.mouth, 6.4, 11, SKULL.z - 2, SKULL.z + 3, 'rockface');
// Stalagmites inside, then a rock that splits the way out.
for (const [x, z, r] of [[86.5, 190, 1.2], [97, 193, 1.3], [92, 201, 1.5]]) o.post(x, z, r, 0, 3.4, 'stalagmite', { bounce: 0.9 });

// 6. The big cannon at the end of the lane. Its crew stacked shot either side of the muzzle.
const CANNON = { x: 30, z: 224 };
for (const z of [215.6, 232.4]) o.post(34, z, 1.5, 0, 2.6, 'shotpile', { bounce: 0.6 });

const ISLAND = { x: -44, z: 212, r: 23 };
const hole = { x: -50, z: 212 };

// Movers: the log over the ford, three cannonballs, the skull's teeth and the kraken's tentacles round the cup.
const ballAt = (x, k) => ({ id: 'cannonball', x, y: 1.5, z: 108, slide: { x: 0, y: 0, z: 27 }, period: 5, offset: k, piston: true, boxes: [{ x: 0, y: 0, z: 0, r: 1.4 }] });
const movers = [
  { id: 'log', x: 5, y: 11.5, z: 96, axis: { x: 0, y: 0, z: 1 }, swing: 0.75, period: 4.4, offset: 0.1, boxes: [{ x: 0, y: -9, z: 0, hx: 1.5, hy: 1.5, hz: 3, q: qFromAxisAngle({ x: 0, y: 0, z: 1 }, 0) }] },
  ballAt(28, 0), ballAt(48, 0.36), ballAt(68, 0.7),
  { id: 'teeth', x: SKULL.x, y: -2.6, z: SKULL.z - 1.4, slide: { x: 0, y: 3.7, z: 0 }, period: 5, offset: 0.55, boxes: [{ x: 0, y: 0, z: 0, hx: SKULL.mouth, hy: 1.5, hz: 0.6 }] },
  ...[0, 1, 2].map((k) => {
    const a = 0.3 + (k * Math.PI * 2) / 3;
    return { id: 'tentacle', x: hole.x + Math.cos(a) * 7.5, y: -4.2, z: hole.z + Math.sin(a) * 7.5, turn: a, slide: { x: 0, y: 4.2, z: 0 }, period: 6, offset: k / 3, boxes: [{ x: 0, y: 1.4, z: 0, hx: 1.1, hy: 1.6, hz: 1.1 }] };
  }),
];

const seed = 401;
const LAGOON = { x: 6, z: 172 };
// Beach outside the lanes, jungle further back, then the sea. The middle of the island is a lagoon.
function land(x, z, d) {
  const wet = Math.hypot((x - LAGOON.x) / 62, (z - LAGOON.z) / 38);
  const k = Math.min(smoothstep(4, 14, d), smoothstep(0.8, 1.15, wet));
  const hill = 1.2 + fbm(x / 26, z / 26, seed) * 5 + smoothstep(8, 22, d) * 3;
  const dry = 0.7 + (hill - 0.7) * k;
  const shore = Math.max(smoothstep(24, 34, d), (1 - smoothstep(0.75, 1, wet)) * smoothstep(3, 9, d));
  return dry - shore * (dry + 7);
}
const landSurf = (x, z, d) => { const y = land(x, z, d); return y < 1.5 + fbm(x / 9, z / 9, 7) ? SURF.SAND : SURF.ROUGH; };

const course = puzzleHole({
  id: 'pirate', name: 'Pirate Cove', par: 8, theme: 'pirate', music: 'sky', decor: 'pirate',
  describe: 'Through the shipwreck, over the creek, past the cannon battery and into Skull Cave, then get fired out of a cannon to Treasure Island. Mind the kraken.',
  tee: { x: 0, z: 0 }, hole,
  lanes: [R(-11, 11, -21, 133), R(-11, 103, 111, 133), R(81, 103, 111, 235), R(27, 103, 213, 235), { x: ISLAND.x, z: ISLAND.z, r: ISLAND.r }],
  corners: [{ x: 0, z: 122, nx: -1, nz: 1 }, { x: 92, z: 122, nx: 1, nz: -1 }, { x: 92, z: 224, nx: 1, nz: 1 }],
  pits: [CREEK], greens: [ISLAND], o, movers, land, landSurf,
  // The mouths the cannonballs roll out of leave the lane walls whole: the balls are drawn coming through ports.
  floor: (x, z) => (Math.hypot(x - ISLAND.x, z - ISLAND.z) < ISLAND.r + 14 ? 1 : x > 78 && z > 172 ? 2 * smoothstep(172, 178, z) * smoothstep(74, 80, x) : 0),
  pipes: [pipe(-6, 69.7, 0, { x: 0, z: 6, yaw: 0 }, '#5b3a22', { hatch: true })],
  pads: [{ x: CANNON.x + 3.5, z: CANNON.z, r: 4.6, to: { x: -36, z: 213 }, T: 2.7 }], lowG: 0.55,
  surf: (x, z, d) => (d < 0 && z > 42 && z < 78 && Math.abs(x) < 11 ? SURF.BRIDGE : d < 0 && z > 88 && z < 104 && Math.abs(x) < 11 ? SURF.PATH : d < 0 && d > -2.2 ? SURF.SAND : null),
  path: [[0, 0], [3.5, 30], [5, 44], [5.5, 74], [1.5, 82], [-6, 90], [-6, 104], [0, 122], [92, 122], [92, 176], [94, 200], [92, 224], [33, 224], [-36, 213], [hole.x, hole.z]],
  cartPath: [[0, 12], [2.2, 20], [4.3, 30], [5, 44], [5.5, 72], [2, 81], [-5, 88], [-6, 104], [-2, 116], [8, 122], [84, 122], [92, 132], [92, 188], [92.5, 194], [96, 201], [96, 212], [86, 222], [60, 224], [33.5, 224], [-36, 213], [-40, 212.5]],
  aimNear: 24, seaY: SEA_Y, killY: -5, pitY: -9,
  ship: SHIP, skull: SKULL, cannon: CANNON, island: ISLAND, creek: CREEK, bridge: BRIDGE, ford: FORD, barrels, lagoon: LAGOON,
});

const rng = mulberry32(seed * 977);
const dry = (min, max, low = 0.4) => (x, z) => { const d = course.out(x, z); return d > min && d < max && course.maskAt(x, z) && course.heightAt(x, z) > low && !(Math.abs(x) < 18 && z > 36 && z < 86) && !(Math.abs(x - SKULL.x) < 20 && z > 168 && z < 212); };
scatter(course.props, rng, course.bounds, course.heightAt, { kind: 'palm', count: 74, pad: 6, s0: 0.95, s1: 1.5, ok: dry(4.5, 30) });
scatter(course.props, rng, course.bounds, course.heightAt, { kind: ['tree', 'bush', 'plant'], count: 90, pad: 3.6, s0: 0.9, s1: 1.5, ok: dry(8, 28, 2.4) });
scatter(course.props, rng, course.bounds, course.heightAt, { kind: ['rock', 'plant', 'grass'], count: 80, pad: 2.6, s0: 0.6, s1: 1.3, ok: dry(3.4, 32, -0.5) });
void within;
export default course;
