// Rooftop City: four rooftops stepping down a city block at dusk, with nothing but the street between them. Ram the
// ball off the kicker and it sails over the gap; hit it too softly and it drops to the traffic (out of bounds).
// Scaffold bridges get the carts across. A roof fan on the second building blows a ball, or a cart, straight to the
// helipad, and a crane swings its wrecking ball across the last gap.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { clamp, smoothstep } from '../math.js';
import { boxKit, polyLen, funnel, BANK } from './boxkit.js';

const tee = { x: 0, z: 0 };
const hole = { x: -62, z: 146 };
const roofs = [
  { x0: -13, x1: 13, z0: -20, z1: 44, y: 0 },
  { x0: -34, x1: 14, z0: 56, z1: 100, y: -4 },
  { x0: -80, x1: -46, z0: 60, z1: 108, y: -8 },
];
const PAD = { x: -62, z: 140, r: 20, y: -12 };
// Scaffold bridges: a rectangle that slopes along one axis from y0 to y1.
const bridges = [
  { x0: 4, x1: 12, z0: 43, z1: 57, axis: 'z', a: 44, b: 56, y0: 0, y1: -4 },
  { x0: -47, x1: -33, z0: 62, z1: 70, axis: 'x', a: -34, b: -46, y0: -4, y1: -8 },
  { x0: -78, x1: -70, z0: 107, z1: 126, axis: 'z', a: 108, b: 121, y0: -8, y1: -12 },
];
const inBox = (r, x, z) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
const boxDist = (r, x, z) => Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1));
const padDist = (x, z) => Math.max(0, Math.hypot(x - PAD.x, z - PAD.z) - PAD.r);
const maskAt = (x, z) => roofs.some((r) => inBox(r, x, z)) || padDist(x, z) <= 0 || bridges.some((b) => inBox(b, x, z));

const bridgeY = (b, x, z) => b.y0 + (b.y1 - b.y0) * clamp(((b.axis === 'z' ? z : x) - b.a) / (b.b - b.a), 0, 1);
// The first roof ends in a kicker ramp beside the bridge.
const kicker = (x, z) => 1.7 * smoothstep(33, 43.5, z) * (1 - smoothstep(0.5, 3.4, x));
function heightAt(x, z) {
  const roofY = (i) => roofs[i].y + (i === 0 ? kicker(x, z) : 0);
  for (let i = 0; i < roofs.length; i++) if (inBox(roofs[i], x, z)) return roofY(i);
  if (padDist(x, z) <= 0) return PAD.y + funnel(hole, x, z, 0.6, 11);
  for (const b of bridges) if (inBox(b, x, z)) return bridgeY(b, x, z);
  let best = padDist(x, z), y = PAD.y;
  roofs.forEach((r, i) => { const d = boxDist(r, x, z); if (d < best) { best = d; y = roofY(i); } });
  return y;
}
// Artificial turf inside a gravel border, snapped to the 2 m terrain grid so its edges come out straight.
const up = (v) => Math.ceil((v + 1) / 2) * 2, down = (v) => Math.floor((v - 1) / 2) * 2;
const turf = roofs.map((r) => ({ x0: up(r.x0), x1: down(r.x1), z0: up(r.z0), z1: down(r.z1) }));
function surfaceAt(x, z) {
  if (padDist(x, z) <= 0) return SURF.GREEN;
  if (roofs.some((r) => inBox(r, x, z))) return Math.abs(x) < 10 && z < 8 ? SURF.TEE : turf.some((r) => inBox(r, x, z)) ? SURF.FAIRWAY : SURF.PATH;
  return bridges.some((b) => inBox(b, x, z)) ? SURF.BRIDGE : SURF.ROCK;
}

