// Haunted Manor: a long putt-putt hole by moonlight. Weave through the graves, where a slab that slides over the crypt door
// hides a secret passage, round the open graves and into the pumpkin patch, over the swamp bridge past the ghosts, then
// up the steps and through the manor's rooms: a revolving bookcase, swinging axes and a fireplace that leads somewhere.
import { SURF } from '../constants.js';
import { fbm, mulberry32, smoothstep } from '../math.js';
import { scatter } from './wild.js';
import { obstacles, pipe, puzzleHole, R } from './puzzle.js';

const seed = 66;
const FLOOR = 4; // the manor's floor
const o = obstacles();
const props = [];

// 1. The graveyard. Headstones to weave between, and the crypt with its door facing the tee.
const graves = [[-7, 19, 0.2, 0], [6.5, 22, -0.15, 1], [-6.5, 56, -0.1, 2], [7.5, 55, 0.2, 0]];
for (const [x, z, yaw, v] of graves) o.decks.push({ x, y: 1.4, z, yaw, pitch: 0, hx: 1.7, hy: 1.7, hz: 0.5, kind: 'grave', v, slick: true, bounce: 0.7 });
const CRYPT = { x: 0, z0: 36, z1: 45, hw: 4.2, h: 6 };
o.box(-CRYPT.hw, CRYPT.hw, 0, CRYPT.h, CRYPT.z0, CRYPT.z1, 'crypt');
// Two open graves: fall in and you are a lost soul.
const pits = [R(-8, -2, 64, 72, { grave: true }), R(2, 8, 74, 82, { grave: true })];

// 2. The pumpkin patch: springy jack-o'-lanterns.
const pumpkins = [[-24, 88], [-24, 100], [-34, 94], [-43, 87.5], [-43, 100.5]];
const posts = pumpkins.map(([x, z], i) => ({ x, y: 0, z, r: 2, h: 3, kick: 13, v: i }));

// 3. The swamp and its bridge.
const SWAMP = R(-70, -56, 80, 108, { keep: [R(-72, -54, 89, 97)] });
pits.push(SWAMP);

// 4. The manor. Three rooms, open to the sky where the roof has fallen in.
const M = { x: -94, x0: -115, x1: -73, z0: 124, a: 152, b: 184, z1: 212, h: 9 };
const inner = (x0, z0, x1, z1) => o.wall(x0, z0, x1, z1, 'panel', { y: FLOOR, h: 5, t: 1 });
// Library: the way on is at either side, or through the revolving bookcase in the middle.
inner(M.x0, M.a, -109, M.a); inner(-102, M.a, -98.6, M.a); inner(-89.4, M.a, -86, M.a); inner(-79, M.a, M.x1, M.a);
// Gallery: the right-hand room (-x) is a dead end with the fireplace in it, the middle is guarded by axes, the left has the dining table.
inner(-101, M.a, -101, M.b); inner(-87, M.a, -87, M.b);
inner(M.x0, M.b, -98, M.b); inner(-90, M.b, -84, M.b); inner(-76, M.b, M.x1, M.b);
o.box(-82.5, -77.5, FLOOR, FLOOR + 2.6, 164, 172, 'table');
// Ballroom: pillars.
for (const x of [-104, -84]) for (const z of [191, 204]) o.post(x, z, 1.1, FLOOR, 7, 'pillar', { bounce: 0.8 });

// 5. The cemetery wall behind the house: an iron fence round the cup with three ways in.
const hole = { x: 2, z: 239 };
const FENCE = { r: 11 };
for (let k = 0; k < 24; k++) {
  if (k % 8 === 3 || k % 8 === 4) continue;
  const a0 = (k / 24) * Math.PI * 2, a1 = ((k + 1) / 24) * Math.PI * 2, p = (a) => [hole.x + Math.cos(a) * FENCE.r, hole.z + Math.sin(a) * FENCE.r];
  o.wall(...p(a0), ...p(a1), 'ironfence', { t: 0.6, h: 2.4 });
}
const hedges = [[-52, 228, -52, 240.5], [-36, 250, -36, 237.5]];
for (const h of hedges) o.wall(...h, 'hedge', { t: 2, h: 3.4 });

const ghost = (x, z, dx, dz, offset) => ({ id: 'ghost', x, y: 1.9, z, slide: { x: dx, y: 0, z: dz }, period: 5, offset, boxes: [{ x: 0, y: 0, z: 0, r: 1.8 }] });
const axe = (z, offset) => ({ id: 'axe', x: M.x, y: FLOOR + 12, z, axis: { x: 0, y: 0, z: 1 }, swing: 0.62, period: 3.8, offset, boxes: [{ x: 0, y: -9.6, z: 0, hx: 1.7, hy: 1.5, hz: 0.35 }] });
const movers = [
  { id: 'slab', x: 0, y: 2, z: CRYPT.z0 - 4.6, slide: { x: 5.4, y: 0, z: 0 }, period: 6, piston: true, offset: 0.3, boxes: [{ x: 0, y: 0, z: 0, hx: 2.6, hy: 2, hz: 0.35 }] },
  ghost(-60, 84, 0, 18, 0), ghost(-66, 102, 0, -18, 0.2),
  { id: 'bookcase', x: M.x, y: FLOOR + 2.4, z: M.a, axis: { x: 0, y: 1, z: 0 }, spin: 0.7, phase: 0, boxes: [{ x: 0, y: 0, z: 0, hx: 4.2, hy: 2.3, hz: 0.7 }] },
  axe(162, 0), axe(174, 0.5),
  { id: 'dancers', x: M.x, y: FLOOR + 1.7, z: 198, axis: { x: 0, y: 1, z: 0 }, spin: 0.8, phase: 0, boxes: [0, 1, 2].map((k) => ({ x: Math.cos(k * 2.094) * 5.4, y: 0, z: Math.sin(k * 2.094) * 5.4, r: 1.5 })) },
  ghost(-20, 231, 0, 16, 0.5),
];

