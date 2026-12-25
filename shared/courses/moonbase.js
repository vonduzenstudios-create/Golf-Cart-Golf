// Moon Base: mini golf with less than half the gravity, along a horseshoe valley between crater walls. Dodge the rover,
// ride the mass driver over the canyon, and let the gravity well swallow the ball and fire it on to the habitat, where
// two airlocks slide across the tunnel. Coming back the canyon has to be crossed again: three geysers look alike but
// only one throws the ball over. A radar dish guards the last stretch, and the cup sits in a small crater of its own.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, noise2, smoothstep, mulberry32, pathDist, clamp } from '../math.js';
import { boxKit, polyLen, funnel } from './boxkit.js';
import { RECT, inside, windowGate, aimer, PLAIN } from './track.js';

const seed = 1969;
const tee = { x: 0, z: 0 };
const hole = { x: -112, z: 2 };
const GRAV = 0.45;
const spine = [[0, -14], [0, 158], [-112, 158], [-112, 0]];
const HALF = 27; // half width of the valley floor before the crater wall starts

const CANYON = { z: 92, hw: 9, depth: 30 };
const canyonZ = (x) => CANYON.z + noise2(x / 14, 3, seed) * 3;
const STRIP = { x0: -5, x1: 5, z0: 50, z1: 76 };
const RAMP = { z0: 62, z1: 76, h: 3.4 };
const bridges = [RECT(17, 27, 76, 108), RECT(-95, -87, 76, 108)].map((b) => ({ ...b, x: (b.x0 + b.x1) / 2, hw: (b.x1 - b.x0) / 2 }));
const CUP = { r: 13, rim: 19, h: 3.4 }; // the crater round the cup: floor radius, rim radius, rim height
const WELL = { x: 0, z: 150, r: 25, depth: 8 };
const HAB = RECT(-89, -53, 151, 167); // the tunnel through the habitat
const canyonK = (x, z) => 1 - smoothstep(CANYON.hw - 3, CANYON.hw, Math.abs(z - canyonZ(x)));
const onBridge = (x, z) => bridges.some((b) => inside(b, x, z));
const onRamp = (x, z) => x > STRIP.x0 && x < STRIP.x1 && z > RAMP.z0 && z <= RAMP.z1;
const dHole = (x, z) => Math.hypot(x - hole.x, z - hole.z), dWell = (x, z) => Math.hypot(x - WELL.x, z - WELL.z);
const nearRect = (r, x, z, k) => 1 - smoothstep(0, k, Math.max(r.x0 - x, x - r.x1, r.z0 - z, z - r.z1));
// Craters to avoid: x, z, radius, depth.
const craters = [[-17, 34, 8, 2.4], [16, 22, 7, 2.0], [14, 58, 5, 1.6], [-18, 66, 7, 2.2], [-128, 140, 7, 2.0], [-100, 74, 5, 1.4], [-124, 66, 7, 2.2], [-98, 40, 6, 1.8], [-128, 34, 7, 2.0]].map(([x, z, r, d]) => ({ x, z, r, d }));
const VENTS = [-124, -112, -101.5].map((x) => ({ x, z: 116, r: 3.4 }));

