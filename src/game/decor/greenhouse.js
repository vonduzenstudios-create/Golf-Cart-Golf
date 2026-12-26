// Greenhouse scenery: glass and iron, brick beds, cacti, snapping flytraps, the irrigation valve, the potting staging
// and the prize pumpkins. Colliders and movement live in shared/courses/greenhouse.js; this only draws.
import * as THREE from 'three';
import { mat4 } from '../toon.js';
import { drawMovers } from '../adventure-decor-kit.js';
import { Kit, deckMat, dish, glow, sticker, words, byKind, arrows, puffs } from '../household-kit.js';
import { portalExit } from '../../../shared/portals.js';
import { gardenFence, house, farTrees, treeRing, leaf, hash } from '../yard-kit.js';

const INK = '#22242c', IRON = '#f1f6ee', BRICK = ['#b8583e', '#a84c36', '#c4684a', '#b05440'], CLAY = '#c8693f', SOIL = '#5a3d28', LEAF = ['#5fb04a', '#4f9c40', '#74c258', '#3f8a3a'], COPPER = '#d8854a';

// ------------------------------------------------------------------ the glasshouse and the garden outside
function glasshouse(course, group) {
  const R = course.room, k = new Kit(), W = R.x1 - R.x0, D = R.z1 - R.z0, xm = (R.x0 + R.x1) / 2, zm = (R.z0 + R.z1) / 2, eave = 46, ridge = 92;
  // A low brick wall, then iron glazing bars up to the ridge.
  for (const [x, z, w, d] of [[xm, R.z0 - 1.5, W + 6, 3], [xm, R.z1 + 1.5, W + 6, 3], [R.x0 - 1.5, zm, 3, D + 6], [R.x1 + 1.5, zm, 3, D + 6]]) {
    k.add(new THREE.BoxGeometry(w, 9, d, Math.max(1, Math.round(w / 5)), 5, Math.max(1, Math.round(d / 5))), (x1, y1, z1) => BRICK[Math.floor(hash(Math.floor((x1 + z1) / 5 + (Math.floor(y1 / 1.8) % 2) * 0.5), Math.floor(y1 / 1.8)) * 4)], mat4(x, 4.5, z)).round(x, 9.4, z, w + 1, 1, d + 1, 0.3, '#e4dccb');
  }
  for (let i = 0; i <= 12; i++) { const x = R.x0 + (i / 12) * W, top = eave + (ridge - eave) * (1 - Math.abs(i - 6) / 6); for (const z of [R.z0, R.z1]) k.box(x, (9 + top) / 2, z, i % 3 ? 0.9 : 1.8, top - 9, i % 3 ? 0.9 : 1.8, IRON); }
  for (let i = 0; i <= 14; i++) {
    const z = R.z0 + (i / 14) * D, w = i % 2 ? 0.9 : 1.8, L = Math.hypot(W / 2, ridge - eave), a = Math.atan2(ridge - eave, W / 2);
    for (const s of [-1, 1]) { k.box(xm + s * (W / 2), (9 + eave) / 2, z, w, eave - 9, w, IRON).box(xm + s * (W / 4), (eave + ridge) / 2, z, L, w, w, IRON, 0, 0, -s * a); if (i % 2 === 0) k.rod([xm + s * W / 2, eave - 8, z], [xm + s * (W / 2 - 14), eave + 6, z], 0.5, IRON); }
    if (i % 4 === 0) k.box(xm, eave, z, W, 0.9, 0.9, IRON);
  }
  for (const y of [22, 34, eave]) { for (const z of [R.z0, R.z1]) k.box(xm, y, z, W, 1, 1, IRON); for (const x of [R.x0, R.x1]) k.box(x, y, zm, 1, 1, D, IRON); }
  k.box(xm, ridge, zm, 2, 2, D, IRON);
  for (const u of [0.33, 0.67]) for (const s of [-1, 1]) k.box(xm + s * (W / 2) * (1 - u), eave + (ridge - eave) * u, zm, 0.9, 0.9, D, IRON);
  // The door behind the tee.
  k.box(0, 25, R.z0 - 0.4, 34, 50, 1.2, '#4f8f7a').box(0, 30, R.z0 + 0.4, 28, 34, 0.4, '#bfe8dc').box(0, 30, R.z0 + 0.7, 1.2, 34, 0.6, '#4f8f7a').box(0, 30, R.z0 + 0.7, 28, 1.2, 0.6, '#4f8f7a').ball(12, 14, R.z0 + 1.6, 1.3, '#f0b93e');
  group.add(k.mesh({ outline: 0, shadow: false }));
  const glass = new THREE.MeshBasicMaterial({ color: '#e6fff6', transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false });
  for (const [w, h, x, y, z, ry] of [[W, eave - 9, xm, (9 + eave) / 2, R.z1, 0], [D, eave - 9, R.x0, (9 + eave) / 2, zm, Math.PI / 2], [D, eave - 9, R.x1, (9 + eave) / 2, zm, Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glass); m.position.set(x, y, z); m.rotation.y = ry; group.add(m); }

  const Y = { x0: R.x0 - 60, x1: R.x1 + 60, z0: R.z0 - 60, z1: R.z1 + 70 };
  gardenFence(group, Y);
  house(group, xm, Y.z0 - 90);
  farTrees(group, treeRing(Y, 10, 7, 50));
}

// ------------------------------------------------------------------ edges of the lane
function borders(course, group) {
  const k = new Kit();
  byKind(course, 'brick').forEach((d) => k.within(deckMat(d), (q) => {
    const L = d.hz * 2, n = Math.max(1, Math.round(L / 3.4));
    q.add(new THREE.BoxGeometry(d.hx * 2, d.hy * 2 - 0.5, L, 1, 3, n), (x, y, z) => BRICK[Math.floor(hash(Math.floor((z / L + 0.5) * n + (Math.floor(y / 0.85) & 1) * 0.5) + d.x, Math.floor(y / 0.85) + d.z) * 4)], mat4(0, -0.25, 0)).round(0, d.hy - 0.25, 0, d.hx * 2.25, 0.5, L + 0.3, 0.15, '#e4dccb');
  }));
  byKind(course, 'terracotta').forEach((d, i) => k.within(deckMat(d), (q) => { q.round(0, -0.2, 0, 1.1, d.hy * 2 - 0.5, d.hz * 2, 0.2, i % 2 ? CLAY : '#d4784c').cyl(0, d.hy - 0.35, 0, 0.75, 0.75, d.hz * 2 - 0.15, '#dc8558', 12, Math.PI / 2); }));
  byKind(course, 'slat').forEach((d) => k.within(deckMat(d), (q) => { const L = d.hz * 2, n = Math.max(1, Math.round(L / 4)); q.round(0, d.hy - 0.3, 0, 1.2, 0.5, L, 0.15, '#f1f6ee').round(0, 0, 0, 0.6, 0.6, L, 0.15, '#dfe8dc').round(0, -d.hy + 0.9, 0, 0.6, 0.6, L, 0.15, '#dfe8dc'); for (let j = 0; j <= n; j++) q.round(0, 0, -d.hz + 0.4 + (j / n) * (L - 0.8), 0.9, d.hy * 2, 0.7, 0.12, '#f1f6ee'); }));
  byKind(course, 'chute').forEach((d) => k.within(deckMat(d), (q) => q.round(0, 0, 0, d.hx * 2, d.hy * 2, d.hz * 2, 0.35, '#5fa8b8').rod([0, d.hy, -d.hz], [0, d.hy, d.hz], 0.55, '#8fd0dc')));
  // Corner boards: a slatted trellis with sweet peas.
  byKind(course, 'trellis').forEach((d, i) => k.within(deckMat(d), (q) => {
    const L = d.hz * 2, n = Math.round(L / 3);
    q.box(0, 0, 0, d.hx * 1.2, d.hy * 2, L, '#d9a05c').round(0, d.hy + 0.1, 0, d.hx * 2.1, 0.6, L + 0.6, 0.2, '#f1f6ee');
    for (let j = 0; j < n; j++) for (const s of [-1, 1]) q.box(d.hx * 0.75, 0, -d.hz + (j + 0.5) * (L / n), 0.25, 4, 0.4, '#f1f6ee', s * 0.75).box(-d.hx * 0.75, 0, -d.hz + (j + 0.5) * (L / n), 0.25, 4, 0.4, '#f1f6ee', s * 0.75);
    for (let j = 0; j < 22; j++) { const z = -d.hz + hash(j, i) * L; q.ball((hash(i, j) - 0.5) * 2, d.hy + 0.6 + hash(j, 3) * 0.8, z, 0.6 + hash(j, 5) * 0.4, j % 3 ? LEAF[j % 4] : ['#ff8ac0', '#c890ff', '#ffffff'][j % 9 / 3 | 0], 0.8); }
  }));
  for (const s of [-1, 1]) { const S = course.stage, z = course.fan.z + s * course.fan.half; k.cyl(S.x0 - 0.2, S.h + 1.9, z, 0.9, 0.9, 4, '#f2b632', 14); for (const y of [0.9, 2.6]) k.cyl(S.x0 - 0.2, S.h + y, z, 0.94, 0.94, 0.8, INK, 14); }
  group.add(k.mesh());
}

function cactus(k, c) {
  const G = ['#4fa860', '#5fb84e', '#3f9a6a'][c.v], rib = (x, y, z) => (Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 24) & 1 ? G : '#8fd884'), r = c.r;
  k.within(mat4(c.x, 0, c.z, 0, c.x, 0), (q) => {
    q.cyl(0, 0.06, 0, r + 0.7, r + 1, 0.2, '#e8cf9a', 24);
    if (c.v === 1) { q.add(new THREE.SphereGeometry(r * 1.12, 24, 14), rib, mat4(0, 2.4, 0, 0, 0, 0, 1, 1.35, 1)).add(new THREE.SphereGeometry(r * 0.8, 24, 12), rib, mat4(0.3, 5.5, 0, 0, 0, 0, 1, 1.1, 1)).ball(0.3, 7, 0, 0.7, '#ff5a8a', 0.7); }
    else {
      q.add(new THREE.CapsuleGeometry(r * 0.94, 5.4, 6, 24), rib, mat4(0, 3.4, 0));
      for (const [s, y] of c.v ? [[1, 3.4]] : [[1, 3.2], [-1, 4.4]]) { q.tube([[s * r * 0.7, y, 0], [s * (r + 1.2), y + 0.1, 0], [s * (r + 1.7), y + 1, 0], [s * (r + 1.7), y + 2.6, 0]], 0.62, G, 10, 10).ball(s * (r + 1.7), y + 2.7, 0, 0.64, G); }
      for (let i = 0; i < 5; i++) { const a = i * 1.26; leaf(q, mat4(Math.cos(a) * 0.3, 6.9, Math.sin(a) * 0.3, 0, -a, 0.7), 1.3, 0.7, c.v ? '#ffd23f' : '#ff7ab0', { droop: 0 }); }
    }
    for (let i = 0; i < 34; i++) { const a = i * 2.4, y = 0.9 + (i / 34) * 5.2, b = c.v === 1 ? r * 1.1 * Math.sqrt(Math.max(0.05, 1 - ((y - 2.4) / 3.1) ** 2)) : r * 0.94; if (c.v === 1 && y > 4) continue; q.add(new THREE.ConeGeometry(0.07, 0.6, 4), '#fff8dc', mat4(Math.cos(a) * (b + 0.2), y, Math.sin(a) * (b + 0.2), 0, -a, -Math.PI / 2)); }
  });
}

