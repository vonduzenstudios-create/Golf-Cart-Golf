// Living Room scenery: rug and book-lined lanes, the chessboard, grandfather clock, piano and record player, round a
// lit fire. Colliders and everything's movement live in shared/courses/livingroom.js; this only draws.
import * as THREE from 'three';
import { DT } from '../../../shared/constants.js';
import { mat4, toonMat } from '../toon.js';
import { drawMovers, flames } from '../adventure-decor-kit.js';
import { Kit, deckMat, roomWall, sticker, words, glow, windowPane, byKind, arrows } from '../household-kit.js';

const WOOD = '#6b3a26', DARK = '#4a2519', PALE = '#b9784a', BRASS = '#f0b94a', IVORY = '#fbf6e8', INK = '#24202a';
const SPINES = ['#b5444c', '#2f6f73', '#e0a94a', '#4a5a8c', '#6f8a4a', '#8a4a6a', '#c9693f'];
const LIGHT = ['#f6e6c4', '#d9b98a'], BLACK = ['#4a2c26', '#e0a94a']; // the two sides' chessmen

// ------------------------------------------------------------------ the room
function room(course, group) {
  const R = course.room, k = new Kit(), H = 110, paper = (u) => (u & 1 ? '#2f6a6c' : '#377678');
  for (const [face, at, a, b] of [['+x', R.x0, R.z0, R.z1], ['-x', R.x1, R.z0, R.z1], ['+z', R.z0, R.x0, R.x1], ['-z', R.z1, R.x0, R.x1]]) {
    roomWall(k, face, at, a, b, 28, H, 8, paper);
    roomWall(k, face, at, a, b, 0, 28, 14, (u) => (u & 1 ? '#efe2cc' : '#e6d6bb'));
  }
  const xm = (R.x0 + R.x1) / 2, zm = (R.z0 + R.z1) / 2, W = R.x1 - R.x0, L = R.z1 - R.z0;
  for (const [x, z, w, d] of [[R.x0 + 0.5, zm, 1, L], [R.x1 - 0.5, zm, 1, L], [xm, R.z0 + 0.5, W, 1], [xm, R.z1 - 0.5, W, 1]]) k.box(x, 3.5, z, w + 0.6, 7, d + 0.6, '#f7ecd8').box(x, 28.4, z, w + 1, 2, d + 1, '#f7ecd8');

  // The fireplace, straight ahead of the tee.
  const z = R.z1, stone = (x, y) => ['#c9bcae', '#bdae9f', '#d3c8bb'][(Math.floor(y / 6) * 5 + Math.floor((x + (Math.floor(y / 6) & 1) * 6 + 300) / 12) * 3) % 3];
  for (const s of [-1, 1]) k.add(new THREE.BoxGeometry(24, 48, 18, 4, 8, 1), stone, mat4(s * 40, 24, z - 9));
  k.add(new THREE.BoxGeometry(56, 14, 18, 8, 3, 1), stone, mat4(0, 41, z - 9)).box(0, 17, z - 1, 58, 34, 1.4, '#3a2a2a').box(0, 0.5, z - 12, 108, 1.6, 26, '#8d7f76');
  k.round(0, 50, z - 11, 116, 4, 26, 1, WOOD).round(0, 47, z - 10, 110, 3, 22, 0.8, DARK);
  k.add(new THREE.BoxGeometry(62, 58, 12, 8, 9, 1), stone, mat4(0, 81, z - 6));
  for (const s of [-1, 1]) k.rod([s * 12, 2.6, z - 15], [s * 12, 2.6, z - 4], 0.8, INK).rod([s * 12, 1, z - 15], [s * 12, 8, z - 15], 0.9, INK).ball(s * 12, 9, z - 15, 1.6, BRASS);
  k.rod([-15, 5.2, z - 11], [15, 5.2, z - 11], 2.4, '#7a4a30').rod([-12, 5.2, z - 6], [13, 5.2, z - 6], 2.4, '#6b3f28').rod([-11, 9, z - 9], [11, 8.6, z - 7], 2.2, '#8a5434');
  // On the mantelpiece: a ship in a bottle, a golf trophy, candles and photographs.
  k.lathe(0, 52, z - 11, [[0, 0], [4, 0], [4, 1.4], [1, 2.6], [0.9, 6], [4.6, 9], [5.4, 15], [4.8, 15], [0, 10]], BRASS).ball(0, 68.4, z - 11, 2.2, IVORY);
  for (const s of [-1, 1]) k.torus(s * 5, 63, z - 11, 2.4, 0.45, BRASS, 0).lathe(s * 22, 52, z - 11, [[0, 0], [3.4, 0], [3, 1], [0.8, 2], [0.8, 7], [2, 8]], BRASS).cyl(s * 22, 64, z - 11, 1.2, 1.2, 8, IVORY);
  for (const [x, w, h, c] of [[-38, 11, 13, '#8fb7c9'], [36, 13, 10, '#e0a94a'], [49, 8, 11, '#b5444c']]) k.round(x, 52 + h / 2, z - 10, w, h, 1.4, 0.4, BRASS, 0, 0.12).box(x, 52 + h / 2, z - 10.9, w - 2.4, h - 2.4, 0.4, c, 0.12);

  // A tall bookcase on the right-hand wall as you tee off, and a window full of evening beside it.
  const B = { x: R.x0 + 8, z: 100, w: 92 };
  for (const s of [-1, 1]) k.box(B.x, 42, B.z + (s * B.w) / 2, 16, 84, 2.4, WOOD);
  k.box(R.x0 + 1, 42, B.z, 1.4, 84, B.w, DARK);
  for (let r = 0; r < 5; r++) {
    k.box(B.x, 1.4 + r * 20.6, B.z, 16.4, 2, B.w, WOOD);
    if (r < 4) for (let i = 0, q = B.z - B.w / 2 + 3; q < B.z + B.w / 2 - 7; i++) { const w = 2.8 + ((i * 5 + r * 3) % 4), h = 12 + ((i * 7 + r) % 5); k.round(B.x + 1, 2.4 + r * 20.6 + h / 2, q + w / 2, 11, h, w - 0.25, 0.3, SPINES[(i * 3 + r) % 7]).box(B.x + 6.6, 2.4 + r * 20.6 + h * 0.75, q + w / 2, 0.15, 1, w - 0.6, BRASS); q += w + (i % 7 === 6 ? 6 : 0); }
  }
  windowPane(k, group, R.x0 + 0.3, 62, -14, 62, 52, Math.PI / 2, '#f2935c');
  k.rod([R.x0 + 4, 94, -56], [R.x0 + 4, 94, 28], 1, BRASS);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.cyl(R.x0 + 3.4 + (i % 2) * 1.2, 48, -14 + s * (31 + i * 2.7), 1.7, 2.4, 92, i % 2 ? '#b5444c' : '#a03842', 10);
  // Paintings over the far wall and the piano.
  for (const [m, w, h] of [[mat4(66, 66, R.z0 + 1.4), 62, 36], [mat4(R.x1 - 1.4, 80, 60, 0, -Math.PI / 2, 0), 56, 34]]) {
    k.within(m, (q) => q.round(0, 0, -0.4, w + 6, h + 6, 2, 0.8, BRASS));
    sticker(group, w, h, m.clone().multiply(mat4(0, 0, 0.8)), (c, a, b) => {
      const g = c.createLinearGradient(0, 0, 0, b); g.addColorStop(0, '#f7c98a'); g.addColorStop(0.5, '#f2e2b6'); c.fillStyle = g; c.fillRect(0, 0, a, b);
      c.fillStyle = '#fff4d0'; c.beginPath(); c.arc(a * 0.7, b * 0.32, b * 0.12, 0, 7); c.fill();
      for (const [y, col, f] of [[0.55, '#8fae8a', 1.2], [0.68, '#6f9a5a', 2], [0.82, '#4f7f46', 1]]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, b); for (let i = 0; i <= 20; i++) c.lineTo((i / 20) * a, b * (y + Math.sin(i * 0.3 * f + f) * 0.06)); c.lineTo(a, b); c.fill(); }
      c.strokeStyle = '#5a3426'; c.lineWidth = 4; c.beginPath(); c.moveTo(a * 0.34, b * 0.84); c.lineTo(a * 0.34, b * 0.5); c.stroke(); c.fillStyle = '#c8402e'; c.beginPath(); c.moveTo(a * 0.34, b * 0.5); c.lineTo(a * 0.44, b * 0.56); c.lineTo(a * 0.34, b * 0.62); c.fill();
    }, 384);
  }
  group.add(k.mesh({ outline: 0.05, shadow: false }));

  const fire = flames([-9, -3, 3, 9].map((x, i) => [x, 8, z - 9 + (i % 2) * 2, 7 + (i % 2) * 2]));
  group.add(fire.mesh);
  const glowLight = new THREE.PointLight(0xff9040, 1000, 170, 1.5); glowLight.position.set(0, 20, z - 26); group.add(glowLight);
  return (time) => { fire.update(time); glowLight.intensity = 1000 + Math.sin(time * 9) * 80 + Math.sin(time * 5.3) * 70; };
}

