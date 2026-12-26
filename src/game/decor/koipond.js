// Koi Pond scenery: stone bridge, leaping koi, raked gravel, stream and bamboo, the island and the garden round it.
// Colliders and movement live in shared/courses/koipond.js; this only draws.
import * as THREE from 'three';
import { mat4 } from '../toon.js';
import { drawMovers } from '../adventure-decor-kit.js';
import { Kit, deckMat, glow, dish, byKind } from '../household-kit.js';
import { gardenFence, house, farTrees, treeRing, leaf, drifters, petal, ripples, hash } from '../yard-kit.js';

const INK = '#22242c', RED = '#d8402f', GOLD = '#f0b93e', STONE = ['#a9adb0', '#9a9ea3', '#b6b9ba'], CANE = ['#8dbb4a', '#7fae40', '#9bc658'], DRY = ['#d8b76a', '#cda95a', '#e2c47c'];

/** A length of bamboo along z, from -L/2 to L/2, with its joints. */
function bamboo(k, x, y, L, r, color, dark = '#a07c38') {
  k.cyl(x, y, 0, r, r, L, color, 10, Math.PI / 2);
  const n = Math.max(1, Math.round(L / 5));
  for (let i = 0; i <= n; i++) k.cyl(x, y, -L / 2 + (i / n) * L, r * 1.13, r * 1.13, 0.22, dark, 10, Math.PI / 2);
}

function borders(course, group) {
  const k = new Kit();
  byKind(course, 'bamboo').forEach((d, i) => k.within(deckMat(d), (q) => {
    const L = d.hz * 2, y0 = -d.hy;
    bamboo(q, 0, y0 + 1.15, L, 0.62, DRY[i % 3]);
    bamboo(q, 0, y0 + 2.3, L, 0.56, DRY[(i + 1) % 3]);
    const n = Math.max(1, Math.round(L / 9));
    for (let j = 0; j <= n; j++) { const z = -d.hz + 0.7 + (j / n) * (L - 1.4); q.cyl(0, y0 + 1.5, z, 0.5, 0.55, 3.6, DRY[2], 10).cyl(0, y0 + 3.35, z, 0.3, 0.5, 0.1, '#a07c38', 10); for (const y of [1.15, 2.3]) q.cyl(0, y0 + y, z, 0.76, 0.76, 0.3, '#4a3a30', 10, Math.PI / 2 + 0.5).cyl(0, y0 + y, z, 0.76, 0.76, 0.3, '#4a3a30', 10, Math.PI / 2 - 0.5); }
  }));
  byKind(course, 'cobble').forEach((d, i) => k.within(deckMat(d), (q) => {
    const L = d.hz * 2, n = Math.max(1, Math.round(L / 2.1));
    for (let j = 0; j < n; j++) { const h = hash(i, j), z = -d.hz + (j + 0.5) * (L / n); q.add(new THREE.IcosahedronGeometry(1.25 + h * 0.25, 1), STONE[Math.floor(h * 3)], mat4(0.1, -d.hy + 0.9 + h * 0.3, z, h * 6, j, 0, 0.95, 1.05, 1.05)); if (h > 0.75) q.ball(0.2, -d.hy + 2.2, z + 0.9, 0.7, STONE[j % 3], 0.8); }
  }));
  byKind(course, 'lacquer').forEach((d) => k.within(deckMat(d), (q) => {
    const L = d.hz * 2, n = Math.round(L / 7);
    q.round(0, -0.1, 0, d.hx * 1.8, d.hy * 2 - 0.2, L, 0.2, RED).round(0, d.hy + 0.1, 0, d.hx * 2.3, 0.6, L + 0.8, 0.25, '#2f2a30');
    for (let j = 0; j <= n; j++) { const z = -d.hz + 0.7 + (j / n) * (L - 1.4); q.round(0, 0.2, z, d.hx * 2.2, d.hy * 2 + 0.8, 1, 0.2, '#2f2a30').ball(0, d.hy + 1, z, 0.6, GOLD); }
    // A gold wave along the face.
    for (const s of [-1, 1]) q.tube(Array.from({ length: n * 4 + 1 }, (_, j) => [s * (d.hx * 0.9 + 0.05), Math.sin(j * 1.57) * 0.45, -d.hz + 1.5 + (j / (n * 4)) * (L - 3)]), 0.14, GOLD, n * 10, 5);
  }));
  group.add(k.mesh());
}

