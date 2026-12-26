// Kelp Forest scenery: giant kelp up to the surface, the morays and their burrows, marching hermit crabs, swinging kelp
// gates and the nautilus. Colliders live in shared/courses/kelp.js; this only draws.
import * as THREE from 'three';
import { cone, vary, instances, drawProps, solidMesh, vcolMat, paint, merge, mat4, limb, sweepRails, carpet, ink2d } from '../wild-kit.js';
import { Sculpt, wobble } from '../sculpt.js';
import { drawMovers } from '../adventure-decor-kit.js';
import { pale, KERB, drawReef, drawBanks, paintSand, paintShells, paintTee, shoals, lightShafts, bubbles, seahorses } from '../ocean-kit.js';

const LEAF = ['#4f9a3a', '#66b044', '#3f8636', '#86b84a'];

function groundPaint(course) {
  return (ctx, B) => {
    paintSand(ctx, B, '#e6d692', '#cfba74');
    paintShells(ctx, B, 320);
    // Fallen kelp leaves.
    for (let i = 0; i < 150; i++) {
      const x = B.x0 + vary(i, 11) * (B.x1 - B.x0), z = B.z0 + vary(i, 12) * (B.z1 - B.z0), a = vary(i, 13) * 6.3, l = 0.9 + vary(i, 14);
      ctx.save(); ctx.translate(x, z); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(0, 0, l, 0.3, 0, 0, 7); ctx.fillStyle = i % 3 ? '#a3a850' : '#8b9c46'; ctx.fill(); ctx.restore();
    }
    paintTee(ctx, '#d97f2c', '#f7a24f', '#fff1dc');
    // Eel Alley: a warning at the way in, and a dark band where each moray strikes.
    const A = course.alley;
    for (let i = -3; i <= 3; i++) ink2d.poly(ctx, [[i * 2 - 1, A.z0 + 5.4], [i * 2, A.z0 + 5.4], [i * 2 + 1, A.z0 + 3.4], [i * 2, A.z0 + 3.4]], '#d9493a');
    for (const e of course.eels) { ctx.fillStyle = '#c9a55a'; ctx.fillRect(-A.hw - 1, e.z - 1.5, A.hw * 2 + 2, 3); ctx.fillStyle = '#b98f48'; for (let k = 0; k < 9; k++) ctx.fillRect(-A.hw + k * 1.7, e.z - 1.5, 0.35, 3); }
    ink2d.arrows(ctx, course.loop.slice(4, -4), '#5fae6a', { every: 11 });
    // The crabs' two tracks, worn into the sand.
    for (const r of [9.4, 16.4]) ink2d.disc(ctx, course.crabs.x, course.crabs.z, r, '#d2ba72', 2.6);
    ink2d.arrows(ctx, [[-26, course.gateLane.z], [course.run.x + 6, course.gateLane.z]], '#5fae6a', { every: 10 });
    ink2d.arrows(ctx, [[course.run.x, 152], [course.run.x, 118]], '#5fae6a', { every: 9 });
    // Inside the shell: mother-of-pearl, with the ribs of each old chamber.
    const S = course.shell;
    ctx.save(); ctx.beginPath(); ctx.arc(S.x, S.z, S.r0 + 5.5, 0, 7); ctx.clip();
    ctx.fillStyle = '#fff0dc'; ctx.fillRect(S.x - 30, S.z - 30, 60, 47.5);
    for (let k = 0; k < 40; k++) { const a = (k / 40) * Math.PI * 2; ink2d.poly(ctx, Array.from({ length: 9 }, (_, i) => { const r = S.cup + 0.5 + i * 2.4, b = a + i * 0.055; return [S.x + Math.cos(b) * r, Math.min(S.z + 17.4, S.z + Math.sin(b) * r)]; }), k % 2 ? '#ffd9c8' : '#dff0ea', 0.6); }
    ink2d.arrows(ctx, course.whorl, '#e58a5c', { every: 9, size: 1.2, width: 0.45 });
    ink2d.disc(ctx, S.x, S.z, S.cup - 0.6, '#e58a5c'); ink2d.disc(ctx, S.x, S.z, S.cup - 1, '#8fe0c4');
    ctx.restore();
  };
}

