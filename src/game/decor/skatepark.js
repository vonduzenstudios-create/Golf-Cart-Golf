// Skate Park scenery: steel coping along every lip, the giant rolling skateboards, grind ledges, floodlights, graffiti
// walls and a pair of sneakers the size of a bus. Colliders live in shared/courses/skatepark.js; this only draws.
import * as THREE from 'three';
import { box, cyl, ball, boxMat, solid, follow, sign, paint, mat4 } from '../fun-kit.js';

const STEEL = '#c9d2de', WHEEL_R = 1.1;

/** Coping: a pipe along the contour where the transitions meet the deck (marching squares over course.rise). */
function coping(course) {
  const B = course.bounds, s = 2, lines = [], f = (x, z) => course.rise(x, z) - 1;
  const cut = (x1, z1, a, x2, z2, b) => { const t = a / (a - b); return [x1 + (x2 - x1) * t, z1 + (z2 - z1) * t]; };
  for (let x = B.minX + 20; x < B.maxX - 20; x += s) for (let z = course.drop.z1; z < B.maxZ - 20; z += s) {
    const a = f(x, z), b = f(x + s, z), c = f(x + s, z + s), d = f(x, z + s), p = [];
    if (a * b < 0) p.push(cut(x, z, a, x + s, z, b));
    if (b * c < 0) p.push(cut(x + s, z, b, x + s, z + s, c));
    if (c * d < 0) p.push(cut(x + s, z + s, c, x, z + s, d));
    if (d * a < 0) p.push(cut(x, z + s, d, x, z, a));
    if (p.length === 2) lines.push(p);
  }
  const mesh = new THREE.InstancedMesh(paint(box(0.45, 0.45, 1), STEEL), new THREE.MeshToonMaterial({ vertexColors: true }), lines.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  lines.forEach(([[x1, z1], [x2, z2]], i) => {
    q.setFromAxisAngle(up, Math.atan2(x2 - x1, z2 - z1));
    mesh.setMatrixAt(i, m.compose(new THREE.Vector3((x1 + x2) / 2, course.lip + 0.05, (z1 + z2) / 2), q, new THREE.Vector3(1, 1, Math.hypot(x2 - x1, z2 - z1) + 0.25)));
  });
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

function skateboard(m) {
  const g = new THREE.Group(), [deckC, stripe, wheelC] = m.v ? ['#7d4cff', '#ffe45c', '#7be36b'] : ['#ff4f6d', '#29d3ff', '#ffd23f'];
  const p = [paint(box(7.6, 0.24, 2.8), '#2b2b33', mat4(0, 3.12, 0)), paint(box(7.6, 0.3, 2.82), deckC, mat4(0, 2.86, 0)), paint(box(7.65, 0.1, 0.6), stripe, mat4(0, 3.26, 0))];
  for (const s of [-1, 1]) {
    p.push(paint(box(2, 0.5, 2.7), deckC, mat4(s * 4.5, 3.25, 0, 0, 0, s * 0.38)));
    p.push(paint(box(0.8, 1.3, 0.9), STEEL, mat4(s * 3.3, 2, 0)), paint(cyl(0.18, 0.18, 2.5, 6), STEEL, mat4(s * 3.3, WHEEL_R, 0, Math.PI / 2)));
  }
  g.add(solid(p, { outline: 0.05 }));
  const wheels = [];
  for (const x of [-3.3, 3.3]) for (const z of [-1.1, 1.1]) {
    const w = solid([paint(cyl(WHEEL_R, WHEEL_R, 0.6, 16), wheelC, mat4(0, 0, 0, Math.PI / 2)), paint(box(1.3, 0.26, 0.64), '#ffffff')]);
    w.position.set(x, WHEEL_R, z);
    g.add(w); wheels.push(w);
  }
  const f = follow(m, g);
  return { object: g, update(tick) { f.update(tick); for (const w of wheels) w.rotation.z = -g.position.x / WHEEL_R; } };
}

function sneaker(color, x, y, z, yaw, s) {
  const M = mat4(x, y, z, 0, yaw, 0, s), p = [], at = (geo, c, ...a) => p.push(paint(geo, c, M.clone().multiply(mat4(...a))));
  at(box(3.4, 0.7, 9), '#ffffff', 0, 0.35, 0);
  at(ball(1.7, 12), '#ffffff', 0, 0.6, 4.4, 0, 0, 0, 1, 0.75, 0.9);
  at(box(3.1, 1.6, 5), color, 0, 1.4, 1.2, 0.18);
  at(box(3.1, 3.6, 4), color, 0, 2.4, -2.3);
  at(cyl(1.35, 1.35, 0.4, 12), '#2b2b33', 0, 4.25, -2.2, 0, 0, 0, 1, 1, 1.25);
  for (let i = 0; i < 4; i++) at(box(2.2, 0.18, 0.3), '#ffffff', 0, 2.5 - i * 0.18 + 0.1, 0.2 + i * 0.9, 0.18);
  for (const sx of [-1, 1]) { at(cyl(0.9, 0.9, 0.08, 14), '#ffffff', sx * 1.58, 2.6, -2.3, 0, 0, Math.PI / 2); at(box(3.42, 0.14, 9.02), '#ff4f6d', 0, 0.42, 0); }
  return p;
}

export default function build(course) {
  const group = new THREE.Group();
  group.add(coping(course));
  const boards = course.movers.map(skateboard);
  for (const b of boards) group.add(b.object);

  const parts = [];
  for (const d of course.decks) {
    parts.push(paint(box(d.hx * 2, d.hy * 2, d.hz * 2), '#ffcf4a', boxMat(d)));
    for (const s of [-1, 1]) parts.push(paint(box(0.2, 0.2, d.hz * 2 + 0.05), STEEL, boxMat(d, s * d.hx, d.hy, 0)));
  }
  // Floodlight masts and the sneakers.
  const ground = (x, z) => course.heightAt(x, z);
  for (const [x, z] of [[-30, 40], [32, 60], [-24, 112], [54, 116], [-24, 178], [50, 178]]) {
    const y = ground(x, z), lean = x > course.bowl.x ? 1 : -1;
    parts.push(paint(cyl(0.3, 0.45, 18, 8), '#5a6072', mat4(x, y + 9, z)), paint(box(1, 3.4, 6), '#3a3f4e', mat4(x - lean * 0.6, y + 18.5, z, 0, 0, lean * 0.35)));
    for (const dz of [-1.8, 0, 1.8]) for (const dy of [-0.8, 0.8]) parts.push(paint(cyl(0.62, 0.62, 0.3, 10), '#fff6c8', mat4(x - lean * 1.15 - lean * dy * 0.3, y + 18.3 + dy, z + dz, 0, 0, Math.PI / 2 + lean * 0.35)));
  }
  parts.push(...sneaker('#2f7be6', 42, ground(42, 150), 150, -1.9, 1.7), ...sneaker('#2f7be6', 45, ground(45, 158), 158, -1.5, 1.7));
  group.add(solid(parts, { outline: 0.05 }));

  // Graffiti walls. Each is a painted concrete block with a mural facing the course.
  const murals = [
    ['SEND IT', -29, 62, Math.PI / 2, '#ff4f6d', '#ffe45c'], ['CARVE', -20, 100, Math.PI / 2, '#23b5b0', '#ffffff'],
    ['DROP IN', 31, 40, -Math.PI / 2, '#7d4cff', '#7be36b'], ['BIG BOWL', course.bowl.x, 208, Math.PI, '#ff8a2a', '#2b2b33'],
  ];
  const blocks = [];
  for (const [text, x, z, yaw, bg, fg] of murals) {
    const y = ground(x, z), M = mat4(x, y, z, 0, yaw);
    blocks.push(paint(box(19, 6.4, 1.4), '#b9bfca', M.clone().multiply(mat4(0, 3, 0))));
    const s = sign(text, 18, 5.4, { bg, fg, font: 'italic 900 210px sans-serif' });
    s.applyMatrix4(M.clone().multiply(mat4(0, 3.1, 0.75)));
    group.add(s);
  }
  group.add(solid(blocks, { outline: 0.05 }));

  // Start gate over the drop-in.
  const D = course.drop, gate = [];
  for (const s of [-1, 1]) gate.push(paint(cyl(0.5, 0.5, 12, 8), '#ff4f6d', mat4(s * (D.hw + 1.5), D.top + 5, D.z0 - 1)));
  gate.push(paint(box(D.hw * 2 + 4, 0.6, 0.8), '#ff4f6d', mat4(0, D.top + 11, D.z0 - 1)));
  group.add(solid(gate, { outline: 0.05 }));
  const banner = sign('SKATE PARK', 20, 2.8, { bg: '#2b2b33', fg: '#ffcf4a', font: 'italic 900 120px sans-serif' });
  banner.position.set(0, D.top + 9.4, D.z0 - 1.5); banner.rotation.y = Math.PI;
  group.add(banner);

  return { group, update(time, tick = time * 60) { for (const b of boards) b.update(tick); } };
}
