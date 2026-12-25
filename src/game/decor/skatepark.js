// Skate Park scenery: painted concrete, steel coping along every lip, giant skateboards, the full pipe, spray cans,
// boomboxes, a half-built wall of murals, floodlights and a crowd on the bleachers. Colliders live in
// shared/courses/skatepark.js; this only draws.
import * as THREE from 'three';
import { Model, box, cyl, ball, cone, rbox, lathe, torus, tube, capsule, slab, boxMat, follow, sign, groundPaint, tunnelMouth, crowd, paint, mat4 } from '../fun-kit.js';

const STEEL = '#c9d2de', WHEEL_R = 1.1, INK = '#2b2b33', RED = '#ff4f6d', SUN = '#ffcf4a', TEAL = '#23b5b0', VIOLET = '#7d4cff', LIME = '#7be36b', ORANGE = '#ff8a2a';

/** Coping: a pipe along the contour where the transitions meet the deck (marching squares over course.rise). */
function coping(course) {
  const B = course.bounds, s = 2, lines = [], f = (x, z) => course.rise(x, z) - 1;
  const cut = (x1, z1, a, x2, z2, b) => { const t = a / (a - b); return [x1 + (x2 - x1) * t, z1 + (z2 - z1) * t]; };
  for (let x = B.minX + 20; x < B.maxX - 20; x += s) for (let z = B.minZ + 20; z < B.maxZ - 20; z += s) {
    if (z < course.drop.z1 && Math.abs(x) < 26) continue;
    const a = f(x, z), b = f(x + s, z), c = f(x + s, z + s), d = f(x, z + s), p = [];
    if (a * b < 0) p.push(cut(x, z, a, x + s, z, b));
    if (b * c < 0) p.push(cut(x + s, z, b, x + s, z + s, c));
    if (c * d < 0) p.push(cut(x + s, z + s, c, x, z + s, d));
    if (d * a < 0) p.push(cut(x, z + s, d, x, z, a));
    if (p.length === 2) lines.push(p);
  }
  const geo = new THREE.CylinderGeometry(0.32, 0.32, 1, 8).rotateX(Math.PI / 2);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshToonMaterial({ color: STEEL }), lines.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  lines.forEach(([[x1, z1], [x2, z2]], i) => {
    q.setFromAxisAngle(up, Math.atan2(x2 - x1, z2 - z1));
    mesh.setMatrixAt(i, m.compose(new THREE.Vector3((x1 + x2) / 2, course.lip + 0.1, (z1 + z2) / 2), q, new THREE.Vector3(1, 1, Math.hypot(x2 - x1, z2 - z1) + 0.15)));
  });
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

/** Everything painted on the concrete. */
function art(course) {
  const { rise } = course, B = course.bowl, P = course.pocket, L = course.plaza, F = course.funbox, D = course.drop;
  const dropZone = (x, z) => Math.max(Math.abs(x) - D.hw, z - D.z1 - 4);
  const ring = (c, r0, r1) => (x, z) => { const d = Math.hypot(x - c.x, z - c.z); return Math.max(r0 - d, d - r1); };
  // 0 on the flat, 1 at the lip. Remembered, as every layer asks about the same spots.
  const seen = new Map(), u = (x, z) => {
    const key = Math.round(x * 256) * 4194304 + Math.round(z * 256);
    let v = seen.get(key);
    if (v === undefined) seen.set(key, v = rise(x, z));
    return v;
  };
  // A ribbon that wanders along the snake run: its sides are painted in stripes that follow the curve.
  const zones = [
    { in: (x, z) => (u(x, z) - 2.4) * 6, color: '#d9d3c8' },
    { in: (x, z) => Math.max((u(x, z) - 1.0) * 6, dropZone(x, z) < 0 ? 1 : -1), color: '#8ec3d6' },
    { in: (x, z) => Math.max((u(x, z) - 0.78) * 6, dropZone(x, z) < 0 ? 1 : -1), color: '#b9dde2' },
    { in: (x, z) => Math.max((u(x, z) - 0.4) * 6, dropZone(x, z) < 0 ? 1 : -1), color: '#d9e2e4' },
    { in: (x, z) => u(x, z) * 6 - 0.3, color: '#c4cad4' },
    // The roll-in, with a racing stripe down it.
    { in: (x, z) => Math.max(Math.abs(x) - D.hw - 1, z - D.z1 - 2, D.z0 - 3 - z), color: '#8f98ab' },
    { in: (x, z) => Math.max(Math.abs(x) - D.hw + 0.6, z - D.z0 + 2, -z - 16), color: SUN },
  ];
  [RED, SUN, TEAL, VIOLET].forEach((c, i) => zones.push({ in: (x, z) => Math.max(Math.abs(x - (i - 1.5) * 3) - 1.5, z - 34 - i * 3, D.z0 - 2 - z), color: c }));
  zones.push(
    { in: (x, z) => Math.max(Math.abs(x - F.x) - F.hx - F.run, Math.abs(z - F.z) - F.hz - F.run), color: ORANGE },
    { in: (x, z) => Math.max(Math.abs(x - F.x) - F.hx - 0.4, Math.abs(z - F.z) - F.hz - 0.4), color: SUN },
    { in: (x, z) => Math.max(Math.abs(x - F.x) - F.hx + 0.9, Math.abs(z - F.z) - F.hz + 0.9), color: RED },
    // An arrow to the full pipe.
    { in: (x, z) => Math.max(Math.abs(z - course.pipe.z) - (15 - x) * 0.55, 10.6 - x, x - 15), color: VIOLET, fine: 2 },
  );
  // Racing lines down the snake run and the link, spines in hazard stripes.
  const near = (pts) => (x, z) => { let d = 1e9; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], l = (bx - ax) ** 2 + (bz - az) ** 2, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l)); d = Math.min(d, Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t)); } return d; };
  for (const [pts, c] of [[course.snake, TEAL], [course.link, VIOLET]]) {
    const f = near(pts), box2 = pts.reduce((b, [x, z]) => [Math.min(b[0], x), Math.max(b[1], x), Math.min(b[2], z), Math.max(b[3], z)], [1e9, -1e9, 1e9, -1e9]);
    const g = (x, z) => (x < box2[0] - 8 || x > box2[1] + 8 || z < box2[2] - 8 || z > box2[3] + 8 ? 9 : f(x, z));
    zones.push({ in: (x, z) => g(x, z) - 2.6, color: c }, { in: (x, z) => g(x, z) - 1.5, color: '#ffffff' }, { in: (x, z) => g(x, z) - 0.9, color: c, fine: 2 });
  }
  for (const s of course.spines) {
    const body = (x, z) => Math.max(Math.abs(x - s.x) - s.run + 1, (z - s.z) * s.side - s.len + 1.5, u(x, z) * 6 - 0.6);
    zones.push({ in: body, color: SUN }, { in: (x, z) => Math.max(body(x, z), Math.abs(((((x + z) / 5) % 1) + 1) % 1 - 0.5) * 5 - 1.25), color: INK, fine: 2 });
  }
  zones.push(
    { in: ring({ x: L.x, z: course.movers.find((m) => m.id === 'spinboard').z }, 0, 11), color: '#ffb3c4', fine: 2 },
    { in: ring({ x: L.x, z: course.movers.find((m) => m.id === 'spinboard').z }, 9.4, 10.2), color: '#ffffff', fine: 3 },
    { in: ring(P, 0, P.r), color: VIOLET }, { in: ring(P, 0, P.r - 2), color: '#a98aff' }, { in: ring(P, 0, P.r - 4), color: VIOLET },
    { in: ring(B, 0, B.r + 1), color: '#4fd07f' }, { in: ring(B, 0, B.r - 1.6), color: '#7be8a0' }, { in: ring(B, 0, 5), color: '#4fd07f', fine: 2 },
  );
  return groundPaint(course, zones);
}

