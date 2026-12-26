// Garage scenery: the workshop floor with its saw, magnets and paint tins, and the long bench with a vice, a fan and a
// turning cog. Colliders and everything's movement live in shared/courses/garage.js; this only draws.
import * as THREE from 'three';
import { mat4 } from '../toon.js';
import { drawMovers } from '../adventure-decor-kit.js';
import { Kit, deckMat, roomWall, puddle, sticker, words, glow, windowPane, dish, byKind, arrows } from '../household-kit.js';

const STEEL = '#c3ccd3', DARK = '#39424e', WOOD = '#c98f55', PINE = ['#e2b478', '#d9a767', '#e8bf88'], RED = '#e0453a', YELLOW = '#ffd23f', INK = '#22262e', BLUE = '#3a7ad0';

// ------------------------------------------------------------------ the room
function room(course, group) {
  const R = course.room, k = new Kit(), H = 110, block = (u, v) => ['#e4e0d6', '#dbd6ca', '#e9e6dd'][(u * 5 + v * 3) % 3];
  roomWall(k, '+x', R.x0, R.z0, R.z1, 0, H, 11, block);
  roomWall(k, '-x', R.x1, R.z0, R.z1, 0, H, 11, block);
  roomWall(k, '+z', R.z0, R.x0, R.x1, 0, H, 11, block);
  roomWall(k, '-z', R.z1, R.x0, R.x1, 0, H, 11, block);
  const xm = (R.x0 + R.x1) / 2, zm = (R.z0 + R.z1) / 2, W = R.x1 - R.x0, L = R.z1 - R.z0;
  // Beams overhead with strip lights hung from them.
  for (let i = 0; i < 6; i++) k.box(R.x0 + 24 + i * 46, 104, zm, 5, 8, L, WOOD);
  for (const x of [-150, -40]) {
    const tube = new THREE.Mesh(new THREE.BoxGeometry(70, 1.6, 3), glow('#fffbe8')); tube.position.set(x, 86, 24); group.add(tube);
    k.box(x, 87.6, 24, 74, 1.6, 8, STEEL).rod([x - 30, 88, 24], [x - 30, 102, 24], 0.3, INK).rod([x + 30, 88, 24], [x + 30, 102, 24], 0.3, INK);
  }
  // The big up-and-over door, straight ahead of the tee, with daylight in its top panels.
  const D = { x: -58, w: 190, h: 84, z: R.z1 };
  for (let i = 0; i < 6; i++) k.round(D.x, 7 + i * 14, D.z - 1, D.w, 13.4, 2.4, 0.6, i % 2 ? '#5f9a94' : '#6ba69f');
  for (let r = 0; r < 5; r++) for (let i = 0; i < 6; i++) k.round(D.x - D.w / 2 + (i + 0.5) * (D.w / 6), 7 + r * 14, D.z - 2.4, D.w / 6 - 5, 8, 0.8, 0.3, '#79b3ac');
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(D.w / 6 - 6, 8.6), glow('#d5f0ff', { fog: false })); m.position.set(D.x - D.w / 2 + (i + 0.5) * (D.w / 6), 77, D.z - 2.4); m.rotation.y = Math.PI; group.add(m); }
  for (const s of [-1, 1]) k.box(D.x + s * (D.w / 2 + 2.4), 44, D.z - 2, 5, 90, 5, '#f4f1ea');
  k.box(D.x, 87.5, D.z - 2, D.w + 10, 5, 5, '#f4f1ea').rod([D.x - 7, 6, D.z - 4], [D.x + 7, 6, D.z - 4], 0.9, INK);
  // A sectional shelf of paint and boxes on the tee's left wall, and a window by it.
  windowPane(k, group, R.x1 - 0.3, 66, -20, 56, 34, -Math.PI / 2, '#cdeeff');
  const X = R.x1 - 9;
  for (const z of [54, 142]) for (const x of [X - 8, X + 7]) k.box(x, 45, z, 1.6, 90, 1.6, DARK);
  for (const y of [40, 64, 88]) {
    k.box(X, y, 98, 18, 1.6, 90, STEEL);
    for (let i = 0, z = 60; i < 7; i++, z += 12) {
      const c = [RED, BLUE, YELLOW, '#4fae54', '#8a5fc0', '#f07a2a'][(i * 5 + y) % 6];
      if ((i + y / 8) % 3 < 1.1) k.round(X, y + 7, z, 13, 12, 10, 0.5, '#d9a86a').box(X, y + 13.1, z, 13.1, 0.1, 2, '#f0d9a8'); else k.cyl(X, y + 5.6, z, 4.6, 4.6, 9.6, '#eef2f4', 22).cyl(X, y + 5.4, z, 4.72, 4.72, 6, c, 22).torus(X, y + 10.4, z, 4.5, 0.4, STEEL).cyl(X, y + 10.5, z, 4.1, 4.1, 0.4, c, 22);
    }
  }
  // A bicycle hung on the wall behind the tee.
  k.within(mat4(18, 52, R.z0 + 5), (q) => {
    for (const s of [-1, 1]) { q.torus(s * 21, 0, 0, 14, 1.1, INK, 0).torus(s * 21, 0, 0, 12.7, 0.5, STEEL, 0).cyl(s * 21, 0, 0, 1.3, 1.3, 3, STEEL, 14, Math.PI / 2); for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; q.rod([s * 21, 0, 0], [s * 21 + Math.cos(a) * 12.6, Math.sin(a) * 12.6, 0], 0.1, STEEL); } }
    for (const [a, b] of [[[-21, 0], [-10, 19]], [[-21, 0], [-1, -1]], [[-1, -1], [-10, 19]], [[-10, 17], [13, 19]], [[-1, -1], [13, 17]], [[21, 0], [12, 23]]]) q.rod([...a, 0], [...b, 0], 1, RED);
    q.round(-11, 23, 0, 11, 2.4, 5, 1.1, INK).rod([-10, 19, 0], [-11, 22, 0], 0.7, STEEL).tube([[12, 23, -5], [13, 25, -3], [13, 25, 3], [12, 23, 5]], 0.7, STEEL).torus(-1, -1, 1, 4, 0.5, STEEL, 0);
  });
  group.add(k.mesh({ outline: 0.05, shadow: false }));

  // The pegboard over the bench, its tools outlined.
  const P = { x: -118, y: 52, w: 176, h: 50, z: R.z0 + 1.4 }, t = new Kit(), z = P.z + 1.6;
  sticker(group, P.w, P.h, mat4(P.x, P.y, P.z), (c, w, h) => { c.fillStyle = '#d9b27c'; c.fillRect(0, 0, w, h); c.fillStyle = '#a97f4c'; for (let x = 8; x < w; x += 14) for (let y = 8; y < h; y += 14) { c.beginPath(); c.arc(x, y, 1.9, 0, 7); c.fill(); } }, 1024);
  for (const s of [-1, 1]) t.box(P.x + (s * P.w) / 2, P.y, P.z, 3, P.h + 3, 2, WOOD).box(P.x, P.y + (s * P.h) / 2, P.z, P.w, 3, 2, WOOD);
  const spanner = (x, y, s, r) => t.within(mat4(x, y, z, 0, 0, r, s, s, s), (q) => q.round(0, 0, 0, 2.6, 17, 1, 0.4, STEEL).torus(0, -10.6, 0, 2.5, 0.9, STEEL, 0).torus(0, 10.8, 0, 2.7, 1, STEEL, 0, 0, -0.9, 4.9));
  spanner(-194, 54, 1.3, 0); spanner(-184, 54, 1.1, 0); spanner(-175, 54, 0.95, 0); spanner(-167.5, 54, 0.8, 0);
  t.rod([-150, 36, z], [-150, 62, z], 1.4, '#e2b478').round(-150, 64, z, 13, 5, 4, 0.8, DARK).slab([[0, -2], [7, -1], [9, 3], [0, 2.4]], 1.6, DARK, mat4(-144, 64, z));
  t.slab([[-22, 5], [20, 1.6], [20, -1], [-22, -7]], 0.7, STEEL, mat4(-118, 62, z)).round(-92, 62, z, 11, 13, 2.4, 1.6, RED).round(-92, 62, z + 0.3, 5, 6, 2.6, 1.4, '#d9b27c');
  for (let i = 0; i < 4; i++) t.rod([-132 + i * 10, 34, z], [-132 + i * 10, 43, z], 0.55, STEEL).cyl(-132 + i * 10, 47, z, 1.6, 1.3, 8, [RED, BLUE, YELLOW, '#4fae54'][i], 12);
  t.torus(-66, 58, z, 8, 1.1, '#f07a2a', 0).torus(-66, 57, z, 6.6, 1.1, '#f07a2a', 0).torus(-46, 60, z, 7, 2, '#8a919a', 0).cyl(-46, 60, z, 5, 5, 0.8, '#d9c9a0', 26, Math.PI / 2);
  group.add(t.mesh({ outline: 0.05 }));
}

