// Campout scenery: tent, sleeping bags, campfire and marshmallows, raccoons at the bins, the ditch and the stargazing
// hill, all by night. Colliders and movement live in shared/courses/campout.js; this only draws.
import * as THREE from 'three';
import { mat4, toonMat } from '../toon.js';
import { drawMovers, flames } from '../adventure-decor-kit.js';
import { Kit, deckMat, dish, glow, sticker, words, byKind, puffs } from '../household-kit.js';
import { Sculpt } from '../sculpt.js';
import { gardenFence, house, farTrees, treeRing, hash } from '../yard-kit.js';

const INK = '#1b1c26', BARK = ['#7a5434', '#6b482c', '#86603c'], CUT = '#e8c48a', TENT = ['#f08a34', '#e87a28'], STONE = ['#8d929c', '#7d828c', '#9ba0a8'];

function borders(course, group) {
  const k = new Kit();
  byKind(course, 'lograil').forEach((d, i) => k.within(deckMat(d), (q) => {
    const L = d.hz * 2, c = BARK[i % 3];
    q.cyl(0, -d.hy + 1.25, 0, 0.95, 0.95, L, c, 12, Math.PI / 2).cyl(0, d.hy - 0.55, 0, 0.6, 0.6, L, BARK[(i + 1) % 3], 10, Math.PI / 2);
    for (const s of [-1, 1]) q.cyl(0, -d.hy + 1.25, s * (d.hz + 0.02), 0.72, 0.72, 0.1, CUT, 12, Math.PI / 2).cyl(0, 0.1, s * (d.hz - 0.8), 0.55, 0.65, d.hy * 2 + 0.7, BARK[2], 10).cyl(0, d.hy + 0.48, s * (d.hz - 0.8), 0.46, 0.46, 0.1, CUT, 10);
  }));
  byKind(course, 'plankbank').forEach((d) => k.within(deckMat(d), (q) => { const L = d.hz * 2, n = Math.round(L / 7); for (const s of [-1, 1]) q.round(0, s * d.hy * 0.5, 0, d.hx * 1.8, d.hy - 0.06, L, 0.18, s > 0 ? '#e9a94f' : '#f2b75f'); for (let j = 0; j <= n; j++) q.round(0, 0.3, -d.hz + 0.8 + (j / n) * (L - 1.6), d.hx * 2.2, d.hy * 2 + 0.6, 1.1, 0.2, '#c9853a'); }));
  for (const d of byKind(course, 'seat')) k.within(deckMat(d), (q) => { q.cyl(0, 0.05, 0, 1.55, 1.6, d.hz * 2, BARK[0], 16, Math.PI / 2); for (const s of [-1, 1]) { q.cyl(0, 0.05, s * d.hz, 1.35, 1.35, 0.14, CUT, 16, Math.PI / 2); for (const r of [0.5, 0.95]) q.torus(0, 0.05, s * (d.hz + 0.08), r, 0.06, '#b8925c', 0); } q.round(0, 1.7, 1, 2.6, 0.3, 4, 0.14, '#c8443a').round(1.35, 0.9, 1, 0.24, 1.7, 4, 0.1, '#c8443a'); for (const z of [-0.2, 0.8, 1.8]) q.box(0, 1.87, z + 0.2, 2.64, 0.04, 0.4, '#ffe9c0'); });
  group.add(k.mesh());
}