const boardOutline = (L, W) => { const p = []; for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + (i / 12) * Math.PI; p.push([L / 2 + Math.cos(a) * W / 2, Math.sin(a) * W / 2]); } for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 + (i / 12) * Math.PI; p.push([-L / 2 + Math.cos(a) * W / 2, Math.sin(a) * W / 2]); } return p; };
/** A board with popped ends, trucks and four turning wheels. Its deck sits at y = 3. */
function boardModel(v) {
  const g = new THREE.Group(), m = new Model(), [deck, stripe, wheel] = [[RED, '#29d3ff', SUN], [VIOLET, '#ffe45c', LIME], [TEAL, '#ffffff', ORANGE]][v];
  const plank = new THREE.ExtrudeGeometry(new THREE.Shape(boardOutline(8.2, 3).map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.34, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2, curveSegments: 8, steps: 1 });
  // Bend both ends up.
  const bend = (geo) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const over = Math.max(0, Math.abs(p.getX(i)) - 3.7); p.setZ(i, p.getZ(i) + over * over * 0.32); } geo.computeVertexNormals(); return geo; };
  m.put((geo, c, mt) => paint(geo, c, mt), bend(plank), deck, mat4(0, 2.7, 0, -Math.PI / 2));
  m.f(rbox(7.2, 0.1, 2.5, 0.05), INK, 0, 3.16, 0).f(rbox(6.8, 0.1, 0.45, 0.05), stripe, 0, 3.2, 0);
  for (const s of [-1, 1]) {
    m.f(rbox(1.5, 0.35, 1.3, 0.1), STEEL, s * 3.3, 2.5, 0).s(cone(0.55, 1, 12), STEEL, s * 3.3, 1.95, 0, Math.PI).f(rbox(0.6, 0.6, 2.2, 0.2), STEEL, s * 3.3, WHEEL_R + 0.25, 0).s(cyl(0.17, 0.17, 3, 8), '#8b93a8', s * 3.3, WHEEL_R, 0, Math.PI / 2);
    for (const z of [-0.45, 0.45]) for (const x of [-0.45, 0.45]) m.s(cyl(0.12, 0.12, 0.08, 6), STEEL, s * 3.3 + x, 3.24, z);
  }
  // Artwork underneath, for when it lies on its back.
  m.s(torus(0.9, 0.14, Math.PI * 2, 20, 6), stripe, 0, 2.62, 0, Math.PI / 2).f(slab([[-2.4, -0.2], [0.2, 1], [0, 0.3], [2.4, 0.2], [-0.2, -1], [0, -0.3]], 0.08), stripe, 0, 2.6, 0, Math.PI / 2);
  g.add(m.mesh({ outline: 0.05 }));
  const wheels = [];
  for (const x of [-3.3, 3.3]) for (const z of [-1.25, 1.25]) {
    const w = new Model().s(lathe([[0, -0.45], [WHEEL_R - 0.25, -0.45], [WHEEL_R, -0.25], [WHEEL_R, 0.25], [WHEEL_R - 0.25, 0.45], [0, 0.45]], 20), wheel, 0, 0, 0, Math.PI / 2).s(cyl(0.42, 0.42, 1, 12), '#ffffff', 0, 0, 0, Math.PI / 2).f(box(0.3, 1.5, 0.94), '#ffffff', 0, 0, 0).mesh();
    w.position.set(x, WHEEL_R, z);
    g.add(w); wheels.push(w);
  }
  return { g, wheels };
}
function rollingBoard(m) {
  const { g, wheels } = boardModel(m.v), f = follow(m, g);
  return { object: g, update(tick) { f.update(tick); for (const w of wheels) w.rotation.z = -g.position.x / WHEEL_R; } };
}
function spinningBoard(m, course) {
  // Upside down and one and a half times the size, spinning on a turntable.
  const { g, wheels } = boardModel(m.v), root = new THREE.Group(), k = 1.66;
  g.scale.setScalar(k); g.rotation.x = Math.PI; g.position.y = 3.35 * k - m.y + 0.35;
  root.add(g);
  const f = follow(m, root), plate = new Model().s(lathe([[3.4, 0], [3.4, 0.25], [2.8, 0.4], [0, 0.4]], 28), STEEL, m.x, course.heightAt(m.x, m.z), m.z).mesh();
  return { object: root, extra: plate, update(tick, time) { f.update(tick); wheels.forEach((w, i) => { w.rotation.z = time * (3 + i); }); } };
}