// ------------------------------------------------------------------ furniture off the lanes
function furniture(course, group) {
  const T = course.things, k = new Kit();
  // A button-backed armchair with a cushion and a throw.
  k.within(mat4(T.chair.x, 0, T.chair.z, 0, 0.25, 0), (q) => {
    const c = '#6f8a4a', d = '#5f7a3e';
    q.round(0, 11, 0, 40, 12, 38, 3, d).round(0, 19, 3, 27, 8, 32, 3, c).round(0, 33, -16, 34, 40, 9, 4, c, 0, -0.12);
    for (const s of [-1, 1]) { q.round(s * 18, 18, 1, 9, 22, 37, 4, c).cyl(s * 18, 27, 1, 5.4, 5.4, 37, c, 22, Math.PI / 2); for (const e of [-1, 1]) q.cyl(s * 16, 2.6, e * 14, 1.7, 1.1, 5.4, DARK); }
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) q.ball((i - 1) * 9, 30 + j * 8, -11.2 - j * 1, 0.8, d);
    q.round(3, 28, -8, 16, 15, 6, 2.8, '#e0a94a', 0.2, -0.3);
    for (let i = 0; i < 6; i++) q.box(18, 32.6, -8 + i * 3, 11.4, 0.7, 3, i % 2 ? '#b5444c' : IVORY).box(23.4, 25, -8 + i * 3, 0.7, 15, 3, i % 2 ? '#b5444c' : IVORY);
  });
  // A round side table with a pot of tea and a plate of biscuits.
  const t = T.table;
  k.lathe(t.x, 0, t.z, [[9, 0], [8, 1.6], [2.4, 3], [1.8, 9], [3, 15], [t.r, 15.6], [t.r + 0.6, 16.4], [t.r, 17.2], [0, 17.2]], WOOD);
  k.lathe(t.x - 5, 17.2, t.z + 2, [[0, 0], [4, 0], [6.6, 3.6], [6, 7.4], [3, 9], [0, 9.2]], '#4a5a8c').ball(t.x - 5, 27, t.z + 2, 1.1, BRASS).torus(t.x - 11.6, 22, t.z + 2, 2.7, 0.7, '#4a5a8c', 0).tube([[t.x + 1, 20, t.z + 2], [t.x + 4, 22, t.z + 2], [t.x + 5.4, 26, t.z + 2]], 0.9, '#4a5a8c');
  k.lathe(t.x + 10, 17.2, t.z - 7, [[0, 0], [3, 0], [5.4, 1], [5.4, 1.4], [0, 0.8]], IVORY);
  for (let i = 0; i < 5; i++) k.cyl(t.x + 10 + Math.cos(i * 1.4) * 2, 18.6 + i * 0.35, t.z - 7 + Math.sin(i * 1.4) * 2, 1.9, 1.9, 0.7, i % 2 ? '#d9a05a' : '#6b3a26', 16);
  // The dog, asleep in front of the piano.
  const d = T.dog, fur = '#c98d50', pale = '#f3dcb4';
  k.torus(d.x, 1.2, d.z, 17, 2.4, '#4a5a8c').cyl(d.x, 0.6, d.z, 17, 17, 1, '#7a8ab8');
  k.within(mat4(d.x, 1, d.z, 0, 0.5, 0), (q) => {
    q.ball(0, 5, 0, 6.6, fur, 0.86, 0.95, 1.6).ball(-8, 4.6, 1, 5.4, fur, 0.9, 1.1).ball(7.6, 6, 2, 4.6, fur, 1, 1);
    q.ball(11.4, 5.4, 4.6, 4.2, fur, 0.95).ball(13.6, 3.8, 7.6, 2.6, pale, 0.8, 1.15).ball(14.3, 4.5, 10.2, 0.9, INK, 0.8);
    for (const s of [-1, 1]) q.ball(11.4 + s * 3.7, 5.8, 3.8 - s * 1.2, 1.5, '#8a5a30', 1.9, 1.3).rod([8 + s * 2.4, 1.6, 5], [11 + s * 2.6, 1.4, 11.6], 1.4, pale).tube([[11.9 + s * 1.7 - 0.7, 6.8, 8.3], [11.9 + s * 1.7, 6.3, 8.6], [11.9 + s * 1.7 + 0.7, 6.8, 8.3]], 0.18, INK, 6);
    q.tube([[-12.4, 4, 0], [-16, 3, 4], [-14, 2, 9], [-9, 1.6, 10.4]], 1.2, fur, 16).torus(8.8, 5.8, 3.2, 4.2, 0.6, '#b5444c', 0.2, 1);
  });
  // Knitting in a basket, and a standard lamp behind the tee.
  const b = T.basket;
  for (let i = 0; i < 6; i++) k.torus(b.x, 1.4 + i * 1.7, b.z, 8 + i * 0.35, 1, i % 2 ? '#d3a06c' : '#c08a54');
  for (const [x, y, z, r, c] of [[-3, 12, -2, 4.4, '#b5444c'], [4, 12, -1, 4, '#2f6f73'], [0, 12, 4, 4.2, '#e0a94a']]) { k.ball(b.x + x, y, b.z + z, r, c); for (let i = 0; i < 3; i++) k.torus(b.x + x, y, b.z + z, r, 0.25, IVORY, i * 1.1, i * 0.7); }
  k.rod([b.x - 9, 9, b.z - 4], [b.x + 7, 23, b.z + 3], 0.4, BRASS).rod([b.x + 8, 9, b.z - 5], [b.x - 5, 23, b.z + 4], 0.4, BRASS).ball(b.x + 7, 23, b.z + 3, 0.9, IVORY).ball(b.x - 5, 23, b.z + 4, 0.9, IVORY);
  const l = T.lamp;
  k.lathe(l.x, 0, l.z, [[0, 0], [l.r, 0], [l.r, 1.4], [1.4, 3], [1, 5], [1, 62]], BRASS);
  group.add(k.mesh());
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(8, 14, 18, 32, 1, true), glow('#ffdf9c', { side: THREE.DoubleSide })); shade.position.set(l.x, 66, l.z); group.add(shade);
  const light = new THREE.PointLight(0xffc98a, 1500, 150, 1.5); light.position.set(l.x + 6, 56, l.z + 8); group.add(light);
}

