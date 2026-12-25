// Pinball Machine scenery: the cabinet and its backbox, bumpers that light up when they kick, flippers, playfield lamps
// and the dark arcade around it. The walls are drawn low so the camera sees over them; the colliders behind them
// (shared/courses/pinball.js) reach right up to the glass.
import * as THREE from 'three';
import { Model, box, cyl, ball, cone, rbox, lathe, torus, tube, slab, boxMat, solid, glow, follow, sign, groundPaint, tunnelMouth, paint, mat4 } from '../fun-kit.js';

const RAIL_H = 2.6, CHROME = '#cfd6e6', PINK = '#ff3df2', CYAN = '#29f3ff', GOLD = '#ffd23f', INK = '#1c1450';
const RAILS = { cabinet: ['#5a2a8a', PINK], divider: ['#3a4a9a', CYAN], guide: ['#2f6fd0', CYAN], mid: ['#c2245e', GOLD] };

/** The playfield art: a sunburst behind the bumpers, a road of stars down the middle and lanes in their own colours. */
function art(course) {
  const T = course.table, P = course.playfield.x, D = course.divider, F = course.fast, S = course.scoop;
  const field = (x, z) => (z > T.zc ? Math.hypot(x - T.x, z - T.zc) - T.r : Math.max(D.x - x, x - T.x - T.r));
  const disc = (cx, cz, r, r0 = -1) => (x, z) => { const d = Math.hypot(x - cx, z - cz); return Math.max(d - r, r0 - d); };
  const star = (cx, cz, r, n = 5, spin = 0) => (x, z) => {
    const dx = x - cx, dz = z - cz, w = Math.PI / n, a = Math.abs((((Math.atan2(dx, dz) + spin) % (2 * w)) + 3 * w) % (2 * w) - w), d = Math.hypot(dx, dz);
    // The edge from a point of the star to the notch beside it.
    const px = r, qx = Math.cos(w) * r * 0.45, qy = Math.sin(w) * r * 0.45, ex = qx - px, l = Math.hypot(ex, qy);
    return ((d * Math.cos(a) - px) * qy - d * Math.sin(a) * ex) / l;
  };
  const rays = (cx, cz, n, r0, r1) => (x, z) => { const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz); return Math.max(field(x, z), d - r1, r0 - d, -Math.sin(Math.atan2(dz, dx) * n) * d * 0.1); };
  const zones = [
    { in: (x, z) => Math.max(-field(x, z), x > D.x && z < T.zc ? 1 : -1, z - T.zc - 30), color: '#3d2f86' },
    { in: (x, z) => Math.max(Math.abs(x - course.tee.x) - 7, 6 - z, z - 146), color: '#4c3aa6' },
    { in: field, color: '#24378f' },
    { in: rays(P, 154, 10, 0, 46), color: '#3350c4' },
    { in: disc(P, 154, 23), color: '#7a2fb0' },
    { in: rays(P, 154, 10, 0, 23), color: '#9a3fd0' },
    { in: disc(P, 154, 24, 23), color: GOLD, fine: 2 },
    { in: (x, z) => Math.max(F.x0 - x, x - F.x1, F.z0 - 6 - z, z - F.z1 - 4), color: '#1f8f8a' },
    { in: disc(course.spinner.x, course.spinner.z, 9.5), color: '#c2245e' },
    { in: star(course.spinner.x, course.spinner.z, 9, 6), color: '#ff5a7f', fine: 2 },
    { in: disc(course.spinner.x, course.spinner.z, 10.1, 9.5), color: '#ffffff', fine: 3 },
    { in: (x, z) => Math.max(Math.abs(x - P) - (z - 14) * 0.42, 14 - z, z - 54), color: '#4a2fa0' },
    { in: star(P, 40, 8, 5), color: GOLD, fine: 2 },
    { in: star(P, 40, 5.6, 5), color: '#ff7a3d', fine: 2 },
    { in: (x, z) => Math.max(Math.abs(x - S.x) - 6, S.z + 1 - z, z - course.bank.z - 3), color: '#7a1f4c' },
    { in: (x, z) => Math.max(Math.abs(x - P) - 12, z - 9), color: '#1f7f5c' },
    { in: disc(course.hole.x, course.hole.z, 9), color: '#37b87f', fine: 2 },
    { in: disc(course.hole.x, course.hole.z, 9.7, 9), color: '#ffffff', fine: 3 },
    { in: (x, z) => Math.max(D.x - x > 0 ? Math.abs(x - course.tee.x) - 8.5 : 9, z - 7, -z - 16.5), color: '#d0407a' },
  ];
  for (const s of [-1, 1]) for (const [dz, c] of [[62, '#29d3ff'], [122, GOLD]]) zones.push({ in: star(P + s * 17.5, dz + 66 * (dz < 100 ? 0.2 : 0), 3.4, 5), color: c, fine: 3 });
  return groundPaint(course, zones);
}

