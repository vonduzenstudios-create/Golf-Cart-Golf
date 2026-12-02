// Sky Islands: floating islands joined by drivable plank bridges. Fall off and you are out of bounds.
import { SURF } from '../constants.js';
import { fbm, noise2, segDist, smoothstep, mulberry32, pathDist } from '../math.js';

const islands = [
  { x: 0, z: 0, rx: 32, rz: 34, y: 0 },      // 0 tee
  { x: -22, z: 112, rx: 36, rz: 32, y: 7 },  // 1
  { x: 48, z: 196, rx: 30, rz: 30, y: 3 },   // 2
  { x: 4, z: 300, rx: 40, rz: 38, y: 11 },   // 3 green
  { x: -34, z: 208, rx: 15, rz: 15, y: 10 }, // 4 stepping stone
];
const bridgeDefs = [
  { a: [-4, 28], b: [-16, 84], w: 14 },
  { a: [6, 122], b: [26, 182], w: 14 },
  { a: [44, 222], b: [24, 276], w: 14 },
  { a: [-28, 140], b: [-33, 196], w: 9.5 },
  { a: [-30, 220], b: [-14, 272], w: 9.5 },
];
const tee = { x: 0, z: 0 };
const hole = { x: 4, z: 306 };
const route = [[0, -8], [-4, 28], [-16, 84], [-10, 112], [6, 122], [26, 182], [46, 200], [44, 222], [24, 276], [4, 306]];
const seed = 17;

const islandE = (I, x, z) => { const dx = (x - I.x) / I.rx, dz = (z - I.z) / I.rz; return dx * dx + dz * dz; };
const edgeLimit = (x, z) => 1 + noise2(x / 9, z / 9, seed) * 0.16;
function islandAt(x, z) {
  for (let i = 0; i < islands.length; i++) if (islandE(islands[i], x, z) < edgeLimit(x, z)) return i;
  return -1;
}
function islandHeight(I, x, z) {
  const e = islandE(I, x, z);
  const dHole = Math.hypot(x - hole.x, z - hole.z), dTee = Math.hypot(x - tee.x, z - tee.z);
  const flat = Math.max(1 - smoothstep(14, 26, dHole), 1 - smoothstep(13, 22, dTee));
  return I.y + fbm(x / 24, z / 24, seed + 2) * 2.4 * smoothstep(1.0, 0.45, e) * (1 - flat);
}
const bridges = bridgeDefs.map((b) => {
  const ia = islandAt(b.a[0], b.a[1]), ib = islandAt(b.b[0], b.b[1]);
  return { ...b, ha: islandHeight(islands[ia], b.a[0], b.a[1]), hb: islandHeight(islands[ib], b.b[0], b.b[1]), len: Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]) };
});
const bridgeH = (b, t) => b.ha + (b.hb - b.ha) * t + Math.sin(Math.PI * t) * 1.4;
function bridgeAt(x, z) {
  for (const b of bridges) {
    const r = segDist(x, z, b.a[0], b.a[1], b.b[0], b.b[1]);
    if (r.d < b.w / 2 && r.t > 0 && r.t < 1) return { b, t: r.t };
  }
  return null;
}

function heightAt(x, z) {
  const i = islandAt(x, z);
  if (i >= 0) return islandHeight(islands[i], x, z);
  const br = bridgeAt(x, z);
  if (br) return bridgeH(br.b, br.t);
  // Off the map: continue the nearest island so boundary vertices stay continuous.
  let best = 0, bs = Infinity;
  for (let k = 0; k < islands.length; k++) { const s = (Math.sqrt(islandE(islands[k], x, z)) - 1) * Math.min(islands[k].rx, islands[k].rz); if (s < bs) { bs = s; best = k; } }
  return islandHeight(islands[best], x, z);
}
function surfaceAt(x, z) {
  const i = islandAt(x, z);
  if (i < 0) return SURF.BRIDGE;
  if (Math.hypot(x - hole.x, z - hole.z) < 17) return SURF.GREEN;
  if (Math.hypot(x - tee.x, z - tee.z) < 12) return SURF.TEE;
  if (islandE(islands[i], x, z) > 0.86) return SURF.ROCK;
  if (pathDist(x, z, route).d < 12 + noise2(x / 8, z / 8, seed + 9) * 2) return SURF.FAIRWAY;
  if (i === 4) return SURF.FAIRWAY;
  return SURF.ROUGH;
}
const terrainMaskAt = (x, z) => islandAt(x, z) >= 0;
const maskAt = (x, z) => islandAt(x, z) >= 0 || !!bridgeAt(x, z);

