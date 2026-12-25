// Kid's Bedroom scenery: brick-walled lanes, the toy railway, castle, race track, storybook ramp and the bed with its
// cat. Colliders and everything's movement live in shared/courses/bedroom.js; this only draws.
import * as THREE from 'three';
import { mat4 } from '../toon.js';
import { drawMovers } from '../adventure-decor-kit.js';
import { Kit, deckMat, roomWall, label, sticker, words, glow, windowPane, dish, byKind, arrows } from '../household-kit.js';

const BRICKS = ['#e0453a', '#3a7ad0', '#ffc42e', '#3f9d5b', '#f07a2a'], INK = '#22242c', WOOD = '#b98352';

function starShape(r) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, q = i % 2 ? r * 0.48 : r; if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q); else s.moveTo(Math.cos(a) * q, Math.sin(a) * q); }
  return new THREE.ShapeGeometry(s);
}
const starPoints = (r) => Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, q = i % 2 ? r * 0.5 : r; return [Math.cos(a) * q, Math.sin(a) * q]; });

// ------------------------------------------------------------------ the room
function room(course, group) {
  const R = course.room, k = new Kit(), H = 100, paper = (u) => (u & 1 ? '#5a62ae' : '#525aa4');
  roomWall(k, '+x', R.x0, R.z0, R.z1, 0, H, 10, paper);
  roomWall(k, '-x', R.x1, R.z0, R.z1, 0, H, 10, paper);
  roomWall(k, '+z', R.z0, R.x0, R.x1, 0, H, 10, paper);
  roomWall(k, '-z', R.z1, R.x0, R.x1, 0, H, 10, paper);
  const xm = (R.x0 + R.x1) / 2, zm = (R.z0 + R.z1) / 2, W = R.x1 - R.x0, L = R.z1 - R.z0;
  for (const [x, z, w, d] of [[R.x0 + 0.5, zm, 1, L], [R.x1 - 0.5, zm, 1, L], [xm, R.z0 + 0.5, W, 1], [xm, R.z1 - 0.5, W, 1]]) k.box(x, 3.5, z, w, 7, d, '#e9e2f2').box(x, 7.3, z, w + 0.4, 0.8, d + 0.4, '#f7f2fb');
  windowPane(k, group, R.x0 + 0.3, 52, 40, 60, 44, Math.PI / 2, '#131a45');
  k.rod([R.x0 + 4, 78, 2], [R.x0 + 4, 78, 78], 0.9, '#ffc42e');
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.cyl(R.x0 + 3.4 + (i % 2) * 1.2, 52, 40 + s * (31 + i * 2.6), 1.6, 2.2, 51, i % 2 ? '#8a78c4' : '#7a68b4', 10);
  // A bookcase and a chest of drawers with a globe.
  const B = { x: R.x1 - 8, z: 104, w: 76 };
  k.box(B.x, 30, B.z - B.w / 2, 16, 60, 2, WOOD).box(B.x, 30, B.z + B.w / 2, 16, 60, 2, WOOD).box(R.x1 - 1.2, 30, B.z, 1.4, 60, B.w, '#9a6a40');
  for (let s = 0; s < 4; s++) {
    k.box(B.x, 1 + s * 19.6, B.z, 16, 2, B.w, WOOD);
    let z = B.z - B.w / 2 + 3;
    if (s < 3) for (let i = 0; z < B.z + B.w / 2 - 8; i++) { const w = 2.6 + ((i * 5 + s * 3) % 4), h = 12 + ((i * 7 + s) % 5); k.round(B.x - 1, 2 + s * 19.6 + h / 2, z + w / 2, 11, h, w - 0.25, 0.3, BRICKS[(i * 3 + s) % 5]).box(B.x - 6.6, 2 + s * 19.6 + h * 0.75, z + w / 2, 0.15, 1, w - 0.6, '#fff1c9'); z += w + (i % 6 === 5 ? 5 : 0); }
  }
  k.ball(B.x, 68, B.z + 20, 7, '#4a90d8').torus(B.x, 68, B.z + 20, 7.8, 0.4, '#ffc42e', 0).cyl(B.x, 60.5, B.z + 20, 3, 4, 1.6, '#ffc42e');
  k.round(-14, 20, R.z1 - 11, 52, 40, 20, 1, '#e9e2f2').round(-14, 41, R.z1 - 11, 55, 2.4, 22, 1, '#ffffff');
  for (const y of [8, 20, 32]) for (const x of [-27, -1]) k.round(x, y, R.z1 - 21.4, 23, 10, 1, 0.5, '#cfc3e6').ball(x, y, R.z1 - 22.4, 1.3, '#ffc42e');
  // A rocket and a robot stand on top.
  k.lathe(-26, 42, R.z1 - 11, [[2, 0], [3.4, 3], [3.8, 8], [2.8, 14], [0, 19]], '#f7f2fb').lathe(-26, 54.5, R.z1 - 11, [[2.95, 0], [1.6, 4], [0, 6.6]], '#e0453a').cyl(-26, 50, R.z1 - 14.4, 1.4, 1.4, 1, '#4a90d8', 16, Math.PI / 2);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + Math.PI / 2; k.slab([[0, 0], [3.6, -2], [3.6, 2], [0, 7]], 0.8, '#e0453a', mat4(-26 + Math.cos(a) * 2.6, 43, R.z1 - 11 + Math.sin(a) * 2.6, 0, -a, 0)); }
  k.round(0, 48, R.z1 - 11, 9, 9, 6, 1, '#4fb0a8').round(0, 57, R.z1 - 11, 7, 6, 5.4, 1.2, '#4fb0a8').cyl(0, 62, R.z1 - 11, 0.3, 0.3, 4, '#e9e2f2').ball(0, 64, R.z1 - 11, 0.9, '#e0453a').box(0, 48, R.z1 - 14.2, 5.4, 4, 0.4, '#ffc42e');
  for (const s of [-1, 1]) k.ball(s * 1.6, 57.6, R.z1 - 13.8, 0.9, '#fff3c4').rod([s * 5, 50, R.z1 - 11], [s * 7, 45, R.z1 - 13], 1, '#3a8a84').cyl(s * 2.2, 43, R.z1 - 11, 1.4, 1.8, 3, '#3a8a84');
  group.add(k.mesh({ outline: 0.05, shadow: false }));
  const moon = new THREE.Mesh(new THREE.CircleGeometry(8, 36), glow('#fff3c4', { fog: false }));
  moon.position.set(R.x0 + 0.8, 60, 50); moon.rotation.y = Math.PI / 2; group.add(moon);
  // Glow-in-the-dark stars stuck to the walls.
  const N = 80, stars = new THREE.InstancedMesh(starShape(1.8), glow('#d8ff9a', { side: THREE.DoubleSide }), N);
  for (let i = 0; i < N; i++) {
    const u = ((i * 61) % 97) / 97, y = 44 + ((i * 37) % 48), s = 0.6 + ((i * 7) % 5) * 0.24;
    stars.setMatrixAt(i, i % 4 === 0 ? mat4(R.x0 + 6 + u * (W - 12), y, R.z1 - 0.4, 0, Math.PI, i, s) : i % 4 === 1 ? mat4(R.x1 - 0.4, y + 14, R.z0 + 6 + u * (L - 12), 0, -Math.PI / 2, i, s) : i % 4 === 2 ? mat4(R.x0 + 6 + u * (W - 12), y, R.z0 + 0.4, 0, 0, i, s) : mat4(R.x0 + 0.4, y, u < 0.5 ? R.z0 + 6 + u * 150 : 90 + (u - 0.5) * 120, 0, Math.PI / 2, i, s));
  }
  group.add(stars);
}

