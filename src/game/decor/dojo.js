// Ninja Dojo scenery: garden walls with tiled tops, taiko drums that boom when hit, the koi pond and its arched bridge,
// the moon gate, the torii and its log, temple steps, sliding screens and the sumo ring, on a mountain top above the
// clouds. Colliders live in shared/courses/dojo.js; this only draws.
import * as THREE from 'three';
import { Bag, byKind, solidsOf, hullGeo, skirt, drawMovers, flames, onDeck, onWall, patch, tint, hash, box, cyl, cone, ball, rbox, orb, pill, ringGeo, lathe, tube, cutout } from '../adventure-decor-kit.js';
import { crowd } from '../crowd.js';

const RED = '#d8362c', INK = '#2d2a33', PLASTER = '#f3ead8', TILE = '#46587a', WOOD = '#7a4e30', PALE = '#c9975c', BAMBOO = '#8fbf4f', STONE = '#a7a49c', GOLD = '#ffc94a', ROPE = '#efe0b8', PINK = ['#ffb3cc', '#ff9dbd', '#ffc9da'];

/** A square tiled roof with upswept corners, eaves at y = 0, half-size r. */
function roof(b, r, h, color = TILE, depth = 1) {
  const n = 7, prof = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [r * (1 - t) ** 1.0 * (1 - 0.28 * Math.sin(t * Math.PI)) + r * 0.12 * t, h * t]; });
  const g = new THREE.LatheGeometry(prof.map(([a, y]) => new THREE.Vector2(a * Math.SQRT2, y)), 4).rotateY(Math.PI / 4);
  const P = g.attributes.position;
  // Lift the corners.
  for (let i = 0; i < P.count; i++) { const k = Math.min(1, Math.max(0, (Math.abs(P.getX(i)) + Math.abs(P.getZ(i))) / (2 * r))); P.setY(i, P.getY(i) + k ** 6 * h * 0.16); }
  b.add(g, color, 0, 0, 0, 0, 0, 0, 1, 1, depth);
  b.add(box(r * 1.9, 0.35, r * 1.9 * depth), tint(color, 0.6), 0, 0.02, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.soft(tube([[sx * r, h * 0.17, sz * r * depth], [sx * r * 0.62, h * 0.33, sz * r * 0.62 * depth], [sx * r * 0.13, h, sz * r * 0.13 * depth]], 0.17 + r * 0.012, 6), tint(color, 1.3)).soft(orb(0.28 + r * 0.015, 8), GOLD, sx * r * 1.02, h * 0.2, sz * r * 1.02 * depth);
}

function walls(course) {
  const bag = new Bag();
  for (const w of course.walls) {
    const L = w.b - w.a, mid = (w.a + w.b) / 2, H = w.y1 - w.y0;
    bag.add(box(L, H, w.t), PLASTER, onWall(w, mid, w.y0 + H / 2, w.t / 2));
    // Stone footing, timber posts and a red rail.
    const n = Math.max(1, Math.round(L / 1.8)), m = Math.max(1, Math.round(L / 6));
    for (let i = 0; i < n; i++) bag.add(box(L / n - 0.08, 0.95, 0.16), tint(STONE, 0.78 + hash(i, w.x0 + w.z0) * 0.3), onWall(w, w.a + ((i + 0.5) * L) / n, w.y1 - 2.95, -0.04));
    bag.add(box(L, 0.24, 0.12), RED, onWall(w, mid, w.y1 - 0.75, -0.04));
    for (let i = 0; i <= m; i++) bag.soft(rbox(0.42, 3.4, 0.3, 0.06), WOOD, onWall(w, Math.min(w.L - 0.25, Math.max(0.25, (i * w.L) / m)), w.y1 - 1.7, 0));
    // The tiled top follows the collider's slope, with a rib every metre or so and a ridge at the back.
    bag.add(cutout([[0, -0.2], [w.t + 0.12, -0.2], [w.t + 0.12, w.cap], [-0.18, 0.02]], L + 0.02, 0).rotateY(-Math.PI / 2), TILE, onWall(w, mid, w.y1, 0));
    const pitch = Math.atan2(w.cap, w.t), k = Math.max(1, Math.round(L / 1.1));
    for (let i = 0; i < k; i++) { const a = w.a + ((i + 0.5) * L) / k; bag.add(cyl(0.13, 0.13, w.t + 0.25, 6).rotateX(Math.PI / 2 - pitch), tint(TILE, 1.28), onWall(w, a, w.y1 + w.cap / 2, w.t / 2)); }
    bag.soft(rbox(L + 0.2, 0.45, 0.5, 0.12), tint(TILE, 0.7), onWall(w, mid, w.y1 + w.cap, w.t));
  }
  return bag.mesh(0.035);
}

