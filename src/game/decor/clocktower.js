// Midnight Clock Tower scenery: timber decks winding up through the works of a clock, with pendulums, brass gears, bells,
// cuckoo houses, a rocking escapement and a clock face for a green, all high over a sleeping town. Colliders live in
// shared/courses/clocktower.js; this only draws.
import * as THREE from 'three';
import { Kit, build, banks, pipes, walls, slab, merge, mat4, specks, drawMovers, hash, instances, vcolMat, paint } from '../puzzle-kit.js';
import { carpet, ink2d } from '../wild-kit.js';
import { label, words } from '../household-kit.js';
import { batFlock, ghost, limb } from '../haunted-kit.js';

const BRASS = '#d9a441', BRASS2 = '#b57f2c', COPPER = '#c0693a', STEEL = '#59606e', DARK = '#2a1f22', WOOD = ['#7a4e30', '#8a5a38', '#694128'], WOOD2 = '#4a2f20', CREAM = '#f3e8cc', RED = '#a83a3a', GLOW = '#ffc65a', INK = '#2b2230';
const NUM = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

/** A gear lying flat, `h` thick, centred on the origin: r to the root of `n` teeth that stand `t` proud. */
function cog(k, r, n, t, h, color, { spokes = 5, hub = BRASS2 } = {}) {
  const pts = []; for (let i = 0; i < n; i++) for (const [u, q] of [[-0.3, 0], [-0.19, 1], [0.19, 1], [0.3, 0]]) { const a = ((i + u) / n) * Math.PI * 2; pts.push(new THREE.Vector2(Math.cos(a) * (r + t * q), Math.sin(a) * (r + t * q))); }
  const s = new THREE.Shape(pts), r1 = r * 0.72, r0 = r * 0.3;
  for (let i = 0; i < spokes; i++) { const a0 = ((i + 0.13) / spokes) * Math.PI * 2, a1 = ((i + 0.87) / spokes) * Math.PI * 2, h2 = new THREE.Path(); for (let j = 0; j <= 6; j++) { const a = a0 + ((a1 - a0) * j) / 6; if (j) h2.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); else h2.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); } for (let j = 6; j >= 0; j--) { const m = (a0 + a1) / 2, a = m + ((a1 - a0) / 2 - 0.12) * ((j / 6) * 2 - 1); h2.lineTo(Math.cos(a) * r0, Math.sin(a) * r0); } s.holes.push(h2); }
  k.add(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }), color, mat4(0, h / 2, 0, Math.PI / 2));
  k.torus(0, h / 2, 0, r * 0.84, 0.1 + r * 0.012, hub).cyl(0, 0, 0, r * 0.2, r * 0.2, h * 1.5, hub, 14).cyl(0, h * 0.8, 0, r * 0.1, r * 0.1, h * 0.4, STEEL, 8);
}