// ------------------------------------------------------------------ building bricks and other lane walls
function walls(course, group) {
  const k = new Kit();
  let n0 = 0;
  for (const d of byKind(course, 'brick')) {
    const H = d.floor === undefined ? d.hy * 2 : d.hy * 2 - 0.6, layers = Math.max(1, Math.round(H / 2.4)), L = d.hz * 2, n = Math.max(1, Math.round(L / 5)), len = L / n;
    n0 += 2;
    k.within(deckMat(d), (q) => {
      for (let y = 0; y < layers; y++) for (let i = 0; i < n; i++) {
        const c = BRICKS[(n0 + i * 2 + y * 3) % 5], z = -L / 2 + (i + 0.5) * len, top = d.hy - (layers - 1 - y) * 2.4;
        q.round(0, top - 1.2, z, d.hx * 2, 2.38, len - 0.08, 0.14, c);
        if (y === layers - 1) for (const e of len > 3 ? [-0.25, 0.25] : [0]) q.cyl(0, top + 0.18, z + e * len, 0.5, 0.5, 0.42, c, 12);
      }
    });
  }
  // Wooden rulers stand on edge across the corners, ticks and all.
  for (const d of byKind(course, 'ruler')) k.within(deckMat(d), (q) => {
    const L = d.hz * 2, n = Math.floor(L / 0.9);
    q.round(0, 0, 0, d.hx * 1.6, d.hy * 2, L, 0.18, '#f2c65a');
    for (let i = 1; i < n; i++) for (const s of [-1, 1]) q.box(s * d.hx * 0.81, d.hy - (i % 5 ? 0.45 : 0.8), -L / 2 + i * 0.9, 0.05, i % 5 ? 0.7 : 1.3, 0.13, '#7a4a20');
    for (let i = 1; i < n / 5; i++) for (const s of [-1, 1]) q.box(s * d.hx * 0.81, -0.3, -L / 2 + i * 4.5, 0.05, 0.7, 0.45, '#c8402e');
  });
  // The race track's kerbs, in one bright colour with a white line.
  for (const d of byKind(course, 'kerb')) k.within(deckMat(d), (q) => q.round(0, -0.2, 0, d.hx * 2, d.hy * 2 - 0.4, d.hz * 2, 0.25, '#f07a2a').box(0, d.hy - 0.38, 0, d.hx * 1.1, 0.12, d.hz * 2, '#fff4e0'));
  for (const d of byKind(course, 'buffer')) k.within(deckMat(d), (q) => { const n = 6, w = (d.hz * 2) / n; for (let i = 0; i < n; i++) q.round(0, 0, -d.hz + (i + 0.5) * w, d.hx * 2, d.hy * 2, w, 0.2, i % 2 ? '#fff4e0' : '#e0453a'); });
  group.add(k.mesh());
}