// ------------------------------------------------------------------ sleeping bags and the tent
function bedding(course, group) {
  const k = new Kit(), C = [['#d8574a', '#ffd9a0'], ['#3f8ad0', '#d8f0ff'], ['#e0a63a', '#fff2c8']];
  for (const b of course.bags) {
    const [c, lining] = C[b.v], n = 10, y = (z) => course.heightAt(0, z);
    // A quilted cover following the hump, a zip and a pillow at one end.
    for (let i = 0; i < n; i++) { const z = b.z - b.half + ((i + 0.5) / n) * b.half * 2, a = y(z - 0.5), e = y(z + 0.5); for (let j = 0; j < 6; j++) k.round((j - 2.5) * 4.2 - 0.6, y(z) - 0.02, z, 4.1, 0.34, Math.hypot(1, e - a) - 0.04, 0.14, (i + j) & 1 ? c : '#' + new THREE.Color(c).multiplyScalar(0.88).getHexString(), 0, -Math.atan2(e - a, 1)); }
    k.round(11.2, b.h * 0.7, b.z, 2.6, 1, 8.4, 0.4, lining).ball(11.4, b.h * 0.7 + 0.9, b.z, 1.2, '#ffffff', 0.55, 2.6).cyl(-12.6, b.h * 0.55, b.z, 0.7, 0.7, 8.8, lining, 12, Math.PI / 2);
  }
  group.add(k.mesh());
}
function tent(course, group) {
  const T = course.tent, k = new Kit(), H = T.h, w = T.hw + 2.4, zm = (T.z0 + T.z1) / 2, D = T.z1 - T.z0, group2 = new THREE.Group();
  // Roof panels: thin cloth, lit from inside, so the lane below stays easy to see.
  const L = Math.hypot(w, H - 3.5), a = Math.atan2(H - 3.5, w), cloth = [];
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const g = new THREE.PlaneGeometry(D / 6, L), m = new THREE.Mesh(g, toonMat(TENT[i & 1], { side: THREE.DoubleSide, transparent: true, opacity: 0.62, emissive: '#d8601a', emissiveIntensity: 0.55, depthWrite: false }));
    m.applyMatrix4(mat4(s * w / 2, 3.5 + (H - 3.5) / 2, T.z0 + (i + 0.5) * (D / 6), 0, 0, 0).multiply(mat4(0, 0, 0, 0, 0, s * (Math.PI / 2 - a))).multiply(mat4(0, 0, 0, 0, Math.PI / 2, 0)));
    group2.add(m); cloth.push(m);
  }
  group.add(group2);
  // End walls: a triangle of cloth with a doorway cut from it.
  for (const [z, open, top] of [[T.z0, T.door, 12], [T.z1, T.flap, 9]]) {
    const s = new THREE.Shape([[-w, 0], [-open, 0], [-open * 0.96, top * 0.7], [0, top + (z === T.z0 ? 3 : 0.4)], [open * 0.96, top * 0.7], [open, 0], [w, 0], [w, 3.5], [0, H], [-w, 3.5]].map(([x, y]) => new THREE.Vector2(x, y)));
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), toonMat('#f6a04e', { side: THREE.DoubleSide, emissive: '#d8601a', emissiveIntensity: 0.4 }));
    m.position.z = z; group.add(m);
    for (const e of [-1, 1]) k.tube([[e * open, 0, z], [e * open * 0.96, top * 0.7, z], [0, top + (z === T.z0 ? 3 : 0.4), z]], 0.34, '#fff2d8', 12, 8);
    // Rolled-back door flaps.
    if (z === T.z0) for (const e of [-1, 1]) k.rod([e * (open + 1.4), 0.8, z - 0.9], [e * (open + 0.8), 9, z - 0.9], 1, '#c85a1e', 0.7).torus(e * (open + 1.1), 5, z - 0.9, 0.95, 0.18, '#fff2d8');
  }
  for (const d of byKind(course, 'canvas')) k.within(deckMat(d), (q) => q.round(0, -0.2, 0, 0.9, d.hy * 2, d.hz * 2, 0.3, '#c85a1e'));
  k.cyl(0, H + 0.1, zm, 0.4, 0.4, D + 2, '#d8dde4', 10, Math.PI / 2);
  const P = course.tentPole; k.cyl(P.x, H / 2, P.z, 0.5, 0.6, H, '#d8dde4', 14).cyl(P.x, 1.6, P.z, P.r, P.r, 3.2, '#e8453a', 14).cyl(P.x, 1.6, P.z, P.r + 0.04, P.r + 0.04, 0.7, '#ffffff', 14);
  for (const s of [-1, 1]) for (const z of [T.z0 - 1, zm - 9, zm + 9, T.z1 + 1]) { const x = s * (w + 11), y = course.heightAt(x, z); if (course.laneDist(x, z) < 1) continue; k.rod([s * w, 3.6, z], [x, y + 0.6, z], 0.14, '#ffe9c0').rod([x - s * 0.3, y + 1.2, z], [x + s * 0.5, y - 0.6, z], 0.26, '#ffd23f'); }
  // Kit inside: a rucksack, walking boots, a mat and a lantern on the pole.
  const R = course.pack, B = course.boots;
  k.within(mat4(R.x, 0, R.z, 0, -2.4, 0), (q) => { q.round(0, 2.9, 0, 4.4, 5.6, 3.2, 1, '#3f9d6b').round(0, 5.9, 0.1, 4.7, 1.7, 3.6, 0.7, '#2f7f54').round(0, 1.9, 1.8, 3.2, 2.6, 1.1, 0.4, '#57b884').cyl(0, 7.3, 0, 0.95, 0.95, 5.4, '#ffb02e', 14, 0, 0, Math.PI / 2); for (const s of [-1, 1]) q.round(s * 1.2, 4, 1.72, 0.5, 4.4, 0.2, 0.08, '#c8a46a').round(s * 2.5, 1.9, 0, 0.9, 2.6, 2, 0.4, '#57b884').torus(s * 2.4, 7.3, 0, 1, 0.12, '#c8a46a', 0, Math.PI / 2); });
  for (const s of [-1, 1]) k.within(mat4(B.x + s * 1.25, 0, B.z, 0, 0.5 + s * 0.15, 0), (q) => { q.round(0, 0.35, 0.4, 1.7, 0.7, 4.2, 0.25, '#3a2c22').ball(0, 1.05, 1.5, 0.95, '#a86a3a', 0.8, 1.2).round(0, 1.2, -0.2, 1.6, 1.3, 3, 0.4, '#a86a3a').cyl(0, 2.7, -0.9, 0.86, 0.8, 2.8, '#a86a3a').torus(0, 4.1, -0.9, 0.86, 0.26, '#e8c48a'); for (let i = 0; i < 4; i++) q.rod([-0.5, 1.9 + i * 0.5, 0.05 - i * 0.05], [0.5, 1.9 + i * 0.5, 0.05 - i * 0.05], 0.09, '#ffe04a'); });
  k.round(-11, 0.12, 124, 8, 0.4, 17, 0.2, '#3f8ad0').ball(-11, 0.9, 131, 1.6, '#ffffff', 0.5, 0.9, 1.9).box(-9.4, 0.5, 121, 2, 0.4, 2.8, '#e8453a', 0, 0.5);
  k.rod([0.3, 17, P.z], [2.6, 17, P.z], 0.16, INK).lathe(2.6, 12.6, P.z, [[1, 0], [1.1, 0.4], [0.8, 0.6]], '#39424e').lathe(2.6, 15, P.z, [[0.9, 0], [1.2, 0.2], [0.3, 1], [0, 1.2]], '#39424e');
  group.add(k.mesh());
  const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.8, 14), glow('#fff1b0')); bulb.position.set(2.6, 14, P.z); group.add(bulb);
  const lamp = new THREE.PointLight('#ffb45a', 260, 60, 1.5); lamp.position.set(2.6, 13, P.z); group.add(lamp);
}

