// Pinball Machine scenery: the cabinet and its backbox, bumpers that light up when they kick, flippers, playfield lamps
// and the dark arcade around it. The walls are drawn low so the camera sees over them; the colliders behind them
// (shared/courses/pinball.js) reach right up to the glass.
import * as THREE from 'three';
import { box, cyl, ball, boxMat, solid, glow, follow, sign, paint, mat4 } from '../fun-kit.js';

const RAIL_H = 2.6, CHROME = '#cfd6e6', PINK = '#ff3df2', CYAN = '#29f3ff';

function cabinet(course) {
  const T = course.table, parts = [], neon = [], x0 = T.x - T.r, x1 = T.x + T.r;
  for (const d of course.decks) {
    if (d.kind !== 'cabinet' && d.kind !== 'divider' && d.kind !== 'guide') continue;
    // Low rail that follows the tilt under this piece of wall.
    const dir = { x: Math.sin(d.yaw), z: Math.cos(d.yaw) };
    const n = Math.max(1, Math.round((d.hz * 2) / 5)), w = (d.hz * 2) / n;
    for (let i = 0; i < n; i++) {
      const t = -d.hz + w * (i + 0.5), y = course.heightAt(d.x + dir.x * t, d.z + dir.z * t);
      const slope = Math.atan2(course.heightAt(d.x + dir.x * (t + 1), d.z + dir.z * (t + 1)) - course.heightAt(d.x + dir.x * (t - 1), d.z + dir.z * (t - 1)), 2);
      const m = (dy) => mat4(d.x + dir.x * t, y + dy, d.z + dir.z * t).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-slope, d.yaw, 0, 'YXZ')));
      parts.push(paint(box(d.hx * 2, RAIL_H + 1, w + 0.15), d.kind === 'cabinet' ? '#5a2a8a' : '#3a4a9a', m(RAIL_H / 2 - 0.5)));
      parts.push(paint(box(d.hx * 2 + 0.3, 0.25, w + 0.15), CHROME, m(RAIL_H)));
      neon.push(paint(box(d.hx * 2 + 0.36, 0.22, w + 0.15), d.kind === 'cabinet' ? PINK : CYAN, m(RAIL_H - 0.45)));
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
function toy(p, group, tilt) {
  const lit = new THREE.MeshBasicMaterial({ color: p.color || '#ffffff' });
  const base = new THREE.Color(p.color || '#ffffff');
  if (p.kind === 'pop') {
    const body = solid([
      paint(cyl(p.r * 0.72, p.r * 0.72, p.h, 18), '#f4efff', mat4(p.x, p.y + p.h / 2, p.z)),
      paint(cyl(p.r, p.r * 1.02, 0.5, 20), CHROME, mat4(p.x, p.y + 1.6, p.z)),
      paint(cyl(p.r * 0.95, p.r * 0.95, 0.3, 20), '#ffffff', mat4(p.x, p.y + p.h + 0.15, p.z)),
    ], { outline: 0.05 });
    const cap = new THREE.Mesh(cyl(p.r * 0.7, p.r * 1.05, 0.7, 20), lit);
    cap.position.set(p.x, p.y + p.h + 0.6, p.z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(p.r + 0.3, p.r + 0.9, 28), lit);
    ring.rotation.x = -Math.PI / 2 - Math.atan(tilt); ring.position.set(p.x, p.y + 0.42, p.z);
    group.add(body, cap, ring);
  } else if (p.x2 !== undefined) {
    const dx = p.x2 - p.x, dz = p.z2 - p.z, L = Math.hypot(dx, dz);
    const m = new THREE.Mesh(box(p.r * 2, p.kind === 'target' ? 2.6 : 1.2, L), p.kick ? lit : new THREE.MeshBasicMaterial({ color: '#8b93c8' }));
    m.position.set(p.x + dx / 2, p.y + 1.5, p.z + dz / 2);
    m.rotation.y = Math.atan2(dx, dz);
    group.add(m);
  }
  let t = 0;
  return { flash() { t = 1; }, update(dt, time) { t = Math.max(0, t - dt * 3.5); lit.color.copy(base).lerp(WHITE, t * 0.85).multiplyScalar(0.82 + t * 0.4 + Math.sin(time * 3 + p.x) * 0.08); } };
}
const WHITE = new THREE.Color('#ffffff');