// ------------------------------------------------------------------ jack-in-the-box, skittles, blocks, castle
function toysInPlay(course, group) {
  const k = new Kit(), J = byKind(course, 'jack')[0], top = 8;
  k.round(J.x, J.y, J.z, J.hx * 2, top, J.hz * 2, 0.5, '#8a5fc0');
  for (const y of [0.6, top - 0.6]) k.round(J.x, y, J.z, J.hx * 2 + 0.6, 1.2, J.hz * 2 + 0.6, 0.4, '#ffc42e');
  for (const s of [-1, 1]) k.slab(starPoints(1.9), 0.5, '#ffc42e', mat4(J.x, 4, J.z + s * (J.hz + 0.1)), { bevel: 0.12 });
  k.add(new THREE.CylinderGeometry(2.1, 2.1, 0.6, 24), INK, mat4(J.x - J.hx - 0.1, 2.9, J.z, 0, 0, Math.PI / 2));
  k.box(J.x + J.hx - 0.2, top + 3.2, J.z, 0.8, 6.6, J.hz * 2, '#8a5fc0', 0, 0, -0.35).rod([J.x + 1, 3.4, J.z - J.hz - 0.2], [J.x + 1, 3.4, J.z - J.hz - 1.8], 0.4, '#e9e2f2').rod([J.x + 1, 3.4, J.z - J.hz - 1.8], [J.x + 1, 5.6, J.z - J.hz - 1.8], 0.4, '#e9e2f2').ball(J.x + 1, 6.2, J.z - J.hz - 1.8, 0.8, '#e0453a');
  // The jester, bobbing out of the lid.
  const jester = new Kit();
  for (let i = 0; i < 5; i++) jester.torus(0, i * 0.85, 0, 1.5 - i * 0.07, 0.26, '#dfe6f2');
  jester.ball(0, 6.4, 0, 2.3, '#ffd9b8').cyl(0, 4.4, 0, 1.4, 2.8, 0.8, '#ffc42e', 9).ball(-2.2, 6.3, 0, 0.55, '#e0453a');
  for (const s of [-1, 1]) jester.ball(-1.9, 7.1, s * 0.9, 0.36, INK).tube([[0, 7.8, s * 0.6], [0.2, 10.2, s * 1.6], [0, 10, s * 3.4], [-0.2, 8.4, s * 4.2]], 0.9, s > 0 ? '#e0453a' : '#3a7ad0', 14).ball(-0.2, 8, s * 4.3, 0.6, '#ffc42e');
  const jm = jester.mesh(); jm.position.set(J.x, top, J.z); group.add(jm);

  for (const s of course.skittles) k.lathe(s.x, 0, s.z, [[0, 0], [0.8, 0], [1.35, 1.4], [1.4, 2.6], [0.9, 4.2], [0.55, 5.1], [0.62, 5.6], [0.86, 6.2], [0.7, 6.9], [0, 7.2]], (x, y) => (y > 4.1 && y < 5.3 ? '#e0453a' : '#fbf7ff'), 18);

  for (const [i, b] of course.letters.entries()) {
    const d = byKind(course, 'letter')[i], w = b.r * 2;
    k.round(b.x, b.r, b.z, w, w, w, 0.45, '#f2dfb8', b.yaw);
    for (let f = 0; f < 5; f++) {
      const m = deckMat(d).multiply(f < 4 ? mat4(0, 0, 0, 0, (f * Math.PI) / 2, 0).multiply(mat4(0, 0, b.r + 0.05)) : mat4(0, b.r + 0.05, 0, -Math.PI / 2, 0, Math.PI));
      sticker(group, w * 0.78, w * 0.78, m, (c, s) => { c.fillStyle = '#f7e8c8'; c.fillRect(0, 0, s, s); c.strokeStyle = BRICKS[(i + f) % 5]; c.lineWidth = s * 0.08; c.strokeRect(s * 0.05, s * 0.05, s * 0.9, s * 0.9); words(c, b.c, s / 2, s * 0.54, s * 0.72, BRICKS[(i + f) % 5]); }, 128);
    }
  }

  // The castle: two towers and a gatehouse, all moulded plastic blocks.
  const C = course.castle, stone = ['#b9b4dc', '#a9a3d0', '#c6c1e6'], pick = (row, col) => stone[(row * 5 + col * 7 + ((row * col) & 1)) % 3];
  const slabWall = (z0, z1, y0, y1) => {
    const ny = Math.round((y1 - y0) / 2), nz = Math.max(1, Math.round((z1 - z0) / 2.6));
    k.add(new THREE.BoxGeometry(C.d, y1 - y0, z1 - z0, 1, ny, nz), (x, y, z) => pick(Math.floor(((y - y0) / (y1 - y0)) * ny), Math.floor(((z - z0) / (z1 - z0)) * nz)), mat4(C.x, (y0 + y1) / 2, (z0 + z1) / 2));
  };
  slabWall(C.z - 13, C.z - C.gate, 0, C.h); slabWall(C.z + C.gate, C.z + 13, 0, C.h); slabWall(C.z - C.gate, C.z + C.gate, C.gateH, C.h);
  for (let i = -5; i <= 5; i++) for (const s of [-1, 1]) if (i % 2 === 0) k.box(C.x + s * (C.d / 2 - 0.5), C.h + 0.9, C.z + i * 2.2, 1, 1.8, 2, stone[2]);
  for (const s of [-1, 1]) {
    // Arch stones round the gate, both sides of the wall.
    for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; k.box(C.x + s * (C.d / 2 + 0.1), C.gateH - 1.4 + Math.sin(a) * 2, C.z + Math.cos(a) * (C.gate + 0.5), 0.8, 1.7, 1.5, '#8f88c0', a - Math.PI / 2); }
    for (const e of [-1, 1]) k.box(C.x + s * (C.d / 2 + 0.1), 3.2, C.z + e * (C.gate + 0.5), 0.8, 6.4, 1.2, '#8f88c0').slab([[-0.7, 0], [0.7, 0], [0.7, 2.4], [0, 3.4], [-0.7, 2.4]], 0.4, '#2c2a4a', mat4(C.x + s * (C.d / 2 + 0.1), 6, C.z + e * 9.4, 0, Math.PI / 2, 0), { bevel: 0.08 });
    const z = C.z + s * 13.6;
    k.add(new THREE.CylinderGeometry(3.6, 3.9, 19, 20, 9), (x, y, q) => pick(Math.floor((y / 19) * 9), Math.floor(((Math.atan2(x - C.x, q - z) + Math.PI) / (Math.PI * 2)) * 10)), mat4(C.x, 9.5, z)).cyl(C.x, 19.6, z, 4.4, 3.7, 1.6, '#8f88c0');
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.box(C.x + Math.cos(a) * 3.9, 21.2, z + Math.sin(a) * 3.9, 1, 1.8, 1.6, stone[2], 0, -a); }
    k.lathe(C.x, 20.4, z, [[3.5, 0], [2.2, 4], [0.9, 8.4], [0, 11]], '#e0453a').cyl(C.x, 33, z, 0.14, 0.14, 4.4, '#e9e2f2').slab([[0, 0], [4, 1.1], [0, 2.2]], 0.16, '#ffc42e', mat4(C.x, 32.8, z), { bevel: 0.04 });
  }
  // A drawbridge down on either side.
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.box(C.x + s * (C.d / 2 + 0.7 + i * 1.25), 0.07, C.z, 1.15, 0.14, C.gate * 2 - 0.4, i % 2 ? '#a8744a' : '#b98352');
  group.add(k.mesh());
  return (time) => { jm.scale.y = 1 + Math.sin(time * 3.2) * 0.12; jm.rotation.z = Math.sin(time * 2.1) * 0.12; };
}