function cabinet(course) {
  const T = course.table, parts = [], neon = [], x0 = T.x - T.r, x1 = T.x + T.r;
  for (const d of course.decks) {
    if (!RAILS[d.kind]) continue;
    const [side, line] = RAILS[d.kind];
    // Low rail that follows the tilt under this piece of wall.
    const dir = { x: Math.sin(d.yaw), z: Math.cos(d.yaw) };
    const n = Math.max(1, Math.round((d.hz * 2) / 5)), w = (d.hz * 2) / n;
    for (let i = 0; i < n; i++) {
      const t = -d.hz + w * (i + 0.5), y = course.heightAt(d.x + dir.x * t, d.z + dir.z * t);
      const slope = Math.atan2(course.heightAt(d.x + dir.x * (t + 1), d.z + dir.z * (t + 1)) - course.heightAt(d.x + dir.x * (t - 1), d.z + dir.z * (t - 1)), 2);
      const m = (dy) => mat4(d.x + dir.x * t, y + dy, d.z + dir.z * t).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-slope, d.yaw, 0, 'YXZ')));
      parts.push(paint(box(d.hx * 2, RAIL_H + 1, w + 0.15), side, m(RAIL_H / 2 - 0.5)));
      parts.push(paint(box(d.hx * 2 + 0.3, 0.25, w + 0.15), CHROME, m(RAIL_H)));
      neon.push(paint(box(d.hx * 2 + 0.36, 0.22, w + 0.15), line, m(RAIL_H - 0.45)));
    }
  }
  // The body of the machine under the playfield, on four chrome legs.
  const zMid = (T.z0 + T.zc + T.r) / 2, L = T.zc + T.r - T.z0;
  const body = new THREE.Shape();
  body.moveTo(x0 - 1, -T.z0 + 1); body.lineTo(x0 - 1, -T.zc);
  body.absarc(T.x, -T.zc, T.r + 1, Math.PI, 0, true);
  body.lineTo(x1 + 1, -T.z0 + 1); body.closePath();
  const slab = new THREE.ExtrudeGeometry(body, { depth: 11, bevelEnabled: false, curveSegments: 40 });
  parts.push(paint(slab, (x, y) => (y < -10 ? '#c23a8a' : '#3b1f6e'), mat4(0, -12.6, 0, -Math.PI / 2, 0, 0)));
  for (const x of [x0 + 4, x1 - 4]) for (const z of [T.z0 + 4, zMid + L * 0.22]) parts.push(paint(cyl(1.2, 0.8, 30, 8), CHROME, mat4(x, -27, z)));
  // Plunger knob on the front.
  const tx = course.tee.x;
  parts.push(paint(cyl(0.6, 0.6, 7, 8), CHROME, mat4(tx, 0.2, T.z0 - 4, Math.PI / 2)), paint(ball(1.7, 12), '#ff3d3d', mat4(tx, 0.2, T.z0 - 8)));
  for (let i = 0; i < 6; i++) parts.push(paint(new THREE.TorusGeometry(1.1, 0.18, 5, 12), '#8b93a8', mat4(tx, 0.2, T.z0 - 1.4 - i * 0.7)));
  const g = new THREE.Group();
  g.add(solid(parts), glow(neon));
  return g;
}