const inManor = (x, z) => x > M.x0 - 6 && x < M.x1 + 6 && z > M.z0 - 1 && z < M.z1 + 1;
const floor = (x, z) => (x < M.x1 + 12 ? FLOOR * smoothstep(110, 122, z) * (1 - smoothstep(M.z1 + 1, M.z1 + 13, z)) : 0);
const land = (x, z, d) => floor(x, z) * (1 - smoothstep(4, 16, d)) + 0.9 + fbm(x / 14, z / 14, seed + 4) * 2.4 * smoothstep(3, 10, d) + smoothstep(14, 34, d) * 5 + Math.max(0, d - 30) ** 2 * 0.09;

const course = puzzleHole({
  id: 'haunted', name: 'Haunted Manor', par: 8, theme: 'haunted', music: 'haunted', decor: 'haunted',
  describe: 'Graveyard, pumpkin patch, swamp bridge and a manor full of moving parts. Look for the two secret passages: one in the crypt, one in the fireplace.',
  tee: { x: 0, z: 0 }, hole, o, movers, posts, pits, floor, land, props,
  landSurf: (x, z, d) => (d < 3 ? SURF.PATH : SURF.ROUGH),
  lanes: [R(-11, 11, -21, 105), R(-105, 11, 83, 105), R(-105, -83, 83, 125), R(M.x0, M.x1, M.z0 - 1, M.z1 + 1), R(-105, -83, 211, 250), R(-105, 2, 228, 250), { x: hole.x, z: hole.z, r: 20 }],
  corners: [{ x: 0, z: 94, nx: 1, nz: 1 }, { x: -94, z: 94, nx: -1, nz: -1 }, { x: -94, z: 239, nx: -1, nz: 1 }],
  greens: [{ x: hole.x, z: hole.z, r: 23 }],
  // The manor's own walls are drawn as the house.
  wallStyle: (x, z) => (inManor(x, z) ? { kind: 'manorwall', h: M.h } : null),
  pipes: [
    pipe(0, CRYPT.z0 - 1.9, 0, { x: -73, z: 94, yaw: -Math.PI / 2 }, '#6b3fd0', { crypt: true }),
    pipe(-108, M.b - 2.6, 0, { x: -84, z: 239, yaw: Math.PI / 2 }, '#ff8a1c', { fire: true }),
  ],
  surf: (x, z, d) => (d < 1 && x < M.x1 + 2 && z > 110 && z < M.z1 + 12 ? SURF.BRIDGE : d < 1 && x > -72 && x < -54 && z < 108 ? SURF.BRIDGE : null),
  path: [[0, 0], [7, 32], [7, 48], [0, 60], [4, 70], [-5, 78], [0, 94], [-30, 93], [-50, 93], [-94, 94], [-94, 124], [-105.5, 152], [-94, 212], [-94, 239], [-52, 246], [-36, 233], [-20, 239], [hole.x, hole.z]],
  cartPath: [[0, 12], [1, 22], [7.5, 32], [7.6, 47], [0, 56], [2, 70], [-3, 76], [-3, 84], [-10, 94], [-24, 94], [-34, 89], [-42, 94], [-74, 93], [-88, 96], [-94, 106], [-94, 134], [-84, 146], [-82.5, 153], [-85, 163], [-85, 174], [-80, 185], [-79, 198], [-88, 209], [-94, 218], [-94, 230], [-86, 239], [-60, 245], [-52, 245.5], [-44, 239], [-36, 233], [-26, 237], [-12, 239]],
  aimNear: 20, killY: -3.5, pitY: -14, manor: M, crypt: CRYPT, swamp: SWAMP, fence: FENCE, hedges, graves, pumpkins,
});

const rng = mulberry32(seed * 977);
const ok = (min, max) => (x, z) => { const d = course.out(x, z); return d > min && d < max && course.maskAt(x, z) && !(inManor(x, z)) && !(x < M.x1 + 10 && z > M.z0 - 10 && z < M.z1 + 10 && d < 12); };
const put = (kind, count, pad, s0, s1, min, max, y = 0) => scatter(course.props, rng, course.bounds, course.heightAt, { kind, count, pad, s0, s1, y, ok: ok(min, max) });
put('grave', 70, 4.5, 0.6, 1, 3.6, 20); put('deadtree', 56, 8, 1, 1.9, 6, 40); put('pumpkin', 30, 5, 0.35, 0.8, 3.6, 24); put('rock', 14, 8, 0.7, 1.4, 6, 36); put('grass', 90, 2.4, 0.7, 1.2, 3.4, 30);
// Lamps on the bends, so there are warm pools of light along the way.
for (const [x, z] of [[13.6, 4], [-13.6, 60], [13.6, 106], [-52, 107.6], [-108, 82], [-71, 122], [-108, 250.5], [-50, 225.4]]) props.push({ kind: 'lamp', x, z, y: course.heightAt(x, z), s: 1, rot: 0, v: 0 });
export default course;