// ------------------------------------------------------------------ big props on the deck
const at = (course, x, z, yaw = 0, s = 1) => mat4(x, course.heightAt(x, z), z, 0, yaw, 0, s);
function sneaker(m, M, color, sole = RED) {
  m.at(M, (k) => {
    const out = []; for (let i = 0; i <= 28; i++) { const a = (i / 28) * Math.PI * 2; out.push([Math.sin(a) * (1.55 + 0.22 * Math.cos(a)), Math.cos(a) * 4.7]); }
    k.f(slab(out, 0.6, 0.14), '#ffffff', 0, 0.45, 0, -Math.PI / 2, 0, 0, 1.04).f(slab(out, 0.16, 0.1), sole, 0, 0.2, 0, -Math.PI / 2, 0, 0, 1.06);
    k.s(ball(1.5, 18), '#ffffff', 0, 0.9, 3, 0, 0, 0, 1.02, 0.75, 1.1).s(capsule(1.35, 3.4, 16), color, 0, 1.35, 0.4, Math.PI / 2 - 0.14).s(lathe([[1.45, 0], [1.42, 1.6], [1.3, 3], [1.42, 3.3], [1.15, 3.35], [1.05, 1.5]], 24), color, 0, 1.2, -2.3, 0, 0, 0, 1, 1, 1.25);
    k.s(capsule(0.62, 2.6, 12), '#ffffff', 0, 2.55, 0.5, Math.PI / 2 - 0.42, 0, 0, 1, 1, 0.5);
    for (let i = 0; i < 5; i++) k.s(tube([[-0.95, 2.05 + (4 - i) * 0.26, -0.9 + i * 0.75], [0, 2.75 + (4 - i) * 0.27, -0.8 + i * 0.75], [0.95, 2.05 + (4 - i) * 0.26, -0.55 + i * 0.75]], 0.14, 8, 6), '#fff6dc');
    for (const s of [-1, 1]) k.s(cyl(0.85, 0.85, 0.12, 20), '#ffffff', s * 1.42, 2.9, -2.3, 0, 0, Math.PI / 2).f(slab(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2, r = i % 2 ? 0.28 : 0.62; return [Math.sin(a) * r, Math.cos(a) * r]; }), 0.1), color, s * 1.52, 2.9, -2.3, 0, Math.PI / 2, 0);
  });
}
function sprayCan(m, M, c) {
  m.at(M, (k) => k.s(lathe([[0, 0], [1.4, 0], [1.5, 0.15], [1.5, 0.45]], 24), STEEL).s(cyl(1.42, 1.42, 5.4, 24), c, 0, 3.1, 0).f(rbox(1.9, 2.2, 0.3, 0.2), '#ffffff', 0, 3.2, 1.35).s(ball(0.6, 12), c, 0, 3.2, 1.5, 0, 0, 0, 1, 1, 0.4)
    .s(lathe([[1.5, 5.8], [1.5, 6.1], [1.1, 6.8], [0.6, 7.1], [0.6, 7.3], [0, 7.3]], 24), STEEL).s(cyl(0.42, 0.42, 0.6, 14), '#ffffff', 0, 7.6, 0).s(cyl(0.1, 0.1, 0.16, 8), INK, 0, 7.65, 0.42, Math.PI / 2));
}
function boombox(m, M, c) {
  m.at(M, (k) => {
    k.f(rbox(9, 5, 2.4, 0.5), c, 0, 2.6, 0).f(rbox(8.4, 1, 2.6, 0.2), INK, 0, 4.2, 0).s(tube([[-3.6, 5, 0], [-3.4, 6.6, 0], [3.4, 6.6, 0], [3.6, 5, 0]], 0.26, 26), STEEL);
    for (const s of [-1, 1]) k.s(torus(1.35, 0.2, Math.PI * 2, 26), STEEL, s * 2.8, 2, 1.25).s(lathe([[1.3, 0], [0.9, -0.2], [0.45, -0.35], [0.4, 0.05], [0, 0.15]], 22), INK, s * 2.8, 2, 1.35, Math.PI / 2).s(ball(0.42, 12), '#ffffff', s * 2.8, 2, 1.3, 0, 0, 0, 1, 1, 0.4);
    k.f(rbox(2.2, 1.5, 0.3, 0.12), '#dff6ff', 0, 1.8, 1.2);
    for (const s of [-1, 1]) k.s(cyl(0.34, 0.34, 0.2, 10), INK, s * 0.5, 1.8, 1.4, Math.PI / 2);
    for (let i = 0; i < 5; i++) k.f(rbox(0.7, 0.4, 0.3, 0.1), [RED, SUN, LIME, '#29d3ff', '#ffffff'][i], -3.2 + i * 0.95, 4.25, 1.35);
    k.s(cyl(0.35, 0.35, 0.3, 12), SUN, 2.4, 4.2, 1.35, Math.PI / 2).s(cyl(0.35, 0.35, 0.3, 12), SUN, 3.4, 4.2, 1.35, Math.PI / 2).rod([3.8, 5, -0.6], [5.4, 9.5, -0.6], 0.07, STEEL);
  });
}