// ------------------------------------------------------------------ the bed
function bed(course, group) {
  const B = course.bed, K = course.book, k = new Kit(), xm = (B.x0 + B.x1) / 2, zm = (B.z0 + B.z1) / 2, W = B.x1 - B.x0, D = B.z1 - B.z0;
  // Frame, mattress side and hanging quilt, standing just proud of the raised ground.
  for (const [a, b] of [[B.x0 - 3, K.x0 - 1], [K.x1 + 1, B.x1 + 3]]) k.round((a + b) / 2, 2.2, B.z1 + 2.2, b - a, 4.4, 2, 0.5, WOOD).round((a + b) / 2, 7.3, B.z1 + 1.8, b - a, 5.8, 1.8, 0.8, '#c9d6f4');
  for (const x of [B.x0 - 3, B.x1 + 3]) k.round(x, 2.2, zm, 2, 4.4, D + 6, 0.5, WOOD).round(x, 7.3, zm, 1.8, 5.8, D + 4, 0.8, '#c9d6f4').lathe(x, 0, B.z1 + 2.4, [[1.4, 0], [2, 2], [2, 14], [1.2, 16], [2.3, 18], [1.8, 20], [0, 20.6]], WOOD);
  // A scalloped hem along the quilt's edge.
  for (let i = 0; i < 26; i++) k.ball(B.x0 - 3.9, 5.2, B.z0 + (i + 0.5) * (D / 26), 3, ['#6a8fd8', '#e9d9b8', '#c96f86', '#7dbb92', '#8a78c4'][i % 5], 1, 1, 0.16);
  k.slab([[-W / 2 - 4, 0], [-W / 2 - 4, 34], [-W / 4, 42], [0, 45], [W / 4, 42], [W / 2 + 4, 34], [W / 2 + 4, 0]], 3.4, WOOD, mat4(xm, 0, B.z0 - 2), { bevel: 0.6 });
  for (let i = 0; i < 7; i++) k.round(xm - W / 2 + 8 + i * ((W - 16) / 6), 23, B.z0 - 0.2, 4, 22, 1, 0.4, '#d3a06c');
  k.slab(starPoints(4), 1, '#ffc42e', mat4(xm, 38, B.z0 - 0.3), { bevel: 0.25 });

  // Rolled blankets and bolsters.
  for (const d of byKind(course, 'blanket')) k.within(deckMat(d), (q) => {
    const L = d.hz * 2, n = Math.max(1, Math.round(L / 6)), r = 1.35;
    for (let i = 0; i < n; i++) q.cyl(0, d.hy - r, -L / 2 + (i + 0.5) * (L / n), r, r, L / n, i % 2 ? '#c96f86' : '#f2c9d2', 14, Math.PI / 2);
    for (const s of [-1, 1]) q.ball(0, d.hy - r, (s * L) / 2, r, '#c96f86', 1, 0.4);
  });
  for (const d of byKind(course, 'pillowbank')) k.within(deckMat(d), (q) => {
    const L = d.hz * 2; q.cyl(0, 0, 0, 1.65, 1.65, L - 3, '#8a78c4', 18, Math.PI / 2);
    for (const s of [-1, 1]) q.cyl(0, 0, s * (L / 2 - 2.6), 1.72, 1.72, 1, '#ffc42e', 18, Math.PI / 2).ball(0, 0, s * (L / 2 - 1.5), 1.65, '#8a78c4', 1, 0.9);
  });
  // The pillow fort: plump standing pillows with piping, and a blanket roof slung between the middle ones.
  for (const [i, p] of course.pillows.entries()) {
    const w = p.x1 - p.x0, n = Math.max(1, Math.round(w / 14)), pw = w / n;
    for (let j = 0; j < n; j++) {
      const x = p.x0 + (j + 0.5) * pw, col = ['#f6f3ff', '#cfe0ff', '#ffe3ea'][(i + j) % 3], g = new THREE.SphereGeometry(1, 26, 16), v = g.attributes.position;
      // Squares off a ball into a pillow.
      for (let q = 0; q < v.count; q++) { const a = v.getX(q), b = v.getY(q), c = v.getZ(q), f = (t) => Math.sign(t) * Math.pow(Math.abs(t), 0.42); v.setXYZ(q, f(a) * pw * 0.51, f(b) * p.h * 0.55, c * p.d * 0.72); }
      k.add(g, col, mat4(x, B.h + p.h * 0.5, p.z));
    }
  }
  // The storybook: covers either side of the pages.
  for (const d of byKind(course, 'cover')) k.within(deckMat(d), (q) => q.round(0, -0.4, 0, d.hx * 2, d.hy * 2, d.hz * 2 + 0.2, 0.3, '#3a7ad0').box(0, d.hy - 0.35, 0, d.hx * 1.2, 0.1, d.hz * 2, '#ffc42e'));

  // Toy rabbit inside the fort.
  const r = course.bunny;
  k.within(mat4(r.x, B.h, r.z, 0, 0.7, 0), (q) => {
    q.ball(0, 3, 0, 3.2, '#e9dff2', 1.05).ball(0, 7.4, 0.4, 2.4, '#e9dff2').ball(0, 7, 2.6, 0.5, '#ff9ab0').ball(0, 2.8, 1.4, 2.3, '#fbf7ff').round(0, 5.1, 1.6, 4.4, 0.9, 2.4, 0.4, '#e0453a');
    for (const s of [-1, 1]) q.ball(s * 1.1, 11.6, 0, 0.95, '#e9dff2', 3.2).ball(s * 1.1, 11.4, 0.55, 0.55, '#ffc3d0', 3.4).ball(s * 0.9, 7.9, 2.45, 0.36, INK).ball(s * 1.9, 0.9, 2, 1.2, '#e9dff2', 0.7, 1.6).ball(s * 3, 4, 0.8, 0.9, '#e9dff2', 1.7);
  });
  group.add(k.mesh());

  // Pages of print, and glow stars that light in a running sweep up them.
  const S = course.stars, slope = Math.atan2(B.h, K.z1 - K.z0), zc = (K.z0 + K.z1) / 2, list = [], geo = starShape(1.8);
  for (const s of [-1, 1]) {
    const page = label(5.4, 34, (c, w, h) => { c.fillStyle = '#f7efd8'; c.fillRect(0, 0, w, h); c.fillStyle = '#b9a98a'; for (let i = 0; i < 34; i++) if (i % 7 !== 6) c.fillRect(w * 0.1, 20 + i * (h / 34.6), w * (0.55 + ((i * 5 + s * 3 + 9) % 7) * 0.04), h * 0.01); }, 160);
    page.position.set((K.x0 + K.x1) / 2 + s * 9.4, course.heightAt(128, zc) + 0.12, zc); page.rotation.set(-Math.PI / 2 + slope, 0, 0); group.add(page);
  }
  for (let i = 0; i < 7; i++) {
    const z = S.z1 - 3 - i * 5, m = new THREE.Mesh(geo, glow('#ffe36b', { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    m.position.set((K.x0 + K.x1) / 2, course.heightAt(128, z) + 0.16, z); m.rotation.x = -Math.PI / 2 + (z < K.z1 ? slope : 0); group.add(m); list.push(m);
  }
  // Fairy lights and bunting over the fort.
  const lights = [], P = course.pillows, line = (x0, x1) => { for (let i = 0; i <= 9; i++) { const u = i / 9, m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), glow('#ffe36b')); m.position.set(x0 + (x1 - x0) * u, B.h + course.fort.h + 1.4 - Math.sin(u * Math.PI) * 1.8, course.fort.z); m.userData.i = lights.length; group.add(m); lights.push(m); } };
  line(P[0].x1 - 1, P[1].x0 + 1); line(P[1].x1 - 1, P[2].x0 + 1);
  return (time) => {
    list.forEach((s, i) => { const on = (Math.floor(time * 7) - i) % list.length === 0; s.material.color.set(on ? '#ffffff' : '#ffd84a'); s.scale.setScalar(on ? 1.18 : 1); });
    for (const l of lights) l.material.color.set(['#ffe36b', '#ff8fa8', '#8fe0ff', '#b8ff9a'][(l.userData.i + Math.floor(time * 1.5)) % 4]);
  };
}

/** The cat, asleep on its side with one eye on you. Its tail is a mover. */
function cat(course, group) {
  const c = course.cat, k = new Kit(), fur = '#e0883a', dark = '#b9622a', pale = '#ffe0b8', y = course.bed.h;
  const stripes = (x, yy, z) => (Math.sin(x * 1.5 + Math.sin(yy) * 0.6) > 0.72 && yy > y + 4.4 ? dark : fur);
  k.within(mat4(c.x, y, c.z, 0, 0, 0), (q) => {
    q.ball(0.5, 3.4, 0, 5, stripes, 0.76, 0.92, 1.42).ball(-4, 3, 2.4, 3, fur, 0.95, 1.1).ball(5, 3.6, 1.6, 3.2, stripes);
    // Head on its paws, facing down the bed towards you.
    q.ball(6.8, 4, 5, 3.1, stripes, 0.92, 0.95, 1.08).ball(6.8, 2.9, 7.4, 1.5, pale, 0.72, 0.8, 1.2).ball(6.8, 3.5, 8.6, 0.36, '#ff8fa0');
    for (const s of [-1, 1]) {
      q.add(new THREE.ConeGeometry(1.1, 2.4, 4), dark, mat4(6.8 + s * 1.9, 7.3, 4.6, 0, 0.8, -s * 0.25)).add(new THREE.ConeGeometry(0.6, 1.5, 4), '#ffb3b8', mat4(6.8 + s * 1.85, 7.1, 5.1, 0, 0.8, -s * 0.25));
      q.rod([6.8 + s * 1.9, 0.9, 5], [6.8 + s * 1.7, 0.9, 9.4], 0.95, pale);
      for (let i = 0; i < 3; i++) q.rod([6.8 + s * 1, 3 - i * 0.2, 8.2], [6.8 + s * 4, 3.6 - i * 0.7, 8], 0.06, '#fff8ee');
    }
    q.tube([[5, 4.5, 7.4], [5.5, 4.2, 7.9], [6, 4.5, 7.8]], 0.16, INK, 8);
    q.ball(7.9, 4.6, 7.7, 0.52, '#c9f27a', 0.9, 0.6).ball(7.95, 4.6, 8.05, 0.2, INK, 2, 0.6);
  });
  group.add(k.mesh());
}

// ------------------------------------------------------------------ railway, race track, loose toys
function railway(course, group) {
  const T = course.rail, k = new Kit(), n = 64;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; k.box(T.x + Math.sin(a) * T.r, 0.12, T.z + Math.cos(a) * T.r, 4.8, 0.2, 1, '#a8744a', 0, a, 0); }
  for (const s of [-1.3, 1.3]) k.add(new THREE.TorusGeometry(T.r + s, 0.18, 6, 110), '#d8dde8', mat4(T.x, 0.3, T.z, Math.PI / 2));
  group.add(k.mesh({ outline: 0, shadow: false }));
  group.add(dish(T.x, T.z, 0.01, course.rugR, () => -0.04, (r) => (r > 33.4 ? '#f2d58a' : r > 31.6 ? '#4f86c0' : r > 18 ? '#c85f72' : r > 16 ? '#f2d58a' : r > 8 ? '#4f86c0' : '#f2d58a'), 24));
  // Teddy, in the middle of it all.
  const t = course.teddy, q0 = new Kit(), fur = '#b5793f', pale = '#e6bd84';
  q0.within(mat4(t.x, 0, t.z, 0, Math.PI, 0), (q) => {
    q.ball(0, 5.2, 0, 5.2, fur, 1.05).ball(0, 5, 2.4, 3.6, pale, 1.1, 0.85).ball(0, 12.8, 0.3, 3.9, fur).ball(0, 11.8, 3.3, 1.8, pale, 0.85).ball(0, 12.4, 5, 0.65, INK, 0.75).tube([[-0.9, 11, 4.7], [0, 10.7, 5], [0.9, 11, 4.7]], 0.14, INK, 8);
    for (const s of [-1, 1]) {
      q.ball(s * 3, 16, 0, 1.6, fur, 1, 0.6).ball(s * 3, 16, 0.6, 1, pale, 1, 0.6).ball(s * 1.5, 13.7, 3.7, 0.5, INK);
      q.ball(s * 4.2, 1.9, 3.2, 1.95, fur, 0.95, 1.5).ball(s * 4.2, 2, 5.7, 1.35, pale, 1, 0.35).ball(s * 5, 7, 1.4, 1.6, fur, 1.8);
      q.add(new THREE.ConeGeometry(1.3, 2.6, 12), '#e0453a', mat4(s * 1.3, 9.4, 4, 0, 0, s * Math.PI / 2));
    }
    q.ball(0, 9.4, 4.2, 0.75, '#c22f26');
  });
  group.add(q0.mesh());

  // The orange race track, lying along the floor to its launcher.
  const R = course.track, tk = new Kit(), mid = R.at(R.len / 2, 0);
  tk.box(mid[0], 0.08, mid[1], R.hw * 2, 0.12, R.len - 0.5, '#f58a3a', 0, (3 * Math.PI) / 4);
  for (const v of [-0.35, 0.35]) { const p = R.at(R.len / 2, R.hw * v * 2.2); tk.box(p[0], 0.16, p[1], 0.35, 0.05, R.len - 4, '#fff4e0', 0, (3 * Math.PI) / 4); }
  // A start gantry with chequers over the way in.
  const a = R.at(9.5, -R.hw - 0.8), b = R.at(9.5, R.hw + 0.8);
  tk.rod([a[0], 0, a[1]], [a[0], 11, a[1]], 0.6, '#3a7ad0').rod([b[0], 0, b[1]], [b[0], 11, b[1]], 0.6, '#3a7ad0');
  tk.within(mat4((a[0] + b[0]) / 2, 11.4, (a[1] + b[1]) / 2, 0, (3 * Math.PI) / 4, 0), (q) => { for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) q.box(-R.hw - 0.4 + i * 1.07, j * 1.07 - 1.07, 0, 1.07, 1.07, 0.8, (i + j) % 2 ? '#fbf7ff' : INK); });
  group.add(tk.mesh());
  const run = arrows(course, { x0: mid[0] - 17, x1: mid[0] + 17, z0: mid[1], z1: mid[1], x: Math.SQRT1_2, z: -Math.SQRT1_2 }, '#ffd23f', '#ffffff', { step: 5, lift: 0.24 });
  group.add(run.group);
  const pad = course.pads[0], sp = new Kit();
  for (let i = 0; i < 4; i++) sp.torus(0, 0.3 + i * 0.4, 0, 3.6 - i * 0.12, 0.2, '#dfe6f2');
  sp.cyl(0, 2, 0, 4.2, 4.4, 0.5, '#e0453a').cyl(0, 2.3, 0, 2.8, 2.8, 0.14, '#fff4e0').cyl(0, 2.38, 0, 1.4, 1.4, 0.1, '#e0453a');
  const spring = sp.mesh(); spring.position.set(pad.x, 0, pad.z); spring.scale.y = 0.32; group.add(spring);
  return (time) => { run.update(time); spring.scale.y = 0.3 + Math.max(0, Math.sin(time * 5)) * 0.14; };
}