/** Three drums on a red rack across a corner. The heads sit in their own meshes so they can shake. */
function taiko(course, group) {
  const banks = new Bag();
  for (const s of solidsOf(course, 'drumbank')) {
    const { x, z, ix, iz, y, h } = s.bank;
    banks.add(hullGeo(s), (a, b) => (b > y + h ? '#5d9450' : WOOD));
    // Clipped bushes and a little pine on the bank.
    for (let k = 0; k < 7; k++) { const u = 1.5 + hash(k, x) * 7, v = 1.5 + hash(k, z) * (8.5 - u * 0.6), top = y + h + 7 * (1 - (u + v) / 14); banks.soft(orb(0.9 + hash(k, 3) * 0.6, 9), ['#4f8a48', '#6aa356', '#ff9dbd'][k % 3], x + ix * u, top + 0.3, z + iz * v, 0, 0, 0, 1, 0.75, 1); }
  }
  group.add(banks.mesh(0.04));
  return course.drums.map((d) => {
    const bag = new Bag(), L = Math.hypot(d.x2 - d.x, d.z2 - d.z), g = new THREE.Group();
    g.position.set((d.x + d.x2) / 2, d.y, (d.z + d.z2) / 2);
    g.rotation.y = Math.atan2(-(d.z2 - d.z), d.x2 - d.x);
    // The face towards the lane is whichever side has the lane's floor.
    const f = new THREE.Vector3(0, 0, 1).applyEuler(g.rotation), mid = course.cartPath.reduce((a, [x, z]) => (Math.hypot(x - g.position.x, z - g.position.z) < Math.hypot(a[0] - g.position.x, a[1] - g.position.z) ? [x, z] : a), [1e9, 1e9]);
    const out = Math.sign((mid[0] - g.position.x) * f.x + (mid[1] - g.position.z) * f.z) || 1;
    const heads = [];
    for (const y of [0.35, 5.2]) bag.soft(rbox(L - 1.5, 0.6, 1.2, 0.12), RED, 0, y, out * -0.6);
    for (let k = -1.5; k <= 1.5; k++) bag.soft(rbox(0.6, 5.6, 1.1, 0.12), RED, k * 5.1, 2.6, out * -0.6).soft(orb(0.42, 9), GOLD, k * 5.1, 5.7, out * -0.6);
    for (const k of [-1, 0, 1]) {
      const x = k * 5.1;
      bag.soft(cyl(2.12, 2.12, 0.5, 24), INK, x, 2.65, out * 0.45, Math.PI / 2).soft(lathe([[2.05, -1.7], [2.45, 0], [2.05, 1.7]], 24), '#a8522c', x, 2.65, out * -1.2, Math.PI / 2);
      for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; bag.soft(orb(0.12, 6), GOLD, x + Math.cos(a) * 2.1, 2.65 + Math.sin(a) * 2.1, out * 0.6); }
      const h = new Bag().soft(cyl(1.92, 1.92, 0.2, 28), '#fff3da', 0, 0, 0, Math.PI / 2);
      // Mitsudomoe: three swirling commas.
      for (const a of [0, 1, 2]) { const t = a * 2.094; h.soft(orb(0.42, 10), INK, Math.cos(t) * 0.62, Math.sin(t) * 0.62, out * 0.1, 0, 0, 0, 1, 1, 0.15).soft(tube([0, 0.5, 1, 1.5].map((s) => [Math.cos(t + 0.3 + s) * (0.8 + s * 0.2), Math.sin(t + 0.3 + s) * (0.8 + s * 0.2), out * 0.1]), 0.11, 5), INK); }
      const m = h.mesh(); m.position.set(x, 2.65, out * 0.68); g.add(m); heads.push(m);
    }
    g.add(bag.mesh(0.05));
    group.add(g);
    return { g, heads, t: -9 };
  });
}

