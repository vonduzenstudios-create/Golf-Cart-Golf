// Scenery pieces shared by the holes of the Castle world: heraldry, torches, towers, banks, banners and hedges.
import * as THREE from 'three';
import { solidsOf, hullGeo, onWall, hash, box, cyl, rbox, orb, ringGeo, lathe, cutout, tint, tunnelMouth } from './adventure-decor-kit.js';

const OAK = '#6b4a2c', IRON = '#3b3f4b', GOLD = '#ffd23f';

// Heraldic shapes, about 2 units across.
export const SHIELD = [[-1, 1.1], [1, 1.1], [1, 0.1], [0.72, -0.62], [0, -1.25], [-0.72, -0.62], [-1, 0.1]];
export const CROWN = [[-0.7, -0.45], [0.7, -0.45], [0.8, 0.5], [0.4, 0.05], [0, 0.65], [-0.4, 0.05], [-0.8, 0.5]];
export const SWORD = [[-0.1, 1], [0.1, 1], [0.12, -0.15], [0.45, -0.15], [0.45, -0.33], [0.1, -0.33], [0.1, -0.7], [-0.1, -0.7], [-0.1, -0.33], [-0.45, -0.33], [-0.45, -0.15], [-0.12, -0.15]];
export const DRAGON = [[-0.75, -0.1], [-0.35, 0.05], [-0.3, 0.35], [-0.62, 0.78], [-0.1, 0.55], [0.1, 0.85], [0.3, 0.5], [0.72, 0.7], [0.55, 0.2], [0.75, -0.2], [0.45, -0.55], [0.1, -0.7], [0.3, -0.35], [0.1, -0.2], [-0.2, -0.3]];

/** A shield with an emblem, facing -z before the matrix is applied. */
export function shield(bag, field, emblem, color, at, s = 1) {
  bag.within(at, (b) => b.within([0, 0, 0, 0, Math.PI, 0, s], (k) => {
    k.add(cutout(SHIELD.map(([x, y]) => [x * 1.14, y * 1.12]), 0.16), GOLD);
    k.add(cutout(SHIELD, 0.2), field, 0, 0, 0.06);
    if (emblem) k.add(cutout(emblem, 0.14, 0.03), color, 0, 0, 0.22);
  }));
}
/** A wall torch leaning out of a wall whose outward normal is (nx, nz). Its flame is added to `spots`. */
export function torch(bag, spots, x, y, z, nx, nz) {
  bag.soft(cyl(0.1, 0.14, 1.3, 8), OAK, x - nx * 0.45, y, z - nz * 0.45, nz * -0.35, 0, nx * 0.35).soft(cyl(0.36, 0.22, 0.4, 10), IRON, x - nx * 0.68, y + 0.68, z - nz * 0.68);
  spots.push([x - nx * 0.68, y + 0.95, z - nz * 0.68, 0.75]);
}

/** A round tower standing on y: coursed stone, corbels, merlons, a pointed roof and a gilt finial. */
export function roundTower(bag, x, y, z, r, h, { stone, dark, roof, foot = 6, windows = '#22242c', tall = 1 }) {
  bag.add(cyl(r, r + 0.5, h + foot, 18, Math.max(3, Math.round((h + foot) / 1.9))), (px, py, pz) => stone[Math.floor(hash(Math.floor(Math.atan2(pz - z, px - x) * 2.86 + (Math.floor(py / 1.6) % 2) * 0.5), Math.floor(py / 1.6) + x) * stone.length)], x, y + (h - foot) / 2, z);
  bag.soft(lathe([[r, 0], [r + 0.9, 1.1], [r + 0.9, 2.6], [r + 0.5, 2.6]], 18), dark, x, y + h - 1.4, z);
  for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; bag.add(rbox(1.5, 1.4, 0.8, 0.08), stone[k % stone.length], x + Math.sin(a) * (r + 0.5), y + h + 1.8, z + Math.cos(a) * (r + 0.5), 0, a, 0); }
  if (roof) bag.soft(lathe([[r + 0.6, 0], [r - 0.6, 1.4 * tall], [r * 0.45, 5.6 * tall], [0.08, 10 * tall]], 18), roof, x, y + h + 1.6, z).soft(orb(0.4, 8), GOLD, x, y + h + 1.7 + 10 * tall, z);
  for (let k = 0; k < 5; k++) { const a = k * 1.26 + 0.6; bag.add(box(0.7, 2.1, 0.3), windows, x + Math.sin(a) * (r + 0.14), y + h * (0.45 + (k % 2) * 0.22), z + Math.cos(a) * (r + 0.14), 0, a, 0); }
}

