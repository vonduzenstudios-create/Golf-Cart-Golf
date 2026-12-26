// Rumrunner's Port scenery: the painted town, rum barrels and their cellar doors, the market fountain, the Salty Parrot
// tavern, the canal and drawbridge, the harbour with its ships, the crane and the great anchor. Colliders live in
// shared/courses/pirateport.js; this only draws.
import * as THREE from 'three';
import { build, many, banks, pipes, walls, mat4, of, solidsOf, sheet, drawMovers, flames, hash, liquid } from '../puzzle-kit.js';
import { sign } from '../adventure-decor-kit.js';
import { PLANK, DARK, BONE, ROPE, IRON, barrel, cannon, skullFace, lantern, crate, sloop, railGeo, garland } from '../pirate-kit.js';
import { crowd } from '../crowd.js';

const PAINT = ['#f2c14e', '#e9806e', '#7cc4c0', '#f4ead2', '#d98fb0', '#8fb8e0', '#f0a35a'], TRIM = '#fff6e4', TILE = ['#c4553f', '#b34a38', '#d0654a'];

/** A colonial town house, front towards +z, standing on y = 0 with footings below. */
function house(k, { w, d, h, i }) {
  const wall = PAINT[i % PAINT.length], shut = ['#2f6f7a', '#8a3b3b', '#3f7a4a', '#4a5a9a'][i % 4], floors = Math.max(1, Math.round(h / 4.4)), n = Math.max(2, Math.round(w / 3.4));
  k.box(0, h / 2, 0, w, h, d, wall).box(0, -2.3, 0, w + 0.5, 5.4, d + 0.5, '#a39482');
  for (const s of [-1, 1]) k.box(s * (w / 2 - 0.25), h / 2, d / 2 - 0.2, 0.8, h, 0.7, TRIM);
  k.box(0, h + 0.1, 0, w + 0.9, 0.5, d + 0.9, TRIM);
  // Hipped roof in courses of tiles.
  for (let r = 0; r < 4; r++) { const a = 1 - r / 4.6; k.add(new THREE.CylinderGeometry((a - 0.2) * 0.7071, a * 0.7071, 1, 4, 1).rotateY(Math.PI / 4), TILE[(r + i) % 3], mat4(0, h + 0.75 + r * 0.8, 0, 0, 0, 0, w + 1.6, 0.86, d + 1.6)); }
  k.box(w * 0.3, h + 3.4, -d * 0.15, 1.1, 2.6, 1.1, '#b98a70').box(w * 0.3, h + 4.8, -d * 0.15, 1.4, 0.3, 1.4, TRIM);
  for (let f = 0; f < floors; f++) {
    const y = 2.4 + f * (h / floors);
    if (f) k.box(0, y - 2.2, d / 2 + 0.05, w, 0.25, 0.3, TRIM);
    for (let c = 0; c < n; c++) {
      const x = (c + 0.5) * (w / n) - w / 2;
      if (!f && c === i % n) { k.round(x, 1.5, d / 2 + 0.05, 1.7, 3.2, 0.3, 0.1, shut).box(x, 3.3, d / 2 + 0.1, 2.2, 0.35, 0.5, TRIM).ball(x + 0.5, 1.5, d / 2 + 0.3, 0.13, '#ffd23f').box(x, 0, d / 2 + 0.7, 2.4, 0.5, 1.4, '#b8a58c'); continue; }
      k.box(x, y, d / 2 + 0.02, 1.3, 1.9, 0.2, hash(c + i, f) < 0.55 ? '#ffd97a' : '#39495e').box(x, y, d / 2 + 0.1, 0.12, 1.9, 0.16, TRIM).box(x, y, d / 2 + 0.1, 1.3, 0.12, 0.16, TRIM).box(x, y - 1.05, d / 2 + 0.2, 1.8, 0.2, 0.5, TRIM);
      for (const s of [-1, 1]) k.box(x + s * 0.98, y, d / 2 + 0.14, 0.6, 1.95, 0.14, shut);
    }
  }
  // A balcony with flowers on every other house.
  if (floors > 1 && i % 2) {
    const y = h / floors + 0.2;
    k.box(0, y, d / 2 + 0.9, w * 0.8, 0.25, 1.9, PLANK[1]).box(0, y + 1.1, d / 2 + 1.75, w * 0.8, 0.14, 0.16, DARK);
    for (let c = 0; c <= 8; c++) k.box((c / 8 - 0.5) * w * 0.8, y + 0.6, d / 2 + 1.75, 0.1, 1, 0.1, DARK);
    for (let c = 0; c < 6; c++) k.ball(((c + 0.5) / 6 - 0.5) * w * 0.76, y + 1.3, d / 2 + 1.8, 0.36, ['#ff5d73', '#ffd23f', '#4fa84a'][c % 3]);
  }
}