/** One giant kelp: a stalk `h` tall with leaves on floats all the way up. r is the stalk's thickness. */
function giantKelp(h, r, seed, first = 0.12, bark = '#7c8a34') {
  const n = 15, pts = Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [Math.sin(u * 5 + seed) * 1.1 * u, u * h - 0.4, Math.cos(u * 4 + seed) * 1.1 * u, r * (1 - u * 0.6)]; });
  const parts = [limb(pts, bark, 6)];
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + seed; parts.push(limb([[0, 0.5, 0, r * 0.7], [Math.cos(a) * r * 2.2, 0.15, Math.sin(a) * r * 2.2, r * 0.4], [Math.cos(a) * r * 3.4, -0.4, Math.sin(a) * r * 3.4, r * 0.2]], '#8a7a3a', 5)); }
  for (let i = Math.ceil(n * first); i <= n; i++) for (let k = 0; k < 3; k++) {
    const a = i * 2.4 + k * 2.09 + seed, [x, y, z] = pts[i], l = 2.2 + vary(i, k + seed) * 1.8, c = Math.cos(a), s = Math.sin(a), w = 0.42;
    // A blade in two bent pieces.
    const g = new THREE.BufferGeometry(), p = (d, up, side) => [x + c * d - s * side, y + up, z + s * d + c * side];
    const A = p(0.3, 0.1, 0), L1 = p(l * 0.45, 0.35, w), R1 = p(l * 0.45, 0.35, -w), L2 = p(l * 0.8, -0.3, w * 0.7), R2 = p(l * 0.8, -0.3, -w * 0.7), E = p(l, -1.1, 0);
    g.setAttribute('position', new THREE.Float32BufferAttribute([A, L1, R1, L1, L2, R1, R1, L2, R2, L2, E, R2].flat(), 3));
    parts.push(paint(g, LEAF[(i + k) % 4]));
    if (k === 0) parts.push(paint(new THREE.IcosahedronGeometry(0.26, 0), '#b9c25a', mat4(x + c * 0.35, y + 0.05, z + s * 0.35)));
  }
  return merge(parts);
}

function urchin(p, i) {
  const r = p.r, parts = [new Sculpt(0.1).ball(0, r * 0.75, 0, r * 0.82, i % 2 ? '#7a3fa8' : '#b0345c').geometry(0.28)];
  for (let k = 0; k < 70; k++) { const y = 1 - (k + 0.5) / 70 * 1.7, a = k * 2.4, q = Math.sqrt(Math.max(0, 1 - y * y)), d = new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)); parts.push(paint(cone(0.09, r * 0.62, 4), i % 2 ? '#c79be8' : '#ff9ab0', mat4(d.x * r * 1.02, r * 0.75 + d.y * r * 1.02, d.z * r * 1.02, e.x, e.y, e.z))); }
  return merge(parts).applyMatrix4(mat4(p.x, p.y, p.z));
}

