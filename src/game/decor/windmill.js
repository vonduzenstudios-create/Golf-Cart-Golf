// Windmill Wharf scenery: the pier and its brick walls, the windmill and its sails, crab crates, the dock crane, the
// loop-the-loop, the boat shed, the lighthouse and the boats out at sea. Colliders live in shared/courses/windmill.js; this only draws.
import * as THREE from 'three';
import { vcolMat, paint, merge, mat4, addOutline } from '../toon.js';
import { qMul, qYaw, qFromAxisAngle } from '../../../shared/math.js';
import { moverAngle, moverPos } from '../../../shared/sim.js';
import { Kit, deckMat, build as model, banks, pipes, many, chevrons, solidsOf, hash } from '../puzzle-kit.js';

const deckQ = (d) => d.q || qMul(qYaw(d.yaw), qFromAxisAngle({ x: 1, y: 0, z: 0 }, d.pitch));

// One instanced mesh for every deck of a kind, from a unit (-1..1) geometry scaled by the deck's half sizes.
function instanced(list, geo, mat) {
  const mesh = new THREE.InstancedMesh(geo, mat, list.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  list.forEach((d, i) => {
    const dq = deckQ(d);
    q.set(dq.x, dq.y, dq.z, dq.w);
    m.compose(new THREE.Vector3(d.x, d.y, d.z), q, new THREE.Vector3(d.hx, d.hy, d.hz));
    mesh.setMatrixAt(i, m);
  });
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

// A box spanning a deck exactly, with its own colours (for the few big one-off pieces).
function deckBox(d, color) {
  const dq = deckQ(d);
  const m = new THREE.Matrix4().compose(new THREE.Vector3(d.x, d.y, d.z), new THREE.Quaternion(dq.x, dq.y, dq.z, dq.w), new THREE.Vector3(1, 1, 1));
  return paint(new THREE.BoxGeometry(d.hx * 2, d.hy * 2, d.hz * 2), color, m);
}

function sails(course, mover) {
  const S = mover.sail;
  const g = new THREE.Group();
  g.position.set(mover.x, mover.y, mover.z);
  const parts = [];
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    const arm = new THREE.Matrix4().makeRotationZ(a);
    const at = (x, y, z, geo, color) => parts.push(paint(geo, color, arm.clone().multiply(mat4(x, y, z))));
    const mid = (S.inner + S.len) / 2, L = S.len - S.inner;
    at(0, mid, 0.05, new THREE.BoxGeometry(0.5, L + 1, 0.5), '#7a5232'); // spar
    // Lattice sail: a frame with slats, one side filled with red and white canvas.
    at(-S.w / 2 + 0.12, mid + 0.4, 0, new THREE.BoxGeometry(0.22, L - 0.6, 0.3), '#8a6238');
    at(S.w / 2 - 0.12, mid + 0.4, 0, new THREE.BoxGeometry(0.22, L - 0.6, 0.3), '#8a6238');
    for (let i = 0; i < 9; i++) at(0, S.inner + 1 + (i * (L - 1.4)) / 8, 0, new THREE.BoxGeometry(S.w, 0.18, 0.28), '#8a6238');
    for (let i = 0; i < 8; i++) at(0, S.inner + 1.7 + (i * (L - 1.4)) / 8, -0.12, new THREE.BoxGeometry(S.w - 0.3, (L - 1.4) / 8 - 0.25, 0.1), i % 2 ? '#f4efe4' : '#e04a3a');
  }
  parts.push(paint(new THREE.CylinderGeometry(1.3, 1.5, 1.2, 12), '#5a3a22', mat4(0, 0, 0.2, Math.PI / 2)));
  parts.push(paint(new THREE.SphereGeometry(0.8, 10, 8), '#ffd23f', mat4(0, 0, -0.5)));
  const mesh = new THREE.Mesh(merge(parts), vcolMat());
  mesh.castShadow = true;
  addOutline(mesh, 0.05);
  g.add(mesh);
  return { group: g, mover };
}

function millBody(course) {
  const M = course.mill, cz = (M.z0 + M.z1) / 2, depth = M.z1 - M.z0;
  const parts = [];
  // The base: white clapboard with red trim, a stone arch round the tunnel.
  for (const d of course.decks.filter((k) => k.kind === 'mill')) parts.push(deckBox(d, (x, y) => (Math.floor(y / 1.2) % 2 ? '#f6f1e6' : '#e9e2d2')));
  parts.push(paint(new THREE.BoxGeometry(M.hw * 2 + 0.6, 0.8, depth + 0.6), '#c8402f', mat4(0, M.top, cz)));
  parts.push(paint(new THREE.BoxGeometry(M.hw * 2 + 0.4, 1.0, depth + 0.4), '#8b8f98', mat4(0, 0.5, cz)));
  for (const sx of [-1, 1]) parts.push(paint(new THREE.BoxGeometry(1.2, M.tunnelH + 0.6, 0.6), '#9aa0aa', mat4(sx * (M.tunnelHW + 0.5), M.tunnelH / 2, M.z0 - 0.3)));
  parts.push(paint(new THREE.BoxGeometry(M.tunnelHW * 2 + 2.2, 1.2, 0.6), '#9aa0aa', mat4(0, M.tunnelH + 0.5, M.z0 - 0.3)));
  for (const sx of [-1, 1]) parts.push(paint(new THREE.BoxGeometry(1.2, M.tunnelH + 0.6, 0.6), '#9aa0aa', mat4(sx * (M.tunnelHW + 0.5), M.tunnelH / 2, M.z1 + 0.3)));
  parts.push(paint(new THREE.BoxGeometry(M.tunnelHW * 2 + 2.2, 1.2, 0.6), '#9aa0aa', mat4(0, M.tunnelH + 0.5, M.z1 + 0.3)));
  // Windows and a little door on the front.
  for (const [x, y] of [[-10, 12], [10, 12], [-10, 4.5], [10, 4.5]]) {
    parts.push(paint(new THREE.BoxGeometry(2.6, 3, 0.3), '#c8402f', mat4(x, y, M.z0 - 0.15)));
    parts.push(paint(new THREE.BoxGeometry(2, 2.4, 0.35), '#3a6ea8', mat4(x, y, M.z0 - 0.2)));
  }
  // The tower: a tapered eight-sided cap that the sails hang from, and a red roof.
  parts.push(paint(new THREE.CylinderGeometry(5.6, 7.4, 10, 8), (x, y) => (Math.floor(y / 1.4) % 2 ? '#f6f1e6' : '#ece4d4'), mat4(0, M.top + 5.4, cz, 0, Math.PI / 8)));
  parts.push(paint(new THREE.ConeGeometry(6.8, 6.4, 8), '#d4463a', mat4(0, M.top + 13.6, cz, 0, Math.PI / 8)));
  parts.push(paint(new THREE.CylinderGeometry(0.25, 0.25, 3, 6), '#5a3a22', mat4(0, M.top + 18.5, cz)));
  parts.push(paint(new THREE.ConeGeometry(0.9, 1.6, 4), '#ffd23f', mat4(0, M.top + 20.5, cz)));
  // The axle housing the sails turn on.
  parts.push(paint(new THREE.BoxGeometry(3, 3, 3), '#c8402f', mat4(0, 15.3, M.z0 - 0.2)));
  const mesh = new THREE.Mesh(merge(parts), vcolMat());
  mesh.castShadow = mesh.receiveShadow = true;
  addOutline(mesh, 0.06);
  return mesh;
}

const WOOD = ['#b98a55', '#a97b48', '#c4965f', '#9c7040'];
/** Crab crates stacked along each half wall, with ropes and a few crabs peeking out. */
function crates(course) {
  return model((k) => {
    for (const d of course.decks.filter((q) => q.kind === 'crates')) k.within(mat4(d.x, 0, d.z, 0, d.yaw, 0), () => {
      const n = Math.round((d.hz * 2) / 2.3), L = (d.hz * 2) / n;
      for (let i = 0; i < n; i++) for (const up of i % 3 === 1 ? [0, 1] : [0]) {
        const z = -d.hz + (i + 0.5) * L, y = 1.35 + up * 2.3, c = WOOD[(i + up) % 4];
        k.box(0, y - 0.05, z, 1.8, 2.4, L - 0.25, '#5b4630');
        for (let s = -1; s <= 1; s++) { k.box(0, y + s * 0.85, z, 2.1, 0.42, L - 0.12, c); }
        for (const e of [-1, 1]) k.box(0, y, z + e * (L / 2 - 0.2), 2.15, 2.5, 0.28, '#8a6238');
        if ((i + up) % 2 === 0) k.ball(1.05, y + 0.4, z, 0.42, '#e8553f', 0.7).ball(1.35, y + 0.75, z - 0.16, 0.09, '#1b1726').ball(1.35, y + 0.75, z + 0.16, 0.09, '#1b1726');
      }
      k.torus(-1.15, 1.6, d.hz * 0.4, 0.62, 0.16, '#e9dcb8', 0, Math.PI / 2);
    });
  });
}

/** The dock crane: a gantry over the lane with a trolley that carries the container. */
function crane(course) {
  const C = course.crane, group = new THREE.Group(), y = 13;
  group.add(model((k) => {
    for (const d of course.decks.filter((q) => q.kind === 'dock')) {
      k.box(d.x, 1.6, d.z, 2.2, 3.4, d.hz * 2 + 0.1, '#7d8794').box(d.x, 3.35, d.z, 2.5, 0.3, d.hz * 2 + 0.3, '#ffd23f');
    }
    for (const z of [84.5, 111.5]) for (const s of [-1, 1]) {
      k.box(C.x + s * 2.6, y / 2 - 1, z, 0.9, y + 2, 0.9, '#f2a51d', 0, 0, s * 0.1);
      for (let i = 0; i < 4; i++) k.box(C.x, 2.5 + i * 3, z, 5.6 - i * 0.5, 0.35, 0.35, '#d98a12', 0, 0, i % 2 ? 0.5 : -0.5);
    }
    for (const s of [-1, 1]) {
      k.box(C.x + s * 1.9, y + 0.2, 98, 0.7, 1.4, 36, '#f2a51d');
      for (let i = 0; i < 12; i++) k.box(C.x + s * 1.9, y + 1.2, 82 + i * 3, 0.2, 1.9, 0.2, '#d98a12', i % 2 ? 0.7 : -0.7);
      k.box(C.x + s * 1.9, y + 2, 98, 0.3, 0.3, 36, '#d98a12');
    }
    k.round(C.x + 4.2, y + 0.5, 84, 3.4, 3.2, 3.4, 0.3, '#e04a3a').box(C.x + 4.2, y + 0.9, 82.2, 2.6, 1.5, 0.2, '#bfe9ff');
  }));
  const m = course.movers.find((q) => q.id === 'container');
  const box = model((k) => {
    k.box(0, 0, 0, 3.1, 4, 8.1, '#2f7fc4');
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) k.box(s * 1.6, 0, -3.6 + i * 0.9, 0.18, 3.5, 0.4, '#246aa8');
    for (const z of [-4.05, 4.05]) { k.box(0, 0, z, 3.2, 4.1, 0.2, '#f4efe4').box(-0.5, 0, z * 1.03, 0.12, 3.4, 0.12, '#7d8794').box(0.5, 0, z * 1.03, 0.12, 3.4, 0.12, '#7d8794'); }
    for (const s of [-1, 1]) for (const e of [-1, 1]) k.box(s * 1.6, e * 2, 0, 0.35, 0.35, 8.3, '#1f5688').tube([[s * 1.4, 2, e * 3.6], [0, 9.6, 0]], 0.08, '#3b3a40', 2, 5);
    k.box(0, 10, 0, 4.4, 0.9, 3, '#e04a3a').cyl(0, 9.5, 0, 0.5, 0.5, 1, '#3b3a40', 10, 0, 0, Math.PI / 2);
  });
  group.add(box);
  return { group, update(tick) { const p = moverPos(m, tick); box.position.set(p.x, p.y, p.z); } };
}

