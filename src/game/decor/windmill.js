// Windmill Wharf scenery: brick border walls, the windmill and its spinning sails, the loop-the-loop, the tunnel,
// the speed strip, and the pier standing in the sea. Colliders live in shared/courses/windmill.js; this only draws.
import * as THREE from 'three';
import { vcolMat, paint, merge, mat4, addOutline } from '../toon.js';
import { qMul, qYaw, qFromAxisAngle } from '../../../shared/math.js';
import { moverAngle } from '../../../shared/sim.js';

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
  parts.push(paint(new THREE.CylinderGeometry(7, 11, 10, 8), (x, y) => (Math.floor(y / 1.4) % 2 ? '#f6f1e6' : '#ece4d4'), mat4(0, M.top + 5.4, cz, 0, Math.PI / 8)));
  parts.push(paint(new THREE.ConeGeometry(8.6, 7, 8), '#d4463a', mat4(0, M.top + 13.9, cz, 0, Math.PI / 8)));
  parts.push(paint(new THREE.CylinderGeometry(0.25, 0.25, 3, 6), '#5a3a22', mat4(0, M.top + 18.5, cz)));
  parts.push(paint(new THREE.ConeGeometry(0.9, 1.6, 4), '#ffd23f', mat4(0, M.top + 20.5, cz)));
  // The axle housing the sails turn on.
  parts.push(paint(new THREE.BoxGeometry(3, 3, 3), '#c8402f', mat4(0, 15.3, M.z0 - 0.2)));
  const mesh = new THREE.Mesh(merge(parts), vcolMat());
  mesh.castShadow = mesh.receiveShadow = true;
  addOutline(mesh, 0.06);
  return mesh;
}

function tunnel(course) {
  const parts = [];
  const stone = (x, y, z) => ((Math.floor(x / 1.6) + Math.floor(y / 0.9) + Math.floor(z / 1.6)) % 2 ? '#a7a29a' : '#948f87');
  for (const d of course.decks.filter((k) => k.kind === 'portal' || k.kind === 'tunnelwall')) parts.push(deckBox(d, stone));
  for (const d of course.decks.filter((k) => k.kind === 'tunnelroof')) parts.push(deckBox(d, '#6aa04a'));
  // Grass on the roof and a sign over the way in.
  const T = course.tunnel;
  parts.push(paint(new THREE.BoxGeometry(T.x1 - T.x0 + 3, 0.6, T.z1 - T.z0 + 1), '#7cc055', mat4((T.x0 + T.x1) / 2, T.h + 1.1, (T.z0 + T.z1) / 2)));
  parts.push(paint(new THREE.BoxGeometry(9, 2, 0.4), '#ffd23f', mat4((T.x0 + T.x1) / 2, T.h + 3.4, T.z0 - 0.9)));
  parts.push(paint(new THREE.BoxGeometry(8, 1.2, 0.45), '#2a3a5a', mat4((T.x0 + T.x1) / 2, T.h + 3.4, T.z0 - 0.95)));
  const mesh = new THREE.Mesh(merge(parts), vcolMat());
  mesh.castShadow = mesh.receiveShadow = true;
  addOutline(mesh, 0.05);
  return mesh;
}