function pot(k, x, y, z, r, color = CLAY) { k.lathe(x, y, z, [[0, 0], [r * 0.7, 0], [r * 0.92, r * 1.3], [r * 1.08, r * 1.3], [r * 1.08, r * 1.7], [r * 0.9, r * 1.7], [r * 0.86, r * 1.5]], color).cyl(x, y + r * 1.5, z, r * 0.88, r * 0.88, 0.3, SOIL); }

// ------------------------------------------------------------------ seed beds and crops
function crop(q, kind, x, y, z, i) {
  const tall = 4.2 + hash(i, z) * 1.2;
  q.rod([x, y, z], [x, y + tall + 0.8, z], 0.1, '#d8b36a').tube([[x, y, z], [x + 0.25, y + tall * 0.5, z + 0.1], [x, y + tall, z]], 0.16, LEAF[1], 7, 6);
  for (let j = 0; j < 7; j++) leaf(q, mat4(x, y + 1 + j * (tall / 8), z, 0, j * 2.4 + i, 0.35), 2.1 - j * 0.13, 1.15, LEAF[(i + j) % 3], { notch: kind === 'tomato' ? 0.3 : 0, droop: 0.5 });
  for (let j = 0; j < 3; j++) {
    const a = j * 2.1 + i, fx = x + Math.cos(a) * 0.85, fz = z + Math.sin(a) * 0.85, fy = y + 1.7 + j * 0.85;
    if (kind === 'tomato') q.ball(fx, fy, fz, 0.55, j === 2 ? '#ffa23a' : '#e8402f', 0.9).ball(fx, fy + 0.48, fz, 0.2, LEAF[3], 0.4);
    else if (kind === 'pepper') q.lathe(fx, fy - 0.5, fz, [[0, 0], [0.34, 0.15], [0.52, 0.8], [0.42, 1.15], [0, 1.1]], ['#ffc42e', '#e8402f', '#7ed04e'][j], 10).cyl(fx, fy + 0.75, fz, 0.08, 0.1, 0.4, LEAF[3], 6);
    else q.lathe(fx, fy - 1.1, fz, [[0, 0], [0.42, 0.15], [0.56, 0.7], [0.36, 1.4], [0, 1.6]], '#6a3f8f', 10).ball(fx, fy + 0.45, fz, 0.32, LEAF[3], 0.5);
  }
}
function seedBeds(course, group) {
  const k = new Kit(), NAME = { tomato: ['TOMATO', '#e8402f'], pepper: ['PEPPER', '#f0a81e'], aubergine: ['AUBERGINE', '#6a3f8f'] };
  byKind(course, 'bed').forEach((d, b) => k.within(deckMat(d), (q) => {
    const L = d.hx * 2, n = Math.max(1, Math.floor(L / 2.9)), top = -d.hy + 2.7;
    for (const s of [-1, 1]) q.round(0, -d.hy + 0.75, s * (d.hz - 0.25), L, 1.4, 0.5, 0.12, '#c48a52').round(0, -d.hy + 2.15, s * (d.hz - 0.25), L, 1.3, 0.5, 0.12, '#d49a60').round(s * (d.hx - 0.3), -d.hy + 1.6, 0, 0.7, 3.4, d.hz * 2 + 0.1, 0.15, '#9a6638');
    q.box(0, top - 0.35, 0, L - 0.8, 0.5, d.hz * 2 - 0.6, SOIL);
    for (let i = 0; i < n; i++) crop(q, d.crop, (i - (n - 1) / 2) * (L / n) * 0.96, top - 0.1, 0, i + b * 10);
  }));
  group.add(k.mesh());
  // Plant labels facing the way the ball comes, and an arrow of white pebbles on the winning line.
  for (const b of course.beds) { const [t, c] = NAME[b.crop], x = b.runs[0][1] - 4.4; sticker(group, 5.4, 1.5, mat4(x, 1.5, b.z - 1.48, 0, Math.PI, 0), (g, w, h) => { g.fillStyle = '#fff8e6'; g.fillRect(0, 0, w, h); words(g, t, w / 2, h * 0.54, h * 0.62, c); }); }
  const p = new Kit(); for (let i = 0; i < 24; i++) { const u = i / 23, x = 54.5 + u * 43, z = 108 + u * 59.5; if (course.beds.some((b) => Math.abs(b.z - z) < 1.8)) continue; p.ball(x + (hash(i, 1) - 0.5) * 0.7, 0.05, z, 0.42 + hash(i, 2) * 0.16, i % 3 ? '#f4efe2' : '#dcd3c2', 0.4); }
  group.add(p.mesh({ outline: 0.03 }));
}