// ------------------------------------------------------------------ the campfire
function campfire(course, group) {
  const F = course.fire, k = new Kit();
  group.add(dish(F.x, F.z, 0, 15, () => 0, (r) => (r < F.pit ? '#3a2c28' : r < 8.6 ? '#5a4a40' : ['#8a7058', '#80684f'][Math.floor(r) & 1]), 15, 0.05));
  for (const s of course.stones) k.add(new THREE.IcosahedronGeometry(s.r * 1.04, 2), STONE[s.v % 3], mat4(s.x, 0.7, s.z, s.v, s.v * 2, 0, 1, 0.86, 1));
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3; k.rod([F.x + Math.cos(a) * 4.4, 0.6, F.z + Math.sin(a) * 4.4], [F.x + Math.cos(a) * 0.5, 4.2, F.z + Math.sin(a) * 0.5], 0.72, i % 2 ? '#4a3226' : '#5f4030', 0.5); }
  group.add(k.mesh());
  const embers = new Kit(); for (let i = 0; i < 36; i++) { const a = i * 2.4, r = 4.6 * Math.sqrt(i / 36); embers.ball(F.x + Math.cos(a) * r, 0.25, F.z + Math.sin(a) * r, 0.5, i % 3 ? '#ff6a1e' : '#ffc04a', 0.6); }
  const e = embers.mesh({ outline: 0, shadow: false }); e.material = new THREE.MeshBasicMaterial({ vertexColors: true }); group.add(e);
  const spots = []; for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 3.2 * Math.sqrt(i / 12); spots.push([F.x + Math.cos(a) * r, 0.6, F.z + Math.sin(a) * r, 5.6 - r * 0.9]); }
  const f = flames(spots); group.add(f.mesh);
  const light = new THREE.PointLight('#ff8a3a', 900, 95, 1.5); light.position.set(F.x, 9, F.z); group.add(light);
  const smoke = puffs({ n: 12, x: F.x, y: 11, z: F.z, spread: 3, rise: 46, size: 2.6, color: '#8a90b8', opacity: 0.22, speed: 0.08, drift: [10, 6], grow: 2.6 }); group.add(smoke.group);
  const sparks = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.16), glow('#ffd070'), 30), m = new THREE.Matrix4(); sparks.frustumCulled = false; group.add(sparks);
  return (time) => {
    f.update(time); smoke.update(time);
    light.intensity = 900 * (1 + Math.sin(time * 9) * 0.08 + Math.sin(time * 23) * 0.05);
    for (let i = 0; i < 30; i++) { const u = (time * (0.22 + hash(i, 1) * 0.2) + hash(i, 2)) % 1, a = i * 2.4 + u * 3, r = 1 + u * 5 * hash(i, 3); sparks.setMatrixAt(i, m.makeScale(1 - u, 1 - u, 1 - u).setPosition(F.x + Math.cos(a) * r, 4 + u * 24, F.z + Math.sin(a) * r)); }
    sparks.instanceMatrix.needsUpdate = true;
  };
}