function backbox(course) {
  const T = course.table, z = T.zc + T.r + 6, y = course.heightAt(0, T.zc + T.r), g = new THREE.Group();
  g.position.set(T.x, y, z);
  g.add(solid([paint(box(74, 34, 6), '#3b1f6e', mat4(0, 17, 3)), paint(box(76, 1.6, 7), CHROME, mat4(0, 34.5, 3)), paint(box(30, 8, 6), '#2a1550', mat4(0, -3, 3))], { outline: 0.08 }));
  const art = sign('GOLF CART\nPINBALL', 68, 22, { bg: '#c2245e', fg: '#ffe45c', font: 'italic 900 170px sans-serif' });
  art.position.set(0, 21.5, -0.15); art.rotation.y = Math.PI;
  const score = sign('DRAIN TO WIN', 68, 6, { bg: '#160a10', fg: '#ff8a2a', font: 'bold 70px monospace' });
  score.position.set(0, 6, -0.15); score.rotation.y = Math.PI;
  g.add(art, score);
  const bulbs = [];
  for (let i = 0; i < 25; i++) for (const yy of [10, 33]) bulbs.push(paint(ball(0.55, 7), i % 2 ? '#fff3a8' : '#ff9f1c', mat4(-34 + (i * 68) / 24, yy, -0.3)));
  g.add(glow(bulbs));
  return g;
}

/** A kicker's lit part has its own material so it can flash. */
const starPts = (r, n = 5, k = 0.45) => Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2, q = i % 2 ? r * k : r; return [Math.sin(a) * q, Math.cos(a) * q]; });
function toy(course, p, group, tilt) {
  const lit = new THREE.MeshBasicMaterial({ color: p.color || '#ffffff' });
  const base = new THREE.Color(p.color || '#ffffff');
  if (p.kind === 'pop') {
    const m = new Model();
    m.s(lathe([[p.r * 0.95, 0], [p.r * 0.95, 0.35], [p.r * 0.62, 0.7], [p.r * 0.6, p.h - 0.6], [p.r * 0.9, p.h], [0, p.h]], 28), '#f4efff', p.x, p.y, p.z);
    m.s(torus(p.r * 0.92, 0.26, Math.PI * 2, 30, 10), CHROME, p.x, p.y + 1.7, p.z, Math.PI / 2);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; m.s(cyl(0.14, 0.14, 1.6, 8), CHROME, p.x + Math.cos(a) * p.r * 0.78, p.y + 2.4, p.z + Math.sin(a) * p.r * 0.78); }
    const cap = new THREE.Mesh(lathe([[p.r * 0.95, 0], [p.r * 1.12, 0.12], [p.r * 1.08, 0.4], [p.r * 0.7, 0.95], [0, 1.1]], 32), lit);
    cap.position.set(p.x, p.y + p.h, p.z);
    m.s(slab(starPts(p.r * 0.62), 0.16, 0.04), '#ffffff', p.x, p.y + p.h + 1.12, p.z, -Math.PI / 2);
    const ring = new THREE.Mesh(new THREE.RingGeometry(p.r + 0.3, p.r + 0.9, 36), lit);
    ring.rotation.x = -Math.PI / 2 - Math.atan(tilt); ring.position.set(p.x, p.y + 0.45, p.z);
    group.add(m.mesh({ outline: 0.05 }), cap, ring);
  } else if (p.x2 !== undefined) {
    const dx = p.x2 - p.x, dz = p.z2 - p.z, L = Math.hypot(dx, dz);
    const m = new THREE.Mesh(rbox(p.r * 2, p.kind === 'target' ? 2.6 : 1, L, 0.4), p.kick ? lit : new THREE.MeshBasicMaterial({ color: '#8b93c8' }));
    m.position.set(p.x + dx / 2, p.y + 1.6, p.z + dz / 2);
    const ends = new Model();
    for (const [x, z] of [[p.x, p.z], [p.x2, p.z2]]) ends.s(lathe([[0.55, 0], [0.55, 0.3], [0.36, 0.5], [0.36, 3.2], [0.6, 3.4], [0.6, 3.7], [0, 3.8]], 14), p.kind === 'target' ? CHROME : '#ffffff', x, course.heightAt(x, z), z);
    group.add(ends.mesh());
    m.rotation.y = Math.atan2(dx, dz);
    group.add(m);
  }
  let t = 0;
  return { flash() { t = 1; }, update(dt, time) { t = Math.max(0, t - dt * 3.5); lit.color.copy(base).lerp(WHITE, t * 0.85).multiplyScalar(0.82 + t * 0.4 + Math.sin(time * 3 + p.x) * 0.08); } };
}
const WHITE = new THREE.Color('#ffffff');