function town(course) {
  const group = new THREE.Group(), rows = [];
  // [x, z, yaw of the front, width, depth, height]
  for (const [i, z] of [-8, 6, 19, 70, 84, 98].entries()) rows.push([-20.5, z, Math.PI / 2, 11.5, 11, i % 3 === 1 ? 9 : 13]);
  for (const [i, x] of [-4, 10].entries()) rows.push([x, 119, Math.PI, 12.5, 11, i ? 9 : 13]);
  for (const [i, x] of [30, 45, 60].entries()) rows.push([x, 129, Math.PI, 13.5, 11, [9, 13, 9][i]]);
  for (const [i, x] of [104, 118].entries()) rows.push([x, 119, Math.PI, 12.5, 11, i ? 13 : 9]);
  for (const [i, z] of [92, 77, 62, 47, 32, 4, -11].entries()) rows.push([133, z, -Math.PI / 2, 13, 11, i % 2 ? 9 : 13]);
  group.add(build((k) => rows.forEach(([x, z, yaw, w, d, h], i) => k.within(mat4(x, course.floor(x < 60 ? -5 : 118, z > 105 ? 98 : z), z, 0, yaw, 0), () => house(k, { w, d, h, i }))), { outline: 0.07 }));
  // The cellar doors the barrels use, one at each end of each run.
  group.add(build((k) => {
    for (const [x0, z0, x1, z1] of course.chutes) for (const [x, z] of [[x0, z0], [x1, z1]]) {
      const s = Math.sign(x), y = course.floor(x, z);
      k.within(mat4(s * 12, y - 0.4, z, 0, -s * Math.PI / 2, 0), () => {
        k.box(0, 2.3, -3.1, 7.6, 6, 5, '#b98f6c').box(0, 5.5, -3, 8.2, 0.5, 5.6, TILE[0]).box(0, 2, 0.35, 5.2, 4.2, 1, '#241a18');
        for (const e of [-1, 1]) k.round(e * 3.1, 2.2, 0.5, 1.1, 4.8, 1.8, 0.2, '#d8c3a2').box(e * 5, 2.1, 0.7, 2.5, 3.9, 0.3, PLANK[2]).box(e * 5, 3.1, 0.9, 2.5, 0.3, 0.1, IRON).box(e * 5, 1.1, 0.9, 2.5, 0.3, 0.1, IRON);
        k.round(0, 4.9, 0.5, 7.4, 1, 1.8, 0.2, '#d8c3a2').within(mat4(0, 4.95, 1.6), () => skullFace(k, 0.6));
      });
    }
  }));
  return group;
}