function heightAt(x, z) {
  if (onRamp(x, z)) return RAMP.h * smoothstep(RAMP.z0, RAMP.z1 + 3, z);
  if (onBridge(x, z)) return 0.3;
  const dt = Math.hypot(x - tee.x, (z - tee.z + 5) * 0.8), dh = dHole(x, z), dw = dWell(x, z);
  const flat = Math.max(1 - smoothstep(14, 26, dt), 1 - smoothstep(CUP.r, CUP.rim + 8, dh), nearRect(STRIP, x, z, 6), nearRect(HAB, x, z, 8), nearRect(RECT(-130, -94, 110, 122), x, z, 6), 1 - smoothstep(WELL.r, WELL.r + 5, dw));
  let h = fbm(x / 26, z / 26, seed) * 1.3 * (1 - flat);
  for (const c of craters) {
    const k = Math.hypot(x - c.x, z - c.z) / c.r;
    if (k < 1.7) h += k < 1 ? -c.d * (1 - k * k) + 0.6 * smoothstep(0.75, 1, k) : 0.6 * (1 - smoothstep(1, 1.7, k));
  }
  // The gravity well: a wide bowl that gets steeper, with a vent at the bottom.
  if (dw < WELL.r) h -= WELL.depth * (1 - smoothstep(2, WELL.r, dw));
  // The cup's crater: a flat floor, a rounded rim, and a notch facing up the valley so a low shot can roll in.
  const notch = 1 - 0.85 * smoothstep(0.72, 0.95, (z - hole.z) / (dh || 1));
  h += CUP.h * notch * smoothstep(CUP.r - 2, CUP.rim, dh) * (1 - smoothstep(CUP.rim, CUP.rim + 11, dh));
  h += funnel(hole, x, z, 0.6, 10);
  // The canyon runs right across both legs and fades out into the crater wall.
  const side = pathDist(x, z, spine).d - HALF;
  h -= CANYON.depth * canyonK(x, z) * (1 - smoothstep(2, 12, side));
  const wall = Math.max(0, side);
  return h + Math.min(34, wall * wall * 0.09) + (wall > 0 ? fbm(x / 12, z / 12, seed + 5) * 3 * smoothstep(3, 14, wall) : 0);
}

function surfaceAt(x, z) {
  if (onBridge(x, z)) return SURF.BRIDGE;
  if (inside(STRIP, x, z)) return SURF.PATH;
  if (inside(HAB, x, z)) return SURF.BRIDGE;
  if (dHole(x, z) < CUP.r) return SURF.GREEN;
  if (Math.abs(x) < 10 && z > -16 && z < 8) return SURF.TEE;
  if (canyonK(x, z) > 0.2) return SURF.ROCK;
  return pathDist(x, z, spine).d < HALF + 2 ? SURF.FAIRWAY : SURF.ROCK;
}
const bounds = { minX: -176, maxX: 64, minZ: -72, maxZ: 222 };
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ;

// The mass driver: magnetic rails that speed a ball or a cart up the ramp and over the canyon.
// The gravity well pulls a rolling ball in towards the vent at the bottom.
function ballPush(x, z) {
  if (inside(STRIP, x, z)) return { x: 0, z: 1, a: 60, max: 34 };
  const d = dWell(x, z);
  return d < WELL.r - 1 && d > 1 ? { x: (WELL.x - x) / d, z: (WELL.z - z) / d, a: 16, max: 11 } : null;
}
const belt = (x, z) => (inside(STRIP, x, z) ? { x: 0, z: 10 } : null);

// ------------------------------------------------------------------ buildings, rocks and machines
const { decks, wall, box, post } = boxKit();
for (const x of [STRIP.x0 - 0.4, STRIP.x1 + 0.4]) wall(x, STRIP.z0 + 4, x, RAMP.z1, { kind: 'coil', h: 1.5, t: 0.6, y0: 0, y1: 2.4 });
for (const b of bridges) for (const s of [-1, 1]) wall(b.x + s * (b.hw - 0.3), b.z0, b.x + s * (b.hw - 0.3), b.z1, { kind: 'guard', h: 1.6, t: 0.4, y0: 0.3, slick: true });
// The habitat: a glass tunnel with a roof, so the ball has to go through the airlocks. Wing walls close the valley beside it.
for (const z of [HAB.z0, HAB.z1]) wall(HAB.x0, z, HAB.x1, z, { kind: 'tunnel', h: 7, t: 0.6, slick: true });
box((HAB.x0 + HAB.x1) / 2, 7.4, (HAB.z0 + HAB.z1) / 2, (HAB.x1 - HAB.x0) / 2, 0.3, (HAB.z1 - HAB.z0) / 2 + 0.4, 'tunnelroof');
for (const [z, far] of [[HAB.z0, 118], [HAB.z1, 194]]) wall(-71, z, -71, far, { kind: 'wing', h: 12, t: 5 });
// Funnel walls in front of the tunnel gather the ball in.
wall(HAB.x1, HAB.z0, HAB.x1 + 15, HAB.z0 - 13, { kind: 'wingwall', h: 3, slick: true }); wall(HAB.x1, HAB.z1, HAB.x1 + 15, HAB.z1 + 13, { kind: 'wingwall', h: 3, slick: true });
wall(-136, 168, -120, 184, { kind: 'bank', h: 4, slick: true, bounce: 0.95 }); wall(-138.5, 150, -136, 168, { kind: 'bank', h: 4, slick: true, bounce: 0.95 });