// ------------------------------------------------------------------ lane walls, cards, chess
const PIPS = { heart(c, u) { c.beginPath(); c.moveTo(0, u); c.bezierCurveTo(-u * 1.7, -u * 0.2, -u * 0.7, -u * 1.3, 0, -u * 0.4); c.bezierCurveTo(u * 0.7, -u * 1.3, u * 1.7, -u * 0.2, 0, u); c.fill(); }, spade(c, u) { c.save(); c.scale(1, -1); PIPS.heart(c, u); c.restore(); c.beginPath(); c.moveTo(0, 0); c.lineTo(u * 0.5, u * 1.2); c.lineTo(-u * 0.5, u * 1.2); c.fill(); } };
function card(name, suit) {
  const col = suit === 'heart' ? '#c8302e' : INK;
  return (c, w, h) => {
    c.fillStyle = '#fffaf0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d9c9a8'; c.lineWidth = 5; c.strokeRect(3, 3, w - 6, h - 6);
    for (const f of [0, 1]) { c.save(); if (f) { c.translate(w, h); c.rotate(Math.PI); } words(c, name, w * 0.15, h * 0.11, w * 0.23, col); c.translate(w * 0.15, h * 0.24); c.fillStyle = col; PIPS[suit](c, w * 0.07); c.restore(); }
    c.save(); c.translate(w / 2, h / 2); c.fillStyle = col;
    if (name === 'A') PIPS[suit](c, w * 0.24);
    else {
      // A court card: a crowned head, mirrored top and bottom.
      for (const f of [0, 1]) { c.save(); if (f) c.rotate(Math.PI); c.fillStyle = suit === 'heart' ? '#c8302e' : '#2f4f8c'; c.beginPath(); c.moveTo(-w * 0.27, 0); c.lineTo(-w * 0.2, -h * 0.14); c.lineTo(w * 0.2, -h * 0.14); c.lineTo(w * 0.27, 0); c.fill(); c.fillStyle = '#f3cfa8'; c.beginPath(); c.arc(0, -h * 0.19, w * 0.12, 0, 7); c.fill(); c.fillStyle = '#e0a93a'; c.beginPath(); c.moveTo(-w * 0.15, -h * 0.25); for (const [x, y] of [[-0.17, -0.35], [-0.07, -0.29], [0, -0.37], [0.07, -0.29], [0.17, -0.35], [0.15, -0.25]]) c.lineTo(w * x, h * y); c.fill(); c.fillRect(-w * 0.04, -h * 0.14, w * 0.08, h * 0.14); c.fillStyle = INK; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * w * 0.045, -h * 0.195, w * 0.014, 0, 7); c.fill(); } if (name === 'K') { c.fillStyle = '#8a5a30'; c.beginPath(); c.arc(0, -h * 0.165, w * 0.09, 0, Math.PI); c.fill(); } c.restore(); }
    }
    c.restore();
  };
}
function lanes(course, group) {
  const k = new Kit();
  let n = 0;
  // Closed books lie end to end along the floor lanes.
  for (const d of byKind(course, 'book')) k.within(deckMat(d), (q) => {
    const L = d.hz * 2, m = Math.max(1, Math.round(L / 8)), len = L / m, H = d.hy * 2 - 0.6;
    for (let i = 0; i < m; i++) { const c = SPINES[(n++ * 3) % 7], z = -L / 2 + (i + 0.5) * len, h = H - (n % 3) * 0.12, y = d.hy - H + h / 2; q.round(0, y, z, d.hx * 2, h, len - 0.1, 0.22, c).box(0, y, z, d.hx * 2 + 0.02, h - 0.7, len - 0.7, '#f2e6c8'); for (const e of [-0.3, 0.3]) q.box(0, y + h / 2 + 0.01, z + e * len, d.hx * 1.8, 0.05, 0.28, BRASS); }
  });
  for (const d of byKind(course, 'bolster')) k.within(deckMat(d), (q) => { const L = d.hz * 2; q.cyl(0, -0.1, 0, 1.45, 1.45, L - 1, '#8a4a6a', 18, Math.PI / 2); for (const s of [-1, 1]) q.ball(0, -0.1, s * (L / 2 - 0.6), 1.45, '#e0a94a', 1, 0.5); });
  for (const d of byKind(course, 'slip')) k.within(deckMat(d), (q) => q.round(0, 0, 0, d.hx * 2, d.hy * 2, d.hz * 2, 0.4, DARK).box(0, d.hy, 0, d.hx * 0.6, 0.08, d.hz * 2 - 0.6, BRASS));
  for (const d of byKind(course, 'plinth')) k.within(deckMat(d), (q) => q.round(0, 0, 0, d.hx * 2, d.hy * 2, d.hz * 2, 0.4, PALE).box(0, d.hy, 0, d.hx * 0.7, 0.08, d.hz * 2 - 0.4, '#dfe3ea'));
  for (const d of byKind(course, 'cover')) k.within(deckMat(d), (q) => q.round(0, 0, 0, d.hx * 2, d.hy * 2, d.hz * 2, 0.3, '#2f6f73').box(0, d.hy, 0, d.hx * 1.1, 0.08, d.hz * 2, BRASS));
  // The game box and the piano's lid, each turning a corner.
  for (const d of byKind(course, 'gamebox')) {
    k.within(deckMat(d), (q) => q.round(0, 0, 0, d.hx * 2, d.hy * 2, d.hz * 2, 0.25, '#4a5a8c').box(0, d.hy - 1, 0, d.hx * 2 + 0.2, 0.3, d.hz * 2 + 0.1, '#e0a94a'));
    for (const s of [-1, 1]) sticker(group, d.hz * 1.7, 2, deckMat(d).multiply(mat4(s * (d.hx + 0.08), -0.3, 0, 0, (s * Math.PI) / 2, 0)), (c, w, h) => { c.fillStyle = '#4a5a8c'; c.fillRect(0, 0, w, h); words(c, 'CHESS & CADDIES', w / 2, h / 2, h * 0.86, '#ffe9b0'); }, 512);
  }
  for (const d of byKind(course, 'lid')) k.within(deckMat(d), (q) => q.round(0, 0, 0, d.hx * 2, d.hy * 2, d.hz * 2, 0.5, WOOD).box(0, d.hy, 0, d.hx, 0.1, d.hz * 2 - 1, BRASS));

  // Playing cards standing up; the wide wall is a hand of three.
  const hands = [[['A', 'heart']], [['K', 'heart']], [['A', 'spade']], [['Q', 'heart'], ['K', 'spade'], ['Q', 'spade']]];
  course.cards.forEach((p, i) => {
    const w = (p.x1 - p.x0) / hands[i].length, narrow = w < 4;
    hands[i].forEach(([name, suit], j) => {
      const x = p.x0 + (j + 0.5) * w, H = narrow ? p.h : 11.4;
      if (narrow) { for (let q = 0; q < 6; q++) k.round(x, 0.75 + q * 1.5, p.z, w - (q % 2) * 0.2, 1.4, 4.4, 0.2, q % 2 ? '#fffaf0' : '#b5444c'); return; }
      k.round(x, H / 2, p.z, w - 0.15, H, p.d, 0.4, '#fffaf0');
      for (const s of [-1, 1]) sticker(group, w - 0.7, H - 0.7, mat4(x, H / 2, p.z + s * (p.d / 2 + 0.05), 0, s < 0 ? Math.PI : 0), s < 0 ? card(name, suit) : (c, a, b) => { c.fillStyle = '#b5444c'; c.fillRect(0, 0, a, b); c.strokeStyle = '#f3dcb4'; c.lineWidth = 6; c.strokeRect(12, 12, a - 24, b - 24); c.lineWidth = 3; for (let u = -b; u < a + b; u += 26) for (const e of [-1, 1]) { c.save(); c.beginPath(); c.rect(20, 20, a - 40, b - 40); c.clip(); c.beginPath(); c.moveTo(u, 0); c.lineTo(u + e * b, b); c.stroke(); c.restore(); } });
    });
  });
  // A frame round the chessboard, inlaid in the floor.
  const B = course.board;
  for (const s of [-1, 1]) k.box((B.x0 + B.x1) / 2, 0.05, s < 0 ? B.z0 + 0.4 : B.z1 - 0.4, B.x1 - B.x0, 0.08, 0.8, BRASS).box(s < 0 ? B.x0 + 0.4 : B.x1 - 0.4, 0.05, (B.z0 + B.z1) / 2, 0.8, 0.08, B.z1 - B.z0, BRASS);
  for (const p of course.pieces) k.within(mat4(p.x, 0, p.z), (q) => chessman(q, p.kind, p.side));
  // Loose marbles and the bank of taken pieces beside the board.
  const glass = ['#4fb0a8', '#e0643a', '#6a8fd8'];
  for (const m of course.marbles) k.ball(m.x, m.r, m.z, m.r, glass[m.v]).torus(m.x, m.r, m.z, m.r * 0.985, 0.16, '#ffffff', 0.5, m.v + 0.4);
  k.within(mat4(-42, 0, 112), (q) => chessman(q, 'rook', 0)).within(mat4(-46, 2.2, 126, Math.PI / 2, 0, 0.6), (q) => chessman(q, 'pawn', 1)).within(mat4(-40, 0, 142), (q) => chessman(q, 'pawn', 0)).within(mat4(-47, 0, 148), (q) => chessman(q, 'bishop', 1));
  group.add(k.mesh());
}
/** One turned chessman, about nine metres tall, standing at the origin. */
function chessman(q, kind, side) {
  const [c, trim] = side ? BLACK : LIGHT, foot = [[0, 0], [2.5, 0], [2.6, 0.7], [2.2, 1.2], [2.2, 1.7], [1.5, 2.4]];
  const top = {
    pawn: [[0.85, 4.6], [0.8, 5.4], [1.6, 5.7], [0.7, 6.2]], rook: [[1.35, 6], [1.9, 6.6], [2, 8.6], [1.3, 8.6], [1.3, 7.9], [0, 7.9]],
    bishop: [[0.9, 5.6], [1.7, 6], [0.9, 6.4], [1.5, 7.8], [0.9, 9.4], [0, 10.2]], queen: [[0.95, 6.6], [1.8, 7], [1.1, 7.5], [2.1, 10.2], [1.2, 9.9], [0, 10.6]],
    king: [[1, 6.8], [1.9, 7.2], [1.2, 7.7], [1.9, 10.2], [1.2, 10.7], [0, 10.9]], knight: [[1.8, 3], [0, 3.1]],
  }[kind];
  q.lathe(0, 0, 0, [...foot, ...top], (x, y) => (y < 0.7 || (y > 1.2 && y < 1.7) ? trim : c), 20);
  if (kind === 'pawn') q.ball(0, 7.3, 0, 1.5, c);
  if (kind === 'rook') for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; q.box(Math.sin(a) * 1.65, 9, Math.cos(a) * 1.65, 1, 1, 0.7, c, 0, a); }
  if (kind === 'bishop') q.ball(0, 10.5, 0, 0.55, trim).box(0.5, 8.6, 0, 0.3, 1.8, 2.4, trim, 0, 0, -0.5);
  if (kind === 'queen') { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; q.ball(Math.sin(a) * 1.95, 10.4, Math.cos(a) * 1.95, 0.4, trim); } q.ball(0, 11, 0, 0.7, trim); }
  if (kind === 'king') q.box(0, 12, 0, 0.6, 2.4, 0.6, trim).box(0, 12.2, 0, 1.8, 0.6, 0.6, trim);
  if (kind === 'knight') q.slab([[-1.5, 0], [1.7, 0], [1.4, 2.4], [2, 4.6], [1.2, 6.4], [0.2, 7.2], [-0.2, 6.5], [-2.4, 4.9], [-2.5, 3.8], [-1.6, 3.6], [-0.5, 4.1], [-1.4, 2]], 1.8, c, mat4(0, 2.8, 0, 0, Math.PI / 2, 0), { bevel: 0.35 }).ball(0.9, 8.4, 0.5, 0.3, trim).ball(-0.9, 8.4, 0.5, 0.3, trim);
}

