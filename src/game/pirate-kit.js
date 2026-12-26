// Models shared by the pirate holes: barrels, cannons, skulls, ships, lanterns, crates and treasure.
import * as THREE from 'three';
import { Kit, build, merge, mat4, loft, slab, hash } from './puzzle-kit.js';

export const PLANK = ['#9c6b3f', '#8a5a34', '#a97848', '#7f5230'], DARK = '#5b3a22', BONE = '#efe6cf', ROPE = '#d9c18a', IRON = '#34363f';
export const barrel = (k, c = 0) => {
  k.lathe(0, 0, 0, [[0, 0], [1.05, 0], [1.3, 0.8], [1.35, 1.45], [1.3, 2.1], [1.05, 2.9], [0.95, 2.9], [0.95, 2.75], [0, 2.75]], (x, y, z) => PLANK[(Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 16) + c) % 4], 16);
  for (const [y, r] of [[0.45, 1.23], [1.45, 1.38], [2.45, 1.23]]) k.torus(0, y, 0, r, 0.09, IRON);
};
export const cannon = (k) => {
  // Muzzle towards +z.
  k.within(mat4(0, 1.9, 0, Math.PI / 2 - 0.06), () => k.lathe(0, -2.6, 0, [[0, 0], [0.5, 0.1], [1.15, 0.5], [1.2, 1.4], [1.05, 1.6], [1, 3.4], [1.08, 3.5], [0.9, 5.2], [1.15, 5.5], [1.1, 5.9], [0.7, 5.9], [0.7, 5.2], [0, 5.2]], IRON, 18));
  k.ball(0, 1.95, -3, 0.38, IRON);
  for (const s of [-1, 1]) {
    k.box(s * 1.35, 1.1, -0.6, 0.35, 1.5, 3.8, '#8a5a34').box(s * 1.35, 1.9, 0.5, 0.35, 0.6, 1.4, '#8a5a34');
    for (const z of [0.9, -1.9]) k.cyl(s * 1.75, 0.65, z, 0.7, 0.7, 0.4, DARK, 14, 0, 0, Math.PI / 2).cyl(s * 1.98, 0.65, z, 0.22, 0.22, 0.12, '#d9a520', 10, 0, 0, Math.PI / 2);
  }
  k.box(0, 0.65, 0.9, 3.4, 0.3, 0.3, IRON).box(0, 0.65, -1.9, 3.4, 0.3, 0.3, IRON);
};
export const skullFace = (k, s = 1) => k.within(mat4(0, 0, 0, 0, 0, 0, s), () => {
  k.ball(0, 0.35, 0, 1, BONE, 0.95, 0.5).round(0, -0.6, 0.02, 1.1, 0.6, 0.8, 0.15, BONE);
  for (const e of [-1, 1]) k.ball(e * 0.4, 0.35, 0.36, 0.28, '#1b1726', 1, 0.6);
  k.add(new THREE.ConeGeometry(0.13, 0.25, 3), '#1b1726', mat4(0, -0.05, 0.5));
  for (let i = -2; i <= 2; i++) k.box(i * 0.19, -0.75, 0.42, 0.05, 0.3, 0.05, '#1b1726');
});

/** A ship's lantern hanging from (x, y, z). */
export const lantern = (k, x, y, z, s = 1) => k.within(mat4(x, y, z, 0, 0, 0, s), () => {
  k.torus(0, 0, 0, 0.22, 0.05, '#d9a520', 0).lathe(0, -0.55, 0, [[0.75, 0], [0.3, 0.35], [0, 0.4]], '#d9a520', 8);
  k.cyl(0, -1.15, 0, 0.5, 0.42, 1.2, '#ffe08a', 8).cyl(0, -1.8, 0, 0.56, 0.5, 0.18, '#d9a520', 8);
  for (let i = 0; i < 4; i++) k.box(Math.cos(i * 1.571 + 0.4) * 0.5, -1.15, Math.sin(i * 1.571 + 0.4) * 0.5, 0.08, 1.2, 0.08, DARK);
});

/** A planked crate standing on y, `s` wide. */
export const crate = (k, x, y, z, s, ry = 0, c = 0) => k.within(mat4(x, y + s / 2, z, 0, ry, 0, s), () => {
  k.box(0, 0, 0, 0.94, 0.94, 0.94, PLANK[c % 4]);
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(a * 0.45, b * 0.45, 0, 0.12, 0.12, 1, DARK).box(a * 0.45, 0, b * 0.45, 0.12, 1, 0.12, DARK).box(0, a * 0.45, b * 0.45, 1, 0.12, 0.12, DARK);
  for (const b of [-1, 1]) k.box(0, 0, b * 0.48, 0.1, 1.15, 0.05, DARK, 0, 0, 0.78).box(b * 0.48, 0, 0, 0.05, 1.15, 0.1, DARK, 0.78);
});