// Habitat domes stand along the edge of the valley.
const domes = [[-27, 10, 6], [27, 40, 6.5], [25, 176, 6], [-138, 92 + 18, 6.5], [-86, 20, 6]].map(([x, z, r]) => ({ x, z, r, y: heightAt(x, z) }));
for (const d of domes) post(d.x, d.z, d.r * 0.92, d.r * 0.9, 'dome', d.y - 0.5);
const rng = mulberry32(seed);
const boulders = [];
const cartPath = [[4, 14], [10, 40], [22, 70], [22, 112], [29, 130], [28, 160], [12, 178], [-14, 177], [-34, 166], [-48, 159], [-92, 159], [-104, 150], [-104, 132], [-92, 118], [-91, 106], [-91, 74], [-104, 58], [-112, 50], [-112, 34], [-112, 14]];
for (let i = 0; i < 600 && boulders.length < 30; i++) {
  const x = -145 + rng() * 172, z = -24 + rng() * 208, s = 0.9 + rng() * 1.5, sd = pathDist(x, z, spine).d;
  if (sd > HALF + 1 || sd < 8 || Math.abs(z - CANYON.z) < 16 || dHole(x, z) < CUP.rim + 4 || dWell(x, z) < WELL.r + 4 || nearRect(RECT(-95, -30, 135, 183), x, z, 4) > 0) continue;
  if (pathDist(x, z, cartPath).d < 5 || VENTS.some((v) => Math.hypot(v.x - x, v.z - z) < 10) || domes.some((d) => Math.hypot(d.x - x, d.z - z) < d.r + 4) || boulders.some((b) => Math.hypot(b.x - x, b.z - z) < 9)) continue;
  boulders.push({ x, z, s, y: heightAt(x, z), rot: rng() * 6 });
}
for (const b of boulders) box(b.x, b.y + b.s * 0.5, b.z, b.s * 0.85, b.s * 0.8, b.s * 0.85, 'boulder', b.rot);