/** The boat shed: striped walls, posts and a slatted roof you can see down through. */
function shed(course) {
  const T = course.shed, w = T.x1 - T.x0, cx = (T.x0 + T.x1) / 2, len = T.z1 - T.z0;
  return model((k) => {
    const boards = (x, y, z) => (Math.floor(z / 1.4 + 100) % 2 ? '#4f9fd0' : '#f6f1e6');
    for (const d of course.decks.filter((q) => q.kind === 'shedwall')) {
      k.add(new THREE.BoxGeometry(0.8, 3, len, 1, 1, Math.round(len / 1.4)), boards, mat4(d.x, 1.5, d.z)).box(d.x, 3.1, d.z, 1.1, 0.3, len, '#f6f1e6');
      for (let i = 0; i <= 6; i++) k.box(d.x, T.h / 2, T.z0 + (i * len) / 6, 0.7, T.h, 0.7, '#8a6238');
      k.box(d.x, T.h, d.z, 0.8, 0.6, len + 1, '#8a6238');
    }
    for (const d of course.decks.filter((q) => q.kind === 'portal')) k.add(new THREE.BoxGeometry(d.hx * 2, d.hy * 2, d.hz * 2, Math.max(1, Math.round(d.hx * 1.4)), 1, 1), (x) => (Math.floor(x / 1.4 + 100) % 2 ? '#4f9fd0' : '#f6f1e6'), deckMat(d));
    // Gable ends with a sign, rafters, and roof boards with gaps between them.
    for (const z of [T.z0, T.z1]) {
      const tri = new THREE.Shape(); tri.moveTo(-w / 2 - 1.6, 0); tri.lineTo(w / 2 + 1.6, 0); tri.lineTo(0, 5.2);
      k.add(new THREE.ExtrudeGeometry(tri, { depth: 0.8, bevelEnabled: false }), '#f6f1e6', mat4(cx, T.h, z - 0.4));
      k.torus(cx, T.h + 1.9, z - Math.sign(cx * 0 + (z === T.z0 ? 1 : -1)) * 0.7, 1.1, 0.34, (x, y) => (Math.floor((Math.atan2(y - T.h - 1.9, x - cx) + 7) * 1.3) % 2 ? '#e04a3a' : '#ffffff'), 0);
      k.box(cx, T.h - 0.2, z, w + 1.4, 0.9, 1.4, '#e04a3a');
    }
    const slope = Math.atan2(5.2, w / 2 + 1.6), L = Math.hypot(5.2, w / 2 + 1.6);
    for (const s of [-1, 1]) for (let i = 0; i < 17; i++) k.box(cx + (s * (w / 2 + 1.6)) / 2, T.h + 2.8, T.z0 + 1 + (i * (len - 2)) / 16, L, 0.25, 1.5, i % 2 ? '#d4463a' : '#c23a30', 0, 0, -s * slope);
    k.box(cx, T.h + 5.4, (T.z0 + T.z1) / 2, 0.8, 0.5, len + 1, '#8a6238');
    // The boats up on their stands.
    for (const b of course.boats) k.within(mat4(b.x, 0, b.z, 0, b.yaw, 0), () => {
      const hull = (y, r, c) => k.add(new THREE.CylinderGeometry(r, r * 0.86, 1, 4, 1), c, mat4(0, y, 0, 0, 0, 0, 1, 1, 1));
      void hull;
      const ring = (y, a, l) => [[0, y, -l], [a, y, -l * 0.6], [a, y, l * 0.5], [a * 0.8, y, l * 0.98], [-a * 0.8, y, l * 0.98], [-a, y, l * 0.5], [-a, y, -l * 0.6]];
      const skin = (r0, r1, c) => { for (let i = 0; i < 7; i++) { const g = new THREE.BufferGeometry(), a = r0[i], b = r0[(i + 1) % 7], e = r1[i], f = r1[(i + 1) % 7]; g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...e, ...b, ...f, ...e], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(18), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2)); k.add(g, c); } };
      skin(ring(0.3, 0.7, 4), ring(1.7, 1.6, 5), '#2f7fc4'); skin(ring(1.7, 1.6, 5), ring(2.7, 1.8, 5.4), '#fdfaf2'); skin(ring(2.7, 1.8, 5.4), ring(2.2, 1.5, 4.8), '#c4965f'); skin(ring(2.2, 1.5, 4.8), ring(2.1, 0.01, 0.01), '#a97b48');
      k.box(0, 2.6, 1.6, 3.2, 0.2, 0.8, '#8a6238').box(0, 2.6, -1.4, 2.9, 0.2, 0.8, '#8a6238').box(0, 0.25, 2, 2.6, 0.5, 0.5, '#6b4a2c').box(0, 0.25, -2, 2.6, 0.5, 0.5, '#6b4a2c');
      k.cyl(0.6, 2.9, 0.4, 0.09, 0.09, 6.4, '#c4965f', 6, 1.45, 0.12, 0).round(0, 3.1, 5, 0.9, 1.3, 0.9, 0.2, '#ff7a3d');
    });
  }, { side: THREE.DoubleSide });
}

