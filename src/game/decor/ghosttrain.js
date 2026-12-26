// Phantom Express scenery: a derelict station with turnstiles, the ghost train and its line, level crossings that flash
// when it is near, an old carriage to roll through, the points and their two tunnels, and a roundhouse with buffers round
// the cup. Colliders live in shared/courses/ghosttrain.js; this only draws.
import * as THREE from 'three';
import { Kit, build, banks, pipes, walls, slab, merge, mat4, of, specks, drawMovers, hash, deckMat, many } from '../puzzle-kit.js';
import { carpet, ink2d } from '../wild-kit.js';
import { label, words } from '../household-kit.js';
import { batFlock, ghost, skull, tree } from '../haunted-kit.js';
import { moverPos } from '../../../shared/sim.js';

const BRICK = ['#7a4a48', '#86534e', '#6c4040'], STONE = '#a9b2b8', STONE2 = '#87929a', IRON = '#2b323c', IRON2 = '#46505c', RUST = '#8a5238', WOOD = ['#6a5140', '#785c48', '#5a4436'];
const TEAL = '#2f6a70', TEAL2 = '#3d7f84', CREAM = '#ead9b0', GOLD = '#d9a441', RED = '#c8443c', GLOW = '#ffd27a', GHOST = '#8fe9ff', DARK = '#141a22';

function groundPlan(course, theme) {
  const T = course.track, H = course.hole, C = course.car, P = course.points;
  return carpet(course, theme, (c, B) => {
    c.fillStyle = '#4b7a86'; c.fillRect(B.x0, B.z0, B.x1 - B.x0, B.z1 - B.z0);
    for (let i = 0; i < 700; i++) { const x = B.x0 + hash(i, 1) * (B.x1 - B.x0), z = B.z0 + hash(i, 2) * (B.z1 - B.z0); if (course.out(x, z) < 3) ink2d.disc(c, x, z, 0.4 + hash(i, 3) * 1.4, ['#457280', '#52838e'][i % 2]); }
    // The platform: big slabs with a yellow line to stand behind.
    for (let i = 0; i < 9; i++) for (let j = 0; j < 30; j++) { c.fillStyle = ['#8d979c', '#838d93', '#969fa3'][Math.floor(hash(i, j) * 3)]; c.fillRect(-12 + i * 2.7, -22 + j * 2.4, 2.62, 2.32); }
    c.fillStyle = '#4b7a86'; c.fillRect(-12, 47, 24, 3);
    for (const s of [-1, 1]) { ink2d.poly(c, [[s * 9.4, -20], [s * 9.4, 46]], '#e8c040', 0.5); for (let j = 0; j < 44; j++) ink2d.disc(c, s * 8.6, -19.5 + j * 1.5, 0.22, '#e8c040'); }
    ink2d.arrows(c, course.path.slice(0, -1), '#d5f4ff', { size: 1.2, every: 15, width: 0.4 });
    // Boards over the line at each crossing, hatched where nobody should stop.
    for (const z of [60, 128, 196]) {
      c.fillStyle = '#3a444c'; c.fillRect(T.x - 6, z - 12, 12, 24); c.save(); c.beginPath(); c.rect(T.x - 6, z - 12, 12, 24); c.clip();
      for (let i = -3; i < 9; i++) ink2d.poly(c, [[T.x - 6, z - 12 + i * 3], [T.x + 6, z - 12 + i * 3 + 12]], '#e8c040', 0.3); c.restore();
      for (let i = 0; i < 12; i++) { c.fillStyle = WOOD[i % 3]; c.fillRect(T.x - 3.4, z - 11.9 + i * 2, 6.8, 1.75); }
      for (const s of [-1, 1]) { ink2d.poly(c, [[T.x + s * 6.6, z - 12], [T.x + s * 6.6, z + 12]], '#ffffff', 0.45); }
    }
    // Inside the carriage.
    c.fillStyle = '#7a3f3f'; c.fillRect(C.x - C.half, C.z0, C.half * 2, C.z1 - C.z0); c.fillStyle = '#92504a'; c.fillRect(C.x - 1.8, C.z0, 3.6, C.z1 - C.z0); for (const s of [-1, 1]) ink2d.poly(c, [[C.x + s * 1.8, C.z0], [C.x + s * 1.8, C.z1]], GOLD, 0.18);
    for (const j of course.jets) { ink2d.disc(c, C.x + j.side * 7.7, j.z, 2.6, '#33424c'); ink2d.disc(c, C.x + j.side * 7.7, j.z, 2.6, '#e8c040', 0.2); }
    // Painted lines from the points to the tunnels.
    for (const [p, col] of [[course.portals[0], '#6fe0ff'], [course.portals[1], '#ff7a6b']]) ink2d.poly(c, [[P.x, P.z + 1], [P.x + (p.x - P.x) * 0.9, P.z + 11], [p.x, p.z]], col, 0.7);
    // The roundhouse floor: a turntable with tracks fanning out.
    ink2d.disc(c, H.x, H.z, 20.7, '#5a7f78'); ink2d.disc(c, H.x, H.z, 10, '#5fa58a');
    for (const b of course.buffers) { const n = [-Math.sin(b.a), Math.cos(b.a)]; for (let i = 0; i < 6; i++) { const r = 13 + i * 1.4, x = H.x + Math.cos(b.a) * r, z = H.z + Math.sin(b.a) * r; ink2d.poly(c, [[x - n[0] * 1.7, z - n[1] * 1.7], [x + n[0] * 1.7, z + n[1] * 1.7]], WOOD[i % 3], 0.6); } for (const s of [-1, 1]) ink2d.poly(c, [[H.x + Math.cos(b.a) * 12 + n[0] * s, H.z + Math.sin(b.a) * 12 + n[1] * s], [H.x + Math.cos(b.a) * 21 + n[0] * s, H.z + Math.sin(b.a) * 21 + n[1] * s]], '#c3ccd4', 0.26); }
    for (const r of [10, 9.3]) ink2d.disc(c, H.x, H.z, r, GOLD, 0.24);
  });
}