function clutter(course, group) {
  const k = new Kit(), G = course.toys, B = G.box;
  // The toy box, open and overflowing.
  k.round(B.x, B.hy, B.z, B.hx * 2, B.hy * 2, B.hz * 2, 0.8, '#d8934a').round(B.x, B.hy * 2 + 0.3, B.z, B.hx * 2 + 1.4, 1.6, B.hz * 2 + 1.4, 0.6, '#3a7ad0').box(B.x + B.hx - 0.5, B.hy * 2 + 9, B.z, 1.6, 17, B.hz * 2 + 1.4, '#3a7ad0', 0, 0, -0.25);
  k.ball(B.x - 7, B.hy * 2 + 2.6, B.z - 4, 4.4, '#e0453a').round(B.x + 2, B.hy * 2 + 3, B.z + 4, 6, 6, 6, 0.5, '#ffc42e', 0.5, 0.3).rod([B.x - 9, B.hy * 2, B.z + 6], [B.x - 6, B.hy * 2 + 11, B.z + 5], 0.8, '#3f9d5b').ball(B.x + 7, B.hy * 2 + 2, B.z - 4, 3.4, '#8a5fc0').torus(B.x - 1, B.hy * 2 + 3, B.z - 7, 3, 0.8, '#4fb0a8', 0.4, 0.3);
  sticker(group, 20, 9, mat4(B.x, B.hy, B.z + B.hz + 0.1), (c, w, h) => { c.fillStyle = '#e0a45c'; c.fillRect(0, 0, w, h); words(c, 'TOYS', w / 2, h / 2, h * 0.7, '#e0453a', '#fff4e0'); });
  const b = G.ball;
  k.add(new THREE.SphereGeometry(b.r, 36, 22), (x, y, z) => ['#e0453a', '#ffffff', '#3a7ad0', '#ffffff', '#ffc42e', '#ffffff'][Math.floor(((Math.atan2(z - b.z, x - b.x) + Math.PI) / (Math.PI * 2)) * 5.999)], mat4(b.x, b.r, b.z));
  G.blocks.forEach(([x, z, h, y = 0], i) => { k.round(x, y + h, z, h * 2, h * 2, h * 2, 0.7, ['#f2dfb8', '#f7e8c8', '#ecd3a4'][i]); });
  const l = G.lamp;
  k.lathe(l.x, 0, l.z, [[0, 0], [6, 0], [6, 1], [2, 2.4], [1, 4], [1, 13]], '#e9e2f2');
  // Crayons on the boards, a drum, a spinning top and a pair of slippers.
  [[36, 18, 0.5], [44, 26, 1.4], [-34, -44, 0.3], [-40, -34, 1.2], [70, 128, 0.2], [100, 132, 1.8]].forEach(([x, z, a], i) => k.within(mat4(x, 1.1, z, 0, a, 0), (q) => q.cyl(0, 0, 0, 1.1, 1.1, 11, BRICKS[i % 5], 14, Math.PI / 2).cyl(0, 0, 0, 1.16, 1.16, 7, '#2b2f3a', 14, Math.PI / 2).cyl(0, 0, 6.6, 0.3, 1, 2.2, BRICKS[i % 5], 14, Math.PI / 2)));
  k.cyl(66, 5, 128, 7, 7, 9, '#e0453a').cyl(66, 9.8, 128, 7.4, 7.4, 1, '#ffc42e').cyl(66, 0.6, 128, 7.4, 7.4, 1.2, '#ffc42e').cyl(66, 10.2, 128, 6.7, 6.7, 0.5, '#fbf7ff').rod([60, 10.8, 126], [70, 12, 131], 0.35, '#d3a06c').ball(70, 12, 131, 0.8, '#d3a06c');
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; k.rod([66 + Math.cos(a) * 7.05, 1, 128 + Math.sin(a) * 7.05], [66 + Math.cos(a + 0.31) * 7.05, 9, 128 + Math.sin(a + 0.31) * 7.05], 0.14, '#fff4e0'); }
  k.within(mat4(-38, 0, 116, 0, 0, 0.3), (q) => q.lathe(0, 0.5, 0, [[0, 0], [1, 1.4], [5.4, 5], [5.8, 6], [4.4, 7.4], [1, 9], [0.7, 12], [0, 12.2]], (x, y) => (y > 5 && y < 6.6 ? '#ffc42e' : y > 8 ? '#e9e2f2' : '#4fb0a8')));
  for (const s of [0, 1]) k.within(mat4(-30 - s * 11, 0, -84 + s * 3, 0, 0.3 + s * 0.2, 0), (q) => q.slab([[-3.4, -7], [3.4, -7], [4, 0], [3.4, 8], [0, 10], [-3.4, 8], [-4, 0]], 1.4, '#7a68b4', mat4(0, 0.7, 0, Math.PI / 2), { smooth: true }).ball(0, 1.6, 4.6, 3.9, '#8a78c4', 0.85, 1.25).ball(0, 5, 5.6, 1.4, '#fbf7ff'));
  group.add(k.mesh());
  G.blocks.forEach(([x, z, h, y = 0], i) => {
    for (const [dz, dx, ry] of [[-h - 0.05, 0, Math.PI], [0, h + 0.05, Math.PI / 2], [h + 0.05, 0, 0]]) sticker(group, h * 1.5, h * 1.5, mat4(x + dx, y + h, z + dz, 0, ry, 0), (c, w) => { c.fillStyle = '#f7e8c8'; c.fillRect(0, 0, w, w); c.strokeStyle = BRICKS[i]; c.lineWidth = 16; c.strokeRect(10, 10, w - 20, w - 20); words(c, 'PAR'[i], w / 2, w * 0.54, w * 0.66, BRICKS[i]); }, 128);
  });
  // The night-light: a glowing globe between the tee and the bed, lighting that whole side of the room.
  const globe = new THREE.Mesh(new THREE.SphereGeometry(7.5, 28, 18), glow('#ffe2a0')); globe.position.set(l.x, 19, l.z); group.add(globe);
  const light = new THREE.PointLight(0xffc070, 1100, 150, 1.5); light.position.set(l.x + 12, 26, l.z + 10); group.add(light);
  return (time) => { light.intensity = 1100 + Math.sin(time * 1.7) * 40; };
}

