// Castle Siege scenery: the castle, its drawbridge and quintain, the siege camp and the lake. Colliders live in
// shared/courses/castle.js; this only draws.
import * as THREE from 'three';
import { Bag, blocks, byKind, solidsOf, hullGeo, skirt, sheet, drawMovers, flames, onDeck, tint, hash, box, cyl, cone, ball } from '../adventure-decor-kit.js';
import { mat4, paint, merge, vcolMat } from '../toon.js';

const STONE = ['#a9adb8', '#a0a4b0', '#b3b6bf', '#989ca9'], DARK = ['#8d919e', '#858997', '#979ba7'];
const WOOD = '#8a5f38', RED = '#c8313a', GOLD = '#ffd23f';

function castle(course) {
  const bag = new Bag(), C = course.castle;
  for (const d of byKind(course, 'castle')) blocks(bag, d, STONE, 3.2, 1.5);
  for (const d of byKind(course, 'gatetower')) blocks(bag, d, DARK, 2.4, 1.4);
  for (const d of byKind(course, 'battlement')) {
    blocks(bag, d, STONE, 1.6, 1.2);
    for (let z = -d.hz + 0.8; z < d.hz; z += 2.2) bag.add(box(1.3, 0.8, 1.1), STONE[2], onDeck(d, 0, d.hy + 0.35, z));
  }
  // Crenellations along the walls and the gatehouse.
  const merlon = (x, y, z, s = 1) => bag.add(box(1.7 * s, 1.5 * s, 1.7 * s), STONE[2], x, y, z);
  for (let x = -34; x <= 34; x += 3.2) { if (Math.abs(x) > 12) merlon(x, C.h + 0.7, C.z0 + 0.9); merlon(x, C.h + 0.7, C.z1 + 2.1); }
  for (let z = C.z0 + 6; z < C.z1; z += 3.2) for (const s of [-1, 1]) merlon(s * (C.x + 2.1), C.h + 0.7, z);
  for (const s of [-1, 1]) for (const x of [6.4, 9, 11.6]) { merlon(s * x, 17.7, C.z0 - 0.7); merlon(s * x, 17.7, C.z0 + 5.2); }
  for (const x of [-4, -1.3, 1.3, 4]) merlon(x, 14.6, C.z0 + 0.3, 0.9);
  // Round corner towers with slate cones.
  for (const s of solidsOf(course, 'tower')) {
    bag.add(cyl(s.r, s.r + 0.4, s.hh * 2, 12), (x, y, z) => STONE[Math.floor(hash(Math.floor(Math.atan2(z - s.z, x - s.x) * 2), Math.floor(y / 2) + s.x) * 4)], s.x, s.y, s.z);
    bag.add(cyl(s.r + 0.7, s.r + 0.7, 1.6, 12), DARK[0], s.x, 16.4, s.z);
    bag.add(cone(s.r + 1.1, 8, 12), '#3f5d94', s.x, 21.2, s.z);
    for (let k = 0; k < 3; k++) bag.add(box(0.6, 1.9, 0.6), '#2a2d38', s.x + Math.sin(k * 2.1 + 3) * s.r, 9 + k * 1.5, s.z + Math.cos(k * 2.1 + 3) * s.r);
  }
  // Raised portcullis in the gate arch, and chains' windlass beams.
  for (let x = -4.8; x <= 4.8; x += 1.6) bag.add(box(0.28, 2.6, 0.28), '#3b3f4b', x, C.gateH - 0.2, C.z0 + 2);
  bag.add(box(C.gate * 2, 0.35, 0.35), '#3b3f4b', 0, C.gateH - 0.3, C.z0 + 2);
  // Heraldic shields over the gate, facing the camp.
  for (const s of [-1, 1]) { bag.add(box(3, 3.6, 0.3), RED, s * 9, 11, C.z0 - 1.7); bag.add(box(0.8, 3.6, 0.36), GOLD, s * 9, 11, C.z0 - 1.72); bag.add(box(3, 0.8, 0.36), GOLD, s * 9, 11.4, C.z0 - 1.72); }
  // The keep, behind the back wall.
  const kz = C.z1 + 1.5;
  bag.add(box(26, 26, 7), (x, y) => STONE[Math.floor(hash(Math.floor(x / 3), Math.floor(y / 2)) * 4)], 0, 10, kz + 2);
  for (let x = -12; x <= 12; x += 3) merlon(x, 23.7, kz - 0.7);
  for (const s of [-1, 1]) { bag.add(cyl(3, 3.2, 34, 10), DARK[1], s * 13, 13, kz + 1); bag.add(cone(4.1, 8, 10), '#3f5d94', s * 13, 34, kz + 1); }
  for (const x of [-7, 0, 7]) { bag.add(box(2.2, 4.4, 0.4), GOLD, x, 17, kz - 1.6); bag.add(box(1.7, 3.8, 0.5), '#3b2f55', x, 17, kz - 1.62); }
  return bag.mesh();
}