function railway(course) {
  const T = course.track, g = new THREE.Group(), z0 = -26, z1 = 282;
  const sleepers = []; for (let z = z0; z < z1; z += 1.9) if (![60, 128, 196].some((c) => Math.abs(z - c) < 12.4)) sleepers.push([T.x + (hash(z) - 0.5) * 0.2, 0.12, z, (hash(z, 2) - 0.5) * 0.05]);
  g.add(many(sleepers, (k) => k.box(0, 0, 0, 5.6, 0.3, 0.85, WOOD[2])));
  g.add(build((k) => {
    // Rails sit a hair above the boards, too low to turn a ball.
    for (const s of [-1, 1]) k.box(T.x + s * 1.55, 0.2, (z0 + z1) / 2, 0.24, 0.24, z1 - z0, '#9fb0bc').box(T.x + s * 1.55, 0.05, (z0 + z1) / 2, 0.6, 0.1, z1 - z0, IRON2);
    // Tunnels at both ends of the line, deep in the hill.
    for (const [z, s] of [[-16, -1], [272, 1]]) k.within(mat4(T.x, 0, z, 0, s < 0 ? 0 : Math.PI, 0), () => {
      k.add(new THREE.CircleGeometry(6.4, 24, 0, Math.PI), DARK, mat4(0, 2.6, 0)).box(0, 1.3, 0, 12.8, 2.8, 0.1, DARK);
      for (let i = 0; i < 13; i++) { const a = ((i + 0.5) / 13) * Math.PI; k.within(mat4(Math.cos(a) * 7, 2.6 + Math.sin(a) * 7, 0.2, 0, 0, a), () => k.round(0, 0, 0, 1.6, 1.62, 1.8, 0.15, i === 6 ? STONE : BRICK[i % 3])); }
      for (const e of [-1, 1]) for (let i = 0; i < 2; i++) k.round(e * 7, 0.7 + i * 1.4, 0.2, 1.6, 1.32, 1.8, 0.15, BRICK[i]);
      for (let r = 0; r < 9; r++) for (let i = 0; i < 9; i++) { const x = -16 + i * 4 + (r % 2) * 2 - 1, y = 0.8 + r * 1.6; if (Math.hypot(x, Math.max(0, y - 2.6)) < 8.4) continue; k.box(x, y, -0.5, 3.94, 1.54, 1.2, BRICK[Math.floor(hash(i, r) * 3)]); }
      k.box(0, 15.4, -0.4, 36, 1, 2.2, STONE); k.within(mat4(0, 12, 0.5), () => skull(k, 1.5));
    });
  }));
  return g;
}

function crossings(course) {
  // At each crossing: gates in the walls, warning lamps either side and a bell post. Returns the lamps to flash.
  const g = new THREE.Group(), T = course.track, lamps = [];
  g.add(build((k) => {
    for (const d of of(course, 'crossgate')) k.within(deckMat(d), () => {
      const L = d.hz * 2 + 0.05; for (const y of [-0.7, 0.05, 0.8]) for (let i = 0; i < 3; i++) k.box(0, y, -L / 2 + (i + 0.5) * L / 3, 0.34, 0.42, L / 3, i % 2 ? '#f2f2ea' : RED);
      k.box(0, 0, -L / 2 + 0.15, 0.5, d.hy * 2, 0.3, '#f2f2ea').box(0, 0, L / 2 - 0.15, 0.5, d.hy * 2, 0.3, '#f2f2ea');
    });
    for (const z of [60, 128, 196]) for (const [sx, sz] of [[-1, -1], [1, 1]]) {
      const x = T.x + sx * 8, zz = z + sz * 13.2, ry = sx < 0 ? -Math.PI / 2 : Math.PI / 2;
      k.cyl(x, 4.4, zz, 0.24, 0.32, 9, '#e8ecee', 9).cyl(x, 0.4, zz, 0.8, 0.95, 1, IRON2, 10); for (let i = 0; i < 4; i++) k.cyl(x, 1.8 + i * 1.9, zz, 0.27, 0.29, 0.9, IRON, 9);
      k.within(mat4(x, 7.6, zz, 0, ry, 0), () => { for (const s of [-1, 1]) k.within(mat4(0, 0, 0.3, 0, 0, s * 0.62), () => k.box(0, 0, 0, 5, 0.75, 0.2, '#f2f2ea').box(-1.6, 0, 0.02, 0.9, 0.76, 0.2, RED).box(1.6, 0, 0.02, 0.9, 0.76, 0.2, RED)); k.box(0, -2.4, 0.2, 3.4, 1.5, 0.3, IRON); for (const s of [-1, 1]) k.torus(s * 0.9, -2.4, 0.4, 0.62, 0.12, IRON2, 0); });
      for (const s of [-1, 1]) for (const f of [-1, 1]) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.58, 16), new THREE.MeshBasicMaterial({ color: '#5a1a1a' })); m.position.set(0, 0, 0); m.applyMatrix4(mat4(x, 7.6, zz, 0, ry, 0).multiply(mat4(s * 0.9, -2.4, f * 0.38 + 0.2, 0, f > 0 ? 0 : Math.PI, 0))); g.add(m); lamps.push({ m, s, z }); }
    }
  }));
  return { group: g, update(t, tz) { for (const { m, s, z } of lamps) { const near = Math.abs(tz - z) < T.half + 45; m.material.color.set(near && Math.sin(t * 9) * s > 0 ? '#ff4a3a' : '#5a1a1a'); } } };
}

