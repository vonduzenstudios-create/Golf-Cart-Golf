// Candy Land scenery: candy-cane walls, the springy gumdrops, the chocolate river, the cake and its gumball machine, the
// turning lollipops, the liquorice slalom, jawbreakers and the doughnut, with a gingerbread village and a candy castle
// behind. Colliders live in shared/courses/candy.js; this only draws.
import * as THREE from 'three';
import { build, banks, pipes, walls, merge, mat4, paint, of, liquid, drawMovers, hash } from '../puzzle-kit.js';
import { moverPos } from '../../../shared/sim.js';

const GUM = ['#ff4f6d', '#ff9a3c', '#ffd23f', '#5fd36b', '#a66bff', '#ff7ad1', '#3fc8ff'];
const CHOC = '#6b3d22', CREAM = '#fff6fb', PINK = '#ffb3dc', BISCUIT = '#d99a55';

/** A cane or stick with a spiral stripe. */
const twist = (r, len, a, b, turns = 0.9, seg = 9) => paint(new THREE.CylinderGeometry(r, r, len, seg, Math.max(2, Math.round(len * 1.6))), (x, y, z) => (Math.floor((y * turns + (Math.atan2(z, x) / (Math.PI * 2)) * 2) + 200) % 2 ? a : b));
const drips = (k, x, y, z, w, n, color, yaw = 0) => k.within(mat4(x, y, z, 0, yaw, 0), () => { for (let i = 0; i < n; i++) { const u = -w / 2 + ((i + 0.5) * w) / n, h = 0.7 + hash(i, x + z) * 1.5; k.cyl(u, -h / 2, 0, (w / n) * 0.52, (w / n) * 0.48, h, color, 10).ball(u, -h, 0, (w / n) * 0.48, color); } });

function river(course) {
  const V = course.river, r = { x0: -12, x1: 12, z0: V.z0, z1: V.z1 }, group = new THREE.Group();
  const flow = liquid(r, 0.07, { color: '#7a4526', fleck: '#b87a4c', flow: [6, 0], n: 60 });
  group.add(flow.group);
  group.add(build((k) => {
    // Whipped cream banks, and the waffle cone the river drains into.
    for (const z of [V.z0, V.z1]) for (let i = 0; i < 17; i++) k.ball(-11 + i * 1.375, 0.02, z, 0.62, CREAM, 0.34);
    // Upstream: a chocolate fall pouring out of a mug.
    for (let i = 0; i < 9; i++) k.round(-13.6 - (i % 2) * 0.3, 2.9, V.z0 + 2.5 + i * 2.1, 1.8, 6.4, 2.2, 0.5, i % 2 ? '#7a4526' : '#8a5230');
    k.lathe(-22, 2.6, 77, [[0, 0], [6, 0], [7.4, 1], [7.6, 9], [7, 9.3], [6.8, 8], [0, 7.6]], '#ff7fa8', 28).torus(-22, 7.4, 85.6, 2.7, 0.8, '#ff7fa8', 0, Math.PI / 2);
    k.cyl(-22, 10.6, 77, 6.7, 6.7, 0.4, CHOC, 28).round(-16.6, 6, 77, 7, 8.6, 17, 1.4, '#8a5230');
    for (let i = 0; i < 6; i++) k.ball(-23 + (i % 3) * 2.2, 11.1, 74.6 + (i >> 1) * 2.4, 1.1, CREAM, 0.8);
  }));
  return { group, update: flow.update };
}