function market(course) {
  const bag = new Bag(), stripes = [['#e8dcc0', RED], ['#e8dcc0', '#2f6fb8'], ['#e8dcc0', '#3f9d4b']];
  solidsOf(course, 'shed').forEach((s, i) => {
    const S = course.sheds[i];
    bag.add(hullGeo(s), (x, y, z) => (y > S.h0 + 0.2 ? '#b5654a' : '#d9c7a0'));
    const w = S.z1 - S.z0, front = S.s * (S.x0 - 0.1);
    for (let z = S.z0 + 0.5; z <= S.z1; z += (w - 1) / 3) bag.add(box(0.5, S.h0, 0.5), WOOD, front, S.h0 / 2, z);
    bag.add(box(0.3, 2.6, w - 3), '#4a3628', front, 1.6, S.z0 + w / 2);
    // A striped awning over the counter.
    const n = Math.round(w / 1.5);
    for (let k = 0; k < n; k++) bag.add(box(2.4, 0.18, w / n), stripes[S.v][k % 2], S.s * (S.x0 - 0.9), S.h0 - 0.6, S.z0 + (k + 0.5) * (w / n), 0, 0, S.s * 0.35);
    // Barrels and crates tucked against the front wall, out of the lane.
    bag.add(cyl(0.55, 0.55, 1.4, 8), WOOD, S.s * (S.x0 - 0.7), 0.7, S.z0 + 1);
  });
  return bag.mesh(0.05);
}

