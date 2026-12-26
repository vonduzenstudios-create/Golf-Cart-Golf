// Treehouse scenery: the old oak and its leaves, plank platforms, the den, squirrels, the robin's nest, the gutters and
// the lookout, with the garden a long way down. Colliders and movement live in shared/courses/treehouse.js.
import * as THREE from 'three';
import { mat4 } from '../toon.js';
import { drawMovers } from '../adventure-decor-kit.js';
import { Kit, deckMat, dish, sticker, words, byKind } from '../household-kit.js';
import { Sculpt } from '../sculpt.js';
import { gardenFence, house, farTrees, leaf, hash } from '../yard-kit.js';

const INK = '#22242c', BARK = ['#7a5434', '#6b482c', '#86603c'], WOOD = ['#cfa066', '#c0915a', '#d6a970', '#b58450'], LEAVES = ['#5fae3c', '#4f9a34', '#74c048', '#66b440'], ROPE = '#e0c890', LAWN = -62;
const bark = (x, y, z) => BARK[Math.floor(hash(Math.floor(Math.atan2(z, x) * 5), Math.floor(y / 5)) * 3)];

function limb(k, pts, r0, r1, seg = 14) {
  // A branch that tapers along its length.
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(curve, seg, 1, 12, false), P = g.attributes.position, c = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) { curve.getPointAt(i / seg, c); const r = r0 + (r1 - r0) * (i / seg); for (let j = 0; j <= 12; j++) { const n = i * 13 + j; P.setXYZ(n, c.x + (P.getX(n) - c.x) * r, c.y + (P.getY(n) - c.y) * r, c.z + (P.getZ(n) - c.z) * r); } }
  k.add(g, (x, y, z) => BARK[Math.floor(hash(Math.floor((x + z) / 3), Math.floor(y / 4)) * 3)]);
}

function tree(course, group) {
  const k = new Kit(), T = course.trunk, L = course.lookout, N = course.nest;
  // The oak itself, from the lawn to the crown.
  k.lathe(T.x, LAWN, T.z, [[24, 0], [17, 5], [13, 16], [11, 34], [9.6, 52], [course.trunk.core, 62], [course.trunk.core, 74], [8, 100], [6, 124]], bark, 22);
  for (let i = 0; i < 9; i++) { const a = i * 0.7; limb(k, [[T.x + Math.cos(a) * 10, LAWN + 12, T.z + Math.sin(a) * 10], [T.x + Math.cos(a) * 20, LAWN + 3, T.z + Math.sin(a) * 20], [T.x + Math.cos(a) * 32, LAWN - 2, T.z + Math.sin(a) * 32]], 4, 1.6, 7); }
  // Boughs that hold up the platforms, and the ones overhead.
  for (const p of [
    [[T.x, -30, T.z], [40, -14, 104], [8, -4, 101]], [[30, -10, 103], [6, -8, 60], [0, -3, 12]], [[T.x, -34, T.z], [70, -24, 60], [N.x, -13, N.z]], [[T.x, 24, T.z], [40, 40, 120], [6, 46, 122]], [[T.x, 28, T.z], [104, 44, 80], [122, 50, 46]],
    [[T.x, 32, T.z], [80, 48, 140], [96, 54, 160]], [[T.x, 26, T.z], [58, 42, 70], [44, 48, 40]], [[34, 38, 118], [10, 36, 90], [-4, 25.5, 63], [-20, 22, 50]], [[N.x, -13, N.z], [90, -14, -18], [118, -15, -20]],
  ]) limb(k, p, 5, 1.8);
  // The neighbouring ash under the lookout.
  k.lathe(L.x + 6, LAWN, L.z + 6, [[13, 0], [9, 6], [7.4, 26], [7, 40], [10, 44]], bark, 18);
  for (let i = 0; i < 7; i++) { const a = i * 0.9; limb(k, [[L.x + 6, LAWN + 30, L.z + 6], [L.x + 6 + Math.cos(a) * 9, LAWN + 38, L.z + 6 + Math.sin(a) * 9], [L.x + Math.cos(a) * 17, course.levels.look - 1, L.z + Math.sin(a) * 17]], 2.4, 1.3, 6); }
  limb(k, [[L.x + 6, LAWN + 20, L.z + 6], [156, -36, 40], [150, course.levels.turn - 2, -4]], 3.6, 1.6);
  // Hollows in the trunk where the squirrels live.
  for (const m of course.movers.filter((q) => q.id === 'squirrel')) k.within(mat4(T.x, 0, T.z, 0, -m.a, 0), (q) => { q.add(new THREE.SphereGeometry(2.7, 16, 10), '#1c130d', mat4(T.core - 1.6, 2.4, 0, 0, 0, 0, 1, 1.1, 1)).torus(T.core - 0.1, 2.4, 0, 2.75, 0.55, BARK[2], 0, Math.PI / 2); });
  group.add(k.mesh({ outline: 0.09 }));

  // Leaves: big soft clumps overhead and round the platforms, kept clear of every lane and of the camera above it.
  const c = new Kit(), away = (x, z) => Math.min(...course.areas.map((a) => (a.r ? Math.hypot(x - a.cx, z - a.cz) - a.r : Math.hypot(Math.max(a.x0 - x, 0, x - a.x1), Math.max(a.z0 - z, 0, z - a.z1)))));
  let n = 0;
  for (let i = 0; i < 420 && n < 120; i++) {
    const x = -50 + hash(i, 1) * 250, z = -60 + hash(i, 2) * 220, d = away(x, z), r = 6 + hash(i, 3) * 7;
    if (d < r + 1.5) continue;
    const near = course.heightAt(x, z), y = near - 6 - hash(i, 4) * 22;
    c.add(new THREE.IcosahedronGeometry(r, 2), LEAVES[i % 4], mat4(x, y, z, i, i * 2, 0, 1.1, 0.72, 1.1));
    n++;
  }
  for (const [x, y, z, r] of [[72, 66, 110, 34], [36, 58, 124, 24], [104, 60, 150, 24], [112, 62, 66, 20], [40, 60, 50, 18], [8, 54, 128, 17], [78, 78, 88, 26], [-22, 38, 44, 13], [126, 60, 42, 15], [98, 70, 116, 24]]) for (let i = 0; i < 4; i++) c.add(new THREE.IcosahedronGeometry(r * (0.55 + hash(i, x) * 0.25), 2), LEAVES[(i + r) % 4], mat4(x + (hash(i, y) - 0.5) * r * 1.3, y + (hash(i, z) - 0.5) * r * 0.5, z + (hash(i, r) - 0.5) * r * 1.3, i, 0, 0, 1, 0.75, 1));
  group.add(c.mesh({ outline: 0.12, shadow: false }));
  // Sprays of oak leaves and acorns along the edges.
  const s = new Kit();
  for (let i = 0, m = 0; i < 300 && m < 34; i++) {
    const x = -24 + hash(i, 11) * 200, z = -40 + hash(i, 12) * 170, d = away(x, z);
    if (d < 2.2 || d > 5) continue;
    m++;
    const y = course.heightAt(x, z) - 1.2;
    for (let j = 0; j < 5; j++) leaf(s, mat4(x, y, z, 0, j * 1.3 + i, 0.35), 4.6, 2.4, LEAVES[(i + j) % 4], { notch: 0.35, droop: 0.35, rib: '#a8d878' });
    if (m % 2) s.lathe(x + 0.6, y - 0.3, z, [[0, 0], [0.7, 0.3], [0.95, 1.1], [0.95, 1.7]], '#c88a3a', 12).lathe(x + 0.6, y + 1.3, z, [[1.1, 0], [1.15, 0.4], [0.5, 1], [0.12, 1.1], [0.12, 1.7], [0, 1.7]], '#8a6238', 12);
  }
  group.add(s.mesh());
}