function groundPlan(course, theme) {
  const F = course.face, L = course.lanes;
  return carpet(course, theme, (c, B) => {
    // Floorboards that run across the lanes, a dark border and a brass inlay.
    c.fillStyle = WOOD[0]; c.fillRect(B.x0, B.z0, B.x1 - B.x0, B.z1 - B.z0);
    L.filter((r) => r.x1).forEach((r) => {
      const alongX = r.x1 - r.x0 > r.z1 - r.z0, n = Math.round((alongX ? r.x1 - r.x0 : r.z1 - r.z0) / 1.5);
      c.save(); c.beginPath(); c.rect(r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0); c.clip();
      for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { c.fillStyle = ['#8a5a38', '#7c5032', '#966542', '#83553a'][Math.floor(hash(i, j + r.x0) * 4)]; const w = 9, o = (i % 2) * 4.5 - 3; if (alongX) c.fillRect(r.x0 + i * 1.5, r.z0 + j * w + o, 1.42, w - 0.08); else c.fillRect(r.x0 + j * w + o, r.z0 + i * 1.5, w - 0.08, 1.42); }
      c.restore();
    });
    const loop = [[-8.6, -18.6], [-8.6, 116], [0, 124.6], [104, 124.6], [112.6, 116], [112.6, 5.4], [49, 5.4]], inner = [[8.6, -18.6], [8.6, 107.4], [95.4, 107.4], [95.4, 22.6], [60.6, 22.6], [60.6, 42]];
    for (const p of [loop, inner]) { ink2d.poly(c, p, '#5a3722', 1.1); ink2d.poly(c, p, BRASS, 0.3); }
    ink2d.arrows(c, course.path.slice(0, -1), '#ffd98a', { size: 1.2, every: 15, width: 0.42 });
    // Shadows of the wheels where the gears stand.
    for (const m of course.movers.filter((q) => q.id === 'gear')) { ink2d.disc(c, m.x, m.z, 6.4, '#5a3722'); ink2d.disc(c, m.x, m.z, 6.4, BRASS, 0.25); }
    // The clock face. Noon is where the lane comes in... at the far side, so it reads the right way up on arrival (+x is left).
    ink2d.disc(c, F.x, F.z, 24, '#3a2a35'); ink2d.disc(c, F.x, F.z, 22, CREAM); ink2d.disc(c, F.x, F.z, 21.4, BRASS, 0.5); ink2d.disc(c, F.x, F.z, 14.2, BRASS2, 0.22);
    for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2, r = i % 5 ? 19.9 : 19.2; ink2d.poly(c, [[F.x + Math.sin(a) * r, F.z + Math.cos(a) * r], [F.x + Math.sin(a) * 20.8, F.z + Math.cos(a) * 20.8]], INK, i % 5 ? 0.16 : 0.5); }
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 3.6px Georgia, serif'; c.fillStyle = INK;
    NUM.forEach((t, i) => { const a = -(i / 12) * Math.PI * 2; c.save(); c.translate(F.x + Math.sin(a) * 16.8, F.z + Math.cos(a) * 16.8); c.rotate(Math.PI - a); c.scale(1, 1); c.fillText(t, 0, 0); c.restore(); });
    ink2d.disc(c, F.x, F.z, 9, '#23305e'); ink2d.disc(c, F.x, F.z, 9, BRASS, 0.35);
    for (let i = 0; i < 26; i++) { const a = hash(i, 3) * 6.283, r = 3.6 + hash(i, 4) * 4.8; ink2d.disc(c, F.x + Math.cos(a) * r, F.z + Math.sin(a) * r, 0.1 + hash(i, 5) * 0.13, '#ffe9b0'); }
    ink2d.disc(c, F.x + 5, F.z + 4, 1.9, '#ffe9b0'); ink2d.disc(c, F.x + 4.2, F.z + 4.4, 1.6, '#23305e');
  });
}