function camp(course) {
  const bag = new Bag(), rnd = (i) => hash(i, 3);
  for (const d of byKind(course, 'palisade')) {
    const n = Math.max(1, Math.round((d.hz * 2) / 0.95));
    for (let i = 0; i < n; i++) {
      const z = -d.hz + (i + 0.5) * ((d.hz * 2) / n), h = 2.5 + rnd(i + d.z) * 0.4;
      bag.add(cyl(0.46, 0.46, h, 6), tint(WOOD, 0.9 + rnd(i * 3 + d.x) * 0.25), onDeck(d, 0, h / 2 - d.hy, z));
      bag.add(cone(0.46, 0.6, 6), '#d9b27a', onDeck(d, 0, h - d.hy + 0.3, z));
    }
  }
  for (const d of byKind(course, 'mantlet')) {
    for (let i = 0; i < 6; i++) bag.add(box(0.6, 3, 1.45), tint('#9a7048', 0.9 + rnd(i) * 0.2), onDeck(d, 0, 0, -d.hz + 0.75 + i * 1.55));
    for (const y of [-0.8, 0.8]) bag.add(box(0.85, 0.35, d.hz * 2), '#5e4630', onDeck(d, 0, y, 0));
  }
  // The siege tower: a wheeled timber tower with hide panels.
  for (const d of byKind(course, 'siegetower')) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      bag.add(box(0.6, 13.6, 0.6), '#6b4a2c', d.x + sx * 2.4, 6.8, d.z + sz * 2.8);
      bag.add(cyl(1, 1, 0.5, 10), '#4a3628', d.x + sx * 2.9, 1, d.z + sz * 1.8, 0, 0, Math.PI / 2);
    }
    for (let y = 0; y < 4; y++) bag.add(box(4.7, 2.9, 5.7), y % 2 ? '#a77b4d' : '#96683e', d.x, 1.7 + y * 3.1, d.z);
    bag.add(box(5.6, 0.5, 6.6), '#6b4a2c', d.x, 13, d.z);
  }
  // Striped pavilions either side of the lane, off in the grass.
  const cloth = [[RED, '#f4ead2'], ['#2f6fb8', '#f4ead2'], [GOLD, RED], ['#f4ead2', '#3f9d4b']];
  for (const [i, [x, z]] of course.tents.entries()) {
    const [a, b] = cloth[i];
    const y = course.heightAt(x, z), fn = (px, py, pz) => (Math.floor(((Math.atan2(pz - z, px - x) + Math.PI) / (Math.PI * 2)) * 12) % 2 ? a : b);
    bag.add(cyl(3.6, 4, 3.6, 12), fn, x, y + 1.8, z);
    bag.add(cone(4.8, 3.6, 12), fn, x, y + 5.3, z);
    bag.add(cyl(0.1, 0.1, 3, 5), '#6b4a2c', x, y + 8, z);
  }
  // The trebuchet stands over its launch plate: two A-frames, a beam and a counterweight.
  const T = course.trebuchet;
  bag.add(cyl(2.9, 3.1, 0.3, 20), '#6b4a2c', T.x, 0.05, T.z);
  bag.add(cyl(2.3, 2.3, 0.34, 20), GOLD, T.x, 0.07, T.z);
  bag.add(cyl(1.4, 1.4, 0.38, 20), RED, T.x, 0.09, T.z);
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) bag.add(box(0.5, 9, 0.5), '#7a5230', T.x + s * 4, 4, T.z + k * 1.9, k * -0.42);
    bag.add(box(0.5, 0.5, 6), '#7a5230', T.x + s * 4, 0.3, T.z);
  }
  bag.add(cyl(0.3, 0.3, 8.6, 8), '#4a3628', T.x, 7.8, T.z, 0, 0, Math.PI / 2);
  bag.add(box(0.6, 0.6, 13), '#96683e', T.x, 9.6, T.z - 2.6, 0.55);
  bag.add(box(2.6, 2.4, 2.4), '#6f7480', T.x, 5, T.z + 3.4);
  return bag.mesh(0.05);
}

function banners(course) {
  // Cloth that waves: one mesh per banner, swung from its top edge.
  const group = new THREE.Group(), C = course.castle, list = [];
  const geo = merge([paint(box(2.2, 6, 0.12), RED, mat4(0, -3, 0)), paint(box(0.7, 6, 0.16), GOLD, mat4(0, -3, 0)), paint(cone(1.1, 1.4, 3), RED, mat4(0, -6.6, 0, Math.PI, Math.PI, 0, 1, 1, 0.1))]);
  for (const [x, y, z, ry] of [[-23, 10, C.z0 - 0.2, 0], [23, 10, C.z0 - 0.2, 0], [-33.8, 10, 140, Math.PI / 2], [33.8, 10, 140, Math.PI / 2], [-20, 10, C.z1 - 0.2, 0], [20, 10, C.z1 - 0.2, 0]]) {
    const m = new THREE.Mesh(geo, vcolMat());
    m.position.set(x, y, z); m.rotation.y = ry;
    group.add(m); list.push(m);
  }
  return { group, update(t) { list.forEach((m, i) => { m.rotation.z = Math.sin(t * 1.3 + i) * 0.04; }); } };
}

