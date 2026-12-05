// Neon Nebula: a mini golf hole in space. Three floating platforms ringed by glowing rails, with nothing but the
// void between them. The only way across is a jump pad, which throws a cart or a ball on a slow, floaty arc to
// the next platform (see shared/pads.js). Miss the pad and the rails bounce you back; jump the rails and you are
// lost in space (out of bounds, +1 stroke).
import { SURF } from '../constants.js';
import { smoothstep } from '../math.js';

// Platforms are superellipses: p = 2 is a disc, a big p is a rounded rectangle. All flat, like a real mini golf carpet.
const plats = [
  { x: 0, z: 18, rx: 13, rz: 42, p: 8, y: 0 },   // 0 tee lane
  { x: -14, z: 108, rx: 21, rz: 21, p: 2, y: 7 }, // 1 the moon
  { x: 10, z: 170, rx: 19, rz: 19, p: 2, y: 3 },  // 2 green
];
const tee = { x: 0, z: 0 };
const hole = { x: 12, z: 176 };
const LOW_G = 0.42; // gravity scale on a pad arc

// Jump pads: centre, radius, where they throw you (ground point) and how long the arc lasts.
const pads = [
  { x: 0, z: 50, r: 5, to: { x: -14, z: 102 }, T: 2.5 },
  { x: -8, z: 120, r: 5, to: { x: 8, z: 161 }, T: 2.3 },
];

const islandE = (I, x, z) => Math.abs((x - I.x) / I.rx) ** I.p + Math.abs((z - I.z) / I.rz) ** I.p;
const edgeLimit = () => 1;
function platAt(x, z) {
  for (let i = 0; i < plats.length; i++) if (islandE(plats[i], x, z) < 1) return i;
  return -1;
}
function platHeight(i, x, z) {
  const I = plats[i];
  // The green is a gentle funnel towards the cup, flat for the last few metres.
  if (i === 2) return I.y + 0.8 * smoothstep(4.5, 17, Math.hypot(x - hole.x, z - hole.z));
  return I.y;
}
function heightAt(x, z) {
  const i = platAt(x, z);
  if (i >= 0) return platHeight(i, x, z);
  // Off the platforms: continue the nearest one so the snapped edge vertices stay level.
  let best = 0, bs = Infinity;
  for (let k = 0; k < plats.length; k++) { const s = islandE(plats[k], x, z) ** (1 / plats[k].p) * Math.min(plats[k].rx, plats[k].rz); if (s < bs) { bs = s; best = k; } }
  return platHeight(best, x, z);
}
function surfaceAt(x, z) {
  const i = platAt(x, z);
  if (i < 0) return SURF.ROCK;
  if (Math.hypot(x - tee.x, z - tee.z) < 11) return SURF.TEE;
  if (pads.some((p) => Math.hypot(x - p.x, z - p.z) < p.r)) return SURF.PATH;
  return SURF.GREEN;
}
const maskAt = (x, z) => platAt(x, z) >= 0;

// Where the edge of a platform is along a heading from its centre.
function edgePoint(I, a, inset) {
  let lo = 0, hi = 1.6;
  for (let it = 0; it < 16; it++) {
    const m = (lo + hi) / 2;
    if (islandE(I, I.x + Math.cos(a) * I.rx * m, I.z + Math.sin(a) * I.rz * m) < 1) lo = m; else hi = m;
  }
  const ex = Math.cos(a) * I.rx * lo, ez = Math.sin(a) * I.rz * lo, d = Math.hypot(ex, ez);
  return { x: I.x + ex * (1 - inset / d), z: I.z + ez * (1 - inset / d) };
}

// Glowing rails all the way round every platform: low enough for a cart to hop, high enough to turn a putt.
// They are static boxes, so the sim gives them colliders like bridge decks; the client draws them in neon.
const decks = [];
const RAIL = { hx: 0.35, hy: 0.65 };
plats.forEach((I, n) => {
  const N = I.p > 2 ? 72 : 44;
  const pts = [];
  for (let k = 0; k < N; k++) pts.push(edgePoint(I, (k / N) * Math.PI * 2, 0.7));
  for (let k = 0; k < N; k++) {
    const a = pts[k], b = pts[(k + 1) % N];
    const L = Math.hypot(b.x - a.x, b.z - a.z);
    const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
    decks.push({ kind: 'neon', plat: n, x, y: I.y + RAIL.hy, z, yaw: Math.atan2(b.x - a.x, b.z - a.z), pitch: 0, hx: RAIL.hx, hy: RAIL.hy, hz: L / 2 + 0.08 });
  }
});
// Bumpers: a big diamond splits the tee lane, two posts guard the first pad, and a pair of blocks on the moon.
const block = (x, z, h, yaw, hy = 1.1) => decks.push({ kind: 'bumper', x, y: heightAt(x, z) + hy, z, yaw, pitch: 0, hx: h, hy, hz: h });
block(0, 28, 2.4, Math.PI / 4);
block(-9.6, 49, 0.9, 0, 1.4);
block(9.6, 49, 0.9, 0, 1.4);
block(-24, 112, 1.6, 0.4);
block(-2, 100, 1.6, -0.3);
block(18, 168, 1.2, Math.PI / 4);

for (const p of pads) {
  p.y = heightAt(p.x, p.z);
  p.to.y = heightAt(p.to.x, p.to.z);
}

// The ideal way round, for cart tests and lamp posts: around the diamond, onto both pads, up to the cup.
const path = [[0, -11], [0, 10], [7, 28], [0, 44], [0, 50], [-14, 102], [-10, 112], [-8, 120], [8, 161], [12, 170]];
const length = Math.round(Math.hypot(pads[0].x - tee.x, pads[0].z - tee.z) + Math.hypot(pads[1].x - pads[0].x, pads[1].z - pads[0].z) + Math.hypot(hole.x - pads[1].x, hole.z - pads[1].z));

export default {
  id: 'neon', name: 'Neon Nebula', par: 3, theme: 'space', music: 'sky',
  describe: 'Mini golf in orbit. Glowing rails, floating platforms and low-gravity jump pads; miss and you drift off into space.',
  bounds: { minX: -40, maxX: 34, minZ: -30, maxZ: 194 }, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) },
  killY: -40, waterY: null, ponds: [], lakes: [], waters: [], path, cartPath: path.slice(1), length,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, inWater: () => false,
  props: [], decks, pads, lowG: LOW_G,
  islands: plats, islandE, edgeLimit,
};
