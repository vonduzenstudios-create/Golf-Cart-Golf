// Wild West Mine scenery: the frontier street, the timbered gold mine and its ore cart, the powder ramp, the trestle
// and the canyon. Colliders live in shared/courses/mine.js; this only draws.
import * as THREE from 'three';
import { Bag, blocks, byKind, solidsOf, hullGeo, skirt, sheet, drawMovers, flames, onDeck, chevrons, sign, tint, hash, box, cyl, cone, ball } from '../adventure-decor-kit.js';

const ROCK = ['#c25a34', '#b65230', '#cc6a3e', '#a94a2b'], WOOD = '#9a6a3c', DARKWOOD = '#6b4526', IRON = '#3f424c', GOLD = '#ffc933';
const PAINT = ['#d8c49a', '#c8574a', '#7fa3b0', '#d9a441', '#8d9a62', '#b98ac0', '#c98a5a', '#a86a4a'];

function town(course, group) {
  const bag = new Bag();
  solidsOf(course, 'building').forEach((s, i) => {
    const b = course.buildings[i], col = PAINT[i % PAINT.length], w = b.z1 - b.z0, zm = (b.z0 + b.z1) / 2, top = b.y + b.h;
    bag.add(hullGeo(s), '#7d5a44');
    // The false front: painted boards, a cornice, windows, a porch roof on posts.
    const face = b.s * (b.x0 + 0.1), out = -b.s; // out points into the street
    for (let k = 0; k < 8; k++) bag.add(box(0.5, b.h / 8 - 0.05, w - 0.4), tint(col, k % 2 ? 1 : 0.92), face, b.y + (k + 0.5) * (b.h / 8), zm);
    bag.add(box(0.8, 2.6, w * 0.62), tint(col, 1.05), face, top + 1.1, zm).add(box(1, 0.45, w * 0.66), '#f3e6c8', face, top + 2.5, zm).add(box(0.9, 0.4, w - 0.2), '#f3e6c8', face, top, zm);
    for (const k of [-0.32, 0.32]) {
      bag.add(box(0.2, 2.3, 1.9), '#f3e6c8', face + out * 0.32, b.y + 2.4, zm + k * w).add(box(0.24, 1.8, 1.4), '#4d6b7a', face + out * 0.34, b.y + 2.4, zm + k * w);
    }
    bag.add(box(0.24, 2.9, 1.9), DARKWOOD, face + out * 0.3, b.y + 1.5, zm);
    bag.add(box(2, 0.2, w - 1), tint(WOOD, 0.85), face + out * 0.9, b.y + 4.4, zm, 0, 0, b.s * 0.16);
    const board = sign(b.sign, Math.min(w * 0.58, 8.5), 1.7, { bg: tint(col, 0.45), fg: '#ffe9b8' });
    board.position.set(face + out * 0.45, top + 1.1, zm);
    board.rotation.y = out * Math.PI / 2;
    group.add(board);
  });
  // The stagecoach.
  for (const d of byKind(course, 'coach')) {
    bag.add(box(4.6, 2, 2.6), '#b8322c', d.x, 9, d.z).add(box(4.9, 0.3, 2.9), DARKWOOD, d.x, 10.2, d.z).add(box(4.8, 0.25, 2.7), GOLD, d.x, 8.4, d.z);
    for (const k of [-1.2, 1.2]) bag.add(box(1.1, 0.9, 2.7), '#2e2a33', d.x + k, 9.4, d.z);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      bag.add(cyl(1, 1, 0.25, 14), GOLD, d.x + sx * 2, 8, d.z + sz * 1.55, Math.PI / 2).add(cyl(0.72, 0.72, 0.3, 14), '#7a5230', d.x + sx * 2, 8, d.z + sz * 1.55, Math.PI / 2);
    }
    bag.add(box(1.6, 0.8, 1.6), '#8a5f38', d.x - 1, 10.7, d.z).add(box(1.2, 0.6, 1), '#5a3a22', d.x + 1, 10.6, d.z);
  }
  return bag.mesh(0.05);
}