/** An open chest full of gold. */
export const chest = (k) => {
  k.round(0, 0.8, 0, 3.4, 1.6, 2.2, 0.12, PLANK[0]);
  for (const x of [-1.25, 0, 1.25]) k.box(x, 0.8, 0, 0.3, 1.66, 2.28, '#d9a520');
  k.within(mat4(0, 1.6, -1.1, -1.05), () => {
    k.add(new THREE.CylinderGeometry(1.1, 1.1, 3.4, 14, 1, false, 0, Math.PI), PLANK[2], mat4(0, 0, 1.1, 0, 0, Math.PI / 2));
    for (const x of [-1.25, 0, 1.25]) k.add(new THREE.CylinderGeometry(1.16, 1.16, 0.3, 14, 1, false, 0, Math.PI), '#d9a520', mat4(x, 0, 1.1, 0, 0, Math.PI / 2));
  });
  k.ball(0, 1.6, 0, 1.45, '#ffd23f', 0.5, 0.7).round(0, 1.25, 1.18, 0.6, 0.7, 0.2, 0.08, '#d9a520');
  k.ball(0.7, 2.1, 0.2, 0.26, '#ff4b6e').ball(-0.6, 2.15, -0.1, 0.24, '#3fd0ff');
};

/** A heap of coins, jewels and a goblet, `r` across the base. */
export const hoard = (k, r = 5, seed = 0) => {
  k.lathe(0, -0.3, 0, [[r, 0], [r * 0.8, r * 0.17], [r * 0.45, r * 0.36], [0, r * 0.48]], '#ffd23f', 14);
  for (let i = 0; i < 16 + r * 5; i++) { const a = i * 2.4, q = r * (0.15 + hash(i, seed) * 0.85), y = r * 0.46 * (1 - (q / r) ** 1.2) - 0.12; k.cyl(Math.cos(a) * q, y, Math.sin(a) * q, 0.42, 0.42, 0.12, i % 3 ? '#ffe680' : '#f2b81e', 7, hash(i, 1) - 0.5, 0, hash(i, 2) - 0.5); }
  for (let i = 0; i < 6; i++) k.add(new THREE.OctahedronGeometry(0.42), ['#ff4b6e', '#3fd0ff', '#7be36b'][i % 3], mat4(Math.cos(i * 1.9 + seed) * r * 0.5, r * 0.27, Math.sin(i * 1.9 + seed) * r * 0.5, i, i, 0));
  k.lathe(r * 0.3, r * 0.26, r * 0.35, [[0.5, 0], [0.12, 0.15], [0.12, 0.6], [0.55, 0.9], [0.6, 1.5], [0.5, 1.5]], '#f2b81e', 10);
};

/** The planked shell of a ship along z from z0 (stern) to z1 (bow), measured from its waterline at y = 0. half(u) and top(u) give its half width and height. */
export function hull(k, { z0, z1, half, top, keel = -2, rows = 8, seg = 20, planks = PLANK, stripe = '#c0392b', stripeRow = 5, trim = '#d9a520', skipRow = () => false }) {
  const at = (s, u, v) => { const h = top(u), y = keel + v * (h - keel); return [s * half(u) * (0.72 + 0.28 * Math.sin(Math.min(1, v * 1.25) * 1.571)), y, z0 + u * (z1 - z0)]; };
  for (const s of [-1, 1]) {
    for (let r = 0; r < rows; r++) for (let i = 0; i < seg; i++) {
      if (skipRow(s, i / seg, r)) continue;
      k.parts.push(loft([[at(s, i / seg, r / rows), at(s, i / seg, (r + 0.96) / rows)], [at(s, (i + 1) / seg, r / rows), at(s, (i + 1) / seg, (r + 0.96) / rows)]], r === stripeRow ? stripe : planks[(r * 2 + Math.floor(i / 4)) % planks.length], {}).applyMatrix4(k.base || mat4()));
    }
    k.tube(Array.from({ length: 13 }, (_, i) => at(s * 1.012, i / 12, 1)), 0.28, trim, 24, 6);
  }
}

