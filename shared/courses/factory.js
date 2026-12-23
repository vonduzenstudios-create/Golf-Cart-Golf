// Robot Factory: a mini golf hole down an assembly line. Pistons punch across the tee lane, a bank wall turns the
// ball onto two conveyor belts (one helps, one fights back), a second bank turns it past a spinning welding arm,
// and a robot goalkeeper paces in front of the raised green. The whole factory floor is in bounds, so a ball that
// hops a wall costs strokes, not a penalty; gates in the walls let carts out to it.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { clamp, smoothstep } from '../math.js';
import { boxKit, polyLen, funnel, BANK } from './boxkit.js';

const tee = { x: 0, z: 0 };
const hole = { x: 59, z: 143.5 };
const TOP = 3; // height of the green
const RAMP = { z0: 120, z1: 131 };

// The lane: down from the tee, across the belts, up to the green.
const A = { x0: -12, x1: 12, z0: -18, z1: 62 }, B = { x0: -12, x1: 72, z0: 62, z1: 92 }, C = { x0: 46, x1: 72, z0: 92, z1: 154 };
const inRect = (r, x, z) => x > r.x0 && x < r.x1 && z > r.z0 && z <= r.z1;
const rectDist = (r, x, z) => Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1));
const onLane = (x, z) => inRect(A, x, z) || inRect(B, x, z) || inRect(C, x, z);
const laneDist = (x, z) => Math.min(rectDist(A, x, z), rectDist(B, x, z), rectDist(C, x, z));

function heightAt(x, z) {
  const h = TOP * clamp((z - RAMP.z0) / (RAMP.z1 - RAMP.z0), 0, 1);
  if (h === 0) return 0;
  return h * (1 - smoothstep(1, 12, rectDist(C, x, z))) + (inRect(C, x, z) ? funnel(hole, x, z, 0.6, 9.5) : 0);
}

