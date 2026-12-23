// Moon Base: mini golf with less than half the gravity. Everything hangs: hard hits float over half the hole and
// carts can leap over each other. The course lies in one huge crater. A rover patrols the tee flat, a mass driver
// throws balls (and brave carts) over a canyon, a radar dish sweeps the plain beyond it, and the cup sits in the
// bottom of a small crater. There are no walls to bank off, only moon dust that slows a rolling ball down.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, noise2, smoothstep, mulberry32 } from '../math.js';
import { boxKit, polyLen, funnel } from './boxkit.js';

const seed = 1969;
const tee = { x: 0, z: 0 };
const hole = { x: -10, z: 200 };
const GRAV = 0.45;
const FLOOR = 38; // half width of the flat plain before the crater wall starts
const spine = (z) => -10 * smoothstep(110, 190, z); // the plain bends a little towards the cup

const CANYON = { z: 92, hw: 9, depth: 30 };
const canyonZ = (x) => CANYON.z + (noise2(x / 14, 3, seed) - 0) * 3;
const STRIP = { x0: -5, x1: 5, z0: 50, z1: 76 };
const RAMP = { z0: 62, z1: 76, h: 3.4 };
const BRIDGE = { x: 24, hw: 5, z0: 76, z1: 108 };
const CUP = { r: 13, rim: 19, h: 3.6 }; // the crater round the cup: floor radius, rim radius, rim height
// Craters to avoid: x, z, radius, depth.
const craters = [[-20, 34, 9, 2.6], [20, 22, 7, 2.0], [16, 58, 6, 1.8], [-22, 66, 8, 2.4], [-26, 122, 9, 2.8], [16, 124, 7, 2.2], [22, 158, 10, 3.0], [-34, 164, 7, 2.0], [2, 164, 6, 1.6]].map(([x, z, r, d]) => ({ x, z, r, d }));

const canyonK = (x, z) => 1 - smoothstep(CANYON.hw - 3, CANYON.hw, Math.abs(z - canyonZ(x)));
const onBridge = (x, z) => Math.abs(x - BRIDGE.x) < BRIDGE.hw && z > BRIDGE.z0 && z < BRIDGE.z1;
const onRamp = (x, z) => x > STRIP.x0 && x < STRIP.x1 && z > RAMP.z0 && z <= RAMP.z1;
const dHole = (x, z) => Math.hypot(x - hole.x, z - hole.z);

function heightAt(x, z) {
  const dt = Math.hypot(x - tee.x, (z - tee.z + 5) * 0.8), dh = dHole(x, z);
  const flat = Math.max(1 - smoothstep(14, 26, dt), 1 - smoothstep(CUP.r, CUP.rim + 8, dh), onBridge(x, z) ? 1 : 0, 1 - smoothstep(0, 6, Math.max(STRIP.x0 - x, x - STRIP.x1, STRIP.z0 - z, z - STRIP.z1)));
  let h = (fbm(x / 26, z / 26, seed) - 0) * 1.4 * (1 - flat);
  if (onRamp(x, z)) return RAMP.h * smoothstep(RAMP.z0, RAMP.z1 + 3, z) ;
  if (onBridge(x, z)) return 0.3;
  for (const c of craters) {
    const k = Math.hypot(x - c.x, z - c.z) / c.r;
    if (k < 1.7) h += k < 1 ? -c.d * (1 - k * k) + 0.7 * smoothstep(0.75, 1, k) : 0.7 * (1 - smoothstep(1, 1.7, k));
  }
  // The cup's crater: a flat floor, a rounded rim, and a notch facing the tee so a low shot can roll in.
  const notch = 1 - 0.75 * smoothstep(0.72, 0.95, (hole.z - z) / (dh || 1));
  h += CUP.h * notch * smoothstep(CUP.r - 2, CUP.rim, dh) * (1 - smoothstep(CUP.rim, CUP.rim + 11, dh));
  h += funnel(hole, x, z, 0.6, 10);
  // The canyon runs the full width of the plain and fades out into the crater wall.
  const side = Math.abs(x - spine(z)) - FLOOR;
  h -= CANYON.depth * canyonK(x, z) * (1 - smoothstep(2, 14, side));
  // The great crater wall all round.
  const R = 30, ex = Math.max(0, side + R), ez = Math.max(0, -34 + R - z, z - 226 + R);
  const wall = Math.max(0, Math.hypot(ex, ez) - R); // rounded corners
  return h + Math.min(46, wall * wall * 0.045) + (wall > 0 ? fbm(x / 12, z / 12, seed + 5) * 3 * smoothstep(3, 14, wall) : 0);
}

function surfaceAt(x, z) {
  if (onBridge(x, z)) return SURF.BRIDGE;
  if (x > STRIP.x0 && x < STRIP.x1 && z > STRIP.z0 && z <= STRIP.z1) return SURF.PATH;
  if (dHole(x, z) < CUP.r) return SURF.GREEN;
  if (Math.abs(x) < 10 && z > -16 && z < 8) return SURF.TEE;
  if (canyonK(x, z) > 0.2) return SURF.ROCK;
  return Math.abs(x - spine(z)) < FLOOR + 2 ? SURF.FAIRWAY : SURF.ROCK;
}
const bounds = { minX: -86, maxX: 76, minZ: -72, maxZ: 266 };
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ;