// ------------------------------------------------------------------ the irrigation valve
function valve(course, group) {
  const V = course.valve, k = new Kit(), y = 3.2, tank = '#4f8fa8';
  for (const s of [-1, 1]) { const z = V.z + s * 8.2; k.cyl(74.8, 3.7, z, 3.4, 3.4, 7.4, tank, 26).lathe(74.8, 7.3, z, [[3.6, 0], [3.4, 0.6], [1.8, 1.5], [0, 1.7]], '#5fa0ba').cyl(74.8, 1.4, z, 3.5, 3.5, 0.4, '#3d7288', 26).cyl(74.8, 6, z, 3.5, 3.5, 0.4, '#3d7288', 26); k.cyl(73.6, 2.6, V.z + s * 4.1, 1.7, 1.7, 5.4, '#3d7288', 14); }
  k.box(76.6, 3.7, V.z, 2, 7.4, 26, '#3d7288').cyl(73.4, y, V.z, 3, 3, 0.4, '#101a20', 30, 0, 0, Math.PI / 2).torus(73, y, V.z, 3.2, 0.62, COPPER, 0, Math.PI / 2);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; k.ball(72.5, y + Math.sin(a) * 3.2, V.z + Math.cos(a) * 3.2, 0.24, '#f0b070'); }
  // Copper pipes run to each outlet.
  k.tube([[77, 7, 86], [90, 26, 90], [124, 26, 108], [132, 26, 110], [132, course.stage.h + 11.6, 106]], 1.2, COPPER, 40, 12).tube([[77, 7, 90], [84, 22, 104], [104, 22, 176], [126, 22, 180], [130, 12, 175]], 1.2, COPPER, 40, 12).tube([[77, 7, 92], [66, 26, 106], [10, 26, 106], [-18, 27, 80], [-18, 27, 22], [-8, 25, 9], [0, 14, 8]], 1.2, COPPER, 50, 12);
  for (const o of course.outlets) k.within(mat4(o.x, o.y, o.z, 0, o.yaw, 0), (q) => { q.torus(0, 12.4, -1.4, 1.5, 0.4, '#f0b070', 1.2).cyl(0, 0.06, 1, 2.8, 2.8, 0.1, '#5a8aa0', 28); });
  group.add(k.mesh());
  // Three lamps over the mouth: the lit one is where the water, and the ball, goes now.
  const COL = { up: '#5fe06a', on: '#ffd23f', back: '#ff5a4a' }, TXT = { up: 'UP TOP', on: 'PAST BEDS', back: 'BACK' };
  const lamps = course.outlets.map((o, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12), glow(COL[o.sign])); m.position.set(72.8, 8.7, V.z + (i - 1) * 5.4); group.add(m); sticker(group, 4.8, 1.5, mat4(73.2, 10.9, V.z + (i - 1) * 5.4, 0, -Math.PI / 2, 0), (g, w, h) => { g.fillStyle = '#fff8e6'; g.fillRect(0, 0, w, h); words(g, TXT[o.sign], w / 2, h * 0.54, h * 0.56, '#2f3a40'); }); return { m, o, on: new THREE.Color(COL[o.sign]), off: new THREE.Color(COL[o.sign]).multiplyScalar(0.22) }; });
  const wk = new Kit(); wk.torus(0, 0, 0, 2.1, 0.34, '#e8402f', 0, Math.PI / 2).ball(0, 0, 0, 0.6, '#e8402f'); for (let i = 0; i < 3; i++) { const a = (i / 3) * 6.283; wk.rod([0, 0, 0], [0, Math.sin(a) * 2, Math.cos(a) * 2], 0.24, '#c8342a'); }
  const wheel = wk.mesh(); wheel.position.set(72.6, 14.2, V.z); group.add(wheel);
  const post = new Kit(); post.cyl(73.6, 11, V.z, 0.7, 0.7, 7, COPPER, 12); group.add(post.mesh());
  return (time, tick) => {
    const to = portalExit(course.portals[0], tick), n = ((tick / 60) / V.period) % 3, f = n % 1;
    for (const l of lamps) l.m.material.color.copy(l.o === to && (f < 0.72 || Math.floor(f * 24) & 1) ? l.on : l.off);
    wheel.rotation.x = (Math.floor(n) + Math.min(1, f * 5)) * 2.094;
  };
}

