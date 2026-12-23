// Carnival Midway scenery: striped walls, midway stalls, the sliding ducks, the carousel, the Ferris wheel, strings of
// chasing lights and the big top. Colliders live in shared/courses/carnival.js; this only draws.
import * as THREE from 'three';
import { box, cyl, cone, ball, boxMat, solid, chaser, follow, sign, paint, mat4 } from '../fun-kit.js';

const RED = '#e23b4e', CREAM = '#fff4dc', GOLD = '#ffc93c', TEAL = '#23b5b0', BLUE = '#3d6fe0';
const STALL = [[RED, CREAM], [BLUE, CREAM], ['#8a4fd8', '#ffe28a'], [TEAL, CREAM], ['#ff8a2a', CREAM]];

function walls(course) {
  const parts = [];
  for (const d of course.decks) {
    if (d.kind !== 'wall' && d.kind !== 'ring') continue;
    const [a, b] = d.kind === 'ring' ? [BLUE, CREAM] : [RED, CREAM];
    const n = Math.max(1, Math.round(d.hz)), w = (d.hz * 2) / n;
    for (let i = 0; i < n; i++) parts.push(paint(box(d.hx * 2, d.hy * 2, w), i % 2 ? b : a, boxMat(d, 0, 0, -d.hz + w * (i + 0.5))));
    parts.push(paint(box(d.hx * 2 + 0.3, 0.3, d.hz * 2 + 0.05), GOLD, boxMat(d, 0, d.hy, 0)));
  }
  return solid(parts);
}

function stall(d) {
  const [a, b] = STALL[d.v % STALL.length], parts = [];
  const at = (geo, color, x, y, z, rx = 0) => parts.push(paint(geo, color, boxMat(d, x, y, z).multiply(mat4(0, 0, 0, rx))));
  at(box(9, 0.3, 6), '#7a4a34', 0, -2.4, 0);
  at(box(9, 5, 0.3), b, 0, 0, -2.85);
  for (const s of [-1, 1]) { at(box(0.3, 5, 6), a, s * 4.35, 0, 0); at(box(0.35, 5.4, 0.35), GOLD, s * 4.4, 0.2, 2.9); }
  at(box(9, 1.6, 0.8), a, 0, -1.7, 2.6);
  at(box(9.3, 0.25, 1.3), GOLD, 0, -0.85, 2.7);
  for (let i = 0; i < 9; i++) {
    at(box(1.04, 0.25, 7), i % 2 ? b : a, -4.16 + i * 1.04, 3.3, 0.4, 0.22);
    at(box(1.04, 0.9, 0.15), i % 2 ? b : a, -4.16 + i * 1.04, 2.15, 3.85);
  }
  // Prizes on the back shelf.
  at(box(8.4, 0.2, 1.2), '#7a4a34', 0, 0, -2.2);
  const toys = ['#ff8ac0', '#ffd23f', '#7be36b', '#6fd3ea', '#c79a62'];
  for (let i = 0; i < 6; i++) { at(ball(0.55, 8), toys[(i + d.v) % 5], -3.5 + i * 1.4, 0.6, -2.1); at(ball(0.34, 7), toys[(i + d.v) % 5], -3.5 + i * 1.4, 1.35, -2); }
  return parts;
}