// Conveyor belts. The near one runs with you, the far one runs back towards the corner.
const belts = [
  { x0: 4, x1: 47, z0: 62.6, z1: 76.4, dir: [1, 0], speed: 7, a: 20, max: 9 },
  { x0: 12, x1: 45, z0: 77.6, z1: 91.4, dir: [-1, 0], speed: 6, a: 13, max: 7 },
];
const beltAt = (x, z) => belts.find((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1);
const belt = (x, z) => { const b = beltAt(x, z); return b ? { x: b.dir[0] * b.speed, z: b.dir[1] * b.speed } : null; };
const ballPush = (x, z) => { const b = beltAt(x, z); return b ? { x: b.dir[0], z: b.dir[1], a: b.a, max: b.max } : null; };

function surfaceAt(x, z) {
  if (!onLane(x, z)) return laneDist(x, z) < 4 ? SURF.PATH : SURF.ROCK;
  if (Math.abs(x) < 10 && z < 8) return SURF.TEE;
  if (inRect(C, x, z) && z > 132) return SURF.GREEN;
  if (inRect(C, x, z) && z > RAMP.z0) return SURF.BRIDGE;
  return SURF.FAIRWAY;
}

const bounds = { minX: -46, maxX: 108, minZ: -44, maxZ: 186 };
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ;

// ------------------------------------------------------------------ walls
const { decks, wall, box } = boxKit();
const GATE = [[36, 43]];
wall(-12, -18, 12, -18);
wall(12, -18, 12, 62, { gaps: GATE });
wall(-12, -18, -12, 92, { gaps: GATE });
wall(12, 62, 72, 62, { gaps: [[20, 27]] });
wall(-12, 92, 46, 92);
wall(72, 62, 72, RAMP.z0);
wall(46, 92, 46, RAMP.z0, { gaps: [[3, 10]] });
for (const x of [46, 72]) {
  wall(x, RAMP.z0, x, RAMP.z1, { y0: 0, y1: TOP });
  wall(x, RAMP.z1, x, C.z1, { y0: TOP });
}
wall(46, C.z1, 72, C.z1, { y0: TOP, h: 3.6 });
// Bank walls: aim at them to turn the corners.
wall(-12, 72, 8, 92, BANK);
wall(54, 62, 72, 80, BANK);
wall(14, 77, 44, 77, { kind: 'divider', h: 1.5, t: 0.8 });
// The factory's outer walls.
const W = { h: 15, t: 1.5 };
const bx = (bounds.minX + bounds.maxX) / 2, bz = (bounds.minZ + bounds.maxZ) / 2;
for (const x of [bounds.minX + 1, bounds.maxX - 1]) box(x, W.h / 2, bz, W.t / 2, W.h / 2, (bounds.maxZ - bounds.minZ) / 2, 'hall');
for (const z of [bounds.minZ + 1, bounds.maxZ - 1]) box(bx, W.h / 2, z, (bounds.maxX - bounds.minX) / 2, W.h / 2, W.t / 2, 'hall');

// Tall presses fill the space between the legs of the lane, so a big hit cannot just fly over the corners.
const presses = [{ x0: 26, x1: 44, z0: 6, z1: 56, h: 17 }, { x0: 0, x1: 40, z0: 99, z1: 152, h: 17 }];
for (const p of presses) box((p.x0 + p.x1) / 2, p.h / 2, (p.z0 + p.z1) / 2, (p.x1 - p.x0) / 2, p.h / 2, (p.z1 - p.z0) / 2, 'press');
// Off-duty robots stand about the floor.
const bots = [[-32, 22, 0.9, 1.25], [-32, 74, 1.8, 1.4], [-26, 128, 2.2, 1.6], [92, 34, -1.2, 1.4], [92, 104, -1.6, 1.6]].map(([x, z, yaw, s]) => ({ x, z, yaw, s }));
for (const b of bots) box(b.x, 4 * b.s, b.z, 2 * b.s, 4 * b.s, 1.6 * b.s, 'bot', b.yaw);

// ------------------------------------------------------------------ machines
const movers = [];
// Pistons shoot out of housings on alternate sides and reach just past the middle of the lane.
[[30, 1, 0], [40, -1, 0.34], [50, 1, 0.67]].forEach(([z, side, offset], i) => {
  movers.push({ id: 'piston' + i, part: 'piston', side, x: side * 18.4, y: 1.7, z, slide: { x: -side * 12.6, y: 0, z: 0 }, period: 3.6, offset, piston: true, boxes: [{ x: 0, y: 0, z: 0, hx: 5.6, hy: 1.4, hz: 1.9 }] });
  box(side * 19, 2.6, z, 6, 2.6, 3, 'housing');
});
// The welding arm spins low over the lane with room to slip past at the tips.
const ARM = { x: 59, z: 105, len: 8.4 };
movers.push({ id: 'arm', part: 'arm', x: ARM.x, y: 1.5, z: ARM.z, axis: { x: 0, y: 1, z: 0 }, spin: 1.05, len: ARM.len, boxes: [{ x: 0, y: 0, z: 0, hx: ARM.len, hy: 0.9, hz: 0.7 }] });
box(ARM.x, 1.5, ARM.z, 1.5, 1.5, 1.5, 'hub');
// The goalkeeper robot slides from side to side at the mouth of the green.
movers.push({ id: 'keeper', part: 'keeper', x: 53, y: TOP + 2.2, z: 134, slide: { x: 12, y: 0, z: 0 }, period: 4.6, boxes: [{ x: 0, y: 0, z: 0, hx: 2, hy: 2.2, hz: 0.9 }] });

const path = [[0, -10], [0, 76], [59, 76], [59, 143.5]];
const cartPath = [[0, 20], [0, 56], [7, 69], [16, 70], [44, 70], [53, 76], [52, 90], [48.8, 98], [48.8, 112], [56, 122], [57, 138]];
const look = {
  sky: ['#7f9fcf', '#f0c49c', '#ffe8bd'], fog: ['#c79a78', 150, 620], sun: '#ffe2b8', sunDir: [-0.45, 0.8, -0.35], hemi: ['#ffeeda', '#59657a', 1.15], sunI: 2.0,
  cliff: '#4a5568', clouds: { n: 12, y: [80, 130], color: '#8d7f80' }, sea: true,
  surf: { [SURF.ROCK]: '#69748a', [SURF.PATH]: '#566076', [SURF.FAIRWAY]: '#3f9fb0', [SURF.GREEN]: '#62d08c', [SURF.TEE]: '#e8b23a', [SURF.BRIDGE]: '#4d8fa8' },
  flag: '#ff5a2e', swatch: 'linear-gradient(#c98f62 40%, #ffc531 40% 50%, #3f9fb0 50% 80%, #566076 80%)',
};

export default {
  id: 'factory', name: 'Robot Factory', par: 4, theme: 'factory', music: 'green', look, decor: 'factory',
  describe: 'Dodge the pistons, bank onto the right conveyor belt, slip past the welding arm and beat the robot goalkeeper.',
  length: Math.round(polyLen(path) - 10), bounds, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) },
  killY: -30, waterY: null, waters: [], ponds: [], lakes: [], path, cartPath,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, inWater: () => false,
  props: [], decks, movers, belts, belt, ballPush, arm: ARM, presses, bots, onLane,
};
