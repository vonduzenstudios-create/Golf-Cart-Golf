// Haunted Manor scenery: the graveyard with its crypt and open graves, the pumpkin patch, the swamp and its bridge, the
// ruined manor room by room, and the iron fence round the cup. Colliders live in shared/courses/haunted.js; this only draws.
import * as THREE from 'three';
import { Kit, build, banks, pipes, walls, slab, merge, mat4, of, solidsOf, limb, specks, drawMovers, flames, hash, liquid, deckMat, vcolMat } from '../puzzle-kit.js';
import { label, words } from '../household-kit.js';

const STONE = ['#8f8ca3', '#a09cb0', '#7d7a92'], SLATE = '#5a5470', MOSS = '#5e7a4a', IRON = '#2c2836', DIRT = '#4a3a34';
const WOOD = ['#6b4f3e', '#7a5a45', '#5c4335'], PLUM = '#5a4d6e', TRIM = '#3a3049', ROOF = '#2b2338', PAPER = '#7a3f63', PAPER2 = '#8c4d73', GOLD = '#d9a520', WAX = '#efe6cf';
const GLOW = '#ffcf4a', BONE = '#efe6cf';
const BOOKS = ['#9c3b45', '#3f6b5a', '#c08a3a', '#4a4f8c', '#7a4a7a', '#b7a27a'];

const skull = (k, s = 1) => k.within(mat4(0, 0, 0, 0, 0, 0, s), () => {
  k.ball(0, 0.3, 0, 1, BONE, 0.95, 0.8).round(0, -0.6, 0.15, 1.1, 0.6, 0.9, 0.15, BONE);
  for (const e of [-1, 1]) k.ball(e * 0.4, 0.3, 0.62, 0.29, '#1b1726', 1, 0.6);
  for (let i = -1; i <= 1; i++) k.box(i * 0.25, -0.75, 0.6, 0.06, 0.3, 0.06, '#1b1726');
});
/** A candle, and where its flame goes. */
const candle = (k, fires, x, y, z, h = 0.9, s = 0.32) => { k.cyl(x, y + h / 2, z, 0.14, 0.17, h, WAX, 7); const f = new THREE.Vector3(x, y + h, z); if (k.base) f.applyMatrix4(k.base); fires.push([f.x, f.y, f.z, s]); };

function headstone(k, v) {
  const c = STONE[v % 3];
  if (v % 3 === 2) k.box(0, 0.5, 0, 3.4, 1, 1.1, c).round(0, 1.3, 0, 2.6, 0.8, 0.95, 0.12, STONE[1]).cyl(0, 3, 0, 0.5, 0.95, 3, c, 4, 0, Math.PI / 4).add(new THREE.ConeGeometry(0.55, 0.8, 4), STONE[1], mat4(0, 4.9, 0, 0, Math.PI / 4));
  else if (v % 3 === 1) { k.box(0, 0.4, 0, 3.3, 0.8, 1.2, c).box(0, 2.4, 0, 1.05, 4.2, 0.85, c).box(0, 3.2, 0, 3.3, 0.95, 0.85, c).torus(0, 3.2, 0, 1.15, 0.22, STONE[0], 0); k.within(mat4(0, 3.2, -0.3, 0, Math.PI, 0), () => skull(k, 0.42)); }
  else {
    k.box(0, 1.2, 0, 3.3, 2.6, 0.95, c).cyl(0, 2.5, 0, 1.65, 1.65, 0.95, c, 18, Math.PI / 2).torus(0, 2.5, -0.45, 1.4, 0.1, STONE[2], 0, 0, 0, Math.PI);
    for (const s of [-1, 1]) k.box(s * 1.4, 1.3, -0.45, 0.2, 2.4, 0.2, STONE[2]);
  }
  k.round(0, 0.05, 0, 3.8, 0.4, 1.7, 0.15, MOSS).ball(1.5, 0.25, -0.6, 0.45, MOSS, 0.6).ball(-1.4, 0.3, -0.55, 0.35, '#6f8c52', 0.6);
}

