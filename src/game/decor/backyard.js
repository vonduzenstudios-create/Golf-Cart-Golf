// Backyard scenery: fence and house, garden hose, sprinkler, paddling pool, mole holes, decking, slide, vegetable patch
// and picnic. Colliders and everything's movement live in shared/courses/backyard.js; this only draws.
import * as THREE from 'three';
import { mat4 } from '../toon.js';
import { drawMovers } from '../adventure-decor-kit.js';
import { Kit, deckMat, glow, dish, sticker, byKind } from '../household-kit.js';

const WOOD = '#c08a54', INK = '#22242c', EARTH = '#7a5230', LEAF = '#5fae46', BRASS = '#e8b84a';
const flowerColors = ['#ffd23f', '#ff7ab0', '#ff8a3d', '#ffffff', '#b07af0'];

// ------------------------------------------------------------------ the garden's edges and what is beyond them
function surroundings(course, group) {
  const Y = course.yard, k = new Kit(), H = 28, tones = ['#c08a54', '#b47e4a', '#c9945e', '#bb8650'];
  const picket = [[-3.6, -4], [3.6, -4], [3.6, H - 4], [0, H], [-3.6, H - 4]];
  let i = 0;
  const plank = (x, z, ry) => k.slab(picket, 1.2, tones[(i * 7 + (i >> 2)) % 4], mat4(x, (i++ % 3) * 0.35, z, 0, ry, 0), { bevel: 0.25 });
  for (let x = Y.x0 + 4; x < Y.x1; x += 8) { plank(x, Y.z0 - 1.4, 0); plank(x, Y.z1 + 1.4, 0); }
  for (let z = Y.z0 + 4; z < Y.z1; z += 8) { plank(Y.x0 - 1.4, z, Math.PI / 2); plank(Y.x1 + 1.4, z, Math.PI / 2); }
  const xm = (Y.x0 + Y.x1) / 2, zm = (Y.z0 + Y.z1) / 2;
  for (const y of [7, 19]) {
    for (const z of [Y.z0 - 0.4, Y.z1 + 0.4]) k.round(xm, y, z, Y.x1 - Y.x0, 2.2, 1, 0.3, '#a87444');
    for (const x of [Y.x0 - 0.4, Y.x1 + 0.4]) k.round(x, y, zm, 1, 2.2, Y.z1 - Y.z0, 0.3, '#a87444');
  }
  group.add(k.mesh({ outline: 0.08 }));

  // The house behind the tee and the neighbours' trees.
  const h = new Kit();
  h.cyl(xm, -9, zm, 720, 720, 8, '#6fa648', 24);
  h.box(xm, 50, -150, 210, 130, 60, '#f2dcc0').add(new THREE.CylinderGeometry(0, 150, 60, 4), '#a8503c', mat4(xm, 145, -150, 0, Math.PI / 4, 0, 1, 1, 0.5));
  for (const dx of [-74, 74]) for (const y of [36, 86]) {
    h.round(xm + dx, y, -119.5, 38, 32, 2, 0.6, '#ffffff').box(xm + dx, y, -118.4, 33, 27, 1, '#ffe08a').box(xm + dx, y, -117.8, 1.4, 27, 1, '#ffffff').box(xm + dx, y, -117.8, 33, 1.4, 1, '#ffffff');
    for (const s of [-1, 1]) h.round(xm + dx + s * 25, y, -119, 10, 32, 1.6, 0.6, '#4a8a84');
  }
  h.box(xm, 26, -119.5, 62, 58, 2, '#ffffff').box(xm - 15, 26, -118.4, 27, 52, 1, '#ffe08a').box(xm + 15, 26, -118.4, 27, 52, 1, '#ffe08a').box(xm, 92, -119, 26, 26, 2, '#ffffff').box(xm, 92, -118, 21, 21, 1, '#ffe08a').box(xm + 60, 172, -150, 16, 40, 16, '#b8604a');
  for (const [x, z, s] of [[-110, 0, 1.2], [-130, 110, 1.5], [-100, 220, 1.3], [-10, 284, 1.2], [70, 300, 1.5], [170, 290, 1.4], [262, 210, 1.5], [268, 90, 1.3], [255, -20, 1.4]]) {
    h.lathe(x, -6, z, [[11 * s, 0], [7 * s, 12 * s], [5.6 * s, 34 * s], [7 * s, 58 * s]], EARTH, 10);
    for (const [dx, dy, dz, r, c] of [[0, 78, 0, 27, '#6fae40'], [20, 62, 8, 21, '#5f9e38'], [-20, 64, -6, 22, '#66a63c'], [4, 60, -20, 18, '#5f9e38'], [-4, 60, 20, 18, '#78b848']]) h.add(new THREE.IcosahedronGeometry(r * s, 2), c, mat4(x + dx * s, dy * s, z + dz * s));
  }
  group.add(h.mesh({ outline: 0, shadow: false }));

  // The shed in the corner, with its door ajar.
  const S = course.shed, q = new Kit(), front = S.z - S.hz;
  q.box(S.x, S.h / 2 - 2, S.z, S.hx * 2, S.h + 4, S.hz * 2, '#8d6a86');
  for (let y = 1; y < S.h; y += 4) q.box(S.x, y, front - 0.2, S.hx * 2 + 0.6, 0.35, 0.4, '#775a72').box(S.x - S.hx - 0.2, y, S.z, 0.4, 0.35, S.hz * 2, '#775a72');
  for (const s of [-1, 1]) q.box(S.x, S.h + 7, S.z + s * 9.4, S.hx * 2 + 7, 1.8, 25, '#5d6670', s * 0.72).slab([[-S.hz, S.h], [S.hz, S.h], [0, S.h + 14.6]], 1.4, '#8d6a86', mat4(S.x + s * (S.hx - 0.8), 0, S.z, 0, Math.PI / 2, 0));
  q.round(S.x - 8, 13, front - 0.6, 17, 28, 1.2, 0.4, '#f4ead8').round(S.x - 8, 12.6, front - 1.2, 14, 26, 1, 0.3, '#4a8a84').ball(S.x - 13, 13, front - 2.2, 0.9, BRASS);
  for (const y of [6, 19]) q.round(S.x - 8, y, front - 1.9, 13, 1.6, 0.6, 0.2, '#3d746f');
  q.round(S.x + 11, 19, front - 0.6, 15, 13, 1.2, 0.4, '#f4ead8').box(S.x + 11, 19, front - 1.3, 12.4, 10.4, 0.3, '#a8d8e8').box(S.x + 11, 19, front - 1.6, 0.8, 10.4, 0.4, '#f4ead8').box(S.x + 11, 19, front - 1.6, 12.4, 0.8, 0.4, '#f4ead8');
  q.round(S.x + 11, 10.6, front - 2.4, 15, 3, 3.6, 0.4, WOOD);
  for (let j = 0; j < 6; j++) q.ball(S.x + 5.4 + j * 2.2, 12.8 + (j % 2) * 0.7, front - 2.6, 1.3, flowerColors[j % 5]).ball(S.x + 6 + j * 2, 12, front - 3, 1.2, LEAF);
  group.add(q.mesh({ outline: 0.08 }));
}