function market(course) {
  const F = course.fountain, y = course.high, group = new THREE.Group();
  const stone = '#d8c9ae', shade = '#c4b395';
  group.add(build((k) => k.within(mat4(F.x, y, F.z), () => {
    k.lathe(0, 0, 0, [[5.3, 0], [5.3, 0.5], [5, 0.7], [5, 2], [5.3, 2.2], [5.2, 2.5], [4.4, 2.5], [4.4, 1.2], [0, 1.2]], stone, 28);
    k.lathe(0, 1.2, 0, [[1.5, 0], [0.9, 0.6], [0.8, 2.6], [2.9, 3.6], [3.1, 4.1], [2.7, 4.1], [2.4, 3.8], [0, 3.8]], shade, 20);
    k.within(mat4(0, 7, 0), () => { for (let i = 0; i < 4; i++) k.within(mat4(0, 0, 0, 0, i * 1.571, 0), () => skullFace(k, i ? 0.01 : 1.9)); });
    k.round(0, 9.3, 0, 4.4, 0.5, 2.6, 0.2, shade).round(0, 9.9, 0, 2.8, 1.2, 1.9, 0.5, shade); // a stone captain's hat
  })));
  const water = new THREE.MeshToonMaterial({ color: '#58d0ea' });
  for (const [r, h] of [[4.45, 2.05], [2.6, 5.15]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28).rotateX(-Math.PI / 2), water); m.position.set(F.x, y + h, F.z); group.add(m); }
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 6, 5), new THREE.MeshBasicMaterial({ color: '#c8f6ff' }), 48);
  drops.frustumCulled = false; group.add(drops);
  // The market carts, each with a striped awning and something to sell.
  group.add(build((k) => of(course, 'marketcart').forEach((d, n) => k.within(mat4(d.x, y, d.z, 0, d.yaw, 0), () => {
    k.box(0, 1.5, 0, 3.4, 0.4, 7, PLANK[0]).box(0, 2.1, 0, 3.2, 0.9, 6.8, PLANK[2]);
    for (const s of [-1, 1]) for (const z of [-2.1, 2.1]) { k.torus(s * 1.75, 1, z, 0.85, 0.16, DARK, 0, Math.PI / 2).cyl(s * 1.8, 1, z, 0.22, 0.22, 0.3, '#d9a520', 8, 0, 0, Math.PI / 2); for (let i = 0; i < 3; i++) k.box(s * 1.75, 1, z, 0.1, 1.6, 0.12, PLANK[1], i * 1.047); }
    for (const s of [-1, 1]) for (const z of [-3.2, 3.2]) k.cyl(s * 1.5, 4, z, 0.1, 0.1, 4, DARK, 6);
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) k.box(s * 0.95, 6.1, -3.35 + i * 0.96, 2.3, 0.14, 0.96, i % 2 ? '#fff6e4' : n ? '#2f8f9a' : '#d8433a', 0, 0, -s * 0.42);
    for (let i = 0; i < 15; i++) k.ball(-1 + (i % 3), 2.75 + hash(i) * 0.15, -2.8 + Math.floor(i / 3) * 1.4, 0.5, (n ? ['#ffd23f', '#ffb02e', '#7be36b'] : ['#ff7a2a', '#ffd23f', '#e0563a'])[Math.floor(i / 6) % 3]);
  }))));
  return { group, update(t) {
    for (let i = 0; i < 48; i++) {
      const a = (i % 12) * 0.5236, u = (t * 0.7 + (i >> 2) * 0.13 + (i % 4) / 4) % 1, r = 2.8 + u * 1.3;
      drops.setMatrixAt(i, mat4(F.x + Math.cos(a) * r, y + 5.2 + u * 0.8 - u * u * 4, F.z + Math.sin(a) * r));
    }
    drops.instanceMatrix.needsUpdate = true;
  } };
}