function graveyard(course, fires) {
  const group = new THREE.Group(), C = course.crypt, w = C.hw;
  const lines = [['HERE LIES', 'MY LAST BALL'], ['R.I.P.'], ['R.I.P.'], ['TOOK A', 'MULLIGAN']];
  group.add(build((k) => {
    course.graves.forEach(([x, z, yaw, v]) => k.within(mat4(x, 0, z, 0, yaw, 0), () => headstone(k, v)));
    // The crypt: a little temple with columns, a pediment and a stone roof.
    k.within(mat4(0, 0, (C.z0 + C.z1) / 2), () => {
      const d = (C.z1 - C.z0) / 2;
      for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) for (const s of [-1, 1]) k.box(s * (w - 0.35), 0.75 + r * 1.5, -d + 0.75 + i * 1.5, 0.75, 1.44, 1.44, STONE[(i + r * 2) % 3]);
      k.box(0, 3, 0.2, w * 2 - 0.8, 5.9, d * 2 - 0.9, SLATE).box(0, 6.2, 0, w * 2 + 1.4, 0.5, d * 2 + 1.6, STONE[1]).box(0, 6.6, 0, w * 2 + 1, 0.35, d * 2 + 1.2, STONE[2]);
      const tri = new THREE.Shape(); tri.moveTo(-w - 0.5, 0); tri.lineTo(w + 0.5, 0); tri.lineTo(0, 2.8);
      k.add(new THREE.ExtrudeGeometry(tri, { depth: d * 2 + 0.6, bevelEnabled: false }), STONE[0], mat4(0, 6.75, -d - 0.3));
      const a = Math.atan2(2.8, w + 0.5), L = Math.hypot(2.8, w + 0.5) + 0.7;
      for (const s of [-1, 1]) {
        for (let i = 0; i < 5; i++) k.box(s * (w / 2 + 0.35), 8.4, -d + 0.6 + i * 1.95, L, 0.4, 1.84, i % 2 ? SLATE : '#665f7e', 0, 0, -s * a);
        k.cyl(s * (w - 0.6), 3, -d - 0.35, 0.42, 0.5, 5.6, STONE[1], 12).box(s * (w - 0.6), 0.3, -d - 0.35, 1.3, 0.6, 1.3, STONE[0]).box(s * (w - 0.6), 5.75, -d - 0.35, 1.3, 0.5, 1.3, STONE[0]);
        // Stone urns on the corners.
        k.lathe(s * (w + 0.1), 6.8, -d - 0.2, [[0.3, 0], [0.25, 0.3], [0.6, 0.8], [0.7, 1.3], [0, 1.3]], STONE[2], 10); fires.push([s * (w + 0.1), 8.1, C.z0 - 0.2, 0.7]);
        k.tube([[s * (w + 0.1), 0, -d + 2], [s * (w + 0.25), 2.4, -d + 2.6], [s * (w + 0.1), 4.4, -d + 1.8], [s * (w + 0.6), 6.2, -d + 2.7]], 0.16, MOSS, 10, 5);
        for (let i = 0; i < 7; i++) k.ball(s * (w + 0.25), 0.6 + i * 0.85, -d + 2.2 + Math.sin(i * 2) * 0.5, 0.42, i % 2 ? MOSS : '#6f8c52', 0.8);
      }
      k.within(mat4(0, 7.9, -d - 0.4, 0, Math.PI, 0), () => skull(k, 0.72));
      k.box(0, 10.4, -d + 0.4, 0.4, 2.2, 0.4, STONE[1]).box(0, 10.8, -d + 0.4, 1.4, 0.4, 0.4, STONE[1]);
      // The rail the slab slides along.
      k.box(1.6, 0.06, -d - 4.6, 14, 0.12, 1.1, STONE[2]);
    });
    // Open graves: boards round the edge, earth walls, and a coffin at the bottom.
    for (const p of course.pits.filter((q) => q.grave)) {
      const x = (p.x0 + p.x1) / 2, z = (p.z0 + p.z1) / 2, X = p.x1 - p.x0, Z = p.z1 - p.z0;
      for (const s of [-1, 1]) { k.box(x + s * (X / 2 + 0.3), 0.08, z, 0.9, 0.3, Z + 1.5, WOOD[0]).box(x, 0.08, z + s * (Z / 2 + 0.3), X, 0.3, 0.9, WOOD[1]); k.box(x + s * (X / 2 - 0.1), -3, z, 0.3, 6, Z, DIRT).box(x, -3, z + s * (Z / 2 - 0.1), X, 6, 0.3, '#3d2f2b'); }
      k.box(x, -6, z, X, 0.3, Z, '#2d2220');
      k.within(mat4(x, -5.2, z, 0, 0.12, 0), () => {
        const s = new THREE.Shape(); [[-0.9, -2.8], [0.9, -2.8], [1.6, 1.3], [0.9, 2.8], [-0.9, 2.8], [-1.6, 1.3]].forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b)));
        k.add(new THREE.ExtrudeGeometry(s, { depth: 1.2, bevelEnabled: false }), WOOD[1], mat4(0, 0, 0, -Math.PI / 2)).box(0, 1.25, -0.6, 0.25, 0.1, 2.4, GOLD).box(0, 1.25, -1, 1.2, 0.1, 0.25, GOLD);
      });
      // The spoil heap, behind the wall, with the shovel still in it.
      const e = Math.sign(x) * 15.5; k.lathe(e, course.heightAt(e, z) - 0.5, z, [[3, 0], [2.4, 0.9], [1.2, 1.8], [0, 2.1]], DIRT, 9).cyl(e, course.heightAt(e, z) + 2.6, z, 0.1, 0.1, 3.4, WOOD[1], 6, 0, 0, 0.3).box(e - 0.75, course.heightAt(e, z) + 4.2, z, 0.9, 0.15, 0.2, WOOD[0], 0, 0, 0.3);
    }
  }));
  course.graves.forEach(([x, z, yaw, v], i) => {
    const m = label(2.4, 1.5, (g, W, H) => lines[i].forEach((t, j, a) => words(g, t, W / 2, H * ((j + 0.5) / a.length), a.length > 1 ? 38 : 66, '#38344a')), 256);
    m.material.transparent = true;
    m.material.depthWrite = false;
    if (v % 3 === 1) m.scale.setScalar(0.4);
    const back = v % 3 === 2 ? 0.58 : v % 3 === 1 ? 0.45 : 0.5, y = v % 3 === 2 ? 1.05 : v % 3 === 1 ? 1.6 : 1.9;
    m.position.set(x - Math.sin(yaw) * back, y, z - Math.cos(yaw) * back); m.rotation.y = yaw + Math.PI;
    group.add(m);
  });
  return group;
}

function pumpkins(course, lit) {
  const k = new Kit();
  course.pumpkins.forEach(([x, z], i) => k.within(mat4(x, 0, z, 0, Math.PI / 2 + (hash(i) - 0.5) * 0.5, 0), () => {
    const c = ['#f07c1e', '#e8691a', '#f58c2a'][i % 3];
    for (let j = 0; j < 10; j++) { const a = (j / 10) * Math.PI * 2; k.add(new THREE.SphereGeometry(1.15, 9, 8), j % 2 ? c : '#d85f16', mat4(Math.cos(a) * 0.95, 1.5, Math.sin(a) * 0.95, 0, -a, 0, 1, 1.32, 0.62)); }
    k.tube([[0, 2.7, 0], [0.1, 3.3, 0], [0.55, 3.7, 0.1]], 0.2, '#4d6b2a', 5, 6).tube([[0.2, 2.9, 0], [1, 3.2, 0.6], [1.6, 2.7, 0.5], [2, 3, 0.9]], 0.07, '#5f8234', 9, 5);
    const eye = (s) => { const t = new THREE.Shape(); t.moveTo(s * 0.22, 0.05); t.lineTo(s * 1.05, 0.35); t.lineTo(s * 0.75, -0.3); return t; };
    const mouth = new THREE.Shape(); [[-1.05, 0.25], [-0.6, -0.1], [-0.4, 0.08], [-0.15, -0.18], [0.15, 0.02], [0.4, -0.18], [0.65, 0.05], [1.05, 0.25], [0.7, -0.45], [0.35, -0.62], [0.1, -0.42], [-0.15, -0.65], [-0.7, -0.45]].forEach(([a, b], n) => (n ? mouth.lineTo(a, b) : mouth.moveTo(a, b)));
    lit.within(mat4(x, 0, z, 0, Math.PI / 2 + (hash(i) - 0.5) * 0.5, 0), () => { for (const [s, y] of [[eye(-1), 1.95], [eye(1), 1.95], [mouth, 1.15]]) lit.add(new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false }), GLOW, mat4(0, y, 1.5)); });
  }));
  // Vines between them and a scarecrow keeping watch over the wall.
  for (let i = 0; i < 4; i++) { const [a, b] = [course.pumpkins[i], course.pumpkins[i + 1]]; k.tube([[a[0], 0.06, a[1]], [(a[0] * 2 + b[0]) / 3 + 1.5, 0.06, (a[1] * 2 + b[1]) / 3], [(a[0] + b[0] * 2) / 3 - 1.5, 0.06, (a[1] + b[1] * 2) / 3], [b[0], 0.06, b[1]]], 0.12, '#4d6b2a', 14, 4); }
  k.within(mat4(-34, course.heightAt(-34, 109), 109, 0, Math.PI, 0), () => {
    k.cyl(0, 3.5, 0, 0.22, 0.28, 8, WOOD[2], 7).cyl(0, 5.2, 0, 0.18, 0.18, 6.4, WOOD[2], 7, 0, 0, Math.PI / 2).lathe(0, 2.4, 0, [[1.5, 0], [1.1, 1.6], [0.95, 3], [0.4, 3.4], [0, 3.4]], '#7a4a5a', 9);
    for (const s of [-1, 1]) k.cyl(s * 1.7, 5.2, 0, 0.42, 0.55, 2.2, '#8c5668', 8, 0, 0, s * Math.PI / 2).ball(s * 3.1, 5.2, 0, 0.45, GOLD);
    k.ball(0, 6.8, 0, 1.05, '#d9b57a').cyl(0, 7.4, 0, 1.7, 1.7, 0.16, ROOF, 14).cyl(0, 8.1, 0, 0.55, 1, 1.5, ROOF, 10);
    lit.within(k.base, () => { for (const s of [-1, 1]) lit.ball(s * 0.36, 6.95, 0.92, 0.17, GLOW); });
  });
  return k.mesh();
}