// ------------------------------------------------------------------ the bench
function bench(course, group) {
  const R = course.room, H = course.bench, A = course.top1, B = course.top2, C = course.cog, k = new Kit(), plank = (i) => ['#c98f55', '#bd8349', '#d49b62', '#c2894f'][i % 4];
  // The rest of the worktop, back to the walls, and drawers under the front edges.
  for (let i = 0; i < 7; i++) k.box(R.x0 + 2.5 + i * 5, H - 0.7, (R.z0 + 40) / 2, 4.9, 1.5, 40 - R.z0, plank(i));
  for (let i = 0; i < 6; i++) k.box((A.x0 - 1 + C.x + 24) / 2, H - 0.72, R.z0 + 2.7 + i * 5.4, C.x + 25 - A.x0, 1.5, 5.3, plank(i + 1));
  const wx = A.x1 + 1.3, fz = B.z1 + 1.3, xEnd = C.x - 21;
  k.box(wx, (H - 1) / 2, (fz + 41) / 2, 1, H - 1, 41 - fz, '#8a5c36').box((wx + xEnd) / 2, (H - 1) / 2, fz, xEnd - wx, H - 1, 1, '#8a5c36').box(R.x0 + 18, (H - 1) / 2, 40.8, 37, H - 1, 1, '#8a5c36');
  for (let i = 0; i < 4; i++) { const w = (xEnd - wx) / 4, x = wx + (i + 0.5) * w; k.round(x, 5.6, fz + 0.8, w - 1.6, 8, 1, 0.4, BLUE).rod([x - 3, 5.8, fz + 1.8], [x + 3, 5.8, fz + 1.8], 0.45, STEEL); }
  for (let i = 0; i < 4; i++) { const w = (39 - fz) / 4, z = fz + 1 + (i + 0.5) * w; k.round(wx + 0.8, 5.6, z, 1, 8, w - 1.6, 0.4, BLUE).rod([wx + 1.8, 5.8, z - 3], [wx + 1.8, 5.8, z + 3], 0.45, STEEL); }
  // A round end to the bench under the cog.
  k.add(new THREE.CylinderGeometry(C.floor + 3.2, C.floor + 3.2, H, 60, 1, true, -2.4, 4.8), '#8a5c36', mat4(C.x, H / 2 - 0.4, C.z)).add(new THREE.CylinderGeometry(C.floor + 3.6, C.floor + 3.6, 1.8, 60, 1, true, -2.4, 4.8), WOOD, mat4(C.x, H - 0.8, C.z)).add(new THREE.RingGeometry(C.floor + 0.8, C.floor + 3.6, 60, 1, -2.6, 3.7), WOOD, mat4(C.x, H + 0.1, C.z, -Math.PI / 2));
  // Jars of screws, glue, a plane and a radio stand along the back.
  [[-188, -80, RED], [-198, -72, BLUE], [-203, -50, YELLOW]].forEach(([x, z, c], i) => { k.lathe(x, H, z, [[0, 0], [4, 0], [4.2, 1], [4.2, 9], [3.4, 10.4]], '#d7e6ea').cyl(x, H + 11.4, z, 3.9, 3.9, 2.4, c); for (let j = 0; j < 7; j++) k.cyl(x + Math.cos(j * 2.4) * 3.7, H + 2 + j, z + Math.sin(j * 2.4) * 3.7, 0.5, 0.5, 2.6, '#8a919a', 8, j, j * 2, 0); });
  k.lathe(-150, H, -78, [[0, 0], [4.4, 0], [4.8, 1.4], [4.8, 13], [1.6, 17], [1, 22], [0, 22.4]], '#f4f1ea').cyl(-150, H + 7, -78, 4.9, 4.9, 7, '#f07a2a', 22);
  k.round(-90, H + 9, -80, 30, 18, 10, 1.6, RED).round(-90, H + 9, -74.8, 27, 15, 0.8, 0.5, '#f4e6c8').rod([-102, H + 18, -80], [-108, H + 38, -82], 0.35, STEEL).cyl(-97, H + 9, -74.2, 5.4, 5.4, 0.8, DARK, 28, Math.PI / 2).cyl(-82, H + 6, -74, 1.8, 1.8, 1.4, STEEL, 18, Math.PI / 2).box(-82, H + 12.4, -74.2, 9, 3, 0.4, '#2f3a48');
  for (let i = 0; i < 4; i++) k.torus(-97, H + 9, -73.8, 1.1 + i * 1.2, 0.16, STEEL, 0);
  k.within(mat4(-198, H, -10, 0, 0.3, 0), (q) => { q.round(0, 2.4, 0, 8, 4.8, 28, 1.2, DARK).round(0, 7, -7, 3, 7, 5, 1.2, WOOD).ball(0, 7.4, 8, 2.6, WOOD, 1.1).box(0, 6.4, 1, 5, 6, 0.6, STEEL, -0.6); });
  // Curls of shaving by the plane.
  for (let i = 0; i < 9; i++) k.torus(-198 + Math.cos(i * 2.4) * (6 + i), H + 1, 14 + Math.sin(i * 2.4) * (3 + i * 0.7), 1.2, 0.32, PINE[i % 3], i, i * 1.7, 0, 4.6);
  group.add(k.mesh());
}