/** A moray, head at +z, as long as its collider. */
function moray(len) {
  const s = new Sculpt(0.35), h = len / 2, body = '#e0b23c', fin = '#8a4f8f';
  s.limb(Array.from({ length: 9 }, (_, i) => { const u = i / 8; return [Math.sin(u * 7) * 0.24 * (1 - u), 0, -h - 1 + u * (len - 0.6), 0.95 + Math.sin(u * 3) * 0.08]; }), body);
  s.ball(0, 0.25, h - 1.4, 1.15, body, { s: [0.95, 0.95, 1.25] }).limb([[0, 0.45, h - 1.2, 0.75], [0, 0.3, h - 0.1, 0.42]], body).limb([[0, -0.5, h - 1.4, 0.6], [0, -0.85, h - 0.2, 0.32]], body);
  s.carve((q) => q.limb([[0, -0.2, h - 1.3, 0.34], [0, -0.3, h + 0.5, 0.42]], '#a8324a', { k: 0.12 }));
  for (let i = 0; i < 8; i++) s.ball(0, 1.05, -h + i * (len - 2.4) / 7, 0.6, fin, { s: [0.14, 0.75, 1.3], k: 0.15 });
  for (const e of [-1, 1]) s.ball(e * 0.72, 0.85, h - 1, 0.32, '#fffbe8', { k: 0.03 }).ball(e * 0.84, 0.9, h - 0.8, 0.17, '#1b1726', { k: 0.01 });
  const g = new THREE.Group();
  g.add(s.mesh(0.2, { outline: 0.07, tint: (c, x, y, z) => (c.r > 0.6 && c.b < 0.2 && wobble(x, y, z, 1.9) > 0.34 ? '#6b4a1f' : null) }));
  const teeth = [];
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) teeth.push(paint(cone(0.08, 0.34, 5), '#ffffff', mat4(e * (0.42 - i * 0.05), 0.06, h - 0.9 + i * 0.24, Math.PI)), paint(cone(0.07, 0.28, 5), '#ffffff', mat4(e * (0.34 - i * 0.04), -0.55, h - 0.85 + i * 0.2)));
  g.add(solidMesh(teeth));
  return g;
}
function burrows(course) {
  const s = new Sculpt(0.9), x = course.alley.hw + 3;
  for (const e of course.eels) {
    const X = e.side * x, y = 0.4;
    s.ball(X, y + 1, e.z, 3.4, '#7c8a78', { s: [0.8, 1, 1.15] }).ball(X + e.side * 1.6, y + 0.4, e.z + 2.6, 2.3, '#6b7a6c').ball(X + e.side * 1.4, y + 0.7, e.z - 2.7, 2.1, '#8a9884').ball(X + e.side * 3, y + 0.5, e.z, 3, '#6b7a6c').ball(X + e.side * 7, y + 0.6, e.z + 0.6, 3.1, '#7c8a78').ball(X + e.side * 10.6, y, e.z - 0.4, 2.7, '#6b7a6c');
    s.carve((q) => q.limb([[X - e.side * 6, 1.9, e.z, 1.55], [X + e.side * 1.4, 1.9, e.z, 1.35]], '#26322e', { k: 0.3 }));
  }
  return s.mesh(0.4, { bump: (a, b, c) => wobble(a, b, c, 1.6) * 0.14, tint: (c, a, b, d, n) => (c.g > 0.1 && n.y > 0.5 ? (wobble(a, b, d, 1.8) > 0.1 ? '#8fbf5a' : '#e58ab0') : null) });
}