function swamp(course) {
  const S = course.swamp, group = new THREE.Group();
  const water = liquid({ x0: S.x0 + 0.5, x1: S.x1 - 0.5, z0: S.z0, z1: S.z1 }, -1.2, { color: '#5b8f3a', fleck: '#b4e05c', flow: [0, 0.8], n: 34 });
  group.add(water.group, build((k) => {
    for (let i = 0; i < 15; i++) k.box(S.x0 - 0.5 + i * 1.07, 0.04, 93, 0.95, 0.24, 8.3 + (hash(i) - 0.5) * 0.7, WOOD[i % 3], 0, (hash(i, 2) - 0.5) * 0.06);
    // Crooked posts under the bridge, standing no higher than its edge.
    for (const x of [-69, -63, -57]) for (const z of [89.2, 96.8]) k.cyl(x, -1.6, z, 0.34, 0.42, 3.6, WOOD[2], 7, 0, 0, (hash(x, z) - 0.5) * 0.2).torus(x, -0.1, z, 0.42, 0.1, WAX);
    for (let i = 0; i < 26; i++) { const e = i % 2 ? 1 : -1, x = S.x0 + 1.4 + hash(i, 1) * 11, z = e > 0 ? 99 + hash(i, 2) * 4.6 : 84.6 + hash(i, 2) * 3; k.cyl(x, -0.4, z, 0.06, 0.09, 2.2 + hash(i, 3), '#7c9a3c', 4, (hash(i, 5) - 0.5) * 0.3); if (i % 2) k.cyl(x, 0.8, z, 0.16, 0.16, 0.7, '#6b4230', 6); }
    for (let i = 0; i < 9; i++) { const x = S.x0 + 1.8 + hash(i, 7) * 10, z = i % 2 ? 99.4 + hash(i, 8) * 4 : 84.8 + hash(i, 8) * 2.6; k.add(new THREE.CylinderGeometry(0.95, 0.95, 0.1, 12, 1, false, 0.4, 5.6), '#79b04a', mat4(x, -1.1, z, 0, i)); if (i % 3 === 0) k.add(new THREE.ConeGeometry(0.35, 0.5, 6), '#d58ad0', mat4(x, -0.85, z)); }
  }));
  // Eyes that watch from the water.
  const eyes = [[-60.5, 86.2], [-66, 101.6], [-59, 102.6]].map(([x, z]) => { const m = build((k) => { for (const s of [-1, 1]) k.ball(0, 0, s * 0.5, 0.42, '#5a7a36').ball(0.25, 0.1, s * 0.5, 0.28, GLOW).ball(0.48, 0.1, s * 0.5, 0.1, '#1b1726'); }, { outline: 0.03 }); m.position.set(x, -1, z); group.add(m); return m; });
  const gas = specks({ n: 40, box: [S.x0, S.x1, -1, 5, S.z0, S.z1], color: '#c7ff6b', size: 0.6, speed: 0.7 });
  group.add(gas.pts);
  return { group, update(t) { water.update(t); gas.update(t); eyes.forEach((m, i) => { m.position.y = -1.05 + Math.sin(t * 0.9 + i * 2) * 0.35; }); } };
}

const bookshelf = (k, L, hx, hy, seed) => {
  // Along z, centred, both sides full of books.
  k.box(0, 0, 0, hx * 1.1, hy * 2, L - 0.1, WOOD[2]).box(0, hy - 0.12, 0, hx * 2 + 0.3, 0.3, L, WOOD[1]).box(0, -hy + 0.18, 0, hx * 2 + 0.2, 0.36, L, WOOD[1]);
  for (const e of [-1, 1]) k.box(0, 0, e * (L / 2 - 0.13), hx * 2 + 0.1, hy * 2, 0.26, WOOD[1]);
  const rows = 4, H = (hy * 2 - 0.6) / rows;
  for (let r = 0; r < rows; r++) {
    const y = -hy + 0.36 + r * H;
    if (r) k.box(0, y, 0, hx * 2, 0.12, L - 0.4, WOOD[1]);
    for (let z = -L / 2 + 0.45, i = 0; z < L / 2 - 0.4; i++) { const w = 0.24 + hash(i, r + seed) * 0.2, h = H * (0.6 + hash(i, r * 3 + seed) * 0.25); if (hash(i * 2, r + seed) > 0.1) k.box(0, y + 0.06 + h / 2, z + w / 2, hx * 1.75, h, w * 0.92, BOOKS[Math.floor(hash(i, seed + r * 7) * 6)], hash(i, 5 + r) > 0.88 ? 0.15 : 0); z += w; }
  }
};
const portrait = (k, x, y, z, ry, i) => k.within(mat4(x, y, z, 0, ry, (hash(i) - 0.5) * 0.2), () => {
  k.round(0, 0, 0, 2.1, 2.7, 0.25, 0.1, GOLD).box(0, 0, 0.1, 1.6, 2.2, 0.12, ['#33465a', '#4a3350', '#35503f'][i % 3]);
  k.lathe(0, -1.05, 0.12, [[0.62, 0], [0.55, 0.5], [0.2, 0.75], [0, 0.75]], ['#6b2f3a', '#2b2338', '#5a5470'][i % 3], 8).ball(0, 0.15, 0.2, 0.36, ['#c7d8a8', '#e8d6c0', '#d7dcf5'][i % 3], 1.2, 0.5);
  if (i % 2) k.box(0, 0.62, 0.22, 0.9, 0.1, 0.2, ROOF).box(0, 0.85, 0.22, 0.55, 0.42, 0.2, ROOF); else k.ball(0, 0.48, 0.16, 0.38, '#7d7a92', 0.6, 0.6);
  for (const s of [-1, 1]) k.ball(s * 0.13, 0.2, 0.38, 0.07, '#c62f3d');
});

