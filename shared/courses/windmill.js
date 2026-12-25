// Windmill Wharf: putt-putt on a fishing pier, cart sized. Thread the crab crates and the windmill's sails, bank off the
// harbour wall, slip past the crane's swinging container and over the narrow boardwalk. Then choose the loop-the-loop or
// the boat shed, time the lighthouse's turning arm and either find the harbour pipe or walk the ball round to the green.
import { SURF } from '../constants.js';
import { mulberry32, qFromAxisAngle, qMul } from '../math.js';
import { obstacles, pipe, strip, puzzleHole, R } from './puzzle.js';

const SEA_Y = -5;
const o = obstacles();

// 1. Crab crates: two staggered half walls, so the straight line down the lane is shut.
o.wall(-11, 26, 0.5, 26, 'crates'); o.wall(11, 44, -0.5, 44, 'crates');

// 2. The windmill: a tunnel through its base, swept by the sails.
const MILL = { z0: 68, z1: 82, hw: 15, tunnelHW: 4.6, tunnelH: 7.6, top: 20 };
o.box(MILL.tunnelHW, MILL.hw, 0, MILL.top, MILL.z0, MILL.z1, 'mill');
o.box(-MILL.hw, -MILL.tunnelHW, 0, MILL.top, MILL.z0, MILL.z1, 'mill');
o.box(-MILL.tunnelHW, MILL.tunnelHW, MILL.tunnelH, MILL.top, MILL.z0, MILL.z1, 'mill');
const SAIL = { len: 14.2, inner: 1.2, w: 3.4, t: 0.7 };
const sailBoxes = [0, 1, 2, 3].map((k) => {
  const a = (k * Math.PI) / 2, rc = (SAIL.inner + SAIL.len) / 2;
  return { x: -Math.sin(a) * rc, y: Math.cos(a) * rc, z: 0, hx: SAIL.w / 2, hy: (SAIL.len - SAIL.inner) / 2, hz: SAIL.t / 2, q: qFromAxisAngle({ x: 0, y: 0, z: 1 }, a) };
});

// 3. The crane: a wall with two openings and a container that shuttles between them, always shutting one.
const CRANE = { x: 38, a: 92.5, b: 103.5 };
for (const [z0, z1] of [[87, 88.6], [96.4, 99.6], [107.4, 109]]) o.box(CRANE.x - 1, CRANE.x + 1, 0, 3.2, z0, z1, 'dock');

// 4. A gap in the pier with one boardwalk across the middle.
const GAP = R(54, 64, 86, 110, { keep: [R(52, 66, 94, 102)] });