function lighthouse(course) {
  const L = course.light, group = new THREE.Group(), m = course.movers.find((q) => q.id === 'arm');
  group.add(model((k) => {
    k.within(mat4(L.x, 0, L.z), () => {
      k.lathe(0, 0, 0, [[0, 0], [3.1, 0], [3.1, 0.6], [2.95, 0.7], [2.9, 3]], '#8b8f98', 24);
      for (let i = 0; i < 6; i++) { const a = 2.7 - i * 0.2, b = a - 0.2; k.lathe(0, 3 + i * 3, 0, [[a, 0], [b, 3]], i % 2 ? '#fdfaf2' : '#e04a3a', 24); }
      k.cyl(0, 21.2, 0, 2.3, 1.6, 0.6, '#3b3a40', 20).torus(0, 22.3, 0, 2.2, 0.08, '#fdfaf2');
      for (let i = 0; i < 10; i++) k.cyl(Math.cos(i * 0.628) * 2.2, 21.9, Math.sin(i * 0.628) * 2.2, 0.06, 0.06, 1, '#fdfaf2', 5);
      k.cyl(0, 22.9, 0, 1.1, 1.1, 2.6, '#fff3a8', 12).lathe(0, 24.2, 0, [[1.7, 0], [1.2, 0.8], [0, 1.9]], '#e04a3a', 16).ball(0, 26.2, 0, 0.3, '#ffd23f');
      for (let i = 0; i < 4; i++) k.round(0, 8.5 + i * 3.4, -2.3 + i * 0.22, 0.9, 1.4, 0.6, 0.15, '#3a6ea8');
      k.round(0, 1.4, -2.9, 1.5, 2.6, 0.5, 0.2, '#3a6ea8');
    });
  }));
  // The sweeping arm: a painted boom on a collar, and the lamp's beam turning with it.
  const arm = new THREE.Group();
  arm.add(model((k) => {
    k.torus(0, 0.2, 0, 3.15, 0.35, '#ffd23f').box(6.2, 0, 0, 8.2, 2.1, 0.8, '#fdfaf2');
    for (let i = 0; i < 5; i++) k.box(3 + i * 1.7, 0, 0, 0.8, 2.16, 0.86, '#e04a3a');
    k.cyl(10.2, 0, 0, 0.9, 0.9, 2.2, '#ffd23f', 14).ball(10.2, 1.3, 0, 0.45, '#fff3a8');
  }));
  const beam = new THREE.Mesh(new THREE.ConeGeometry(4.5, 46, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#fff3a8', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
  beam.rotation.z = Math.PI / 2; beam.position.set(23, 21, 0);
  arm.add(beam); group.add(arm);
  arm.position.set(m.x, m.y, m.z);
  return { group, update(tick) { arm.rotation.y = moverAngle(m, tick); } };
}

let boats0 = null;
function pier(course) {
  const group = new THREE.Group(), sea = course.seaY;
  const edge = course.decks.filter((d) => d.kind === 'lanewall' || d.kind === 'bank');
  group.add(model((k) => {
    edge.forEach((d, i) => {
      k.within(mat4(d.x, 0, d.z, 0, d.yaw, 0), () => { k.box(0, -0.75, 0, 1.5, 1.4, d.hz * 2, '#8a6238').box(0, -1.7, 0, 0.9, 0.5, d.hz * 2, '#6b4a2c'); });
      if (i % 3 === 0) k.cyl(d.x, (sea - 3) / 2 - 0.4, d.z, 0.5, 0.6, -sea + 3, '#6b4a2c', 8).cyl(d.x, sea + 0.5, d.z, 0.66, 0.66, 0.7, '#4f7a5a', 8);
    });
    // Planks and rope rails on the boardwalk over the gap.
    const g = course.pits[0];
    for (let i = 0; i < 9; i++) k.box(g.x0 - 0.4 + i * 1.35, 0.06, 98, 1.15, 0.16, 7.9, WOOD[i % 4]);
    for (const z of [94, 102]) for (const x of [g.x0, g.x1]) k.cyl(x, 1, z, 0.28, 0.32, 2.4, '#8a6238', 8).ball(x, 2.3, z, 0.36, '#fdfaf2');
    for (const z of [94, 102]) k.tube([[g.x0, 1.9, z], [(g.x0 + g.x1) / 2, 1.3, z], [g.x1, 1.9, z]], 0.12, '#e9dcb8', 10);
    for (const x of [g.x0 + 0.5, g.x1 - 0.5]) for (const z of [88, 108]) k.cyl(x, -3.5, z, 0.5, 0.6, 7, '#6b4a2c', 8);
  }));
  const water = new THREE.Mesh(new THREE.CircleGeometry(900, 48), new THREE.MeshToonMaterial({ color: 0x2e9fd8 }));
  water.rotation.x = -Math.PI / 2; water.position.y = sea;
  group.add(water);
  group.add(model((k) => {
    for (const I of course.islets) k.lathe(I.x, sea, I.z, [[I.r * 1.05, 0], [I.r * 0.92, 0.7], [I.r * 0.7, 1.5], [0, 1.9]], '#f2dc9e', 20).cyl(I.x, sea + 0.04, I.z, I.r * 1.2, I.r * 1.2, 0.06, '#bfe9f7', 24);
  }, { outline: 0 }));
  // Bunting strung between poles, all along the outer walls.
  group.add(model((k) => {
    const cols = ['#ff4b3e', '#ffd23f', '#3fa7ff', '#7be36b', '#fdfaf2'];
    const string = (pts) => pts.forEach(([x, z], i) => {
      k.cyl(x, 3.6, z, 0.16, 0.2, 7.6, '#fdfaf2', 8).ball(x, 7.6, z, 0.35, '#ffd23f');
      if (!i) return;
      const [px, pz] = pts[i - 1], n = 9, yaw = Math.atan2(x - px, z - pz);
      for (let j = 1; j < n; j++) { const u = j / n, y = 7.2 - Math.sin(u * Math.PI) * 1.5; k.add(new THREE.ConeGeometry(0.5, 1, 3), cols[(i + j) % 5], mat4(px + (x - px) * u, y - 0.5, pz + (z - pz) * u, Math.PI, yaw + Math.PI / 2, 0, 1, 1, 0.2)); }
      k.tube([[px, 7.3, pz], [(x + px) / 2, 5.75, (z + pz) / 2], [x, 7.3, z]], 0.05, '#fdfaf2', 8, 4);
    });
    string([[-12.4, -10], [-12.4, 8], [-12.4, 26], [-12.4, 44], [-12.4, 62]]); string([[12.4, -10], [12.4, 8], [12.4, 26], [12.4, 44], [12.4, 62]]);
    string([[108.4, 128], [108.4, 146], [108.4, 164], [108.4, 182], [108.4, 200], [108.4, 218]]);
    string([[-22.4, 153], [-22.4, 175], [-22.4, 197]]); string([[22.4, 153], [22.4, 175], [22.4, 197]]);
  }, { outline: 0 }));
  const posts = solidsOf(course, 'mooring');
  group.add(many(posts.map((p) => [p.x, 0, p.z]), (k) => {
    k.lathe(0, 0, 0, [[1.5, 0], [1.35, 0.4], [1, 0.8], [1, 2], [1.5, 2.5], [1.4, 3], [0, 3.2]], '#3b3a40', 18);
    for (let i = 0; i < 3; i++) k.torus(0, 1 + i * 0.32, 0, 1.12, 0.2, '#e9dcb8');
  }));
  const boatGeo = new Kit();
  boatGeo.lathe(0, 0, 0, [[0, -0.6], [1.6, 0], [2, 1.2]], '#ffffff', 4).box(0, 1.2, 0, 2.6, 0.3, 6, '#c4965f').box(0, 0.9, 0, 3, 0.4, 7.4, '#3fa7ff').cyl(0, 6, 0.5, 0.14, 0.18, 10, '#6b4a2c', 6);
  boatGeo.add(new THREE.ConeGeometry(3.4, 8.4, 3), '#ff6b5a', mat4(0, 6.6, -1.2, 0, Math.PI / 2, 0, 0.12, 1, 1)).add(new THREE.ConeGeometry(2.2, 6.6, 3), '#fdfaf2', mat4(0, 5.6, 2, 0, -Math.PI / 2, 0, 0.12, 1, 1));
  const boats = [[-70, 60], [150, 180], [-65, 240], [80, 30], [40, 300]].map(([x, z], i) => { const b = i ? boats0.clone() : (boats0 = boatGeo.mesh()); b.position.set(x, sea + 0.4, z); b.rotation.y = i * 1.7; group.add(b); return b; });
  // Gulls wheeling over the pier.
  const gull = new Kit();
  gull.ball(0, 0, 0, 0.4, '#ffffff', 0.8, 2).add(new THREE.ConeGeometry(0.13, 0.5, 5), '#ffb020', mat4(0, 0, 1, Math.PI / 2));
  for (const s of [-1, 1]) gull.box(s * 0.9, 0.3, 0, 1.5, 0.08, 0.6, '#ffffff', 0, 0, s * 0.45).box(s * 2, 0.45, 0, 1.2, 0.08, 0.45, '#9aa0aa', 0, 0, -s * 0.2);
  const g0 = gull.mesh({ outline: 0.03 });
  const gulls = [0, 1, 2, 3, 4, 5].map((i) => { const g = i ? g0.clone() : g0; group.add(g); return g; });
  return {
    group,
    update(t) {
      boats.forEach((b, i) => { b.position.y = sea + 0.4 + Math.sin(t * 1.1 + i * 1.3) * 0.25; b.rotation.z = Math.sin(t * 0.9 + i * 1.3) * 0.06; });
      gulls.forEach((g, i) => { const a = t * (0.22 + hash(i, 1) * 0.12) + i * 2, r = 22 + hash(i, 2) * 26; g.position.set(40 + Math.cos(a) * r * 1.6, 20 + hash(i, 3) * 9 + Math.sin(t + i) * 1.2, 130 + Math.sin(a) * r * 1.8); g.rotation.set(0, -a, 0.25); });
    },
  };
}
export default function build(course) {
  const group = new THREE.Group();
  const mat = vcolMat();
  const brick = merge([
    paint(new THREE.BoxGeometry(2, 1.7, 2, 1, 4, 3), (x, y, z) => (Math.floor((y + 1) * 2.4) % 2 === Math.floor(z * 1.5 + 9) % 2 ? '#c4553f' : '#b04a37'), mat4(0, -0.15, 0)),
    paint(new THREE.BoxGeometry(2.5, 0.26, 2.02), '#f4efe4', mat4(0, 0.87, 0)),
  ]);
  group.add(instanced(course.decks.filter((d) => d.kind === 'lanewall' || d.kind === 'brick'), brick, mat));
  group.add(banks(course, { body: '#2f7fc4', stripe: '#ffd23f' }));
  // The loop: a bright track with white guard rails, held up by a steel frame.
  const track = merge([paint(new THREE.BoxGeometry(2, 2, 2), '#ffd23f'), paint(new THREE.BoxGeometry(1.7, 0.3, 2.04), '#ff7a3d', mat4(0, 0.9, 0))]);
  group.add(instanced(course.decks.filter((d) => d.kind === 'loop'), track, mat));
  group.add(instanced(course.decks.filter((d) => d.kind === 'looprail'), paint(new THREE.BoxGeometry(2, 2, 2), '#ffffff'), mat));
  const L = course.loop;
  group.add(model((k) => {
    for (const x of [L.x0 - L.w / 2 - 1.4, L.x1 + L.w / 2 + 1.4]) {
      for (const s of [-1, 1]) k.cyl(x, L.R * 1.05, L.z + s * L.R * 0.45, 0.32, 0.38, L.R * 2.3, '#3fa7ff', 10, s * 0.42);
      for (const y of [3.4, 7]) k.cyl(x, y, L.z, 0.18, 0.18, 9.4 - y * 0.75, '#2a86d6', 8, Math.PI / 2);
    }
    k.cyl((L.x0 + L.x1) / 2, L.R * 2 + 0.8, L.z, 0.3, 0.3, L.x1 - L.x0 + L.w + 3.4, '#3fa7ff', 10, 0, 0, Math.PI / 2);
  }));
  group.add(millBody(course), crates(course), shed(course));
  const cr = crane(course), lh = lighthouse(course), pr = pier(course);
  group.add(cr.group, lh.group, pr.group);
  const tubes = pipes(course);
  group.add(tubes.group);
  const chev = chevrons(course, course.strips[0], { x: 0, z: 1 }, ['#ffd23f', '#ff4b3e']);
  group.add(chev.group);
  const sail = sails(course, course.movers.find((m) => m.id === 'sails'));
  group.add(sail.group);
  return {
    group,
    // `tick` is the simulation tick (fractional is fine), so moving parts sit exactly where their colliders are.
    update(time, tick) {
      const t = tick ?? time * 60;
      sail.group.rotation.z = moverAngle(sail.mover, t);
      cr.update(t); lh.update(t); pr.update(time); tubes.update(time); chev.update(time);
    },
  };
}