// ------------------------------------------------------------------ everything that marks out the lane
function borders(course, group) {
  const k = new Kit(), HOSE = '#2fae72';
  for (const d of byKind(course, 'hose')) k.within(deckMat(d), (q) => {
    const L = d.hz * 2;
    q.cyl(0, 0.2, 0, 1.2, 1.2, L, HOSE, 14, Math.PI / 2).ball(0, 0.2, d.hz, 1.2, HOSE);
    if (d.hz > 3) q.ball(0, 0.2, -d.hz, 1.2, HOSE);
    for (const a of [-0.8, 0.8]) q.box(Math.sin(a) * 1.18, 0.2 + Math.cos(a) * 1.18, 0, 0.42, 0.12, L, '#c8f07a', 0, 0, -a);
    if (d.hz > 7) for (const s of [-1, 1]) q.cyl(0, 0.2, s * (d.hz - 2.6), 1.45, 1.45, 1.6, BRASS, 18, Math.PI / 2).torus(0, 0.2, s * (d.hz - 1.6), 1.4, 0.2, '#c8923a', 0);
  });
  // Railway sleepers up the rockery and beside the steps.
  for (const [i, d] of byKind(course, 'sleeper').entries()) k.within(deckMat(d), (q) => q.round(0, 0, 0, d.hx * 2, d.hy * 2, d.hz * 2, 0.22, ['#8a6242', '#7d5738', '#94694a'][i % 3]).box(0, d.hy + 0.02, 0, d.hx * 1.2, 0.04, d.hz * 1.7, '#6b4a30'));
  for (const [i, d] of [...byKind(course, 'plank'), ...byKind(course, 'plankbank')].entries()) k.within(deckMat(d), (q) => {
    const L = d.hz * 2, n = Math.max(1, Math.round(L / 9)), bank = d.kind === 'plankbank', c = bank ? ['#e9a94f', '#f2b75f'] : ['#b98352', '#a87444'];
    for (const s of [-1, 1]) q.round(0, s * d.hy * 0.5, 0, d.hx * (s > 0 ? 1.7 : 1.9), d.hy - 0.06, L, 0.18, c[(i + (s > 0)) & 1]);
    for (let j = 0; j <= n; j++) { const z = -d.hz + 0.8 + (j / n) * (L - 1.6); q.round(0, 0.3, z, d.hx * 2.2, d.hy * 2 + 0.6, 1.1, 0.2, bank ? '#c9853a' : '#8a5e38'); }
  });
  // White railings round the decking.
  for (const d of byKind(course, 'deckrail')) k.within(deckMat(d), (q) => {
    const L = d.hz * 2, n = Math.max(1, Math.round(L / 2.6));
    q.round(0, d.hy - 0.3, 0, 1.4, 0.6, L, 0.2, '#fff8ec').round(0, -d.hy + 1, 0, 0.8, 0.5, L, 0.15, '#fff8ec');
    for (let j = 0; j <= n; j++) { const z = -d.hz + 0.5 + (j / n) * (L - 1), end = j === 0 || j === n; q.round(0, end ? 0.3 : 0, z, end ? 1.3 : 0.6, d.hy * 2 + (end ? 0.8 : -0.4), end ? 1.3 : 0.6, 0.15, '#fff8ec'); if (end) q.ball(0, d.hy + 1.1, z, 0.75, '#f2c14e'); }
  });
  // The slide's sides roll over like moulded plastic, with a red lip.
  for (const d of byKind(course, 'slide')) k.within(deckMat(d), (q) => q.round(0, 0, 0, d.hx * 2, d.hy * 2, d.hz * 2, 0.4, '#ffc42e').rod([0, d.hy, -d.hz], [0, d.hy, d.hz], 0.62, '#e8453a'));
  group.add(k.mesh());

  // Rocks tucked into the banks of the rockery.
  const r = new Kit();
  for (const s of [-1, 1]) for (const z of [131.5, 142, 152, 161]) {
    const x = s < 0 ? 67 : 103, w = 3 + ((z * 7) % 3) * 0.5;
    r.add(new THREE.IcosahedronGeometry(w, 1), z % 2 ? '#9aa0a8' : '#8b929b', mat4(x + s * ((z * 3) % 2), course.heightAt(x, z) + 0.6, z, z, z * 2, 0, 1.2, 0.8, 1));
    r.ball(x + s * 2.4, course.heightAt(x + s * 2.4, z + 4.5) + 0.8, z + 4.5, 1.9, ['#e88ac0', '#b48af0', '#ffd860', '#ffffff'][z % 4], 0.6);
  }
  for (const b of course.boulders) r.add(new THREE.IcosahedronGeometry(b.r * 1.04, 2), (x, y) => (y > b.y + b.r * 1.15 ? '#8fbf55' : (Math.floor(x + y * 1.3) & 1 ? '#a3a9b1' : '#98a0a9')), mat4(b.x, b.y + b.r * 0.55, b.z));
  group.add(r.mesh());
}