function raccoon() {
  const s = new Sculpt(0.5), F = '#8a8f9e', D = '#4a4d5a', W = '#eceef4';
  // Trots along +z.
  s.ball(0, 1.75, -0.3, 1.25, F, { s: [0.95, 0.95, 1.45] }).ball(0, 2.5, 1.7, 1.02, F, { s: [1.15, 0.95, 0.95] }).ball(0, 2.15, 2.5, 0.5, W, { s: [1, 0.8, 1.2], k: 0.25 }).ball(0, 1.3, 0.2, 0.9, W, { s: [0.8, 0.7, 1.4], k: 0.2 });
  for (const q of [-1, 1]) s.ball(q * 0.8, 3.35, 1.5, 0.36, D, { k: 0.2 }).ball(q * 0.48, 2.65, 2.42, 0.36, D, { s: [1.2, 0.8, 0.6], k: 0.1 }).limb([[q * 0.65, 1.3, 1, 0.36], [q * 0.7, 0.3, 1.2, 0.3]], D).limb([[q * 0.7, 1.3, -1.2, 0.42], [q * 0.75, 0.3, -1.3, 0.32]], D);
  for (let i = 0; i < 6; i++) s.limb([[0, 1.8 + i * 0.16, -1.9 - i * 0.42, 0.52 + Math.sin(i * 0.6) * 0.16], [0, 1.9 + i * 0.16, -2.25 - i * 0.42, 0.52 + Math.sin(i * 0.6) * 0.16]], i % 2 ? D : F, { k: 0.12 });
  const g = new THREE.Group(); g.add(s.mesh(0.2, { outline: 0.06 }));
  const k = new Kit();
  k.ball(0, 2.35, 3.02, 0.24, INK); for (const q of [-1, 1]) k.ball(q * 0.46, 2.72, 2.68, 0.16, '#ffffff').ball(q * 0.46, 2.72, 2.8, 0.09, INK);
  // Off with a marshmallow.
  k.cyl(0, 1.75, 3.1, 0.55, 0.55, 0.9, '#fffaf2', 14, 0, 0, Math.PI / 2);
  g.add(k.mesh({ outline: 0.04 }));
  return g;
}