function flipper(course, m) {
  const L = course.flip.len, s = -m.side;
  const shape = new THREE.Shape();
  // A tapered bat: round at the pivot, slimmer at the tip.
  shape.absarc(0, 0, 1.35, Math.PI / 2, (Math.PI * 3) / 2, false);
  shape.absarc(L - 0.3, 0, 0.75, -Math.PI / 2, Math.PI / 2, false);
  const bat = (h, y, k, color) => paint(new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 8 }), color, mat4(0, y, 0, -Math.PI / 2, 0, s < 0 ? Math.PI : 0, k, k, 1));
  return follow(m, solid([bat(1.9, -1.2, 1.02, '#ff3d6e'), bat(0.5, 0.65, 0.94, '#ffffff'), paint(cyl(0.6, 0.6, 0.4, 12), '#ffd23f', mat4(0, 1.3, 0))], { outline: 0.05 }));
}

export default function build(course) {
  const group = new THREE.Group(), T = course.table, P = course.playfield.x;
  group.add(cabinet(course), backbox(course));
  const toys = course.posts.map((p) => toy(p, group, course.tilt));
  const flips = course.movers.map((m) => flipper(course, m));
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
    m.position.set(x, course.heightAt(x, z) + 0.09, z);
    m.rotation.copy(z > 20 ? tilt : new THREE.Euler(-Math.PI / 2, 0, 0));
    m.rotateZ(spin);
    group.add(m);
    lamps.push({ m, c: new THREE.Color(color) });
  };
  const chev = new THREE.ShapeGeometry(new THREE.Shape([[-1.6, 0], [0, 1.7], [1.6, 0], [1.6, 1.1], [0, 2.8], [-1.6, 1.1]].map(([x, y]) => new THREE.Vector2(x, y))));
  const dot = new THREE.CircleGeometry(0.95, 18), star = new THREE.CircleGeometry(1.7, 5);
  for (let z = 14; z <= 50; z += 5) lamp(course.tee.x, z, chev, '#ff9f1c', Math.PI);
  for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.93 - i * 0.082); lamp(T.x + Math.cos(a) * 31, T.zc + Math.sin(a) * 31, dot, i % 2 ? CYAN : PINK); }
  for (const z of [46, 40, 34, 28, 22]) lamp(P, z, z === 46 ? star : dot, z === 46 ? '#ffd23f' : '#7be36b');
  for (const s of [-1, 1]) for (const z of [46, 41, 36]) lamp(P + s * 21, z, dot, '#ff5a4f');
  for (const z of [16, 11]) lamp(P, z, chev, '#ffd23f', 0);

  // The arcade: a dark carpet far below and rows of glowing cabinets.
  const room = [paint(new THREE.CircleGeometry(700, 32), '#1a1030', mat4(0, -42, 0, -Math.PI / 2))], screens = [];
  const cols = ['#29d3ff', '#ff3d6e', '#7be36b', '#ffd23f', '#b04cff', '#ff7a3d'];
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2, r = 190 + (i % 3) * 45, x = Math.cos(a) * r, z = 35 + Math.sin(a) * r, yaw = Math.atan2(-Math.cos(a), -Math.sin(a));
    const at = (geo, color, dy, dz, list) => list.push(paint(geo, color, mat4(x, 0, z, 0, yaw).multiply(mat4(0, dy, dz))));
    at(box(34, 84, 30), i % 2 ? '#2c1a55' : '#231447', 0, 0, room);
    at(box(28, 20, 1), cols[i % 6], 16, 15.4, screens);
    at(box(30, 7, 1), cols[(i + 2) % 6], 34, 15.4, screens);
  }
  group.add(solid(room, { shadow: false }), glow(screens));

  // Two faint reflections across the glass.
  const shine = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.045, depthWrite: false, side: THREE.DoubleSide });
  for (const [x, w] of [[-18, 7], [-7, 2.5]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 74), shine);
    m.position.set(x + 8, course.heightAt(0, 46) + course.glass, 46);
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
      const head = Math.floor(time * 9) % (lamps.length + 6);
      lamps.forEach(({ m, c }, i) => m.material.color.copy(c).multiplyScalar(i <= head && i > head - 5 ? 1 : 0.38));
    },
  };
}