function tavern(course) {
  const T = course.tavern, y = course.high, group = new THREE.Group(), w = T.x1 - T.x0, mx = (T.x0 + T.x1) / 2;
  const plaster = '#f4e3bd', beam = DARK;
  group.add(build((k) => {
    // Front and back walls in half timber.
    for (const d of of(course, 'tavernwall')) {
      k.box(d.x, d.y, d.z, d.hx * 2, d.hy * 2, d.hz * 2, plaster);
      for (const e of [-1, 1]) k.box(d.x, d.y, d.z + e * (d.hz - 0.25), 1.6, d.hy * 2, 0.55, beam);
      for (const v of [0.4, 4.1, 7.7]) k.box(d.x, y + v, d.z, 1.6, 0.5, d.hz * 2, beam);
      k.box(d.x, y + 5.9, d.z, 1.5, 0.35, d.hz * 2.1, beam, d.z > 98 ? 0.45 : -0.45);
      if (d.x < mx) k.box(d.x - 0.65, y + 2.3, d.z, 0.2, 2.2, 2.8, '#ffd97a').box(d.x - 0.75, y + 2.3, d.z, 0.2, 2.2, 0.16, beam).box(d.x - 0.75, y + 2.3, d.z, 0.2, 0.16, 2.8, beam);
    }
    // Side walls, with shelves of bottles along the inside.
    for (const d of of(course, 'tavernside')) k.within(mat4(d.x, d.y, d.z, 0, d.yaw, 0), () => k.box(0, 0, 0, d.hx * 2, d.hy * 2, d.hz * 2, plaster));
    for (const s of [-1, 1]) {
      const z = 98 + s * 11;
      for (let i = 0; i <= 5; i++) k.box(T.x0 + (i / 5) * w, y + 4, z, 0.6, 8.2, 1.3, beam);
      for (const v of [4.4, 6]) { k.box(mx - 3, y + v, z - s * 0.3, 11, 0.2, 1.4, PLANK[1]); for (let i = 0; i < 13; i++) k.lathe(mx - 8 + i * 0.84, y + v + 0.1, z - s * 0.45, [[0.24, 0], [0.26, 0.6], [0.1, 0.85], [0.1, 1.1], [0, 1.1]], ['#3f8a5a', '#8a3b3b', '#d9a520', '#4a6fa8'][(i * 7 + v) % 4 | 0], 7); }
      k.box(mx, y + 8.2, z, w + 2, 0.6, 1.6, beam);
    }
    // Rafters only, so you can see in from above, and a gable with the parrot over the door.
    for (let i = 0; i <= 4; i++) for (const s of [-1, 1]) k.box(T.x0 + (i / 4) * w, y + 10.4, 98 + s * 5.8, 0.6, 0.6, 12.6, beam, s * 0.4);
    k.box(mx, y + 12.7, 98, w + 2, 0.7, 0.7, beam);
    k.slab([[-11.4, 0], [11.4, 0], [0, 4.9]], 0.9, plaster, mat4(T.x0, y + 8, 98, 0, -Math.PI / 2, 0));
    for (const s of [-1, 1]) for (let r = 0; r < 3; r++) k.box(T.x0 + 1.6, y + 8.3 + r * 1.75, 98 + s * (10.7 - r * 4), 5.4, 0.35, 4.6, TILE[r], s * 0.4);
    k.box(T.x0, y + 7.6, 98, 1.5, 0.8, 8.4, beam).box(T.x1, y + 7.6, 98, 1.5, 0.8, 10, beam);
    k.within(mat4(T.x0 - 1.6, y + 11, 98, 0, -Math.PI / 2, 0), () => { // the parrot
      k.ball(0, 0, 0, 0.95, '#e0403a', 1.5).ball(0, 1.6, 0.2, 0.75, '#e0403a').ball(0, 1.55, 0.75, 0.42, '#ffd23f', 0.9, 1.2).ball(0, 1.6, 0.42, 0.5, '#fff6e4');
      for (const s of [-1, 1]) k.ball(s * 0.85, 0, -0.1, 0.8, '#2f7fd0', 1.6, 0.8, 0.4).ball(s * 0.36, 1.85, 0.72, 0.13, '#1b1726').box(s * 0.25, -1.9, -0.2, 0.35, 1.8, 0.2, s > 0 ? '#2f7fd0' : '#ffd23f', 0.2);
    });
    for (const z of [90.5, 105.5]) lantern(k, T.x0 - 1.4, y + 6.4, z, 1.2);
    // A wagon wheel of candles over the tables.
    k.torus(86, y + 6.8, 98, 2.6, 0.16, DARK).cyl(86, y + 9.7, 98, 0.05, 0.05, 5.8, IRON, 5);
    for (let i = 0; i < 8; i++) k.cyl(86 + Math.cos(i * 0.785) * 2.6, y + 7.2, 98 + Math.sin(i * 0.785) * 2.6, 0.16, 0.16, 0.7, '#fff3d6', 6);
    for (let i = 0; i < 2; i++) k.box(86, y + 6.8, 98, 5.2, 0.12, 0.16, DARK, 0, i * 1.571);
  }, { side: THREE.DoubleSide }));
  group.add(build((k) => solidsOf(course, 'table').forEach((p, i) => k.within(mat4(p.x, y, p.z), () => {
    k.within(mat4(0, 0, 0, 0, 0, 0, p.r / 1.38, 0.72, p.r / 1.38), () => barrel(k, i)).cyl(0, 2.25, 0, p.r + 0.35, p.r + 0.35, 0.28, PLANK[2], 20).torus(0, 2.25, 0, p.r + 0.36, 0.09, IRON);
    for (let m = 0; m < 3; m++) { const a = m * 2.1 + i; k.cyl(Math.cos(a) * 1.1, 2.8, Math.sin(a) * 1.1, 0.3, 0.3, 0.8, '#c98a3a', 8).ball(Math.cos(a) * 1.1, 3.2, Math.sin(a) * 1.1, 0.32, '#fffaf0', 0.5).torus(Math.cos(a) * 1.1 + 0.38, 2.8, Math.sin(a) * 1.1, 0.2, 0.06, IRON, 0); }
    k.cyl(0, 2.75, 0, 0.14, 0.14, 0.7, '#fff3d6', 6);
  }))));
  const board = sign('THE SALTY PARROT', 9.4, 1.6, { bg: '#5b2f1c' });
  board.position.set(T.x0 - 1.3, y + 8.9, 98); board.rotation.y = -Math.PI / 2; group.add(board);
  const fire = flames([...solidsOf(course, 'table').map((p) => [p.x, y + 3.2, p.z, 0.4]), ...Array.from({ length: 8 }, (_, i) => [86 + Math.cos(i * 0.785) * 2.6, y + 7.6, 98 + Math.sin(i * 0.785) * 2.6, 0.35])]);
  group.add(fire.mesh);
  return { group, update: fire.update };
}

