// Robot Factory scenery: painted steel walls, moving belts, pistons, the welding arm, the goalkeeper robot, giant
// presses and the factory hall. Colliders live in shared/courses/factory.js; this only draws them.
import * as THREE from 'three';
import { vcolMat, paint, merge, mat4, addOutline } from '../toon.js';
import { ofKind, instanced, box, cyl, ball, solid, poseMover, beltMesh, hash, glow } from '../decor-kit.js';

const YEL = '#ffc531', INK = '#2b3040', ORANGE = '#ff7a2e', STEEL = '#8d99ad';
const hazard = (x, y, z) => (Math.floor((z + y) * 2.4 + 100) % 2 ? YEL : INK);

function robot(parts, color, s = 1) {
  const P = (g) => parts.push(g.applyMatrix4(new THREE.Matrix4().makeScale(s, s, s)));
  for (const sx of [-1, 1]) { P(box(sx * 1.0, 1.2, 0, 0.9, 2.4, 1.1, STEEL)); P(box(sx * 1.0, 0.3, 0.3, 1.2, 0.6, 1.9, INK)); }
  P(box(0, 4, 0, 3.6, 3.4, 2.4, color)); P(box(0, 4.3, 1.25, 2.2, 1.6, 0.2, INK));
  for (let i = 0; i < 3; i++) P(ball(-0.7 + i * 0.7, 4.3, 1.4, 0.24, ['#ff4b3e', YEL, '#5bf08a'][i]));
  P(box(0, 5.95, 0, 1, 0.5, 1, STEEL)); P(box(0, 7.1, 0, 2.6, 1.9, 2.1, color)); P(box(0, 7.2, 1.08, 2.1, 0.8, 0.2, INK));
  for (const sx of [-1, 1]) { P(ball(sx * 0.5, 7.2, 1.2, 0.3, '#7ff6ff')); P(cyl(sx * 1.45, 7.1, 0, 0.35, 0.35, 0.5, STEEL, 8, 0, Math.PI / 2)); }
  P(cyl(0, 8.5, 0, 0.08, 0.08, 1, STEEL, 5)); P(ball(0, 9.1, 0, 0.28, '#ff4b3e'));
}
function robotArm(color, s) {
  const p = [ball(0, 0, 0, 0.75, STEEL), box(0, -1.4, 0, 0.8, 2.4, 0.8, color), ball(0, -2.7, 0, 0.55, STEEL), box(0, -3.4, 0.4, 0.7, 1.2, 0.7, INK)];
  const m = solid(p.map((g) => g.applyMatrix4(new THREE.Matrix4().makeScale(s, s, s))));
  return m;
}
function gearGeo(r, color) {
  const parts = [cyl(0, 0, 0, r, r, 0.9, color, 20, Math.PI / 2), cyl(0, 0, 0, r * 0.45, r * 0.45, 1.3, INK, 12, Math.PI / 2)];
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; parts.push(box(Math.cos(a) * r, Math.sin(a) * r, 0, r * 0.32, r * 0.32, 0.9, color, 0, 0, a)); }
  return merge(parts);
}