function flipper(course, m) {
  const L = m.len, s = -m.side;
  const shape = new THREE.Shape();
  // A tapered bat: round at the pivot, slimmer at the tip.
  shape.absarc(0, 0, 1.35, Math.PI / 2, (Math.PI * 3) / 2, false);
  shape.absarc(L - 0.3, 0, 0.75, -Math.PI / 2, Math.PI / 2, false);
  const bat = (h, y, k, color) => paint(new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 8 }), color, mat4(0, y, 0, -Math.PI / 2, 0, s < 0 ? Math.PI : 0, k, k, 1));
  return follow(m, solid([bat(1.9, -1.2, 1.02, '#ff3d6e'), bat(0.5, 0.65, 0.94, '#ffffff'), paint(cyl(0.6, 0.6, 0.4, 12), '#ffd23f', mat4(0, 1.3, 0))], { outline: 0.05 }));
}

function spinner(mv) {
  const m = new Model(), L = mv.boxes[0].hx;
  m.s(lathe([[1.7, -1.6], [1.7, -1.2], [1.1, -0.9], [1.1, 1.2], [1.5, 1.5], [0.9, 2], [0, 2.1]], 24), CHROME).s(slab(starPts(1.5), 0.3, 0.06), GOLD, 0, 2.3, 0, -Math.PI / 2);
  for (const s of [-1, 1]) {
    m.f(rbox(L - 1, 2.5, 0.7, 0.3), s < 0 ? '#ff3d6e' : '#29d3ff', s * (L + 1) / 2, 0, 0).f(rbox(L - 2, 0.5, 0.8, 0.2), '#ffffff', s * (L + 1) / 2, 0.2, 0);
    m.s(cyl(0.75, 0.75, 2.9, 18), GOLD, s * (L - 0.1), 0, 0);
  }
  return m.mesh({ outline: 0.05 });
}
function bank(mv) {
  const m = new Model(), W = mv.boxes[0].hx;
  m.f(rbox(W * 2 + 0.2, 0.7, 1.7, 0.25), CHROME, 0, -1.25, 0);
  [-1, 0, 1].forEach((k) => {
    m.f(rbox(2, 2.9, 0.8, 0.3), ['#7be36b', '#ff3d6e', '#29d3ff'][k + 1], k * 2.13, 0.2, 0);
    for (const s of [-1, 1]) m.s(cyl(0.75, 0.75, 0.1, 20), '#ffffff', k * 2.13, 0.45, s * 0.42, Math.PI / 2).s(cyl(0.45, 0.45, 0.1, 18), GOLD, k * 2.13, 0.45, s * 0.48, Math.PI / 2);
  });
  return m.mesh({ outline: 0.05 });
}
/** The jackpot: a golden crown over the scoop, and the wire ramp that carries the ball down to the drain. */
function jackpot(course, group) {
  const S = course.scoop, p = course.portals[0], y = course.heightAt(S.x, S.z), m = new Model();
  // Its mouth looks up the table, the way the ball comes down.
  m.s(torus(3, 0.45, Math.PI, 28, 12), GOLD, S.x, y + 2.4, S.z + 0.3).rod([S.x - 3, y, S.z + 0.3], [S.x - 3, y + 2.4, S.z + 0.3], 0.45, GOLD, 12).rod([S.x + 3, y, S.z + 0.3], [S.x + 3, y + 2.4, S.z + 0.3], 0.45, GOLD, 12);
  m.f(rbox(8, 0.6, 5.6, 0.25), '#c2245e', S.x, y + 5.4, S.z - 2.3);
  const crown = [];
  for (let i = 0; i <= 10; i++) crown.push([-3.2 + i * 0.64, i % 2 ? 1 : 2.5]);
  m.s(slab([[-3, 0], ...crown, [3, 0]], 0.6, 0.1), GOLD, S.x, y + 6.3, S.z - 1);
  for (let i = 0; i < 6; i++) m.s(ball(0.36, 10), i % 2 ? '#ff3d6e' : '#29d3ff', S.x - 3.2 + i * 1.28, y + 8.9, S.z - 1);
  for (let i = 0; i < 3; i++) m.s(ball(0.45, 12), ['#29d3ff', '#ff3d6e', '#7be36b'][i], S.x - 1.8 + i * 1.8, y + 7, S.z - 0.6);
  const ty = p.to.y, line = [[0, y + 3, S.z - 5], [3, y + 3.4, S.z - 10], [6, y + 2.8, S.z - 17], [5, y + 2.4, S.z - 24], [1.5, ty + 5, p.to.z + 9], [0, ty + 4.6, p.to.z + 2]];
  const wire = (dx, dy) => line.map(([x, yy, z]) => [S.x + x + dx, yy + dy, z]);
  for (const [dx, dy] of [[-2, 0], [2, 0], [-1.1, -1], [1.1, -1]]) m.s(tube(wire(dx, dy), 0.16, 60, 8), CHROME);
  const mid = new THREE.CatmullRomCurve3(line.map(([x, yy, z]) => new THREE.Vector3(S.x + x, yy, z)));
  for (let i = 0; i <= 12; i++) { const q = mid.getPoint(i / 12); m.s(torus(2, 0.13, Math.PI, 14, 6), CHROME, q.x, q.y, q.z, 0, 0, Math.PI, 1, 0.6, 1); }
  group.add(m.mesh({ outline: 0.04 }));
  const t = tunnelMouth(3, [GOLD, '#ff3d6e']);
  t.group.position.set(S.x, y + 2.6, S.z - 3.4);
  group.add(t.group);
  const s = sign('JACKPOT', 7.4, 1.5, { bg: '#160a10', fg: '#ffd23f', font: '900 170px sans-serif' });
  s.position.set(S.x, y + 5.4, S.z + 0.75);
  group.add(s);
  return t;
}
export default function build(course) {
  const group = new THREE.Group(), T = course.table, P = course.playfield.x;
  group.add(art(course), cabinet(course), backbox(course));
  const vortex = jackpot(course, group);
  const toys = course.posts.map((p) => toy(course, p, group, course.tilt));
  const make = { flipper: (m) => flipper(course, m), spinner: (m) => follow(m, spinner(m)), bank: (m) => follow(m, bank(m)) };
  const flips = course.movers.map((m) => make[m.id](m));
  for (const f of flips) group.add(f.object);

  // Slingshot plastics: a coloured triangle over each kicker.
  const plastics = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape([new THREE.Vector2(P + s * 17, -32), new THREE.Vector2(P + s * 17, -24), new THREE.Vector2(P + s * 10.5, -20)]);
    plastics.push(paint(new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }), s < 0 ? '#ffb84d' : '#c98aff', mat4(0, 3.6, 0, -Math.PI / 2, 0, 0)));
  }
  group.add(solid(plastics, { outline: 0.04 }));

  // Lamps set in the playfield, lying on the tilt. They light in a sweep: up the plunger lane, round the arch, down to the drain.
  const lamps = [], tilt = new THREE.Euler(-Math.PI / 2 - Math.atan(course.tilt), 0, 0);
  const lamp = (x, z, geo, color, spin = 0) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    m.position.set(x, course.heightAt(x, z) + 0.24, z);
    m.rotation.copy(z > 20 ? tilt : new THREE.Euler(-Math.PI / 2, 0, 0));
    m.rotateZ(spin);
    group.add(m);
    lamps.push({ m, c: new THREE.Color(color) });
  };
  const chev = new THREE.ShapeGeometry(new THREE.Shape([[-1.6, 0], [0, 1.7], [1.6, 0], [1.6, 1.1], [0, 2.8], [-1.6, 1.1]].map(([x, y]) => new THREE.Vector2(x, y))));
  const dot = new THREE.CircleGeometry(0.95, 18);
  for (let z = 14; z <= 144; z += 8) lamp(course.tee.x, z, chev, '#ff9f1c', Math.PI);
  for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.93 - i * 0.082); lamp(T.x + Math.cos(a) * 31, T.zc + Math.sin(a) * 31, dot, i % 2 ? CYAN : PINK); }
  for (let z = 126; z >= 98; z -= 7) lamp(course.fast.x0 + 3.2, z, chev, CYAN);
  for (const z of [124, 118, 112]) lamp(P, z, dot, '#7be36b');
  for (const s of [-1, 1]) for (const z of [82, 76, 70]) lamp(P + s * 21.5, z, chev, '#ff9f1c');
  for (const z of [32, 27, 22]) lamp(P, z, dot, '#7be36b');
  for (const s of [-1, 1]) for (const z of [46, 41, 36]) lamp(P + s * 21, z, dot, '#ff5a4f');
  for (const z of [16, 11]) lamp(P, z, chev, '#ffd23f');

  // The arcade: a checked carpet far below, rows of glowing cabinets, a claw machine or two and neon on the walls.
  const room = new Model(), screens = [], cols = ['#29d3ff', '#ff3d6e', '#7be36b', '#ffd23f', '#b04cff', '#ff7a3d'], mid = (T.z0 + T.zc + T.r) / 2;
  room.f(new THREE.PlaneGeometry(1400, 1400, 28, 28), (x, y) => ((Math.floor(x / 50) + Math.floor(y / 50)) % 2 ? '#1d1236' : '#140c28'), T.x, -42, mid, -Math.PI / 2);
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2, r = 230 + (i % 3) * 45, M = mat4(T.x + Math.cos(a) * r, 0, mid + Math.sin(a) * r, 0, Math.atan2(-Math.cos(a), -Math.sin(a)), 0);
    const c = cols[i % 6], c2 = cols[(i + 2) % 6], lit = (geo, color, ...t) => screens.push(paint(geo, color, M.clone().multiply(mat4(...t))));
    room.at(M, (k) => {
      if (i % 7 === 3) {
        // Claw machine: a glass box of prizes.
        k.f(rbox(34, 36, 34, 2), '#7a1f4c', 0, -24, 0).f(rbox(36, 12, 36, 2), '#c2245e', 0, 44, 0).f(box(30, 44, 1), '#2b1b52', 0, 16, -15);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.s(cyl(1.2, 1.2, 46, 8), CHROME, sx * 16, 16, sz * 16);
        for (let j = 0; j < 22; j++) k.s(ball(4.4, 9), cols[(j * 5 + i) % 6], ((j * 7) % 25) - 12, -3 + ((j * 3) % 8), ((j * 11) % 25) - 12);
        k.s(cyl(0.6, 0.6, 16, 6), CHROME, 4, 30, 0).s(cone(4, 6, 6), CHROME, 4, 20, 0);
        lit(box(32, 7, 1), c, 0, 44, 18.4);
        return;
      }
      // A cabinet seen from the side: leaning screen, control shelf and a marquee that sticks out.
      const side = [[-14, -42], [14, -42], [14, -8], [19, -2], [17, 2], [9, 5], [5, 30], [15, 34], [15, 44], [-14, 44]];
      k.f(slab(side, 28), i % 2 ? '#2c1a55' : '#231447', 0, 0, 0, 0, -Math.PI / 2);
      for (const s of [-1, 1]) k.f(slab(side, 1.6, 0.3), c2, s * 15, 0, 0, 0, -Math.PI / 2);
      k.s(cyl(0.7, 0.7, 6, 8), CHROME, -7, 4, 14).s(ball(2, 12), c, -7, 7.5, 14);
      for (let j = 0; j < 4; j++) k.s(cyl(1.3, 1.3, 1.2, 12), cols[(i + j) % 6], 1 + j * 3.4, 2.4, 14.5 - (j % 2) * 2);
      lit(box(24, 21, 0.6), c, 0, 18, 8.1, -0.16); lit(box(27, 8, 0.6), c2, 0, 39, 15.6);
      // Something is being played on it: blocky invaders.
      for (let j = 0; j < 8; j++) lit(box(3, 2.4, 0.4), INK, -8 + (j % 4) * 5.4, 22 - Math.floor(j / 4) * 6, 8.6 - (Math.floor(j / 4) ? 0 : 0.8), -0.16);
      lit(box(4.6, 1.6, 0.4), '#ffffff', ((i * 5) % 13) - 6, 10, 9.9, -0.16);
      lit(box(5, 7, 0.4), c2, 0, -24, 14.3);
    });
  }
  group.add(room.mesh({ shadow: false }), glow(screens));

  // Two faint reflections across the glass.
  const shine = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.045, depthWrite: false, side: THREE.DoubleSide });
  for (const [x, w] of [[-18, 7], [-7, 2.5]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 74), shine);
    m.position.set(x + 8, course.heightAt(0, 90) + course.glass, 90);
    m.rotation.copy(tilt); m.rotateZ(-0.35);
    group.add(m);
  }

  let last = 0;
  return {
    group,
    onBump(i) { toys[i]?.flash(); },
    update(time, tick = time * 60) {
      const dt = Math.max(0, Math.min(0.1, time - last));
      last = time;
      for (const f of flips) f.update(tick);
      for (const t of toys) t.update(dt, time);
      vortex.update(time);
      const head = Math.floor(time * 9) % (lamps.length + 6);
      lamps.forEach(({ m, c }, i) => m.material.color.copy(c).multiplyScalar(i <= head && i > head - 5 ? 1 : 0.38));
    },
  };
}
