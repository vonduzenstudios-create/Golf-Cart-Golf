// Pirate Cove: a mini golf hole on a tropical beach. Tee off past a beached shipwreck, carry the creek that
// tumbles out of the waterfall pool, and putt into a green ringed by wooden bumpers on the edge of the lagoon.
// The cart path crosses the creek on a rope bridge, and a second rope bridge leads out to Treasure Island.
//
// Written in game coordinates: looking down +z from the tee, +x is on the LEFT.
import { makeLinksHole } from './links.js';

// Pool, creek and lagoon are one body of water, so they share a level.
const LEVEL = -1.2;
const LAGOON = { level: LEVEL, x: -50, z: 118, rx: 22, rz: 30, rot: 0.1, keep: [{ x: -55, z: 117, rx: 7.5, rz: 8.5 }] };
const ISLAND = LAGOON.keep[0];
const GREEN = { x: -20, z: 160, rx: 14, rz: 16, lift: 0.9, tilt: [0.01, -0.015] };

const hole = makeLinksHole({
  id: 'pirate', name: 'Pirate Cove', par: 3, seed: 401, theme: 'pirate', music: 'sky', course: 'minigolf',
  describe: 'Drive past the shipwreck, carry the waterfall creek and putt into a bumper-ringed green on the lagoon. Treasure Island is a rope bridge away.',
  path: [[0, 0], [0, 75], [-18, 135], [-20, 160]],
  corridor: 44,
  profile: [[0, 1.5], [60, 0], [120, 0.5], [162, 1.5]], teeLift: 1.2, sideMounds: 1.2,
  fairway: [[0, 0], [30, 0], [36, 14], [78, 15], [84, 0], [104, 0], [110, 12], [140, 11], [150, 0]],
  green: GREEN, pin: { x: -21, z: 163 },
  bunkers: [
    // Beaches: the sand the wreck washed up on, and the lagoon shore in front of the green.
    { x: -24, z: 58, rx: 10, rz: 15, rot: 0.45, depth: 0.5, lip: 0.1 },
    { x: -2, z: 141, rx: 6, rz: 4.5, rot: -0.3, depth: 0.9 },
  ],
  // The waterfall tumbles off this headland into its pool; the creek runs from the pool across the fairway.
  mounds: [{ x: 58, z: 100, r: 15, h: 17 }, { x: 46, z: 128, r: 12, h: 7 }, { x: 30, z: 40, r: 14, h: 4 }],
  lakes: [
    { x: 41, z: 94, rx: 10, rz: 9, wobble: 1.5, depth: 3, level: LEVEL },
    { pts: [[36, 92], [18, 92], [8, 100], [-8, 97], [-26, 104], [-36, 108]], w: 6, wobble: 1.2, depth: 2.6, level: LEVEL },
    LAGOON,
  ],
  cartPath: [[14, -14], [22, 50], [24, 75], [21, 112], [12, 150], [6, 170]],
  props: [
    { kind: 'shipwreck', x: -25, z: 60, rot: 0.55, s: 1 },
    { kind: 'chest', x: ISLAND.x - 1.5, z: ISLAND.z, rot: 0.4, s: 1 },
    { kind: 'chest', x: -24, z: 188, rot: Math.PI + 0.2, s: 0.8 },
    { kind: 'barrel', x: -12, z: 50, s: 1, v: 0 }, { kind: 'barrel', x: -14, z: 46, s: 0.9, v: 1 }, { kind: 'barrel', x: -36, z: 70, s: 1.1, v: 2 },
    { kind: 'barrel', x: 4, z: 182, s: 1, v: 1 }, { kind: 'barrel', x: -42, z: 170, s: 0.9, v: 0 },
    { kind: 'skull', x: 31, z: 132, rot: -0.9, s: 1.2 },
    { kind: 'palm', x: ISLAND.x - 4, z: ISLAND.z - 3, s: 1.2 }, { kind: 'palm', x: ISLAND.x - 1, z: ISLAND.z + 6, s: 1.0 },
  ],
  scatter: [
    { kind: 'palm', count: 34, min: 8, max: 36, pad: 8, s0: 0.95, s1: 1.4 },
    { kind: ['palm', 'tree'], count: 70, min: 32, max: 80, pad: 7, s0: 1, s1: 1.45 },
    { kind: 'rock', count: 16, min: 10, max: 60, pad: 7, s0: 0.8, s1: 1.6 },
    { kind: 'bush', count: 40, min: 5, max: 44, pad: 3.5, s0: 0.8, s1: 1.3, zone: 'deco' },
    { kind: 'flowers', count: 40, min: 5, max: 40, pad: 2.5, s0: 0.9, s1: 1.3, zone: 'deco' },
    { kind: 'plant', count: 40, min: 6, max: 46, pad: 2.5, s0: 0.9, s1: 1.4, zone: 'deco' },
    { kind: 'grass', count: 90, min: 3, max: 44, pad: 2, s0: 0.9, s1: 1.4, zone: 'deco' },
    { kind: 'lilypad', count: 10, zone: 'water', min: -14, max: -2, pad: 3, s0: 0.8, s1: 1.3 },
    { kind: ['rock', 'plant'], count: 22, zone: 'shore', min: 0.5, max: 4, pad: 4, s0: 0.6, s1: 1.1 },
    { kind: 'palm', count: 6, zone: 'shore', min: 5, max: 12, pad: 9, s0: 1, s1: 1.3 },
  ],
});