function manor(course, fires, lit) {
  const M = course.manor, F = 4, T = F + M.h, group = new THREE.Group(), W = M.x1 - M.x0;
  // Inside faces: skirting, striped paper, picture rail and plaster, on every piece of wall.
  group.add(walls(course, ['manorwall'], merge([slab(-1, -0.72, 1.12, WOOD[0]), slab(-0.72, -0.66, 1.2, WOOD[1]), slab(-0.66, 0.42, 1, PAPER), ...[-0.5, 0.5].map((z) => new Kit().box(0, -0.12, z, 2.04, 1.08, 0.5, PAPER2).parts[0]), slab(0.42, 0.48, 1.15, WOOD[1]), slab(0.48, 0.94, 1, '#b0a0b8'), slab(0.94, 1.02, 1.2, TRIM)])));
  const window_ = (k, x, y, z, ry, s = 1) => {
    k.within(mat4(x, y, z, 0, ry, 0, s), () => { k.box(0, -1.75, 0.1, 2.9, 0.35, 0.7, TRIM).box(0, 1.85, 0.1, 2.9, 0.35, 0.6, TRIM); for (const e of [-1, 1]) k.box(e * 1.22, 0, 0.1, 0.28, 3.5, 0.4, TRIM).within(mat4(e * 2.05, 0, 0.12, 0, 0, e * (hash(x, z) - 0.3) * 0.16), () => { k.box(0, 0, 0, 1.15, 3.4, 0.2, SLATE); for (let i = -2; i <= 2; i++) k.box(0, i * 0.62, 0.12, 0.9, 0.36, 0.08, TRIM); }); k.box(0, 0, 0.16, 0.16, 3.4, 0.16, TRIM).box(0, 0.3, 0.16, 2.3, 0.16, 0.16, TRIM); });
    lit.within(mat4(x, y, z, 0, ry, 0, s), () => lit.box(0, 0, 0.02, 2.3, 3.4, 0.1, hash(x * 3, z) < 0.25 ? '#5b7fd0' : '#ffb84a'));
  };
  group.add(build((k) => {
    // Clapboard outside, with some boards missing.
    const rows = 11, y0 = F - 5, rh = (T + 0.4 - y0) / rows;
    for (let r = 0; r < rows; r++) {
      const y = y0 + (r + 0.5) * rh, c = r % 2 ? PLUM : '#645678';
      for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { if (r > 4 && hash(i * 5 + r, s + 9) < 0.06) continue; k.box(s > 0 ? M.x1 + 1.3 : M.x0 - 1.3, y, M.z0 + (i + 0.5) * 8, 0.45, rh * 0.96, 8, c, 0, 0, s * 0.05); }
      for (const [z, s] of [[M.z0 - 2.2, -1], [M.z1 + 2.2, 1]]) for (const [a, b] of [[M.x0 - 1.4, -106.4], [-81.6, M.x1 + 1.4]]) k.box((a + b) / 2, y, z, b - a, rh * 0.96, 0.45, c, -s * 0.05);
    }
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) window_(k, s > 0 ? M.x1 + 1.6 : M.x0 - 1.6, F + 4.2, M.z0 + 9 + i * 10, s * Math.PI / 2);
    // Portraits and sconces along the inside of the outer walls.
    for (const s of [-1, 1]) for (let i = 0; i < 13; i++) {
      const z = M.z0 + 5 + i * 6.6, x = s > 0 ? M.x1 - 1.15 : M.x0 + 1.15, ry = -s * Math.PI / 2;
      if (Math.abs(z - M.a) < 1.8 || Math.abs(z - M.b) < 1.8 || (s < 0 && z > 188)) continue;
      if (i % 2) portrait(k, x, F + 5.3, z, ry, i + (s > 0 ? 3 : 0)); else { k.box(x - s * 0.3, F + 5, z, 0.8, 0.18, 0.18, GOLD).cyl(x - s * 0.6, F + 5.1, z, 0.3, 0.12, 0.25, GOLD, 8); candle(k, fires, x - s * 0.6, F + 5.2, z, 0.7); }
    }
    // Front door: an arch between two posts under a tall gable with a round window; the back gable has half fallen down.
    for (const [z, s] of [[M.z0 - 2.4, -1], [M.z1 + 2.4, 1]]) {
      for (const x of [-105.6, -82.4]) k.round(x, F + 4.2, z, 1.6, 9.6, 1.9, 0.2, TRIM).box(x, F + 9.2, z, 2.2, 0.6, 2.3, SLATE).box(x, F + 0.3, z, 2.2, 0.9, 2.3, SLATE);
      k.box(M.x, F + 9.9, z, 26, 1.1, 1.7, TRIM);
      const g = new THREE.Shape(), pts = s < 0 ? [[-23, 0], [23, 0], [0, 15]] : [[-23, 0], [23, 0], [15, 5.2], [12.5, 4.2], [10, 7.4], [7, 5.4], [4, 7.8], [0, 5], [-4, 7.4], [-9, 9.2]];
      pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b)));
      k.add(new THREE.ExtrudeGeometry(g, { depth: 0.9, bevelEnabled: false }), PLUM, mat4(M.x, F + 10.3, z - 0.45));
      if (s < 0) {
        for (let r = 0; r < 6; r++) k.box(M.x, F + 11.4 + r * 2.1, z - 0.55, 2 * (22 - r * 3.25), 0.22, 0.2, TRIM);
        k.torus(M.x, F + 15.6, z - 0.6, 2.1, 0.32, GOLD, 0).box(M.x, F + 15.6, z - 0.75, 0.2, 4, 0.2, TRIM).box(M.x, F + 15.6, z - 0.75, 4, 0.2, 0.2, TRIM);
        lit.cyl(M.x, F + 15.6, z - 0.55, 2, 2, 0.2, '#ffb84a', 20, Math.PI / 2);
        k.within(mat4(M.x, F + 11, z - 1.3, 0, Math.PI, 0), () => skull(k, 1.3));
        const a = Math.atan2(15, 23), len = Math.hypot(15, 23) + 1.5;
        for (const e of [-1, 1]) k.box(M.x + e * 11.5, F + 18.2, z, len, 0.8, 2.4, ROOF, 0, 0, -e * a);
        // Steps' newel lanterns.
        for (const x of [-107, -81]) k.cyl(x, F + 2.3, z - 2.6, 0.18, 0.26, 5.6, IRON, 7).cyl(x, F + 5.8, z - 2.6, 0.5, 0.35, 0.2, IRON, 6).add(new THREE.ConeGeometry(0.7, 0.6, 6), IRON, mat4(x, F + 7.2, z - 2.6)), lit.cyl(x, F + 6.4, z - 2.6, 0.42, 0.34, 1, GLOW, 6);
      }
    }
    // What is left of the roof: slates hanging on along both eaves, with bare rafters between them.
    const a = Math.atan2(15, 23);
    for (const s of [-1, 1]) for (let i = 0; i < 11; i++) {
      const z = M.z0 + 4 + i * 8, l = i === 0 ? 14 : 3.5 + hash(i, s + 3) * 6, x0 = s > 0 ? M.x1 + 2.6 : M.x0 - 2.6;
      k.box(x0 - s * (l / 2) * Math.cos(a), T + (l / 2) * Math.sin(a) + 0.2, z, l, 0.6, 7.9, i % 2 ? ROOF : '#352b44', 0, 0, -s * a);
      const r = 11 + hash(i, s + 6) * 14; if (i % 2 === 0) k.box(x0 - s * (r / 2) * Math.cos(a), T - 0.5 + (r / 2) * Math.sin(a), z, r, 0.45, 0.45, WOOD[0], 0, 0, -s * a);
    }
    // Corner towers, a little crooked.
    for (const [x, z, h, tilt] of [[M.x0 - 4, M.z0 - 2, 25, 0.04], [M.x1 + 4, M.z0 - 2, 19, -0.05], [M.x0 - 4, M.z1 + 2, 17, 0.05]]) k.within(mat4(x, F - 6, z, 0, 0, tilt), () => {
      k.cyl(0, h / 2, 0, 4.6, 5, h, PLUM, 8).cyl(0, h, 0, 5.4, 5, 1, TRIM, 8).cyl(0, h * 0.62, 0, 5.05, 5.05, 0.5, TRIM, 8).cyl(0, h + 5.4, 0, 0.1, 6.2, 10, ROOF, 8).cyl(0, h + 11.4, 0, 0.1, 0.1, 3, IRON, 5).ball(0, h + 10.6, 0, 0.4, GOLD);
      for (let i = 0; i < 8; i++) { const b = (i + 0.5) * Math.PI / 4; for (const y of [h * 0.8, h * 0.44]) { if (hash(i, y) < 0.25) continue; k.within(mat4(Math.sin(b) * 4.55, y, Math.cos(b) * 4.55, 0, b, 0), () => k.box(0, 0, 0, 2, 3, 0.4, TRIM)); lit.within(k.base.clone().multiply(mat4(Math.sin(b) * 4.8, y, Math.cos(b) * 4.8, 0, b, 0)), () => { lit.box(-0.42, 0, 0, 0.7, 2.5, 0.12, '#ffb84a'); lit.box(0.42, 0, 0, 0.7, 2.5, 0.12, '#ffb84a'); }); } }
    });
    k.box(M.x0 - 3, F + 9, 170, 3, 26, 4, '#6d5a5a').box(M.x0 - 3, F + 22, 170, 3.8, 1, 4.8, SLATE);
    // Inside walls: books in the library, panelling and portraits round the gallery.
    of(course, 'panel').forEach((d, i) => k.within(deckMat(d), () => {
      const Z = d.hz * 2;
      if (Math.abs(d.z - M.a) < 0.5) { bookshelf(k, Z, d.hx, d.hy, i); return; }
      k.box(0, 0, 0, 1, 5, Z, PAPER).box(0, -1.7, 0, 1.16, 1.6, Z, WOOD[0]).box(0, -0.85, 0, 1.3, 0.16, Z, WOOD[1]).box(0, 2.45, 0, 1.4, 0.3, Z + 0.2, TRIM);
      for (let z = -Z / 2 + 1; z < Z / 2; z += 2) for (const s of [-1, 1]) k.box(s * 0.6, -1.7, z, 0.08, 1.1, 1.4, WOOD[1]);
      if (Z > 8) for (let j = 0, z = -Z / 2 + 2; z < Z / 2 - 1; z += 4.2, j++) for (const s of [-1, 1]) portrait(k, s * 0.56, 0.75, z, s * Math.PI / 2, i * 3 + j + (s > 0 ? 1 : 0));
    }));
    // The dining table, laid for guests who never left.
    for (const d of of(course, 'table')) k.within(mat4(d.x, 4, d.z), () => {
      k.round(0, 2.25, 0, 5, 0.6, 8, 0.12, WAX); for (const s of [-1, 1]) { k.box(s * 2.4, 1.4, 0, 0.12, 1.6, 7.8, '#d8cbb2').box(0, 1.4, s * 3.9, 4.8, 1.6, 0.12, '#d8cbb2'); for (const e of [-1, 1]) k.cyl(s * 2, 0.8, e * 3.4, 0.24, 0.16, 1.6, WOOD[2], 7); }
      k.box(0, 2.58, 0, 1.4, 0.06, 7.9, '#7a2f45');
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.cyl(s * 1.7, 2.6, -2.9 + i * 1.95, 0.5, 0.36, 0.1, '#c9d2e6', 12).lathe(s * 1.45, 2.55, -2.2 + i * 1.95, [[0.22, 0], [0.06, 0.1], [0.06, 0.4], [0.24, 0.6], [0.2, 0.95], [0, 0.6]], GOLD, 8);
      for (const z of [-2.2, 2.2]) { k.cyl(0, 3.1, z, 0.1, 0.34, 1.1, GOLD, 8).box(0, 3.5, z, 1.5, 0.12, 0.12, GOLD); for (const x of [-0.7, 0, 0.7]) candle(k, fires, x, 3.55, z, 0.6, 0.28); }
      k.lathe(0, 2.6, 0, [[1, 0], [1.05, 0.25], [0.2, 0.3], [0, 0.3]], '#c9d2e6', 14); k.within(mat4(0, 3.4, 0, 0, Math.PI / 2, 0), () => skull(k, 0.62));
    });
    // Ballroom: fluted pillars, one snapped off, with the pipe organ on the wall and a chandelier.
    solidsOf(course, 'pillar').forEach((p, i) => k.within(mat4(p.x, 4, p.z), () => {
      const h = i === 2 ? 5.2 : 7;
      k.box(0, 0.25, 0, 2.7, 0.5, 2.7, STONE[0]).torus(0, 0.65, 0, 1.1, 0.24, STONE[1]).cyl(0, h / 2 + 0.3, 0, 0.92, 1.05, h - 0.6, '#cfc6da', 12);
      for (let j = 0; j < 8; j++) k.box(Math.cos(j * 0.785) * 0.98, h / 2 + 0.3, Math.sin(j * 0.785) * 0.98, 0.16, h - 1, 0.16, STONE[1], 0, -j * 0.785);
      if (i === 2) k.add(new THREE.ConeGeometry(1, 1.1, 7), '#cfc6da', mat4(0.2, h + 0.3, 0, 0, 0, 0.3)); else k.torus(0, h - 0.5, 0, 1.05, 0.22, GOLD).box(0, h, 0, 2.7, 0.6, 2.7, STONE[0]);
      k.tube(Array.from({ length: 12 }, (_, j) => [Math.cos(j * 0.9 + i) * 1.15, j * 0.45, Math.sin(j * 0.9 + i) * 1.15]), 0.1, MOSS, 26, 4);
    }));
    k.within(mat4(M.x0 + 1.5, F, 198, 0, Math.PI / 2, 0), () => {
      k.round(0, 4.6, 0.1, 15, 1.4, 1.2, 0.2, WOOD[0]).box(0, 5.4, 0.2, 15.6, 0.3, 1.6, GOLD);
      for (let i = -9; i <= 9; i++) { const h = 9 - Math.abs(Math.abs(i) - 5) * 0.8 + (i === 0 ? 2.4 : 0); k.cyl(i * 0.78, 5.4 + h / 2, 0.1, 0.33, 0.33, h, i % 2 ? '#c9a94e' : '#dbc069', 9).cyl(i * 0.78, 6.4, 0.38, 0.13, 0.2, 0.7, '#2b2338', 5).add(new THREE.ConeGeometry(0.33, 0.6, 9), '#a98a34', mat4(i * 0.78, 5.4 + h + 0.3, 0.1)); }
    });
    for (const [z, w] of [[162, 14], [174, 14], [198, 40]]) k.box(M.x, F + 12.1, z, w === 40 ? W : w + 2, 0.8, 0.8, WOOD[2]);
    for (const z of [162, 174]) for (const x of [-101, -87]) k.box(x, F + 8.5, z, 0.9, 8, 0.9, WOOD[2]);
    k.within(mat4(M.x, F + 7.6, 198), () => {
      k.cyl(0, 2.4, 0, 0.09, 0.09, 4.6, IRON, 5).ball(0, 0.2, 0, 0.6, GOLD).torus(0, 0, 0, 3.2, 0.18, GOLD).torus(0, 1.3, 0, 1.7, 0.14, GOLD);
      for (let i = 0; i < 8; i++) { const b = i * 0.785, x = Math.cos(b) * 3.2, z = Math.sin(b) * 3.2; k.tube([[0, 0.2, 0], [x * 0.5, -0.4, z * 0.5], [x, 0, z]], 0.09, GOLD, 5, 4).cyl(x, 0.2, z, 0.32, 0.16, 0.2, GOLD, 7).cyl(x, 0.6, z, 0.12, 0.14, 0.7, WAX, 6); fires.push([M.x + x, F + 8.5, 198 + z, 0.32]); }
    });
  }));
  const rugs = new Kit(), rug = (x, z, w, d, a, b, y = F + 0.03) => rugs.box(x, y, z, w, 0.04, d, b).box(x, y + 0.02, z, w - 0.9, 0.04, d - 0.9, a).box(x, y + 0.04, z, w - 1.6, 0.03, d - 1.6, b).box(x, y + 0.05, z, w - 2, 0.03, d - 2, a);
  rug(M.x, 137, 9, 22, '#8c2f45', GOLD); rug(M.x, 168, 7, 26, '#8c2f45', GOLD); rug(-79.8, 168, 8.5, 14, '#3f5a6b', GOLD); rug(-108, 170, 8, 14, '#4a6b4a', GOLD);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) rugs.box(-110 + i * 4, F + 0.03, 187.6 + j * 4, 3.92, 0.04, 3.92, (i + j) % 2 ? '#3a3049' : '#a89cb8');
  group.add(rugs.mesh({ outline: 0, shadow: false }));
  for (const [x, z, c] of [[M.x, 140, 0xffc26a], [M.x, 168, 0xff9a5a], [M.x, 198, 0xffc26a]]) { const l = new THREE.PointLight(c, 48, 40, 1.5); l.position.set(x, F + 7, z); group.add(l); }

  return group;
}