function mountain(course, group) {
  const bag = new Bag(), T = course.tunnel, mx = (T.x0 + T.x1) / 2, S = course.siding;
  for (const d of byKind(course, 'rockwall')) blocks(bag, d, ['#8c5136', '#7f4830', '#965a3d'], 3, 2.4);
  for (const d of byKind(course, 'rockroof')) blocks(bag, d, ROCK, 5, 4);
  // Boulders pile up round the mouths so the roof reads as a mountain, not a box.
  for (const [z, y0] of [[T.z0 - 2.5, 7], [T.z1 + 0.5, 0]]) for (let i = 0; i < 26; i++) {
    const x = mx + (hash(i, z) - 0.5) * 42, y = y0 + T.h + 2.5 + hash(i, z + 1) * 22, r = 2 + hash(i, z + 2) * 2.4;
    bag.add(ball(r, 0), ROCK[i % 4], x, Math.max(y, y0 + T.h + r * 1.05), z, i, i * 2, 0, 1, 0.8, 0.7);
  }
  for (let i = 0; i < 22; i++) bag.add(cone(7 + hash(i, 1) * 7, 14 + hash(i, 2) * 14, 6), ROCK[i % 4], mx + (hash(i, 3) - 0.5) * 62, 38, T.z0 + 3 + hash(i, 4) * 40, 0, i);
  // Timber sets down the tunnel with hanging lanterns.
  const lamps = [], floor = course.floorZ;
  const set = (z, big) => {
    const y = floor(z), h = T.h - 0.6, w = big ? 1.2 : 0.8;
    for (const s of [-1, 1]) bag.add(box(w, h, w), DARKWOOD, mx + s * (T.x1 - mx - w / 2), y + h / 2, z).add(box(w * 0.7, 3.4, w * 0.7), DARKWOOD, mx + s * (T.x1 - mx - 1.7), y + h - 1.4, z, 0, 0, s * -0.75);
    bag.add(box(T.x1 - T.x0, w, w), WOOD, mx, y + h, z);
  };
  set(T.z0 - 2.4, true); set(T.z1 + 0.4, true);
  for (let z = T.z0 + 4; z < T.z1; z += 6) { if (z > S.z0 - 1 && z < S.z1 + 1) continue; set(z); lamps.push([mx, floor(z) + T.h - 2.4, z, 0.6]); }
  for (const [x, y, z] of lamps) bag.add(box(0.9, 0.15, 0.9), IRON, x, y + 1.1, z).add(box(0.06, 1, 0.06), IRON, x, y + 1.6, z);
  // Gold seams glitter in the walls.
  for (let i = 0; i < 40; i++) {
    const z = T.z0 + hash(i, 7) * (T.z1 - T.z0), s = i % 2 ? 1 : -1;
    if (z > S.z0 - 2 && z < S.z1 + 2) continue;
    bag.add(new THREE.OctahedronGeometry(0.35 + hash(i, 8) * 0.4), GOLD, mx + s * (T.x1 - mx), floor(z) + 1 + hash(i, 9) * 7, z, i, i, 0);
  }
  // Rails for the ore cart.
  const ry = floor((S.z0 + S.z1) / 2);
  for (const k of [-1, 1]) bag.add(box(S.x1 - S.x0, 0.16, 0.22), IRON, mx, ry + 0.1, 102 + k * 1.2);
  for (let x = S.x0 + 1; x < S.x1; x += 2) bag.add(box(0.6, 0.1, 3.6), DARKWOOD, x, ry + 0.04, 102);
  const board = sign('LUCKY STRIKE MINE', 13, 2.4);
  board.position.set(mx, 7 + T.h + 1.2, T.z0 - 5.2); board.rotation.y = Math.PI;
  group.add(board);
  for (const z of [T.z0 + 8, T.z1 - 8]) { const l = new THREE.PointLight(0xffc06a, 70, 34, 1.5); l.position.set(mx, floor(z) + 8, z); group.add(l); }
  return { mesh: bag.mesh(), lamps };
}