function bridge(course, group) {
  const B = course.bridge, k = new Kit(), n = 20, step = (B.z1 - B.z0) / n;
  for (let i = 0; i < n; i++) {
    const a = B.z0 + i * step, ya = B.y(a), yb = B.y(a + step), tilt = -Math.atan2(yb - ya, step), L = Math.hypot(step, yb - ya);
    for (let j = 0; j < 3; j++) k.round((j - 1) * 4.3 + (i % 2 ? 0.5 : -0.5), (ya + yb) / 2 - 0.25, a + step / 2, 4.2, 0.8, L - 0.08, 0.18, STONE[(i * 2 + j) % 3], 0, tilt);
  }
  // Side walls with three arches, drawn as one cut-out each.
  for (const s of [-1, 1]) {
    const shape = new THREE.Shape();
    shape.moveTo(B.z0, -3.8); shape.lineTo(B.z1, -3.8);
    for (let i = n; i >= 0; i--) { const z = B.z0 + i * step; shape.lineTo(z, B.y(z) - 0.15); }
    for (const [z, r] of [[102, 6.2], [86, 4.6], [118, 4.6]]) { const h = new THREE.Path(); h.moveTo(z - r, -3.7); h.absarc(z, -3 + (r > 5 ? 0 : -0.4), r * 0.93, Math.PI, 0, true); h.lineTo(z + r * 0.93, -3.7); h.lineTo(z - r * 0.93, -3.7); shape.holes.push(h); }
    const g = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 14 });
    k.add(g, (x, y, z) => STONE[Math.floor(hash(Math.floor(z / 2.4 + (Math.floor(y / 1.1) % 2) * 0.5), Math.floor(y / 1.1)) * 3)], mat4(s * 8.1 + 0.5, 0, 0, 0, -Math.PI / 2, 0));
    k.box(s * 7.9, -1.6, 102, 0.3, 4.2, 48, '#3a4248');
    for (const [z, r] of [[102, 6.2], [86, 4.6], [118, 4.6]]) for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI; k.round(s * 8.7, -3 + (r > 5 ? 0 : -0.4) + Math.sin(a) * r, z + Math.cos(a) * r, 0.5, 1.3, (Math.PI * r) / 11, 0.15, i === 5 ? '#c9ccce' : STONE[i % 3], 0, Math.PI / 2 - a); }
  }
  byKind(course, 'parapet').forEach((d) => k.within(deckMat(d), (q) => {
    const L = d.hz * 2;
    q.round(0, 0.95, 0, 0.8, 0.45, L, 0.18, RED).round(0, 0.05, 0, 0.5, 0.3, L, 0.1, RED).round(0, -0.8, 0, 0.7, 0.4, L, 0.12, '#2f2a30');
    for (const z of [-0.33, 0, 0.33]) q.round(0, 0, z * L, 0.4, 1.8, 0.4, 0.1, '#c23626');
    q.round(0, 0.3, -d.hz, 0.95, 2.6, 0.95, 0.15, RED).lathe(0, 1.6, -d.hz, [[0.55, 0], [0.62, 0.2], [0.35, 0.6], [0.5, 0.9], [0, 1.5]], GOLD, 12);
  }));
  group.add(k.mesh());
}

function koi(v, big = 1) {
  const k = new Kit(), base = v ? '#ffffff' : '#ff7a2e', spot = v ? '#f2552c' : '#ffffff';
  // Swims along +z; its back is +y.
  const body = [[0, -2.6], [0.5, -2.2], [0.85, -1.2], [1.08, 0], [1.02, 1.1], [0.7, 2], [0.3, 2.45], [0, 2.55]];
  k.within(mat4(0, 0, 0, Math.PI / 2, 0, 0, big, big, big * 1.1), (q) => q.add(new THREE.LatheGeometry(body.map(([r, h]) => new THREE.Vector2(r, h)), 18), (x, y, z) => (z < -0.2 && Math.sin(y * 2.4 + v) + Math.sin(x * 3 + y) * 0.5 > 0.35 ? spot : z > 0.55 ? '#fff4e4' : base)));
  k.within(mat4(0, 0, 0, 0, 0, 0, big), (q) => {
    for (const s of [-1, 1]) { q.ball(s * 0.72, 0.35, 1.75, 0.24, '#ffffff').ball(s * 0.82, 0.38, 1.82, 0.14, INK).tube([[s * 0.3, -0.35, 2.4], [s * 0.7, -0.7, 2.7], [s * 0.8, -1.1, 2.5]], 0.07, spot, 6, 5); leaf(q, mat4(s * 0.8, -0.4, 1, 0, s > 0 ? 0.7 : Math.PI - 0.7, 0), 1.8, 1.2, base); }
    q.slab([[-1.3, 0.8], [1, 0.9], [0.5, 1.6], [-0.7, 1.9]], 0.16, spot, mat4(0, 0, 0, 0, -Math.PI / 2, 0), { bevel: 0.04 });
  });
  const g = new THREE.Group(); g.add(k.mesh());
  const t = new Kit();
  t.slab([[0, 0.2], [-1.3, 1.6], [-2.2, 1.7], [-1.5, 0], [-2.2, -1.5], [-1.3, -1.3], [0, -0.2]], 0.16, spot, mat4(0, 0, 0, 0, -Math.PI / 2, 0, big), { bevel: 0.05 });
  const tail = t.mesh(); tail.position.z = -2.5 * big; g.add(tail);
  return { g, tail };
}