/** A hermit crab walking towards +z, about 2.1 m in every direction. */
function hermit(k) {
  const g = new THREE.Group(), s = new Sculpt(0.25), skin = '#ff7a45', house = ['#5ad1c0', '#ffd166', '#c77dff', '#ff9ab8'][k % 4];
  s.ball(0, 0.35, -0.55, 1.5, house).ball(0, 1.05, -1.15, 1.05, house).ball(0, 1.75, -1.5, 0.66, house).ball(0, 2.25, -1.7, 0.36, house);
  s.ball(0, -0.35, 0.9, 0.95, skin, { s: [1.1, 0.75, 1], k: 0.2 });
  for (const e of [-1, 1]) {
    s.limb([[e * 0.4, 0, 1.2, 0.14], [e * 0.46, 0.75, 1.5, 0.12]], skin, { k: 0.1 }).ball(e * 0.46, 0.95, 1.55, 0.3, '#fffbe8', { k: 0.03 }).ball(e * 0.48, 1, 1.78, 0.16, '#1b1726', { k: 0.01 });
    const b = e > 0 ? 1.25 : 0.95; // one big claw
    s.limb([[e * 0.8, -0.5, 1, 0.26], [e * 1.6, -0.55, 1.4, 0.26]], skin).ball(e * 1.7, -0.4, 1.95, 0.55 * b, skin, { s: [0.8, 0.8, 1.25] });
    s.carve((q) => q.limb([[e * 1.7, -0.3, 2.1, 0.06], [e * 1.7, -0.2, 2.9, 0.26]], '#a83c1c', { k: 0.05 }));
  }
  const swirl = (c, x, y, z) => (z < 0.35 && c.r + c.g + c.b > 0 && y > -0.9 && Math.sin(y * 4.4 + Math.atan2(x, -z - 1) * 1.0) > 0.45 ? pale(house, 0.6) : null);
  g.add(s.mesh(0.16, { outline: 0.06, tint: (c, x, y, z) => (z < 0.2 ? swirl(c, x, y, z) : null) }));
  const legs = [];
  for (let i = 0; i < 6; i++) {
    const e = i % 2 ? 1 : -1, z = 0.9 - Math.floor(i / 2) * 0.6, L = new THREE.Group();
    L.add(solidMesh([limb([[0, 0, 0, 0.17], [e * 0.85, 0.35, 0, 0.15], [e * 1.35, -1.05, 0, 0.06]], '#e8622f', 6)]));
    L.position.set(e * 0.75, -0.6, z);
    g.add(L); legs.push(L);
  }
  return { g, legs };
}
function crabRock(course) {
  const C = course.crabs, s = new Sculpt(1.2);
  s.ball(C.x, 1, C.z, 4.6, '#7c8a78', { s: [1, 0.95, 1] }).ball(C.x + 1.2, 4.2, C.z - 0.6, 2.7, '#8a9884').ball(C.x - 2, 2.6, C.z + 1.4, 2.4, '#6b7a6c').ball(C.x + 0.6, 6.4, C.z, 1.5, '#94a28c');
  return s.mesh(0.42, { bump: (x, y, z) => wobble(x, y, z, 1.4) * 0.16, tint: (c, x, y, z, n) => (n.y > 0.55 ? (wobble(x, y, z, 1.6) > 0 ? '#8fbf5a' : '#e58ab0') : null) });
}

/** One leaf of a kelp gate, hinged at the origin and reaching along +z. */
function gateLeaf() {
  const parts = [limb([[0, 1.5, 0, 0.3], [0, 1.75, 3.6, 0.24], [0, 1.5, 7.3, 0.16]], '#7c8a34', 7), limb([[0, -1.3, 0, 0.24], [0, -1.35, 4, 0.2], [0, -1.1, 7.2, 0.14]], '#7c8a34', 6)];
  for (let i = 0; i < 15; i++) {
    const z = 0.4 + i * 0.47, x = (i % 2 ? 1 : -1) * 0.12, g = new THREE.PlaneGeometry(0.62, 3.1, 2, 5), p = g.attributes.position;
    for (let v = 0; v < p.count; v++) { const y = p.getY(v), u = 0.5 - y / 3.1; p.setXYZ(v, x + Math.sin(u * 7 + i) * 0.14, y + 0.05, z + p.getX(v) * (1 - 0.75 * Math.abs(u - 0.35))); }
    parts.push(paint(g, LEAF[i % 4]));
  }
  for (const z of [1.2, 3.4, 5.6]) parts.push(paint(new THREE.SphereGeometry(0.34, 10, 8), '#c9d060', mat4(0, 1.95, z)));
  return solidMesh(parts);
}