export default function build(course) {
  const group = new THREE.Group(), B = course.bounds, mat = vcolMat();
  const wallGeo = merge([paint(new THREE.BoxGeometry(2, 1.7, 2), '#4a5674', mat4(0, -0.15, 0)), paint(new THREE.BoxGeometry(2.3, 0.32, 2.02), YEL, mat4(0, 0.85, 0))]);
  group.add(instanced(ofKind(course, 'wall'), wallGeo, mat));
  group.add(instanced(ofKind(course, 'divider'), merge([paint(new THREE.BoxGeometry(2, 2, 2), ORANGE)]), mat));

  const parts = [];
  // Bank walls: striped so they read as something to aim at.
  for (const d of ofKind(course, 'bank')) {
    const n = Math.round(d.hz);
    for (let i = 0; i < n; i++) {
      const g = box(0, 0, -d.hz + ((i + 0.5) * 2 * d.hz) / n, d.hx * 2.2, d.hy * 2.1, (2 * d.hz) / n, i % 2 ? '#ffffff' : '#ff4b3e');
      parts.push(g.applyMatrix4(mat4(d.x, d.y, d.z, 0, d.yaw)));
    }
  }
  for (const d of ofKind(course, 'housing')) {
    parts.push(box(d.x, d.y, d.z, d.hx * 2, d.hy * 2, d.hz * 2, '#3f6fd0'), box(d.x, d.y * 2 + 0.2, d.z, d.hx * 2 + 0.4, 0.5, d.hz * 2 + 0.4, hazard));
    for (const s of [-1, 1]) parts.push(cyl(d.x + s * 3, d.y * 2 + 1.6, d.z, 0.5, 0.6, 2.6, STEEL, 8));
  }
  for (const d of ofKind(course, 'hub')) parts.push(cyl(d.x, 1.5, d.z, 1.7, 2, 3, STEEL, 14), cyl(d.x, 3.3, d.z, 1.3, 1.5, 0.8, ORANGE, 14), ball(d.x, 4, d.z, 0.7, '#ff4b3e'));
  // Presses: big stepped machines with vents, pipes and rows of lamps.
  course.presses.forEach((p, k) => {
    const cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2, w = p.x1 - p.x0, d = p.z1 - p.z0, col = k ? '#d95f43' : '#3a8fa8';
    parts.push(box(cx, p.h * 0.27, cz, w, p.h * 0.54, d, '#59657d'), box(cx, p.h * 0.55, cz, w + 0.4, 0.7, d + 0.4, hazard), box(cx, p.h * 0.78, cz, w - 2, p.h * 0.45, d - 2, col));
    for (let z = p.z0 + 4; z < p.z1 - 2; z += 6) {
      for (const [x, s] of [[p.x0, -1], [p.x1, 1]]) {
        parts.push(box(x + s * 0.1, p.h * 0.26, z, 0.5, 3.6, 3.8, INK));
        for (let i = 0; i < 4; i++) parts.push(box(x + s * 0.3, p.h * 0.26 - 1.2 + i * 0.8, z, 0.4, 0.3, 3.2, STEEL));
        parts.push(ball(x - s * 0.9, p.h * 0.8, z, 0.6, hash(z, k) > 0.5 ? '#5bf08a' : YEL));
      }
      parts.push(cyl(cx + (hash(z, 3) - 0.5) * (w - 8), p.h + 1.5, z, 1.1, 1.3, 4, STEEL, 9));
    }
  });
  // The hall: corrugated panels with a band of lit windows and roof trusses' feet.
  const lit = [];
  for (const d of ofKind(course, 'hall')) {
    const alongX = d.hx > d.hz, L = (alongX ? d.hx : d.hz) * 2, sgn = alongX ? Math.sign(d.z - 71) : Math.sign(d.x - 31);
    parts.push(box(d.x, d.y, d.z, d.hx * 2, d.hy * 2, d.hz * 2, '#7a8398'));
    for (let a = -L / 2 + 5; a < L / 2; a += 10) {
      const x = d.x + (alongX ? a : -sgn * 1.0), z = d.z + (alongX ? -sgn * 1.0 : a), ry = alongX ? 0 : Math.PI / 2;
      parts.push(box(x, 7.5, z, 1.1, 15, 0.8, '#5b647a', ry), box(x, 1, z, 10, 2, 0.5, hazard, ry));
      lit.push(box(x + (alongX ? 5 : 0), 10.5, z + (alongX ? 0 : 5), 6.5, 3, 0.4, '#ffe9a8', ry));
    }
    parts.push(box(d.x, 15.4, d.z, d.hx * 2 + 0.6, 0.8, d.hz * 2 + 0.6, ORANGE));
  }
  group.add(solid(lit, { shadow: false, mat: new THREE.MeshBasicMaterial({ vertexColors: true }) }));
  // Outside: yard, neighbouring sheds and smokestacks.
  parts.push(cyl(31, -1.6, 71, 900, 900, 3, '#6d6a74', 32));
  const stacks = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + hash(i) * 0.3, r = 170 + hash(i, 1) * 90, x = 31 + Math.cos(a) * r, z = 71 + Math.sin(a) * r, h = 18 + hash(i, 2) * 20;
    parts.push(box(x, h / 2, z, 34, h, 26, ['#77758a', '#8a7c84', '#66708a'][i % 3], a), box(x, h, z, 36, 1.4, 28, '#50566a', a));
    if (i % 2 === 0) { parts.push(cyl(x, h + 16, z, 3, 4.2, 34, '#a8685a', 10), cyl(x, h + 30, z, 3.3, 3.3, 3, '#f4ead2', 10)); stacks.push([x, h + 34, z]); }
  }
  const main = solid(parts);
  group.add(main);

  // Belts, with a turning roller at each end.
  const belts = course.belts.map((b) => beltMesh(course, b, b.dir[0] > 0 ? '#2f3a4e' : '#4a2f38', b.dir[0] > 0 ? '#5bf08a' : '#ff6a4a', b.speed));
  belts.forEach((b) => group.add(b.mesh));

  // Movers.
  const posed = course.movers.map((m) => {
    const g = new THREE.Group(), p = [];
    if (m.part === 'piston') {
      const f = -m.side;
      p.push(cyl(0, 0, 0, 0.75, 0.75, 11, '#dfe6f0', 12, 0, Math.PI / 2), box(f * 5, 0, 0, 1.2, 2.8, 3.8, '#ff4b3e'), box(f * 4.2, 0, 0, 0.6, 3, 4, hazard), box(f * 5.62, 0, 0, 0.1, 1.8, 2.8, '#ffb0a0'));
      for (const s of [-1, 1]) p.push(cyl(-f * 0.5, 0.7 * s, 1.1 * s, 0.25, 0.25, 9, STEEL, 7, 0, Math.PI / 2));
    } else if (m.part === 'arm') {
      p.push(box(0, 0, 0, m.len * 2, 1.0, 1.1, ORANGE));
      for (const s of [-1, 1]) {
        p.push(box(s * (m.len - 1.4), 0, 0, 2.8, 1.8, 1.4, INK), box(s * m.len * 0.45, 0, 0, 1.2, 1.4, 1.5, YEL), ball(s * (m.len - 0.3), 0, 0, 0.55, '#7ff6ff'));
      }
    } else {
      p.push(box(0, -1.7, 0, 4, 1, 2, INK), box(0, -0.1, 0, 3.8, 2.4, 1.7, '#3f9ff0'), box(0, 1.6, -0.1, 2.4, 1.3, 1.6, '#e8eef8'), box(0, 1.65, -0.92, 1.9, 0.6, 0.1, INK), cyl(0, 2.7, 0, 0.07, 0.07, 1, STEEL, 5), ball(0, 3.2, 0, 0.26, '#ff4b3e'));
      for (const s of [-1, 1]) p.push(ball(s * 0.45, 1.65, -0.98, 0.24, YEL), box(s * 2.2, 0.2, -0.5, 0.7, 1.4, 1.2, '#ffffff'), cyl(s * 1.4, -1.8, 0, 0.6, 0.6, 2.1, STEEL, 10, Math.PI / 2));
    }
    const mesh = solid(p);
    addOutline(mesh, 0.05);
    g.add(mesh); group.add(g);
    return { g, m };
  });

  // Robots standing round the floor wave now and then.
  const arms = [];
  course.bots.forEach((b, i) => {
    const color = ['#ff8a3c', '#4fb6e8', '#a5d84a', '#e65aa0', '#ffc531'][i % 5], p = [], g = new THREE.Group();
    robot(p, color, b.s);
    const body = solid(p); addOutline(body, 0.05);
    g.add(body); g.position.set(b.x, 0, b.z); g.rotation.y = b.yaw;
    for (const s of [-1, 1]) { const a = robotArm(color, b.s); a.position.set(s * 2.4 * b.s, 5.2 * b.s, 0); g.add(a); arms.push({ a, s, i }); }
    group.add(g);
  });
  // Gears on the hall walls.
  const gears = [];
  [[-44, 9, 8, 4, 1], [-44, 6.5, 14.6, 2.6, -1.5], [-44, 8.5, 100, 5, 0.8], [106, 8.5, 62, 5, -0.8], [106, 7, 70.4, 3.2, 1.25]].forEach(([x, y, z, r, w], i) => {
    const m = new THREE.Mesh(gearGeo(r, [YEL, ORANGE, '#4fb6e8'][i % 3]), mat), h = new THREE.Group();
    h.position.set(x + (x < 0 ? 0.8 : -0.8), y, z); h.rotation.y = Math.PI / 2; h.add(m); group.add(h);
    gears.push({ m, w: w * 0.6 });
  });
  // An overhead line carries robot heads across the hall, well above any cart.
  const N = 14, line = { x0: B.minX + 6, x1: B.maxX - 6, y: 27, z: 95 };
  group.add(solid([box(31, line.y + 3.2, line.z, line.x1 - line.x0, 0.6, 1.2, INK), ...[line.x0, line.x1].map((x) => box(x, line.y / 2 + 1.5, line.z, 1.6, line.y + 3, 1.6, YEL))]));
  const headGeo = merge([box(0, 0, 0, 2.6, 1.9, 2.1, '#e8eef8'), box(0, 0.1, -1.08, 2.1, 0.8, 0.2, INK), ball(-0.5, 0.1, -1.2, 0.3, '#7ff6ff'), ball(0.5, 0.1, -1.2, 0.3, '#7ff6ff'), cyl(0, 2, 0, 0.1, 0.1, 2.2, STEEL, 5)]);
  const heads = new THREE.InstancedMesh(headGeo, mat, N);
  heads.frustumCulled = false; group.add(heads);
  // Smoke.
  const puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#d9c4b8', transparent: true, opacity: 0.55, depthWrite: false }), stacks.length * 5);
  puffs.frustumCulled = false; group.add(puffs);
  const sparks = [-1, 1].map((s) => { const k = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 0), glow('#9ff4ff', 0.5)); k.position.x = s * (course.arm.len - 0.2); posed.find((q) => q.m.part === 'arm').g.add(k); return k; });

  const M = new THREE.Matrix4();
  return {
    group,
    update(time, tick) {
      const t = tick ?? time * 60;
      for (const { g, m } of posed) poseMover(g, m, t);
      for (const b of belts) b.update(time);
      for (const g of gears) g.m.rotation.z = time * g.w;
      for (const { a, s, i } of arms) a.rotation.set(Math.sin(time * 1.6 + i * 2) * 0.5, 0, i % 2 && s > 0 ? 2.5 + Math.sin(time * 5 + i) * 0.35 : s * 0.12);
      for (let i = 0; i < N; i++) { const k = ((i / N + time * 0.012) % 1); heads.setMatrixAt(i, M.makeTranslation(line.x0 + 3 + k * (line.x1 - line.x0 - 6), line.y + Math.sin(time * 2 + i) * 0.1, line.z)); }
      heads.instanceMatrix.needsUpdate = true;
      stacks.forEach(([x, y, z], i) => { for (let j = 0; j < 5; j++) { const k = (j / 5 + time * 0.05 + i * 0.13) % 1, r = 3 + k * 9; puffs.setMatrixAt(i * 5 + j, M.makeScale(r, r, r).setPosition(x + k * 22, y + k * 34, z)); } });
      puffs.instanceMatrix.needsUpdate = true;
      sparks.forEach((k, i) => k.scale.setScalar(0.6 + Math.abs(Math.sin(time * 23 + i * 2)) * 0.9));
    },
  };
}