function lily(k, x, z, y, r, a, flower) {
  k.add(new THREE.CylinderGeometry(r, r * 0.94, 0.22, 22, 1, false, a, Math.PI * 2 - 0.5), (px, py, pz) => (Math.floor(Math.atan2(pz - z, px - x) * 4) & 1 ? '#5fae52' : '#54a048'), mat4(x, y, z));
  if (flower) { for (const [n, L, t, c] of [[9, 1.5, 0.5, '#ff9cc4'], [7, 1.2, 1, '#ffc0da']]) for (let i = 0; i < n; i++) k.within(mat4(x, y + 0.15, z, 0, (i / n) * Math.PI * 2 + t, 0), (q) => leaf(q, mat4(0, 0, 0, 0, 0, t), L, 0.75, c, { droop: 0 })); k.ball(x, y + 0.5, z, 0.32, GOLD); }
}

function water(course, group) {
  const { pond: P, lagoon: L, stream: S, midRock: M } = course, k = new Kit(), bed = (r) => (r > 1 ? '#8fb08a' : r > 0 ? '#c9c2a8' : '#5fa3a0');
  // Smooth pebble shores over the terrain's ragged grid.
  group.add(dish(P.x, P.z, P.r - 7, P.r + 1.6, (r) => course.heightAt(P.x + r, P.z), (r) => bed(r - P.r + 1), 6));
  group.add(dish(L.x, L.z, L.r1 - 7, L.r1 + 2, (r) => course.heightAt(L.x + r, L.z), (r) => bed(r - L.r1 + 1), 6));
  group.add(dish(L.x, L.z, L.r0 - 1.6, L.r0 + 6, (r) => (r < L.r0 ? 0.02 : course.heightAt(L.x + r, L.z)), (r) => (r < L.r0 + 2 ? '#f0dfae' : '#5fa3a0'), 6));
  for (let i = 0; i < 46; i++) { const a = hash(i, 3) * 6.28, r = P.r - 0.5 + hash(i, 4) * 2; if (Math.abs(Math.cos(a) * r) > 9) k.ball(P.x + Math.cos(a) * r, 0.15, P.z + Math.sin(a) * r, 0.5 + hash(i, 5) * 0.6, STONE[i % 3], 0.6); }
  for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1, z = S.z0 + 2 + hash(i, 8) * (S.z1 - S.z0 - 6); if (s < 0 && z > 156) continue; k.ball(88 + s * (11.6 + hash(i, 9)), 0.1, z, 0.6 + hash(i, 10) * 0.7, STONE[i % 3], 0.65); }
  k.ball(M.x, -0.6, M.z, M.r * 1.03, STONE[0], 0.85).ball(M.x + 1.4, 1.6, M.z - 0.8, 2, STONE[2], 0.8).ball(M.x - 1, 2.4, M.z + 0.6, 1.5, '#7fb856', 0.6);
  for (let i = 0; i < 6; i++) { const a = i * 1.05; leaf(k, mat4(M.x - 1, 2.6, M.z + 0.6, 0, a, 0.7), 2.6, 0.8, '#6cab4a'); }
  for (const [x, z, r, a, f] of [[-19, 90, 2.4, 0, 1], [-15, 86, 1.7, 2, 0], [-20, 112, 2, 4, 0], [17, 118, 2.5, 1, 1], [21, 113, 1.7, 3, 0], [16, 88, 2.1, 5, 0], [119, 22, 2.4, 1, 1], [123, 27, 1.8, 3, 0], [178, -8, 2.5, 2, 1], [181, -2, 1.7, 0, 0], [171, 30, 2, 4, 0], [140.5, 33, 3.2, 0.6, 0], [159.5, 33, 3.2, 2.6, 0]]) lily(k, x, z, -0.9, r, a, f);
  // The spring: a rock face with a fall into the head of the stream.
  for (let i = 0; i < 26; i++) { const u = hash(i, 20), x = 76 + u * 24, h = hash(i, 21); k.add(new THREE.IcosahedronGeometry(2.4 + h * 2.4, 1), STONE[i % 3], mat4(x, h * 7 * (1 - Math.abs(u - 0.5) * 1.2), 188 + hash(i, 22) * 5, i, i * 2, 0, 1.2, 0.8, 1)); }
  for (let i = 0; i < 9; i++) leaf(k, mat4(78 + i * 2.6, 6.5 - Math.abs(i - 4) * 0.7, 188, 0, -Math.PI / 2 + (hash(i, 2) - 0.5), 0.5), 4, 1.3, i % 2 ? '#6cab4a' : '#5a9a44');
  group.add(k.mesh());
  const falls = new Kit();
  for (let i = 0; i < 7; i++) falls.tube([[85 + i, 7.4, 188], [85 + i, 7, 185.4], [84.6 + i * 1.1, 2, 184.2], [84.2 + i * 1.2, -1.4, 183.6]], 0.75, i % 2 ? '#dff6fb' : '#a8e0ee', 12, 7);
  group.add(falls.mesh({ outline: 0, shadow: false }));
  const foam = Array.from({ length: 10 }, (_, i) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), glow('#f4fdff')); m.position.set(83.6 + i, -0.9, 182.6); group.add(m); return m; });

  // Petals show which way each current runs.
  const pet = ['#ffb7cf', '#ffd6e4', '#ff9dbf'];
  const run = drifters(group, 34, petal(), pet, -0.9, 0.12, (i, u) => { let x = 78.5 + hash(i, 1) * 19; const z = 181 - u * 86, d = z - M.z; if (Math.abs(d) < 8 && Math.abs(x - M.x) < 6) x += Math.sign(x - M.x || 1) * (6 - Math.abs(x - M.x)) * (1 - Math.abs(d) / 8); return [x, z, i + u * 5]; });
  const turn = drifters(group, 40, petal(), pet, -0.9, 0.05, (i, u) => { const s = i % 2 ? 1 : -1, a = Math.PI / 2 + s * (0.25 + u * 2.7), r = 20 + hash(i, 6) * 15 - u * 4; return [L.x + Math.cos(a) * r, L.z + Math.sin(a) * r, i + u * 5]; });
  const drift = drifters(group, 26, petal(), pet, -0.9, 0.06, (i, u) => { const s = i % 2 ? 1 : -1, z = P.z - 24 + u * 46, w = Math.sqrt(Math.max(0, 25 ** 2 - (z - P.z) ** 2)); return [P.x + s * (10 + hash(i, 7) * Math.max(0, w - 11)), z, i + u * 4]; });
  const rings = ripples(group, [[-10.3, 95], [10.3, 95], [-10.3, 110], [10.3, 110]], -0.92, { r: 4 });
  // A few koi just under the surface.
  const fish = Array.from({ length: 7 }, (_, i) => { const f = koi(i % 3 ? 0 : 1, 0.62); group.add(f.g); return { ...f, i }; });
  return (time) => {
    run(time); turn(time); drift(time); rings(time);
    foam.forEach((m, i) => m.scale.setScalar(0.6 + 0.35 * Math.sin(time * 6 + i * 1.9)));
    for (const { g, tail, i } of fish) {
      const lagoon = i > 3, a = time * (0.16 + hash(i, 1) * 0.1) * (i % 2 ? 1 : -1) + i * 1.7, r = lagoon ? 25 + (i % 3) * 3 : 5 + i, s = i % 2 ? 1 : -1;
      const cx = lagoon ? L.x : s * 17, cz = lagoon ? L.z : P.z, z = cz + Math.sin(a) * r * (lagoon ? 1 : 1.6), x = cx + Math.cos(a) * r * (lagoon ? 1 : 0.55);
      if (lagoon && Math.abs(x - L.x) < 6 && z > L.z) { g.visible = false; continue; }
      g.visible = true;
      g.position.set(x, -1.55, z); g.rotation.y = -a + (i % 2 ? 0 : Math.PI); tail.rotation.y = Math.sin(time * 7 + i) * 0.4;
    }
  };
}