function cliffside(course) {
  const bag = new Bag();
  for (const d of byKind(course, 'fence')) {
    const n = Math.max(1, Math.round((d.hz * 2) / 3)), H = d.hy * 2, rails = Math.max(2, Math.round(H / 0.95));
    for (let i = 0; i <= n; i++) bag.add(box(0.5, H + 0.4, 0.5), DARKWOOD, onDeck(d, 0, 0.2, -d.hz + (i * d.hz * 2) / n));
    for (let k = 0; k < rails; k++) bag.add(box(0.3, 0.55, d.hz * 2), tint(WOOD, 0.92 + (k % 2) * 0.12), onDeck(d, 0, -d.hy + (k + 0.6) * (H / rails), 0));
  }
  for (const d of byKind(course, 'trestle')) for (let k = 0; k < 4; k++) bag.add(box(d.hx * 2, d.hy * 2, 0.82), tint(WOOD, 0.9 + hash(k, d.z) * 0.22), onDeck(d, 0, 0, -d.hz + 0.5 + k * 0.93));
  for (const d of byKind(course, 'trestlerail')) bag.add(box(0.3, 0.3, d.hz * 2), WOOD, onDeck(d, 0, 0.8, 0)).add(box(0.24, 0.24, d.hz * 2), WOOD, onDeck(d, 0, 0, 0)).add(box(0.45, 2.2, 0.45), DARKWOOD, onDeck(d, 0, 0, 0));
  // Trestle legs down to the canyon floor, cross-braced.
  const R = course.trestle;
  for (let z = 154; z < 180; z += 8) {
    for (const s of [-1, 1]) { bag.add(box(0.8, 32, 0.8), DARKWOOD, R.x + s * 5.6, -16.4, z, 0, 0, s * 0.1); bag.add(box(0.4, 15, 0.4), WOOD, R.x, -9 - (s + 1) * 6, z, 0, 0, s * 0.85); }
    bag.add(box(10, 0.7, 0.8), DARKWOOD, R.x, -0.8, z);
  }
  // Powder ramp: TNT crates and barrels stacked either side.
  const K = course.kicker;
  for (const s of [-1, 1]) for (const [dz, dy] of [[0, 0], [2, 0], [1, 1.7], [4.4, 0]]) {
    const x = (K.x0 + K.x1) / 2 + s * 6.3;
    if (dz > 4) bag.add(cyl(0.8, 0.8, 1.9, 10), '#b8322c', x, 0.95, K.z0 + 4 + dz).add(cyl(0.85, 0.85, 0.25, 10), IRON, x, 1.4, K.z0 + 4 + dz);
    else bag.add(box(1.6, 1.6, 1.6), '#b8322c', x, 0.8 + dy, K.z0 + 4 + dz).add(box(1.66, 0.6, 1.66), '#f3e6c8', x, 0.85 + dy, K.z0 + 4 + dz);
  }
  // Water tower.
  const W = course.waterTower;
  for (const s of solidsOf(course, 'towerleg')) bag.add(box(0.8, 10.4, 0.8), DARKWOOD, s.x, 5, s.z);
  for (const y of [3.4, 7]) { bag.add(box(7, 0.4, 0.4), WOOD, W.x, y, W.z - 3).add(box(7, 0.4, 0.4), WOOD, W.x, y, W.z + 3).add(box(0.4, 0.4, 7), WOOD, W.x - 3, y, W.z).add(box(0.4, 0.4, 7), WOOD, W.x + 3, y, W.z); }
  bag.add(cyl(5, 5, 7, 16), (x, y, z) => tint('#a5703f', 0.88 + (Math.floor((Math.atan2(z - W.z, x - W.x) + Math.PI) * 5.1) % 2) * 0.16), W.x, 13.5, W.z).add(cone(5.8, 4.6, 16), '#7d4a2c', W.x, 19.3, W.z);
  for (const y of [11.4, 15.6]) bag.add(cyl(5.1, 5.1, 0.35, 16), IRON, W.x, y, W.z);
  for (const [x, z, s] of course.cacti) {
    const g = '#4f8f4a';
    bag.add(cyl(0.7 * s, 0.8 * s, 6 * s, 9), g, x, 3 * s, z).add(ball(0.7 * s), g, x, 6 * s, z);
    for (const [k, y] of [[-1, 2.6], [1, 3.4]]) bag.add(cyl(0.4 * s, 0.4 * s, 1.5 * s, 7), g, x + k * 1.1 * s, y * s, z, 0, 0, Math.PI / 2).add(cyl(0.4 * s, 0.42 * s, 1.9 * s, 7), g, x + k * 1.7 * s, (y + 0.8) * s, z).add(ball(0.4 * s), '#e86a8a', x + k * 1.7 * s, (y + 1.8) * s, z);
  }
  return bag.mesh(0.04);
}