// ------------------------------------------------------------------ staging, fan and chute
function staging(course, group) {
  const S = course.stage, R = course.ramp, C = course.chute, F = course.fan, k = new Kit(), side = (x, y, z) => BRICK[Math.floor(hash(Math.floor((x + z) / 3 + (Math.floor(y / 1.2) & 1) * 0.5), Math.floor(y / 1.2)) * 4)];
  // Brick piers with shelves of pots under the bench.
  k.add(new THREE.BoxGeometry(S.x1 - S.x0 + 5, S.h - 0.5, S.z1 - S.z0 + 5, 10, 7, 30), side, mat4((S.x0 + S.x1) / 2, S.h / 2 - 0.35, (S.z0 + S.z1) / 2));
  for (let i = 0; i < 6; i++) { const z = 48 + i * 10.6; k.box(S.x0 - 2.6, 3.6, z, 0.5, 6, 7.4, '#3a2a22').round(S.x0 - 3.4, 3.8, z, 2.2, 0.4, 7.8, 0.1, '#d9a05c'); for (let j = 0; j < 3; j++) pot(k, S.x0 - 3.6, j === 1 ? 4 : 0.05, z - 2.3 + j * 2.3, 0.9, [CLAY, '#d4784c', '#b85c38'][(i + j) % 3]); }
  // The ramp's stringers.
  for (const x of [R.x0 - 1.6, R.x1 + 1.6]) k.add(new THREE.ExtrudeGeometry(new THREE.Shape([[R.z0 - 1, 0], [R.z1 - 1, 0], [R.z0 - 1, S.h - 0.2]].map(([a, b]) => new THREE.Vector2(a, b))), { depth: 1, bevelEnabled: false }), '#d9a05c', mat4(x + 0.5, 0, 0, 0, -Math.PI / 2, 0));
  for (let i = 0; i < 7; i++) { const z = R.z0 + 4 + i * 6; k.round((R.x0 + R.x1) / 2, course.heightAt(132, z) + 0.05, z, R.x1 - R.x0 - 0.5, 0.2, 0.6, 0.08, '#a87a46', 0, Math.atan2(S.h, R.z1 - R.z0 - 2)); }
  for (const z of [C.z0 - 1.2, C.z1 + 1.2]) { const y = (x) => course.heightAt(x, 30); k.add(new THREE.ExtrudeGeometry(new THREE.Shape([[C.x0, -0.2], [C.x1, -0.2], ...[1, 0.75, 0.5, 0.25, 0].map((u) => [C.x0 + u * (C.x1 - C.x0), y(C.x0 + u * (C.x1 - C.x0)) - 0.2])].map(([a, b]) => new THREE.Vector2(a, b))), { depth: 1, bevelEnabled: false }), '#4f94a4', mat4(0, 0, z - 0.5)); }
  // Sills where one floor meets the next.
  k.round(C.x0 + 0.4, 0.06, 30, 1.8, 0.3, C.z1 - C.z0, 0.14, '#8fd0dc').round(C.x1, S.h + 0.04, 30, 1.6, 0.3, C.z1 - C.z0, 0.14, '#8fd0dc').round(62, 0.05, 100, 26, 0.3, 2.6, 0.14, '#c48a52').round(100, 0.05, 166, 2.4, 0.3, 26, 0.14, '#c48a52').round(132, 0.1, 153.5, 26, 0.3, 2.2, 0.14, '#c48a52');
  // The fan in the end wall, in its cage.
  k.within(mat4(F.x + 1.6, S.h + 8, F.z, 0, -Math.PI / 2, 0), (q) => {
    q.torus(0, 0, 0, 7.4, 0.8, '#5f7480', 0).cyl(0, 0, -2.2, 7.4, 7.4, 0.6, '#39464e', 36, Math.PI / 2); for (const r of [2.4, 4.8]) q.torus(0, 0, 1, r, 0.16, '#cfd8dc', 0); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; q.rod([0, 0, 1.1], [Math.cos(a) * 7.3, Math.sin(a) * 7.3, 0.6], 0.14, '#cfd8dc'); } q.round(0, -8.4, 0, 6, 1.8, 3, 0.3, '#5f7480');
  });
  group.add(k.mesh());
  const b = new Kit(); for (let i = 0; i < 4; i++) b.within(mat4(0, 0, 0, 0, 0, (i * Math.PI) / 2), (q) => q.within(mat4(0, 3.6, 0, 0, 0.5, 0), (p) => p.round(0, 0, 0, 3, 6, 0.4, 0.2, '#ffc42e'))); b.ball(0, 0, 0, 1.2, '#e8402f');
  const blades = new THREE.Group(), turn = b.mesh(); blades.add(turn); blades.position.set(F.x + 1.8, S.h + 8, F.z); blades.rotation.y = -Math.PI / 2; group.add(blades);
  // Streaks of air, only while it blows. Hazard stripes mark the open edge.
  const lines = Array.from({ length: 14 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.1, 0.16), glow('#ffffff', { transparent: true, opacity: 0.6, depthWrite: false })); group.add(m); return { m, i }; });
  const h = new Kit(); for (let i = 0; i < 10; i++) h.box(S.x0 + 0.5, S.h + 0.06, F.z - F.half + 1 + i * 2, 1.2, 0.12, 2, i % 2 ? INK : '#f2b632'); group.add(h.mesh({ outline: 0 }));
  const run = arrows(course, { x0: C.x0, x1: C.x1, z0: C.z0, z1: C.z1, x: -1, z: 0 }, '#6cb4c4', '#e8fbff', { size: 1.5, step: 7, lift: 0.2 }); group.add(run.group);
  let spin = 0, last = 0;
  return (time, tick) => {
    run.update(time);
    const on = course.fanOn(tick); spin += Math.min(0.1, Math.max(0, time - last)) * (on ? 16 : 2); last = time; turn.rotation.z = spin;
    for (const { m, i } of lines) { const u = (time * 1.3 + hash(i, 4)) % 1; m.visible = on; m.position.set(F.x - 1 - u * 28, S.h + 1 + hash(i, 5) * 6, F.z + (hash(i, 6) - 0.5) * F.half * 1.7); m.material.opacity = 0.6 * Math.sin(u * Math.PI); }
  };
}