function engine(k, lit) {
  // Pointing +z, wheels on y = 0.
  k.cyl(0, 2.7, 1.2, 1.55, 1.55, 8.2, '#b8f2ff', 20, Math.PI / 2).cyl(0, 2.7, 5.5, 1.75, 1.75, 0.6, '#7fd4ea', 20, Math.PI / 2).cyl(0, 2.7, 5.85, 1.3, 1.45, 0.3, '#5fb6d0', 20, Math.PI / 2);
  for (const z of [-2, 0.2, 2.4, 4.4]) k.torus(0, 2.7, z, 1.57, 0.1, '#6fc6de', 0);
  k.within(mat4(0, 2.75, 6.1), () => skull(k, 0.95));
  k.lathe(0, 4.1, 4.3, [[0.55, 0], [0.45, 1.2], [0.5, 1.9], [1, 2.5], [0.95, 2.8], [0, 2.7]], '#7fd4ea', 14).lathe(0, 4.1, 1.6, [[0.8, 0], [0.8, 0.5], [0.45, 0.95], [0, 1.05]], '#d8f8ff', 14).lathe(0, 4.1, -0.8, [[0.55, 0], [0.5, 0.6], [0, 0.9]], '#d8f8ff', 12);
  // The cab.
  k.round(0, 2.4, -4.6, 3.9, 3.4, 3.6, 0.2, '#7fd4ea').box(0, 5.9, -4.6, 4.6, 0.35, 4.6, '#5fb6d0'); for (const s of [-1, 1]) { for (const z of [-6.2, -3]) k.box(s * 1.75, 4.8, z, 0.3, 2, 0.3, '#7fd4ea'); lit.box(s * 1.97, 2.9, -4.6, 0.05, 1.1, 1.8, '#eaffff'); }
  for (const s of [-1, 1]) { for (const z of [-4.8, -2, 0.8]) { k.torus(s * 1.75, 1.35, z, 1.15, 0.18, '#5fb6d0', 0, Math.PI / 2); for (let i = 0; i < 4; i++) k.box(s * 1.75, 1.35, z, 0.12, 2.3, 0.16, '#a5e8f8', i * 0.785); } for (const z of [3.2, 4.9]) k.torus(s * 1.75, 0.75, z, 0.62, 0.15, '#5fb6d0', 0, Math.PI / 2); k.box(s * 1.95, 1.2, -2, 0.16, 0.3, 6.2, '#e8fcff').box(s * 1.6, 2, 1, 0.7, 0.18, 9, '#7fd4ea'); }
  // Cowcatcher.
  for (let i = -4; i <= 4; i++) k.rod([i * 0.42, 1.5, 6.1], [i * 0.24, 0.3, 7.9 - Math.abs(i) * 0.24], 0.1, '#a5e8f8');
  lit.ball(0, 4.9, 5.9, 0.55, '#ffffff');
}
function train() {
  // An engine at each end, so it never has to turn round, and two coaches full of passengers between them.
  const g = new THREE.Group(), k = new Kit(), lit = new Kit(), half = 19;
  for (const ry of [0, Math.PI]) { const m = mat4(0, -2.4, 0, 0, ry, 0).multiply(mat4(0, 0, half - 7.4)); lit.within(m, () => k.within(m, () => engine(k, lit))); }
  for (const s of [-1, 1]) k.within(mat4(0, -2.4, s * 2.7), () => {
    k.round(0, 2.6, 0, 4, 3.4, 5, 0.25, '#7fd4ea').round(0, 4.6, 0, 4.3, 0.7, 5.2, 0.3, '#5fb6d0').box(0, 2.05, 0, 4.06, 0.22, 5.02, '#e8fcff');
    for (const e of [-1, 1]) for (const z of [-1.6, 0, 1.6]) { lit.within(k.base, () => lit.box(e * 2.02, 3.1, z, 0.06, 1.2, 1.05, '#f3ffff')); k.within(mat4(e * 2.06, 2.95, z, 0, e * Math.PI / 2, 0), () => skull(k, 0.36)); }
    for (const e of [-1, 1]) for (const z of [-1.7, 1.7]) k.torus(e * 1.75, 0.8, z, 0.65, 0.16, '#5fb6d0', 0, Math.PI / 2);
  });
  const mesh = new THREE.Mesh(merge(k.parts), new THREE.MeshToonMaterial({ vertexColors: true, transparent: true, opacity: 0.78, emissive: '#2a8fb0', emissiveIntensity: 0.55 })); mesh.castShadow = true;
  const windows = new THREE.Mesh(merge(lit.parts), new THREE.MeshBasicMaterial({ vertexColors: true }));
  const l = new THREE.PointLight(GHOST, 160, 46, 1.3); l.position.set(0, 5, 0);
  g.add(mesh, windows, l);
  const smoke = Array.from({ length: 20 }, () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#bff4ff', transparent: true, opacity: 0.4, depthWrite: false })); g.add(m); return m; });
  g.userData.update = (t, dir) => smoke.forEach((m, i) => { const u = (t * 0.55 + i / 10) % 1, e = i % 2 ? 1 : -1; m.position.set(Math.sin(i * 3 + t) * 0.5 * u, 4.8 + u * 5, e * 15.9 - dir * u * 11); m.scale.setScalar(0.5 + u * 1.7); m.material.opacity = 0.45 * (1 - u); });
  return g;
}

function station(course, lit) {
  const x0 = -30, y = course.heightAt(-22, 16), g = new THREE.Group();
  g.add(build((k) => {
    k.within(mat4(x0 + 4, y - 0.6, 16), () => {
      // The booking hall: brick with stone corners, arched windows, a crooked clock tower and a glass canopy.
      for (let r = 0; r < 7; r++) for (let i = 0; i < 15; i++) k.box(5, 0.8 + r * 1.5, -20.6 + i * 2.9 + (r % 2) * 0.7, 0.9, 1.44, 2.84, BRICK[Math.floor(hash(i, r) * 3)]);
      k.box(-1, 5.4, 0, 12, 10.8, 43, BRICK[2]).box(5.2, 11, 0, 1.6, 0.8, 45, STONE).box(5.2, 0.6, 0, 1.4, 1.2, 45, STONE2);
      for (const s of [-1, 1]) for (let i = 0; i < 7; i++) k.round(5.3, 1 + i * 1.5, s * 21.6, 1.3, 1.3, i % 2 ? 1.6 : 2.2, 0.1, STONE);
      for (let i = 0; i < 6; i++) { const z = -17 + i * 6.8; if (i === 2 || i === 3) continue; k.box(5.6, 4.6, z, 0.5, 4, 2.9, CREAM).cyl(5.6, 6.6, z, 1.45, 1.45, 0.5, CREAM, 16, 0, 0, Math.PI / 2).box(5.95, 5.2, z, 0.16, 5.2, 0.18, TEAL).box(5.95, 5, z, 0.16, 0.18, 2.5, TEAL).box(6, 2.3, z, 0.9, 0.4, 3.6, STONE); lit.within(k.base, () => { lit.box(5.88, 4.6, z, 0.06, 3.6, 2.4, hash(i, 9) > 0.5 ? GLOW : '#9fe6ff').cyl(5.88, 6.5, z, 1.2, 1.2, 0.06, hash(i, 9) > 0.5 ? GLOW : '#9fe6ff', 16, 0, 0, Math.PI / 2); }); }
      k.box(5.7, 3.4, 0, 0.5, 6.4, 4.6, TEAL).box(5.98, 3.2, 0, 0.12, 6, 0.16, DARK); for (const s of [-1, 1]) k.box(6, 2, s * 1.15, 0.12, 2.4, 1.6, TEAL2).ball(6.1, 3.2, s * 0.35, 0.16, GOLD); lit.within(k.base, () => { for (const s of [-1, 1]) lit.box(6.02, 4.7, s * 1.15, 0.1, 2, 1.6, GLOW); });
      const a = 0.62; for (const s of [-1, 1]) for (let r = 0; r < 5; r++) k.within(mat4(-1 + s * 3.7, 13.4, 0, 0, 0, -s * a), () => k.box(s * (r * 1.8 - 3.6), 0.12 * (r % 2), 0, 1.9, 0.5, 45, r % 2 ? '#39444f' : '#333d47'));
      for (const s of [-1, 1]) { const t = new THREE.Shape(); t.moveTo(-7, 0); t.lineTo(5.4, 0); t.lineTo(-1, 4.6); k.add(new THREE.ExtrudeGeometry(t, { depth: 0.6, bevelEnabled: false }), BRICK[1], mat4(0, 11, s * 21 - 0.3)); }
      // Clock tower, leaning a little.
      k.within(mat4(-1, 10, 11, 0, 0, -0.05), () => { k.box(0, 7, 0, 6, 15, 6, BRICK[1]).box(0, 14.6, 0, 7, 0.8, 7, STONE).box(0, 5.4, 0, 6.6, 0.5, 6.6, STONE).cyl(0, 18.6, 0, 0.1, 4.9, 7.4, '#333d47', 4, 0, Math.PI / 4).ball(0, 22.6, 0, 0.5, GOLD); for (const ry of [Math.PI / 2, 0, Math.PI]) k.within(mat4(0, 10.6, 0, 0, ry, 0), () => { k.cyl(0, 0, 3.05, 2.3, 2.3, 0.4, CREAM, 24, Math.PI / 2).torus(0, 0, 3.25, 2.3, 0.26, IRON, 0).box(0, 0.75, 3.35, 0.24, 1.6, 0.12, IRON).box(0.12, 0.6, 3.35, 0.2, 1.3, 0.12, IRON, 0, 0, -0.12); for (let i = 0; i < 12; i++) k.box(Math.sin(i * 0.5236) * 1.85, Math.cos(i * 0.5236) * 1.85, 3.3, 0.14, 0.4, 0.1, IRON, 0, 0, -i * 0.5236); }); });
      // Canopy on iron columns.
      for (let i = 0; i < 6; i++) { const z = -19 + i * 7.6; k.cyl(11.4, 3.8, z, 0.24, 0.3, 7.6, TEAL, 9).cyl(11.4, 0.4, z, 0.55, 0.65, 0.9, TEAL2, 9).torus(11.4, 6.2, z, 0.34, 0.1, GOLD).tube([[11.4, 5.6, z], [10.6, 7, z], [8.8, 7.8, z]], 0.13, TEAL, 8, 5).box(8.6, 8.1, z, 7.4, 0.3, 0.3, TEAL, 0, 0, -0.12); }
      for (let i = 0; i < 19; i++) if (hash(i, 4) > 0.16) k.box(8.6, 8.35, -20.6 + i * 2.28, 7.6, 0.14, 2.18, i % 2 ? '#7fa7ad' : '#6f979f', 0, 0, -0.12);
      for (let i = 0; i < 28; i++) k.slab([[-0.7, 0], [0.7, 0], [0.7, -0.7], [0, -1.3], [-0.7, -0.7]], 0.16, i % 2 ? CREAM : TEAL, mat4(12.4, 7.9, -20.6 + i * 1.55, 0, Math.PI / 2, 0), { bevel: 0 });
      // Benches.
      for (const z of [-11, 6, 14]) k.within(mat4(8, 0.6, z, 0, Math.PI / 2, 0), () => { for (let i = 0; i < 3; i++) k.box(0, 1.1, 0.4 - i * 0.42, 4, 0.14, 0.34, WOOD[i]).box(0, 1.6 + i * 0.42, -0.6, 4, 0.32, 0.14, WOOD[i]); for (const s of [-1, 1]) k.box(s * 1.7, 0.6, 0, 0.18, 1.2, 1.2, IRON).box(s * 1.7, 1.9, -0.66, 0.18, 1.8, 0.18, IRON); });
    });
  }));
  // Station names, one over the canopy and one on a post by the tee.
  const name = (x, yy, z, ry, w) => { const s = label(w, w * 0.17, (c, W, H) => { c.fillStyle = TEAL; c.fillRect(0, 0, W, H); c.strokeStyle = CREAM; c.lineWidth = 6; c.strokeRect(8, 8, W - 16, H - 16); words(c, "GRAVE'S END", W / 2, H * 0.54, H * 0.56, CREAM); }, 512); s.position.set(x, yy, z); s.rotation.y = ry; g.add(s); };
  name(x0 + 9.4, y + 9.7, 16, Math.PI / 2, 15);
  g.add(build((k) => { for (const s of [-1, 1]) k.cyl(14.4, 3, 13 + s * 4, 0.24, 0.3, 7, TEAL, 8).ball(14.4, 6.7, 13 + s * 4, 0.4, GOLD); k.box(14.55, 5, 13, 0.2, 2, 9, TEAL2); }));
  name(14.4, 5, 13, -Math.PI / 2, 8.4);
  return g;
}

function carriage(course, lit) {
  const C = course.car, L = C.z1 - C.z0;
  return build((k) => {
    for (const d of of(course, 'carriage')) k.within(deckMat(d), () => {
      const s = Math.sign(d.x - C.x), n = 8;
      k.box(0, -0.75, 0, 1, 2.2, L, TEAL).box(0, 0.35, 0, 1.15, 0.2, L, GOLD).box(0, -1.3, 0, 1.12, 0.3, L, CREAM).box(s * 0.2, 4.6, 0, 1, 0.5, L, TEAL);
      for (let i = 0; i <= n; i++) k.box(0, 2.4, -L / 2 + 0.2 + (i * (L - 0.4)) / n, 0.9, 4, 0.42, TEAL2);
      for (let i = 0; i < n; i++) { const z = -L / 2 + ((i + 0.5) * L) / n; k.box(0, 3.9, z, 0.5, 0.4, 3.9, CREAM); if (hash(i, s) > 0.4) k.box(0, 2.9, z, 0.24, 1.6, 0.1, IRON).box(-s * 0.35, 2.9, z + (hash(i, s + 4) - 0.5) * 2, 0.12, 1.9, 1, RED); }
    });
    // Hoops are all that is left of the roof, with lamps still swinging from them.
    for (let i = 0; i < 9; i++) { const z = C.z0 + 0.5 + (i * (L - 1)) / 8; k.tube(Array.from({ length: 7 }, (_, j) => { const a = (j / 6) * Math.PI; return [C.x + Math.cos(a) * (C.half + 0.1), 6.6 + Math.sin(a) * 2.2, z]; }), 0.22, TEAL2, 14, 6); if (i % 2) { k.cyl(C.x, 8.1, z, 0.05, 0.05, 1.3, IRON, 4).cyl(C.x, 7.5, z, 0.2, 0.7, 0.4, GOLD, 10); lit.ball(C.x, 7.1, z, 0.4, GLOW); } }
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) if (hash(i, s + 7) > 0.35) k.within(mat4(C.x + s * 3.5, 7.9, C.z0 + 2.6 + i * 4.6, 0, 0, -s * 0.62), () => k.box(0, 0, 0, 2.6, 0.18, 4, '#39525c'));
    for (const [z, s] of [[C.z0, -1], [C.z1, 1]]) { for (const e of [-1, 1]) k.box(C.x + e * C.half, 3, z + s * 0.3, 1.5, 6.4, 0.6, TEAL); k.box(C.x, 6.9, z + s * 0.3, 9.8, 1.5, 0.5, TEAL); }
  });
}
function steam(course) {
  const g = new THREE.Group(), C = course.car;
  g.add(build((k) => { for (const j of course.jets) { const x = C.x + j.side * 7.7; k.cyl(x, 0.1, j.z, 0.75, 0.95, 0.25, IRON2, 12).torus(x, 0.24, j.z, 0.5, 0.12, GOLD); const e = C.x + j.side * 13; k.rod([e, 0.4, j.z - 5], [e, 0.4, j.z + 5], 0.4, RUST).cyl(e, 1.3, j.z, 0.5, 0.5, 1.8, RUST, 9).torus(e, 2.6, j.z, 0.75, 0.14, RED, 0); } }));
  const mat = new THREE.MeshBasicMaterial({ color: '#eefbff', transparent: true, opacity: 0.5, depthWrite: false }), geo = new THREE.IcosahedronGeometry(1, 1);
  const list = course.jets.map((j) => ({ j, puffs: Array.from({ length: 9 }, () => { const m = new THREE.Mesh(geo, mat); g.add(m); return m; }) }));
  return { group: g, update(t, tick) { for (const { j, puffs } of list) { const on = course.blowing(j, tick); puffs.forEach((m, i) => { const u = (t * 1.6 + i / 9) % 1; m.visible = on || (tick % 7 < 3 && i === 0); m.position.set(C.x + j.side * 7.7 + Math.sin(i * 2.4) * 1.6 * u, 0.4 + u * 4.2, j.z + 1.5 - u * 6.5); m.scale.setScalar(on ? 0.45 + u * 1.5 : 0.3); }); } } };
}