// ------------------------------------------------------------------ ditch, airbed, hill
function trail(course, group) {
  const k = new Kit(), D = course.ditch, G = course.log, P = course.pads[0], C = course.coolbox, H = course.hill;
  // Half a tree across the ditch, flat side up.
  const zm = (D.z0 + D.z1) / 2, L = D.z1 - D.z0 + 5;
  k.cyl(G.x, -3.5, zm, 3.7, 3.9, L, (x, y, z) => BARK[Math.floor(hash(Math.floor(x * 1.2), Math.floor(z / 4)) * 3)], 18, Math.PI / 2);
  for (let i = 0; i < 3; i++) k.round(G.x - 2.2 + i * 2.2, 0.02, zm, 2.12, 0.3, L, 0.1, ['#c89a62', '#b98a54', '#d0a46c'][i]);
  for (const s of [-1, 1]) for (const [r, c] of [[3.5, CUT], [2.4, '#cfa86a'], [1.3, CUT]]) k.cyl(G.x, -3.5, zm + s * (L / 2 + 0.05 + (3.5 - r) * 0.03), r, r, 0.1, c, 18, Math.PI / 2);
  for (let i = 0; i < 22; i++) { const x = 88 + hash(i, 1) * 24, z = D.z0 + 5 + hash(i, 2) * 12; if (Math.abs(x - G.x) < 5) continue; k.ball(x, course.heightAt(x, z) + 0.1, z, 0.5 + hash(i, 3) * 0.6, STONE[i % 3], 0.6); if (i % 4 === 0) for (let j = 0; j < 3; j++) k.lathe(x + j * 0.8, course.heightAt(x, z), z + 1.2, [[0.18, 0], [0.16, 0.9], [0.8, 1], [0.5, 1.6], [0, 1.75]], '#e8604a', 10); }
  // The airbed: fat tubes on their side with a pump beside it.
  for (let i = 0; i < 7; i++) { const z = P.z - 3.6 + i * 1.2, w = Math.sqrt(Math.max(0, 19 - (z - P.z) ** 2)) + 0.6; k.rod([P.x - w, 0.42, z], [P.x + w, 0.42, z], 0.62, i % 2 ? '#4fc0d8' : '#8fe0ee'); }
  k.cyl(115.4 + 2, course.heightAt(118, 147) + 1.2, 147, 1.1, 1.3, 2.4, '#e8453a').rod([117.4, course.heightAt(118, 147) + 2.4, 147], [117.4, course.heightAt(118, 147) + 5, 147], 0.2, '#d8dde4').rod([116.2, course.heightAt(118, 147) + 5, 147], [118.6, course.heightAt(118, 147) + 5, 147], 0.28, INK);
  // Coolbox with bottles, and folding chairs.
  k.round(C.x, C.hy - 0.3, C.z, C.hx * 2, C.hy * 2 - 0.7, C.hz * 2, 0.5, '#3a8ad8').round(C.x, C.hy * 2 - 0.4, C.z, C.hx * 2.08, 1.1, C.hz * 2.1, 0.4, '#f4f8ff').round(C.x, C.hy * 2 + 0.3, C.z, C.hx * 1.2, 0.4, 0.8, 0.15, '#d8dde4').round(C.x, C.hy, C.z + C.hz, 3, 1.2, 0.3, 0.12, '#f4f8ff');
  for (const [i, c] of course.chairs.entries()) k.within(mat4(c.x, 0, c.z, 0, c.yaw, 0), (q) => {
    const col = i ? '#7ed06a' : '#ff7a4a';
    for (const s of [-1, 1]) q.rod([s * 2.1, 0.2, 1.9], [s * 1.7, 3.2, -1.6], 0.18, '#c8d0d6').rod([s * 2.1, 0.2, -1.9], [s * 1.9, 3.4, 1.7], 0.18, '#c8d0d6').rod([s * 1.7, 3.2, -1.6], [s * 1.8, 6.6, -2.5], 0.18, '#c8d0d6').round(s * 2, 4, 0.2, 0.6, 0.3, 3.4, 0.12, INK);
    q.round(0, 2.8, 0.1, 3.6, 0.25, 3.4, 0.1, col).round(0, 4.9, -2.1, 3.5, 3, 0.25, 0.1, col, 0, -0.26);
  });
  // Up on the hill: a telescope and a flask of cocoa.
  const T = course.telescope, Q = course.flask, y = H.h;
  k.within(mat4(T.x, y, T.z), (q) => { for (let i = 0; i < 3; i++) { const a = i * 2.094; q.rod([Math.cos(a) * 2.1, 0, Math.sin(a) * 2.1], [0, 5.4, 0], 0.26, '#c89a62'); } q.within(mat4(0, 6.4, 0, 0, 1.9, 0.75), (p) => p.cyl(0, 0, 0, 1, 1, 5.6, '#e8edf4', 18, 0, 0, Math.PI / 2).cyl(3.4, 0, 0, 1.25, 1.25, 1.6, '#3a5ab8', 18, 0, 0, Math.PI / 2).cyl(-3.2, 0, 0, 0.5, 0.5, 1.4, INK, 12, 0, 0, Math.PI / 2).cyl(0.4, 1.3, 0, 0.26, 0.26, 2, '#3a5ab8', 10, 0, 0, Math.PI / 2)); });
  k.lathe(Q.x, y, Q.z, [[0, 0], [1.2, 0], [1.25, 3], [0.8, 3.7], [0.8, 4.2]], '#c8443a').cyl(Q.x, y + 4.5, Q.z, 0.95, 0.8, 1, '#d8dde4');
  group.add(dish(H.x, H.z, H.r - 4, H.r + 0.4, (r) => H.h, (r) => (r > H.r - 0.5 ? '#3f8a4a' : '#5f70cc'), 3, 0.08));
  group.add(k.mesh());
}