const RADAR = { x: -112, z: 60, len: 11.5 };
RADAR.y = heightAt(RADAR.x, RADAR.z);
box(RADAR.x, RADAR.y + 2, RADAR.z, 1.4, 2.4, 1.4, 'mast');
const ROVER = { x: -13, z: 30, travel: 26 };
const movers = [
  // Two tall panels on a turning beam: they swat floating balls out of the sky as well as rolling ones.
  { id: 'radar', part: 'radar', x: RADAR.x, y: RADAR.y + 4.1, z: RADAR.z, axis: { x: 0, y: 1, z: 0 }, spin: 0.55, len: RADAR.len, boxes: [-1, 1].map((s) => ({ x: s * (RADAR.len - 3.5), y: 0, z: 0, hx: 3.5, hy: 3.7, hz: 0.4 })) },
  { id: 'rover', part: 'rover', x: ROVER.x, y: 2.1, z: ROVER.z, slide: { x: ROVER.travel, y: 0, z: 0 }, period: 9, boxes: [{ x: 0, y: 0, z: 0, hx: 3, hy: 1.5, hz: 1.8 }] },
  windowGate('airlock0', { axis: 'z', a: HAB.z0 + 0.4, b: HAB.z1 - 0.4, c: -62, gap: 6.4, travel: 4, period: 7, h: 6.4, part: 'airlock' }),
  windowGate('airlock1', { axis: 'z', a: HAB.z0 + 0.4, b: HAB.z1 - 0.4, c: -80, gap: 6.4, travel: 4, period: 5.5, offset: 0.35, h: 6.4, part: 'airlock' }),
];
// Pads throw a ball or a cart along a set arc: the bottom of the gravity well, and the three geysers.
const to = (x, z) => ({ x, z, y: heightAt(x, z) });
const pads = [
  { kind: 'well', x: WELL.x, z: WELL.z, r: 4, y: heightAt(WELL.x, WELL.z), to: to(-41, 159), T: 3 },
  // Watch the plumes: they lean the way they throw.
  { kind: 'geyser', ...VENTS[0], y: heightAt(VENTS[0].x, VENTS[0].z), to: to(-112, 146), T: 2.4 },
  { kind: 'geyser', ...VENTS[1], y: heightAt(VENTS[1].x, VENTS[1].z), to: to(-120, 138), T: 2.2 },
  { kind: 'geyser', ...VENTS[2], y: heightAt(VENTS[2].x, VENTS[2].z), to: to(-112, 72), T: 2.8 },
];

const path = [[0, -10], [0, 158], [-112, 158], [-112, 2]];
const look = {
  sky: ['#020308', '#070a16', '#141a2c'], fog: ['#0c101d', 240, 950], sun: '#fffaf0', sunDir: [0.55, 0.62, -0.4], hemi: ['#aebcdc', '#3b3f4e', 0.95], sunI: 2.5,
  cliff: '#6d7080', clouds: { n: 0 }, night: true, sea: true, aurora: false,
  surf: { [SURF.ROCK]: '#777a88', [SURF.PATH]: '#2f3850', [SURF.FAIRWAY]: '#a5a8b4', [SURF.GREEN]: '#a5a8b4', [SURF.TEE]: '#f08a3c', [SURF.BRIDGE]: '#c9ced9' },
  flag: '#ff4b3e', swatch: 'radial-gradient(circle at 75% 25%, #4aa3ff 0 12%, transparent 13%), linear-gradient(#070a16 50%, #a5a8b4 50% 88%, #f08a3c 88%)',
};
const aimAt = aimer([
  [RECT(-40, 40, -40, 96), [0, 60]], [RECT(-30, 40, 96, 190), [WELL.x, WELL.z]], [RECT(-90, -30, 130, 190), [-92, 159]], [RECT(-150, -90, 122, 190), [VENTS[2].x, VENTS[2].z]],
  [RECT(-150, -80, 80, 122), [-112, 66]],
], hole);

export default {
  ...PLAIN,
  id: 'moonbase', name: 'Moon Base', par: 5, theme: 'moon', music: 'sky', look, decor: 'moonbase', gravity: GRAV, lowG: GRAV, loft: 0.45,
  describe: 'Low gravity golf. Ride the mass driver over the canyon, fall into the gravity well, time the airlocks, pick the right geyser and dodge the radar on the way to the crater cup.',
  length: Math.round(polyLen(path) - 10), bounds,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, killY: -19, path, cartPath, aimAt,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt,
  decks, movers, pads, ballPush, belt, strip: STRIP, ramp: RAMP, bridges, domes, boulders, radar: RADAR, craters, canyon: CANYON, well: WELL, habitat: HAB, vents: VENTS,
  outOfPlay: (x, z) => pathDist(x, z, spine).d > HALF + 17,
  valley: (x, z) => clamp(pathDist(x, z, spine).d / HALF, 0, 2),
};