// ------------------------------------------------------------------ the clock
function clock(course, group) {
  const C = course.clock, k = new Kit(), y0 = 15.5, W = 23;
  for (const d of byKind(course, 'clock')) k.round(d.x, (y0 + 0.5) / 2, d.z, C.d, y0 + 0.5, d.hz * 2, 0.4, WOOD).round(d.x, 1.3, d.z, C.d + 1.4, 2.6, d.hz * 2 + 0.4, 0.4, DARK).box(d.x, 8.5, d.z, C.d + 0.3, 9, d.hz * 2 - 1.6, PALE);
  // The trunk stands on those two feet, with the dial above facing up and down the hall.
  k.round(C.x, y0 + 9, C.z, C.d, 18, W - 3, 0.5, WOOD).round(C.x, y0 + 0.6, C.z, C.d + 1.6, 2, W, 0.6, DARK).round(C.x, y0 + 18.6, C.z, C.d + 2, 2, W, 0.6, DARK).round(C.x, y0 + 31, C.z, C.d + 0.6, 24, W, 0.6, WOOD).round(C.x, y0 + 43.6, C.z, C.d + 2.6, 2, W + 2, 0.7, DARK);
  k.slab([[-W / 2 - 0.6, 0], [W / 2 + 0.6, 0], [W / 2 - 1, 3.4], [4.6, 6.4], [3.4, 9], [0, 10.4], [-3.4, 9], [-4.6, 6.4], [-W / 2 + 1, 3.4]], C.d, WOOD, mat4(C.x, y0 + 44, C.z, 0, Math.PI / 2, 0), { bevel: 0.4 });
  for (const e of [-1, 0, 1]) k.lathe(C.x, e ? y0 + 46.6 : y0 + 54, C.z + e * (W / 2 - 1.6), [[0.9, 0], [1.7, 1.6], [0.5, 3.4], [0, 5]], BRASS);
  for (const s of [-1, 1]) {
    k.torus(C.x + s * (C.d / 2 + 0.4), y0 + 31, C.z, 9.6, 0.7, BRASS, 0, Math.PI / 2);
    sticker(group, 19, 19, mat4(C.x + s * (C.d / 2 + 0.42), y0 + 31, C.z, 0, (s * Math.PI) / 2, 0), (c, w) => {
      c.clearRect(0, 0, w, w); c.fillStyle = '#fbf2da'; c.beginPath(); c.arc(w / 2, w / 2, w * 0.497, 0, 7); c.fill(); c.fillStyle = WOOD; for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { c.beginPath(); c.moveTo(x * w, y * w); c.arc(x * w, y * w, w * 0.2, 0, 7); c.fill(); }
      ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { const a = (i / 12) * Math.PI * 2; words(c, t, w / 2 + Math.sin(a) * w * 0.39, w / 2 - Math.cos(a) * w * 0.39, w * 0.09, INK); });
    }, 384);
    for (const e of [-1, 1]) k.cyl(C.x + s * (C.d / 2 + 0.3), y0 + 9.4, C.z + e * (W / 2 - 2.4), 0.8, 0.8, 16, BRASS, 12);
    k.round(C.x + s * (C.d / 2 + 0.1), y0 + 9.4, C.z, 0.5, 12, W - 9, 0.2, DARK);
  }
  group.add(k.mesh());
  const hands = [];
  for (const s of [-1, 1]) for (const [L, w, rate] of [[5, 0.9, 1 / 12], [8, 0.6, 1]]) {
    const h = new Kit(); h.slab([[-w / 2, -1.2], [w / 2, -1.2], [w * 0.7, L * 0.6], [0, L], [-w * 0.7, L * 0.6]], 0.3, INK, mat4(), { bevel: 0.05 });
    const m = h.mesh({ outline: 0 }), pivot = new THREE.Group(); pivot.position.set(C.x + s * (C.d / 2 + 0.8), y0 + 31, C.z); pivot.rotation.y = (s * Math.PI) / 2; pivot.add(m); group.add(pivot); hands.push({ m, rate });
  }
  return (time) => { for (const { m, rate } of hands) m.rotation.z = -(4.2 + time * 0.05) * rate - (rate < 1 ? 1.4 : 0); };
}