function cake(course) {
  const { cake: C, top } = course.cliffs, group = new THREE.Group();
  const frame = [109, 131].map((z) => z);
  group.add(build((k) => {
    // Sponge layers and dripping icing down both sides of the raised lane.
    for (const z of frame) { const o = z < 120 ? -1 : 1, x0 = C.x1 - 4, x1 = z < 120 ? 104 : 81, w = x1 - x0, cx = (x0 + x1) / 2; for (let i = 0; i < 4; i++) k.round(cx, 0.4 + i * 1.32, z + o * 2.4, w, 1.24, 2.6, 0.3, ['#f2c27a', '#ff8fb8', '#f7d79a', '#fff6fb'][i]); drips(k, cx, 5.3, z + o * 3.6, w, Math.round(w / 2), '#ff7fa8'); for (let i = 0; i < w / 5; i++) k.ball(x0 + 2.5 + i * 5, 6.2, z + o * 2.7, 0.9, i % 2 ? '#e8203f' : '#fff6fb'); }
    // The gumball machine: body with three chutes, a glass globe and a cap.
    const x = C.chutes + 4.6;
    k.round(x - 1.2, top + 4.6, 120, 6, 9.6, 23, 1.1, '#e8203f').round(x - 1.2, top + 9.7, 120, 7.2, 1.2, 24.4, 0.5, '#ffd23f').round(x - 1.2, top + 0.4, 120, 7, 1.4, 24.4, 0.5, '#ffd23f');
    k.lathe(x - 1.2, top + 10.2, 120, [[8, 0], [8.6, 0.8], [7.6, 1.7], [0, 1.7]], '#ffd23f', 32);
    k.lathe(x - 1.2, top + 25.4, 120, [[0, -0.9], [5.2, -0.9], [5.6, 0], [4.4, 1.6], [1.6, 2.4], [1.5, 3.2], [0, 3.9]], '#e8203f', 28);
    for (let i = 0; i < 190; i++) { const u = 1 - 2 * ((i + 0.5) / 190), y = u * 7.2; if (u > 0.42) continue; const s = Math.sqrt(1 - u * u) * 7.2 * (0.9 + hash(i) * 0.05), a = i * 2.39996; k.add(new THREE.IcosahedronGeometry(1.08, 1), GUM[i % GUM.length], mat4(x - 1.2 + Math.cos(a) * s, top + 18.6 + y, 120 + Math.sin(a) * s)); }
    k.cyl(x - 1.2, top + 21.2, 120, 6.4, 6.4, 0.6, '#ff9ac0', 28);
    for (const [z, c] of [[112.6, '#ffd23f'], [120, '#ff4f6d'], [127.3, '#3fa7ff']]) { k.round(C.chutes - 1.4, top + 6.9, z, 1.6, 1.6, 6, 0.3, c); k.cyl(C.chutes - 2.4, top + 6.9, z, 0.62, 0.62, 0.5, CREAM, 16, 0, 0, Math.PI / 2); }
    for (const d of of(course, 'cane')) { k.add(twist(0.72, d.hx * 2, '#ff3d5a', '#ffffff'), (px, py, pz) => (Math.floor((px * 0.9 + Math.atan2(pz - d.z, py - d.y) * 0.32) + 200) % 2 ? '#ff3d5a' : '#ffffff'), mat4(d.x, top + 2.4, d.z, 0, 0, Math.PI / 2)); k.round(d.x, top + 1.1, d.z, d.hx * 2, 2.4, 1.1, 0.2, CREAM).ball(d.x - d.hx, top + 2.4, d.z, 0.95, '#ff3d5a'); }
  }));
  const glass = new THREE.Mesh(new THREE.SphereGeometry(8.3, 32, 22), new THREE.MeshToonMaterial({ color: '#d9f4ff', transparent: true, opacity: 0.24, depthWrite: false }));
  glass.position.set(C.chutes + 3.4, top + 18.6, 120); group.add(glass);
  return group;
}