/** A square sail hanging from (0, y, z), bellied towards +z. torn: 0..1. */
export function sail(k, y, z, w, h, { colors = ['#f3e9cc', '#e7d9b4'], torn = 0, seed = 0, belly = 1.7, rows = 5, cols = 8 } = {}) {
  const at = (i, j) => { const u = i / cols - 0.5, v = j / rows; return [u * w * (1 - v * 0.08), y - v * h, z + Math.sin(v * Math.PI) * belly + 0.25 - Math.abs(u) * 0.8]; };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if (!(j > 1 && hash(i + seed, j) < torn)) k.parts.push(loft([[at(i, j), at(i + 1, j)], [at(i, j + 1), at(i + 1, j + 1)]], colors[i % colors.length]).applyMatrix4(k.base || mat4()));
}

/** A small ship at anchor, about 17 m long, its waterline at y = 0. Draw it double sided. */
export function sloop(k, { sails = ['#f3e9cc', '#e7d9b4'], stripe = '#c0392b', furled = false } = {}) {
  hull(k, { z0: -8, z1: 9, half: (u) => 3.2 * Math.sin(Math.min(1, 0.32 + u * 0.9) * Math.PI * (u > 0.5 ? 0.82 : 0.6)) * (1 - Math.max(0, u - 0.55) * 1.9) + 0.12, top: (u) => 2.4 + Math.max(0, 0.3 - u) * 6 + Math.max(0, u - 0.7) * 3, keel: -1, rows: 6, seg: 12, stripe, stripeRow: 4 });
  k.box(0, 1.7, 0, 4.4, 0.2, 14, PLANK[2]).box(0, 2.9, -7.9, 4.6, 2.6, 0.4, PLANK[1]);
  for (const s of [-1, 1]) k.round(s * 1.1, 3.1, -8.15, 1, 1, 0.2, 0.1, '#ffd97a');
  for (const [z, h, w] of [[-2.6, 12, 6.4], [3.6, 10.5, 5.4]]) {
    k.cyl(0, h / 2 + 1, z, 0.16, 0.26, h, DARK, 8);
    for (const [y, q, t] of [[h - 0.6, w * 0.75, 3.4], [h - 4.6, w, 4]]) { k.cyl(0, y, z + 0.3, 0.1, 0.1, q + 0.8, DARK, 6, 0, 0, Math.PI / 2); if (furled) k.cyl(0, y - 0.3, z + 0.35, 0.3, 0.3, q, sails[0], 8, 0, 0, Math.PI / 2); else sail(k, y, z + 0.3, q, t, { colors: sails, belly: 0.8, rows: 4, cols: 6 }); }
    k.box(0.7, h + 1.2, z, 1.4, 0.7, 0.06, '#1d1d22');
  }
  k.cyl(0, 3.8, 10.4, 0.08, 0.16, 5, DARK, 6, 1.2);
}

/** A bone man's top half, standing on y = 0 and looking towards +z: skull, ribs and hips. Arms are left to the caller. */
export const bones = (k) => {
  k.within(mat4(0, 5.2, 0.1), () => skullFace(k, 1));
  k.cyl(0, 2.9, 0, 0.2, 0.24, 3.2, BONE, 7).round(0, 1.3, 0, 1.7, 0.7, 0.8, 0.25, BONE).rod([-1.35, 4, 0], [1.35, 4, 0], 0.2, BONE);
  for (let i = 0; i < 4; i++) k.torus(0, 3.7 - i * 0.48, 0.05, 0.95 - i * 0.09, 0.12, BONE);
  for (const s of [-1, 1]) k.rod([s * 0.55, 1.2, 0], [s * 0.6, 0, 0.1], 0.2, BONE);
};

/** A low wall of rounded logs, stones or planks for walls(): body, cap and posts, in a unit box. */
export const railGeo = ({ body, cap, post, base = body }) => merge([slab(-1, 0.55, 0.86, body), slab(0.55, 1, 1.2, cap), slab(-1, -0.35, 1, base), ...[-0.9, 0.9].map((z) => new Kit().box(0, 0, z, 2.3, 2.16, 0.16, post).parts[0])]);

/** Glowing balls that light up a string from a to b. */
export const garland = (k, a, b, n, sag = 1.6, color = '#ffe08a') => {
  const p = (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * sag, a[2] + (b[2] - a[2]) * u];
  k.tube(Array.from({ length: 7 }, (_, i) => p(i / 6)), 0.07, DARK, 12, 5);
  for (let i = 1; i < n; i++) { const q = p(i / n); k.ball(q[0], q[1] - 0.4, q[2], 0.36, color); }
};
export { build };