/** A sheet of a ghost, facing +z, its middle at the origin. */
function ghost(s = 1, tint = '#eef1ff') {
  const k = new Kit(), dark = '#1b1726', N = 20;
  const ring = (r, y, wave) => Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2, w = 1 + Math.sin(a * 5) * wave; return [Math.cos(a) * r * w * s, y * s, Math.sin(a) * r * w * s]; });
  const rings = [[0.05, 1.95, 0], [0.75, 1.8, 0], [1.15, 1.3, 0], [1.25, 0.5, 0.02], [1.35, -0.4, 0.06], [1.6, -1.2, 0.12], [1.85, -1.75, 0.2]].map((r) => ring(...r));
  const pos = []; for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < N; j++) { const a = rings[i][j], b = rings[i][(j + 1) % N], c = rings[i + 1][j], d = rings[i + 1][(j + 1) % N]; pos.push(...a, ...b, ...c, ...b, ...d, ...c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  k.add(g, tint);
  for (const e of [-1, 1]) k.add(limb([[e * s * 0.9, 0.5 * s, 0.4 * s, 0.4 * s], [e * s * 1.4, 0.6 * s, 0.95 * s, 0.32 * s], [e * s * 1.5, 0.95 * s, 1.5 * s, 0.12 * s]], tint, 7), tint).ball(e * s * 0.42, 1.12 * s, 1.03 * s, 0.24 * s, dark, 1.4, 0.5).ball(e * s * 0.75, 0.75 * s, 0.98 * s, 0.16 * s, '#ffb3c8', 0.7, 0.4);
  k.ball(0, 0.55 * s, 1.2 * s, 0.26 * s, dark, 1.3, 0.4);
  const m = new THREE.Mesh(merge(k.parts), new THREE.MeshToonMaterial({ vertexColors: true, transparent: true, opacity: 0.9, emissive: '#5f6bb0', emissiveIntensity: 0.3, side: THREE.DoubleSide }));
  m.castShadow = true;
  return m;
}

function tree(k, x, y, z, s, ry) {
  k.within(mat4(x, y, z, 0, ry, 0, s), () => {
    const c = '#3a2f3f';
    k.add(limb([[0, -1, 0, 2.2], [0.2, 1.2, 0, 1.45], [-0.4, 4, 0.2, 1.1], [0.5, 7, 0, 0.85], [1.6, 9.6, 0.3, 0.55], [1.2, 12, 0.5, 0.12]], c, 9), c);
    for (const b of [[[-0.3, 5, 0, 0.7], [-2.4, 6.6, 0.8, 0.45], [-4.4, 6.4, 1.4, 0.3], [-5.8, 7.8, 1.2, 0.06]], [[0.5, 7, 0, 0.6], [2.8, 7.4, -0.8, 0.4], [4.8, 6.8, -1, 0.25], [6, 7.8, -1.4, 0.05]], [[1.2, 8.6, 0.2, 0.5], [-0.6, 10.6, -0.8, 0.3], [-2.6, 11.2, -1, 0.05]], [[-2.4, 6.6, 0.8, 0.35], [-3, 8.4, 1.6, 0.2], [-2.6, 9.8, 2, 0.04]], [[2.8, 7.4, -0.8, 0.3], [3.6, 9.2, -0.2, 0.18], [4.8, 10, 0, 0.04]]]) k.add(limb(b, c, 6), c);
    for (let i = 0; i < 5; i++) { const a = i * 1.257; k.add(limb([[0, 0.4, 0, 0.9], [Math.cos(a) * 2, 0, Math.sin(a) * 2, 0.5], [Math.cos(a) * 3.6, -0.8, Math.sin(a) * 3.6, 0.1]], c, 6), c); }
  });
}

export default function buildHaunted(course) {
  const group = new THREE.Group(), fires = [], lit = new Kit();
  // Lane walls: mossy blocks under a pale coping.
  group.add(walls(course, ['lanewall'], merge([slab(-1, 0.55, 0.9, STONE[2]), ...[-0.5, 0.5].map((z, i) => new Kit().box(0, -0.1 + i * 0.06, z, 1.98, 1.1, 0.92, STONE[i ? 0 : 2]).parts[0]), slab(0.55, 1, 1.15, '#b9b4cc'), slab(-1, -0.55, 1.12, MOSS)])));
  group.add(banks(course, { body: '#ff8a1c', stripe: '#2b2338' }));
  const bog = swamp(course);
  group.add(graveyard(course, fires), pumpkins(course, lit), bog.group, manor(course, fires, lit));

  group.add(build((k) => {
    // The gates by the tee.
    for (const s of [-1, 1]) {
      k.box(s * 12.9, 3.6, 13, 2.2, 8.4, 2.2, STONE[0]).box(s * 12.9, 8, 13, 2.9, 0.6, 2.9, STONE[1]).box(s * 12.9, 0.5, 13, 2.7, 1.4, 2.7, STONE[2]).ball(s * 12.9, 9.2, 13, 1, STONE[1]);
      for (const y of [2.6, 5.2]) k.box(s * 12.9, y, 13, 2.26, 0.12, 2.26, SLATE);
    }
    const arc = (r, y) => Array.from({ length: 9 }, (_, i) => { const u = i / 8; return [-12 + u * 24, y + Math.sin(u * Math.PI) * r, 13]; });
    k.tube(arc(3.4, 8.2), 0.16, IRON, 20, 6).tube(arc(3.4, 10.2), 0.16, IRON, 20, 6);
    for (let i = 1; i < 16; i++) { const u = i / 16, y = Math.sin(u * Math.PI) * 3.4; if (Math.abs(i - 8) > 3) k.cyl(-12 + u * 24, 9.2 + y, 13, 0.08, 0.08, 2, IRON, 5); k.add(new THREE.ConeGeometry(0.2, 0.7, 5), IRON, mat4(-12 + u * 24, 10.6 + y, 13)); }
    k.round(0, 12.4, 12.95, 11, 2, 0.3, 0.12, TRIM);
    // The fence round the cup: spikes between stone posts.
    for (const d of of(course, 'ironfence')) k.within(deckMat(d), () => {
      const n = Math.round((d.hz * 2) / 0.58);
      for (const y of [-0.75, 0.75]) k.box(0, y, 0, 0.16, 0.16, d.hz * 2 + 0.1, IRON);
      for (let i = 0; i < n; i++) { const z = -d.hz + ((i + 0.5) * d.hz * 2) / n; k.cyl(0, 0, z, 0.08, 0.08, d.hy * 2, IRON, 5).add(new THREE.ConeGeometry(0.17, 0.55, 5), GOLD, mat4(0, d.hy + 0.2, z)); }
      k.box(0, -d.hy + 0.15, 0, 0.6, 0.3, d.hz * 2 + 0.15, STONE[2]);
    });
    for (let g = 0; g < 3; g++) for (const j of [3, 5]) { const a = ((g * 8 + j) / 24) * Math.PI * 2, x = course.hole.x + Math.cos(a) * course.fence.r, z = course.hole.z + Math.sin(a) * course.fence.r; k.box(x, 1.5, z, 0.95, 3, 0.95, STONE[0], 0, -a).box(x, 3.1, z, 1.25, 0.3, 1.25, STONE[1], 0, -a); lit.ball(x, 3.7, z, 0.42, '#ffb84a'); }
    // Clipped hedges that have started to grow back.
    for (const d of of(course, 'hedge')) k.within(deckMat(d), () => {
      k.round(0, -0.1, 0, 2, d.hy * 2 - 0.2, d.hz * 2, 0.35, '#3f6b45');
      for (let i = 0; i < 46; i++) { const u = hash(i, 2) * 2 - 1, top = i % 3 === 0, s = i % 2 ? 1 : -1; k.add(new THREE.IcosahedronGeometry(0.42 + hash(i, 4) * 0.25, 0), ['#4a7d50', '#35603f', '#568c55'][i % 3], mat4(top ? (hash(i, 6) - 0.5) * 1.4 : s * 0.82, top ? d.hy - 0.15 : (hash(i, 5) * 2 - 1) * (d.hy - 0.5), u * (d.hz - 0.3), i, i * 2, 0)); }
      for (let i = 0; i < 5; i++) k.ball(i % 2 ? 1.05 : -1.05, hash(i, 8) * 2 - 1, -d.hz + 1.2 + i * 2, 0.24, '#c04a7a');
    });
    for (const [x, z, s, r] of [[-20, 30, 1.25, 0.4], [21, 66, 1.4, 2.2], [-60, 122, 1.2, 1], [-122, 100, 1.3, 3], [-64, 222, 1.2, 5], [24, 226, 1.3, 2.6]]) tree(k, x, course.heightAt(x, z), z, s, r);
  }));
  const name = label(10.4, 1.7, (g, W, H) => { g.fillStyle = TRIM; g.fillRect(0, 0, W, H); words(g, 'HAUNTED MANOR', W / 2, H * 0.54, H * 0.62, GLOW); }, 512);
  name.position.set(0, 12.4, 12.76); name.rotation.y = Math.PI; group.add(name);

  const spirits = [];
  const pose = drawMovers(course, group, {
    slab: () => build((k) => {
      k.round(0, 0, 0, 5.2, 4, 0.7, 0.15, STONE[1]).box(0, -1.75, 0, 5.4, 0.5, 0.95, STONE[2]);
      for (const s of [-1, 1]) k.box(0, 0.35, s * 0.36, 0.45, 2.6, 0.14, SLATE).box(0, 0.75, s * 0.36, 1.7, 0.45, 0.14, SLATE).box(s * 2.2, 0, 0, 0.3, 3.4, 0.86, STONE[2]).torus(s * 1.6, -0.3, -0.42, 0.32, 0.08, IRON, 0);
    }),
    ghost: (m) => { const g = new THREE.Group(), b = ghost(1.05); b.rotation.y = m.x < -40 ? Math.PI / 2 : -Math.PI / 2; g.add(b); spirits.push({ b, i: m.offset * 9 }); return g; },
    bookcase: (m) => build((k) => { const b = m.boxes[0]; k.within(mat4(0, 0, 0, 0, Math.PI / 2, 0), () => bookshelf(k, b.hx * 2, b.hz, b.hy, 5)); k.cyl(0, b.hy + 0.2, 0, 0.35, 0.35, 0.5, GOLD, 10); }),
    axe: () => build((k) => {
      k.cyl(0, -4.6, 0, 0.24, 0.28, 9.4, WOOD[2], 8).cyl(0, 0, 0, 0.6, 0.6, 1.1, IRON, 10, Math.PI / 2).cyl(0, -9.6, 0, 0.42, 0.42, 3, IRON, 8).add(new THREE.ConeGeometry(0.3, 0.8, 6), IRON, mat4(0, -11.2, 0, Math.PI));
      for (const s of [-1, 1]) {
        const c = new THREE.Shape(); c.moveTo(0, 0.55); c.quadraticCurveTo(s * 0.9, 0.7, s * 1.5, 1.6); c.quadraticCurveTo(s * 2.35, 0, s * 1.5, -1.6); c.quadraticCurveTo(s * 0.9, -0.7, 0, -0.55);
        k.add(new THREE.ExtrudeGeometry(c, { depth: 0.36, bevelEnabled: false }), (x) => (Math.abs(x) > 1.35 ? '#eef3ff' : '#9aa3b8'), mat4(0, -9.6, -0.18));
        k.cyl(0, -8.6 - (s + 1), 0, 0.5, 0.5, 0.22, GOLD, 8);
      }
    }, { side: THREE.DoubleSide }),
    dancers: (m) => {
      const g = new THREE.Group();
      // Couples in a waltz, turning on the spot as the ring goes round.
      m.boxes.forEach((b, i) => { const pair = new THREE.Group(); for (const s of [-1, 1]) { const o = ghost(0.82, s > 0 ? '#ffd9ea' : '#dfe6ff'); o.position.z = -s * 0.72; o.rotation.y = s > 0 ? 0 : Math.PI; pair.add(o); } pair.position.set(b.x, b.y, b.z); g.add(pair); spirits.push({ pair, i }); });
      return g;
    },
  });
  // Ways through: a carved stone frame on the crypt, a mantelpiece round the fire.
  const tubes = pipes(course, { rim: false, mouth: (k, p) => {
    if (p.crypt) { k.torus(0, 2.35, 0.7, 2.75, 0.42, STONE[1], 0).torus(0, 2.35, 0.4, 2.75, 0.14, '#9a7bff', 0); for (const s of [-1, 1]) k.box(s * 2.9, 1.1, 0.8, 0.8, 2.4, 0.9, STONE[0]); return; }
    for (const s of [-1, 1]) k.box(s * 3.5, 2.7, 0.9, 1.3, 5.6, 2.2, STONE[0]).box(s * 3.5, 0.3, 0.9, 1.7, 0.7, 2.6, STONE[2]).within(mat4(s * 3.5, 3.6, -0.35, 0, Math.PI, 0), () => skull(k, 0.45));
    k.box(0, 5.9, 0.9, 9, 0.9, 2.5, STONE[1]).box(0, 6.45, 0.8, 10, 0.3, 3, WOOD[2]).box(0, 9.2, 1.4, 6, 5.4, 1.4, '#6d5a5a').torus(0, 2.35, 0.7, 2.75, 0.3, '#6d5a5a', 0);
    k.within(mat4(0, 9.4, 0.55, 0, Math.PI, 0), () => portrait(k, 0, 0, 0, 0, 4));
    for (const s of [-1, 1]) { k.cyl(s * 1.5, 0.35, 0.2, 0.3, 0.3, 2.6, WOOD[2], 7, 0, 0, Math.PI / 2 + s * 0.15); fires.push([p.x + s * 2.2, p.y + 0.3, p.z + 0.1, 1.3], [p.x + s * 1.2, p.y + 0.2, p.z + 0.5, 1]); candle(k, fires, s * 3.9, 6.6, 0.6, 1, 0.4); }
  } });
  group.add(tubes.group);
  const glow = new THREE.Mesh(merge(lit.parts), new THREE.MeshBasicMaterial({ vertexColors: true })); group.add(glow);
  const fire = flames(fires); group.add(fire.mesh);
  // Bats round the towers.
  const wing = merge([-1, 1].map((s) => { const w = new THREE.Shape(); [[0, 0.2], [0.8, 0.7], [1.9, 0.5], [1.5, 0], [1.05, 0.12], [0.7, -0.25], [0.3, 0], [0, -0.3]].forEach(([a, b], i) => (i ? w.lineTo(a * s, b) : w.moveTo(a * s, b))); return new Kit().add(new THREE.ShapeGeometry(w), '#1b1430', mat4(0, 0, 0, -Math.PI / 2)).parts[0]; }));
  const bats = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Mesh(wing, vcolMat({ side: THREE.DoubleSide })); m.scale.setScalar(0.9 + hash(i) * 0.7); group.add(m); return m; });
  const mist = specks({ n: 70, box: [-110, 14, 0.3, 6, -16, 250], color: '#b9a8ff', size: 0.7, speed: 0.25, opacity: 0.6 }); group.add(mist.pts);
  return {
    group,
    update(time, tick) {
      const t = tick ?? time * 60;
      pose(time, t); tubes.update(time); bog.update(time); fire.update(time); mist.update(time);
      for (const { b, pair, i } of spirits) { if (pair) pair.rotation.y = time * 1.6 + i; else { b.position.y = Math.sin(time * 2 + i) * 0.18; b.rotation.z = Math.sin(time * 1.4 + i) * 0.1; } }
      bats.forEach((m, i) => { const a = time * (0.35 + hash(i, 2) * 0.3) + i * 0.8, c = i % 3 ? [-94, 24, 124] : [0, 16, 48], r = 14 + hash(i, 3) * 14; m.position.set(c[0] + Math.cos(a) * r, c[1] + Math.sin(time * 1.3 + i) * 3, c[2] + Math.sin(a) * r); m.rotation.set(0, -a, Math.sin(time * 14 + i) * 0.35); });
    },
  };
}