function site(course, group) {
  const k = new Kit(), O = course.oak, V = course.van;
  // An oak with a bunting of lights to the tent, and the bins the raccoons came for.
  k.lathe(O.x, -1, O.z, [[8, 0], [5.4, 4], [4.4, 16], [5, 26]], BARK[0], 14);
  for (const [x, y, z, r, c] of [[0, 40, 0, 17, '#2f6a3a'], [13, 33, 5, 11, '#38784a'], [-13, 34, -4, 12, '#2a6034'], [2, 33, -14, 10, '#2f6a3a'], [0, 34, 14, 10, '#38784a']]) k.add(new THREE.IcosahedronGeometry(r, 2), c, mat4(O.x + x, y, O.z + z, 0, 0, 0, 1, 0.78, 1));
  for (const [i, b] of course.bins.entries()) { const y = course.heightAt(b.x, b.z); k.lathe(b.x, y, b.z, [[3.6, 0], [4.2, 11], [4.5, 11], [4.5, 11.6]], '#8a96a4').cyl(b.x, y + 5.6, b.z, 4.02, 3.95, 0.5, '#6c7886', 26); if (i) k.lathe(b.x, y + 11.6, b.z, [[4.7, 0], [4.6, 0.5], [2, 1.6], [0, 1.8]], '#9aa6b4').torus(b.x, y + 13.4, b.z, 0.9, 0.24, '#6c7886', 0); else { k.cyl(b.x - 5.6, y + 4, b.z - 1, 4.7, 4.7, 0.6, '#9aa6b4', 26, 0, 0, 1.15); for (let j = 0; j < 7; j++) k.ball(b.x + Math.cos(j * 2.4) * 2, y + 11.8 + (j % 2) * 0.8, b.z + Math.sin(j * 2.4) * 2, 1.3, ['#e8b84a', '#d8dde4', '#7ed06a', '#c8693f'][j % 4], 0.8); } }
  // The camper van, asleep with its curtains drawn.
  k.within(mat4(V.x, -0.4, V.z), (q) => {
    q.round(0, 8, 0, V.hx * 2, 10, V.hz * 2, 2.6, '#4fb0a8').round(0, 16.4, -0.5, V.hx * 1.9, 9, V.hz * 1.94, 3, '#f6efdc').round(0, 21.6, -3, V.hx * 1.5, 2, V.hz * 1.3, 0.8, '#e4dccb').round(0, 3.4, 0, V.hx * 2.04, 1.4, V.hz * 2.03, 0.6, '#d8dde4');
    for (const s of [-1, 1]) { for (const z of [-15, 15]) q.cyl(s * (V.hx - 0.9), 3.4, z, 3.8, 3.8, 2.4, '#23252e', 26, 0, 0, Math.PI / 2).cyl(s * (V.hx + 0.35), 3.4, z, 2, 2, 0.3, '#e8edf4', 20, 0, 0, Math.PI / 2); for (const z of [-13, 0, 12]) q.round(s * (V.hx * 0.95), 16.6, z, 0.6, 5, 9.6, 0.25, '#ffd98a').round(s * (V.hx * 0.95 + 0.2), 16.8, z - 3, 0.4, 4.6, 2.4, 0.15, '#e86a5a').round(s * (V.hx * 0.95 + 0.2), 16.8, z + 3, 0.4, 4.6, 2.4, 0.15, '#e86a5a'); q.cyl(s * 7, 8.4, -V.hz - 0.1, 1.7, 1.7, 0.5, '#fff4c8', 20, Math.PI / 2); }
    q.round(0, 16.6, -V.hz * 0.97, V.hx * 1.6, 5.6, 0.6, 0.25, '#8fb4d8').round(0, 8.6, -V.hz - 0.1, 8, 1, 0.4, 0.2, '#d8dde4');
  });
  group.add(k.mesh());
  // Lanterns on hooks light the way after the fire.
  const l = new Kit(), g = new Kit(), posts = [[-17, 30], [-17, 70], [44, 159.5], [84, 192.5], [117, 176], [84, 104], [117, 56], [84, 34], [75, 14]];
  for (const [x, z] of posts) { const y = course.heightAt(x, z), s = x < course.path[4][0] ? 1 : -1; l.rod([x, y - 0.5, z], [x, y + 8, z], 0.26, INK).tube([[x, y + 8, z], [x + s * 0.8, y + 9.2, z], [x + s * 2, y + 8.6, z]], 0.2, INK, 8, 6).lathe(x + s * 2, y + 7.6, z, [[1, 0], [0.3, 0.8], [0, 0.9]], INK, 12).cyl(x + s * 2, y + 5.4, z, 0.9, 1, 0.4, INK, 12); g.cyl(x + s * 2, y + 6.6, z, 0.75, 0.75, 2, '#ffe08a', 12); }
  group.add(l.mesh());
  const strung = [[[O.x + 4, 22, O.z - 4], [-19, 25, 90]], [[19, 25, 90], [35, 23, 62]], [[19, 25, 138], [44, 20, 158]]];
  const wire = new Kit(), BULB = ['#ffd23f', '#ff7a5a', '#7ee0a0', '#7ac0ff', '#ff9ad0'];
  for (const [a, b] of strung) { const P = (u) => a.map((v, i) => v + (b[i] - v) * u - (i === 1 ? Math.sin(u * Math.PI) * 4 : 0)); wire.tube(Array.from({ length: 9 }, (_, i) => P(i / 8)), 0.1, INK, 16, 5); for (let i = 1; i < 10; i++) { const p = P(i / 10); g.ball(p[0], p[1] - 0.7, p[2], 0.62, BULB[i % 5], 1.2); } }
  group.add(wire.mesh({ outline: 0 }));
  const bulbs = g.mesh({ outline: 0, shadow: false }); bulbs.material = new THREE.MeshBasicMaterial({ vertexColors: true }); group.add(bulbs);
  for (const [x, z] of [posts[1], posts[4], posts[6]]) { const p = new THREE.PointLight('#ffd27a', 170, 60, 1.5); p.position.set(x, course.heightAt(x, z) + 8, z); group.add(p); }
  sticker(group, 12, 4.6, mat4(-19, 7, 12, 0, Math.PI / 2 + 0.9, 0), (c, w, h) => { c.fillStyle = '#a87444'; c.fillRect(0, 0, w, h); c.strokeStyle = '#5f4026'; c.lineWidth = h * 0.08; c.strokeRect(5, 5, w - 10, h - 10); words(c, 'CAMP YARD', w / 2, h * 0.38, h * 0.34, '#ffe9c0'); words(c, 'please feed the fire', w / 2, h * 0.72, h * 0.2, '#ffd23f'); });
  const sp = new Kit(); for (const s of [-1, 1]) sp.rod([-19.2 + s * 3, 0, 12 - s * 4], [-19.2 + s * 3, 9.6, 12 - s * 4], 0.4, BARK[2]); group.add(sp.mesh());
}

