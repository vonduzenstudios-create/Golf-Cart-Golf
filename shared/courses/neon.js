// Neon Nebula: a long mini golf hole in orbit. Slip through two sliding laser gates to the first jump pad, bend your shot
// round a black hole, get past the turning bar and choose one of three wormholes: the middle one is the short cut, one
// is the long way over the launch ramp, and one spits you out where you came in. Two small moons circle the cup.
// Everything floats over nothing: leave the rails and you are lost in space (+1 stroke).
import { SURF } from '../constants.js';
import { smoothstep } from '../math.js';
import { obstacles, pipe, strip, puzzleHole, within, R } from './puzzle.js';

const o = obstacles();
const WELL = { x: 0, z: 116, r: 27, hole: 5, pull: 15 }; // the black hole's platform
const HUB = R(-23, 23, 161, 209);
const GREEN = { x: -26, z: 262, r: 25 };
const hole = { x: -30, z: 262 };
const Y = { tee: 0, well: 5, hub: 9, far: 5 };
const rampAt = (z) => 3.4 * smoothstep(203, 217, z) * (z < 218.5 ? 1 : 0);
function floor(x, z) {
  if (z < 74) return Y.tee;
  if (z < 150 && x < 40) return Y.well;
  if (z < 214 && x < 40) return Y.hub;
  return Y.far + (x > 40 ? rampAt(z) : 0);
}

// 1. Blockers beside the laser gates.
for (const s of [-1, 1]) o.wall(s * 11, 58, s * 5.4, 62, 'neonwall', { h: 2 });
// 3. A diamond in the hub that hides the middle wormhole from the landing spot.
o.decks.push({ kind: 'neonblock', x: 0, y: Y.hub + 1.3, z: 178, yaw: Math.PI / 4, pitch: 0, hx: 2.6, hy: 1.3, hz: 2.6, slick: true, bounce: 0.95 });
for (const x of [-7, 7]) o.wall(x, 197, x, 208.6, 'neonwall', { y: Y.hub, h: 2 });
// Each wormhole has a funnel, so a ball that just misses it does not get lost beside the mouth.
for (const x of [-15, 0, 15]) for (const s of [-1, 1]) { const w = Math.abs(x + s * 7.5) > 22 ? 8 : 7; o.wall(x + s * w, 201, x + s * 3, 207, 'neonwall', { y: Y.hub, h: 2 }); }
// 4. The long way: a chicane to reach the launch strip.
o.wall(45, 184, 57.5, 184, 'neonwall', { y: Y.far, h: 2 });
for (const [x, z] of [[34, 257], [34, 267]]) o.decks.push({ kind: 'neonblock', x, y: Y.far + 1.3, z, yaw: Math.PI / 4, pitch: 0, hx: 1.3, hy: 1.3, hz: 1.3, slick: true, bounce: 0.95 });

const laser = (z, dir, offset) => ({ id: 'laser', x: -dir * 5.5, y: 1.5, z, slide: { x: dir * 11, y: 0, z: 0 }, period: 5, offset, boxes: [{ x: 0, y: 0, z: 0, hx: 5, hy: 1.1, hz: 0.4 }] });
const movers = [
  laser(24, 1, 0.2), laser(42, -1, 0.2),
  { id: 'bar', x: 0, y: Y.hub + 1.5, z: 190, axis: { x: 0, y: 1, z: 0 }, spin: 0.8, phase: 0.2, boxes: [{ x: 0, y: 0, z: 0, hx: 9.5, hy: 1, hz: 0.5 }] },
  { id: 'moon', x: hole.x, y: Y.far + 1.9, z: hole.z, axis: { x: 0, y: 1, z: 0 }, spin: 0.75, phase: 0, boxes: [{ x: 9, y: 0, z: 0, r: 1.9 }] },
  { id: 'moon', x: hole.x, y: Y.far + 1.5, z: hole.z, axis: { x: 0, y: 1, z: 0 }, spin: -0.5, phase: 2, boxes: [{ x: 14.5, y: 0, z: 0, r: 1.5 }] },
];

// Gravity: near the black hole a rolling ball is drawn in, so a shot past it bends.
const push = (x, z) => {
  const dx = WELL.x - x, dz = WELL.z - z, d = Math.hypot(dx, dz);
  return d < WELL.pull && d > 1 ? { x: dx / d, z: dz / d, a: 5 + 9 * (1 - d / WELL.pull), max: 16 } : null;
};
const G = -Math.PI / 2;

export default puzzleHole({
  id: 'neon', name: 'Neon Nebula', par: 7, theme: 'space', music: 'sky', decor: 'neon',
  describe: 'Mini golf in orbit. Time the laser gates, bend a shot round the black hole and pick the right wormhole; the wrong one sends you back.',
  tee: { x: 0, z: 0 }, hole, floor, o, movers, push,
  lanes: [R(-11, 11, -21, 73), { x: WELL.x, z: WELL.z, r: WELL.r }, HUB, R(45, 67, 163, 219), R(45, 67, 233, 273), R(-11, 67, 251, 273), { ...GREEN }],
  corners: [{ x: 56, z: 262, nx: 1, nz: 1 }],
  pits: [{ x: WELL.x, z: WELL.z, r: WELL.hole }], greens: [GREEN],
  wallStyle: (x, z) => ({ kind: 'neon', plat: x > 34 ? 2 : z < 74 || z > 214 ? 0 : 1 }),
  // The launch strip fires a ball across the gap in the long way round; that end of the ramp has no wall.
  wallSkip: (x, z) => x > 46 && x < 66 && ((z > 217 && z < 221) || (z > 231 && z < 235)),
  leap: { x: 56, z: 214, to: { x: 56, z: 240 } },
  strips: [strip(46, 66, 194, 216, 0, 1, 80, 34)],
  pads: [{ x: 0, z: 66, r: 5, to: { x: 0, z: 95 }, T: 2 }, { x: 0, z: 137, r: 4.6, to: { x: 0, z: 167 }, T: 2 }], lowG: 0.42,
  pipes: [
    pipe(0, 206.5, 0, { x: 36, z: 262, yaw: G }, '#29f3ff'),
    pipe(15, 206.5, 0, { x: 56, z: 166, yaw: 0 }, '#9dff3a'),
    pipe(-15, 206.5, 0, { x: 0, z: 164, yaw: 0 }, '#ff3df2'),
  ],
  surf: (x, z, d) => (d > 1 ? SURF.ROCK : Math.abs(x) < 11 && z > -14 && z < 6 ? SURF.TEE : x > 44 && z > 194 && z < 218 ? SURF.PATH : within(WELL, x, z) && Math.hypot(x - WELL.x, z - WELL.z) < WELL.pull ? SURF.PATH : SURF.GREEN),
  landSurf: SURF.ROCK, pitY: -30, killY: -16,
  path: [[0, 0], [0, 66], [0, 95], [13, 112], [8, 128], [0, 137], [0, 167], [10, 180], [15, 206], [36, 262], [hole.x, hole.z]],
  cartPath: [[0, 14], [0, 40], [0, 66], [0, 95], [14, 104], [18, 116], [12, 130], [0, 137], [0, 167], [12, 176], [15, 190], [15, 206.5], [56, 166], [61, 184], [58, 194], [56, 216], [56, 236], [54, 254], [44, 262], [10, 262], [-12, 262]],
  aimNear: 30, well: WELL, hub: HUB,
});