// ------------------------------------------------------------------ parapets, rooftop clutter and the buildings
const { decks, wall, ring, box, post } = boxKit();
const P = { kind: 'parapet', h: 1.9, t: 0.9 };
const [R0, R1, R2] = roofs;
wall(-12.5, -19.5, 12.5, -19.5, P); wall(12.5, -19.5, 12.5, 43.5, P); wall(-12.5, -19.5, -12.5, 43.5, P);
// Second roof: open on the near side to land on, and on the right where the ball leaves.
wall(13.5, 56.5, 13.5, 99.5, { ...P, y0: R1.y }); wall(-33.5, 99.5, 13.5, 99.5, { ...P, y0: R1.y, h: 2.6 });
wall(-7, 99.5, 13.5, 79, { ...BANK, y0: R1.y, h: 2.4 });
wall(-33.5, 56.5, -33.5, 61.5, { ...P, y0: R1.y }); wall(-33.5, 90, -33.5, 99.5, { ...P, y0: R1.y });
// Third roof: open on the side it is reached from, and at the front for the last jump.
wall(-79.5, 60.5, -46.5, 60.5, { ...P, y0: R2.y }); wall(-79.5, 60.5, -79.5, 107.5, { ...P, y0: R2.y, h: 2.6 });
wall(-79.5, 80.5, -59.5, 60.5, { ...BANK, y0: R2.y, h: 2.4 });
wall(-46.5, 94, -46.5, 107.5, { ...P, y0: R2.y });
wall(-69.6, 107.5, -67.5, 107.5, { ...P, y0: R2.y });
ring(PAD.x, PAD.z, PAD.r - 0.6, { n: 48, y: PAD.y, kind: 'parapet', h: 1.9, skip: (a) => Math.sin(a) < -0.56 });
// Bridge handrails.
for (const x of [4.2, 11.8]) wall(x, 44.5, x, 55.5, { kind: 'handrail', h: 1.2, t: 0.3, y0: 0, y1: -4 });
for (const z of [62.2, 69.8]) wall(-34.5, z, -45.5, z, { kind: 'handrail', h: 1.2, t: 0.3, y0: -4, y1: -8 });
for (const x of [-77.8, -70.2]) wall(x, 108.5, x, 121, { kind: 'handrail', h: 1.2, t: 0.3, y0: -8, y1: -12 });
// Water tower legs, air conditioners and a stairwell to steer round.
const TOWER = { x: -14, z: 80, y: R1.y, r: 2.5 };
post(TOWER.x, TOWER.z, TOWER.r, 9, 'tower', TOWER.y);
const acs = [[-5, 23, 0, 0.2], [6, 14, 0, -0.1], [-24, 80, R1.y, 0.4], [2, 72, R1.y, 0], [-55, 92, R2.y, 0.3], [-70, 97, R2.y, 0]].map(([x, z, y, yaw]) => ({ x, z, y, yaw }));
for (const a of acs) box(a.x, a.y + 1.3, a.z, 1.7, 1.3, 1.4, 'ac', a.yaw);
// The buildings themselves: a ball that falls short bounces off the wall on its way down.
const DEPTH = 45;
for (const r of roofs) box((r.x0 + r.x1) / 2, r.y - DEPTH / 2 - 0.5, (r.z0 + r.z1) / 2, (r.x1 - r.x0) / 2, DEPTH / 2, (r.z1 - r.z0) / 2, 'tower-block');
post(PAD.x, PAD.z, PAD.r - 0.3, DEPTH, 'tower-block', PAD.y - DEPTH - 0.8);

// ------------------------------------------------------------------ the roof fan and the crane
const pads = [{ x: -26.5, z: 93, r: 3.4, y: R1.y, to: { x: -60, z: 131, y: PAD.y }, T: 2.3 }];
const CRANE = { x: -58, y: 13, z: 114, len: 21.4, r: 2.1 };
const movers = [{
  id: 'wrecker', part: 'wrecker', x: CRANE.x, y: CRANE.y, z: CRANE.z, axis: { x: 0, y: 0, z: 1 }, swing: 0.42, period: 5.2, len: CRANE.len, r: CRANE.r,
  boxes: [{ x: 0, y: -CRANE.len, z: 0, hx: CRANE.r * 0.95, hy: CRANE.r * 0.95, hz: CRANE.r * 0.95 }],
}];

const path = [[0, -10], [0, 78], [-62, 84], [-62, 146]];
const cartPath = [[0, 12], [4, 28], [8, 40], [8, 58], [-4, 64], [-20, 66], [-48, 66], [-60, 78], [-63, 94], [-73, 104], [-74, 122], [-66, 138]];
const look = {
  sky: ['#6f68c4', '#f7a8b8', '#ffd9a0'], fog: ['#b0698f', 170, 720], sun: '#ffd0a0', sunDir: [-0.5, 0.62, 0.45], hemi: ['#ffe0ee', '#5a4a86', 1.15], sunI: 1.9,
  cliff: '#7a5a70', clouds: { n: 16, y: [60, 120], color: '#ffb3b8' }, sea: true,
  surf: { [SURF.ROCK]: '#7a7488', [SURF.PATH]: '#a59bab', [SURF.FAIRWAY]: '#5bb87a', [SURF.GREEN]: '#4a5670', [SURF.TEE]: '#ff8a5a', [SURF.BRIDGE]: '#d9a55a' },
  flag: '#ffd23f', swatch: 'linear-gradient(#e0719a 35%, #ffc27a 35% 45%, #3a3560 45% 70%, #5bb87a 70%)',
};

export default {
  id: 'rooftops', name: 'Rooftop City', par: 4, theme: 'city', music: 'sky', look, decor: 'rooftops',
  describe: 'Leap from rooftop to rooftop at sunset. Ride the roof fan to the helipad, or time the wrecking ball. It is a long way down.',
  length: Math.round(polyLen(path) - 10), bounds: { minX: -86, maxX: 20, minZ: -24, maxZ: 164 }, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) },
  killY: -48, waterY: null, waters: [], ponds: [], lakes: [], path, cartPath,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, inWater: () => false,
  props: [], decks, movers, pads, lowG: 1, roofs, helipad: PAD, bridges, waterTower: TOWER, acs, crane: CRANE,
};