function canyon(course) {
  // Mesas on the horizon and the river along the canyon floor.
  const bag = new Bag();
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + hash(i, 1) * 0.2, r = 270 + hash(i, 2) * 230, h = 50 + hash(i, 3) * 70, w = 28 + hash(i, 4) * 40;
    const x = 20 + Math.cos(a) * r, z = 90 + Math.sin(a) * r;
    for (let k = 0; k < 4; k++) bag.add(cyl(w * (1 - k * 0.05), w * (1.08 - k * 0.05), h / 4, 8), tint(k % 2 ? '#e0895a' : '#cf7447', 1), x, -34 + (k + 0.5) * (h / 4), z, 0, i);
  }
  const mesh = bag.mesh();
  mesh.castShadow = false;
  return mesh;
}

export default function build(course) {
  const group = new THREE.Group();
  group.add(skirt(course, ['#cc6a3e', '#c25a34', '#d9834f', '#a94a2b'], 34, 0.04), sheet(-34, 0xd08a55), canyon(course));
  const river = new THREE.Mesh(new THREE.PlaneGeometry(700, 15), new THREE.MeshToonMaterial({ color: 0x3aa6d8 }));
  river.rotation.x = -Math.PI / 2; river.position.set(20, -33.7, 165);
  group.add(river);
  group.add(town(course, group));
  const hill = mountain(course, group);
  group.add(hill.mesh, cliffside(course));
  const fire = flames(hill.lamps);
  group.add(fire.mesh);
  const strip = chevrons(course, course.strip, { x: 0, z: 1 }, ['#ffd23f', '#ff4b3e'], 2.4);
  group.add(strip.group);
  // Tumbleweeds bounce down the street.
  const weedGeo = new THREE.WireframeGeometry(ball(0.9, 1)), weedMat = new THREE.LineBasicMaterial({ color: 0x9a7038 });
  const weeds = [0, 1, 2].map((i) => { const m = new THREE.LineSegments(weedGeo, weedMat); group.add(m); return { m, i }; });

  const pose = drawMovers(course, group, {
    orecart() {
      const bag = new Bag();
      bag.add(new THREE.CylinderGeometry(1.75 * Math.SQRT2, 1.25 * Math.SQRT2, 2.4, 4).rotateY(Math.PI / 4), '#6a7080', 0, 0.1, 0, 0, 0, 0, 1.35, 1, 0.95);
      bag.add(box(4.9, 0.35, 3.5), IRON, 0, 1.3, 0);
      for (let i = 0; i < 11; i++) bag.add(ball(0.75, 0), i % 3 ? GOLD : '#8a5a3c', (hash(i, 1) - 0.5) * 3.4, 1.5 + hash(i, 2) * 0.6, (hash(i, 3) - 0.5) * 2, i, i, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) bag.add(cyl(0.6, 0.6, 0.3, 12), '#23252c', sx * 1.4, -1.25, sz * 1.25, Math.PI / 2);
      return bag.mesh(0.05);
    },
  });
  return {
    group,
    update(time, tick) {
      pose(time, tick); fire.update(time); strip.update(time);
      for (const { m, i } of weeds) {
        const t = (time * 0.12 + i * 0.37) % 1, z = -20 + t * 62;
        m.position.set(-9 + i * 8 + Math.sin(time * 0.7 + i) * 2, 7.9 + Math.abs(Math.sin(time * 3 + i)) * 0.9, z);
        m.rotation.set(time * 3 + i, i, 0);
      }
    },
  };
}