function yard(course, lit) {
  // Luggage, the tunnel hill, buffers and the roundhouse shed.
  const H = course.hill, h = course.hole;
  const caseAt = (k, x, y, z, w, hh, d, c, ry = 0) => k.within(mat4(x, y, z, 0, ry, 0), () => { k.round(0, hh / 2, 0, w, hh, d, 0.18, c); for (const s of [-1, 1]) k.box(s * w * 0.28, hh / 2, 0, 0.22, hh + 0.06, d + 0.06, GOLD).ball(s * (w / 2 - 0.12), 0.18, d / 2 - 0.12, 0.2, GOLD); k.torus(0, hh, 0, 0.34, 0.09, DARK, 0); });
  return build((k) => {
    for (const b of course.luggage) { const w = b.x1 - b.x0, x = (b.x0 + b.x1) / 2, n = 4, L = (b.z1 - b.z0) / n; for (let i = 0; i < n; i++) { const z = b.z0 + (i + 0.5) * L, c = ['#8a4a3a', '#3f6b6a', '#a5763a', '#5a4a72'], v = Math.floor(hash(i, x) * 4); caseAt(k, x, 0, z, w - 0.1, 1.8, L - 0.12, c[v]); caseAt(k, x + (hash(i, 3) - 0.5) * 0.5, 1.8, z, w - 1, 1.25, L - 0.5, c[(v + 1) % 4], (hash(i, 6) - 0.5) * 0.12); if (i % 2) k.cyl(x, 3.35, z, 0.9, 0.9, 0.7, c[(v + 2) % 4], 14).torus(x, 3.6, z, 0.92, 0.08, CREAM); } }
    // Tunnel hill: brick front, turf on top.
    const w = H.x1 - H.x0, x = (H.x0 + H.x1) / 2, d = H.z1 - H.z0, z = (H.z0 + H.z1) / 2;
    k.box(x, 3.4, z + 0.2, w - 0.3, 6.8, d - 0.4, '#54605c'); for (let r = 0; r < 5; r++) for (let i = 0; i < 6; i++) { const bx = H.x0 + (i + 0.5) * (w / 6); k.box(bx, 0.7 + r * 1.4, H.z0 + 0.12, w / 6 - 0.06, 1.34, 0.25, BRICK[Math.floor(hash(i, r + 3) * 3)]); for (const s of [-1, 1]) k.box(x + s * (w / 2 - 0.05), 0.7 + r * 1.4, H.z0 + (i + 0.5) * (d / 6), 0.2, 1.34, d / 6 - 0.06, BRICK[Math.floor(hash(r, i + s) * 3)]); }
    k.round(x, 7.2, z, w + 0.8, 0.9, d + 0.8, 0.25, STONE); for (let i = 0; i < 22; i++) k.ball(H.x0 + 1 + hash(i, 1) * (w - 2), 7.5, H.z0 + 1 + hash(i, 2) * (d - 2), 1 + hash(i, 3) * 0.8, i % 2 ? '#44665a' : '#3a584f', 0.55);
    // The lever and lamps that belong to the points.
    const P = course.points; k.cyl(P.x, 0.2, P.z, 0.9, 1, 0.5, IRON2, 14); const px = -13.6, pz = P.z; k.box(px, 1.4, pz, 1.6, 1.6, 1.2, IRON2).rod([px, 1.8, pz], [px - 0.9, 5, pz], 0.13, '#e8ecee').ball(px - 0.9, 5, pz, 0.3, RED);
    // Milk churns.
    course.churns.forEach(([cx, cz]) => { k.lathe(cx, 0, cz, [[1.55, 0], [1.6, 0.3], [1.55, 1.9], [1.05, 2.6], [0.95, 3.1], [1.2, 3.3], [1.15, 3.6], [0, 3.7]], (a, b) => (b < 0.35 || (b > 1.1 && b < 1.4) ? '#8fa3ae' : '#c5d3da'), 18); for (const s of [-1, 1]) k.torus(cx + s * 1.35, 2.5, cz, 0.36, 0.1, IRON2, 0); });
    // Buffer stops: a sprung face toward the cup.
    for (const b of course.buffers) k.within(mat4(b.x, 0, b.z, 0, Math.atan2(h.x - b.x, h.z - b.z), 0), () => { k.cyl(0, 1.2, 0, 1.25, 1.35, 2.4, RED, 14).cyl(0, 2.45, 0, 1.4, 1.4, 0.3, '#f2f2ea', 14).cyl(0, 0.9, 0, 1.4, 1.4, 0.35, '#f2f2ea', 14); lit.ball(b.x, 3, b.z, 0.42, '#ff6a4a'); k.cyl(0, 2.7, 0, 0.3, 0.4, 0.3, IRON, 8); });
    // Roundhouse: an arc of engine sheds behind the green.
    for (let i = 0; i < 7; i++) { const a = -1.15 + i * 0.3833, r = 32, sx = h.x + Math.cos(a) * r, sz = h.z + Math.sin(a) * r, y = course.heightAt(h.x + Math.cos(a) * 26, h.z + Math.sin(a) * 26) - 0.8; k.within(mat4(sx, y, sz, 0, Math.atan2(h.x - sx, h.z - sz), 0), () => {
      // +z faces the cup.
      for (const s of [-1, 1]) k.box(s * 5.2, 4.6, 0, 1.6, 9.6, 12, BRICK[i % 3]).box(s * 5.2, 9.6, 5.6, 2, 0.6, 1.6, STONE); k.box(0, 9, 5.4, 12, 2.4, 1, BRICK[(i + 1) % 3]).box(0, 3.6, 3, 8.8, 8, 0.3, DARK); for (let j = 0; j < 9; j++) { const b = ((j + 0.5) / 9) * Math.PI; k.within(mat4(Math.cos(b) * 4.6, 4.6 + Math.sin(b) * 3.4, 5.9, 0, 0, b), () => k.round(0, 0, 0, 0.9, 1.4, 0.6, 0.1, j === 4 ? GOLD : STONE)); }
      k.within(mat4(0, 11.2, 0), () => { for (const s of [-1, 1]) k.box(s * 3, 0.6, 0, 7, 0.4, 12.6, '#39444f', 0, 0, -s * 0.36); }); k.cyl(0, 13.4, 0, 0.7, 0.8, 2.4, IRON2, 9);
      if (i % 2) { for (const s of [-1, 1]) k.box(s * 2.1, 3.8, 5.3, 4.1, 7.4, 0.35, TEAL).box(s * 2.1, 3.8, 5.55, 3.6, 0.35, 0.12, CREAM, 0, 0, s * 0.9); lit.within(k.base, () => { for (const s of [-1, 1]) lit.box(s * 2.1, 6, 5.55, 2, 1, 0.08, GLOW); }); } else { k.cyl(0, 3.2, 3.6, 1.9, 1.9, 1.6, IRON2, 18, Math.PI / 2).torus(0, 3.2, 4.5, 1.9, 0.2, RUST, 0); lit.within(k.base, () => { for (const s of [-1, 1]) lit.ball(s * 0.75, 3.7, 4.4, 0.36, '#ff8a4a'); }); }
    }); }
  });
}