function underworks(course) {
  // Platforms need something under them: joists, braces and the big wheels that turn below.
  const g = new THREE.Group(), y = (x, z) => course.floor(x, z);
  g.add(build((k) => {
    for (const r of course.lanes) {
      if (r.r) { k.cyl(r.x, 11 - 1.6, r.z, r.r + 1.3, r.r + 1.3, 2.4, WOOD2, 40).torus(r.x, 11 - 0.6, r.z, r.r + 1.5, 0.5, BRASS).cyl(r.x, 11 - 5, r.z, 6, 14, 5, WOOD[2], 20).cyl(r.x, -28, r.z, 5, 5, 60, STEEL, 16); for (let i = 0; i < 5; i++) k.torus(r.x, 2 - i * 12, r.z, 5.2, 0.5, BRASS2); continue; }
      const alongX = r.x1 - r.x0 > r.z1 - r.z0, n = Math.max(2, Math.round((alongX ? r.x1 - r.x0 : r.z1 - r.z0) / 4));
      for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = alongX ? r.x0 + u * (r.x1 - r.x0) : (r.x0 + r.x1) / 2, z = alongX ? (r.z0 + r.z1) / 2 : r.z0 + u * (r.z1 - r.z0), f = Math.min(y(x - 2 * alongX, z - 2 * !alongX), y(x + 2 * alongX, z + 2 * !alongX)); k.box(x, f - 1.5, z, alongX ? 1.6 : 25, 1.7, alongX ? 25 : 1.6, WOOD[i % 3]); }
      const len = alongX ? r.x1 - r.x0 : r.z1 - r.z0, m = Math.round(len / 5);
      for (let i = 0; i < m; i++) for (const s of [-1, 1]) { const u0 = i / m, u1 = (i + 1) / m, at = (u) => (alongX ? [r.x0 + u * len, 0, s > 0 ? r.z1 + 0.9 : r.z0 - 0.9] : [s > 0 ? r.x1 + 0.9 : r.x0 - 0.9, 0, r.z0 + u * len]), a = at(u0), b = at(u1), mid = [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2]; if (course.out(mid[0], mid[2]) < 0.5) continue; const ya = y(a[0], a[2]), yb = y(b[0], b[2]), L = len / m; k.within(mat4(mid[0], (ya + yb) / 2 - 1.1, mid[2], 0, alongX ? 0 : -Math.PI / 2, Math.atan2(yb - ya, L)), () => k.box(0, 0, 0, L + 0.25, 1.9, 0.7, WOOD2)); }
    }
    // Great posts at the turns of the stair, braced, with lanterns on top.
    for (const [x, z] of [[-14, -24], [14, -24], [-14, 130], [118, 130], [118, 0], [37, 0], [14.5, 102], [90, 102], [90, 28.5]]) { k.box(x, -16, z, 3, 66, 3, WOOD[2]).box(x, 17.4, z, 3.8, 0.9, 3.8, BRASS2).box(x, 4, z, 3.5, 0.7, 3.5, BRASS2); }
  }));
  return g;
}

function town() {
  // Rooftops far below, with lit windows, poking out of the clouds.
  const list = Array.from({ length: 130 }, (_, i) => { const a = hash(i, 1) * 6.283, r = 60 + hash(i, 2) * 330; return { x: 52 + Math.cos(a) * r, z: 60 + Math.sin(a) * r, y: -82 + hash(i, 3) * 12, s: 0.8 + hash(i, 4) * 1.1, rot: hash(i, 5) * 6.283 }; });
  const g = new THREE.Group();
  [['#3d3a5c', '#5a3b52'], ['#4a4568', '#3a4668']].forEach(([w, r], v) => {
    const k = new Kit(); k.box(0, 9, 0, 15, 30, 19, w); k.within(mat4(0, 24, -10.5), () => k.slab([[-9, 0], [9, 0], [0, 11]], 21, r, mat4(0, 0, 10.5), { bevel: 0 })); k.box(4.5, 33, 5, 2.4, 9, 2.4, '#55404a');
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) if (hash(i, v + s) > 0.3) k.box(s * 7.55, 19 - (i % 2) * 8, -6 + Math.floor(i / 2) * 6, 0.2, 3.6, 2.4, GLOW).box((i % 3 - 1) * 4.4, 19 - Math.floor(i / 3) * 8, s * 9.55, 2.4, 3.6, 0.2, GLOW);
    g.add(instances(list.filter((_, i) => i % 2 === v), merge(k.parts), vcolMat(), (h) => h, { shadow: false }));
  });
  return g;
}