// 5. The fork: loop-the-loop on the left (+x), boat shed on the right. X0, Z0 place the old wharf's fork here.
const X0 = 80, DIV = { z0: 143, z1: 219 };
o.wall(X0, DIV.z0, X0, DIV.z1, 'brick', { t: 1.6 });
o.wall(X0, DIV.z0 - 6, X0 + 3.2, DIV.z0 + 1, 'brick', { t: 0.9 }); o.wall(X0, DIV.z0 - 6, X0 - 3.2, DIV.z0 + 1, 'brick', { t: 0.9 });
const LOOP = { z: 181, R: 6.5, x0: X0 + 8, x1: X0 + 15, w: 5.2, n: 48, t: 0.5 };
// Sideways shift happens only while the track is high overhead, so neither lane is blocked at ball height.
const loopX = (a) => LOOP.x0 + (LOOP.x1 - LOOP.x0) * Math.min(1, Math.max(0, (a - 0.4 * Math.PI) / (1.2 * Math.PI)));
for (let i = 0; i < LOOP.n; i++) {
  const a0 = (i / LOOP.n) * Math.PI * 2, a1 = ((i + 1) / LOOP.n) * Math.PI * 2, am = (a0 + a1) / 2;
  const r = LOOP.R + LOOP.t / 2, x = (loopX(a0) + loopX(a1)) / 2, dx = loopX(a1) - loopX(a0);
  const chord = 2 * r * Math.sin((a1 - a0) / 2), skew = Math.atan2(dx, chord);
  // Each piece is pitched to follow the circle, then turned about its own normal to follow the sideways drift.
  const q = qMul(qFromAxisAngle({ x: 1, y: 0, z: 0 }, -am), qFromAxisAngle({ x: 0, y: 1, z: 0 }, skew)), segLen = Math.hypot(chord, dx);
  o.decks.push({ x, y: LOOP.R - r * Math.cos(am), z: LOOP.z + r * Math.sin(am), yaw: 0, pitch: -am, q, hx: LOOP.w / 2, hy: LOOP.t / 2, hz: segLen / 2 + 0.1, kind: 'loop' });
  for (const side of [-1, 1]) {
    const rr = LOOP.R - 0.6, off = side * (LOOP.w / 2 + 0.2) / Math.cos(skew);
    o.decks.push({ x: x + off, y: LOOP.R - rr * Math.cos(am), z: LOOP.z + rr * Math.sin(am), yaw: 0, pitch: -am, q, hx: 0.2, hy: 0.6, hz: segLen / 2 + 0.1, kind: 'looprail', slick: true, bounce: 0 });
  }
}
// A funnel feeds the left lane into the loop's narrow track.
o.wall(X0 + 1.6, 157, LOOP.x0 - LOOP.w / 2 - 0.5, 176, 'brick', { bounce: 0.4 }); o.wall(X0 + 25.4, 153, LOOP.x0 + LOOP.w / 2 + 0.5, 176, 'brick', { bounce: 0.4 });
for (const s of [-1, 1]) o.wall(LOOP.x0 + s * (LOOP.w / 2 + 0.5), 176, LOOP.x0 + s * (LOOP.w / 2 + 0.5), 181.5, 'brick', { h: 1.6, t: 0.6 });
// The boat shed: a covered way with two boat hulls to weave between.
const SHED = { x0: X0 - 21, x1: X0 - 5, z0: 157, z1: 203, h: 8 };
for (const z of [SHED.z0, SHED.z1]) {
  o.box(X0 - 27, SHED.x0, 0, SHED.h + 1, z - 0.6, z + 0.6, 'portal'); o.box(SHED.x1, X0 - 0.8, 0, SHED.h + 1, z - 0.6, z + 0.6, 'portal');
}
for (const x of [SHED.x0 - 0.4, SHED.x1 + 0.4]) o.box(x - 0.4, x + 0.4, 0, SHED.h, SHED.z0, SHED.z1, 'shedwall');
const boats = [{ x: SHED.x0 + 4, z: 171, yaw: 0.5 }, { x: SHED.x1 - 4, z: 189, yaw: -0.5 }];
for (const b of boats) o.decks.push({ x: b.x, y: 1.4, z: b.z, yaw: b.yaw, pitch: 0, hx: 1.7, hy: 1.7, hz: 5, kind: 'boat', slick: true, bounce: 0.7 });

// 6. The lighthouse: a tower in the middle of the last long lane with an arm that sweeps round it.
const LIGHT = { x: 34, z: 238, r: 3 };
o.post(LIGHT.x, LIGHT.z, LIGHT.r, 0, 24, 'lighthouse', { bounce: 0.8 });

// 7. The green, with two moorings guarding the cup.
o.post(-7, 187, 1.4, 0, 3, 'mooring', { bounce: 0.9 }); o.post(7, 187, 1.4, 0, 3, 'mooring', { bounce: 0.9 });
o.wall(-5, 160, 5, 160, 'brick');

const movers = [
  { id: 'sails', x: 0, y: 15.3, z: MILL.z0 - 1.4, axis: { x: 0, y: 0, z: 1 }, spin: -0.42, phase: 0.3, boxes: sailBoxes, sail: SAIL },
  { id: 'container', x: CRANE.x, y: 2.1, z: CRANE.a, slide: { x: 0, y: 0, z: CRANE.b - CRANE.a }, period: 8, offset: 0.1, boxes: [{ x: 0, y: 0, z: 0, hx: 1.6, hy: 2, hz: 4.1 }] },
  { id: 'arm', x: LIGHT.x, y: 1.9, z: LIGHT.z, axis: { x: 0, y: 1, z: 0 }, spin: 0.9, phase: 0.4, boxes: [{ x: 6.2, y: 0, z: 0, hx: 4.1, hy: 1.1, hz: 0.5 }] },
];