function garden(course, spots) {
  const bag = new Bag();
  for (const d of byKind(course, 'arch')) for (let k = 0; k < 3; k++) bag.add(box(d.hx * 2, d.hy * 2, 0.86), tint('#b06a40', 0.9 + hash(k, d.x) * 0.22), onDeck(d, 0, 0, -d.hz + 0.45 + k * 0.92));
  byKind(course, 'archrail').forEach((d, i) => {
    bag.soft(rbox(0.42, 0.36, d.hz * 2 + 0.1, 0.1), RED, onDeck(d, 0, 0.75, 0)).add(box(0.25, 0.2, d.hz * 2), RED, onDeck(d, 0, 0, 0));
    if (i % 6 < 2) bag.soft(cyl(0.26, 0.26, 2.2, 10), RED, onDeck(d, 0, 0.2, 0)).soft(lathe([[0.3, 0], [0.34, 0.25], [0.12, 0.6], [0, 0.75]], 10), GOLD, onDeck(d, 0, 1.3, 0));
  });
  // Timber ribs under the bridge.
  const A = course.arch;
  for (let x = A.x0 + 5; x < A.x1 - 3; x += 7.6) for (const s of [-1, 1]) bag.soft(cyl(0.35, 0.4, course.archY(x) + 4, 8), '#8f2f26', x, (course.archY(x) - 4.4) / 2, A.z + s * 2.4);
  for (const s of solidsOf(course, 'lantern')) {
    const y = course.heightAt(s.x, s.z);
    bag.within([s.x, y, s.z, 0, s.x, 0], (b) => {
      b.soft(lathe([[1.15, 0], [1.15, 0.3], [0.8, 0.6], [0.42, 0.85], [0.42, 2], [0.95, 2.35], [0.95, 2.6]], 6), STONE, 0, 0, 0).add(box(1.05, 1, 1.05), '#ffdc8f', 0, 3.05, 0);
      for (const a of [-1, 1]) for (const c of [-1, 1]) b.soft(rbox(0.22, 1, 0.22, 0.05), STONE, a * 0.52, 3.05, c * 0.52);
      b.soft(lathe([[1.55, 0], [1.5, 0.2], [0.8, 0.55], [0.25, 0.95], [0.3, 1.2], [0, 1.5]], 6), tint(STONE, 0.82), 0, 3.5, 0);
    });
    spots.push([s.x, y + 2.75, s.z, 0.5]);
  }
  for (const s of solidsOf(course, 'rock')) bag.add(ball(s.r, 2), (x, y, z) => (y > s.y + s.r * 0.6 ? '#7f9a5a' : hash(Math.round(x * 2), Math.round(y * 2 + z)) > 0.5 ? '#80848c' : '#8c9098'), s.x, s.y, s.z);
  for (const s of solidsOf(course, 'rock')) for (let k = 1; k < 4; k++) bag.add(new THREE.RingGeometry(s.r + k * 0.8, s.r + k * 0.8 + 0.2, 28), '#cfc3a8', s.x, 0.15, s.z, -Math.PI / 2);
  for (let z = course.sand.z0 + 1.5; z < course.sand.z1; z += 1.5) {
    const free = [[course.sand.x0 + 3, course.sand.x1 - 3]];
    for (const r of solidsOf(course, 'rock')) for (let i = free.length - 1; i >= 0; i--) {
      const [a, b] = free[i], w = Math.abs(z - r.z) < r.r + 2.8 ? Math.sqrt((r.r + 2.8) ** 2 - (z - r.z) ** 2) : 0;
      if (w && r.x + w > a && r.x - w < b) free.splice(i, 1, [a, r.x - w], [r.x + w, b]);
    }
    for (const [a, b] of free) if (b - a > 0.6) bag.add(new THREE.PlaneGeometry(b - a, 0.2), '#d6cab0', (a + b) / 2, 0.15, z, -Math.PI / 2);
  }
  // The great torii the log swings from, with a sacred rope and paper streamers.
  const T = course.torii;
  for (const s of solidsOf(course, 'torii')) bag.soft(cyl(0.7, 0.85, T.h, 16), RED, s.x, T.h / 2, s.z).soft(cyl(1, 1.15, 1.2, 16), INK, s.x, 0.6, s.z);
  bag.within([T.x, 0, T.z], (b) => {
    const w = T.hw;
    b.soft(rbox(w * 2 + 3, 1, 0.9, 0.12), RED, 0, 10.6, 0).soft(rbox(1.3, 1.6, 0.7, 0.1), INK, 0, 11.9, 0).soft(rbox(1, 1.2, 0.9, 0.08), GOLD, 0, 11.9, 0);
    b.add(cutout([[-w - 2.6, 1.1], [-w, 0.25], [0, 0], [w, 0.25], [w + 2.6, 1.1], [w + 2.9, 2.1], [w, 1.15], [0, 0.9], [-w, 1.15], [-w - 2.9, 2.1]], 1.3, 0.08), RED, 0, 12.6, 0);
    b.add(cutout([[-w - 2.9, 2.1], [-w, 1.15], [0, 0.9], [w, 1.15], [w + 2.9, 2.1], [w + 3.2, 2.7], [w, 1.7], [0, 1.4], [-w, 1.7], [-w - 3.2, 2.7]], 1.8, 0.08), INK, 0, 12.6, 0);
    b.soft(tube([[-w, 9.7, -0.7], [-w / 2, 8.9, -0.8], [0, 9.4, -0.8], [w / 2, 8.9, -0.8], [w, 9.7, -0.7]], 0.34, 8, 24), ROPE);
    for (const x of [-7, -4.8, -2.4, 2.4, 4.8, 7]) for (let k = 0; k < 3; k++) b.add(box(0.5, 0.55, 0.06), '#ffffff', x + (k % 2) * 0.3, 8.6 - k * 0.5, -0.85);
  });
  // The moon gate: a round opening in a tall white wall with its own roof.
  const P = course.portals[0], r = 3.05;
  bag.within([P.x, P.y, P.z + 1.75, 0, P.yaw, 0], (b) => {
    const arc = Array.from({ length: 21 }, (_, i) => { const a = (-0.12 + (i / 20) * 1.24) * Math.PI; return [Math.cos(a) * r, 2.4 + Math.sin(a) * r]; });
    b.add(cutout([[-5.2, 0], [-5.2, 7.2], [5.2, 7.2], [5.2, 0], [arc[0][0], 0], ...arc, [arc[20][0], 0]], 0.7, 0.05), PLASTER, 0, 0, 0.35).add(new THREE.CircleGeometry(r, 32), '#15122a', 0, 2.4, 0.2, 0, Math.PI, 0).add(box(5.9, 1.3, 0.1), '#15122a', 0, 0.65, 0.2);
    for (let i = 0; i < 16; i++) { const a = (-0.1 + ((i + 0.5) / 16) * 1.2) * Math.PI; b.soft(rbox(0.6, 0.72, 0.6, 0.1), i % 2 ? STONE : tint(STONE, 0.82), Math.cos(a) * (r + 0.25), 2.4 + Math.sin(a) * (r + 0.25), -0.1, 0, 0, a); }
    for (let i = 0; i < 9; i++) b.soft(orb(0.07 + hash(i, 1) * 0.07, 6), '#fff6c8', (hash(i, 2) - 0.5) * 4, 1.2 + hash(i, 3) * 3, 0.1);
    b.soft(orb(0.8, 16), '#ffe9a0', 0.8, 3.4, 0.15, 0, 0, 0, 1, 1, 0.1);
    b.within([0, 7.2, 0.4], (q) => roof(q, 5.9, 2.3, TILE, 0.36));
    for (const s of [-1, 1]) b.soft(pill(0.55, 0.7, 12), RED, s * 4.5, 5.2, -0.3).soft(cyl(0.35, 0.35, 0.2, 10), INK, s * 4.5, 6.05, -0.3).soft(cyl(0.3, 0.3, 0.2, 10), INK, s * 4.5, 4.35, -0.3);
  });
  for (const [i, s] of solidsOf(course, 'cherry').entries()) bag.within([s.x, course.heightAt(s.x, s.z), s.z, 0, i * 1.7, 0, s.r / 0.8], (b) => {
    b.soft(tube([[0, -0.4, 0], [0.35, 1.6, 0.1], [-0.1, 3.2, 0], [0.3, 5, 0.2]], 0.62, 9), '#5d4038');
    for (let k = 0; k < 4; k++) { const a = k * 1.6; b.soft(tube([[0, 2.8 + k * 0.3, 0], [Math.cos(a) * 1.5, 4.3, Math.sin(a) * 1.5], [Math.cos(a) * 2.6, 5.2 + (k % 2) * 0.7, Math.sin(a) * 2.6]], 0.26, 6), '#5d4038'); }
    for (let k = 0; k < 13; k++) { const a = k * 2.4, d = k < 3 ? 0.8 : 2.6 + (k % 3) * 0.4; b.soft(orb(1.25 + hash(k, i) * 0.75, 9), PINK[k % 3], Math.cos(a) * d, 5.3 + hash(k, i + 3) * 1.4 + (k < 3 ? 1.3 : 0), Math.sin(a) * d, 0, 0, 0, 1, 0.78, 1); }
  });
  // Bamboo groves fill the garden's corners.
  for (const [gx, gz, n, R] of [[24, 168, 24, 6], [72, 112, 20, 5], [18, 126, 16, 4], [76, 154, 16, 4]]) for (let i = 0; i < n; i++) {
    const a = i * 2.4, d = Math.sqrt(i / n) * R, x = gx + Math.cos(a) * d, z = gz + Math.sin(a) * d, h = 9 + hash(i, gx) * 5, y = course.heightAt(x, z);
    bag.soft(cyl(0.18, 0.24, h, 6), tint(BAMBOO, 0.8 + hash(i, 2) * 0.35), x, y + h / 2, z, (hash(i, 5) - 0.5) * 0.12, 0, (hash(i, 6) - 0.5) * 0.12);
    for (let k = 1; k < 5; k++) bag.add(cyl(0.27, 0.27, 0.12, 6), '#5f8a34', x, y + (k * h) / 5.5, z);
    for (let k = 0; k < 5; k++) bag.add(cone(0.4, 2.2, 4), tint('#6faa45', 0.85 + hash(i, k) * 0.35), x + (hash(i, k + 4) - 0.5) * 1.6, y + h - k * 1.1, z + (hash(i, k + 9) - 0.5) * 1.6, 0.7, i + k, 0.9, 1, 1, 0.3);
  }
  // Steps up to the temple: stone nosings on the slope and guardian lions beside it.
  const S = course.steps;
  for (let z = S.z0 + 1; z < S.z1; z += 2) bag.add(box(21.8, 0.12, 0.35), '#d5cfc2', 96, course.heightAt(96, z) + 0.05, z, -Math.atan2(course.heightAt(96, z + 1) - course.heightAt(96, z - 1), 2));
  for (const s of [-1, 1]) bag.within([96 + s * 12.1, course.heightAt(96, S.z0) + 4.1, S.z0 - 1, 0, Math.PI - s * 0.35, 0, 1.15], (b) => {
    b.soft(rbox(2.4, 0.9, 3, 0.12), STONE, 0, 0.45, 0).soft(pill(0.8, 1.2, 12), '#c9c4b8', 0, 1.9, -0.3, 0.9).soft(orb(0.85, 12), '#c9c4b8', 0, 3, 0.7).soft(orb(0.45, 10), '#c9c4b8', 0, 2.8, 1.4);
    for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; b.soft(orb(0.34, 8), '#a29c90', Math.cos(a) * 0.85, 3 + Math.sin(a) * 0.85, 0.35); }
    for (const e of [-1, 1]) b.soft(pill(0.26, 1.1, 8), '#c9c4b8', e * 0.5, 1.5, 0.75).soft(orb(0.11, 6), INK, e * 0.3, 3.15, 1.4).soft(orb(0.3, 8), '#c9c4b8', e * 0.5, 0.95, 1);
    b.soft(orb(0.5, 10), GOLD, 0.5, 1.3, 1.35).soft(orb(0.45, 8), '#a29c90', 0, 2.2, -1.3);
  });
  return bag.mesh(0.04);
}