// ------------------------------------------------------------------ the piano
function piano(course, group) {
  const K = course.keys, C = course.corner, R = course.ramp, up = course.up, k = new Kit(), len = C.z1 - K.z0, zm = (C.z1 + K.z0) / 2, back = K.x1 + 3;
  // Key bed, front panel and legs hide the raised ground; the case stands behind the keys.
  k.round(K.x0 - 1.2, up - 1.8, (K.z0 + R.z0) / 2 - 1, 2.8, 4.4, R.z0 - K.z0, 0.7, WOOD).box(K.x0 - 0.3, (up - 4) / 2, (K.z0 + R.z0) / 2 - 1, 1, up - 4, R.z0 - K.z0, DARK);
  k.box((K.x0 + 200) / 2, up / 2 - 0.3, C.z1 + 1.2, 200 - K.x0, up + 1, 2, WOOD).round(K.x0 - 1.6, 4.5, K.z0 + 3, 4.6, 9, 4.6, 0.8, WOOD).round(K.x0 - 1.6, 4.5, R.z0 - 5, 4.6, 9, 4.6, 0.8, WOOD);
  k.round((back + 196) / 2, 24, zm, 196 - back, 48, len + 4, 1.2, WOOD).round((back + 196) / 2 - 1, 49, zm, 198 - back, 2.4, len + 8, 1, DARK).round(back - 0.6, up + 6.6, zm, 1.6, 12, len, 0.5, DARK);
  for (const z of [K.z0 + 26, zm, C.z1 - 26]) k.round(back - 0.4, 37, z, 1.4, 17, 44, 0.6, PALE).round(back - 1, 37, z, 1, 12, 38, 0.4, WOOD);
  k.round(back - 3, 27, zm, 6, 1.4, 60, 0.5, DARK);
  // On top: a plant, a bust and a pair of photographs.
  k.lathe(172, 50, 10, [[0, 0], [4, 0], [5.4, 8], [6, 8], [6, 9.4], [0, 9]], '#4a5a8c');
  for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 4 + (i % 3) * 3; k.tube([[172, 59, 10], [172 + Math.cos(a) * r * 0.6, 68 + (i % 4) * 2, 10 + Math.sin(a) * r * 0.6], [172 + Math.cos(a) * r * 1.5, 65 + (i % 3) * 3, 10 + Math.sin(a) * r * 1.5]], 0.9, i % 2 ? '#5f8f4a' : '#76a85a', 8); }
  k.lathe(174, 50, 116, [[0, 0], [5, 0], [5, 2], [2.4, 3.4], [2.4, 5], [5.6, 8], [5, 11], [2, 12.4], [2, 14]], '#efe6d6').ball(174, 68, 116, 4.4, '#efe6d6', 1.15).ball(170, 67.4, 116, 1, '#efe6d6', 1.4).ball(175.6, 70, 116, 4.8, '#dcd0bc');
  group.add(k.mesh());

  // Ivories, one instance a key, so the run of notes can light them.
  const n = K.n, white = new THREE.InstancedMesh(new THREE.BoxGeometry(K.x1 - K.x0, 0.5, K.pitch - 0.22), toonMat('#ffffff', { emissive: '#4a463c' }), n), col = new THREE.Color();
  for (let i = 0; i < n; i++) white.setMatrixAt(i, mat4((K.x0 + K.x1) / 2, up - 0.13, K.z1 - (i + 0.5) * K.pitch)), white.setColorAt(i, col.set(IVORY));
  white.receiveShadow = true; group.add(white);
  const b = new Kit();
  b.box((K.x0 + K.x1) / 2, up + 0.02, (K.z0 + K.z1) / 2, K.x1 - K.x0, 0.05, K.z1 - K.z0, '#2c2228');
  for (const z of K.blacks) b.round((K.black + K.x1) / 2, up + 1.6, z, K.x1 - K.black, 3.4, 2.5, 0.45, INK).box((K.black + K.x1) / 2 + 0.4, up + 3.32, z, K.x1 - K.black - 2.4, 0.04, 1.4, '#4a4452');
  // The metronome and a candle in its stick, both standing on the keys.
  const M = course.metro, c = course.candle;
  b.add(new THREE.CylinderGeometry(1.5, 4.1, 10.6, 4), PALE, mat4(M.x, up + 5.8, M.z, 0, Math.PI / 4, 0)).round(M.x, up + 0.5, M.z, 6, 1, 6, 0.3, DARK).box(M.x - 1.8, up + 5.8, M.z, 0.1, 8, 1.4, IVORY, 0, 0, -0.2).ball(M.x, up + 11.4, M.z, 0.7, BRASS);
  b.lathe(c.x, up, c.z, [[0, 0], [2.3, 0], [2.5, 0.7], [0.9, 1.4], [0.9, 2.6], [1.5, 3]], BRASS).lathe(c.x, up + 3, c.z, [[0, 0], [1.1, 0], [1.1, 5.4], [0.7, 6], [0, 5.7]], IVORY).ball(c.x + 1, up + 7.4, c.z + 0.3, 0.4, IVORY, 2.4);
  group.add(b.mesh());
  const rod = new Kit(); rod.rod([0, 0, 0], [0, 10, 0], 0.22, '#dfe3ea').add(new THREE.CylinderGeometry(0.7, 1.1, 1.5, 4), BRASS, mat4(0, 7, 0));
  const arm = rod.mesh({ outline: 0.03 }); arm.position.set(M.x - 3, up + 1.8, M.z); arm.rotation.order = 'YXZ'; group.add(arm);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 10), glow('#ffd27a')); flame.position.set(c.x, up + 10, c.z); group.add(flame);

  // Sheet music up the ramp.
  const slope = Math.atan2(up, R.x1 - 2 - R.x0), L = Math.hypot(up, R.x1 - 2 - R.x0), xm = (R.x0 + R.x1 - 2) / 2, zc = (R.z0 + R.z1) / 2;
  sticker(group, R.z1 - R.z0, L, mat4(xm, up / 2 + 0.1, zc).multiply(new THREE.Matrix4().makeRotationZ(slope)).multiply(mat4(0, 0, 0, 0, Math.PI / 2, 0)).multiply(mat4(0, 0, 0, -Math.PI / 2)), (q, w, h) => {
    q.fillStyle = '#fbf4e0'; q.fillRect(0, 0, w, h); q.strokeStyle = '#6a5a4a'; q.lineWidth = 2;
    words(q, 'FAIRWAY RAG', w / 2, h * 0.05, w * 0.08, INK);
    for (let s = 0; s < 6; s++) { const y = h * (0.12 + s * 0.147); for (let i = 0; i < 5; i++) { q.beginPath(); q.moveTo(w * 0.05, y + i * h * 0.014); q.lineTo(w * 0.95, y + i * h * 0.014); q.stroke(); } q.fillStyle = INK; for (let i = 0; i < 9; i++) { const nx = w * (0.13 + i * 0.09), ny = y + ((i * 5 + s * 3) % 7) * h * 0.009; q.beginPath(); q.ellipse(nx, ny, w * 0.018, h * 0.007, -0.4, 0, 7); q.fill(); q.fillRect(nx + w * 0.013, ny - h * 0.05, 3, h * 0.05); if (i % 3 === 0) q.fillRect(nx + w * 0.013, ny - h * 0.05, w * 0.09, 5); } }
  }, 512);
  const run = arrows(course, course.notes, '#e0a94a', '#fff2b0', { step: 6, lift: 0.3 }); group.add(run.group);
  return (time, tick) => {
    for (let i = 0; i < n; i++) white.setColorAt(i, col.set(course.inRun(K.z1 - (i + 0.5) * K.pitch, tick) ? ['#ffc23d', '#ff8f6b', '#7fd6c2'][i % 3] : IVORY));
    white.instanceColor.needsUpdate = true;
    arm.rotation.x = Math.sin(time * 4.2) * 0.5;
    flame.scale.set(1, 1.7 + Math.sin(time * 11) * 0.2, 1);
    run.update(time);
  };
}