function frames(course) {
  // Everything that holds the moving parts up.
  const g = new THREE.Group();
  g.add(build((k) => {
    for (const m of course.movers.filter((q) => q.id === 'pendulum')) {
      for (const s of [-1, 1]) { k.box(s * 13.2, 6.5, m.z, 1.7, 19, 2.2, WOOD[1]).box(s * 13.2, 16, m.z, 2.3, 0.7, 2.8, BRASS2); k.rod([s * 12.4, 11, m.z], [s * 8, 15.6, m.z], 0.45, WOOD[2]); }
      k.box(0, 16.3, m.z, 29, 1.7, 1.8, WOOD[0]).box(0, 16.3, m.z, 5, 2.4, 2.6, BRASS2); k.within(mat4(0, 18.6, m.z, Math.PI / 2, 0, 0), () => cog(k, 2.6, 12, 0.6, 0.6, BRASS));
    }
    // Cuckoo houses hang on the outside of the walls, doors open.
    for (const m of course.movers.filter((q) => q.id === 'cuckoo')) k.within(mat4(104 + m.side * 13.3, 8, m.z, 0, m.side > 0 ? -Math.PI / 2 : Math.PI / 2, 0), () => {
      // Facing the lane is +z here.
      k.box(0, 4, -4, 9, 9.4, 6, WOOD[0]).box(0, 2.1, -0.94, 4.6, 4.4, 0.2, DARK); for (const s of [-1, 1]) { k.box(s * 3.4, 2, -0.7, 2.1, 5, 0.8, WOOD[1]).within(mat4(s * 2.5, 2.1, 0.1, 0, s * 1.1, 0), () => k.round(s * 1, 0, 0, 2.1, 4.2, 0.28, 0.1, RED).torus(s * 1, 0.2, 0.2, 0.5, 0.09, BRASS, 0)); k.box(s * 4.7, 4, -0.8, 0.9, 9.4, 1, WOOD2); }
      k.box(0, 5, -0.6, 9.4, 0.7, 1, WOOD2); for (const s of [-1, 1]) k.within(mat4(s * 3.1, 10.4, -3.4, 0, 0, -s * 0.72), () => { for (let r = 0; r < 4; r++) k.box(s * (r * 1.9 - 2.7), 0.1 * (r % 2), 0, 1.95, 0.55, 8.4, r % 2 ? '#8a3a40' : RED); });
      k.within(mat4(0, 7.6, -0.5), () => { k.cyl(0, 0, 0, 1.9, 1.9, 0.5, CREAM, 22, Math.PI / 2).torus(0, 0, 0.25, 1.9, 0.24, BRASS, 0).box(0, 0.55, 0.3, 0.18, 1.3, 0.1, INK).box(0.35, 0.2, 0.3, 0.9, 0.16, 0.1, INK, 0, 0, 0.5); });
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.within(mat4(s * (1 + i * 0.8), 12.2 - i * 0.5, 0.4, 0, 0, s * (0.4 + i * 0.3)), () => k.ball(0, 0, 0, 0.75, i % 2 ? '#5f8a4a' : '#4d7340', 1.4, 0.35, 0.6)); k.ball(0, 12.6, 0.5, 0.75, BRASS);
      for (const s of [-1, 1]) { k.cyl(s * 1.7, -4, -1, 0.06, 0.06, 8, BRASS, 5); k.lathe(s * 1.7, -10 - s, -1, [[0, 0], [0.7, 0.5], [0.85, 1.6], [0.55, 2.8], [0.2, 3.4], [0, 3.4]], COPPER, 10); }
    });
    // Belfry over the two bells.
    for (const b of course.bells) { k.lathe(b[0], 8, b[1], [[2.35, 0], [2.3, 0.25], [1.9, 0.7], [1.65, 1.7], [1.45, 2.7], [0.95, 3.4], [0, 3.6]], (x, y) => (y < 0.5 || (y > 1.4 && y < 1.8) ? BRASS2 : BRASS), 24).torus(b[0], 11.9, b[1], 0.42, 0.15, STEEL, 0).torus(b[0], 8.25, b[1], 2.32, 0.14, COPPER); }
    // The escapement's bridge.
    const A = course.anchor; for (const s of [-1, 1]) k.box(A.x, 15, A.z + s * 13, 1.8, 14, 1.8, WOOD[1]).box(A.x, 22.2, A.z + s * 13, 2.4, 0.7, 2.4, BRASS2); k.box(A.x, 21.3, A.z, 1.6, 1.5, 28, WOOD[0]).cyl(A.x, 17.5, A.z, 0.45, 0.45, 8, STEEL, 10).torus(A.x, 20, A.z, 0.9, 0.3, BRASS);
    // A mouse with an idea, by the hole in the wall.
    k.within(mat4(16.4, 5.2, 97.6, 0, -2.2, 0, 1.25), () => { k.box(0, -1, 0, 5, 0.6, 5, WOOD[1]).box(0, -4, 0, 1, 6, 1, WOOD2).ball(0, 0.75, -0.3, 1.25, '#9aa0b0', 0.95, 1.25).ball(0, 1.9, 0.75, 0.8, '#9aa0b0', 0.9, 1.15).ball(0, 1.7, 1.7, 0.16, '#e58ab0'); for (const s of [-1, 1]) k.ball(s * 0.65, 2.6, 0.5, 0.55, '#8a90a2', 1, 0.3).ball(s * 0.65, 2.6, 0.62, 0.36, '#e5a0b8', 1, 0.3).ball(s * 0.32, 2.1, 1.38, 0.13, INK).ball(s * 0.5, 0.9, 0.95, 0.26, '#e5a0b8'); k.tube([[0, 0.4, -1.6], [0.8, 0.2, -2.6], [0.2, 0.4, -3.4], [1, 1, -4]], 0.12, '#e5a0b8', 10, 5); k.slab([[-0.9, -0.5], [0.9, -0.5], [-0.9, 0.7]], 0.9, '#ffd23f', mat4(1.9, 0, 0.9), { bevel: 0.06 }); });
    // Arch over the way on to the clock face.
    for (const s of [-1, 1]) k.box(52 + s * 12.6, 15, 33, 2, 11, 2, WOOD[1]).box(52 + s * 12.6, 20.8, 33, 2.8, 0.8, 2.8, BRASS2).ball(52 + s * 12.6, 22, 33, 0.9, BRASS);
    k.tube(Array.from({ length: 9 }, (_, i) => [52 + Math.cos((i / 8) * Math.PI) * 12.6, 21 + Math.sin((i / 8) * Math.PI) * 4.6, 33]), 0.5, BRASS2, 24, 8); k.round(52, 25.6, 32.9, 17, 2.5, 0.6, 0.2, WOOD2);
  }));
  return g;
}