// ------------------------------------------------------------------ the show bench and the jungle
function show(course, group) {
  const S = course.show, k = new Kit(), h = course.hole, y = 0;
  const OR = ['#ff8a2e', '#f27a1e'];
  group.add(dish(S.x, S.z, S.r - 1.4, S.r + 0.4, () => 0, (r) => (r > S.r - 0.6 ? '#b87048' : '#7ec85c'), 3));
  for (const p of course.pumpkins) {
    for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2; k.add(new THREE.SphereGeometry(p.r * 0.56, 12, 12), OR[i & 1], mat4(p.x + Math.cos(a) * p.r * 0.5, y + p.r * 0.72, p.z + Math.sin(a) * p.r * 0.5, 0, 0, 0, 1, 1.32, 1)); }
    k.tube([[p.x, p.r * 1.35, p.z], [p.x + 0.3, p.r * 1.7, p.z], [p.x + p.r * 0.35, p.r * 1.9, p.z + 0.4]], p.r * 0.12, '#5f8a3a', 8, 8);
    for (let i = 0; i < 3; i++) leaf(k, mat4(p.x, p.r * 1.42, p.z, 0, i * 2.2 + p.v, 0.1), p.r * 1.1, p.r * 0.9, LEAF[i], { notch: 0.2, droop: 0.4 });
  }
  // First, second and third.
  const ROS = ['#3a7ad8', '#e8402f', '#ffc42e'];
  course.pumpkins.forEach((p, i) => {
    const a = Math.atan2(h.x - p.x, h.z - p.z);
    k.within(mat4(p.x + Math.sin(a) * p.r * 1.03, p.r * 0.95, p.z + Math.cos(a) * p.r * 1.03, 0, a, 0), (q) => { for (let j = 0; j < 12; j++) { const t = (j / 12) * 6.283; q.ball(Math.cos(t) * 0.8, Math.sin(t) * 0.8, 0, 0.36, ROS[i], 1, 0.4); } q.cyl(0, 0, 0.12, 0.7, 0.7, 0.3, '#fff8e6', 18, Math.PI / 2).slab([[-0.7, 0], [-0.1, 0], [-0.3, -2.2], [-0.7, -1.9], [-1.1, -2.2]], 0.1, ROS[i], mat4(), { bevel: 0.02 }).slab([[0.7, 0], [0.1, 0], [0.3, -2.2], [0.7, -1.9], [1.1, -2.2]], 0.1, ROS[i], mat4(), { bevel: 0.02 }); });
    sticker(group, 1, 1, mat4(p.x + Math.sin(a) * (p.r * 1.03 + 0.3), p.r * 0.95, p.z + Math.cos(a) * (p.r * 1.03 + 0.3), 0, a, 0), (c, w) => { c.fillStyle = '#fff8e6'; c.fillRect(0, 0, w, w); words(c, String(i + 1), w / 2, w * 0.54, w * 0.8, ROS[i]); }, 64);
  });
  group.add(k.mesh());

  const j = new Kit();
  const jungle = (x, z, r, n, L, W, c, notch) => { pot(j, x, 0, z, r, c); for (let i = 0; i < n; i++) { const a = i * 2.4, t = 0.5 + (i % 3) * 0.28, top = [x + Math.cos(a) * r * 0.6, r * 1.6 + 4 + (i % 4) * 2.6, z + Math.sin(a) * r * 0.6]; j.tube([[x, r * 1.5, z], [x + Math.cos(a) * r * 0.2, r * 1.6 + 2, z + Math.sin(a) * r * 0.2], top], 0.28, LEAF[3], 8, 6); leaf(j, mat4(...top, 0, -a, t), L, W, LEAF[i % 4], { notch, droop: 0.55, rib: '#a8dc8a' }); } };
  const M = course.monstera, P = course.palm, T = course.citrus, B = course.barrel;
  jungle(M.x, M.z, M.r, 13, 9, 7, '#e8e0d0', 0.4); jungle(P.x, P.z, P.r, 15, 13, 3, '#4f8fa8', 0.25); jungle(-20, 24, 4, 11, 8, 6, CLAY, 0.4); jungle(-20, 112, 4.4, 13, 11, 3, '#d4784c', 0.2); jungle(30, 160, 4.4, 12, 9, 6.6, '#4f8f7a', 0.35); jungle(154, 90, 4, 12, 9, 3, CLAY, 0.2); jungle(100, 4, 4.4, 12, 10, 7, '#e8e0d0', 0.4); jungle(30, -8, 4, 12, 9, 3, '#d4784c', 0.2);
  // An orange tree and a water butt.
  pot(j, T.x, 0, T.z, T.r, CLAY); j.cyl(T.x, 12, T.z, 0.8, 1.1, 9, '#8a6242');
  for (const [x, yy, z, r] of [[0, 19, 0, 6], [4, 16.5, 2, 4], [-4, 17, -2, 4.2], [0, 17, 4, 4]]) j.add(new THREE.IcosahedronGeometry(r, 2), LEAF[(x + 8) % 4], mat4(T.x + x, yy, T.z + z)); for (let i = 0; i < 16; i++) { const a = i * 2.4, v = 14.5 + (i % 5) * 1.8, r = 6.2 - Math.abs(v - 18) * 0.35; j.ball(T.x + Math.cos(a) * r, v, T.z + Math.sin(a) * r, 0.85, '#ff9a2e'); }
  j.lathe(B.x, 0, B.z, [[0, 0], [5.8, 0], [6.8, 5], [6.8, 8], [5.8, 13], [5.3, 13], [5.3, 12]], '#9a6638').cyl(B.x, 12, B.z, 5.4, 5.4, 0.3, '#5cb8d4'); for (const [v, r] of [[2, 6.3], [6.5, 6.95], [11, 6.3]]) j.torus(B.x, v, B.z, r, 0.3, '#5f6a72');
  // Hanging baskets along the ridge.
  for (const [x, z] of [[30, 30], [30, 120], [100, 120], [100, 40], [65, 180]]) { j.rod([x, 58, z], [x, 34, z], 0.16, INK).lathe(x, 28, z, [[0, 0], [2.6, 0.8], [3.8, 3], [4, 3.6]], '#8a5e38').ball(x, 32, z, 3.8, LEAF[0], 0.6); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 3 + (i % 3) * 0.7; j.tube([[x + Math.cos(a) * 3, 32, z + Math.sin(a) * 3], [x + Math.cos(a) * (r + 1.4), 30, z + Math.sin(a) * (r + 1.4)], [x + Math.cos(a) * (r + 1.5), 25 - (i % 4), z + Math.sin(a) * (r + 1.5)]], 0.22, LEAF[i % 4], 8, 5).ball(x + Math.cos(a) * r, 32.6, z + Math.sin(a) * r, 0.9, ['#ff7ab0', '#c890ff', '#ffd23f'][i % 3], 0.8); } }
  group.add(j.mesh());
}