function pier(course) {
  // Wooden fascia under the carpet edge, pilings down into the sea, and the sea itself.
  const g = new THREE.Group();
  const parts = [];
  const sea = course.seaY;
  for (const d of course.decks.filter((k) => k.kind === 'wall')) {
    if (d.hz < 3) continue;
    const dq = deckQ(d);
    const q = new THREE.Quaternion(dq.x, dq.y, dq.z, dq.w);
    parts.push(paint(new THREE.BoxGeometry(d.hx * 2 + 0.3, 1.4, d.hz * 2), '#8a6238', new THREE.Matrix4().compose(new THREE.Vector3(d.x, -0.7, d.z), q, new THREE.Vector3(1, 1, 1))));
    const n = Math.max(1, Math.round((d.hz * 2) / 9));
    const dir = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    for (let i = 0; i <= n; i++) {
      const t = -d.hz + (i * d.hz * 2) / n;
      parts.push(paint(new THREE.CylinderGeometry(0.55, 0.65, -sea + 2.5, 7), '#6b4a2c', mat4(d.x + dir.x * t, (sea - 2.5) / 2 - 0.2, d.z + dir.z * t)));
    }
  }
  const mesh = new THREE.Mesh(merge(parts), vcolMat());
  mesh.castShadow = true;
  g.add(mesh);
  const water = new THREE.Mesh(new THREE.CircleGeometry(900, 48), new THREE.MeshToonMaterial({ color: 0x2e9fd8 }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = sea;
  g.add(water);
  // Foam rings round the pilings' line and sandy islets with palms.
  const isles = [];
  for (const I of course.islets) {
    isles.push(paint(new THREE.CylinderGeometry(I.r * 0.8, I.r, 2.4, 14), '#f2dc9e', mat4(I.x, sea + 0.4, I.z)));
    isles.push(paint(new THREE.CylinderGeometry(I.r * 1.15, I.r * 1.15, 0.1, 18), '#bfe9f7', mat4(I.x, sea + 0.06, I.z)));
  }
  g.add(new THREE.Mesh(merge(isles), vcolMat()));
  // Sailboats bob out at sea.
  const boatGeo = merge([
    paint(new THREE.BoxGeometry(3, 1.2, 8), '#ffffff', mat4(0, 0.4, 0)),
    paint(new THREE.BoxGeometry(3.1, 0.4, 8.1), '#3fa7ff', mat4(0, -0.1, 0)),
    paint(new THREE.CylinderGeometry(0.15, 0.15, 9, 5), '#6b4a2c', mat4(0, 5, 0.5)),
    paint(new THREE.ConeGeometry(3, 8, 3), '#ff6b5a', mat4(0, 5.6, -0.8, 0, Math.PI / 2, 0, 0.12, 1, 1)),
  ]);
  const boats = [[-110, 60], [120, 180], [-95, 260], [100, -20]].map(([x, z], i) => {
    const b = new THREE.Mesh(boatGeo, vcolMat());
    b.position.set(x, sea + 0.3, z);
    b.rotation.y = i * 1.7;
    b.userData.phase = i * 1.3;
    g.add(b);
    return b;
  });
  g.userData.boats = boats;
  return g;
}

export default function build(course) {
  const group = new THREE.Group();
  const mat = vcolMat();
  const brick = merge([
    paint(new THREE.BoxGeometry(2, 1.7, 2), (x, y, z) => ((Math.floor((y + 1) * 3) + Math.floor(z * 3)) % 2 ? '#c4553f' : '#b04a37'), mat4(0, -0.15, 0)),
    paint(new THREE.BoxGeometry(2.3, 0.3, 2.02), '#f4efe4', mat4(0, 0.85, 0)),
  ]);
  const walls = course.decks.filter((d) => d.kind === 'wall');
  group.add(instanced(walls, brick, mat));
  // The loop: a bright track with white guard rails.
  const loop = course.decks.filter((d) => d.kind === 'loop');
  const track = merge([paint(new THREE.BoxGeometry(2, 2, 2), '#ffd23f'), paint(new THREE.BoxGeometry(1.7, 0.3, 2.04), '#ff7a3d', mat4(0, 0.9, 0))]);
  group.add(instanced(loop, track, mat));
  group.add(instanced(course.decks.filter((d) => d.kind === 'looprail'), paint(new THREE.BoxGeometry(2, 2, 2), '#ffffff'), mat));
  // The loop's support frame: two A-legs either side.
  const L = course.loop, legs = [];
  for (const x of [L.x0 - L.w / 2 - 1.2, L.x1 + L.w / 2 + 1.2]) {
    for (const s of [-1, 1]) legs.push(paint(new THREE.BoxGeometry(0.5, L.R * 2.2, 0.5), '#3fa7ff', mat4(x, L.R * 1.05, L.z + s * L.R * 0.45, s * 0.42)));
  }
  legs.push(paint(new THREE.BoxGeometry(L.x1 - L.x0 + L.w + 3, 0.6, 0.6), '#3fa7ff', mat4((L.x0 + L.x1) / 2, L.R * 2 + 0.4, L.z)));
  group.add(new THREE.Mesh(merge(legs), mat));
  group.add(millBody(course), tunnel(course), pier(course));

  // Speed strip: chevrons that light up in a running sweep.
  const S = course.strip;
  const chevGeo = merge([
    paint(new THREE.PlaneGeometry(0.7, 3), '#ffffff', mat4(-0.9, 0, 0, -Math.PI / 2, 0.75)),
    paint(new THREE.PlaneGeometry(0.7, 3), '#ffffff', mat4(0.9, 0, 0, -Math.PI / 2, -0.75)),
  ]);
  const chevrons = [];
  for (let z = S.z0 + 1.5; z < S.z1 - 1; z += 2.6) {
    const m = new THREE.Mesh(chevGeo, new THREE.MeshBasicMaterial({ color: 0xffd23f, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    m.position.set((S.x0 + S.x1) / 2, course.heightAt((S.x0 + S.x1) / 2, z) + 0.05, z);
    group.add(m);
    chevrons.push(m);
  }

  const spinners = (course.movers || []).map((m) => sails(course, m));
  for (const s of spinners) group.add(s.group);
  const axis = new THREE.Vector3();
  const pierGroup = group.children.find((c) => c.userData.boats);

  return {
    group,
    // `tick` is the simulation tick (fractional is fine), so the sails sit exactly where their colliders are.
    update(time, tick) {
      for (const { group: g, mover } of spinners) {
        axis.set(mover.axis.x, mover.axis.y, mover.axis.z);
        g.quaternion.setFromAxisAngle(axis, moverAngle(mover, tick ?? time * 60));
      }
      chevrons.forEach((c, i) => c.material.color.setHex((Math.floor(time * 8) - i) % chevrons.length === 0 || (Math.floor(time * 8) - i - 1) % chevrons.length === 0 ? 0xff4b3e : 0xffd23f));
      for (const b of pierGroup.userData.boats) {
        b.position.y = -5 + 0.3 + Math.sin(time * 1.1 + b.userData.phase) * 0.25;
        b.rotation.z = Math.sin(time * 0.9 + b.userData.phase) * 0.06;
      }
    },
  };
}