// ------------------------------------------------------------------ platforms, rails and boards
function timber(course, group) {
  const k = new Kit(), A = course.area;
  // A thick frame and joists under each level platform.
  for (const a of [A.tee, A.den, A.turn]) {
    const y = course.heightAt((a.x0 + a.x1) / 2, (a.z0 + a.z1) / 2), w = a.x1 - a.x0, d = a.z1 - a.z0, x = (a.x0 + a.x1) / 2, z = (a.z0 + a.z1) / 2;
    k.box(x, y - 0.75, z, w - 0.2, 1, d - 0.2, WOOD[3]);
    for (const s of [-1, 1]) k.round(x + s * (w / 2), y - 0.7, z, 1, 1.7, d + 1, 0.2, WOOD[1]).round(x, y - 0.7, z + s * (d / 2), w + 1, 1.7, 1, 0.2, WOOD[1]);
    for (let i = 0; i < 5; i++) k.round(x, y - 1.9, a.z0 + 3 + (i / 4) * (d - 6), w - 2, 1.4, 1, 0.2, '#8a6038');
  }
  for (const [a, y] of [[A.trunk, course.levels.trunk], [A.look, course.levels.look - 0.5]]) {
    k.cyl(a.cx, y - 0.95, a.cz, a.r - 0.1, a.r - 1, 1.2, WOOD[3], 44);
    for (let i = 0; i < 10; i++) { const t = (i / 10) * Math.PI * 2; k.rod([a.cx + Math.cos(t) * (a.r - 1.5), y - 1.6, a.cz + Math.sin(t) * (a.r - 1.5)], [a.cx + Math.cos(t) * 9, y - 11, a.cz + Math.sin(t) * 9], 0.7, BARK[i % 3]); }
  }
  for (const [i, d] of byKind(course, 'log').entries()) k.within(deckMat(d), (q) => {
    const L = d.hz * 2;
    q.cyl(0, 0.75, 0, 0.72, 0.72, L, BARK[i % 3], 10, Math.PI / 2).cyl(0, -0.55, 0, 0.62, 0.62, L, BARK[(i + 1) % 3], 10, Math.PI / 2);
    for (const s of [-1, 1]) q.cyl(0, 0.2, s * (d.hz - 0.6), 0.6, 0.7, d.hy * 2 + 0.9, BARK[2], 10).cyl(0, d.hy + 0.68, s * (d.hz - 0.6), 0.48, 0.48, 0.1, '#e8c48a', 10);
  });
  for (const [i, d] of byKind(course, 'twigs').entries()) k.within(deckMat(d), (q) => { for (let j = 0; j < 7; j++) { const h = hash(i, j), t = hash(j, i); q.rod([(h - 0.5) * 1.6, -d.hy + 0.4 + (j / 7) * d.hy * 2, -d.hz * 1.2], [(t - 0.5) * 1.8, -d.hy + 0.4 + (((j * 3) % 7) / 7) * d.hy * 2, d.hz * 1.2], 0.26, ['#a8834a', '#8a6a3a', '#c09a5c', '#74552e'][j % 4], 0.18); } });
  for (const d of byKind(course, 'board')) k.within(deckMat(d), (q) => { const L = d.hz * 2; for (const s of [-1, 1]) q.round(0, s * d.hy * 0.5, 0, 0.8, d.hy - 0.08, L, 0.15, s > 0 ? '#5fb0c8' : '#4f9cb4'); for (const z of [-d.hz + 0.5, d.hz - 0.5]) q.round(0, 0.3, z, 1.3, d.hy * 2 + 0.8, 1, 0.2, WOOD[1]); q.round(0, d.hy + 0.1, 0, 1.2, 0.35, L, 0.12, WOOD[2]); });
  for (const d of byKind(course, 'plankbank')) k.within(deckMat(d), (q) => { const L = d.hz * 2, n = Math.round(L / 7); for (const s of [-1, 1]) q.round(0, s * d.hy * 0.5, 0, 1.1, d.hy - 0.06, L, 0.18, s > 0 ? '#e9a94f' : '#f2b75f'); for (let j = 0; j <= n; j++) q.round(0, 0.3, -d.hz + 0.8 + (j / n) * (L - 1.6), 1.6, d.hy * 2 + 0.6, 1, 0.2, '#c9853a'); });
  // Gutters: zinc troughs with rolled lips and brackets.
  for (const d of byKind(course, 'gutter')) k.within(deckMat(d), (q) => q.round(0, -0.1, 0, 0.6, d.hy * 2 - 0.2, d.hz * 2, 0.2, '#8fa6b4').rod([0, d.hy, -d.hz], [0, d.hy, d.hz], 0.5, '#b8cad4'));
  for (const [a, alongX] of [[A.gutter1, true], [A.gutter2, false]]) for (let i = 0; i < 6; i++) {
    const u = (i + 0.5) / 6, x = alongX ? a.x0 + 2 + u * (a.x1 - a.x0 - 2) : (a.x0 + a.x1) / 2, z = alongX ? (a.z0 + a.z1) / 2 : a.z0 + u * (a.z1 - a.z0), y = course.heightAt(x, z), w = alongX ? a.z1 - a.z0 : a.x1 - a.x0;
    k.within(mat4(x, y, z, 0, alongX ? Math.PI / 2 : 0, 0), (q) => q.torus(0, 0.3, 0, w / 2 + 0.6, 0.38, '#5f7480', 0, 0, Math.PI, Math.PI).add(new THREE.CylinderGeometry(w / 2, w / 2, (alongX ? 40 : 64) / 6 + 0.4, 18, 1, true, Math.PI / 2, Math.PI), '#7f97a6', mat4(0, -0.3, 0, Math.PI / 2, Math.PI, 0, 1, 1, 0.42)));
  }
  group.add(k.mesh());

  // The bough: a great round limb whose top is the ground you drive on.
  const B = course.bough, rows = 30, pos = [], idx = [], m = 11;
  for (let i = 0; i <= rows; i++) { const z = B.z0 + ((B.z1 - B.z0) * i) / rows; for (let j = 0; j <= m; j++) { const a = (j / m) * Math.PI, u = Math.cos(a), x = (B.x0 + B.x1) / 2 + u * 7 * (1 + 0.1 * Math.sin(a)), y = B.y(u > 0 ? B.x1 - 0.1 : B.x0 + 0.1, z) - Math.sin(a) * (8.5 + Math.sin(z * 0.2)) - (Math.abs(u) > 0.99 ? -0.05 : 0); pos.push(x, y, z); if (i < rows && j < m) { const n = i * (m + 1) + j; idx.push(n, n + m + 1, n + 1, n + 1, n + m + 1, n + m + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx.concat(idx.slice().reverse())); g.computeVertexNormals();
  const b = new Kit(); b.add(g, (x, y, z) => BARK[Math.floor(hash(Math.floor((x - 58) * 0.7 + y * 0.4), Math.floor(z / 7)) * 3)]);
  for (const q of course.knots) { const y = B.y(q.x, q.z); b.torus(q.x, y - 0.05, q.z, 2, 0.3, '#5f4026').torus(q.x, y + 0.02, q.z, 1.1, 0.24, '#a37a4c').ball(q.x, y - 0.1, q.z, 0.55, '#5f4026', 0.5); }
  for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, z = 2 + i * 5.2; b.ball(58 + s * 7.3, B.y(58 + s * 6.9, z) - 0.6, z, 1.1 + hash(i, 3) * 0.7, i % 3 ? '#7fb84e' : '#93c95e', 0.5, 1.6); if (i % 4 === 1) for (let j = 0; j < 3; j++) b.lathe(58 + s * (7.9 + j * 0.5), B.y(58 + s * 6.9, z) - 1 + j * 0.3, z + 1.6 * j, [[0.25, 0], [0.22, 1], [1, 1.1], [0.7, 1.7], [0, 1.9]], '#f0dcb8', 10); }
  group.add(b.mesh());
}

function ropeBridges(course, group) {
  const k = new Kit();
  const span = (axis, a, b, mid, hw, y) => {
    const n = Math.round((b - a) / 1.8), P = (v, side, h) => (axis === 'z' ? [mid + side, y(v) + h, v] : [v, y(v) + h, mid + side]);
    for (let i = 0; i < n; i++) { const v = a + ((i + 0.5) / n) * (b - a), t = Math.atan2(y(v + 0.5) - y(v - 0.5), 1), p = P(v, 0, 0.02), h = hash(i, a); k.within(mat4(p[0], p[1], p[2], 0, axis === 'z' ? 0 : Math.PI / 2, 0), (q) => q.round((h - 0.5) * 0.5, 0, 0, hw * 2 + 0.5, 0.42, (b - a) / n - 0.22, 0.12, WOOD[Math.floor(h * 4)], 0, -t)); }
    for (const s of [-1, 1]) {
      const at = (h, m = 14) => Array.from({ length: m + 1 }, (_, i) => P(a - 0.4 + (i / m) * (b - a + 0.8), s * (hw + 0.2), h(i / m)));
      k.tube(at((u) => 2.5 - Math.sin(u * Math.PI) * 0.6), 0.3, ROPE, 24, 7).tube(at(() => 0.2), 0.24, ROPE, 24, 6);
      for (let i = 0; i <= n; i += 2) { const v = a + (i / n) * (b - a), u = (v - a) / (b - a); k.rod(P(v, s * (hw + 0.2), 0.2), P(v, s * (hw + 0.2), 2.5 - Math.sin(u * Math.PI) * 0.6), 0.14, '#cdb478'); }
      for (const v of [a, b]) { const p = P(v, s * (hw + 0.3), 0); k.cyl(p[0], p[1] + 1.2, p[2], 0.75, 0.85, 5, BARK[2], 12).torus(p[0], p[1] + 2.5, p[2], 0.82, 0.2, ROPE).torus(p[0], p[1] + 2.1, p[2], 0.82, 0.2, ROPE); }
    }
  };
  span('z', 45, 81, 0, 5, course.sag1);
  span('x', 27, 51, 107, 6, course.sag2);
  group.add(k.mesh());
}

// ------------------------------------------------------------------ the den
function den(course, group) {
  const k = new Kit(), D = course.area.den, y = course.levels.den, H = 5, paintC = ['#d9785a', '#cf6c4e', '#e0866a'];
  byKind(course, 'cabin').forEach((d, i) => k.within(deckMat(d), (q) => {
    const L = d.hz * 2, n = Math.max(1, Math.round(L / 2.1));
    for (let j = 0; j < n; j++) q.round(0, 0.05 + hash(i, j) * 0.25, -d.hz + ((j + 0.5) / n) * L, 0.8, d.hy * 2, L / n - 0.08, 0.12, paintC[(i + j) % 3]);
    for (const h of [-d.hy + 1, d.hy - 0.7]) for (const s of [-1, 1]) q.round(s * 0.5, h, 0, 0.35, 0.7, L, 0.1, '#f4e2c0');
  }));
  // Corner posts and an open roof frame strung with flags: the roof never got finished.
  const cs = [[D.x0, D.z0], [D.x1, D.z0], [D.x1, D.z1], [D.x0, D.z1]];
  for (const [x, z] of cs) k.cyl(x, y + 7, z, 0.9, 1, 16, BARK[2], 12);
  for (const z of [D.z0, D.z1]) k.rod([D.x0, y + 14.6, z], [7, y + 23, z], 0.75, BARK[0]).rod([D.x1, y + 14.6, z], [7, y + 23, z], 0.75, BARK[1]).rod([D.x0 - 1, y + 14.6, z], [D.x1 + 1, y + 14.6, z], 0.7, BARK[2]);
  k.rod([7, y + 23, D.z0 - 2], [7, y + 23, D.z1 + 2], 0.8, BARK[2]);
  for (let i = 0; i < 5; i++) { const u = i / 4, a = [D.x0 + u * 18 - 0.5, y + 15.6 + u * 7.4]; k.within(mat4(a[0], a[1], 116, 0, 0, Math.atan2(8.4, 20)), (q) => q.round(0, 0.3, 0, 5.6, 0.5, 13, 0.15, ['#5a9a8a', '#4f8c7c', '#66a898'][i % 3])); }
  const flags = ['#e8453a', '#ffd23f', '#3a8ad8', '#7ed06a', '#ff8a3d'];
  for (const [a, b] of [[cs[0], cs[1]], [cs[1], cs[2]]]) {
    const P = (u) => [a[0] + (b[0] - a[0]) * u, y + 13 - Math.sin(u * Math.PI) * 2.6, a[1] + (b[1] - a[1]) * u], ry = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    k.tube(Array.from({ length: 9 }, (_, i) => P(i / 8)), 0.12, '#ffffff', 16, 5);
    for (let i = 1; i < 14; i++) { const p = P(i / 14); k.slab([[-0.95, 0], [0.95, 0], [0, -2.3]], 0.12, flags[i % 5], mat4(p[0], p[1], p[2], 0, ry, 0), { bevel: 0.02 }); }
  }
  // Crates and what is kept behind them.
  for (const d of byKind(course, 'crates')) k.within(deckMat(d), (q) => {
    const L = d.hz * 2, n = Math.round(L / 3.2), w = L / n;
    for (let i = 0; i < n; i++) { const z = -d.hz + (i + 0.5) * w, c = WOOD[(i * 3) % 4]; q.box(0, 0, z, 1.3, d.hy * 2 - 0.2, w - 0.3, c); for (const s of [-1, 1]) { q.round(s * 0.7, d.hy - 0.35, z, 0.3, 0.6, w - 0.1, 0.08, '#8f6638').round(s * 0.7, -d.hy + 0.45, z, 0.3, 0.6, w - 0.1, 0.08, '#8f6638').round(s * 0.7, 0, z, 0.24, 0.5, Math.hypot(w, 2.4) - 0.9, 0.08, '#a87a46', 0, i % 2 ? 0.7 : -0.7); for (const e of [-1, 1]) q.round(s * 0.7, 0, z + e * (w / 2 - 0.3), 0.3, d.hy * 2 - 0.2, 0.55, 0.08, '#8f6638'); } }
  });
  k.round(-8, y + 1.6, 114, 5, 3.2, 5, 0.3, WOOD[1], 0.3).ball(-8, y + 4.9, 114, 1.8, '#f4f4f4').round(-3, y + 1.2, 118, 4, 2.4, 3, 0.3, '#3a8ad8', -0.2).ball(-10.5, y + 1.8, 107.5, 1.8, '#e8453a').rod([-11.5, y, 119], [-9, y + 10, 119.6], 0.4, WOOD[2]).slab([[-1, 0], [1, 0], [1.3, 4], [0, 5], [-1.3, 4]], 0.4, '#ffd23f', mat4(-8.8, y + 9, 119.6, 0, 0, -0.24));
  // A stool with comics and a mug.
  const S = course.stool;
  k.cyl(S.x, y + 2.7, S.z, S.r, S.r, 0.6, WOOD[2]); for (let i = 0; i < 3; i++) { const a = i * 2.1; k.rod([S.x + Math.cos(a) * 1.7, y, S.z + Math.sin(a) * 1.7], [S.x + Math.cos(a) * 0.9, y + 2.6, S.z + Math.sin(a) * 0.9], 0.24, WOOD[3]); }
  k.box(S.x - 0.3, y + 3.1, S.z, 1.6, 0.16, 2.2, '#ff8a3d', 0, 0.4).box(S.x - 0.2, y + 3.28, S.z + 0.1, 1.6, 0.16, 2.2, '#4fb0e0', 0, 0.1).lathe(S.x + 1, y + 3, S.z - 0.7, [[0, 0], [0.5, 0], [0.5, 1], [0.4, 1], [0.4, 0.3]], '#ffffff', 12);
  group.add(k.mesh());
  sticker(group, 11, 4.4, mat4(-7.6, y + 7.7, D.z0 - 0.65, 0, Math.PI, 0.05), (c, w, h) => { c.fillStyle = '#e8c48a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8a5e38'; c.lineWidth = h * 0.06; c.strokeRect(4, 4, w - 8, h - 8); words(c, 'NO GROWN-', w / 2, h * 0.32, h * 0.32, '#c8342a'); words(c, 'UPS (carts ok)', w / 2, h * 0.7, h * 0.24, '#3a2a1c'); });
}

// ------------------------------------------------------------------ the nest, the catapult and the lookout
function robin(k) {
  k.ball(0, 3.4, 0, 3.2, '#8a6a4a', 0.95, 1.2).ball(0, 3.1, 1.5, 2.6, '#f0703a', 1, 0.95).ball(0, 1.9, 0.6, 2.4, '#fff2dc', 0.7, 1).ball(0, 6.6, 1.9, 2.05, '#8a6a4a').ball(0, 6.1, 2.8, 1.5, '#f0703a').add(new THREE.ConeGeometry(0.55, 1.6, 10), '#4a4038', mat4(0, 6.5, 4.6, Math.PI / 2));
  for (const s of [-1, 1]) k.ball(s * 1.25, 7.1, 3.2, 0.48, '#ffffff').ball(s * 1.38, 7.15, 3.5, 0.28, INK).ball(s * 2.9, 3.7, -0.6, 2.1, '#7a5a3c', 0.8, 1.4, 0.35);
  k.within(mat4(0, 4, -3.6, 0.35, 0, 0), (q) => q.round(0, 0, -1.8, 1.8, 0.4, 4.4, 0.18, '#7a5a3c'));
}
function details(course, group) {
  const k = new Kit(), N = course.nest, y = course.levels.nest, L = course.lookout, ly = course.levels.look;
  // Woven underside and loose twigs, feathers and moss inside the nest.
  k.lathe(N.x, y - 12, N.z, [[6, 0], [15, 3], [21, 8], [N.r + 0.3, 11.8]], (x, yy, z) => ['#a8834a', '#8a6a3a', '#c09a5c', '#74552e'][Math.floor(hash(Math.floor(yy * 0.9), Math.floor(Math.atan2(z, x) * 9 + yy)) * 4)], 40);
  for (let i = 0; i < 60; i++) { const a = hash(i, 71) * 6.28, r = 15 + hash(i, 72) * 6.5, t = a + 1.57 + (hash(i, 73) - 0.5), x = N.x + Math.cos(a) * r, z = N.z + Math.sin(a) * r, q = 2 + hash(i, 74) * 1.5; if (Math.hypot(x - 58, z) < 11 || Math.hypot(x - 87, z) < 12 || Math.hypot(x - 96, z + 10) < 9) continue; k.rod([x - Math.cos(t) * q, y + 0.1, z - Math.sin(t) * q], [x + Math.cos(t) * q, y + 0.25 + hash(i, 75) * 0.5, z + Math.sin(t) * q], 0.18, i % 2 ? '#a8834a' : '#7a5c34', 0.12); }
  for (const e of course.eggs) k.add(new THREE.SphereGeometry(e.r, 20, 14), (x, yy, z) => (hash(Math.floor(x * 2.2), Math.floor(yy * 2.2) + Math.floor(z * 2.2) * 7) > 0.9 ? '#5a8a94' : '#8fd8e0'), mat4(e.x, y + 2.5, e.z, 0.1, e.v, 0.12, 1, 1.28, 1));
  k.within(mat4(62, y - 0.6, -27, 0, 0.6, 0), robin);
  // Smooth floors over the terrain's ragged grid, and a lip where each gutter begins and ends.
  group.add(dish(N.x, N.z, 0, N.r - 0.3, () => y, (r) => ['#b99a5c', '#a88a4e', '#c6a96c'][Math.floor(r / 2) % 3], 12, 0.06));
  group.add(dish(L.x, L.z, 13, L.r - 0.2, () => ly, (r) => (r > 21 ? '#6cbc5a' : '#7ed06a'), 4, 0.06));
  for (const [x, z, w, d, h] of [[96, -10, 1.6, 13, y], [136.6, -10, 1.6, 13, course.levels.turn], [150, 3.6, 13, 1.6, course.levels.turn], [150, 66.4, 13, 1.6, ly]]) k.round(x, h + 0.02, z, w, 0.3, d, 0.14, '#b8cad4');
  // The catapult: a springy oak leaf over a coil, with an arrow.
  const P = course.pads[0];
  k.torus(P.x, 0.25, P.z, P.r, 0.35, '#ffd23f').cyl(P.x, 0.1, P.z, P.r, P.r, 0.2, '#e8453a');
  for (let i = 0; i < 3; i++) k.torus(P.x, 0.4 + i * 0.35, P.z, 1.5 - i * 0.25, 0.14, '#c8d0d6');
  // Up on the lookout.
  const B = course.birdbath, T = course.telescope;
  k.lathe(B.x, ly, B.z, [[1.6, 0], [1.5, 0.5], [0.7, 0.9], [0.65, 3.4], [2.2, 4.2], [B.r + 0.4, 5.2], [B.r + 0.4, 5.6], [B.r, 5.5], [0, 4.9]], '#c4c8cc').cyl(B.x, ly + 5.3, B.z, B.r, B.r, 0.15, '#6cc8e8');
  k.within(mat4(B.x + 1.9, ly + 5.5, B.z - 0.6, 0, -2, 0, 0.26), robin);
  k.within(mat4(T.x, ly, T.z), (q) => { for (let i = 0; i < 3; i++) { const a = i * 2.1; q.rod([Math.cos(a) * 1.7, 0, Math.sin(a) * 1.7], [0, 4.4, 0], 0.22, WOOD[3]); } q.within(mat4(0, 5, 0, 0, 0.7, 0.35), (p) => p.cyl(0, 0, 0, 0.8, 0.8, 4, '#3a7ad0', 14, 0, 0, Math.PI / 2).cyl(2.8, 0, 0, 0.62, 0.62, 2.2, '#f2c14e', 14, 0, 0, Math.PI / 2).cyl(-2.2, 0, 0, 0.98, 0.98, 0.8, '#f2c14e', 14, 0, 0, Math.PI / 2)); });
  k.rod([L.x + 15, ly, L.z + 14], [L.x + 15, ly + 19, L.z + 14], 0.4, WOOD[2]).slab([[0, 0], [8, 0.8], [7.4, 3], [8, 5.2], [0, 6]], 0.2, '#2b2f3a', mat4(L.x + 15.3, ly + 12.6, L.z + 14, 0, 2.7, 0), { bevel: 0.04 });
  group.add(k.mesh());
  const jump = new Kit(); leaf(jump, mat4(-3, 0, 0), 6.4, 4.2, '#7ed04e', { notch: 0.3, droop: 0, rib: '#c8f09a' }); const j = jump.mesh(); j.position.set(P.x, 1.35, P.z); group.add(j);
  const ac = new Kit(); ac.lathe(0, 0, 0, [[0, 0], [0.9, 0.4], [1.25, 1.5], [1.25, 2.3]], '#d8963e').lathe(0, 1.9, 0, [[1.45, 0], [1.5, 0.5], [0.6, 1.4], [0.16, 1.5], [0.16, 2.3], [0, 2.3]], '#8a6238'); const acorn = ac.mesh(); group.add(acorn);
  return (time) => { j.position.y = 1.35 + Math.sin(time * 5) * 0.12; acorn.position.set(P.x, 4.6 + Math.sin(time * 2) * 0.4, P.z); acorn.rotation.y = time * 1.5; };
}

// ------------------------------------------------------------------ the garden a long way down
function below(group) {
  const g = new THREE.Group(), Y = { x0: -150, x1: 260, z0: -110, z1: 250 }, k = new Kit();
  g.position.y = LAWN;
  gardenFence(g, Y);
  house(g, 60, -240, { roof: '#a8503c' });
  farTrees(g, [[-240, 40, 1.4], [-210, 200, 1.2], [-60, 330, 1.5], [90, 350, 1.3], [230, 330, 1.4], [340, 190, 1.5], [350, 20, 1.3]]);
  // The other holes, seen from above: the paddling pool, the greenhouse and a tent.
  k.cyl(-70, 1, 40, 21, 21, 2, '#ff7a5a', 40).cyl(-70, 1.7, 40, 18.5, 18.5, 1, '#5cc4ea', 40).round(-90, 8, 150, 30, 16, 46, 0.6, '#cfeee8').add(new THREE.CylinderGeometry(21.6, 21.6, 46, 3), '#bfe6de', mat4(-90, 21, 150, Math.PI / 2, 0, Math.PI, 1, 1, 0.55)).add(new THREE.CylinderGeometry(13, 13, 30, 3), '#ff9a3a', mat4(220, 6.4, 180, Math.PI / 2, 0, Math.PI));
  for (let i = 0; i < 26; i++) { const x = -130 + hash(i, 80) * 370, z = -90 + hash(i, 81) * 320; k.ball(x, 1, z, 3 + hash(i, 82) * 3, LEAVES[i % 4], 0.7); }
  for (const s of [-1, 1]) k.rod([190 + s * 14, 0, 40 - 8], [190 + s * 14, 30, 40], 1, '#e8453a').rod([190 + s * 14, 0, 48], [190 + s * 14, 30, 40], 1, '#e8453a').rod([190 + s * 6, 30, 40], [190 + s * 6, 6, 40], 0.3, ROPE).round(190 + s * 6, 6, 40, 6, 0.8, 3, 0.2, '#3a8ad8');
  k.rod([176, 30, 40], [204, 30, 40], 1, '#e8453a');
  g.add(k.mesh({ outline: 0, shadow: false }));
  group.add(g);
}

function squirrel() {
  const s = new Sculpt(0.5), F = '#c8703a', D = '#a85a2c';
  // Faces +x, out of its hole.
  s.ball(0, 1.6, 0, 1.35, F, { s: [1.1, 1.15, 0.95] }).ball(0.9, 1.4, 0, 0.95, '#fff0d8', { k: 0.2 }).ball(1.1, 3.1, 0, 1.05, F).ball(1.95, 2.85, 0, 0.55, '#ffe6c8', { k: 0.25 });
  s.limb([[-1, 0.8, 0, 0.5], [-2.1, 1.9, 0, 0.85], [-2, 3.6, 0, 1.05], [-1.2, 4.7, 0, 0.75], [-1.5, 5.3, 0, 0.3]], D);
  for (const q of [-1, 1]) s.limb([[0.8, 3.9, q * 0.6, 0.32], [0.7, 4.6, q * 0.75, 0.12]], D).limb([[0.6, 2.1, q * 0.9, 0.34], [1.6, 1.9, q * 0.75, 0.3], [2.1, 2, q * 0.35, 0.26]], F).ball(0.3, 0.5, q * 1, 0.6, F, { s: [1.4, 0.8, 0.8] });
  const g = new THREE.Group(); g.add(s.mesh(0.22, { outline: 0.06 }));
  const k = new Kit();
  for (const q of [-1, 1]) k.ball(1.8, 3.4, q * 0.62, 0.27, INK).ball(1.98, 3.52, q * 0.62, 0.09, '#ffffff');
  k.ball(2.5, 2.98, 0, 0.2, '#3a2418').lathe(2.4, 1.6, 0, [[0, 0], [0.4, 0.2], [0.55, 0.8], [0.55, 1]], '#d8963e', 12).lathe(2.4, 2.5, 0, [[0.65, 0], [0.6, 0.3], [0, 0.5]], '#7a5230', 12);
  g.add(k.mesh({ outline: 0.04 }));
  return g;
}

export default function build(course) {
  const group = new THREE.Group();
  below(group);
  tree(course, group);
  timber(course, group);
  ropeBridges(course, group);
  den(course, group);
  const spring = details(course, group);
  const pose = drawMovers(course, group, {
    tyre() { const k = new Kit(), S = course.swing; k.torus(0, -S.len, 0, 1.75, 0.8, '#2f323a', 0); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; k.box(Math.cos(a) * 2.5, -S.len + Math.sin(a) * 2.5, 0, 0.18, 0.5, 1.1, '#454954', 0, 0, a); } k.torus(0, -S.len, 0.62, 1.55, 0.14, '#e8e8e0', 0).torus(0, -S.len, -0.62, 1.55, 0.14, '#e8e8e0', 0).rod([0, -S.len + 2.4, 0], [0, 0, 0], 0.26, ROPE).torus(0, -S.len + 2.2, 0, 0.8, 0.26, ROPE, 0, Math.PI / 2); return k.mesh(); },
    door() { const k = new Kit(), L = course.door.len; for (let i = 0; i < 6; i++) k.round(0, 2.6, 0.4 + (i + 0.5) * ((L - 0.6) / 6), 0.5, 5 + (i === 2 || i === 3 ? 0.4 : 0), (L - 0.6) / 6 - 0.08, 0.1, i % 2 ? '#4f9cb4' : '#5fb0c8'); for (const y of [0.9, 4.3]) k.round(0.4, y, L / 2, 0.3, 0.7, L - 0.8, 0.1, WOOD[1]).round(-0.4, y, L / 2, 0.3, 0.7, L - 0.8, 0.1, WOOD[1]); for (const s of [-1, 1]) k.round(s * 0.42, 2.6, L / 2, 0.24, 0.6, L - 1, 0.1, WOOD[1], 0, -0.3 * s).ball(s * 0.6, 2.7, L - 1.4, 0.4, '#f2c14e'); return k.mesh(); },
    squirrel(m) { const g = new THREE.Group(), s = squirrel(); s.rotation.y = -m.a; g.add(s); return g; },
  });
  // Bluebirds wheeling round the crown.
  const birds = Array.from({ length: 5 }, (_, i) => {
    const g = new THREE.Group(), b = new Kit(); b.ball(0, 0, 0, 0.8, '#4f8fe0', 0.85, 1.6).ball(0, 0.4, 1.2, 0.62, '#4f8fe0').add(new THREE.ConeGeometry(0.2, 0.6, 7), '#ffb02e', mat4(0, 0.35, 1.95, Math.PI / 2)).box(0, 0, -1.6, 0.9, 0.14, 1.4, '#3a72c0'); g.add(b.mesh({ outline: 0.04 }));
    const wings = [-1, 1].map((s) => { const w = new Kit(); w.ball(s * 1.5, 0, 0, 1.5, '#6aa8f0', 0.1, 0.5); const o = w.mesh({ outline: 0 }); g.add(o); return [o, s]; });
    group.add(g); return { g, wings, i };
  });
  return { group, update(time, tick) {
    pose(time, tick); spring(time);
    for (const { g, wings, i } of birds) { const a = time * 0.28 + i * 1.3, r = 58 + i * 7; g.position.set(74 + Math.cos(a) * r, 20 + i * 3 + Math.sin(time + i) * 3, 60 + Math.sin(a) * r); g.rotation.y = -a; for (const [w, s] of wings) w.rotation.z = s * Math.sin(time * 11 + i) * 0.6; }
  } };
}