const cuckooBird = (m) => build((k) => {
  // Box is 10 long in x; the beak points into the lane.
  const d = -m.side;
  k.within(mat4(0, 0, 0, 0, d > 0 ? 0 : Math.PI, 0), () => {
    // A zigzag arm, then the bird.
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.rod([-5 + i * 1.7, -s * 1.1, s * 0.25], [-3.3 + i * 1.7, s * 1.1, s * 0.25], 0.2, i % 2 ? BRASS : BRASS2);
    k.box(-1.6, -1.45, 0, 7, 0.4, 2, WOOD[2]);
    k.ball(2.3, -0.1, 0, 1.6, '#4f8fc4', 0.95, 1, 1.15).ball(2.7, -0.5, 0, 1.35, CREAM, 0.85, 0.95, 1).ball(3.3, 1.35, 0, 1.15, '#4f8fc4');
    k.add(new THREE.ConeGeometry(0.5, 1.7, 8), '#f0a030', mat4(4.75, 1.45, 0, 0, 0, -Math.PI / 2 + 0.28)).add(new THREE.ConeGeometry(0.42, 1.2, 8), '#d98a20', mat4(4.45, 0.85, 0, 0, 0, -Math.PI / 2 - 0.35));
    for (const s of [-1, 1]) { k.ball(3.85, 1.75, s * 0.62, 0.33, '#ffffff').ball(4.05, 1.78, s * 0.72, 0.17, INK); k.add(limb([[2.6, 0.3, s * 1.4, 0.5], [1.4, 0.6, s * 1.75, 0.6], [0, 0.9, s * 1.6, 0.08]], '#3a74a8', 7), '#3a74a8'); }
    for (let i = -1; i <= 1; i++) k.within(mat4(0.6, 0.3, i * 0.4, 0, -i * 0.3, 0.35), () => k.box(-0.6, 0, 0, 1.8, 0.16, 0.5, '#3a74a8')); for (let i = 0; i < 3; i++) k.add(new THREE.ConeGeometry(0.16, 0.8, 5), RED, mat4(3 - i * 0.35, 2.55 - i * 0.08, 0, 0, 0, 0.3 + i * 0.35));
  });
});
const handModel = (m) => build((k) => {
  const L = m.r1 - m.r0, c = INK, w = m.w;
  k.within(mat4(0, 0, m.r0), () => {
    k.box(0, -0.1, L / 2 - 0.6, w * 1.5, 0.9, L - 1.4, c).box(0, 0.4, L / 2 - 0.6, w * 0.7, 0.16, L - 2.2, BRASS);
    k.torus(0, -0.1, L * 0.62, w * 2.1, 0.32, c).torus(0, 0.12, L * 0.62, w * 2.1, 0.14, BRASS);
    k.add(new THREE.ConeGeometry(w * 1.9, 2.8, 4), c, mat4(0, -0.1, L - 1.1, Math.PI / 2, 0, 0, 1, 1, 0.5)).torus(0, -0.1, 0.4, w * 1.4, 0.3, c);
  });
  // The ring the hands turn on: clear of the cup, flat on the face.
  k.torus(0, m.id === 'hour' ? -0.72 : -0.82, 0, m.r0 - 0.25, 0.16, BRASS2);
});