// ------------------------------------------------------------------ lane walls
function walls(course, group) {
  const k = new Kit();
  let n = 0;
  for (const d of byKind(course, 'timber')) k.within(deckMat(d), (q) => {
    const L = d.hz * 2, m = Math.max(1, Math.round(L / 15)), len = L / m;
    for (let i = 0; i < m; i++) { const z = -L / 2 + (i + 0.5) * len; q.round(0, 0, z, d.hx * 2, d.hy * 2, len - 0.12, 0.18, PINE[n++ % 3]); for (const e of [-1, 1]) if (len > 6) q.cyl(0, d.hy + 0.02, z + e * (len / 2 - 1.3), 0.35, 0.35, 0.1, '#8a919a', 10); }
  });
  for (const d of byKind(course, 'lip')) k.within(deckMat(d), (q) => q.round(0, 0, 0, d.hx * 2, d.hy * 2, d.hz * 2, 0.25, STEEL).box(0, d.hy, 0, d.hx * 0.8, 0.06, d.hz * 2, '#e3eaee'));
  for (const d of byKind(course, 'tape')) k.within(deckMat(d), (q) => q.round(0, 0, 0, d.hx * 2, d.hy * 2, d.hz * 2, 0.2, DARK));
  for (const d of byKind(course, 'plank')) k.within(deckMat(d), (q) => { for (const s of [-1, 1]) q.round(0, s * d.hy * 0.5, 0, d.hx * 2, d.hy - 0.06, d.hz * 2, 0.2, PINE[(s + 1) / 2]); });
  // Spirit levels turn the corners.
  for (const d of byKind(course, 'square')) k.within(deckMat(d), (q) => {
    const L = d.hz * 2;
    q.round(0, 0, 0, d.hx * 2, d.hy * 2, L, 0.3, YELLOW).box(0, d.hy - 0.2, 0, d.hx * 2 + 0.1, 0.5, L, INK).box(0, 0.3 - d.hy, 0, d.hx * 2 + 0.1, 0.5, L, INK);
    for (const z of [-L * 0.36, 0, L * 0.36]) q.round(0, 0, z, d.hx * 2 + 0.3, 1.7, 5, 0.4, INK).round(0, 0, z, d.hx * 2 + 0.5, 1.1, 4, 0.4, '#b8f06a').ball(0, 0, z + 0.5, 0.5, '#f4ffe0', 0.9, 1.4, 2.7);
  });
  // Wheel nuts, on the floor and on the bench.
  for (const b of course.nuts) k.cyl(b.x, b.y + 2.5, b.z, b.r, b.r, 5, STEEL, 6).cyl(b.x, b.y + 5.02, b.z, b.r * 0.55, b.r * 0.55, 0.12, INK, 20).torus(b.x, b.y + 5, b.z, b.r * 0.62, 0.22, '#e3eaee');
  group.add(k.mesh());
  for (const s of course.spills) group.add(puddle(s, s.kind === 'oil' ? '#23242f' : '#ecc98a', course.heightAt(s.x, s.z) + 0.1));
  const heap = new Kit();
  for (const s of course.spills) {
    const y = course.heightAt(s.x, s.z);
    if (s.kind === 'oil') for (let i = 0; i < 3; i++) heap.torus(s.x + 1 - i, y + 0.12, s.z + i * 0.8, 4.6 - i * 1.3, 0.12, ['#5a6fd0', '#8a5fc0', '#4fb0a8'][i], Math.PI / 2, 0, i, 2.2);
    else for (let i = 0; i < 16; i++) heap.ball(s.x + Math.cos(i * 2.4) * s.r * 0.22 * Math.sqrt(i), y + 0.1, s.z + Math.sin(i * 2.4) * s.r * 0.22 * Math.sqrt(i), 0.6 + (i % 3) * 0.2, i % 2 ? '#f5dcaa' : '#dcb473', 0.4);
  }
  group.add(heap.mesh({ outline: 0, shadow: false }));
  // Hazard stripes along the gap opposite the fan.
  const F = course.fan, z = course.top2.z1, w = (F.hw + 3) * 2;
  sticker(group, w, 2.4, mat4(F.x, course.bench + 0.12, z - 0.9, -Math.PI / 2), (c, a, b) => { c.fillStyle = YELLOW; c.fillRect(0, 0, a, b); c.fillStyle = INK; for (let x = -b; x < a; x += b * 1.4) { c.beginPath(); c.moveTo(x, b); c.lineTo(x + b, 0); c.lineTo(x + b * 1.7, 0); c.lineTo(x + b * 0.7, b); c.fill(); } }, 512);
}