function harbour(course) {
  const group = new THREE.Group(), B = course.bridge, C = course.canal, F = course.foot, R = course.crane;
  // The canal, its stone banks, the bridge towers and the footbridge.
  group.add(build((k) => {
    for (const z of [C.z0 - 0.5, C.z1 + 0.5]) for (let x = 102; x < 123; x += 2) k.round(x, -0.55, z, 1.9, 1.1, 1.3, 0.12, ['#b8a894', '#a99984', '#c4b5a0'][(x / 2) % 3 | 0]);
    for (const s of [-1, 1]) {
      const x = B.x + s * (B.hw + 1);
      k.round(x, 4.4, B.z + 1, 1.3, 9, 1.3, 0.1, DARK).box(x, 9, B.z - 1.5, 1, 0.8, 7, DARK).box(x, 6.6, B.z - 1, 0.5, 0.5, 4.8, DARK, 0.85).round(x, 9.3, B.z + 2.6, 1.6, 2.2, 1.8, 0.1, IRON);
    }
    k.box(B.x, 8.8, B.z + 1, B.hw * 2 + 3.4, 0.9, 1, DARK).within(mat4(B.x, 10.1, B.z + 1.1), () => skullFace(k, 1.2));
    for (let i = 0; i < 14; i++) k.box((F.x0 + F.x1) / 2, 0.02, C.z0 - 0.4 + i * 0.98, 4, 0.2, 0.84, PLANK[i % 4], 0, (hash(i) - 0.5) * 0.05);
    for (const x of [F.x0 - 0.2, F.x1 + 0.2]) { for (const z of [C.z0, 20, C.z1]) k.cyl(x, 0.9, z, 0.18, 0.22, 2, DARK, 7); k.tube([[x, 1.8, C.z0], [x, 1.4, 17], [x, 1.8, 20], [x, 1.4, 23], [x, 1.8, C.z1]], 0.08, ROPE, 14, 5); }
  }));
  const canal = liquid({ x0: 98, x1: 126, z0: C.z0, z1: C.z1 }, -1.5, { color: '#2f9fc0', fleck: '#ffe3b0', flow: [-1.6, 0] });
  group.add(canal.group);
  // The crane on the quay, its jib over the lane.
  group.add(build((k) => k.within(mat4(R.x, 0, R.z + 17), () => {
    k.round(0, 0.6, 0, 7, 1.6, 7, 0.3, '#a99984').cyl(0, 8, 0, 0.7, 1, 14, DARK, 12);
    k.tube([[0, 8, 1], [0, 13, -6], [0, R.top + 2.4, -17]], 0.55, PLANK[0], 14, 8).tube([[0, 15, 0], [0, R.top + 2.4, -17]], 0.1, ROPE, 2, 5).box(0, 14.6, 0, 1.6, 0.8, 1.6, IRON);
    k.torus(0, 3, 2, 1.6, 0.18, DARK, 0).cyl(0, 3, 1.4, 0.5, 0.5, 1.6, IRON, 10, Math.PI / 2); for (let i = 0; i < 4; i++) k.box(0, 3, 2, 3.9, 0.16, 0.16, DARK, 0, 0, i * 0.785);
    k.torus(0, R.top + 0.8, -17, 0.8, 0.3, IRON, 0, Math.PI / 2);
  })));
  group.add(build((k) => {
    for (const d of of(course, 'crates')) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let v = 0; v < 2 - (i & j); v++) crate(k, d.x + (i ? 0.85 : -0.85), v * 1.6, d.z + (j ? 1 : -1), 1.62, 0, i + j * 2 + v);
    for (const p of solidsOf(course, 'bollard')) k.lathe(p.x, 0, p.z, [[1.35, 0], [1.2, 0.3], [0.85, 1.4], [1.25, 2.1], [1.1, 2.6], [0, 2.75]], IRON, 14).torus(p.x, 0.8, p.z, 1.12, 0.17, ROPE).torus(p.x, 1.1, p.z, 1.05, 0.17, ROPE);
  }));
  // The anchor, half sunk in the green, with its chain running back to the quay.
  const A = course.anchor, H = course.hole;
  group.add(build((k) => k.within(mat4(H.x, 0, H.z), () => {
    const pts = Array.from({ length: 13 }, (_, i) => { const a = -A.a - 0.06 + (i / 12) * (A.a * 2 + 0.12); return [Math.cos(a) * A.r, 0.95 - Math.abs(i - 6) * 0.05, Math.sin(a) * A.r]; });
    k.tube(pts, 0.95, IRON, 36, 10).torus(A.r + 9.1, 1.1, 0, 1.4, 0.34, IRON).box(A.r + 3.8, 0.95, 0, 8.4, 1.8, 1.25, '#3f424d').box(A.r + 6.4, 1.2, 0, 0.9, 0.9, 7.2, DARK);
    for (const s of [-1, 1]) k.within(mat4(Math.cos(A.a) * A.r, 0.9, s * Math.sin(A.a) * A.r, 0, s * (Math.PI / 2 - A.a) , 0), () => k.add(new THREE.ConeGeometry(1.7, 2.8, 4), IRON, mat4(-0.7 , 0.1, s * 0.5, s * 1.571, 0, 0, 1, 1, 0.6))).ball(A.r + 6.4, 1.2, s * 3.7, 0.65, '#d9a520');
  })));
  const chain = Array.from({ length: 9 }, (_, i) => [H.x + A.r + 11 + i * 1.1, 0.35 + i * 0.04, H.z + 0.6 + i * i * 0.12, 0.2 + i * 0.1, i % 2]);
  group.add(build((k) => chain.forEach(([x, y, z, r, up]) => k.torus(x, y, z, 0.7, 0.16, IRON, up ? 1.2 : Math.PI / 2, 0, r)), { outline: 0 }));
  // Ships in the harbour, a jetty and rowing boats.
  const boats = [[47, 44, 0.9, 1.35, '#c0392b', 0], [70, 34, -0.5, 1.1, '#2f8f9a', 1], [33, 30, 2.4, 0.8, '#d9a520', 1]].map(([x, z, yaw, s, stripe, furled], i) => {
    const m = build((k) => sloop(k, { stripe, furled, sails: i ? ['#f3e9cc', '#e7d9b4'] : ['#3a3440', '#2c2733'] }), { side: THREE.DoubleSide, outline: 0.05 });
    m.position.set(x, course.seaY, z); m.rotation.y = yaw; m.scale.setScalar(s); group.add(m);
    return m;
  });
  group.add(build((k) => {
    for (let i = 0; i < 9; i++) k.box(20 + i * 1.6, -0.2, 58 - i * 0.4, 1.5, 0.3, 5, PLANK[i % 4], 0, 0.24);
    for (const i of [1, 4, 8]) for (const s of [-1, 1]) k.cyl(20 + i * 1.6, -1.6, 58 - i * 0.4 + s * 2.6, 0.3, 0.34, 5, DARK, 7);
    for (const [x, z, y] of [[14.5, 20, 0], [15.5, 24, 0], [97, 6, 0], [97.4, 9.4, 0], [66, 8, 0], [69, 9.6, 0]]) k.within(mat4(x, course.heightAt(x, z), z), () => barrel(k, x | 0));
    for (const [x, z, s] of [[15, 8, 2.4], [97, 1.5, 2.6], [63, 14, 2.4], [15.6, 11, 1.6]]) crate(k, x, course.heightAt(x, z) - 0.2, z, s, x, x | 0);
    for (const [x, z, a] of [[15.5, -4, 1.9], [15.5, -14, 1.9]]) k.within(mat4(x + 1, course.heightAt(x, z), z, 0, a, 0), () => cannon(k));
    // Lanterns strung over the streets.
    garland(k, [-14.5, 13, 72], [14, 12, 80], 9); garland(k, [-14.5, 9, 14], [14, 7, 16], 9);
    garland(k, [27, 15, 121], [66, 15, 121], 12, 2.4); garland(k, [126.5, 13, 70], [99, 11, 72], 9);
    for (const [x, z, h] of [[14, 80, 12.5], [14, 16, 7.4], [99, 72, 11.4]]) { const y = course.heightAt(x, z) - 1; k.cyl(x, (y + h) / 2, z, 0.2, 0.3, h - y, DARK, 8); }
  }));
  return { group, update(t) { canal.update(t); boats.forEach((m, i) => { m.position.y = course.seaY + Math.sin(t * 0.9 + i * 2) * 0.22; m.rotation.z = Math.sin(t * 0.7 + i) * 0.04; }); } };
}