export default function buildGhostTrain(course, theme) {
  const group = new THREE.Group(), lit = new Kit();
  group.add(groundPlan(course, theme));
  group.add(walls(course, ['lanewall'], merge([slab(-1, 0.55, 0.85, BRICK[2]), ...[-0.75, -0.25, 0.25, 0.75].flatMap((z, i) => [-0.62, -0.18, 0.26].map((y, r) => new Kit().box(0, y, z + (r % 2 ? 0.12 : -0.04), 1.92, 0.38, 0.44, BRICK[(i + r) % 3]).parts[0])), slab(0.55, 1, 1.25, STONE)])));
  group.add(banks(course, { body: '#e8c040', stripe: IRON }));
  const cross = crossings(course), jets = steam(course);
  group.add(railway(course), cross.group, station(course, lit), carriage(course, lit), jets.group, yard(course, lit));
  group.add(build((k) => {
    for (const [x, z, s, r] of [[20, 24, 1.3, 0.4], [26, 92, 1.4, 2], [58, 94, 1.2, 1], [112, 72, 1.4, 3], [-26, 92, 1.4, 5], [-28, 176, 1.3, 0.8], [56, 160, 1.4, 2.6], [22, 160, 1.2, 4], [60, 232, 1.4, 1.4], [-24, 222, 1.3, 3]]) tree(k, x, course.heightAt(x, z), z, s, r, '#3f4650');
    // Telegraph poles down the line.
    for (let i = 0; i < 9; i++) { const z = -8 + i * 34, x = 52.5, y = course.heightAt(x, z); if ([60, 128, 196].some((c) => Math.abs(z - c) < 13)) continue; k.within(mat4(x, y, z, 0, 0, (hash(i) - 0.5) * 0.14), () => { k.cyl(0, 6, 0, 0.24, 0.32, 13, WOOD[2], 7); for (const yy of [10.4, 11.6]) { k.box(0, yy, 0, 3.6, 0.26, 0.26, WOOD[0]); for (const s of [-1.5, -0.7, 0.7, 1.5]) k.cyl(s, yy + 0.35, 0, 0.12, 0.15, 0.4, '#bfe6e0', 6); } }); }
  }));

  let ghostTrain = null;
  const pose = drawMovers(course, group, {
    turnstile: () => build((k) => { k.cyl(0, -0.2, 0, 0.75, 0.9, 3, TEAL, 14).cyl(0, 1.5, 0, 0.95, 0.75, 0.4, GOLD, 14).ball(0, 1.9, 0, 0.55, GOLD); for (let i = 0; i < 4; i++) k.within(mat4(0, 0, 0, 0, i * Math.PI / 2, 0), () => { for (const y of [-0.6, 0.55]) k.rod([0, y, 0], [4.5, y, 0], 0.22, y > 0 ? RED : '#d8dee2'); k.rod([4.5, -0.6, 0], [4.5, 0.55, 0], 0.22, RED).rod([2.4, -0.6, 0], [2.4, 0.55, 0], 0.14, '#d8dee2'); }); }),
    trolley: () => build((k) => { k.box(0, -0.7, 0, 5.2, 0.3, 3, WOOD[1]); for (const s of [-1, 1]) { for (const z of [-1.2, 1.2]) k.torus(s * 1.8, -0.98, z, 0.42, 0.14, IRON, 0); k.rod([-2.6, -0.6, s * 1.2], [-3.2, 1.6, s * 1.2], 0.12, GOLD); } k.rod([-3.2, 1.6, -1.2], [-3.2, 1.6, 1.2], 0.14, GOLD); k.round(-1, 0.05, 0, 2.6, 1.2, 2.5, 0.15, '#8a4a3a').round(1.4, 0, 0.1, 1.9, 1.1, 2.3, 0.15, '#3f6b6a').round(-0.8, 1.05, 0, 2, 0.8, 1.9, 0.15, '#a5763a').cyl(1.4, 0.95, 0, 0.8, 0.8, 0.7, '#5a4a72', 14).torus(1.4, 1.1, 0, 0.82, 0.07, CREAM); for (const x of [-1.7, -0.3]) k.box(x, 0.05, 0, 0.18, 1.24, 2.56, GOLD); }),
    train: () => (ghostTrain = train()),
    door: () => build((k) => { k.box(0, 0, 0, 7.2, 3.2, 0.5, TEAL2).box(0, 0.7, 0, 5, 1.1, 0.6, '#9fe6ff').box(0, 0.7, 0, 0.2, 1.2, 0.66, CREAM).box(0, -0.8, 0, 6, 0.2, 0.62, GOLD).torus(-2.9, -0.2, -0.36, 0.3, 0.09, GOLD, 0); }),
    points: () => build((k) => { const L = course.points.len; k.slab([[-0.4, 0], [0.4, 0], [0.12, L], [-0.12, L]], 1.7, RED, mat4(0, 0.1, 0, Math.PI / 2, 0, 0), { bevel: 0.05 }).box(0, 0.98, L * 0.45, 0.4, 0.14, L * 0.86, '#f2f2ea').cyl(0, 0.2, 0, 0.6, 0.7, 2.2, IRON, 12).cyl(0, 1.4, 0, 0.35, 0.35, 0.3, GOLD, 10); }),
  });
  const tubes = pipes(course, { rim: false, mouth: (k, p) => { for (let i = 0; i < 11; i++) { const a = ((i + 0.5) / 11) * Math.PI; k.within(mat4(Math.cos(a) * 2.95, 2.3 + Math.sin(a) * 2.95, 1, 0, 0, a), () => k.round(0, 0, 0, 0.75, 0.86, 1.3, 0.1, i % 2 ? STONE : p.color)); } for (const s of [-1, 1]) k.round(s * 2.95, 1.1, 1, 0.75, 2.3, 1.3, 0.1, STONE2); k.add(new THREE.CylinderGeometry(2.7, 2.7, 1.6, 20, 1, true), DARK, mat4(0, 2.35, 1.6, Math.PI / 2)); } });
  group.add(tubes.group);
  course.portals.forEach((p) => { const s = label(5.4, 1.05, (c, W, H) => { c.fillStyle = IRON; c.fillRect(0, 0, W, H); words(c, p.good ? 'ROUNDHOUSE' : 'BACK DOWN THE LINE', W / 2, H * 0.55, H * (p.good ? 0.62 : 0.4), p.color); }, 384); s.position.set(p.x, 6.35, course.hill.z0 - 0.25); s.rotation.y = Math.PI; group.add(s); });

  group.add(new THREE.Mesh(merge(lit.parts), new THREE.MeshBasicMaterial({ vertexColors: true })));
  // Passengers who are still waiting.
  const waiting = [[-17.6, 5], [-17.2, 21], [-17.8, 31], [17, 30], [100.5, 84], [57, 47], [26, 143], [66, 219]].map(([x, z], i) => { const g = new THREE.Group(), s = 1 + hash(i) * 0.5; g.add(ghost(s, ['#e8fbff', '#ffe6f0', '#e6ffe9'][i % 3])); if (i % 2 === 0) g.add(build((k) => { k.cyl(0, 1.95 * s, 0, 1.05 * s, 1.05 * s, 0.12, DARK, 16).cyl(0, 2.35 * s, 0, 0.62 * s, 0.68 * s, 0.8 * s, DARK, 14).cyl(0, 2.1 * s, 0, 0.7 * s, 0.7 * s, 0.2, [RED, TEAL2, GOLD][i % 3], 14); }, { outline: 0.03 })); g.add(build((k) => k.round(1.9 * s, -1.1, 0.6, 1.5, 1.1, 0.7, 0.12, ['#8a4a3a', '#3f6b6a', '#a5763a'][i % 3]).torus(1.9 * s, -0.5, 0.6, 0.28, 0.07, DARK, 0), { outline: 0.03 })); g.position.set(x, course.heightAt(x, z) + 2.4, z); g.rotation.y = Math.atan2(course.track.x - x, 60 - z); group.add(g); return { g, y: g.position.y, i }; });
  for (const [x, y, z, c, s] of [[-14, 7, 16, GLOW, 110], [84, 6, 95, GLOW, 90], [-3, 6, 166, GHOST, 60], [86, 9, 196, GLOW, 110], [42, 7, 60, GHOST, 40]]) { const l = new THREE.PointLight(c, s, 44, 1.4); l.position.set(x, y, z); group.add(l); }
  const mist = specks({ n: 130, box: [-34, 118, 0.3, 7, -18, 236], color: '#bfeaff', size: 0.55, speed: 0.22, opacity: 0.55 }); group.add(mist.pts);
  const bats = batFlock(6, (i) => (i % 2 ? [84, 24, 150] : [-26, 28, 26])); group.add(bats.group);
  const engineAt = course.movers.find((m) => m.id === 'train');
  return { group, update(time, tick) {
    const t = tick ?? time * 60, z = moverPos(engineAt, t).z;
    pose(time, t); tubes.update(time, t); cross.update(time, z); jets.update(time, t); mist.update(time); bats.update(time);
    ghostTrain.userData.update(time, Math.sign(moverPos(engineAt, t + 1).z - z) || 1);
    for (const { g, y, i } of waiting) g.position.y = y + Math.sin(time * 1.7 + i) * 0.22;
  } };
}