// ------------------------------------------------------------------ magnets, saw table, paint tins, tape
function floorThings(course, group) {
  const k = new Kit(), S = course.saw, Y = course.yard, T = course.tinWall;
  for (const d of byKind(course, 'block')) k.round(d.x, d.y, d.z, d.hx * 2, d.hy * 2, d.hz * 2, 0.4, '#f07a2a').box(d.x, d.hy * 2 - 0.9, d.z, d.hx * 2 + 0.1, 0.5, d.hz * 2 + 0.1, INK).cyl(d.x, d.hy * 2 + 0.4, d.z, 0.9, 0.9, 0.8, d.x > 0 ? '#4fae54' : RED);
  k.box(0, 0.06, S.z, 20, 0.1, 9, '#aeb8bf').box(0, 0.12, S.z, 20, 0.08, 1.1, INK);
  for (const s of [-1, 1]) for (const e of [-1, 1]) k.cyl(s * 9, 0.14, S.z + e * 3.7, 0.4, 0.4, 0.1, DARK, 10);

  // Horseshoe magnets, lying on top of their posts.
  const rings = [];
  course.magnets.forEach((m, i) => {
    const s = i ? -1 : 1;
    k.cyl(m.x, 3, m.z, m.r, m.r, 6, DARK, 28).torus(m.x, 5.6, m.z, m.r, 0.4, YELLOW).torus(m.x, 0.6, m.z, m.r, 0.4, YELLOW);
    k.within(mat4(m.x, 8, m.z, 0, s > 0 ? 0 : Math.PI, 0), (q) => {
      const arc = [], R1 = 5.4, R0 = 2.6, N = 14;
      for (let j = 0; j <= N; j++) { const a = (j / N) * Math.PI; arc.push([Math.cos(a) * R1, Math.sin(a) * R1]); }
      for (let j = N; j >= 0; j--) { const a = (j / N) * Math.PI; arc.push([Math.cos(a) * R0, Math.sin(a) * R0]); }
      q.slab(arc, 3, RED, mat4(0, 0, 0, -Math.PI / 2), { bevel: 0.3 });
      for (const e of [-1, 1]) q.round(e * 4, 0, 2, 2.8, 3, 4.2, 0.3, RED).round(e * 4, 0, 5.4, 2.8, 3, 2.8, 0.3, '#eef2f4');
    });
    for (let j = 0; j < 4; j++) { const r = new THREE.Mesh(new THREE.RingGeometry(0.965, 1, 64).rotateX(-Math.PI / 2), glow('#ff8f7a', { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); r.position.set(m.x, 0.16, m.z); group.add(r); rings.push({ r, p: j / 4 }); }
  });

  // The paint shelf: a crate with three tins on their sides, open towards you.
  const face = T.x + 2.2, y = T.r, zm = (Y.z0 + Y.z1) / 2;
  for (const d of byKind(course, 'shelf')) if (d.hx > 3) k.round(d.x, d.y, d.z, d.hx * 2, d.hy * 2, d.hz * 2, 0.3, WOOD);
  k.round((face + T.x - 6) / 2, T.h, zm, 9.6, 1.4, Y.z1 - Y.z0 + 2, 0.4, '#a8713c');
  for (const t of course.tins) {
    k.box(face - 1.4, T.h / 2, t.z, 0.4, T.h, T.r * 2 + 0.7, '#a8713c').cyl(face - 1.1, y, t.z, T.r - 0.1, T.r - 0.1, 0.3, new THREE.Color(t.color).multiplyScalar(0.35).getStyle(), 36, 0, 0, Math.PI / 2);
    k.add(new THREE.CylinderGeometry(T.r + 0.5, T.r + 0.5, 4, 36, 1, true), STEEL, mat4(face + 0.4, y, t.z, 0, 0, Math.PI / 2)).torus(face + 2.3, y, t.z, T.r + 0.35, 0.5, t.color, 0, Math.PI / 2).torus(face - 0.4, y, t.z, T.r + 0.4, 0.55, STEEL, 0, Math.PI / 2);
    for (let i = 0; i < 6; i++) { const a = 0.5 + i * 0.42, L = 1.2 + ((i * 7) % 4) * 0.5, zz = t.z + Math.cos(a) * (T.r + 0.4), yy = y + Math.sin(a) * (T.r + 0.4); k.rod([face + 2.5, yy, zz], [face + 2.6, yy - L, zz], 0.42, t.color); }
    k.round(face + 0.1, T.h - 1.7, t.z, 0.3, 2.6, 6.4, 0.2, t.color);
    // Splashes: one spilling out here, and one where each tin comes out.
    group.add(puddle({ x: face + 5, z: t.z, r: 3.4, seed: t.z }, t.color, 0.09), puddle({ x: t.to.x, z: t.to.z, r: 3.8, seed: t.z * 2 }, t.color, t.to.y + 0.12));
  }
  // The sum: blue and yellow, and a question mark.
  k.round(face - 4, T.h + 9, zm, 1.6, 15, 42, 0.5, '#f4f1ea');
  for (const s of [-1, 1]) k.box(face - 4, T.h + 1, zm + s * 16, 1.2, 3, 2, DARK);
  sticker(group, 40, 13, mat4(face - 3.1, T.h + 9, zm, 0, Math.PI / 2, 0), (c, w, h) => {
    c.fillStyle = '#fffdf6'; c.fillRect(0, 0, w, h);
    const blob = (x, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, r = h * (0.3 + 0.035 * Math.sin(a * 5 + x)); c.lineTo(x + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } c.fill(); };
    blob(w * 0.13, T.sum[0]); blob(w * 0.44, T.sum[1]); words(c, '+', w * 0.285, h * 0.5, h * 0.56, INK); words(c, '=', w * 0.61, h * 0.5, h * 0.56, INK); words(c, '?', w * 0.82, h * 0.54, h * 0.8, INK);
  }, 768);
  group.add(k.mesh());

  // The tape measure, unrolled up to the bench from its case.
  const R = course.ramp, H = course.bench, L = Math.hypot(H, R.z1 - R.z0 - 2), slope = Math.atan2(H, R.z1 - R.z0 - 2), xm = (R.x0 + R.x1) / 2;
  sticker(group, R.x1 - R.x0, L, mat4(xm, H / 2 + 0.12, (R.z0 + R.z1 + 2) / 2, -Math.PI / 2 + slope), (c, w, h) => {
    c.fillStyle = YELLOW; c.fillRect(0, 0, w, h); c.fillStyle = INK;
    for (let i = 1; i < 40; i++) { const y0 = h - (i * h) / 40, big = i % 5 === 0; c.fillRect(0, y0, w * (big ? 0.2 : 0.11), 3); c.fillRect(w * (big ? 0.8 : 0.89), y0, w, 3); if (big) { words(c, String(i / 5), w * 0.29, y0, w * 0.12, i % 10 ? INK : '#c8302e'); words(c, String(i / 5), w * 0.71, y0, w * 0.12, i % 10 ? INK : '#c8302e'); } }
  }, 512);
  const run = arrows(course, course.tape, '#f07a2a', '#ffffff', { step: 6, lift: 0.3 }); group.add(run.group);
  const c = new Kit();
  c.within(mat4(R.x0 - 14, 0, R.z1 + 14, 0, 0.5, 0), (q) => q.round(0, 9, 0, 20, 18, 10, 3, YELLOW).cyl(0, 9, 5.2, 6.4, 6.4, 0.8, INK, 32, Math.PI / 2).cyl(0, 9, 5.5, 5, 5, 0.8, '#f4f1ea', 32, Math.PI / 2).round(0, 0.8, 0, 21, 1.6, 11, 0.5, INK).rod([6, 1, 5], [14, 0.6, 9], 1, YELLOW));
  group.add(c.mesh());
  return (time) => {
    run.update(time);
    for (const { r, p } of rings) { const u = (time * 0.35 + p) % 1, s = course.mag.reach * (1 - u) + 4 * u; r.scale.set(s, 1, s); r.material.opacity = 0.75 * Math.sin(Math.PI * u); }
  };
}

// ------------------------------------------------------------------ big things round the floor
function clutter(course, group) {
  const T = course.things, k = new Kit(), r = T.racer;
  // A home-made soapbox racer, nose towards the tee.
  k.within(mat4(r.x, 0, r.z), (q) => {
    q.slab([[-31, 5], [-31, 11], [-22, 14], [-7, 13], [-3, 10], [9, 10], [13, 13], [26, 11], [32, 7.4], [32, 5]], 17, RED, mat4(), { bevel: 0.8 });
    q.round(4, 10.4, 0, 14, 2, 12, 0.7, INK).round(-5, 15, 0, 4, 12, 12, 1.6, '#f4e6c8', 0, 0, 0.2).rod([14, 12, 0], [9, 17, 0], 0.7, DARK).torus(8.6, 17.4, 0, 3.6, 0.6, INK, 0, Math.PI / 2 - 0.1);
    q.box(22, 11.7, 0, 12, 0.3, 4, '#fffaf0', 0, 0, -0.14).box(-16, 14.05, 0, 11, 0.3, 4, '#fffaf0', 0, 0, -0.05).round(31.4, 6, 0, 2, 3, 13, 0.6, STEEL);
    for (const x of [-20, 20]) { q.rod([x, 6, -13], [x, 6, 13], 0.8, STEEL); for (const s of [-1, 1]) { q.cyl(x, 6.4, s * 12.4, 6.4, 6.4, 3, INK, 34, Math.PI / 2).cyl(x, 6.4, s * 13.8, 4.2, 4.2, 0.8, YELLOW, 28, Math.PI / 2).cyl(x, 6.4, s * 14.3, 1.2, 1.2, 0.7, STEEL, 14, Math.PI / 2); for (let i = 0; i < 5; i++) { const a = i * 1.257; q.cyl(x + Math.cos(a) * 2.7, 6.4 + Math.sin(a) * 2.7, s * 14.15, 0.75, 0.75, 0.3, INK, 12, Math.PI / 2); } } }
  });
  for (const s of [-1, 1]) sticker(group, 9, 9, mat4(r.x - 14, 9, r.z + s * 8.6, 0, s < 0 ? Math.PI : 0), (c, w) => { c.fillStyle = RED; c.fillRect(0, 0, w, w); c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(w / 2, w / 2, w * 0.47, 0, 7); c.fill(); words(c, '7', w / 2, w * 0.54, w * 0.7, INK); });
  // The tool chest, one drawer open.
  const c = T.chest, f = c.x - c.hx;
  k.round(c.x, c.h / 2 + 1.5, c.z, c.hx * 2, c.h - 3, c.hz * 2, 1, RED).round(c.x, c.h + 0.4, c.z, c.hx * 2 + 1.4, 2, c.hz * 2 + 1.4, 0.8, INK);
  [5, 11, 17, 23, 29].forEach((y, i) => { const out = i === 3 ? 7 : 0; k.round(f - 0.3 - out / 2, y + 1, c.z, 1.4 + out, 5.2, c.hz * 2 - 3, 0.4, i % 2 ? '#e95b50' : '#d63c32').rod([f - 1.6 - out, y + 2.2, c.z - 12], [f - 1.6 - out, y + 2.2, c.z + 12], 0.5, STEEL); });
  k.rod([f - 5, 27, c.z - 10], [f - 3, 33, c.z - 14], 0.9, BLUE).rod([f - 4, 27, c.z + 3], [f - 5, 35, c.z + 5], 0.6, STEEL);
  // Tyres stacked by the tee, cardboard boxes and an oil drum.
  const t = T.tyres;
  for (let i = 0; i < 3; i++) { const y = 4.3 + i * 8.6, x = t.x + (i - 1) * 1.2; k.torus(x, y, t.z, t.r - 4.4, 4.3, i % 2 ? '#2b3038' : '#343a44'); for (let j = 0; j < 22; j++) { const a = (j / 22) * Math.PI * 2; k.box(x + Math.cos(a) * (t.r - 0.3), y, t.z + Math.sin(a) * (t.r - 0.3), 0.8, 5, 2, '#1f242b', 0, -a); } }
  T.boxes.forEach(([x, z, hx, hz], i) => { const h = hx * 1.7; k.round(x, h / 2, z, hx * 2, h, hz * 2, 0.5, i ? '#d9a86a' : '#cf9c5c').box(x, h + 0.05, z, hx * 2, 0.12, 3, '#f0d9a8').box(x - hx - 0.05, h - 3, z, 0.12, 6, 3, '#f0d9a8'); });
  sticker(group, 18, 9, mat4(40 - 14.1, 9, 104, 0, -Math.PI / 2, 0), (q, w, h) => { q.fillStyle = '#cf9c5c'; q.fillRect(0, 0, w, h); words(q, 'SPARE BALLS', w / 2, h / 2, h * 0.3, '#6b4322'); });
  const d = T.drum;
  k.cyl(d.x, d.h / 2, d.z, d.r, d.r, d.h, BLUE, 40).cyl(d.x, d.h + 0.1, d.z, d.r - 1, d.r - 1, 0.4, '#5a93dc', 40).cyl(d.x + 6, d.h + 0.8, d.z, 1.6, 1.6, 1.2, STEEL, 16);
  for (const y of [0.6, d.h / 3, (d.h * 2) / 3, d.h - 0.4]) k.torus(d.x, y, d.z, d.r, 0.6, '#2f68b6');
  // Odd screws and washers on the concrete.
  [[-30, 20], [24, 74], [-20, -40], [-112, 60], [-130, 126], [-70, 128], [26, -60]].forEach(([x, z], i) => k.within(mat4(x, 0.8, z, 0, i * 1.3, 0), (q) => (i % 2 ? q.torus(0, 0, 0, 2.2, 0.6, STEEL) : q.cyl(0, 0, 0, 0.6, 0.6, 8, STEEL, 12, Math.PI / 2).cyl(0, 0, 4.2, 1.5, 1.5, 0.9, STEEL, 6, Math.PI / 2))));
  group.add(k.mesh());
}

// ------------------------------------------------------------------ vice, fan, cog, saw, broom
function machines(course, group) {
  const V = course.vice, H = course.bench, F = course.fan, k = new Kit();
  // The vice's fixed parts: slide bars across the bench and a screw handle either side.
  for (const s of [-1, 1]) k.round(V.x + s * 19, H + 2.6, V.z, 9, 5.4, 9, 0.8, '#2f5f9e').rod([V.x + s * 15, H + 4, V.z], [V.x + s * 29, H + 4, V.z], 1, STEEL).rod([V.x + s * 28, H + 8, V.z], [V.x + s * 28, H, V.z], 0.55, STEEL).ball(V.x + s * 28, H + 8.4, V.z, 0.9, RED).ball(V.x + s * 28, H, V.z, 0.9, RED);
  k.box(V.x, H + 0.1, V.z, 26, 0.12, 3.6, '#8a919a');
  // The fan stands at the back of the bench.
  const fy = H + 13, fz = F.z - 8;
  k.lathe(F.x, H, fz - 4, [[0, 0], [8, 0], [8, 1.4], [2, 3], [1.5, 6], [1.5, 12], [0, 12.4]], '#5fb0a8').cyl(F.x, fy, fz - 3, 3, 2.4, 7, '#5fb0a8', 22, Math.PI / 2);
  for (const [r, z] of [[11, 2.4], [11, -0.6], [7.6, 3.1], [4.2, 3.6]]) k.torus(F.x, fy, fz + z, r, 0.3, '#eef2f4', 0);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; k.tube([[F.x + Math.cos(a) * 1.6, fy + Math.sin(a) * 1.6, fz + 3.8], [F.x + Math.cos(a) * 7.6, fy + Math.sin(a) * 7.6, fz + 3.1], [F.x + Math.cos(a) * 11, fy + Math.sin(a) * 11, fz + 2.2], [F.x + Math.cos(a) * 11, fy + Math.sin(a) * 11, fz - 0.8]], 0.14, '#eef2f4', 8, 5); }
  k.cyl(F.x, fy, fz + 3.9, 1.9, 1.9, 0.5, RED, 24, Math.PI / 2);
  group.add(k.mesh());
  const b = new Kit();
  for (let i = 0; i < 4; i++) b.slab([[-1, 1], [-3.4, 6], [-2.4, 9.8], [2.6, 9.4], [2.2, 4], [1, 1]], 0.4, '#a9e0d8', mat4(0, 0, 0, 0, 0, (i * Math.PI) / 2).multiply(mat4(0, 0, 0, 0, 0.35, 0)), { bevel: 0.1, smooth: true });
  b.cyl(0, 0, 0, 1.7, 1.7, 2, '#5fb0a8', 20, Math.PI / 2);
  const blades = b.mesh(); blades.position.set(F.x, fy, fz + 0.9); group.add(blades);
  // Streaks of moving air over the bench while it is on.
  const N = 16, wind = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.12, 5), glow('#ffffff', { transparent: true, opacity: 0.65, depthWrite: false }), N);
  wind.frustumCulled = false; group.add(wind);

  let spin = 0, last = 0, saw;
  const G = course.cog;
  const pose = drawMovers(course, group, {
    saw() {
      const g = new THREE.Group(), q = new Kit(), r = course.saw.r, pts = [];
      for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2, e = a + 0.2; pts.push([Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86], [Math.cos(e) * r, Math.sin(e) * r]); }
      q.slab(pts, 0.5, '#dfe6ea', mat4(), { bevel: 0.06 }).cyl(0, 0, 0, 1.5, 1.5, 0.9, RED, 24, Math.PI / 2);
      for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4; q.cyl(Math.cos(a) * 2.6, Math.sin(a) * 2.6, 0, 0.45, 0.45, 0.62, INK, 12, Math.PI / 2); }
      saw = q.mesh(); saw.position.y = 0.6; g.add(saw); return g;
    },
    broom(m) {
      const q = new Kit(), z = m.boxes[0].hz;
      q.round(0, 3.2, 0, 2.8, 1.8, z * 2, 0.5, RED);
      for (let i = 0; i < 17; i++) for (const s of [-0.7, 0.1, 0.9]) q.cyl(s, 1.2, -z + 0.5 + i * ((z * 2 - 1) / 16), 0.36, 0.5, 2.5, i % 2 ? '#f2d08a' : '#e2b866', 6);
      q.rod([0.4, 4, 0], [22, 44, 0], 1, WOOD).cyl(1, 4.8, 0, 1.6, 1.8, 2.6, DARK, 16, 0, 0, -0.5);
      return q.mesh();
    },
    jaw(m) {
      const q = new Kit(), s = m.s, w = course.vice.jaw;
      q.round(0, 0, 0, w * 2 - 1, 6.8, 3.4, 0.5, '#4a86cc').round(-s * (w - 0.6), 0.4, 0, 1.2, 6, 3.6, 0.2, STEEL);
      for (let i = 0; i < 5; i++) q.box(-s * w, -2 + i * 1.1, 0, 0.2, 0.3, 3.4, '#8a919a');
      return q.mesh();
    },
    cog() {
      // Two toothed arcs with gaps between them.
      const q = new Kit(), R0 = G.r - G.t, R1 = G.r + G.t * 0.35, R2 = G.r + G.t + 0.7;
      for (const s of [0, 1]) {
        const a0 = s * Math.PI + G.gap / 2, a1 = (s + 1) * Math.PI - G.gap / 2, n = 9, pts = [], at = (r, a) => pts.push([Math.sin(a) * r, -Math.cos(a) * r]);
        for (let i = 0; i < n; i++) { const u = (j) => a0 + ((a1 - a0) * (i + j)) / n; at(R1, u(0)); at(R1, u(0.22)); at(R2, u(0.34)); at(R2, u(0.66)); at(R1, u(0.78)); }
        at(R1, a1); for (let i = 24; i >= 0; i--) at(R0, a0 + ((a1 - a0) * i) / 24);
        q.slab(pts, G.h, '#f07a2a', mat4(0, G.h / 2, 0, -Math.PI / 2), { bevel: 0.16 });
        for (let i = 0; i < 7; i++) { const a = a0 + ((a1 - a0) * (i + 0.5)) / 7; q.cyl(Math.sin(a) * (G.r - 0.3), G.h + 0.05, Math.cos(a) * (G.r - 0.3), 0.42, 0.42, 0.16, INK, 12); }
      }
      return q.mesh();
    },
  });
  // The plate the cog turns on, ringed round the cup.
  group.add(dish(G.x, G.z, 0.01, G.floor + 0.6, (r) => course.heightAt(G.x + Math.min(r, G.floor - 0.5), G.z), (r) => (r > 16.4 ? '#7f9fb2' : r > 11.6 ? '#4c6f86' : r > 10.6 ? YELLOW : r > 4 ? '#6f97ae' : '#86abc0'), 26));
  return (time, tick) => {
    pose(time, tick);
    saw.rotation.z = -time * 14;
    const on = course.fanOn(tick), dt = Math.min(0.1, Math.max(0, time - last)); last = time;
    spin += ((on ? 22 : 0) - spin) * Math.min(1, dt * 4);
    blades.rotation.z += spin * dt;
    wind.visible = spin > 6;
    if (wind.visible) { for (let i = 0; i < N; i++) { const u = (time * 1.5 + ((i * 7) % N) / N) % 1; wind.setMatrixAt(i, mat4(F.x + ((i + 0.5) / N - 0.5) * F.hw * 2, H + 1.2 + (i % 4) * 1.1, F.z + 2 + u * 32, 0, 0, 0, 1, 1, Math.sin(Math.PI * u))); } wind.instanceMatrix.needsUpdate = true; }
  };
}

export default function build(course) {
  const group = new THREE.Group();
  room(course, group);
  bench(course, group);
  walls(course, group);
  clutter(course, group);
  const parts = [floorThings(course, group), machines(course, group)];
  return { group, update(time, tick) { const t = tick ?? time * 60; for (const p of parts) p(time, t); } };
}