/** The living end of the nautilus, beside the way in: a hood, an eye and a beard of tentacles. */
function nautilusHead(course) {
  const S = course.shell, X = S.x - S.r0 + 12, Z = S.z + 22, s = new Sculpt(0.8);
  s.ball(X, 2.6, Z, 4, '#ff9d7a', { s: [1.15, 0.9, 1] }).ball(X + 1, 4.8, Z - 2, 3.6, '#e06b4c', { s: [1.25, 0.6, 1.1] });
  s.ball(X - 1.8, 3.4, Z + 3, 1.35, '#fffbe8', { k: 0.1 }).ball(X - 1.9, 3.5, Z + 4.05, 0.6, '#1b1726', { k: 0.02 });
  const g = new THREE.Group();
  g.add(s.mesh(0.34, { outline: 0.09, tint: (c, x, y, z) => (y > 4.6 && wobble(x, y, z, 1.2) > 0.3 ? '#ffd2b8' : null) }));
  const arms = Array.from({ length: 13 }, (_, i) => {
    const a = new THREE.Group(), u = i / 12, yaw = -0.9 + u * 2.2, l = 4 + vary(i, 2) * 2.4;
    a.add(solidMesh([limb([[0, 0, 0, 0.46], [0, 0.35, l * 0.4, 0.38], [0, -0.1, l * 0.75, 0.27], [0, 0.4, l, 0.12]], i % 2 ? '#ffb39a' : '#ff8f6b', 7)]));
    a.position.set(X + 0.4 + (u - 0.5) * 4, 0.9 + (i % 3) * 0.75, Z + 2.6);
    a.rotation.y = yaw; g.add(a);
    return a;
  });
  return { g, update(t) { arms.forEach((a, i) => { a.rotation.x = Math.sin(t * 1.3 + i * 0.9) * 0.16; a.rotation.y = -0.9 + (i / 12) * 2.2 + Math.sin(t * 0.9 + i) * 0.12; }); } };
}

function seaLion() {
  const s = new Sculpt(0.7), c = '#8a5a3c';
  s.limb([[0, 0.5, 3.6, 0.85], [0, 0.1, 2, 1.15], [0, 0, 0, 1.6], [0, 0, -2.4, 1], [0, 0, -4, 0.4]], c).ball(0, 0.7, 4.2, 0.95, c).ball(0, 0.45, 5, 0.52, '#b98560');
  for (const e of [-1, 1]) s.ball(e * 2, -0.4, 1, 1.7, c, { s: [1, 0.14, 0.5], rot: [0, e * 0.6, e * -0.3], k: 0.3 }).ball(e * 0.7, 0, -4.8, 0.95, c, { s: [0.45, 0.14, 1], rot: [0, e * -0.4, 0], k: 0.3 }).ball(e * 0.6, 1.05, 4.75, 0.17, '#1b1726', { k: 0.01 });
  s.ball(0, 0.62, 5.48, 0.2, '#1b1726', { k: 0.02 });
  return s.mesh(0.3, { outline: 0.07, tint: (k, x, y) => (y < -0.6 ? '#b98560' : null) });
}