function zen(course, group) {
  const Z = course.zen, k = new Kit();
  for (const r of course.zenRocks) {
    k.add(new THREE.IcosahedronGeometry(r.r * 1.03, 2), (x, y) => (y > r.r * 0.95 ? '#86b45a' : '#8f949a'), mat4(r.x, r.r * 0.4, r.z, 0, r.x, 0));
    for (let i = 1; i < 4; i++) { const R = r.r + i * 0.95; k.torus(r.x, 0.04, r.z, R, 0.13, i & 1 ? '#fbf5e6' : '#d2c4a4'); }
  }
  // Paving: irregular slabs down the fast line.
  for (let i = 0; i < 11; i++) for (let j = 0; j < 2; j++) { const h = hash(i, j), x = 17.5 + i * 5.4; k.round(x + (j ? 1.2 : 0), 0.02, 165 + j * 6 + (h - 0.5) * 0.8, 4.7, 0.28, 5.2 - h, 0.14, STONE[Math.floor(h * 3)], (h - 0.5) * 0.12); }
  { const x = 14; for (const s of [Z.path0 - 0.4, Z.path1 + 0.4]) k.round((x + Z.x1) / 2, 0.05, s, Z.x1 - x, 0.4, 0.7, 0.15, '#6f6a66'); }
  group.add(k.mesh());
}