// Bridge decks and rails are static boxes (colliders on both sides, plank meshes on the client).
const decks = [];
const props = [];
for (const b of bridges) {
  const n = Math.ceil(b.len / 5);
  const dx = (b.b[0] - b.a[0]) / b.len, dz = (b.b[1] - b.a[1]) / b.len;
  const yaw = Math.atan2(dx, dz);
  for (let k = 0; k < n; k++) {
    const t0 = k / n, t1 = (k + 1) / n, tm = (t0 + t1) / 2;
    const x = b.a[0] + dx * b.len * tm, z = b.a[1] + dz * b.len * tm;
    const h0 = bridgeH(b, t0), h1 = bridgeH(b, t1);
    const segLen = b.len / n;
    const pitch = -Math.atan2(h1 - h0, segLen);
    const inside = islandAt(x, z) >= 0 && islandAt(b.a[0] + dx * b.len * t0, b.a[1] + dz * b.len * t0) >= 0 && islandAt(b.a[0] + dx * b.len * t1, b.a[1] + dz * b.len * t1) >= 0;
    if (inside) continue;
    decks.push({ x, y: (h0 + h1) / 2 - 0.35, z, yaw, pitch, hx: b.w / 2, hy: 0.35, hz: Math.hypot(segLen, h1 - h0) / 2 + 0.06, kind: 'deck' });
    for (const side of [-1, 1]) {
      const ox = dz * side * (b.w / 2 - 0.25), oz = -dx * side * (b.w / 2 - 0.25);
      if (islandAt(x + ox, z + oz) >= 0) continue;
      decks.push({ x: x + ox, y: (h0 + h1) / 2 + 0.7, z: z + oz, yaw, pitch, hx: 0.22, hy: 0.7, hz: Math.hypot(segLen, h1 - h0) / 2 + 0.06, kind: 'rail' });
    }
  }
}
const rng = mulberry32(seed * 131);
const scatter = (kind, count, pad, s0, s1, solidPad) => {
  let placed = 0;
  for (let i = 0; i < count * 20 && placed < count; i++) {
    const I = islands[Math.floor(rng() * islands.length)];
    const a = rng() * Math.PI * 2, rr = Math.sqrt(rng()) * 0.86;
    const x = I.x + Math.cos(a) * I.rx * rr, z = I.z + Math.sin(a) * I.rz * rr;
    if (islandAt(x, z) < 0 || pathDist(x, z, route).d < solidPad) continue;
    if (bridges.some((b) => segDist(x, z, b.a[0], b.a[1], b.b[0], b.b[1]).d < b.w / 2 + 4)) continue;
    if (Math.hypot(x - hole.x, z - hole.z) < 24 || Math.hypot(x - tee.x, z - tee.z) < 20) continue;
    if (props.some((p) => Math.hypot(p.x - x, p.z - z) < pad)) continue;
    props.push({ kind, x, z, y: heightAt(x, z), s: s0 + rng() * (s1 - s0), rot: rng() * Math.PI * 2, v: Math.floor(rng() * 1000) });
    placed++;
  }
};
scatter('palm', 10, 8, 0.9, 1.3, 15);
scatter('tree', 8, 8, 0.9, 1.4, 15);
scatter('autumntree', 6, 8, 0.9, 1.3, 15);
scatter('rock', 9, 8, 0.8, 1.4, 14);
scatter('bush', 26, 3, 0.7, 1.2, 12);
scatter('plant', 24, 3, 0.8, 1.4, 11);
scatter('flowers', 30, 2.5, 0.8, 1.2, 4);
scatter('grass', 90, 1.6, 0.7, 1.3, 10.5);

export default {
  id: 'sky', name: 'Sky Islands', par: 4, theme: 'sky', music: 'sky',
  describe: 'Island hop to the green. Carts cross on the bridges; a brave ball can fly the gaps.',
  bounds: { minX: -64, maxX: 84, minZ: -40, maxZ: 344 }, cell: 2.5,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) },
  killY: -45, waterY: null, ponds: [], lakes: [], path: route,
  heightAt, surfaceAt, maskAt, terrainMaskAt, inWater: () => false,
  props, decks, islands, bridges,
  islandE, edgeLimit,
};