const gumdrop = (c) => (k) => {
  k.lathe(0, 0, 0, [[1.85, 0], [1.85, 0.3], [1.6, 1.5], [1.2, 2.3], [0.6, 2.75], [0, 2.85]], c, 20).torus(0, 0.25, 0, 1.95, 0.22, CREAM);
  for (let i = 0; i < 26; i++) { const a = i * 2.4, u = (i + 0.5) / 26, r = 1.72 * Math.cos(u * 1.35) + 0.1; k.add(new THREE.OctahedronGeometry(0.14), '#ffffff', mat4(Math.cos(a) * r, 0.4 + u * 2.35, Math.sin(a) * r, i, a, 0)); }
};
function gingerbread(k, v) {
  const w = 9, d = 8, h = 6;
  k.round(0, h / 2, 0, w, h, d, 0.25, BISCUIT);
  const tri = new THREE.Shape(); tri.moveTo(-w / 2, 0); tri.lineTo(w / 2, 0); tri.lineTo(0, 5.4);
  k.add(new THREE.ExtrudeGeometry(tri, { depth: d, bevelEnabled: false }), BISCUIT, mat4(0, h, -d / 2));
  const s = Math.atan2(5.4, w / 2), L = Math.hypot(5.4, w / 2) + 1.3;
  for (const e of [-1, 1]) {
    k.within(mat4(e * (w / 4 + 0.35), h + 2.55, 0, 0, 0, -e * s), () => { k.round(0, 0.3, 0, L, 0.7, d + 1.8, 0.25, CREAM); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) k.add(new THREE.SphereGeometry(0.44, 7, 4), GUM[(i + j * 2 + v) % GUM.length], mat4(-L / 2 + 0.9 + i * (L / 4), 0.7, -d / 2 + 0.3 + j * 1.85)); });
    k.within(mat4(e * 2.7, 3.2, d / 2 + 0.05), () => k.round(0, 0, 0, 1.9, 1.9, 0.3, 0.1, '#bfe9ff').box(0, 0, 0.18, 0.2, 1.9, 0.12, CREAM).box(0, 0, 0.18, 1.9, 0.2, 0.12, CREAM));
    for (const z of [-1, 1]) k.add(twist(0.42, h + 0.6, '#ff3d5a', '#ffffff'), (x, y, zz) => (Math.floor(y * 0.9 + Math.atan2(zz - z * d / 2, x - e * w / 2) * 0.32 + 200) % 2 ? '#ff3d5a' : '#ffffff'), mat4(e * w / 2, h / 2, z * d / 2));
  }
  k.round(0, 1.8, d / 2 + 0.05, 2, 3.6, 0.4, 0.2, CHOC).ball(0.6, 1.8, d / 2 + 0.35, 0.18, '#ffd23f').torus(0, 7.6, d / 2 + 0.1, 0.85, 0.24, '#e8203f', 0);
  k.round(2.6, h + 5.6, -1.6, 1.4, 3.4, 1.4, 0.15, '#ff8fb8').ball(2.6, h + 7.5, -1.6, 0.95, CREAM, 0.55);
  drips(k, 0, h + 0.1, d / 2 + 0.6, w + 0.6, 9, CREAM);
}
function castle(k, y0) {
  // Ice cream cone towers round a cake keep.
  k.lathe(0, 0, 0, [[13, 0], [13, 7], [12.4, 7.8], [10, 7.8], [10, 14], [9.4, 14.8], [6.6, 14.8], [6.6, 20], [6, 20.8], [0, 20.8]], (x, wy) => { const y = wy - y0; return (y > 7 && y < 8) || (y > 14 && y < 15) || y > 19.8 ? CREAM : y < 7 ? '#ff9ac8' : y < 14 ? '#ffd6ea' : '#c9a6ff'; }, 32);
  for (const [r, y, n] of [[13, 7.4, 24], [10, 14.4, 18], [6.6, 20.4, 12]]) for (let i = 0; i < n; i++) k.ball(Math.cos((i / n) * 6.283) * r, y, Math.sin((i / n) * 6.283) * r, 0.95, i % 2 ? CREAM : '#e8203f');
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283 + 0.3, x = Math.cos(a) * 14.6, z = Math.sin(a) * 14.6, c = GUM[i % GUM.length];
    k.cyl(x, 6.4, z, 2.4, 2.8, 12.8, '#ffe3f1', 18).cyl(x, 12.8, z, 3, 3, 1, CREAM, 18).add(new THREE.ConeGeometry(3.3, 7, 18), (px, y, pz) => (Math.floor(y * 0.8 + Math.atan2(pz - z, px - x) * 0.95 + 50) % 2 ? c : '#ffffff'), mat4(x, 16.8, z)).ball(x, 20.6, z, 0.75, '#ffd23f').round(x + Math.cos(a) * 2.4, 7, z + Math.sin(a) * 2.4, 1.3, 2.4, 1.3, 0.3, '#8a5230', -a);
  }
  k.lathe(0, 20.8, 0, [[0, 0], [4.6, 0.4], [5.4, 3], [4.4, 4.6], [0, 11]], (x, y) => (y - y0 > 25 ? BISCUIT : '#ff7fa8'), 24).ball(0, 32, 0, 1.2, '#e8203f');
}