function movingParts(course, group) {
  const J = course.jack, spring = new Kit();
  // A concertina arm, one metre long, stretched to reach the glove.
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) spring.box(-(i + 0.5) / 9, s * 0.0, 0, 0.13, 1.9, 0.4, i % 2 ? '#dfe6f2' : '#b9c3d8', 0, 0, s * 0.045);
  const arm = spring.mesh({ outline: 0 }); arm.position.set(J.x, 2.7, J.z); group.add(arm);
  let glove;
  const pose = drawMovers(course, group, {
    glove() {
      const k = new Kit(), red = '#e0453a';
      k.ball(-0.5, 0.2, 0, 2.3, red, 0.96, 1, 1.12).ball(-0.6, 0.6, 1.9, 1.05, red, 1, 0.9, 1.5).cyl(2, 0, 0, 1.55, 1.7, 1.5, '#fff4e0', 18, 0, 0, Math.PI / 2).torus(2.7, 0, 0, 1.55, 0.25, '#ffc42e', 0, Math.PI / 2).ball(-1.6, 1.3, -0.5, 0.5, '#ff9a8a', 0.6);
      return (glove = k.mesh());
    },
    gate(m) {
      const k = new Kit(), b = m.boxes[0];
      for (let i = -3; i <= 3; i++) { const z = (i / 3) * (b.hz - 0.5); k.rod([0, -b.hy + 0.9, z], [0, b.hy, z], 0.32, '#6b4a3a').add(new THREE.ConeGeometry(0.42, 1.2, 8), '#ffc42e', mat4(0, -b.hy + 0.5, z, Math.PI)); }
      for (const y of [-2, 0.4, 2.8]) k.box(0, y, 0, 0.7, 0.6, b.hz * 2, '#8a6048');
      return k.mesh();
    },
    tail(m) {
      const k = new Kit(), L = course.cat.tail.len, n = 14;
      for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n, w = (t) => Math.sin(t * 7) * 0.35 * t; k.rod([w(u), 1.5, u * L], [w(v), 1.5 + (v > 0.9 ? 0.5 : 0), v * L], 1.15 - u * 0.25, i === n - 1 ? '#ffe0b8' : i % 3 === 2 ? '#b9622a' : '#e0883a', 1.15 - v * 0.25); }
      void m; return k.mesh();
    },
    train(m) { return train(course, m); },
  });
  return (time, tick) => { pose(time, tick); arm.scale.x = Math.max(0.3, J.x - glove.position.x - 1.5); };
}
function train(course) {
  const T = course.rail, g = new THREE.Group(), t = new Kit();
  const wheels = (q, c) => { for (const x of [-1.6, 1.6]) for (const z of [-0.62, 0, 0.62]) if (z || c.kind === 'engine') q.cyl(x, 0.95, z * c.hz, 0.9, 0.9, 0.5, '#2b2f3a', 16, 0, 0, Math.PI / 2).cyl(x * 1.16, 0.95, z * c.hz, 0.4, 0.4, 0.2, '#ffc42e', 10, 0, 0, Math.PI / 2); };
  course.train.cars.forEach((c, i) => {
    // +z is forwards for each vehicle, along the track.
    t.within(mat4(Math.sin(c.a) * T.r, 0, Math.cos(c.a) * T.r, 0, c.a + Math.PI / 2, 0), (q) => {
      wheels(q, c);
      if (c.kind === 'engine') {
        q.round(0, 1.6, 0, 3.6, 0.9, 6.4, 0.3, '#2b2f3a').cyl(0, 3.2, 1, 1.4, 1.4, 4, '#e0453a', 22, Math.PI / 2).cyl(0, 3.2, 3.05, 1.5, 1.5, 0.4, '#ffc42e', 22, Math.PI / 2).cyl(0, 3.2, 3.3, 1.1, 1.1, 0.2, '#2b2f3a', 22, Math.PI / 2);
        for (const z of [0, 1.7]) q.cyl(0, 3.2, z, 1.46, 1.46, 0.22, '#ffc42e', 22, Math.PI / 2);
        q.round(0, 3.7, -1.9, 3.5, 3.8, 2.6, 0.3, '#3a7ad0').round(0, 5.9, -1.9, 4.2, 0.6, 3.4, 0.28, '#ffc42e');
        for (const s of [-1, 1]) q.round(s * 1.74, 4.3, -1.9, 0.15, 1.4, 1.4, 0.05, '#cfe8ff').rod([s * 1.95, 0.95, -1.9], [s * 1.95, 0.95, 1.9], 0.16, '#dfe6f2');
        q.lathe(0, 4.4, 2, [[0.45, 0], [0.45, 1.2], [0.85, 1.9], [0.7, 2]], '#2b2f3a').ball(0, 4.7, 0.6, 0.62, '#ffc42e').slab([[-1.9, 0], [1.9, 0], [1.2, 1.3], [-1.2, 1.3]], 0.5, '#ffc42e', mat4(0, 0.4, 3.5, 0.3), { bevel: 0.1 });
      } else {
        const col = ['#ffc42e', '#3f9d5b', '#f07a2a'][i - 1];
        q.round(0, 1.5, 0, 3.4, 0.6, 5.2, 0.2, '#2b2f3a').round(0, 2.7, 0, 3.7, 1.9, 5, 0.3, col).box(0, 3.67, 0, 3, 0.05, 4.3, '#2b2f3a');
        for (let j = 0; j < 6; j++) q.ball((j % 2 ? 0.75 : -0.75), 3.8 + (j % 3) * 0.15, -1.6 + Math.floor(j / 2) * 1.6, 0.85, BRICKS[(i + j) % 5]);
        q.rod([0, 1.4, 2.5], [0, 1.4, 4.2], 0.18, '#8a8f98');
      }
    });
  });
  g.add(t.mesh());
  const e = course.train.cars[0], lamp = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8), glow('#fff3b0')); lamp.position.set(Math.sin(e.a + 0.15) * T.r, 3.2, Math.cos(e.a + 0.15) * T.r); g.add(lamp);
  const beam = new THREE.PointLight(0xfff0b0, 70, 24, 1.6); beam.position.set(Math.sin(e.a + 0.3) * T.r, 3, Math.cos(e.a + 0.3) * T.r); g.add(beam);
  return g;
}

export default function build(course) {
  const group = new THREE.Group();
  room(course, group);
  walls(course, group);
  cat(course, group);
  const parts = [toysInPlay(course, group), bed(course, group), railway(course, group), clutter(course, group), movingParts(course, group)];
  // Soft second lights keep the play mat and the quilt readable.
  for (const [x, y, z, k] of [[-34, 30, -20, 480], [30, 34, 122, 420]]) { const l = new THREE.PointLight(0xffd9a8, k, 110, 1.5); l.position.set(x, y, z); group.add(l); }
  return { group, update(time, tick) { const t = tick ?? time * 60; for (const p of parts) p(time, t); } };
}