function greenery(course, group) {
  const k = new Kit();
  // The grove's springy canes, and a taller thicket behind the rail.
  const cane = (x, z, r, h, c, lean) => {
    const n = Math.round(h / 3.4), at = (u) => [x + lean * u * u, h * u, z + lean * 0.4 * u * u];
    for (let i = 0; i < n; i++) { const a = at(i / n), b = at((i + 1) / n); k.cyl((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r * 0.97, r, h / n + 0.1, c, 10, Math.atan2(b[2] - a[2], b[1] - a[1]), 0, -Math.atan2(b[0] - a[0], b[1] - a[1])).cyl(b[0], b[1], b[2], r * 1.14, r * 1.14, 0.24, '#5f8a30', 10); }
    for (let i = 0; i < 9; i++) { const u = 0.55 + (i / 9) * 0.45, p = at(u), a = i * 2.4 + x; leaf(k, mat4(p[0], p[1], p[2], 0, a, 0.25), 3.4, 0.8, i % 2 ? '#7cc04e' : '#6aae40', { droop: 0.5 }); }
  };
  for (const c of course.canes) { cane(c.x, c.z, c.r * 0.96, 17, CANE[c.v % 3], (c.v % 2 ? 1 : -1) * 1.6); k.torus(c.x, 0.5, c.z, c.r + 0.25, 0.3, RED).torus(c.x, 1.6, c.z, c.r + 0.18, 0.16, '#f4ead2'); }
  for (let i = 0; i < 20; i++) { const x = 104 + hash(i, 31) * 30, z = i % 2 ? 91 + hash(i, 32) * 9 : 57 - hash(i, 32) * 8; if (course.laneDist(x, z) > 3) cane(x, z, 0.5 + hash(i, 33) * 0.3, 20 + hash(i, 34) * 10, CANE[i % 3], (hash(i, 35) - 0.5) * 5); }
  // Bonsai in glazed pots.
  for (const b of course.bonsai) {
    k.lathe(b.x, 0, b.z, [[b.r * 0.7, 0], [b.r * 0.95, 0.4], [b.r * 1.05, 1.9], [b.r * 1.15, 2.1], [b.r * 1.1, 2.5], [b.r * 0.85, 2.4]], b.v % 2 ? '#3f6f9a' : '#a8483a').cyl(b.x, 2.2, b.z, b.r * 0.95, b.r * 0.95, 0.3, '#5a8a44');
    const t = b.v % 2 ? 1 : -1;
    k.tube([[b.x, 2, b.z], [b.x + t * 1.1, 3.6, b.z + 0.3], [b.x - t * 0.5, 5, b.z], [b.x + t * 0.8, 6.8, b.z - 0.3]], 0.42, '#6b4a34', 14, 8).tube([[b.x + t * 0.9, 3.9, b.z], [b.x + t * 2.4, 4.6, b.z + 0.6]], 0.24, '#6b4a34', 6, 7);
    for (const [x, y, z, r] of [[t * 0.8, 7.2, -0.3, 1.7], [t * 2.6, 4.9, 0.6, 1.25], [-t * 1.3, 5.6, 0, 1.3]]) k.ball(b.x + x, y, b.z + z, r, '#4f9a48', 0.5).ball(b.x + x + 0.3, y + 0.35, b.z + z, r * 0.7, '#66b256', 0.5);
  }
  // A red maple and a weeping willow.
  const M = course.maple;
  k.lathe(M.x, -0.5, M.z, [[4, 0], [2.6, 2], [2, 9], [2.3, 15]], '#6a4636', 12);
  for (const [dx, dz, y] of [[8, 2, 20], [-7, 5, 21], [1, -8, 22]]) k.rod([M.x, 12, M.z], [M.x + dx, y, M.z + dz], 1.1, '#6a4636', 0.5);
  [[0, 27, 0, 8.5], [9, 22, 3, 6.6], [-9, 23, 5, 7], [2, 22, -9, 6.6], [-3, 21, 10, 5.8]].forEach(([x, y, z, r], i) => k.add(new THREE.IcosahedronGeometry(r, 2), ['#e2503a', '#cf3f30', '#f0693e', '#d84836', '#f27a48'][i], mat4(M.x + x, y, M.z + z, i, i, 0, 1, 0.72, 1)));
  for (let i = 0; i < 40; i++) { const a = hash(i, 41) * 6.28, r = 4 + hash(i, 42) * 13, x = M.x + Math.cos(a) * r, z = M.z + Math.sin(a) * r; k.ball(x, course.heightAt(x, z) + 0.12, z, 0.55, i % 2 ? '#e2503a' : '#f27a48', 0.2); }
  const W = course.willow;
  k.lathe(W.x, -0.5, W.z, [[4, 0], [2.7, 2], [2.2, 14], [2.8, 20]], '#7a6248', 12).ball(W.x, 25, W.z, 10, '#8fc25a', 0.6);
  for (let i = 0; i < 30; i++) { const a = (i / 30) * 6.283, r = 9.5 + hash(i, 50) * 2.5, d = 11 + hash(i, 51) * 6, x = W.x + Math.cos(a) * r, z = W.z + Math.sin(a) * r; k.tube([[W.x + Math.cos(a) * 6, 27.5, W.z + Math.sin(a) * 6], [x, 25, z], [x + Math.cos(a) * 1.4, 25 - d * 0.5, z + Math.sin(a) * 1.4], [x + Math.cos(a), 25 - d, z + Math.sin(a)]], 0.7, i % 2 ? '#9acb62' : '#86ba52', 9, 6); }
  group.add(k.mesh());
}

function buildings(course, group) {
  const k = new Kit(), T = course.teahouse;
  // The tea house, up on posts, with a lifted roof.
  k.within(mat4(T.x, 0, T.z, 0, Math.PI / 2, 0), (q) => {
    q.round(0, 1.8, 0, 20, 1.2, 20, 0.3, '#8a5f3e');
    for (const x of [-9, 9]) for (const z of [-9, 9]) q.cyl(x, 6.5, z, 0.7, 0.7, 13, '#5a3a2a');
    q.box(0, 7, 6.5, 17, 9.6, 0.5, '#fbf3df').box(-8.6, 7, -1, 0.5, 9.6, 15, '#fbf3df').box(8.6, 7, -1, 0.5, 9.6, 15, '#fbf3df');
    for (let i = -3; i <= 3; i++) q.box(i * 2.7, 7, 6.2, 0.3, 9.6, 0.3, '#5a3a2a'); for (const y of [4.6, 7, 9.4]) q.box(0, y, 6.2, 17, 0.3, 0.3, '#5a3a2a');
    for (const [w, y, h] of [[15.5, 13, 5], [9, 18.5, 5]]) { q.add(new THREE.LatheGeometry([[w, 0.7], [w * 0.98, 0], [w * 0.72, 1.1], [w * 0.42, 3], [w * 0.2, h + 0.8], [0, h + 1.2]].map(([r, v]) => new THREE.Vector2(r, v)), 4), '#4a5560', mat4(0, y, 0, 0, Math.PI / 4, 0)); for (const a of [0.785, 2.356, 3.927, 5.498]) q.ball(Math.sin(a) * w, y + 0.9, Math.cos(a) * w, 0.55, GOLD); }
    q.lathe(0, 24.5, 0, [[0.9, 0], [0.5, 0.8], [0.8, 1.4], [0, 3]], GOLD).round(0, 3.4, 0, 5, 0.5, 4, 0.2, '#6b4630').lathe(1, 3.6, 0, [[0, 0], [0.5, 0], [0.7, 0.9]], '#4f7f6a').lathe(-1.2, 3.6, 0.3, [[0.4, 0], [1, 0.5], [0.8, 1.3], [0, 1.5]], '#3a4a44');
    for (const x of [-6, 6]) q.lathe(x, 9.6, -9, [[0.3, 0], [1.1, 0.4], [1.1, 1.8], [0.3, 2.2]], '#ff6a4a').rod([x, 11.8, -9], [x, 13, -9], 0.08, INK);
  });
  // A gate over the lane at the far shore, and the island's lantern.
  for (const s of [-1, 1]) k.cyl(s * 16.6, 9, 148, 1.05, 1.25, 20, RED).cyl(s * 16.6, 0.4, 148, 1.5, 1.7, 2.4, '#2f2a30');
  k.round(0, 15.2, 148, 38, 1.5, 1.5, 0.3, RED).slab([[-22, 1.9], [0, 0.7], [22, 1.9], [22.8, 3.7], [0, 2.3], [-22.8, 3.7]], 2.4, '#2f2a30', mat4(0, 18.4, 148), { bevel: 0.2 }).round(0, 17.2, 148, 3, 3, 1.1, 0.2, GOLD);
  const L = course.lantern;
  k.within(mat4(L.x, 0, L.z), (q) => q.lathe(0, 0, 0, [[1.7, 0], [1.6, 0.6], [0.7, 0.9], [0.65, 2.7], [1.5, 3.1], [1.5, 3.5], [0, 3.5]], STONE[0]).round(0, 4.3, 0, 1.7, 1.6, 1.7, 0.1, '#ffe9a0').lathe(0, 5, 0, [[2.2, 0.25], [2.1, 0], [1, 0.9], [0.4, 1.3], [0.5, 1.7], [0, 2.1]], STONE[1], 6));
  for (const x of [-0.75, 0.75]) for (const z of [-0.75, 0.75]) k.round(L.x + x, 4.3, L.z + z, 0.4, 1.7, 0.4, 0.05, STONE[1]);
  // Stepping stones over the causeway.
  const S = course.stones, n = 6;
  for (let i = 0; i < n; i++) { const z = S.z0 + 1.5 + ((i + 0.5) / n) * (S.z1 - S.z0 - 3), h = hash(i, 60); k.cyl(course.lagoon.x + (h - 0.5) * 0.5, -0.52, z, 4.35, 4.9, 1.3, STONE[i % 3], 14, 0, h * 3); }
  // The deer scarer's frame, spout and basin.
  const C = course.scarer;
  for (const dz of [-1.7, 1.7]) k.cyl(C.x + 0.4, 2, C.z + dz, 0.55, 0.6, 5, CANE[0], 12).torus(C.x + 0.4, 3.2, C.z + dz, 0.57, 0.1, '#5f8a30');
  k.lathe(C.x + 5, course.heightAt(C.x + 5, C.z) - 0.3, C.z, [[0, 0], [2.6, 0], [3.2, 2.2], [2.6, 2.4], [2.3, 1.8], [0, 1.7]], STONE[1]).cyl(C.x + 5, course.heightAt(C.x + 5, C.z) + 1.6, C.z, 2.4, 2.4, 0.2, '#6cc8dc').rod([C.x + 9.5, 0, C.z], [C.x + 9.5, 6.5, C.z], 0.6, CANE[1]).rod([C.x + 9.5, 6.2, C.z], [C.x + 5.2, 5.4, C.z], 0.5, CANE[2]).rod([C.x + 5.2, 5.2, C.z], [C.x + 5, 2, C.z], 0.2, '#c8f0fa');
  group.add(k.mesh());
}

export default function build(course) {
  const group = new THREE.Group(), Y = course.yard;
  gardenFence(group, Y, ['#9a7458', '#8d6a50', '#a58064', '#94705a'], '#7d5c44');
  house(group, 76, -160, { wall: '#f0e2d2', roof: '#5a6a78', pane: '#ffe6a8', shutter: '#b8584a' });
  farTrees(group, treeRing(Y, 11, 4), { leaves: ['#7fb858', '#f2a0b8', '#74ac50', '#f7b8ca', '#8cc466'] });
  borders(course, group);
  bridge(course, group);
  zen(course, group);
  greenery(course, group);
  buildings(course, group);
  const flow = water(course, group);
  let v = 0;
  const parts = [];
  const pose = drawMovers(course, group, {
    scarer() { const k = new Kit(), L = course.scarer.len; k.within(mat4(-L / 2 + 1, 0, 0, 0, Math.PI / 2, 0), (q) => bamboo(q, 0, 0, L + 2, 1, CANE[0], '#5f8a30')).within(mat4(-L, 0, 0, 0, Math.PI / 2, 0), (q) => q.cyl(0, 0, -0.02, 0.8, 0.8, 0.3, '#e8e0a8', 12, Math.PI / 2)); for (const x of [-7, -19]) k.torus(x, 0, 0, 1.08, 0.2, RED, 0, Math.PI / 2); return k.mesh(); },
    koi(m) { const g = new THREE.Group(), f = koi(v++, 1.12);
      // It swims round the circle with its back outwards.
      f.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, m.spin > 0 ? 1 : -1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, m.spin > 0 ? 1 : -1, 0))); f.g.position.set(course.koi.r, 0, 0); g.add(f.g); parts.push(f.tail); return g; },
    rake() { const k = new Kit(); k.round(0, 1.5, 0, 1, 0.9, 7.2, 0.25, '#b8804a'); for (let i = 0; i < 8; i++) k.rod([0, 1.2, -3.1 + i * 0.89], [0.2, 0.1, -3.1 + i * 0.89], 0.22, '#7a5230', 0.14); k.rod([0, 1.7, 0], [0, 13, 13], 0.42, '#c8955a').cyl(0, 1.7, 0.4, 0.8, 0.8, 0.8, RED, 12, Math.PI / 2); return k.mesh(); },
    duck() {
      const k = new Kit(), duck = (x, z, s, body, head, bill) => k.within(mat4(x, 0, z, 0, Math.PI / 2, 0, s), (q) => { q.ball(0, 0.5, 0, 2, body, 0.72, 1.25).ball(0, 1.1, -2.3, 0.9, body, 0.7, 1.2).ball(0, 2.7, 1.9, 1.15, head).cyl(0, 1.7, 1.7, 0.7, 0.9, 1.6, '#ffffff', 12).round(0, 2.5, 3.2, 1.1, 0.35, 1.2, 0.15, bill); for (const e of [-1, 1]) q.ball(e * 0.75, 3, 2.7, 0.2, INK).ball(e * 1.75, 0.9, -0.2, 1.1, '#c8a27a', 0.7, 1.5, 0.35); });
      duck(0, 0, 1, '#b48a62', '#2f8a5a', '#ffb02e'); duck(0, 4, 0.5, '#ffe066', '#ffe066', '#ff8a2e'); duck(0, 6.8, 0.5, '#ffe066', '#ffe066', '#ff8a2e');
      return k.mesh();
    },
    frog() {
      const k = new Kit(), G = '#5cc04a', D = '#48a43a';
      k.ball(0, 1.6, 0, 1.9, G, 0.85, 1.1).ball(0, 1.1, 0.5, 1.6, '#e6f5b0', 0.75, 1).ball(0, 2.5, 1.2, 1.35, G, 0.75);
      for (const s of [-1, 1]) { k.ball(s * 0.85, 3.4, 1.2, 0.62, G).ball(s * 0.9, 3.5, 1.62, 0.42, '#fff8d8').ball(s * 0.92, 3.5, 1.95, 0.2, INK).ball(s * 1.7, 1, -0.7, 1.05, D, 0.8, 1.5).rod([s * 1.9, 0.3, 0], [s * 2.5, 0.15, 1.3], 0.32, D).rod([s * 1.1, 1.2, 1.4], [s * 1.5, 0.2, 2.1], 0.34, G); for (const t of [-0.4, 0, 0.4]) k.ball(s * 1.5 + t, 0.16, 2.5, 0.2, G); }
      k.tube([[-0.95, 2.2, 2.02], [0, 1.95, 2.45], [0.95, 2.2, 2.02]], 0.08, '#2f6a2a', 8, 5);
      const g = new THREE.Group(), m = k.mesh(); m.rotation.y = Math.PI / 2; g.add(m); g.userData.body = m; parts.frog = m; return g;
    },
  });
  const F = course.movers.find((m) => m.id === 'frog');
  return { group, update(time, tick) {
    flow(time); pose(time, tick);
    for (const t of parts) t.rotation.y = Math.sin(time * 14) * 0.45;
    // The frog crosses in three hops and turns round at each end.
    const u = ((((tick ?? time * 60) / 60) / F.period + (F.offset || 0)) % 1 + 1) % 1, k = 0.5 - 0.5 * Math.cos(u * Math.PI * 2);
    parts.frog.position.y = Math.abs(Math.sin(k * Math.PI * 3)) * 1.1; parts.frog.rotation.y = u < 0.5 ? Math.PI / 2 : -Math.PI / 2;
  } };
}