const lagoon = hole.waters[2];
const firstNew = hole.decks.length;
const SCATTERED = new Set(['palm', 'tree', 'rock', 'bush', 'flowers', 'plant', 'grass', 'lilypad']);
const pool = hole.waters[0];

// --- Rope bridge out to Treasure Island: planks a little above the water, with rope posts on each side.
function bridge(a, b, hw = 3.2) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
  const dx = Math.sin(yaw), dz = Math.cos(yaw);
  const top = lagoon.level + 1.1;
  const n = Math.ceil(len / 2);
  const hAt = (t) => Math.max(top, hole.heightAt(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) + 0.12);
  for (let k = 0; k < n; k++) {
    const t0 = k / n, t1 = (k + 1) / n, tm = (t0 + t1) / 2;
    const h0 = hAt(t0), h1 = hAt(t1), seg = len / n;
    const x = a[0] + (b[0] - a[0]) * tm, z = a[1] + (b[1] - a[1]) * tm;
    const pitch = -Math.atan2(h1 - h0, seg), hz = Math.hypot(seg, h1 - h0) / 2 + 0.06;
    hole.decks.push({ x, y: (h0 + h1) / 2 - 0.35, z, yaw, pitch, hx: hw, hy: 0.35, hz, kind: 'deck' });
    if (hole.waterAt(x, z) === null && k > 0 && k < n - 1) continue;
    for (const side of [-1, 1]) {
      const ox = dz * side * (hw - 0.25), oz = -dx * side * (hw - 0.25);
      hole.decks.push({ x: x + ox, y: (h0 + h1) / 2 + 0.7, z: z + oz, yaw, pitch, hx: 0.22, hy: 0.7, hz, kind: 'rail' });
    }
  }
}
bridge([-22, 113], [ISLAND.x + 4.5, ISLAND.z]);

// Rope posts at the ends and every few metres of every bridge rail, so both bridges read as rope bridges.
hole.decks.filter((d) => d.kind === 'rail').forEach((d, i) => {
  if (i % 4 > 1) return;
  hole.props.push({ kind: 'ropepost', x: d.x, z: d.z, y: d.y - 0.7, rot: d.yaw, s: 1, v: 0 });
});

// --- Mini golf bumpers: a low wooden wall around the green, open at the front and towards the cart path.
const BUMP = { rx: GREEN.rx + 4, rz: GREEN.rz + 4 };
const gaps = [
  Math.atan2(-2, -25), // facing the fairway (towards the tee)
  Math.atan2(26, 5), // facing the cart path on the left
];
const N = 44;
for (let k = 0; k < N; k++) {
  const a0 = (k / N) * Math.PI * 2, a1 = ((k + 1) / N) * Math.PI * 2, am = (a0 + a1) / 2;
  // Angles are measured as atan2(dx, dz) from the middle of the green.
  if (gaps.some((g) => Math.abs(Math.atan2(Math.sin(am - g), Math.cos(am - g))) < 0.42)) continue;
  const p = (a) => [GREEN.x + Math.sin(a) * BUMP.rx, GREEN.z + Math.cos(a) * BUMP.rz];
  const [x0, z0] = p(a0), [x1, z1] = p(a1);
  if (hole.waterAt(x0, z0) !== null || hole.waterAt(x1, z1) !== null) continue;
  const h0 = hole.heightAt(x0, z0), h1 = hole.heightAt(x1, z1);
  const seg = Math.hypot(x1 - x0, z1 - z0);
  hole.decks.push({
    x: (x0 + x1) / 2, y: (h0 + h1) / 2 + 0.75, z: (z0 + z1) / 2,
    yaw: Math.atan2(x1 - x0, z1 - z0), pitch: -Math.atan2(h1 - h0, seg),
    hx: 0.4, hy: 1.25, hz: Math.hypot(seg, h1 - h0) / 2 + 0.12, kind: 'bumper',
  });
}

// --- The waterfall pours off the headland into its pool, facing the fairway.
hole.props.push({ kind: 'waterfall', x: 52, z: 95, y: pool.level - 0.2, rot: -Math.PI / 2, s: 1, v: 0 });

// Scattered plants that ended up under the new bridge or bumpers make way for them.
const built = hole.decks.slice(firstNew);
hole.props = hole.props.filter((p) => !SCATTERED.has(p.kind) || !built.some((d) => Math.hypot(d.x - p.x, d.z - p.z) < 4.5 + (p.s || 1) * 1.5));

for (const p of hole.props) if (p.kind === 'chest' || p.kind === 'shipwreck' || p.kind === 'skull') p.y = hole.heightAt(p.x, p.z) - 0.2;

export default hole;