function sprinkler(course, group) {
  const S = course.sprinkler, k = new Kit();
  k.cyl(0, 0.4, 0, 2.4, 2.8, 0.8, '#39424e').cyl(0, 1.7, 0, 0.8, 1.1, 2, '#f2a33c', 10);
  const base = k.mesh(); base.position.set(S.x, 0, S.z); group.add(base);
  const head = new THREE.Group(); head.position.set(S.x, 0, S.z);
  const a = new Kit(), spray = [];
  a.ball(0, 2.9, 0, 1.1, '#e4574a');
  for (let j = 0; j < S.jets; j++) a.within(mat4(0, 0, 0, 0, (-j * Math.PI * 2) / S.jets, 0), (q) => q.cyl(1.7, 3.2, 0, 0.35, 0.5, 2.6, '#e8b84a', 8, 0, 0, -Math.PI / 2 + 0.35));
  head.add(a.mesh());
  const drop = new THREE.IcosahedronGeometry(0.32, 0), wet = glow('#c8f0ff', { transparent: true, opacity: 0.85 });
  const N = 90, drops = new THREE.InstancedMesh(drop, wet, N * S.jets);
  drops.frustumCulled = false;
  head.add(drops);
  for (let j = 0; j < S.jets; j++) {
    // The patch of lawn being soaked, which is exactly where the water pushes a ball.
    const fan = new THREE.Mesh(new THREE.RingGeometry(2.6, S.r, 10, 1, (-j * Math.PI * 2) / S.jets - S.half, S.half * 2), glow('#bfeaff', { transparent: true, opacity: 0.34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    fan.rotation.x = -Math.PI / 2; fan.position.y = 0.08; head.add(fan); spray.push(fan);
  }
  group.add(head);
  const m = new THREE.Matrix4();
  return (time, tick) => {
    head.rotation.y = -course.sprinklerAngle(tick ?? time * 60); // atan2(z, x) turns the other way from rotation.y
    for (let j = 0; j < S.jets; j++) for (let i = 0; i < N; i++) {
      const u = (i / N + time * 1.3) % 1, w = (((i * 37) % 11) / 11 - 0.5) * 2, r = 2 + u * (S.r - 2) * (0.92 + ((i * 13) % 7) * 0.012);
      const b = (j * Math.PI * 2) / S.jets + w * S.half * u;
      const y = 3.6 + u * 11 - u * u * 14.4, s = 0.7 + ((i * 5) % 6) * 0.12;
      m.makeScale(s, s, s).setPosition(Math.cos(b) * r, Math.max(0.1, y), Math.sin(b) * r);
      drops.setMatrixAt(j * N + i, m);
    }
    drops.instanceMatrix.needsUpdate = true;
  };
}

function gnome(k, x, y, z, v) {
  const coat = ['#3a7ad0', '#c8453a', '#3f9d5b', '#8a5ac0'][v], hat = ['#e0453a', '#3f9d5b', '#e0a02a', '#3a7ad0'][v];
  k.within(mat4(x, y, z, 0, Math.PI + 0.3 * (v - 1.5), 0), (q) => {
    q.cyl(0, 0.3, 0, 1.9, 2, 0.6, '#8a8f98').round(-0.7, 0.9, 0.5, 1.2, 0.9, 2, 0.3, '#4a3426').round(0.7, 0.9, 0.5, 1.2, 0.9, 2, 0.3, '#4a3426');
    q.cyl(0, 2.3, 0, 1.1, 1.6, 2.6, coat, 12).torus(0, 1.8, 0, 1.5, 0.2, '#3a2a1c').ball(0, 4, 0, 1.15, '#f2bd94');
    q.add(new THREE.ConeGeometry(1.05, 2.3, 10), '#ffffff', mat4(0, 3, 0.55, Math.PI - 0.25)).ball(0, 4.05, 1.15, 0.36, '#e89070');
    q.add(new THREE.ConeGeometry(1.35, 3.6, 12), hat, mat4(0, 6.1, -0.1, -0.12));
    for (const s of [-1, 1]) q.ball(s * 0.42, 4.4, 1, 0.16, '#22242c').ball(s * 1.5, 2.7, 0.4, 0.5, coat, 1.6);
  });
}

function pool(course, group) {
  const W = course.pool, P = course.plank, k = new Kit();
  group.add(dish(W.x, W.z, W.r - 1.6, W.r + 1.8, (r) => (r < W.r ? course.heightAt(W.x + r, W.z) : 0), (r) => (r > W.r + 0.8 ? '#ff7a5a' : '#f4fbff'), 4));
  // A scaffold board across the water, on two bricks.
  const n = 14, step = (P.z1 - P.z0) / n, y = (z) => course.heightAt(0, Math.max(P.z0 + 0.01, Math.min(P.z1 - 0.01, z)));
  for (let i = 0; i < n; i++) {
    const z = P.z0 + (i + 0.5) * step, a = y(z - step / 2), b = y(z + step / 2), tilt = -Math.atan2(b - a, step);
    for (let j = 0; j < 3; j++) k.box((j - 1) * 3.2, (a + b) / 2 - 0.34, z, 3.1, 0.9, step + 0.06, ['#e0a868', '#d69c5c', '#e8b478'][(j + (j === 1 ? 1 : 0)) % 3], tilt);
    if (i === 1 || i === n - 2) k.box(0, (a + b) / 2 + 0.14, z, 9.8, 0.1, 0.9, '#c8d0d6', tilt);
  }
  for (const z of [101, 119]) k.round(0, -2, z, 8, 5, 3, 0.3, '#c8604a');
  // Rubber rings and a beach ball on the water.
  k.within(mat4(-11, W.level + 0.3, 104, 0.05, 0, 0.06), (q) => { for (let i = 0; i < 8; i++) q.torus(0, 0, 0, 2.6, 1, i % 2 ? '#ffffff' : '#ff5a7a', Math.PI / 2, 0, (i / 8) * Math.PI * 2, Math.PI / 4); });
  k.add(new THREE.SphereGeometry(2.4, 24, 16), (x, yy, z) => ['#ffffff', '#e8453a', '#ffffff', '#3a8ad8', '#ffffff', '#ffc42e'][Math.floor(((Math.atan2(z - 120, x + 9) + Math.PI) / (Math.PI * 2)) * 5.999)], mat4(-9, W.level + 1.4, 120));
  group.add(k.mesh());
  const boat = new Kit();
  boat.slab([[-3.4, 1.4], [3.4, 1.4], [2, -0.6], [-2, -0.6]], 2.2, '#ffffff', mat4(), { bevel: 0.3 }).slab([[-2, 1], [2, 1], [0, 4.6]], 0.7, '#f3f6fa', mat4(), { bevel: 0.12 });
  const ship = boat.mesh(); group.add(ship);
  return (time) => { ship.position.set(W.x + 10 + Math.sin(time * 0.3) * 2, W.level + 0.4 + Math.sin(time * 1.3) * 0.12, W.z - 2 + Math.cos(time * 0.23) * 5); ship.rotation.set(Math.sin(time * 1.1) * 0.08, time * 0.12, 0); };
}

// ------------------------------------------------------------------ the mole field
function moles(course, group) {
  const M = course.moles, k = new Kit(), turf = '#6cb244', xm = (M.x0 + M.x1) / 2;
  const noise = (x, y, z) => ((Math.floor(x * 1.3) + Math.floor(y * 1.7) * 3 + Math.floor(z * 1.1) * 5) & 3 ? '#8a5e36' : '#7a5230');
  for (const d of byKind(course, 'mound')) if (d.hx > 4) k.round(d.x, d.y - 0.3, d.z, d.hx * 2, d.hy * 2, d.hz * 2, 0.9, noise);
  // One rounded cap of turf over the lot, dripping over the edge.
  k.round(xm, M.h - 0.2, 188, M.x1 - M.x0 + 1.2, 1.6, 27, 0.7, turf);
  for (let i = 0; i < 14; i++) for (const s of [-1, 1]) k.ball(xm + s * (xm - M.x0 + 0.4), M.h - 0.6 - (i % 3) * 0.3, 175.6 + i * 1.9, 1.05, turf, 1, 1, 0.5);
  const mouth = (x, z, s) => {
    k.torus(x, 2.7, z, 3.1, 0.75, '#9a6b40', 0, Math.PI / 2).cyl(x + s * 0.1, 2.7, z, 3, 3, 0.3, '#1c1410', 28, 0, 0, Math.PI / 2);
    for (const [dz, r] of [[-3.6, 0.9], [3.5, 1.1], [-2.6, 0.6], [2.4, 0.5]]) k.ball(x - s * 0.8, r * 0.4, z + dz, r, '#8a5e36', 0.8);
  };
  for (const h of M.holes) { k.box(M.x0 + 3.6, 3, h.z, 0.4, 6.4, 6.6, '#1c1410'); mouth(M.x0 + 0.2, h.z, -1); }
  mouth(M.x1 + 0.1, 188, 1);
  // Where the other two tunnels come up: a ring of earth round a dark hole.
  for (const h of M.holes) if (h.sign !== 'on') { const { x, y, z } = h.to; k.cyl(x, y + 0.1, z, 2.4, 2.4, 0.14, '#1c1410', 28); for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; k.ball(x + Math.cos(a) * 2.9, y + 0.1, z + Math.sin(a) * 2.9, 0.75 + (i % 3) * 0.14, i % 2 ? '#8a5e36' : '#7a5230', 0.55); } }
  for (const m of course.molehills) for (let i = 0; i < 9; i++) { const a = i * 2.4, r = m.r * (0.75 + (i % 3) * 0.12); k.ball(m.x + Math.cos(a) * r, course.heightAt(m.x + Math.cos(a) * r, m.z + Math.sin(a) * r) + 0.1, m.z + Math.sin(a) * r, 0.4 + (i % 3) * 0.14, '#7a5230', 0.7); }
  // Little wooden signs say where each tunnel goes.
  const SIGN = { up: ['#ffc42e', 0], on: ['#7ed06a', -Math.PI / 2], back: ['#ff8a7a', Math.PI] };
  for (const h of M.holes) {
    k.rod([M.x0 + 0.6, M.h, h.z], [M.x0 + 0.6, M.h + 2, h.z], 0.3, '#8a5e38').round(M.x0 + 0.6, M.h + 3.6, h.z, 0.6, 4, 5.2, 0.25, '#a87444');
    sticker(group, 4.7, 3.5, mat4(M.x0 + 0.26, M.h + 3.6, h.z, 0, -Math.PI / 2, 0), (c, w, ht) => {
      const [col, turn] = SIGN[h.sign];
      c.fillStyle = col; c.fillRect(0, 0, w, ht); c.strokeStyle = '#4a3020'; c.fillStyle = '#4a3020'; c.lineWidth = ht * 0.12; c.lineCap = c.lineJoin = 'round';
      c.translate(w / 2, ht / 2); const u = ht * 0.3;
      c.beginPath();
      if (h.sign === 'back') { c.moveTo(u, u); c.lineTo(u, -u * 0.2); c.arc(0, -u * 0.2, u, 0, Math.PI, true); c.lineTo(-u, u * 0.5); c.stroke(); c.beginPath(); c.moveTo(-u * 1.7, u * 0.3); c.lineTo(-u * 0.3, u * 0.3); c.lineTo(-u, u * 1.2); c.fill(); return; }
      if (h.sign === 'up') { c.moveTo(-u * 2, u); c.lineTo(-u * 0.9, u); c.lineTo(-u * 0.9, u * 0.2); c.lineTo(u * 0.1, u * 0.2); c.lineTo(u * 0.1, -u * 0.6); c.lineTo(u * 1.1, -u * 0.6); c.stroke(); c.beginPath(); c.moveTo(u, -u * 1.3); c.lineTo(u * 2, -u * 0.6); c.lineTo(u, u * 0.1); c.fill(); return; }
      c.rotate(turn + Math.PI / 2); c.moveTo(-u * 1.4, 0); c.lineTo(u * 0.8, 0); c.stroke(); c.beginPath(); c.moveTo(u * 0.5, -u); c.lineTo(u * 1.7, 0); c.lineTo(u * 0.5, u); c.fill();
    });
  }
  group.add(k.mesh());

  // The mole himself, popping up for a look.
  const m = new Kit(), FUR = '#5b4a5e';
  m.ball(0, 1.8, 0, 2.1, FUR, 1.25).ball(-1.5, 2.9, 0, 1.1, '#7a667e', 0.85).ball(-2.6, 3, 0, 0.5, '#ff8aa0').add(new THREE.SphereGeometry(1.95, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#ffc42e', mat4(0.1, 3.6, 0)).cyl(0, 3.7, 0, 2.3, 2.3, 0.3, '#ffc42e').ball(-1.8, 4.3, 0, 0.5, '#fff6c8');
  for (const s of [-1, 1]) m.torus(-1.75, 3.45, s * 0.75, 0.55, 0.12, INK, 0, Math.PI / 2).ball(-1.7, 3.45, s * 0.75, 0.42, '#d8f0ff').ball(-1.5, 1.3, s * 1.8, 0.8, '#ffb0a8', 0.6);
  const mole = m.mesh(); group.add(mole);
  return (time) => { const u = time * 0.25, n = Math.floor(u) % 2, k2 = Math.sin(Math.PI * (u % 1)); mole.position.set(xm, M.h - 4.6 + 4.7 * Math.min(1, k2 * 1.8), n ? 184 : 192); mole.rotation.y = Math.sin(time * 1.6) * 0.6; };
}

// ------------------------------------------------------------------ the decking
function decking(course, group) {
  const k = new Kit(), y = course.deck.h, { planter: P, bbq: B, chair: C } = course;
  k.lathe(P.x, y, P.z, [[0, 0], [P.r * 0.8, 0], [P.r, 3.6], [P.r * 1.1, 3.6], [P.r * 1.1, 4.6], [P.r * 0.9, 4.6], [P.r * 0.85, 4]], '#4a8ab0').cyl(P.x, y + 4, P.z, P.r * 0.88, P.r * 0.88, 0.4, '#5a3d28');
  for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 2.6 * Math.sqrt((i + 0.5) / 11), h = 6 + (i % 4) * 0.8, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; k.rod([x, y + 4, z], [x + Math.cos(a) * 0.6, y + h, z + Math.sin(a) * 0.6], 0.16, LEAF).ball(x + Math.cos(a) * 0.6, y + h, z + Math.sin(a) * 0.6, 0.95, flowerColors[i % 5], 0.7).ball(x + Math.cos(a) * 0.6, y + h + 0.5, z + Math.sin(a) * 0.6, 0.36, '#8a5a2c').ball(x, y + 4.6, z, 0.9, LEAF, 0.6); }
  // A kettle barbecue with sausages on the grill.
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; k.rod([B.x + Math.cos(a) * 1.6, y + 5.6, B.z + Math.sin(a) * 1.6], [B.x + Math.cos(a) * 3.1, y + 0.2, B.z + Math.sin(a) * 3.1], 0.28, '#8d959e'); }
  k.lathe(B.x, y + 4.4, B.z, [[0, 0], [1.8, 0.4], [2.9, 1.6], [3.4, 3.2], [3.5, 3.3], [3.2, 3.3], [2.8, 2.6]], '#c83a34').cyl(B.x, y + 7.2, B.z, 3.1, 3.1, 0.3, '#ff8a3a');
  for (let i = -5; i <= 5; i++) { const w = Math.sqrt(3.2 ** 2 - (i * 0.55) ** 2); k.rod([B.x + i * 0.55, y + 7.7, B.z - w], [B.x + i * 0.55, y + 7.7, B.z + w], 0.09, '#c8d0d6'); }
  for (let i = 0; i < 4; i++) k.tube([[B.x - 1.4, y + 8.1, B.z - 1.6 + i], [B.x, y + 8.15, B.z - 1.8 + i], [B.x + 1.3, y + 8.1, B.z - 1.5 + i]], 0.36, i % 2 ? '#a8502c' : '#b85c34', 8, 8);
  k.within(mat4(B.x + 3.3, y + 9, B.z, 0, 0, -1.25), (q) => q.add(new THREE.SphereGeometry(3.4, 26, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#c83a34').round(0, 3.7, 0, 1.8, 0.6, 0.6, 0.2, '#6b4a30'));
  // A striped deckchair.
  k.within(mat4(C.x, y, C.z, 0, 0.9, 0), (q) => {
    for (const s of [-1, 1]) q.rod([s * 2.6, 0.3, 3], [s * 2.6, 6.8, -2.8], 0.28, '#d9a062').rod([s * 2.2, 0.3, -2.6], [s * 2.2, 4.2, 2.6], 0.28, '#c08a54');
    q.rod([-2.8, 6.8, -2.8], [2.8, 6.8, -2.8], 0.28, '#d9a062').rod([-2.4, 4, 2.5], [2.4, 4, 2.5], 0.28, '#c08a54');
    const cloth = [[6.7, -2.75], [4.4, -1.5], [2.8, -0.2], [2.4, 1], [2.9, 2], [3.9, 2.5]];
    for (let i = 1; i < cloth.length; i++) { const [y0, z0] = cloth[i - 1], [y1, z1] = cloth[i], L = Math.hypot(y1 - y0, z1 - z0); for (let j = 0; j < 6; j++) q.box(-2 + j * 0.8, (y0 + y1) / 2, (z0 + z1) / 2, 0.8, 0.14, L + 0.08, j % 2 ? '#ffffff' : '#3a8ad8', -Math.atan2(y1 - y0, z1 - z0)); }
  });
  group.add(k.mesh());
}

// ------------------------------------------------------------------ sandpit, vegetables and picnic
function carrot(k, x, y, z, i) {
  k.lathe(x, y - 0.6, z, [[0, 0], [0.75, 0], [0.98, 0.9], [0.8, 1.35], [0, 1.5]], '#ff8a2a', 12);
  for (let j = 0; j < 5; j++) { const a = j * 1.256 + i, u = 0.8 + (j % 2) * 0.3; k.tube([[x, y + 0.8, z], [x + Math.cos(a) * u * 0.5, y + 2, z + Math.sin(a) * u * 0.5], [x + Math.cos(a) * u * 1.3, y + 2.9 + (j % 2) * 0.4, z + Math.sin(a) * u * 1.3]], 0.2, j % 2 ? '#5fb04a' : '#4f9a3c', 5, 5).ball(x + Math.cos(a) * u * 1.3, y + 3 + (j % 2) * 0.4, z + Math.sin(a) * u * 1.3, 0.55, '#6cc050', 0.8); }
}
function cabbage(k, x, y, z, i) {
  k.ball(x, y + 0.9, z, 1.25, '#c4e88a', 0.95);
  for (let j = 0; j < 7; j++) { const a = (j / 7) * Math.PI * 2 + i; k.within(mat4(x + Math.cos(a) * 1.1, y + 0.7, z + Math.sin(a) * 1.1, 0, -a, 0), (q) => q.within(mat4(0, 0, 0, 0, 0, -0.5), (p) => p.ball(0, 0.3, 0, 1.15, j % 2 ? '#7cc458' : '#6ab44c', 1, 0.95, 0.24))); }
}
function vegetables(course, group) {
  const k = new Kit(), rows = byKind(course, 'row');
  rows.forEach((d, r) => k.within(deckMat(d), (q) => {
    const L = d.hx * 2, n = Math.floor(L / 3.1), top = -d.hy + 2.7;
    for (const s of [-1, 1]) q.round(0, -d.hy + 1.4, s * (d.hz - 0.25), L, 2.9, 0.5, 0.15, s > 0 ? '#b98352' : '#a87444').round(s * (d.hx - 0.25), -d.hy + 1.5, 0, 0.6, 3.2, d.hz * 2, 0.15, '#8a5e38');
    q.box(0, top - 0.4, 0, L - 0.6, 0.5, d.hz * 2 - 0.6, '#5f4026');
    for (let i = 0; i < n; i++) (course.rows[r].crop === 'carrot' ? carrot : cabbage)(q, (i - (n - 1) / 2) * 3.1, top, 0, i);
    // A seed packet on a stick at the open end.
    const e = (course.rows[r].x0 === course.veg.x0 ? 1 : -1) * (d.hx - 0.9);
    q.rod([e, top, 0], [e, top + 3, 0], 0.16, '#8a5e38').round(e, top + 4, 0, 0.2, 2.8, 2.2, 0.08, '#fff4e0').ball(e, top + 4, 0, 0.8, course.rows[r].crop === 'carrot' ? '#ff8a2a' : '#7cc458', 1, 1, 0.3);
  }));
  // Loose finds between the rows: a trowel and a snail beside the patch.
  const V = course.veg, sx = V.x1 + 5, sz = 48, y = course.heightAt(sx, sz);
  k.ball(sx, y + 1.8, sz, 1.9, '#d98a5a', 1, 0.7).torus(sx, y + 1.8, sz + 0.6, 1.1, 0.32, '#b86a40', 0).tube([[sx - 2.6, y + 0.4, sz], [sx, y + 0.3, sz], [sx + 2.4, y + 0.5, sz], [sx + 3, y + 2, sz]], 0.65, '#e8d0a0', 12, 8);
  for (const s of [-1, 1]) k.rod([sx + 3, y + 2.2, sz + s * 0.3], [sx + 3.7, y + 3.6, sz + s * 0.6], 0.12, '#e8d0a0').ball(sx + 3.7, y + 3.7, sz + s * 0.6, 0.28, INK);
  group.add(k.mesh());
}
function sandpit(course, group) {
  const k = new Kit(), S = course.sand, C = course.castle, sand = '#f2d694', dark = '#e2c07a';
  // A log edge round the sand where it meets the grass.
  for (const [x, z, w, d] of [[S.x0, (S.z0 + S.z1) / 2, 0.7, S.z1 - S.z0], [(S.x0 + S.x1) / 2, S.z0, S.x1 - S.x0, 0.7], [(S.x0 + S.x1) / 2, S.z1, S.x1 - S.x0, 0.7]]) k.box(x, 0.06, z, w, 0.14, d, '#d8b878');
  // Bucket-shaped towers.
  k.lathe(C.x, 0, C.z, [[C.r, 0], [C.r * 0.86, 3], [C.r * 0.9, 3.2], [C.r * 0.86, 3.5], [0, 3.5]], sand).lathe(C.x, 3.4, C.z, [[1.9, 0], [1.6, 2.4], [0, 2.4]], dark);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.box(C.x + Math.cos(a) * 2.7, 3.9, C.z + Math.sin(a) * 2.7, 0.8, 0.9, 1.1, sand, 0, -a); if (i < 5) { const b = (i / 5) * Math.PI * 2; k.box(C.x + Math.cos(b) * 1.3, 6.1, C.z + Math.sin(b) * 1.3, 0.5, 0.7, 0.7, sand, 0, -b); } }
  for (const s of [-1, 1]) k.slab([[-0.7, 0], [0.7, 0], [0.7, 1.3], [0, 2], [-0.7, 1.3]], 0.3, '#a8804a', mat4(C.x - 3.35, 0.2, C.z, 0, s * Math.PI / 2, 0), { bevel: 0.06 });
  k.rod([C.x, 5.6, C.z], [C.x, 9, C.z], 0.14, '#fff4e0').slab([[0, 0], [2.6, 0.8], [0, 1.6]], 0.14, '#e8453a', mat4(C.x, 7.4, C.z), { bevel: 0.03 });
  // A red bucket and a yellow spade against the hose.
  k.lathe(174, course.heightAt(174, 88), 88, [[0, 0], [2, 0], [2.7, 4.4], [3, 4.4], [3, 4.8], [2.5, 4.8], [2.3, 4]], '#e8453a').torus(174, course.heightAt(174, 88) + 4.6, 88, 2.8, 0.18, '#ffffff', 0, 0, 0, Math.PI);
  k.within(mat4(174, course.heightAt(174, 76), 76, 0, 0.6, 0.3), (q) => q.rod([0, 3, 0], [0, 9, 0], 0.35, '#ffc42e').rod([-1.2, 9, 0], [1.2, 9, 0], 0.4, '#ffc42e').slab([[-1.6, 3.6], [1.6, 3.6], [1.4, 0.6], [0, -0.4], [-1.4, 0.6]], 0.5, '#ffc42e', mat4(), { bevel: 0.15 }));
  group.add(k.mesh());
}
function picnicThings(course, group) {
  const k = new Kit(), { basket, glass: G, cake: C } = course.picnic, B = course.blanket;
  group.add(dish(B.x, B.z, B.r - 1.2, B.r + 0.6, () => 0, (r) => (r > B.r ? '#e23b34' : '#fff6ee'), 3));
  const d = byKind(course, 'basket')[0];
  k.within(deckMat(d), (q) => {
    const { hx, hy, hz } = basket, weave = (x, y, z) => ((Math.floor(y * 1.4) + Math.floor((x + z) * 0.9)) & 1 ? '#d8a35c' : '#c08a48');
    q.add(new THREE.BoxGeometry(hx * 2, hy * 1.6, hz * 2, 14, 8, 10), weave, mat4(0, -hy * 0.2, 0));
    for (const y of [-hy + 0.4, hy * 0.6]) q.round(0, y, 0, hx * 2 + 0.6, 0.8, hz * 2 + 0.6, 0.3, '#a8712f');
    q.round(-hx / 2 - 0.1, hy * 0.6 + 1, 0, hx - 0.2, 0.7, hz * 2 + 0.3, 0.3, '#d8a35c', 0, 0, -0.18).torus(0, hy * 0.6, 0, 3.9, 0.42, '#a8712f', 0, Math.PI / 2, 0, Math.PI);
    q.round(hx / 2, hy * 0.6 + 0.6, 0, hx - 0.8, 0.5, hz * 2 - 0.4, 0.2, '#e23b34').rod([hx * 0.6, hy, -1.2], [hx * 0.9, hy + 4, -1.4], 0.9, '#e0a85c').ball(hx * 0.35, hy + 1, 1, 1.2, '#e8453a').ball(hx * 0.75, hy + 1, 1.4, 1.1, '#7ed06a');
  });
  // Pink lemonade with a straw and a slice of lemon.
  k.lathe(G.x, 0, G.z, [[0, 0.1], [1.6, 0.1], [1.9, 5.6], [0, 5.6]], '#ff9ab8').tube([[G.x + 0.6, 1, G.z], [G.x - 0.8, 8.4, G.z], [G.x - 2.2, 9, G.z]], 0.28, '#ffffff', 14, 8).cyl(G.x + 1.7, 6.8, G.z, 1.3, 1.3, 0.35, '#ffe04a', 18, 0, 0.3, Math.PI / 2).cyl(G.x + 0.5, 5.6, G.z + 0.7, 0.6, 0.6, 0.9, '#e8f8ff', 4, 0.4, 0.2);
  // A Victoria sponge on a plate.
  k.lathe(C.x, 0, C.z, [[0, 0.1], [2.2, 0.1], [C.r, 0.5], [C.r, 0.7], [2.2, 0.35], [0, 0.35]], '#ffffff').cyl(C.x, 1.1, C.z, 2.5, 2.5, 1.3, '#f0b860').cyl(C.x, 1.95, C.z, 2.6, 2.6, 0.45, '#fff6ee').cyl(C.x, 2.2, C.z, 2.6, 2.6, 0.3, '#d8304a').cyl(C.x, 2.95, C.z, 2.5, 2.5, 1.3, '#f0b860').cyl(C.x, 3.65, C.z, 2.35, 2.45, 0.2, '#fff6ee');
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; k.ball(C.x + Math.cos(a) * 1.7, 4, C.z + Math.sin(a) * 1.7, 0.45, '#e8304a', 1.2); }
  group.add(k.mesh());
  const jar = new Kit(); jar.cyl(G.x, 3.4, G.z, 2.2, 1.8, 6.8, '#d8f4ff', 26);
  const m = jar.mesh({ outline: 0, shadow: false }); m.material.transparent = true; m.material.opacity = 0.3; m.material.depthWrite = false; group.add(m);
}

// ------------------------------------------------------------------ flowerpots, ladybird, watering can
function bystanders(course, group) {
  const k = new Kit();
  course.pots.forEach((p, i) => {
    const c = flowerColors[i % 5], r = p.r, H = r * 1.7, top = H + 15 + (i % 3) * 4;
    k.lathe(p.x, p.y - 0.4, p.z, [[0, 0], [r * 0.72, 0], [r * 0.95, H * 0.78], [r * 1.1, H * 0.78], [r * 1.1, H], [r * 0.92, H], [r * 0.86, H - 1]], '#c8693f').cyl(p.x, p.y + H - 1.2, p.z, r * 0.88, r * 0.88, 0.5, '#5a3d28');
    k.tube([[p.x, p.y + H - 1, p.z], [p.x + 1, p.y + (H + top) / 2, p.z], [p.x, p.y + top, p.z]], 0.55, '#4f9a3c', 10, 8);
    for (const s of [-1, 1]) k.within(mat4(p.x, p.y + H + 3.4 + s, p.z, 0, i, s * 0.5), (q) => q.ball(s * 2.6, 0, 0, 2.6, LEAF, 0.16, 0.5));
    k.within(mat4(p.x, p.y + top, p.z, -0.35, Math.atan2(20 - p.x, 60 - p.z), 0), (q) => {
      for (let j = 0; j < 12; j++) { const a = (j / 12) * Math.PI * 2; q.add(new THREE.SphereGeometry(1, 10, 7), c, mat4(Math.cos(a) * 3.7, Math.sin(a) * 3.7, (j % 2) * 0.2, 0, 0, a, 2.4, 1.05, 0.3)); }
      q.ball(0, 0, 0.3, 2.2, i % 5 === 0 ? '#6b4423' : '#ffc42e', 1, 0.5);
    });
  });
  const L = course.ladybird;
  k.within(mat4(L.x, L.y, L.z, 0, 2.4, 0), (q) => {
    q.ball(0, 1, 0, 3, '#e0352b', 0.85).ball(0, 1, 2.3, 1.7, INK).tube([[0, 3.2, 1.8], [0, 3.6, 0], [0, 2.9, -1.9], [0, 1.6, -2.85]], 0.1, INK, 12, 5);
    for (const [a, b] of [[0.5, 0.9], [0.9, 0.1], [0.6, -0.8]]) for (const s of [-1, 1]) { const x = s * Math.sin(a) * 3, z = b * 1.7, y = Math.sqrt(Math.max(0, 9 - x * x - z * z)) * 0.85; q.ball(x, 1 + y - 0.1, z, 0.62, INK, 0.4); }
    for (const s of [-1, 1]) { q.ball(s * 0.7, 1.9, 3.5, 0.45, '#ffffff').ball(s * 0.75, 1.95, 3.85, 0.2, INK).tube([[s * 0.5, 2, 3], [s * 1, 3.4, 3.8], [s * 1.5, 3.8, 4.6]], 0.12, INK, 6, 5).ball(s * 1.5, 3.8, 4.6, 0.24, INK); for (const z of [1.2, -0.2, -1.5]) q.rod([s * 2.4, 0.4, z], [s * 3.6, -0.8, z + 0.3], 0.2, INK); }
  });
  const W = course.can, wy = course.heightAt(W.x, W.z) - 0.4, tin = '#5f9fc8';
  k.within(mat4(W.x, wy, W.z, 0, 0.7, 0), (q) => {
    q.lathe(0, 0, 0, [[0, 0], [5.2, 0], [5.2, 0.6], [4.9, 0.8], [4.6, 9.6], [4.9, 9.8], [4.9, 10.4], [4.3, 10.4], [4.2, 9]], tin).cyl(0, 9, 0, 4.2, 4.2, 0.3, '#8fd4f0').torus(0, 5, 0, 4.85, 0.22, '#4a85ac');
    q.rod([4.2, 2.4, 0], [11, 11.4, 0], 1.1, tin, 0.7).add(new THREE.CylinderGeometry(2, 0.8, 1.6, 20), BRASS, mat4(11.6, 12.2, 0, 0, 0, -0.65));
    q.tube([[-4.4, 2.4, 0], [-8.4, 5, 0], [-7.6, 10.4, 0], [-3.4, 12.8, 0], [1.6, 11.6, 0], [3.8, 9.8, 0]], 0.55, '#4a85ac', 26, 8);
  });
  group.add(k.mesh());
}

// ------------------------------------------------------------------ tortoise, mower, ants
function creatures(course, group) {
  const pose = drawMovers(course, group, {
    tortoise() {
      const k = new Kit(), R = course.tortoise.r, SKIN = '#a8b85a';
      k.within(mat4(R, 0, 0), (q) => {
        q.ball(0, 1.6, 0, 2.6, '#8a6a34', 0.95, 1.2).cyl(0, 1.4, 0, 2.75, 2.75, 0.5, '#c8a050', 26).ball(0, 2.1, 3.9, 1.15, SKIN, 0.95, 1.15).rod([0, 1.4, 2.6], [0, 2, 3.7], 0.75, SKIN).rod([0, 1, -2.8], [0, 0.6, -3.9], 0.3, SKIN, 0.12);
        for (let i = 0; i < 7; i++) { const a = (i / 6) * Math.PI * 2, r = i === 6 ? 0 : 1.55, y = 1.6 + 2.47 * Math.sqrt(1 - (r / 2.6) ** 2); q.within(mat4(Math.sin(a) * r, y - 0.04, Math.cos(a) * r * 1.2, i === 6 ? 0 : 0.55 * Math.cos(a), 0, i === 6 ? 0 : -0.55 * Math.sin(a)), (p) => p.cyl(0, 0, 0, 0.62, 0.82, 0.34, '#d8b060', 6)); }
        for (const s of [-1, 1]) { q.ball(s * 0.7, 2.6, 4.4, 0.34, '#ffffff').ball(s * 0.78, 2.65, 4.66, 0.17, INK); for (const z of [-2, 2]) q.rod([s * 1.7, 1.1, z], [s * 2.4, 0.35, z + 0.4], 0.6, SKIN); }
        // Sun hat, since it is a warm afternoon.
        q.cyl(0, 3.1, 3.7, 1.5, 1.5, 0.14, '#ffe9a8').ball(0, 3.15, 3.7, 0.9, '#ffe9a8', 0.85).torus(0, 3.25, 3.7, 0.9, 0.14, '#e8453a');
      });
      return k.mesh();
    },
    mower() {
      const k = new Kit(), RED = '#e8453a';
      k.round(0, 1.7, 0, 8.2, 2, 8.8, 0.9, RED).round(0, 2.9, -0.3, 6.6, 1.2, 6.8, 0.6, '#ff6a5a').round(0, 0.75, 0, 7.6, 0.8, 8.2, 0.3, INK).round(0, 3.6, -1.6, 3.4, 0.5, 2.6, 0.2, '#39424e').ball(0.8, 3.9, -1.6, 0.32, '#7ed06a').ball(-0.6, 3.9, -1.6, 0.32, '#ffc42e');
      for (const s of [-1, 1]) {
        k.cyl(s * 4, 1.7, -2.3, 1.7, 1.7, 1, INK, 22, 0, 0, Math.PI / 2).cyl(s * 4.4, 1.7, -2.3, 0.9, 0.9, 0.5, '#ffc42e', 16, 0, 0, Math.PI / 2).cyl(s * 3.6, 0.9, 3, 0.9, 0.9, 0.8, INK, 16, 0, 0, Math.PI / 2);
        for (const e of [-1, 1]) k.ball(s * 1.7, 2.2, e * 4.35, 0.85, '#ffffff', 1, 0.4).ball(s * 1.5, 2.15, e * 4.62, 0.4, INK, 1, 0.5);
      }
      for (const e of [-1, 1]) k.round(0, 0.9, e * 4.5, 7.4, 0.5, 0.5, 0.2, '#ffc42e');
      return k.mesh();
    },
    ants(m) {
      const k = new Kit(), BODY = '#3a2430', loads = ['#ffd98a', '#e8453a', '#ffd98a'];
      m.boxes.forEach((b, i) => k.within(mat4(b.x, 0, b.z), (q) => {
        q.ball(0, 1.1, -1.1, 0.8, BODY, 0.9, 1.25).ball(0, 1.05, 0, 0.5, BODY).ball(0, 1.25, 1, 0.65, BODY);
        for (const s of [-1, 1]) { q.ball(s * 0.32, 1.45, 1.5, 0.18, '#ffffff').tube([[s * 0.25, 1.7, 1.3], [s * 0.6, 2.3, 1.7], [s * 0.8, 2.2, 2.2]], 0.08, BODY, 6, 5); for (const z of [-0.6, 0, 0.6]) q.tube([[s * 0.4, 1, z * 0.5], [s * 1, 1.4, z], [s * 1.4, 0.05, z * 1.6]], 0.1, BODY, 6, 5); }
        if (i === 1) q.ball(0, 2.7, 0, 0.9, loads[1], 0.9).ball(0, 3.5, 0, 0.3, LEAF, 0.4); else q.round(0, 2.5, 0, 1.7, 1, 1.5, 0.3, loads[i], i);
      }));
      return k.mesh();
    },
  });
  // Butterflies about the flowers.
  const flies = [['#ff8a3d', 24, 70], ['#7ab8ff', 124, 130], ['#ffd23f', -26, 40], ['#ff7ab0', 128, 50]].map(([c, x, z], i) => {
    const g = new THREE.Group(), wings = [-1, 1].map((s) => {
      const w = new Kit(); w.ball(s * 1.5, 0, 0.6, 1.4, c, 0.08).ball(s * 1.2, 0, -1, 1, c, 0.08).ball(s * 1.7, 0.08, 0.7, 0.6, '#fff6e0', 0.08);
      const mesh = w.mesh({ outline: 0 }); g.add(mesh); return { m: mesh, s };
    });
    const b = new Kit(); b.cyl(0, 0, 0, 0.2, 0.3, 3, '#2b2f3a', 8, Math.PI / 2); g.add(b.mesh({ outline: 0 }));
    group.add(g);
    return { g, wings, x, z, i };
  });
  return (time, tick) => {
    pose(time, tick);
    for (const f of flies) {
      const a = time * 0.35 + f.i * 2;
      f.g.position.set(f.x + Math.cos(a) * 12, 11 + Math.sin(time * 1.4 + f.i) * 2.5, f.z + Math.sin(a) * 12);
      f.g.rotation.y = -a;
      for (const { m, s } of f.wings) m.rotation.z = s * (0.5 + Math.sin(time * 14 + f.i) * 0.7);
    }
  };
}

export default function build(course) {
  const group = new THREE.Group(), k = new Kit();
  surroundings(course, group);
  borders(course, group);
  for (const g of course.gnomes) gnome(k, g.x, g.y, g.z, g.v);
  group.add(k.mesh());
  decking(course, group);
  vegetables(course, group);
  sandpit(course, group);
  picnicThings(course, group);
  bystanders(course, group);
  const parts = [sprinkler(course, group), pool(course, group), moles(course, group), creatures(course, group)];
  // The pot in the mole field.
  const P = course.potInPlay, p = new Kit();
  p.lathe(P.x, 0, P.z, [[0, 0], [2.2, 0], [2.8, 4], [3.2, 4], [3.2, 5.4], [2.7, 5.4], [2.5, 4.6]], '#c8693f').cyl(P.x, 4.7, P.z, 2.6, 2.6, 0.4, '#5a3d28');
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 1.9 * Math.sqrt(i / 9); p.ball(P.x + Math.cos(a) * r, 5.6 + (i % 3) * 0.5, P.z + Math.sin(a) * r, 0.9, i % 3 ? '#ff7ab0' : '#ffffff', 0.8).ball(P.x + Math.cos(a) * r * 1.2, 5.1, P.z + Math.sin(a) * r * 1.2, 0.8, LEAF, 0.7); }
  group.add(p.mesh());
  return { group, update(time, tick) { for (const u of parts) u(time, tick); } };
}