// ------------------------------------------------------------------ the record player and the springy cushion
function recordPlayer(course, group) {
  const D = course.deck, R = course.record, A = course.arm, up = course.up, k = new Kit(), W = D.x1 - D.x0, L = D.z1 - D.z0, xm = (D.x0 + D.x1) / 2, zm = (D.z0 + D.z1) / 2;
  for (const s of [-1, 1]) k.box(xm + s * (W / 2 + 0.9), up / 2, zm, 2.6, up, L + 4, PALE).box(xm, up / 2, zm + s * (L / 2 + 0.9), W + 4, up, 2.6, PALE);
  for (const s of [-1, 1]) k.box(xm + s * (W / 2 + 2.3), up / 2 + 1, zm, 0.4, 3.4, L, '#2f2a34').box(xm, 1, zm + s * (L / 2 + 2.3), W, 2, 0.6, DARK);
  k.torus(R.x, up + 0.05, R.z, R.r + 0.5, 0.3, '#dfe3ea');
  k.lathe(A.x, up, A.z, [[0, 0], [4, 0], [4, 0.8], [2.4, 1.4], [2.4, 3], [0, 3.1]], '#dfe3ea');
  // Knobs, a slider and a stack of sleeves leaning at the back.
  for (const [x, z] of [[98, -96], [106, -96]]) k.cyl(x, up + 0.8, z, 2, 2.3, 1.6, '#dfe3ea').box(x, up + 1.7, z + 1, 0.3, 0.1, 1.6, '#c8402e');
  k.round(97, up + 0.15, -30, 3, 0.4, 14, 0.2, '#2f2a34').round(97, up + 0.6, -32, 2.6, 1, 2.4, 0.3, '#dfe3ea');
  ['#b5444c', '#2f6f73', '#e0a94a', '#4a5a8c'].forEach((c, i) => k.round(100 + i * 2.6, up + 12, D.z0 - 7 - i * 0.8, 28, 28, 0.8, 0.3, c, 0, -0.14 - i * 0.02));
  group.add(k.mesh());
  sticker(group, 26, 26, mat4(100, up + 12, D.z0 - 6.5, -0.14), (c, w) => { c.fillStyle = '#b5444c'; c.fillRect(0, 0, w, w); c.fillStyle = '#f2c46a'; c.beginPath(); c.arc(w / 2, w * 0.58, w * 0.3, 0, 7); c.fill(); words(c, 'THE BOGEYS', w / 2, w * 0.14, w * 0.13, '#fff4d8'); words(c, 'Greatest Drives', w / 2, w * 0.93, w * 0.08, '#fff4d8'); });

  // The record follows the dip at the cup and turns with the push the simulation gives a ball.
  const disc = new THREE.Group(), y = (r) => course.heightAt(R.x + r, R.z) + 0.1, rec = new Kit();
  const ring = (a, b, c, seg = 90) => rec.add(new THREE.LatheGeometry([new THREE.Vector2(b, y(b)), new THREE.Vector2(a, y(a))], seg), c);
  for (let r = R.label; r < R.r - 0.1; r += 1.05) ring(r, Math.min(R.r, r + 1.05), Math.round((r - R.label) / 1.05) % 6 === 5 ? '#3a3742' : Math.round((r - R.label) / 1.05) % 2 ? '#25232b' : '#2c2a33');
  disc.add(rec.mesh({ outline: 0, shadow: false }));
  const lab = new THREE.RingGeometry(0.01, R.label, 48, 8).rotateX(-Math.PI / 2), v = lab.attributes.position;
  for (let i = 0; i < v.count; i++) v.setY(i, y(Math.min(R.label - 0.01, Math.hypot(v.getX(i), v.getZ(i)))) + 0.03);
  const cv = document.createElement('canvas'); cv.width = cv.height = 384;
  { const c = cv.getContext('2d'), w = 384; c.fillStyle = '#e0643a'; c.fillRect(0, 0, w, w); c.fillStyle = '#f2c46a'; c.beginPath(); c.moveTo(w / 2, w / 2); c.arc(w / 2, w / 2, w, 0, Math.PI); c.fill(); words(c, 'HOLE IN ONE', w / 2, w * 0.24, w * 0.1, '#fff4d8'); words(c, '33 1/3', w / 2, w * 0.78, w * 0.1, '#8a2f1c'); }
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(lab, toonMat('#ffffff', { map })); face.receiveShadow = true; disc.add(face);
  // Two pale wedges of sheen make the turning easy to see.
  for (const s of [0, 1]) { const w = new THREE.Mesh(new THREE.RingGeometry(R.label + 0.5, R.r - 0.6, 16, 1, s * Math.PI, 0.32).rotateX(-Math.PI / 2), glow('#8f8ca0', { transparent: true, opacity: 0.35, depthWrite: false })); w.position.y = up + 0.2; disc.add(w); }
  disc.position.set(R.x, 0, R.z); group.add(disc);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 10), glow('#4fe07a')); lamp.position.set(114, up + 0.9, -96); group.add(lamp);

  // The cushion in the corner by the hall.
  const P = course.pads[0], c0 = new Kit(), g = new THREE.SphereGeometry(1, 30, 18), p = g.attributes.position, f = (t) => Math.sign(t) * Math.abs(t) ** 0.45;
  for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getZ(i); p.setXYZ(i, f(a) * 5.4, p.getY(i) * 1.5 * (1 - 0.35 * Math.exp(-(a * a + b * b) * 9)), f(b) * 5.4); }
  c0.add(g, (x, yy, z) => ((Math.floor((x + z + 40) / 2.6) & 1) ? '#e0643a' : '#f2c46a'), mat4(0, 0.4, 0)).ball(0, 1.5, 0, 0.7, IVORY, 0.6);
  for (const a of [-1, 1]) for (const b of [-1, 1]) c0.ball(a * 5.6, 0.6, b * 5.6, 0.7, '#b5444c');
  const cushion = c0.mesh(); cushion.position.set(P.x, 0, P.z); group.add(cushion);
  return (time, tick) => {
    const u = (tick * DT) / R.period, n = Math.floor(u);
    disc.rotation.y = (n * R.on + Math.min(u - n, R.on)) * R.period * 0.9;
    lamp.material.color.set(course.turning(tick) ? '#4fe07a' : '#ff5a3c');
    cushion.scale.y = 1 + Math.max(0, Math.sin(time * 4)) * 0.18;
  };
}