export default function buildClockTower(course, theme) {
  const group = new THREE.Group(), lit = new Kit(), F = course.face;
  group.add(groundPlan(course, theme));
  // Walls: panelled wood with a brass rail and studs.
  group.add(walls(course, ['lanewall'], merge([slab(-1, 0.62, 0.85, WOOD[0]), slab(-1, -0.62, 1.15, WOOD2), slab(0.62, 1, 1.25, BRASS), slab(0.55, 0.64, 1.05, BRASS2), ...[-0.5, 0.5].map((z) => new Kit().box(0, 0, z, 1.96, 0.85, 0.74, WOOD[1]).parts[0]), ...[-0.98, 0.02].map((z) => new Kit().box(0, 0, z, 2.1, 1.2, 0.08, BRASS2).parts[0])])));
  group.add(banks(course, { body: '#23305e', stripe: BRASS }));
  group.add(underworks(course), town(), frames(course));

  // Lamps on the great posts.
  for (const [x, z] of [[-14, -24], [14, -24], [-14, 130], [118, 130], [118, 0], [37, 0], [14.5, 102], [90, 102], [90, 28.5]]) { lit.cyl(x, 19, z, 0.9, 0.65, 2, GLOW, 8); }
  group.add(build((k) => { for (const [x, z] of [[-14, -24], [14, -24], [-14, 130], [118, 130], [118, 0], [37, 0], [14.5, 102], [90, 102], [90, 28.5]]) { k.add(new THREE.ConeGeometry(1.5, 1.3, 8), BRASS2, mat4(x, 20.6, z)).ball(x, 21.4, z, 0.3, BRASS); for (let i = 0; i < 4; i++) k.box(x + Math.cos(i * 1.571 + 0.785) * 0.9, 19, z + Math.sin(i * 1.571 + 0.785) * 0.9, 0.14, 2.1, 0.14, BRASS2); } }));
  [['LAST ROUND AT MIDNIGHT', 52, 25.6, 32.54, 15.6, 2]].forEach(([t, x, y, z, w, h]) => { const s = label(w, h, (g, W, H) => { g.fillStyle = WOOD2; g.fillRect(0, 0, W, H); words(g, t, W / 2, H * 0.54, H * 0.5, GLOW); }, 640); s.position.set(x, y, z); s.rotation.y = Math.PI; group.add(s); });

  // Wheels that turn beside and below the lanes: [x, y, z, r, teeth, speed, lying flat?, colour].
  const wheels = [[30, 4, 60, 13, 22, 0.16, 1, BRASS2], [26, -9, 32, 19, 30, -0.1, 1, COPPER], [52, -4, 22, 9, 16, 0.24, 1, BRASS], [80, 1, 82, 11, 18, -0.2, 1, BRASS], [76, -6, 56, 16, 26, 0.12, 1, BRASS2], [-21, 7, 70, 11, 18, 0.2, 0, BRASS], [-20, 2, 92, 9, 15, -0.245, 0, COPPER], [126, 12, 60, 13, 22, 0.16, 0, BRASS], [125, 20, 82, 8, 14, -0.25, 0, BRASS2], [40, 10, 135, 12, 20, 0.18, 2, BRASS], [62, 14, 134, 9.5, 16, -0.225, 2, COPPER]].map(([x, y, z, r, n, w, flat, c]) => {
    const o = new THREE.Group(), m = build((k) => cog(k, r, n, r * 0.13, 1.6, c, { hub: c === BRASS ? BRASS2 : BRASS }), { outline: 0.1 });
    o.add(m); o.position.set(x, y, z); if (flat === 0) o.rotation.z = Math.PI / 2; else if (flat === 2) o.rotation.x = Math.PI / 2; group.add(o); return { m, w };
  });
  // A moon to play by, and drifts of cloud below.
  const moon = new THREE.Mesh(new THREE.CircleGeometry(62, 48), new THREE.MeshBasicMaterial({ color: '#ffeec2', fog: false })); moon.position.set(-90, 190, 620); moon.lookAt(50, 20, 40); group.add(moon);
  const craters = build((k) => { for (const [x, y, r] of [[-18, 14, 11], [20, -10, 15], [6, 28, 7], [-24, -22, 8], [30, 24, 6]]) k.add(new THREE.CircleGeometry(r, 24), '#f0d79c', mat4(x, y, 0.6)); }, { outline: 0, shadow: false }); craters.material = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }); moon.add(craters);
  const puff = merge([[0, 0, 0, 1], [1.1, -0.15, 0.2, 0.75], [-1.05, -0.2, -0.1, 0.8], [0.3, -0.1, 0.8, 0.7], [-0.4, -0.2, -0.8, 0.65]].map(([x, y, z, r]) => paint(new THREE.IcosahedronGeometry(r, 1), '#7f86b8', mat4(x, y, z, 0, 0, 0, 1, 0.45, 1))));
  const clouds = instances(Array.from({ length: 90 }, (_, i) => { const a = hash(i, 21) * 6.283, r = 30 + hash(i, 22) * 420; return { x: 52 + Math.cos(a) * r, z: 60 + Math.sin(a) * r, y: -46 - hash(i, 23) * 16, s: 13 + hash(i, 24) * 22, rot: hash(i, 25) * 6 }; }), puff, new THREE.MeshToonMaterial({ vertexColors: true, transparent: true, opacity: 0.8 }), (c) => c, { shadow: false }); group.add(clouds);

  const spirits = [];
  const pose = drawMovers(course, group, {
    pendulum: () => build((k) => { const L = -course.pend.len; k.cyl(0, L / 2, 0, 0.2, 0.2, -L, STEEL, 8).box(0, L / 2, 0, 0.9, -L * 0.7, 0.16, BRASS2).cyl(0, 0, 0, 0.6, 0.6, 2.2, BRASS, 12, Math.PI / 2); k.within(mat4(0, L, 0, Math.PI / 2), () => k.lathe(0, -1.1, 0, [[0, 0], [1.4, 0.15], [2.1, 0.85], [2.1, 1.35], [1.4, 2.05], [0, 2.2]], BRASS, 28).torus(0, 0, 0, 2.05, 0.2, COPPER).torus(0, 1.05, 0, 0.95, 0.1, BRASS2).torus(0, -1.05, 0, 0.95, 0.1, BRASS2)); }),
    gear: (m) => build((k) => { const n = course.gear.teeth, r = course.gear.r; cog(k, r * 0.76, n, r * 0.24, 2.3, m.spin > 0 ? BRASS : COPPER, { spokes: 4 }); k.lathe(0, 1.1, 0, [[1.4, 0], [1, 0.5], [0.4, 0.9], [0, 0.95]], STEEL, 14); }),
    cuckoo: cuckooBird,
    anchor: () => build((k) => { const h = course.anchor.half; k.cyl(0, 0.2, 0, 1.3, 1.5, 3, STEEL, 16).torus(0, 1.6, 0, 1.2, 0.22, BRASS); for (const s of [-1, 1]) k.add(limb([[0, 0.3, s * 0.8, 1], [0, 0.2, s * h * 0.5, 0.75], [0, 0, s * (h - 1.6), 0.7]], BRASS2, 9), BRASS2).round(0, 0, s * (h - 0.9), 1.5, 2.9, 1.9, 0.3, RED).box(0, 0, s * (h - 1.95), 1.7, 3, 0.3, BRASS); k.cyl(0, 2.6, 0, 0.4, 0.4, 3, STEEL, 10); }),
    minute: handModel, hour: handModel,
  });
  const tubes = pipes(course, { rim: false, mouth: (k) => { for (let i = 0; i < 9; i++) { const a = ((i + 0.5) / 9) * Math.PI; k.within(mat4(Math.cos(a) * 3, 2.2 + Math.sin(a) * 3, 0, 0, 0, a), () => k.round(0, 0, 0, 1, 1.05, 1.5, 0.15, i % 2 ? WOOD[1] : WOOD[0])); } for (const s of [-1, 1]) k.round(s * 3, 1.05, 0, 1, 2.3, 1.5, 0.15, WOOD[2]); k.box(0, 6.4, 0.2, 5.6, 1.4, 0.3, WOOD2).add(new THREE.CylinderGeometry(2.7, 2.7, 2.2, 20, 1, true), DARK, mat4(0, 2.35, 1.2, Math.PI / 2)); } });
  group.add(tubes.group);
  const ms = label(5.2, 1.1, (g, W, H) => { g.fillStyle = WOOD2; g.fillRect(0, 0, W, H); words(g, 'MOUSE HOLE', W / 2, H * 0.55, H * 0.56, GLOW); }, 384); ms.position.set(course.mouse.x + 0.02, 4 + 6.4, course.mouse.z); ms.rotation.y = -Math.PI / 2; group.add(ms);

  // The ghost of the clockmaker, still doing his rounds, and his apprentices.
  [[28, 16, 84, 1.7], [122, 17, 108, 1.5], [22, 18, 14, 1.4]].forEach(([x, y, z, s], i) => { const o = new THREE.Group(), b = ghost(s, i ? '#dfe6ff' : '#fff0d0'); o.add(b); if (!i) o.add(build((k) => { k.cyl(0, 2 * s, 0, 1.05 * s, 1.05 * s, 0.14, INK, 18).cyl(0, 2.7 * s, 0, 0.7 * s, 0.75 * s, 1.4 * s, INK, 18).cyl(0, 2.25 * s, 0, 0.78 * s, 0.78 * s, 0.24, RED, 18).torus(0.45 * s, 1.12 * s, 1.18 * s, 0.34 * s, 0.05 * s, BRASS, 0); }, { outline: 0.04 })); o.position.set(x, y, z); group.add(o); spirits.push({ o, x, y, z, i }); });
  group.add(new THREE.Mesh(merge(lit.parts), new THREE.MeshBasicMaterial({ vertexColors: true })));
  for (const [x, y, z] of [[0, 14, -14], [0, 12, 60], [4, 14, 114], [60, 15, 114], [104, 18, 112], [104, 18, 60], [98, 20, 16], [F.x, 22, F.z]]) { const l = new THREE.PointLight(GLOW, 130, 52, 1.4); l.position.set(x, y, z); group.add(l); }
  const dust = specks({ n: 120, box: [-20, 122, -4, 26, -24, 132], color: '#ffe0a0', size: 0.26, speed: 0.3, opacity: 0.7 }); group.add(dust.pts);
  const bats = batFlock(8, (i) => (i % 2 ? [104, 30, 80] : [10, 28, 90])); group.add(bats.group);
  return { group, update(time, tick) {
    const t = tick ?? time * 60;
    pose(time, t); tubes.update(time, t); dust.update(time); bats.update(time);
    // The wheels move in ticks, like a real clock.
    const beat = time * 2, step = Math.floor(beat) + Math.min(1, (beat % 1) * 4);
    for (const { m, w } of wheels) m.rotation.y = step * w * 0.5;
    clouds.position.x = Math.sin(time * 0.03) * 16;
    for (const { o, x, y, z, i } of spirits) { const a = time * 0.3 + i * 2; o.position.set(x + Math.cos(a) * 5, y + Math.sin(time * 1.3 + i) * 0.8, z + Math.sin(a) * 5); o.rotation.y = -a; }
  } };
}