// The mass driver: magnetic rails that speed a ball or a cart up the ramp and over the canyon.
const inStrip = (x, z) => x > STRIP.x0 && x < STRIP.x1 && z > STRIP.z0 && z < STRIP.z1;
const ballPush = (x, z) => (inStrip(x, z) ? { x: 0, z: 1, a: 60, max: 34 } : null);
const belt = (x, z) => (inStrip(x, z) ? { x: 0, z: 10 } : null);

// ------------------------------------------------------------------ buildings, rocks and machines
const { decks, wall, box, post } = boxKit();
// Guide rails beside the mass driver, and along the canyon bridge.
for (const x of [STRIP.x0 - 0.4, STRIP.x1 + 0.4]) wall(x, STRIP.z0 + 4, x, RAMP.z1, { kind: 'coil', h: 1.5, t: 0.6, y0: 0, y1: 2.4 });
for (const s of [-1, 1]) wall(BRIDGE.x + s * (BRIDGE.hw - 0.3), BRIDGE.z0, BRIDGE.x + s * (BRIDGE.hw - 0.3), BRIDGE.z1, { kind: 'guard', h: 1.3, t: 0.4, y0: 0.3 });
// Habitat domes on the edge of the plain. They stand in the way of a wild shot.
const domes = [[-34, 12, 7], [35, 44, 8], [-35, 146, 8], [30, 186, 7]].map(([x, z, r]) => ({ x, z, r, y: heightAt(x, z) }));
for (const d of domes) post(d.x, d.z, d.r * 0.92, d.r * 0.9, 'dome', d.y - 0.5);
const rng = mulberry32(seed);
const boulders = [];
for (let i = 0; i < 400 && boulders.length < 26; i++) {
  const z = -24 + rng() * 244, x = spine(z) + (rng() - 0.5) * 2 * (FLOOR + 2), s = 0.9 + rng() * 1.5;
  if (Math.abs(x) < 13 && z < 82) continue;
  if (Math.abs(z - CANYON.z) < 20 || dHole(x, z) < CUP.rim + 5 || Math.abs(x - 24) < 9 && z < 130 || Math.hypot(x, z - 134) < 17) continue;
  if (domes.some((d) => Math.hypot(d.x - x, d.z - z) < d.r + 4) || boulders.some((b) => Math.hypot(b.x - x, b.z - z) < 9)) continue;
  boulders.push({ x, z, s, y: heightAt(x, z), rot: rng() * 6 });
}
for (const b of boulders) box(b.x, b.y + b.s * 0.5, b.z, b.s * 0.85, b.s * 0.8, b.s * 0.85, 'boulder', b.rot);

const RADAR = { x: -2, z: 134, len: 11.5 };
RADAR.y = heightAt(RADAR.x, RADAR.z);
box(RADAR.x, RADAR.y + 2, RADAR.z, 1.4, 2.4, 1.4, 'mast');
const ROVER = { x: -13, z: 30, travel: 26 };
const movers = [
  // Two tall panels on a turning beam: they swat floating balls out of the sky as well as rolling ones.
  { id: 'radar', part: 'radar', x: RADAR.x, y: RADAR.y + 4.4, z: RADAR.z, axis: { x: 0, y: 1, z: 0 }, spin: 0.55, len: RADAR.len, boxes: [-1, 1].map((s) => ({ x: s * (RADAR.len - 3.5), y: 0, z: 0, hx: 3.5, hy: 3.9, hz: 0.4 })) },
  { id: 'rover', part: 'rover', x: ROVER.x, y: 2.1, z: ROVER.z, slide: { x: ROVER.travel, y: 0, z: 0 }, period: 9, boxes: [{ x: 0, y: 0, z: 0, hx: 3, hy: 1.5, hz: 1.8 }] },
];

const path = [[0, -10], [0, 120], [-10, 200]];
const cartPath = [[4, 14], [14, 40], [24, 72], [24, 112], [16, 138], [2, 150], [-10, 166], [-10, 192]];
const look = {
  sky: ['#020308', '#070a16', '#141a2c'], fog: ['#0c101d', 220, 900], sun: '#fffaf0', sunDir: [0.55, 0.62, -0.4], hemi: ['#aebcdc', '#3b3f4e', 0.95], sunI: 2.5,
  cliff: '#6d7080', clouds: { n: 0 }, night: true, sea: true, aurora: false,
  surf: { [SURF.ROCK]: '#777a88', [SURF.PATH]: '#2f3850', [SURF.FAIRWAY]: '#a5a8b4', [SURF.GREEN]: '#d8dbe6', [SURF.TEE]: '#f08a3c', [SURF.BRIDGE]: '#c9ced9' },
  flag: '#ff4b3e', swatch: 'radial-gradient(circle at 75% 25%, #4aa3ff 0 12%, transparent 13%), linear-gradient(#070a16 50%, #a5a8b4 50% 88%, #f08a3c 88%)',
};

export default {
  id: 'moonbase', name: 'Moon Base', par: 4, theme: 'moon', music: 'sky', look, decor: 'moonbase', gravity: GRAV,
  describe: 'Low gravity golf. Float shots over craters, ride the mass driver across the canyon and dodge the radar on the way to the crater cup.',
  length: Math.round(polyLen(path) - 10), bounds, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) },
  killY: -19, waterY: null, waters: [], ponds: [], lakes: [], path, cartPath,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, inWater: () => false,
  props: [], decks, movers, ballPush, belt, strip: STRIP, ramp: RAMP, bridge: BRIDGE, domes, boulders, radar: RADAR, craters, canyon: CANYON,
};