export default function build(course) {
  const group = new THREE.Group();
  glasshouse(course, group);
  borders(course, group);
  const c = new Kit(); for (const p of course.cacti) cactus(c, p); group.add(c.mesh());
  seedBeds(course, group);
  show(course, group);
  const parts = [valve(course, group), staging(course, group)], jaws = [];

  // Each flytrap: a spiky pair of jaws on a stem that stretches back to its pot by the wall.
  const stems = new Kit();
  for (const t of course.traps) pot(stems, t.x, 0, t.z - t.dir * 2.6, 3, '#d4784c');
  group.add(stems.mesh());
  const pose = drawMovers(course, group, {
    trap(m) {
      const g = new THREE.Group(), head = new THREE.Group();
      const half = (eyes) => {
        const k = new Kit(), r = 2.7;
        k.add(new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#6cc04a', mat4(0, 0, 0, 0, 0, 0, 1, 0.75, 1)).cyl(0, 0.02, 0, r * 0.93, r * 0.93, 0.12, '#e8405a', 26);
        for (let i = 0; i < 13; i++) { const a = -0.35 + (i / 12) * (Math.PI + 0.7); k.add(new THREE.ConeGeometry(0.2, 1.5, 7), '#fff4d0', mat4(Math.cos(a) * r * 0.96, -0.55, Math.sin(a) * r * 0.96, Math.PI)); }
        if (eyes) for (const e of [-1, 1]) k.ball(e * 1.05, 1.7, 0.9, 0.62, '#ffffff').ball(e * 1.1, 1.85, 1.38, 0.3, INK);
        for (let i = 0; i < 6; i++) k.ball(Math.cos(i * 2.4) * 1.9, 1.15, Math.sin(i * 2.4) * 1.9 - 0.4, 0.3, '#a8e078', 0.6);
        const o = new THREE.Group(), mesh = k.mesh(); mesh.position.z = 2; o.add(mesh); o.position.z = -2; return o;
      };
      const top = half(true), low = half(false); low.rotation.z = Math.PI;
      head.add(top, low); head.position.y = 2.6; head.rotation.y = m.dir > 0 ? 0 : Math.PI; g.add(head);
      const s = new Kit(); s.cyl(0, 0, 0.5, 0.55, 0.75, 1, '#5fae42', 12, Math.PI / 2); const stem = s.mesh({ outline: 0.05 }); group.add(stem);
      const lf = new Kit(); for (let i = 0; i < 5; i++) leaf(lf, mat4(m.x, 4.6, m.home - m.dir * 2.6, 0, i * 1.26, 0.2), 4.5, 1.7, LEAF[i % 4], { droop: 0.4 }); group.add(lf.mesh());
      jaws.push({ g, top, low, stem, m });
      return g;
    },
    pot(m) { const k = new Kit(); k.within(mat4(0, 1.9, 0, Math.PI / 2, 0, 0), (q) => q.lathe(0, -2.5, 0, [[0, 0], [1.35, 0], [1.6, 3.6], [1.95, 3.6], [1.95, 5], [1.6, 5], [1.5, 4.2], [0, 4.2]], m.offset ? '#d4784c' : CLAY).torus(0, 1.8, 0, 1.68, 0.14, '#fff4e0')); return k.mesh(); },
  });
  const steam = puffs({ n: 14, x: 60, y: 6, z: 90, spread: 60, rise: 34, size: 5, color: '#f4fff4', opacity: 0.12, speed: 0.05 }); group.add(steam.group);
  return { group, update(time, tick) {
    const t = tick ?? time * 60;
    pose(time, tick); steam.update(time);
    for (const p of parts) p(time, t);
    for (const { g, top, low, stem, m } of jaws) {
      const out = Math.abs(g.position.z - m.home) / Math.abs(m.slide.z), a = out > 0.97 ? 0.08 : 0.75 - out * 0.15 + Math.sin(time * 3 + m.x) * 0.06;
      top.rotation.x = -a; low.rotation.x = -a * 0.5;
      const z0 = m.home - m.dir * 2.6, z1 = g.position.z - m.dir * 2;
      stem.position.set(m.x, 3.4, z0); stem.lookAt(m.x, 2.7, z1); stem.scale.z = Math.max(0.2, Math.hypot(z1 - z0, 0.7));
    }
  } };
}