function carousel(course) {
  const m = course.movers.find((k) => k.id === 'carousel'), H = course.hub, g = new THREE.Group(), parts = [];
  parts.push(paint(cyl(H.r, H.r, H.h, 12), (x, y, z) => (Math.floor(((Math.atan2(z, x) + Math.PI) / Math.PI) * 6) % 2 ? CREAM : '#ff9fb4'), mat4(0, H.h / 2, 0)));
  for (const y of [0.4, H.h - 0.6]) parts.push(paint(cyl(H.r + 0.3, H.r + 0.3, 0.7, 12), GOLD, mat4(0, y, 0)));
  const seg = 16;
  for (let i = 0; i < seg; i++) {
    const w = (Math.PI * 2) / seg, col = i % 2 ? RED : CREAM;
    parts.push(paint(new THREE.ConeGeometry(H.canopy, 5, 2, 1, false, i * w, w), col, mat4(0, H.h + 3.5, 0)));
    parts.push(paint(new THREE.CylinderGeometry(H.canopy, H.canopy, 1.8, 2, 1, true, i * w, w), i % 2 ? CREAM : GOLD, mat4(0, H.h + 0.4, 0)));
  }
  parts.push(paint(cyl(H.canopy - 0.1, H.canopy - 0.1, 0.2, 24), '#ffd9a0', mat4(0, H.h - 0.3, 0)));
  parts.push(paint(ball(1, 10), GOLD, mat4(0, H.h + 6.6, 0)));
  const coats = ['#ffffff', '#ffd9e6', '#cfe6ff', '#fff0b8'];
  m.boxes.forEach((b, i) => {
    const base = boxMat(b), at = (geo, color, x, y, z, rz = 0) => parts.push(paint(geo, color, base.clone().multiply(mat4(x, y, z, 0, 0, rz))));
    const c = coats[i % 4], sad = [RED, BLUE, TEAL, '#8a4fd8'][i % 4];
    at(cyl(0.16, 0.16, H.h - 0.2, 6), GOLD, 0, H.h / 2 - 1.7, 0);
    // The carousel turns towards +x at each horse, so that is the way it faces.
    at(box(3, 1.2, 1.1), c, 0, 0.1, 0);
    at(box(1.0, 0.35, 1.3), sad, 0, 0.75, 0);
    at(box(0.9, 1.7, 0.7), c, 1.6, 0.9, 0, -0.5);
    at(box(1.2, 0.65, 0.6), c, 2.2, 1.6, 0, -0.25);
    at(box(0.3, 1.6, 0.35), GOLD, 1.15, 1.2, 0, -0.5);
    at(box(1.1, 0.3, 0.35), GOLD, -1.8, 0.2, 0, 0.8);
    for (const [x, r] of [[1.1, 0.6], [-1.1, -0.5]]) for (const z of [-0.35, 0.35]) at(box(0.32, 1.4, 0.32), c, x + r * 0.5, -0.9, z, r);
  });
  g.add(solid(parts, { outline: 0.04 }));
  const pts = [];
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; pts.push([Math.cos(a) * (H.canopy + 0.15), H.h + 0.4, Math.sin(a) * (H.canopy + 0.15)]); }
  const lights = chaser(pts, 0.3);
  g.add(lights);
  return { ...follow(m, g), lights };
}

function duck(row) {
  const p = [];
  const Y = '#ffd23f', f = row;
  p.push(paint(ball(1.5, 12), Y, mat4(-0.2 * f, -0.4, 0, 0, 0, 0, 1.15, 0.85, 0.6)));
  p.push(paint(ball(0.85, 10), Y, mat4(0.75 * f, 1.05, 0, 0, 0, 0, 1, 1, 0.8)));
  p.push(paint(cone(0.6, 1.1, 6), Y, mat4(-1.75 * f, 0.2, 0, 0, 0, 0.9 * f)));
  p.push(paint(cone(0.34, 0.8, 6), '#ff8a2a', mat4(1.7 * f, 0.95, 0, 0, 0, -Math.PI / 2 * f)));
  for (const z of [-0.62, 0.62]) p.push(paint(ball(0.17, 6), '#22222c', mat4(1.1 * f, 1.3, z)));
  // Bullseye on both sides, on a stand that runs in the floor rail.
  for (const s of [-1, 1]) [[0.95, '#ffffff'], [0.65, RED], [0.32, '#ffffff']].forEach(([r, c], i) => p.push(paint(cyl(r, r, 0.1, 14), c, mat4(-0.3 * f, -0.35, s * (0.9 + i * 0.06), Math.PI / 2))));
  p.push(paint(box(0.5, 1.2, 0.4), '#8b8f98', mat4(0, -1.4, 0)));
  return solid(p, { outline: 0.05 });
}