function temple(course, spots) {
  const bag = new Bag(), y = course.high, H = course.hall;
  // Each row of screens stands under its own tiled gate.
  for (const x of course.rows) {
    for (const d of byKind(course, 'pillar').filter((p) => Math.abs(p.x - x) < 1)) bag.soft(rbox(d.hx * 2, d.hy * 2, d.hz * 2, 0.15), RED, onDeck(d)).soft(rbox(d.hx * 2 + 0.4, 0.9, d.hz * 2 + 0.4, 0.12), INK, onDeck(d, 0, 0.45 - d.hy, 0)).soft(rbox(d.hx * 2 + 0.4, 0.5, d.hz * 2 + 0.4, 0.1), GOLD, onDeck(d, 0, d.hy - 0.5, 0));
    const zm = (H.z0 + H.z1) / 2;
    bag.soft(rbox(1.2, 0.9, 25, 0.12), INK, x, y + 7.3, zm).soft(rbox(0.5, 0.5, 22, 0.08), PALE, x, y + 6.6, zm);
    bag.within([x, y + 8, zm, 0, Math.PI / 2, 0], (b) => roof(b, 13.4, 2.6, TILE, 0.17));
    for (const z of [183.6, 190.4, 193.6, 200.4]) bag.soft(orb(0.5, 12), '#ffe1a0', x - 1.1, y + 5.9, z, 0, 0, 0, 1, 1.25, 1).add(cyl(0.3, 0.3, 0.14, 8), INK, x - 1.1, y + 6.55, z).add(cyl(0.3, 0.3, 0.14, 8), INK, x - 1.1, y + 5.25, z);
  }
  // Hanging scrolls and weapon racks on the hall's far wall.
  course.walls.filter((w) => w.nz > 0.9 && Math.abs(w.z0 - H.z1) < 0.1).forEach((w) => {
    for (let a = 6; a < w.L - 14; a += 11) {
      const m = onWall(w, a, w.y1 - 1.55, -0.12), k = Math.round(a / 11);
      if (k % 2) { bag.add(box(1.7, 2.5, 0.08), '#fff8e6', m).soft(cyl(0.1, 0.1, 2, 6).rotateZ(Math.PI / 2), RED, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 1.25, 0))).soft(cyl(0.1, 0.1, 2, 6).rotateZ(Math.PI / 2), RED, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, -1.25, 0))).soft(ringGeo(0.5, 0.11, 5.2, 18), INK, m); } else {
        for (const h of [-0.5, 0.1, 0.7]) bag.add(box(3.6, 0.13, 0.1), '#d8dee8', m.clone().multiply(new THREE.Matrix4().makeTranslation(0.3, h, 0))).add(box(1, 0.18, 0.16), h ? INK : RED, m.clone().multiply(new THREE.Matrix4().makeTranslation(-1.9, h, 0)));
      }
    }
  });
  // The pagoda in the middle of the garden.
  bag.within([48, course.heightAt(48, 140) - 0.4, 140], (b) => {
    b.soft(rbox(21, 2.2, 21, 0.2), STONE, 0, 0.8, 0).soft(rbox(19, 0.5, 19, 0.12), tint(STONE, 1.12), 0, 2.1, 0);
    let fy = 2.3;
    for (let k = 0; k < 5; k++) {
      const s = 6.6 - k * 0.85, h = 5 - k * 0.35;
      b.add(box(s * 2, h, s * 2), PLASTER, 0, fy + h / 2, 0);
      for (const a of [0, 1, 2, 3]) b.within([0, fy, 0, 0, (a * Math.PI) / 2, 0], (q) => {
        for (const e of [-1, -0.36, 0.36, 1]) q.soft(cyl(0.3, 0.3, h, 8), RED, e * s, h / 2, s + 0.05);
        q.add(box(s * 0.6, h * 0.66, 0.2), k ? '#ffdc8f' : INK, 0, h * 0.42, s + 0.06);
        for (const e of [-0.68, 0.68]) q.add(box(s * 0.42, h * 0.42, 0.16), '#ffdc8f', e * s, h * 0.5, s + 0.05).add(box(0.12, h * 0.42, 0.24), WOOD, e * s, h * 0.5, s + 0.06).add(box(s * 0.42, 0.12, 0.24), WOOD, e * s, h * 0.5, s + 0.06);
        q.add(box(s * 2 + 1.2, 0.25, 0.2), RED, 0, 1, s + 0.75).add(box(s * 2 + 1.4, 0.4, 0.5), RED, 0, h - 0.2, s + 0.2);
      });
      b.within([0, fy + h, 0], (q) => roof(q, s + 3.2, 2.6));
      fy += h + 1.7;
    }
    b.soft(cyl(0.2, 0.32, 7, 8), GOLD, 0, fy + 3.4, 0);
    for (let k = 0; k < 6; k++) b.soft(ringGeo(0.95 - k * 0.1, 0.13, Math.PI * 2, 14), GOLD, 0, fy + 2 + k * 0.75, 0, Math.PI / 2);
    b.soft(orb(0.45, 10), GOLD, 0, fy + 7.1, 0);
  });
  // The sumo ring: straw bales bound with rope, and the shrine roof that hangs over it with its four tassels.
  for (const { x, z, a } of course.bales) bag.within([x, course.heightAt(x, z) - 0.2, z, 0, a, 0], (b) => {
    b.soft(lathe([[0, 0], [0.8, 0.05], [0.98, 0.6], [0.98, 2], [0.8, 2.6], [0, 2.7]], 14), '#e3c069');
    for (const h of [0.6, 1.3, 2]) b.soft(ringGeo(0.97, 0.09, Math.PI * 2, 14), '#a97f3a', 0, h, 0, Math.PI / 2);
    for (let k = 0; k < 7; k++) b.add(cone(0.07, 0.6, 4), '#f0d58a', (hash(k, x) - 0.5) * 1.1, 2.85, (hash(k, z) - 0.5) * 1.1, (hash(k, 1) - 0.5) * 0.8, 0, (hash(k, 2) - 0.5) * 0.8);
  });
  const R = course.hole;
  bag.within([R.x, y + 15, R.z], (b) => {
    roof(b, 9.5, 5.4, '#5b4a7a');
    b.soft(rbox(17, 0.8, 17, 0.15), PALE, 0, -0.35, 0);
    for (const [sx, sz, c] of [[-1, -1, '#3f9d62'], [1, -1, RED], [1, 1, '#ffffff'], [-1, 1, '#3a3f55']]) b.soft(lathe([[0.75, -4], [0.62, -1.6], [0.35, -1.1], [0.42, -0.6], [0.1, 0]], 12), c, sx * 7.6, -0.6, sz * 7.6);
    for (const s of [-1, 1]) for (const a of [0, Math.PI / 2]) b.add(box(15, 1.4, 0.12), '#5a3f8c', Math.sin(a) * s * 8.3, -1.4, Math.cos(a) * s * 8.3, 0, a, 0);
  });
  // Corner posts that carry the hanging roof stand outside the court's walls.
  for (const [x, z] of [[-59.5, 156.5], [-0.8, 156.5], [-59.5, 211.5], [-0.8, 211.5]]) {
    bag.soft(cyl(0.6, 0.75, 22, 12), RED, x, y + 10.5, z).soft(orb(0.9, 10), GOLD, x, y + 22, z);
    bag.soft(tube([[x, y + 21, z], [(x + R.x) / 2, y + 18.6, (z + R.z) / 2], [R.x + Math.sign(x - R.x) * 2, y + 20.6, R.z + Math.sign(z - R.z) * 2]], 0.12, 5, 12), ROPE);
    spots.push([x, y + 22.9, z, 0.9]);
  }
  for (const s of solidsOf(course, 'dummy')) bag.soft(cyl(1.3, 1.5, 0.35, 16), STONE, s.x, y + 0.18, s.z);
  return bag.mesh(0.045);
}