export default function build(course, theme) {
  const group = new THREE.Group(), soft = vcolMat({ side: THREE.DoubleSide });
  group.add(carpet(course, theme, groundPaint(course), { edge: 0.62 }));
  // Walls of mossy stones, a bank of driftwood, and the shell's own striped wall.
  const MOSS = ['#7fae52', '#d99a4e', '#8fbf5a', '#c9b26a', '#6f9a5c'];
  group.add(sweepRails(course, 'bumperwall', KERB, (i, a) => (i === 0 || i === 9 ? (Math.floor(a / 1.3) % 2 ? '#6f7f6a' : '#64735f') : MOSS[Math.floor(vary(Math.floor(a / 1.9), 3) * 5)])));
  group.add(drawBanks(course, 'driftbank', ['#c79a63', '#b88950', '#d3a870', '#ad7d48'], '#e6c48c', '#94683c'));
  group.add(sweepRails(course, 'nautilus', [[-0.45, -4], [-0.55, -0.5], [-0.3, 0.05], [0.1, 0.18], [0.55, -0.1], [0.9, -0.9], [1, -4]], (i, a) => { const k = Math.sin(a * 0.85) > 0.35; return i === 0 ? (k ? '#f0a27a' : '#fff0dc') : k ? '#c4552f' : '#fff3e2'; }));

  const has = (kind) => course.props.filter((p) => p.kind === kind);
  group.add(drawProps(course, 'giantkelp', [giantKelp(30, 0.42, 0), giantKelp(36, 0.5, 2.3), giantKelp(26, 0.38, 4.1)], soft, { shadow: false }));
  // The stalks in play are bare at the bottom, so that you can see past them.
  const stalk = giantKelp(28, 1.05, 1.1, 0.4, '#b9c04e');
  group.add(instances(has('stalk'), stalk, soft, (p) => ({ x: p.x, y: p.y, z: p.z, rot: p.v * 1.7 })));
  group.add(solidMesh(has('urchin').map(urchin)));
  group.add(drawReef(course), burrows(course), crabRock(course));

  // Posts for the gates.
  const posts = [];
  for (const m of course.movers.filter((q) => q.id === 'kelpgate')) posts.push(giantKelp(24, 0.8, m.x, 0.35, '#b9c04e').applyMatrix4(mat4(m.x, m.y - 1.9, m.z)));
  group.add(solidMesh(posts, soft));

  const crabs = [];
  const pose = drawMovers(course, group, {
    eel: (m) => { const o = new THREE.Group(), e = moray(course.eel.len); e.rotation.y = -m.side * Math.PI / 2; o.add(e); return o; },
    crabs: () => {
      const o = new THREE.Group();
      course.march.forEach((c, i) => { const h = hermit(i); h.g.position.set(c.x, 0, c.z); h.g.rotation.y = Math.atan2(c.z, -c.x); o.add(h.g); crabs.push(h); });
      return o;
    },
    kelpgate: gateLeaf,
  });
  const head = nautilusHead(course);
  group.add(head.g);

  const horses = seahorses([[14.5, 0.6, 22, -2.2, 1.1], [-15, 0.6, 16, 2.4, 1], [-16, 0.8, 38, 1.8, 1.2], [-40, 3, 152, 0.3, 1.1], [-58, 3, 180, 3, 1.2]], [['#ffc145', '#ff7b2e'], ['#ff8fb1', '#c74f86'], ['#7ad9c4', '#2f8f8a']]);
  const fish = shoals([
    { c: [0, 11, 70], r: 26, n: 22, sp: 0.18, col: ['#ff7b1f', '#ff9e3d', '#ff5a1f'] }, { c: [-50, 15, 130], r: 30, n: 34, sp: -0.2, col: ['#cfe3e6', '#7fa6b0', '#a9c6cc'], s: 0.9 },
    { c: [40, 13, 120], r: 20, n: 20, sp: 0.24, col: ['#ffe14d', '#4a6fd0', '#ffb703'] },
  ]);
  const shafts = lightShafts({ x0: -140, x1: 80, z0: -30, z1: 210 }, 20, 0xf4ffb0, 1.25), fizz = bubbles([-150, 90, -4, 34, -30, 220]);
  const lions = [seaLion(), seaLion()];
  lions[1].scale.setScalar(0.75);
  group.add(horses.group, fish.group, shafts.group, fizz.pts, ...lions);

  return {
    group,
    update(t, tick) {
      pose(t, tick);
      crabs.forEach((c, i) => { c.g.position.y = Math.abs(Math.sin(t * 7 + i)) * 0.12; c.legs.forEach((l, k) => { l.rotation.y = Math.sin(t * 9 + k * 2.1 + i) * 0.35; }); });
      head.update(t); horses.update(t); fish.update(t); shafts.update(t); fizz.update(t);
      lions.forEach((m, i) => {
        const a = t * (0.22 + i * 0.05) + i * 2, at = (b) => new THREE.Vector3(-25 + Math.cos(b) * (58 - i * 20), 17 + Math.sin(b * 2 + i) * 4, 110 + Math.sin(b) * (70 - i * 18));
        m.position.copy(at(a)); m.lookAt(at(a + 0.05)); m.rotateZ(Math.sin(t * 0.8 + i) * 0.4);
      });
    },
  };
}