function movingParts(course, group) {
  const piece = (kind) => (m) => { const k = new Kit(); chessman(k, kind, course.slides.find((s) => s.id === m.id).side); return k.mesh(); };
  let marble;
  const pose = drawMovers(course, group, {
    rook: piece('rook'), bishop: piece('bishop'), queen: piece('queen'),
    marble() { const k = new Kit(), r = course.marble.r; k.ball(0, 0, 0, r, '#7fd6c2'); for (let i = 0; i < 3; i++) k.torus(0, 0, 0, r * 0.99, 0.28, ['#ffffff', '#2f6f73', '#ffc23d'][i], i * 1.05, 0.5); return (marble = k.mesh()); },
    pendulum() { const k = new Kit(), C = course.clock; k.rod([0, 0, 0], [0, -C.len + 2, 0], 0.35, BRASS).cyl(0, -C.len, 0, 3.1, 3.1, 1.3, BRASS, 32, 0, 0, Math.PI / 2).cyl(0, -C.len, 0, 2.1, 2.1, 1.6, '#ffd98a', 32, 0, 0, Math.PI / 2); return k.mesh(); },
    arm() { const k = new Kit(), L = course.arm.len; k.tube([[0, 3.4, -5], [0, 3.4, 0], [0.5, 3.2, L * 0.35], [-0.4, 2.6, L * 0.7], [0, 2, L - 3]], 0.55, '#dfe3ea', 30, 12).cyl(0, 3.4, -6, 1.5, 1.5, 3.4, '#8f93a0', 18, Math.PI / 2).round(0, 1.7, L - 2, 1.9, 1.3, 5, 0.3, '#c8402e').rod([0, 2.4, L - 2], [1.8, 3, L - 1], 0.18, '#dfe3ea').cyl(0, 2, 0, 1.6, 1.8, 3.4, '#8f93a0'); return k.mesh(); },
  });
  return (time, tick) => { pose(time, tick); marble.rotation.z = -marble.position.x / course.marble.r; };
}

export default function build(course) {
  const group = new THREE.Group();
  const parts = [room(course, group), clock(course, group), piano(course, group), recordPlayer(course, group), movingParts(course, group)];
  furniture(course, group);
  lanes(course, group);
  return { group, update(time, tick) { const t = tick ?? time * 60; for (const p of parts) p(time, t); } };
}