function sky(course, group) {
  const M = new THREE.Mesh(new THREE.SphereGeometry(46, 32, 20), glow('#fff6d8', { fog: false })); M.position.set(-420, 430, 900); group.add(M);
  // The Golf Cart, a constellation hardly anyone knows, over the stargazing hill.
  const S = [[-52, 0], [-34, 0], [30, 0], [48, 0], [52, 22], [18, 26], [12, 62], [-40, 64], [-36, 26], [-56, 22]], y0 = 210, z0 = -620, x0 = 100, k = new Kit(), at = ([x, y]) => [x0 - x * 2.4, y0 + y * 2.4, z0];
  S.forEach((p, i) => { const a = at(p), b = at(S[(i + 1) % S.length]); k.rod(a, b, 0.5, '#8fa4e8').ball(...a, 4.4, '#fff6d0'); });
  for (const c of [-43, 39]) for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283, b = ((i + 1) / 7) * 6.283; k.rod(at([c + Math.cos(a) * 9, -8 + Math.sin(a) * 9]), at([c + Math.cos(b) * 9, -8 + Math.sin(b) * 9]), 0.5, '#8fa4e8').ball(...at([c + Math.cos(a) * 9, -8 + Math.sin(a) * 9]), 2.6, '#fff6d0'); }
  const m = k.mesh({ outline: 0, shadow: false }); m.material = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }); group.add(m);
  // Fireflies.
  const n = 70, f = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.22), glow('#d8ff7a'), n), q = new THREE.Matrix4(), Y = course.yard; f.frustumCulled = false; group.add(f);
  return (time) => { for (let i = 0; i < n; i++) { const x = Y.x0 + 8 + hash(i, 1) * (Y.x1 - Y.x0 - 16) + Math.sin(time * 0.5 + i) * 4, z = Y.z0 + 8 + hash(i, 2) * (Y.z1 - Y.z0 - 16) + Math.cos(time * 0.4 + i * 2) * 4, b = Math.max(0, Math.sin(time * 1.4 + i * 1.7)); f.setMatrixAt(i, q.makeScale(b, b, b).setPosition(x, course.heightAt(x, z) + 3 + hash(i, 3) * 6 + Math.sin(time + i) * 1.2, z)); } f.instanceMatrix.needsUpdate = true; };
}