function horizon() {
  // Blue peaks above the clouds, one snow-capped like Fuji.
  const bag = new Bag();
  bag.add(cyl(76, 230, 160, 20), '#8a88b8', -60, -5, 720).add(cyl(24, 77, 55, 20), '#fff4ee', -60, 102, 720);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.28 + hash(i, 1) * 0.3, r = 360 + hash(i, 2) * 260; bag.add(cone(60 + hash(i, 3) * 50, 80 + hash(i, 4) * 60, 6), i % 2 ? '#8d83ab' : '#a58fae', 30 + Math.cos(a) * r, -30, 90 + Math.sin(a) * r, 0, i); }
  const m = bag.mesh();
  m.castShadow = m.receiveShadow = false;
  return m;
}

export default function build(course) {
  const group = new THREE.Group(), spots = [], hi = course.high, B = course.bounds;
  group.add(skirt(course, ['#6c8a55', '#85786f', '#75685f', '#655a55'], 60, 0.3), horizon());
  const mist = new THREE.Mesh(new THREE.CircleGeometry(1100, 40), new THREE.MeshBasicMaterial({ color: 0xffe6da }));
  mist.rotation.x = -Math.PI / 2; mist.position.y = -58;
  group.add(mist, walls(course), garden(course, spots), temple(course, spots), patch(course.sand, 0, '#efe6d2', 6));
  const E = course.portals[0].to;
  group.add(patch({ x0: E.x - 3.2, x1: E.x + 3.2, z0: E.z - 3.2, z1: E.z + 3.2 }, E.y, '#2b2747', 3.2), patch({ x0: E.x - 2, x1: E.x + 2.4, z0: E.z - 2.2, z1: E.z + 2.2 }, E.y + 0.03, '#ffe9a0', 2.1), patch({ x0: E.x - 0.8, x1: E.x + 3, z0: E.z - 1.9, z1: E.z + 1.9 }, E.y + 0.06, '#2b2747', 1.85));
  // The clay of the ring, laid over the terrain so its edge is a clean circle.
  for (const [r, c, y] of [[course.ring.foot + 0.4, '#c99f68', 0.06], [course.ring.r - 1.2, '#dcb680', 0.09]]) {
    const g = new THREE.RingGeometry(3, r, 48, 10).rotateX(-Math.PI / 2).translate(course.hole.x, 0, course.hole.z), A = g.attributes.position;
    for (let i = 0; i < A.count; i++) A.setY(i, course.heightAt(A.getX(i), A.getZ(i)) + y);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshToonMaterial({ color: c, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.receiveShadow = true; group.add(m);
  }
  const drums = taiko(course, group), fire = flames(spots);
  group.add(fire.mesh);
  const wall = 3.95;
  const people = crowd([
    { id: 'ninja', x: 14, y: wall, z: 14, ry: -1.9 }, { id: 'ninja-sand', x: -14, y: wall, z: 38, ry: 1.9, hop: 0.6 }, { id: 'ninja', x: -14, y: wall, z: 72, ry: 2.2 }, { id: 'ninja-sand', x: 108, y: wall, z: 118, ry: -1.9, hop: 0.6 }, { id: 'ninja', x: 84, y: hi + wall, z: 160, ry: 1.7 },
    { id: 'kimono', x: 60, y: hi + wall, z: 204, ry: Math.PI, hop: 0.4 }, { id: 'kimono-f', x: 64, y: hi + wall, z: 204, ry: Math.PI },
    ...[[-58, 176, 'kimono-f', 1.4], [-58, 180, 'kimono', 1.5], [-58, 190, 'ninja', 1.6], [-40, 210, 'kimono', 2.9], [-36, 210, 'kimono-f', 3.1], [-24, 210, 'ninja-sand', -2.8], [-40, 158, 'ninja', 0.3], [-26, 158, 'kimono-f', -0.2]].map(([x, z, id, ry], i) => ({ id, x, z, ry, y: hi + wall, hop: i % 2 ? 0.4 : 0 })),
  ]);
  group.add(people.group);

  // Koi circle under the surface.
  const koiGeo = (c, spot) => new Bag().soft(orb(0.5, 10), c, 0, 0, 0, 0, 0, 0, 0.75, 0.6, 1.8).soft(orb(0.3, 8), spot, 0, 0.17, 0.25, 0, 0, 0, 1, 0.5, 1.2).soft(orb(0.22, 8), spot, 0.05, 0.16, -0.45, 0, 0, 0, 1, 0.5, 1.2)
    .add(cutout([[0, 0], [0.5, -0.8], [0, -0.55], [-0.5, -0.8]], 0.05, 0), c, 0, 0, -0.75, Math.PI / 2).add(cutout([[0.3, 0.2], [0.95, -0.25], [0.3, -0.2]], 0.05, 0), c, 0, 0, 0.1, Math.PI / 2).add(cutout([[-0.3, 0.2], [-0.95, -0.25], [-0.3, -0.2]], 0.05, 0), c, 0, 0, 0.1, Math.PI / 2).mesh();
  const koi = Array.from({ length: 10 }, (_, i) => { const m = koiGeo(['#ff7a2a', '#f4f4f4', '#ff4b3e', '#ffb347'][i % 4], ['#ffffff', '#ff5a36', '#ffffff', '#ff7a2a'][i % 4]); m.scale.setScalar(1.25); group.add(m); return { m, i }; });
  // Petals drift across the whole garden.
  const N = 420, petals = new THREE.InstancedMesh(new THREE.CircleGeometry(0.2, 4), new THREE.MeshBasicMaterial({ color: 0xffb8cf, side: THREE.DoubleSide }), N);
  petals.frustumCulled = false;
  group.add(petals);
  const e = new THREE.Euler(), q = new THREE.Quaternion(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), M = new THREE.Matrix4();

  const pose = drawMovers(course, group, {
    turnstile(m) {
      const bag = new Bag(), len = m.boxes[0].hx;
      for (const b of m.boxes) bag.within([new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion(b.q.x, b.q.y, b.q.z, b.q.w))], (g) => {
        for (const y of [-0.34, 0.34]) { g.soft(cyl(0.3, 0.3, len * 2, 10), BAMBOO, 0, y, 0, 0, 0, Math.PI / 2); for (let k = -3; k <= 3; k++) g.soft(cyl(0.36, 0.36, 0.18, 10), '#5f8a34', k * 1.7, y, 0, 0, 0, Math.PI / 2); }
        for (const s of [-1, 1]) g.soft(rbox(0.5, 1.4, 0.8, 0.12), RED, s * (len - 0.25), 0, 0).soft(cyl(0.42, 0.42, 1.3, 10), ROPE, s * 1.2, 0, 0, 0, 0, Math.PI / 2);
      });
      bag.soft(cyl(0.7, 0.8, 4.4, 14), RED, 0, 0.5, 0).soft(lathe([[1.5, 0], [1.4, 0.15], [0.5, 0.8], [0.2, 1.2], [0, 1.4]], 14), INK, 0, 2.7, 0).soft(orb(0.3, 8), GOLD, 0, 4.15, 0);
      return bag.mesh(0.05);
    },
    log(m) {
      const bag = new Bag(), b = m.boxes[0];
      bag.soft(cyl(1.12, 1.12, b.hx * 2, 18), '#8a5a36', 0, b.y, 0, 0, 0, Math.PI / 2);
      for (const s of [-1, 1]) {
        bag.soft(cyl(0.95, 0.95, 0.1, 18), '#e2bb84', s * b.hx, b.y, 0, 0, 0, Math.PI / 2).soft(ringGeo(0.55, 0.06, Math.PI * 2, 18), '#b98a55', s * (b.hx + 0.05), b.y, 0, 0, Math.PI / 2);
        bag.soft(cyl(1.22, 1.22, 0.55, 18), RED, s * 1.75, b.y, 0, 0, 0, Math.PI / 2).soft(tube([[s * 1.5, b.y + 1.1, 0], [s * 0.7, b.y / 2, 0], [s * 0.25, 0, 0]], 0.13, 6), ROPE);
      }
      return bag.mesh(0.05);
    },
    shoji(m) {
      const b = m.boxes[0], w = b.hz * 2, h = b.hy * 2, bag = new Bag();
      bag.add(box(0.2, h, w), '#fff6e2');
      for (let i = 0; i <= 5; i++) bag.add(box(0.34, h, i % 5 ? 0.14 : 0.4), WOOD, 0, 0, -w / 2 + 0.2 + (i * (w - 0.4)) / 5);
      for (let i = 0; i <= 5; i++) bag.add(box(0.34, i % 5 ? 0.14 : 0.4, w), WOOD, 0, -h / 2 + 0.2 + (i * (h - 0.4)) / 5, 0);
      // A crane's red sun painted across the paper, so a shut door is easy to spot.
      bag.soft(cyl(1.75, 1.75, 0.3, 26), RED, 0, 0.6, 0, 0, 0, Math.PI / 2).add(box(0.38, 1.1, w), WOOD, 0, 0.55 - h / 2, 0);
      return bag.mesh(0.04);
    },
    dummy(m) {
      const bag = new Bag();
      bag.soft(cyl(0.85, 0.9, 5.4, 16), PALE, 0, 0.9, 0);
      for (const y of [-1, 1.2, 2.9]) bag.soft(cyl(0.98, 0.98, 0.55, 16), RED, 0, y, 0);
      bag.soft(orb(0.95, 14), ROPE, 0, 4, 0).soft(cyl(1, 1, 0.3, 16), INK, 0, 4.1, 0).soft(orb(0.13, 6), INK, 0.35, 3.85, 0.85).soft(orb(0.13, 6), INK, -0.35, 3.85, 0.85);
      for (const b of m.boxes) bag.within([new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion(b.q.x, b.q.y, b.q.z, b.q.w))], (g) => { g.soft(cyl(0.34, 0.34, b.hx * 2, 10), WOOD, 0, 0, 0, 0, 0, Math.PI / 2); for (const s of [-1, 1]) g.soft(pill(0.45, 0.5, 10), RED, s * (b.hx - 0.4), 0, 0, 0, 0, Math.PI / 2); });
      return bag.mesh(0.05);
    },
  });
  const W = B.maxX - B.minX, D = B.maxZ - B.minZ, P = course.pond;
  let now = 0;
  return {
    group,
    onBump(i) { if (drums[i]) drums[i].t = now; },
    update(time, tick) {
      now = time;
      pose(time, tick); fire.update(time); people.update(time);
      for (const d of drums) { const a = time - d.t, k = a < 0.9 ? Math.exp(-a * 5) * Math.sin(a * 55) : 0; d.heads.forEach((h) => h.scale.set(1 + k * 0.1, 1 + k * 0.1, 1 + k * 3)); }
      for (const { m, i } of koi) {
        const a = time * (0.22 + (i % 5) * 0.03) * (i % 2 ? 1 : -1) + i, r = 2.4 + (i % 3) * 0.9, cx = P.x0 + 13 + (i % 5) * 4.6, cz = i < 5 ? 84.2 : 95.8;
        m.position.set(cx + Math.cos(a) * r, course.pondY - 0.18, cz + Math.sin(a) * r * 0.9);
        m.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a) * 0.9) + (i % 2 ? 0 : Math.PI);
      }
      for (let i = 0; i < N; i++) {
        const t = time * 0.9 + i * 3.7;
        p.set(B.minX + ((hash(i, 1) * W + time * 1.6) % W), 17 - ((hash(i, 2) * 17 + time * (0.8 + hash(i, 3))) % 17), B.minZ + hash(i, 4) * D + Math.sin(t) * 1.4);
        petals.setMatrixAt(i, M.compose(p, q.setFromEuler(e.set(t, t * 0.7, i)), one));
      }
      petals.instanceMatrix.needsUpdate = true;
    },
  };
}