/** Draws every corner bank as a solid wedge. `face(bag, bank)` decorates it, drawn at the middle of its face looking into the lane. */
export function banks(bag, course, color, top, face) {
  for (const s of solidsOf(course, 'bank')) {
    const { x, z, ix, iz, cut, y, h } = s.bank;
    bag.add(hullGeo(s), (px, py) => (py > y + h - 0.2 ? top : color));
    if (face) bag.within([x + (ix * cut) / 2, y + h / 2, z + (iz * cut) / 2, 0, Math.atan2(ix, iz), 0], (b) => face(b, s.bank));
  }
}

/** A swallow-tailed cloth banner hanging from (0, 0), 1.9 wide, facing -z. */
export function banner(bag, color, trim, at, len = 3.8) {
  bag.within(at, (b) => b.soft(cyl(0.09, 0.09, 2.5, 6), GOLD, 0, 0.05, -0.18, 0, 0, Math.PI / 2).add(cutout([[-0.95, 0], [0.95, 0], [0.95, 0.8 - len], [0, -len], [-0.95, 0.8 - len]], 0.08, 0), color, 0, 0, -0.16).add(box(0.36, len - 0.8, 0.1), trim, 0, (0.8 - len) / 2, -0.2));
}

/** tunnelMouth() for a portal facing any way. */
export const mouth = (bag, p, style) => tunnelMouth(bag, { ...p, x: p.x + Math.sin(p.yaw) * 1.9, z: p.z + Math.cos(p.yaw) * 1.9 - 1.9 }, style);

const LEAF = ['#2f8a45', '#37984d', '#2a7d3f', '#41a656'];
/** A clipped hedge, w x h x d, with its surface roughed up into leaves. `roses` dots flowers over it in the given colours. */
export function hedge(bag, w, h, d, at, { leaf = LEAF, roses = null, density = 0.22, seed = 1 } = {}) {
  const geo = box(w, h, d, Math.max(1, Math.round(w / 1.3)), Math.max(1, Math.round(h / 1.1)), Math.max(1, Math.round(d / 1.3))), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    // Corners shared by two faces have to move together, so the shove depends on where the point is.
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = (a) => (hash(x * 1.3 + y * 3.7 + a, z * 2.1 + seed) - 0.5) * 0.34;
    p.setXYZ(i, x + k(1), y + (y > 0 ? k(2) : 0), z + k(3));
  }
  bag.within(at, (b) => {
    b.add(geo, (x, y, z) => leaf[Math.floor(hash(Math.round(x * 1.7), Math.round(y * 1.9) + Math.round(z * 1.7) * 5) * leaf.length)]);
    if (!roses) return;
    const n = Math.round(w * h * density);
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
      const c = roses[Math.floor(hash(i, seed + 9) * roses.length)], x = (hash(i, seed + s) - 0.5) * (w - 0.5), y = (hash(i + 50, seed + s) - 0.45) * (h - 0.5);
      b.soft(orb(0.3, 6), c, x, y, s * (d / 2 + 0.1)).soft(orb(0.15, 5), tint(c, 0.75), x, y, s * (d / 2 + 0.32));
    }
  });
}

/** A ring of stone beads and rails used as kerbs and well rims. */
export const kerb = (bag, x, y, z, r, color, n = Math.round(r * 3)) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; bag.soft(rbox(((Math.PI * 2 * r) / n) * 0.94, 0.45, 0.8, 0.12), tint(color, 0.93 + hash(i, r) * 0.12), x + Math.sin(a) * r, y, z + Math.cos(a) * r, 0, a, 0); } };

/** Merlons along the outer half of a planWalls() wall. */
export function merlons(bag, w, colors, { step = 2.6, keep = 1, h = 1.7 } = {}) {
  for (let a = w.a + 1; a < w.b; a += step) if (hash(a, w.x0 + w.z0) < keep) bag.add(rbox(1.5, h, 1, 0.08), colors[Math.floor(hash(a, w.x0) * colors.length)], onWall(w, a, w.y1 + w.cap * 0.75 + h / 2 - 0.35, w.t * 0.72));
}
export const chainTo = (bag, from, to, color = IRON) => {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), n = Math.max(2, Math.round(a.distanceTo(b) / 0.7));
  for (let i = 0; i < n; i++) { const p = a.clone().lerp(b, (i + 0.5) / n); bag.soft(ringGeo(0.28, 0.09, Math.PI * 2, 8), color, p.x, p.y, p.z, 0, i % 2 ? Math.PI / 2 : 0, 0); }
};