const rng = mulberry32(4242);
const islets = [[-62, 40, 13], [58, 10, 10], [140, 120, 15], [-66, 170, 12], [142, 270, 11], [-40, 300, 14], [-90, 90, 9], [40, 52, 8], [44, 150, 9]].map(([x, z, r]) => ({ x, z, r }));
const props = [];
for (const I of islets) {
  const n = 2 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2, rr = rng() * I.r * 0.45;
    props.push({ kind: 'palm', x: I.x + Math.cos(a) * rr, z: I.z + Math.sin(a) * rr, y: SEA_Y + 1.6, s: 0.9 + rng() * 0.4, rot: rng() * Math.PI * 2, v: Math.floor(rng() * 1000) });
  }
  props.push({ kind: 'rock', x: I.x + I.r * 0.5, z: I.z - I.r * 0.3, y: SEA_Y + 1.2, s: 0.8 + rng() * 0.5, rot: rng() * 6, v: Math.floor(rng() * 1000) });
}

const hole = { x: 0, z: 172 };
export default puzzleHole({
  id: 'windmill', name: 'Windmill Wharf', par: 8, theme: 'putt', music: 'green', decor: 'windmill',
  describe: 'A long putt-putt pier. Time the windmill and the crane, take the loop or the boat shed, dodge the lighthouse arm and find the harbour pipe to the green.',
  tee: { x: 0, z: 0 }, hole,
  lanes: [R(-11, 11, -21, 109), R(-11, 91, 87, 109), R(69, 91, 87, 125), R(53, 107, 123, 229), R(-11, 91, 227, 249), R(-11, 11, 193, 249), R(-21, 21, 151, 199)],
  corners: [{ x: 0, z: 98, nx: -1, nz: 1 }, { x: 80, z: 98, nx: 1, nz: -1 }],
  pits: [GAP], greens: [R(-21, 21, 151, 199)], o, movers, props, boats,
  // The harbour pipe is in the end wall, straight down the middle. The one beside it goes back to the lighthouse.
  pipes: [
    pipe(-8.6, 238, -Math.PI / 2, { x: 0, z: 214, yaw: Math.PI }, '#ffd23f'),
    pipe(-8.6, 245, -Math.PI / 2, { x: 84, z: 238, yaw: -Math.PI / 2 }, '#e04a3a'),
  ],
  strips: [strip(LOOP.x0 - 2.4, LOOP.x0 + 2.4, 163, 180, 0, 1, 90, 42)],
  surf: (x, z, d) => (d > 0.1 ? SURF.PATH : null), landSurf: SURF.PATH, pitY: SEA_Y - 9, killY: SEA_Y - 2.5,
  path: [[0, 0], [5.5, 26], [-5.5, 44], [0, 62], [0, 98], [38, 103.5], [48, 98], [80, 98], [80, 128], [67, 146], [67, 158], [70, 171], [64, 189], [67, 206], [72, 238], [34, 244.5], [18, 238], [4, 236], [0, 222], [0, 187], [0, 172]],
  cartPath: [[0, 14], [5.5, 26], [-5.5, 44], [0, 58], [0, 92], [10, 98], [28, 101], [38, 103.5], [50, 98], [72, 98], [80, 108], [80, 128], [67, 144], [67, 158], [71, 171], [63, 189], [67, 206], [72, 230], [62, 238], [46, 243], [34, 245.5], [22, 243], [8, 238], [0, 228], [0, 200], [0, 184]],
  seaY: SEA_Y, islets, mill: MILL, crane: CRANE, loop: LOOP, shed: SHED, light: LIGHT, divider: DIV,
});