export default function build(course) {
  const group = new THREE.Group(), y = course.heightAt;
  group.add(art(course), coping(course));
  const boards = course.movers.map((m) => (m.id === 'board' ? rollingBoard(m) : spinningBoard(m, course)));
  for (const b of boards) { group.add(b.object); if (b.extra) group.add(b.extra); }

  const m = new Model();
  for (const d of course.decks) {
    if (d.kind === 'ledge') {
      m.f(rbox(d.hx * 2, d.hy * 2, d.hz * 2, 0.12), '#ffcf4a', d.x, d.y, d.z);
      for (const s of [-1, 1]) m.s(cyl(0.14, 0.14, d.hz * 2, 8), STEEL, d.x + s * (d.hx - 0.08), d.y + d.hy, d.z, Math.PI / 2);
    } else m.put((g, c, mt) => paint(g, c, mt), rbox(d.hx * 2, d.hy * 2, d.hz * 2, 0.25), '#9aa3b2', boxMat(d));
  }
  // The full pipe: a banded concrete tube at its mouth and where it comes out.
  const mouths = [];
  const pipe = (x, py, z, yaw, back) => {
    const R = course.pipe.r + 0.5;
    m.at(mat4(x, py + R - 0.5, z, 0, yaw, 0), (k) => {
      for (let i = 0; i < 4; i++) k.s(new THREE.CylinderGeometry(R + 0.35, R + 0.35, 2, 30, 1, true), i % 2 ? '#aab2c0' : '#c4cad4', 0, 0, (back ? -1 : 1) * (0.9 + i * 2), Math.PI / 2);
      k.s(torus(R + 0.12, 0.42, Math.PI * 2, 34, 10), ORANGE, 0, 0, 0);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; k.s(cyl(0.2, 0.2, 0.3, 8), INK, Math.cos(a) * (R + 0.12), Math.sin(a) * (R + 0.12), back ? 0.4 : -0.4, Math.PI / 2); }
    });
    const t = tunnelMouth(R, [VIOLET, TEAL]);
    t.group.position.set(x + Math.sin(yaw) * (back ? -1 : 1) * 1.6, py + R - 0.5, z + Math.cos(yaw) * (back ? -1 : 1) * 1.6);
    t.group.rotation.y = yaw + (back ? 0 : Math.PI);
    group.add(t.group); mouths.push(t);
  };
  const p = course.portals[0];
  pipe(p.x, p.y, p.z, p.yaw, false);
  pipe(p.to.x, p.to.y, p.to.z, p.to.yaw, true);

  for (const c of course.posts) m.s(lathe([[1.5, 0], [1.5, 0.3], [1.15, 0.4], [0.35, 4], [0.25, 4.4], [0, 4.4]], 22), ORANGE, c.x, 0, c.z).s(lathe([[0.96, 1.2], [0.72, 2.2]], 22), '#ffffff', c.x, 0, c.z).s(lathe([[0.64, 2.6], [0.48, 3.3]], 22), '#ffffff', c.x, 0, c.z).f(rbox(3.2, 0.3, 3.2, 0.12), ORANGE, c.x, 0.15, c.z);

  // Floodlight masts.
  for (const [x, z] of [[-30, 40], [34, 50], [-26, 112], [56, 122], [-26, 186], [50, 214], [92, 130], [148, 120], [90, 40], [148, 30]]) {
    const lean = Math.atan2((x < 60 ? 10 : 118) - x, 110 - z) , by = y(x, z);
    m.at(mat4(x, by, z, 0, lean, 0), (k) => {
      k.s(lathe([[0.9, 0], [0.9, 0.5], [0.42, 0.9], [0.28, 19]], 14), '#5a6072').f(rbox(7, 3.8, 0.8, 0.25), '#3a3f4e', 0, 19.4, 0.3, 0.35);
      for (let i = 0; i < 6; i++) k.s(lathe([[0.4, -0.1], [0.85, 0.35], [0.75, 0.4], [0, 0.3]], 16), i < 6 ? '#fff6c8' : STEEL, -2.2 + (i % 3) * 2.2, 18.6 + Math.floor(i / 3) * 1.7, 0.7 - Math.floor(i / 3) * -0.6, Math.PI / 2 + 0.35);
    });
  }
  sneaker(m, at(course, 46, 148, -1.9, 1.8), '#2f7be6'); sneaker(m, at(course, 50, 157, -1.5, 1.8), '#2f7be6');
  sneaker(m, at(course, 152, 74, 2.4, 1.6), RED, SUN); sneaker(m, at(course, 158, 80, 2.0, 1.6), RED, SUN);
  [[-30, 128, RED], [-34, 133, TEAL], [-28, 136, SUN], [62, 96, VIOLET], [67, 92, LIME], [150, 160, ORANGE], [154, 155, '#29d3ff']].forEach(([x, z, c]) => sprayCan(m, at(course, x, z, x < 0 ? 1.2 : -1.2, 1.15), c));
  // One can has rolled over, in a puddle of its own paint.
  sprayCan(m, mat4(60, y(60, 104) + 1.7, 104, Math.PI / 2, 0.8, 0, 1.15), ORANGE);
  boombox(m, at(course, 34, 72, -Math.PI / 2 - 0.3, 1.5), RED); boombox(m, at(course, 96, 74, 1.2, 1.5), VIOLET);
  // Traffic cones and a bin of spare boards.
  for (const [x, z] of [[-24, 24], [-27, 20], [25, 88], [144, 100]]) m.s(lathe([[1, 0], [1, 0.2], [0.75, 0.3], [0.12, 2.6], [0, 2.6]], 16), ORANGE, x, y(x, z), z).s(lathe([[0.56, 1], [0.36, 1.7]], 16), '#ffffff', x, y(x, z), z);
  group.add(m.mesh({ outline: 0.045 }));

  // Murals on concrete walls.
  const murals = [
    ['SEND IT', -30, 62, Math.PI / 2, RED, '#ffe45c'], ['CARVE', -20, 104, Math.PI / 2, TEAL, '#ffffff'], ['FULL PIPE', 27, 58, -Math.PI / 2, VIOLET, LIME],
    ['MIND THE SPINES', 50, 212, Math.PI, ORANGE, INK], ['HALF PIPE', -26, 206, 2.4, '#2f7be6', '#ffffff'], ['BIG BOWL', course.bowl.x, course.pocket.z - 30, 0, RED, '#ffffff'], ['SHOVE IT', 92, 118, Math.PI / 2, LIME, INK],
  ];
  const walls = new Model();
  for (const [text, x, z, yaw, bg, fg] of murals) {
    const M = mat4(x, y(x, z), z, 0, yaw);
    walls.at(M, (k) => {
      k.f(rbox(20, 6.8, 1.6, 0.2), '#b9bfca', 0, 3, 0).f(rbox(20.6, 0.5, 2.1, 0.15), STEEL, 0, 6.5, 0);
      for (let i = 0; i < 9; i++) k.s(cyl(0.16, 0.16, 0.5 + ((i * 7) % 5) * 0.35, 6), fg, -7.6 + i * 1.9, 0.75 - ((i * 7) % 5) * 0.17, 0.82);
    });
    const s = sign(text, 18.4, 5.2, { bg, fg, font: `italic 900 ${text.length > 10 ? 130 : 210}px sans-serif` });
    s.applyMatrix4(M.clone().multiply(mat4(0, 3.3, 0.86)));
    group.add(s);
  }
  group.add(walls.mesh({ outline: 0.05 }));

  // Start gate over the drop-in, with bunting.
  const D = course.drop, gate = new Model();
  for (const s of [-1, 1]) gate.s(lathe([[1.1, 0], [1.1, 0.6], [0.55, 1], [0.5, 12]], 16), RED, s * (D.hw + 1.5), D.top - 1, D.z0 - 1).s(ball(0.9, 14), SUN, s * (D.hw + 1.5), D.top + 11.6, D.z0 - 1);
  gate.f(rbox(D.hw * 2 + 4, 0.8, 1, 0.3), RED, 0, D.top + 11, D.z0 - 1).f(rbox(21, 3.6, 0.5, 0.3), SUN, 0, D.top + 9.2, D.z0 - 1);
  for (let i = 0; i < 12; i++) gate.f(slab([[-0.6, 0], [0.6, 0], [0, -1.2]], 0.08), [RED, SUN, TEAL, VIOLET][i % 4], (i < 6 ? -14.8 : 10.6) + (i % 6) * 0.86, D.top + 10.6, D.z0 - 1);
  group.add(gate.mesh({ outline: 0.05 }));
  const banner = sign('SKATE PARK', 20, 2.8, { bg: INK, fg: SUN, font: 'italic 900 120px sans-serif' });
  banner.position.set(0, D.top + 9.2, D.z0 - 1.5); banner.rotation.y = Math.PI;
  group.add(banner);

  // Bleachers with skaters watching the hall, the plaza and the bowl.
  const seats = new Model(), spots = [];
  for (const [x, z, yaw, n] of [[20, 208, Math.PI, 9], [86, 208, Math.PI, 9], [146, 134, -Math.PI / 2, 8], [140, 44, -Math.PI / 2, 9], [96, 22, Math.PI / 2, 8], [-26, 78, Math.PI / 2, 7]]) {
    const by = y(x, z), c = Math.cos(yaw), s = Math.sin(yaw);
    for (let row = 0; row < 3; row++) {
      const back = -row * 2.4, h = 1.1 + row * 1.2;
      seats.at(mat4(x, by, z, 0, yaw, 0), (k) => { k.f(rbox(n * 2.4, 0.35, 1.5, 0.1), [TEAL, SUN, RED][row], 0, h, back); for (const e of [-1, 0, 1]) k.f(box(0.3, h, 0.3), STEEL, e * n * 1.1, h / 2, back); });
      for (let i = 0; i < n; i++) if ((i * 5 + row * 7 + n) % 4) { const u = (i - (n - 1) / 2) * 2.4; spots.push({ x: x + c * u + s * back, y: by + h + 0.18, z: z - s * u + c * back, yaw, s: 1.25 }); }
    }
  }
  group.add(seats.mesh());
  const fans = crowd(spots, ['casual3-f', 'casual-bald', 'ninja-sand', 'casual2', 'zombie', 'worker-f', 'casual-f', 'pug']);
  group.add(fans.group);

  return {
    group,
    update(time, tick = time * 60) {
      for (const b of boards) b.update(tick, time);
      for (const t of mouths) t.update(time);
      fans.update(time);
    },
  };
}