export default function build_(course) {
  const group = new THREE.Group();
  group.add(walls(course, ['lanewall'], railGeo({ body: '#d9bd95', cap: '#c4553f', post: '#f4e8d0', base: '#b99a74' })), banks(course, { body: '#2f8f9a', stripe: '#ffe08a' }));
  const parts = [market(course), tavern(course), harbour(course)];
  group.add(town(course), ...parts.map((p) => p.group));
  const rolling = [];
  const pose = drawMovers(course, group, {
    rum: (m) => {
      const g = new THREE.Group(), turn = new THREE.Group(), b = build((k) => k.within(mat4(0, 0, 0, 0, 0, Math.PI / 2), () => k.within(mat4(0, -1.95, 0, 0, 0, 0, 1, 1.35, 1), () => barrel(k))));
      turn.add(b); g.add(turn); g.rotation.y = m.roll; rolling.push([turn, m]);
      return g;
    },
    batwing: (m) => build((k) => {
      const s = -m.side;
      k.box(0, -0.1, s * 1.75, 0.3, 2.9, 3.3, '#a5673a').box(0, 1.35, s * 1.75, 0.42, 0.3, 3.4, DARK).box(0, -1.45, s * 1.75, 0.42, 0.3, 3.4, DARK);
      for (let i = 0; i < 6; i++) k.box(0, -1 + i * 0.4, s * 1.75, 0.4, 0.14, 2.7, PLANK[2], 0, 0, 0.5);
      for (const e of [0.2, 3.3]) k.box(0, -0.05, s * e, 0.44, 3.1, 0.3, DARK);
      k.ball(0.25, 0.2, s * 3, 0.16, '#ffd23f').ball(-0.25, 0.2, s * 3, 0.16, '#ffd23f');
    }),
    drawbridge: () => build((k) => {
      const B = course.bridge;
      for (let i = 0; i < 14; i++) k.box(0, 0, -0.5 - i, B.hw * 2, 0.5, 0.92, PLANK[i % 4]);
      for (const s of [-1, 1]) k.box(s * (B.hw - 0.2), 0.12, -B.len / 2, 0.4, 0.6, B.len, IRON).tube([[s * B.hw, 0.3, -B.len + 1.5], [s * (B.hw + 0.4), 6, -B.len * 0.55], [s * (B.hw + 0.9), 9, -4.4]], 0.09, IRON, 10, 5);
    }),
    cargo: () => build((k) => {
      k.cyl(0, -4.4, 0, 0.09, 0.09, 9, ROPE, 6);
      crate(k, 0, -12.5, 0, 3.3, 0, 2);
      for (const [x, z] of [[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6]]) k.rod([0, -7, 0], [x, -9.2, z], 0.08, ROPE);
      k.torus(0, -7, 0, 0.4, 0.12, IRON, 0);
    }),
  });
  const tubes = pipes(course, { rim: false, mouth: (k, p) => {
    const col = p.cellar ? '#d9a520' : '#8a3b3b';
    for (const s of [-1, 1]) k.box(s * 2.9, 2.4, 0.7, 0.5, 5, 0.8, col);
    k.box(0, 5, 0.7, 6.4, 0.6, 0.9, col).within(mat4(0, 6, 0.4, 0, Math.PI, 0), () => (p.cellar ? barrel(k.within(mat4(), () => {}), 0) : skullFace(k, 0.7)));
  } });
  group.add(tubes.group, sheet(course.seaY, '#3aa3c4', 900, 0, 40));
  const Y = course.high, at = (x, z, ry, id = 'pirate', extra = {}) => ({ id, x, y: extra.y ?? course.heightAt(x, z), z, ry, s: 1.25, ...extra });
  const people = crowd([
    at(23, 122, 2.6, 'pirate-cheer', { hop: true, y: Y }), at(36, 122, Math.PI, 'explorer', { y: Y }), at(52, 122, Math.PI, 'pirate', { y: Y }), at(64, 122, 3.6, 'explorer-f', { hop: true, y: Y }),
    at(30, 73, 0.3, 'pirate-sword', { y: Y }), at(56, 73, -0.2, 'pirate-cheer', { hop: true, y: Y }), at(-14.4, 28, 1.7, 'pirate'), at(14.6, 27, -1.6, 'explorer'),
    at(98, 40, 1.4, 'pirate'), at(126, 18, -1.7, 'pirate-cheer', { hop: true }), at(60, 13, 3.3, 'pirate-cheer', { hop: true }), at(54, 14, 3.1, 'explorer-f', { hop: true }), at(47, 14.5, 3, 'pirate-sword'),
  ]);
  group.add(people.group);
  void many; void BONE;
  return { group, update(time, tick) {
    const t = tick ?? time * 60;
    pose(time, t); tubes.update(time); people.update(time);
    for (const p of parts) p.update(time);
    for (const [o, m] of rolling) { const u = (t / 60 / m.period + m.offset) % 1; o.rotation.x = (u * Math.hypot(m.slide.x, m.slide.z)) / 1.4; }
  } };
}