export default function buildCandy(course) {
  const group = new THREE.Group();
  // Walls: a biscuit kerb with a fat candy cane laid along the top.
  const cane = merge([
    paint(new THREE.BoxGeometry(1.7, 1.55, 2), (x, y) => (y > 0 ? '#fff6fb' : '#f2c27a'), mat4(0, -0.3, 0)),
    paint(new THREE.CylinderGeometry(1.08, 1.08, 2.02, 8, 4, true), (x, y, z) => (Math.floor((z + 1.01) * 1.98) % 2 ? '#ff3d5a' : '#ffffff'), mat4(0, 0.62, 0, Math.PI / 2, 0, 0, 1, 1, 0.36)),
  ]);
  group.add(walls(course, ['lanewall'], cane));
  group.add(banks(course, { body: '#a66bff', stripe: '#ffd23f' }));
  // Gumdrops squash when they bounce a ball; here they just breathe.
  const drops = course.posts.map((p, i) => { const m = build(gumdrop(GUM[i % GUM.length])); m.position.set(p.x, p.y, p.z); group.add(m); return m; });
  const flow = river(course); group.add(flow.group, cake(course));
  group.add(build((k) => { for (const d of of(course, 'liquorice')) k.within(mat4(d.x, 0, d.z, 0, d.yaw, 0), () => {
    const n = 30, L = d.hz * 2;
    for (const [y, c, ph] of [[0.75, '#2b2230', 0], [1.9, '#c81f45', 1.6]]) for (let s = 0; s < 2; s++) k.tube(Array.from({ length: n }, (_, i) => { const u = i / (n - 1), a = u * L * 1.7 + s * Math.PI + ph; return [Math.cos(a) * 0.4, y + Math.sin(a) * 0.4, -L / 2 + u * L]; }), 0.48, c, 60, 8);
    for (const e of [-1, 1]) k.ball(0, 1.3, (e * L) / 2, 0.95, '#ffd23f', 1.5);
  }); }));
  const D = course.donut, jaws = [];
  const pose = drawMovers(course, group, {
    lolly: () => build((k) => {
      k.lathe(0, -1.7, 0, [[1.5, 0], [1.3, 0.5], [0.8, 1], [0.8, 3], [0, 3.6]], CREAM, 18);
      for (let i = 0; i < 4; i++) k.within(mat4(0, 0, 0, 0, (i * Math.PI) / 2, 0), () => { k.cyl(2.6, 0, 0, 0.28, 0.28, 4.2, '#fffaf2', 10, 0, 0, Math.PI / 2); [1.9, 1.45, 1, 0.5].forEach((r, j) => k.cyl(5, 0.1, 0, r, r, 0.95 + j * 0.12, [GUM[i % 7], '#ffffff', GUM[(i + 2) % 7], '#ffffff'][j], 28, Math.PI / 2)); });
    }),
    // Striped like a beach ball lying on its side; it rolls inside its group.
    jawbreaker: (m) => {
      const g = new THREE.Group(), c = [GUM[Math.round(m.x) % 7], '#ffffff', GUM[Math.round(m.x + 2) % 7]];
      const sphere = build((k) => k.add(new THREE.SphereGeometry(m.r, 24, 15), (x, y, z) => c[Math.floor((Math.acos(Math.max(-1, Math.min(1, x / Math.hypot(x, y, z)))) / Math.PI) * 5) % 3], mat4(0, 0, 0, 0, 0, Math.PI / 2)));
      jaws.push({ o: sphere, m }); g.add(sphere);
      return g;
    },
    donut: () => build((k) => {
      // Two halves with a bite between them, iced on top with sprinkles.
      for (const a0 of [0.785, 3.927]) {
        const arc = (6 * Math.PI * 2) / 16;
        k.add(new THREE.TorusGeometry(D.r, 1.55, 12, 30, arc), BISCUIT, mat4(0, 0, 0, Math.PI / 2, 0, 0).multiply(new THREE.Matrix4().makeRotationZ(a0)));
        k.add(new THREE.TorusGeometry(D.r, 1.6, 12, 30, arc), '#ff7fc0', mat4(0, 0.3, 0, Math.PI / 2, 0, 0).multiply(new THREE.Matrix4().makeRotationZ(a0)));
        for (const e of [a0, a0 + arc]) k.ball(Math.cos(e) * D.r, 0.1, Math.sin(e) * D.r, 1.5, '#f0bd7c', 1, 1);
        for (let i = 0; i < 46; i++) { const a = a0 + hash(i, a0) * arc, t = (hash(i, 9) - 0.5) * 1.9, r = D.r + Math.sin(t) * 1.66; k.cyl(Math.cos(a) * r, 0.3 + Math.cos(t) * 1.66, Math.sin(a) * r, 0.1, 0.1, 0.62, GUM[i % 7], 6, Math.PI / 2, i * 1.7); }
      }
    }),
  });
  const tubes = pipes(course, { mouth: (k, p) => { if (p.drain) { k.add(new THREE.ConeGeometry(3.5, 7, 20, 1, true), (x, y) => (Math.floor(y * 1.4 + x * 0.6 + 60) % 2 ? '#e7b06a' : '#c98f48'), mat4(0, 2.35, 3.4, Math.PI / 2)); for (let i = 0; i < 9; i++) k.ball(Math.cos(i * 0.7) * 3.1, 2.35 + Math.sin(i * 0.7) * 3.1, -0.2, 0.6, CREAM); } } });
  group.add(tubes.group);
  // Landmarks out beyond the lanes.
  const homes = [[-32, 30, 1.2], [34, 28, -1], [30, 60, -1.7], [48, 156, 2.4], [60, 196, 1.3], [122, 160, -1.4], [124, 214, -1.8], [-44, 108, 1.1], [8, 292, 3.2]];
  group.add(build((k) => homes.forEach(([x, z, r], i) => k.within(mat4(x, course.heightAt(x, z) - 0.6, z, 0, r, 0, 1.15), () => gingerbread(k, i)))));
  const C = [44, 224];
  const cy = course.heightAt(C[0] - 4, C[1] - 6) - 1;
  group.add(build((k) => k.within(mat4(C[0] - 4, cy, C[1] - 6), () => castle(k, cy))));
  group.add(build((k) => { for (const s of [-1, 1]) k.within(mat4(s * 13.5, 0.6, 12, 0, s < 0 ? 0 : Math.PI, 0), () => k.add(twist(0.8, 11, '#ff3d5a', '#ffffff', 0.6), (x, y, z) => (Math.floor(y * 0.6 + Math.atan2(z - 12, x - s * 13.5) * 0.32 + 200) % 2 ? '#ff3d5a' : '#ffffff'), mat4(0, 5.5, 0)).tube([[0, 10.8, 0], [0.5, 13.2, 0], [2.6, 14.2, 0], [4.6, 13, 0], [5, 11.4, 0]], 0.8, '#ff3d5a', 20, 10)); }));
  return {
    group,
    update(time, tick) {
      const t = tick ?? time * 60;
      pose(time, t); flow.update(time); tubes.update(time);
      for (const { o, m } of jaws) o.rotation.x = (moverPos(m, t).z - m.z) / m.r;
      drops.forEach((m, i) => { const s = Math.sin(time * 3 + i * 1.3) * 0.03; m.scale.set(1 - s, 1 + s * 1.6, 1 - s); });
    },
  };
}