export default function build(course) {
  const group = new THREE.Group();
  group.add(skirt(course, ['#7f9a56', '#9a8d78', '#857a6b', '#6d655c'], 9), sheet(course.lakeY - 0.35, 0x3a9fd6));
  group.add(castle(course), market(course), camp(course));
  const flags = banners(course), C = course.castle, Q = course.quintain, B = course.bridge;
  group.add(flags.group);
  const fire = flames([[-13.4, 7.4, C.z0 + 7.2, 1.2], [13.4, 7.4, C.z0 + 7.2, 1.2], [-6.6, 8, C.z0 - 2.4, 1], [6.6, 8, C.z0 - 2.4, 1], [-21, 5, 178, 1.3], [21, 5, 178, 1.3]]);
  group.add(fire.mesh);

  let bridge = null;
  const pose = drawMovers(course, group, {
    drawbridge() {
      const bag = new Bag(), n = 14;
      for (let i = 0; i < n; i++) bag.add(box(B.hw * 2, 0.55, B.len / n - 0.08), tint('#a5763f', 0.9 + hash(i, 1) * 0.2), 0, 0.07, -(i + 0.5) * (B.len / n));
      for (const s of [-1, 1]) bag.add(box(0.6, 0.8, B.len), '#5e4630', s * (B.hw - 0.3), 0, -B.len / 2);
      for (const z of [-6, -13, -20]) bag.add(box(B.hw * 2, 0.12, 0.6), '#3b3f4b', 0, 0.38, z);
      return (bridge = bag.mesh(0.05));
    },
    quintain() {
      const bag = new Bag(), a = Q.arm;
      bag.add(box(a * 2, 0.6, 0.6), '#96683e').add(cyl(1.4, 1.4, 1.5, 10), '#5e4630');
      for (let k = 0; k < 10; k++) bag.add(box(0.5, 0.66, 0.66), RED, -a + 2.2 + k * 1.96, 0, 0);
      // One end a shield, the other a sandbag.
      bag.add(box(0.5, 3, 2.8), RED, a - 0.4, 0, 0).add(box(0.6, 3, 0.7), GOLD, a - 0.4, 0, 0).add(box(0.6, 0.7, 2.8), GOLD, a - 0.4, 0.3, 0);
      bag.add(ball(1.5), '#cdb07a', 0.6 - a, -0.1, 0).add(cyl(0.4, 0.7, 0.8, 6), WOOD, 0.6 - a, 1.4, 0);
      return bag.mesh(0.05);
    },
  });
  // The quintain's post and its straw knight, and the drawbridge chains (redrawn each frame as the bridge moves).
  const post = new Bag();
  post.add(cyl(1, 1.3, 5, 10), '#6b4a2c', Q.x, 2.5, Q.z).add(cyl(1, 0.8, 2, 8), '#8d919e', Q.x, 6, Q.z).add(ball(0.75), '#aeb3c0', Q.x, 7.6, Q.z).add(box(0.9, 0.18, 0.3), '#22242c', Q.x, 7.7, Q.z - 0.62).add(cone(0.25, 1.3, 6), RED, Q.x, 8.8, Q.z);
  group.add(post.mesh(0.05));
  const chainGeo = paint(box(0.22, 0.22, 1), '#3b3f4b');
  const chains = [-1, 1].map((s) => { const m = new THREE.Mesh(chainGeo, vcolMat()); group.add(m); return { m, s }; });
  const from = new THREE.Vector3(), to = new THREE.Vector3();
  return {
    group,
    update(time, tick) {
      pose(time, tick); fire.update(time); flags.update(time);
      for (const { m, s } of chains) {
        from.set(s * (B.hw - 0.4), 12, C.z0 - 1.6);
        to.set(s * (B.hw - 0.4), 0.4, -B.len * 0.72);
        to.applyQuaternion(bridge.quaternion).add(bridge.position);
        m.position.copy(from).lerp(to, 0.5); m.lookAt(to); m.scale.z = from.distanceTo(to);
      }
    },
  };
}