export default function build(course) {
  const group = new THREE.Group(), Y = course.yard;
  gardenFence(group, Y, ['#6b6078', '#625870', '#746a82', '#685e76'], '#554c64');
  house(group, 47, -165, { wall: '#56608c', roof: '#3c3654', pane: '#ffd27a', grass: '#27523a', trim: '#8a94c0', shutter: '#2f4a6a' });
  farTrees(group, treeRing(Y, 11, 9), { bark: '#3c3040', leaves: ['#2a5a40', '#234e38', '#2f6446', '#25523c', '#326a4a'] });
  borders(course, group);
  bedding(course, group);
  tent(course, group);
  trail(course, group);
  site(course, group);
  const parts = [campfire(course, group), sky(course, group)], runners = [];
  const pose = drawMovers(course, group, {
    flap() { const k = new Kit(), w = course.tent.flap - 0.3; for (let i = 0; i < 6; i++) k.round(-w + (i + 0.5) * (w / 3), -4.3, 0, w / 3 - 0.05, 8.4, 0.5, 0.2, i & 1 ? '#c85a1e' : '#d8682a'); k.cyl(0, 0, 0, 0.35, 0.35, w * 2, '#fff2d8', 10, 0, 0, Math.PI / 2); for (let i = 0; i < 9; i++) k.box(0, -0.8 - i * 0.9, 0.3, 0.5, 0.4, 0.14, '#fff2d8').box(0, -0.8 - i * 0.9, -0.3, 0.5, 0.4, 0.14, '#fff2d8'); return k.mesh(); },
    sticks() {
      const k = new Kit(), S = course.sticks;
      for (let i = 0; i < S.n; i++) k.within(mat4(0, 0, 0, 0, (i / S.n) * Math.PI * 2, 0), (q) => {
        q.tube([[0, 1.7, S.r1 + 0.4], [0.15, 1.5, 26], [-0.15, 1.7, 18], [0, 1.6, S.r0]], 0.36, BARK[i], 14, 8).rod([0.1, 1.6, 23], [1.2, 2.7, 24.6], 0.2, BARK[i], 0.12);
        // Toasted on the side by the fire.
        for (const [z, r] of [[S.r0 + 0.9, 1.15], [S.r0 + 3.2, 1.05]]) q.add(new THREE.CylinderGeometry(r, r, 1.9, 18, 3), (x, y, zz) => (zz < z - 0.3 ? '#c8843a' : zz < z + 0.4 ? '#f0cf98' : '#fffaf0'), mat4(0, 1.65, z, Math.PI / 2));
        q.torus(0, 1.6, S.r1 - 2, 0.5, 0.24, ['#ff7a5a', '#7ac0ff', '#ffd23f'][i], 0);
      });
      return k.mesh();
    },
    raccoon(m) { const g = new THREE.Group(), r = raccoon(); g.add(r); runners.push({ r, m }); return g; },
  });
  return { group, update(time, tick) {
    const t = tick ?? time * 60;
    pose(time, tick); for (const p of parts) p(time);
    for (const { r, m } of runners) { const u = ((t / 60 / m.period + (m.offset || 0)) % 1 + 1) % 1; r.rotation.y = u < 0.5 ? 0 : Math.PI; r.position.y = Math.abs(Math.sin(time * 9 + m.x)) * 0.3; }
  } };
}