function bigTop(course) {
  const T = course.tent, parts = [], seg = 20, R = T.r + 3, eave = 12, top = 25;
  for (let i = 0; i < seg; i++) {
    const w = (Math.PI * 2) / seg, a = i * w, c = i % 2 ? RED : CREAM;
    parts.push(paint(new THREE.CylinderGeometry(6, R, 8, 1, 1, true, a, w), c, mat4(T.x, eave + 4, T.z)));
    parts.push(paint(new THREE.CylinderGeometry(0.6, 6, top - eave - 8, 1, 1, true, a, w), c, mat4(T.x, (eave + 8 + top) / 2, T.z)));
    parts.push(paint(new THREE.CylinderGeometry(R, R, 1.8, 1, 1, true, a, w), i % 2 ? GOLD : BLUE, mat4(T.x, eave - 0.8, T.z)));
    if (i % 2 === 0 && Math.abs(Math.atan2(Math.cos(a), Math.sin(a)) - Math.PI) > 0.4) parts.push(paint(cyl(0.3, 0.3, eave, 6), GOLD, mat4(T.x + Math.sin(a) * (R - 0.5), eave / 2, T.z + Math.cos(a) * (R - 0.5))));
  }
  const mesh = solid(parts, { mat: new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide }), shadow: false });
  const extra = [paint(cyl(0.2, 0.2, 5, 6), GOLD, mat4(T.x, top + 2, T.z)), paint(box(3.4, 1.8, 0.12), GOLD, mat4(T.x - 1.8, top + 3.6, T.z))];
  for (const p of course.posts) {
    if (p.kind === 'drum') {
      extra.push(paint(cyl(p.r, p.r, p.h, 16), (x, y, z) => (Math.floor(((Math.atan2(z - p.z, x - p.x) + Math.PI) / Math.PI) * 6) % 2 ? RED : CREAM), mat4(p.x, p.h / 2, p.z)));
      for (const y of [0.15, p.h - 0.1]) extra.push(paint(cyl(p.r + 0.14, p.r + 0.14, 0.3, 16), GOLD, mat4(p.x, y, p.z)));
      extra.push(paint(cyl(p.r, p.r, 0.06, 16), BLUE, mat4(p.x, p.h + 0.05, p.z)));
    } else if (p.kind === 'pole') extra.push(paint(cyl(p.r, p.r, p.h, 8), GOLD, mat4(p.x, p.h / 2, p.z)));
  }
  const g = new THREE.Group();
  g.add(mesh, solid(extra, { outline: 0.04 }));
  return g;
}

function ferrisWheel(course) {
  const W = course.wheel, g = new THREE.Group(), base = [];
  g.position.set(W.x, 0, W.z);
  g.rotation.y = Math.PI / 4;
  base.push(paint(box(22, 3, 8), (x, y) => (y > 1.4 ? GOLD : BLUE), mat4(0, 1.5, 0)));
  for (const z of [-2.6, 2.6]) for (const s of [-1, 1]) base.push(paint(box(0.7, W.y + 1, 0.7), CREAM, mat4(s * 4.4, W.y / 2 + 1, z, 0, 0, s * 0.45)));
  base.push(paint(cyl(1.1, 1.1, 6.6, 12), GOLD, mat4(0, W.y, 0, Math.PI / 2)));
  g.add(solid(base, { outline: 0.05 }));
  const wheel = new THREE.Group(), rim = [], N = 12;
  wheel.position.y = W.y;
  for (const z of [-1.7, 1.7]) {
    rim.push(paint(new THREE.TorusGeometry(W.r, 0.28, 6, 36), RED, mat4(0, 0, z)), paint(new THREE.TorusGeometry(W.r * 0.55, 0.2, 6, 30), GOLD, mat4(0, 0, z)));
    for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; rim.push(paint(box(W.r, 0.22, 0.22), CREAM, mat4(Math.cos(a) * W.r / 2, Math.sin(a) * W.r / 2, z, 0, 0, a))); }
  }
  wheel.add(solid(rim));
  const pts = [];
  for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2; for (const z of [-2, 2]) pts.push([Math.cos(a) * W.r, Math.sin(a) * W.r, z]); }
  const lights = chaser(pts, 0.28, '#fff3a8', '#ff7a5a');
  wheel.add(lights);
  g.add(wheel);
  const cabs = [];
  for (let i = 0; i < N; i++) {
    const c = [RED, GOLD, TEAL, BLUE][i % 4];
    const cab = solid([paint(cyl(1.5, 1.1, 1.4, 8), c, mat4(0, -2, 0)), paint(cone(1.8, 1.1, 8), CREAM, mat4(0, 0.2, 0)), paint(cyl(0.1, 0.1, 2.4, 4), '#8b8f98', mat4(0, -1, 0))]);
    g.add(cab);
    cabs.push(cab);
  }
  return {
    group: g, lights,
    update(time) {
      const r = time * 0.18;
      wheel.rotation.z = r;
      cabs.forEach((c, i) => { const a = r + (i / N) * Math.PI * 2; c.position.set(Math.cos(a) * W.r, W.y + Math.sin(a) * W.r, 0); c.rotation.z = Math.sin(time * 1.3 + i) * 0.08; });
    },
  };
}

export default function build(course) {
  const group = new THREE.Group();
  group.add(walls(course));
  group.add(solid(course.decks.filter((d) => d.kind === 'stall').flatMap(stall), { outline: 0.04 }));
  group.add(bigTop(course));
  const wheel = ferrisWheel(course), ride = carousel(course);
  group.add(wheel.group, ride.object);
  const ducks = course.movers.filter((m) => m.id === 'duck').map((m) => follow(m, duck(m.dir)));
  for (const d of ducks) group.add(d.object);

  // Duck rails with a wave board, a star on the carousel floor and garlands of bulbs along the midway.
  const flat = [], y = 0.05, hw = 11;
  for (const r of course.duckRows) flat.push(paint(box(hw * 2, 0.04, 1.1), '#2a3a6a', mat4(0, y, r.z)), paint(box(hw * 2, 0.05, 0.3), GOLD, mat4(0, y + 0.01, r.z)));
  for (let i = 0; i < 8; i++) flat.push(paint(new THREE.CircleGeometry(23.5, 2, (i / 8) * Math.PI * 2, Math.PI / 8), '#f0a63c', mat4(course.plaza.x, y, course.plaza.z, -Math.PI / 2)));
  const floor = solid(flat, { shadow: false });
  floor.receiveShadow = true;
  group.add(floor);

  const poles = [], strings = [];
  const garland = (x1, z1, x2, z2) => { for (let i = 0; i <= 14; i++) { const t = i / 14; strings.push([x1 + (x2 - x1) * t, 8.6 - Math.sin(t * Math.PI) * 1.4, z1 + (z2 - z1) * t]); } };
  const posts = [];
  for (const z of [-10, 11, 28, 52]) for (const s of [-1, 1]) posts.push([s * 13, z]);
  for (const [x, z] of posts) poles.push(paint(cyl(0.16, 0.22, 9, 6), CREAM, mat4(x, 4.5, z)), paint(ball(0.4, 8), GOLD, mat4(x, 9.1, z)));
  for (let i = 0; i < posts.length; i += 2) { garland(...posts[i], ...posts[i + 1]); if (i + 2 < posts.length) { garland(...posts[i], ...posts[i + 2]); garland(...posts[i + 1], ...posts[i + 3]); } }
  group.add(solid(poles));
  const bulbs = chaser(strings, 0.24);
  group.add(bulbs);

  // The sign over the tent's way in, and bunches of balloons that sway.
  const gate = sign('BIG TOP', 11, 2.6, { bg: '#c22a44', fg: '#ffe28a' });
  gate.position.set(course.tent.x - course.tent.r - 3.4, 13, course.tent.z); gate.rotation.y = -Math.PI / 2;
  group.add(gate);
  const bunches = [[-28, 62], [30, 66], [62, 72], [-13.5, 24], [13.5, 24]].map(([x, z], n) => {
    const parts = [paint(box(0.9, 0.9, 0.9), BLUE, mat4(0, 0.45, 0))];
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4, r = i ? 1.3 : 0, h = 6 + (i % 3) * 0.9;
      parts.push(paint(ball(0.85, 9), [RED, GOLD, TEAL, BLUE, '#ff8ac0'][(i + n) % 5], mat4(Math.cos(a) * r, h, Math.sin(a) * r, 0, 0, 0, 1, 1.15, 1)));
      parts.push(paint(cyl(0.03, 0.03, h - 1, 3), CREAM, mat4(Math.cos(a) * r * 0.5, h / 2, Math.sin(a) * r * 0.5, Math.sin(a) * r / h, 0, -Math.cos(a) * r / h)));
    }
    const b = solid(parts);
    b.position.set(x, course.heightAt(x, z), z);
    group.add(b);
    return b;
  });

  return {
    group,
    update(time, tick = time * 60) {
      ride.update(tick);
      for (const d of ducks) d.update(tick);
      wheel.update(time);
      ride.lights.userData.update(time); wheel.lights.userData.update(time); bulbs.userData.update(time);
      bunches.forEach((b, i) => { b.rotation.z = Math.sin(time * 1.1 + i) * 0.04; b.rotation.x = Math.cos(time * 0.9 + i * 2) * 0.04; });
    },
  };
}
