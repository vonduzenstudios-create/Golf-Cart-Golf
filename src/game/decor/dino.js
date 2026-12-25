// Dinosaur Valley scenery: the longneck you drive over, the T. rex, the walking brachiosaur, the ankylosaur, the
// ribcage and skull, eggs, the hollow log, tar, log walls, the nest and pterosaurs. Colliders live in
// shared/courses/dino.js; this only draws.
import * as THREE from 'three';
import { cyl, cone, box, vary, instances, drawDecks, drawProps, solidMesh, vcolMat, paint, merge, mat4, limb, sweepRails, carpet, ink2d } from '../wild-kit.js';
import { Sculpt, inked, wobble, glaze, skin } from '../sculpt.js';
import { drawMovers } from '../adventure-decor-kit.js';

const BONE = '#f1e8d2', BONE2 = '#d9cdb0', HIDE = '#5fa8a0', HIDE2 = '#458984', REX = '#e57a50', REX2 = '#b94e35', BELLY = '#f3cf94';
const BRACH = '#8a7fc4', BRACH2 = '#6a5fa6', ANK = '#a9803f', ANK2 = '#7d5b2e';
const ball = (r) => new THREE.SphereGeometry(r, 16, 12);
/** Eyes for a creature: white, pupil and a glint, looking along dir. */
const eye = (x, y, z, r, dx, dy, dz, white = '#fff8dc') => [glaze(ball(r), white, mat4(x, y, z)), glaze(ball(r * 0.55), '#1f1a24', mat4(x + dx * r * 0.62, y + dy * r * 0.62, z + dz * r * 0.62)), glaze(ball(r * 0.16), '#ffffff', mat4(x + dx * r * 1.05, y + r * 0.3 + dy * r, z + dz * r * 1.05))];

function groundPaint(course) {
  const N = course.nest;
  return (ctx, B) => {
    ctx.fillStyle = '#8fc24a'; ctx.fillRect(B.x0, B.z0, B.x1 - B.x0, B.z1 - B.z0);
    // Mown stripes, then tufts.
    for (let z = B.z0, i = 0; z < B.z1; z += 9, i++) if (i % 2) { ctx.fillStyle = '#9acb55'; ctx.fillRect(B.x0, z, B.x1 - B.x0, 9); }
    for (let i = 0; i < 2600; i++) { const x = B.x0 + vary(i, 1) * (B.x1 - B.x0), z = B.z0 + vary(i, 2) * (B.z1 - B.z0); ink2d.poly(ctx, [[x - 0.22, z + 0.3], [x, z - 0.2], [x + 0.22, z + 0.3]], i % 2 ? '#7fb03f' : '#a9d766', 0.12); }
    ctx.fillStyle = '#9c5527'; ctx.fillRect(-9.6, -13, 19.2, 20);
    ctx.fillStyle = '#c9793f'; ctx.fillRect(-9, -12.4, 18, 18.8);
    ctx.fillStyle = '#ffe3b0'; ctx.fillRect(-9, -0.25, 18, 0.5);
    // Long grass under the longneck.
    ctx.fillStyle = '#4d9440'; ctx.fillRect(-15.6, 127, 31.2, 74);
    for (let i = 0; i < 1500; i++) { const x = -15.6 + vary(i, 7) * 31.2, z = 127 + vary(i, 8) * 74; ink2d.poly(ctx, [[x, z], [x + (vary(i, 9) - 0.5) * 0.8, z - 0.9]], i % 2 ? '#3f8236' : '#63ad4e', 0.16); }
    // Its back: hide, darker patches and a pale line of scutes down the middle to aim along.
    const back = course.back, edge = [];
    for (let z = back.z0; z <= back.z1; z += 2) edge.push([back.halfAt(z) + 0.3, z]);
    ink2d.poly(ctx, [...edge, ...edge.map(([x, z]) => [-x, z]).reverse()], HIDE);
    for (let i = 0; i < 70; i++) { const z = back.z0 + 3 + vary(i, 3) * 74, x = (vary(i, 4) - 0.5) * 1.7 * back.halfAt(z); ctx.beginPath(); ctx.ellipse(x, z, 0.5 + vary(i) * 0.8, 0.4 + vary(i, 6) * 0.6, i, 0, 7); ctx.fillStyle = i % 3 ? '#4f9790' : '#74b9ae'; ctx.fill(); }
    for (let z = back.z0 + 4; z < back.z1 - 2; z += 2.6) { ctx.beginPath(); ctx.ellipse(0, z, 0.5, 0.85, 0, 0, 7); ctx.fillStyle = '#f2c98a'; ctx.fill(); }
    // The trail: trodden earth with three-toed footprints.
    const dirt = (pts, w) => { ink2d.poly(ctx, pts, '#a97c4a', w + 1.2); ink2d.poly(ctx, pts, '#c69a62', w); };
    dirt(course.trail.slice(2, -2), 12.6);
    const print = (x, z, a, s, c) => { ctx.save(); ctx.translate(x, z); ctx.rotate(-a); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, 0, 0.75 * s, 0.9 * s, 0, 0, 7); ctx.fill(); for (const e of [-1, 0, 1]) { ctx.save(); ctx.rotate(-e * 0.5); ctx.beginPath(); ctx.ellipse(0, 1.5 * s, 0.32 * s, 0.85 * s, 0, 0, 7); ctx.fill(); ctx.restore(); } ctx.restore(); };
    course.trail.forEach((p, i, a) => { if (i % 2 || i < 4 || i > a.length - 5) return; const q = a[i + 1], h = Math.atan2(q[0] - p[0], q[1] - p[1]), s = i % 4 ? 2.6 : -2.6; print(p[0] + Math.cos(h) * s, p[1] - Math.sin(h) * s, h, 1.15, '#a4774a'); });
    for (let i = 0; i < 7; i++) print(-14 - i * 8.4, course.brachio.z + (i % 2 ? 6.8 : -6.8), -Math.PI / 2, 1.5, '#7aa83e');
    // The egg slope, sandy, with the three ways on marked: a log, a longneck, a footprint.
    const S = ctx.createLinearGradient(0, 58, 0, 106); S.addColorStop(0, 'rgba(226,190,120,0)'); S.addColorStop(0.2, '#e2be78'); S.addColorStop(0.85, '#e2be78'); S.addColorStop(1, 'rgba(226,190,120,0)');
    ctx.fillStyle = S; ctx.fillRect(-16, 58, 32, 48);
    ink2d.arrows(ctx, [[-10.4, 101], [-10.4, 115]], '#ffb02e', { every: 4.5, size: 1.5 });
    ink2d.arrows(ctx, [[0, 100], [0, 108]], '#3f8f88', { every: 4.5, size: 1.5 });
    ink2d.arrows(ctx, [[10.4, 101], [10.4, 118]], '#fff3cf', { every: 4.5, size: 1.5 });
    ink2d.arrows(ctx, [[-12, 232], [-24, 232]], '#fff3cf', { every: 6 });
    ink2d.arrows(ctx, [[N.x, 180], [N.x, 150]], '#fff3cf', { every: 7 });
    // Tar: black pools with a shine, and the river with its log.
    const tar = (E) => { for (const [k, c] of [[1.12, '#6b4f33'], [0.96, '#1f1a22']]) { ctx.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; ctx.lineTo(E.x + Math.cos(a) * E.rx * k * (1 + Math.sin(a * 3) * 0.05), E.z + Math.sin(a) * E.rz * k * (1 + Math.cos(a * 4) * 0.05)); } ctx.fillStyle = c; ctx.fill(); } ctx.beginPath(); ctx.ellipse(E.x + E.rx * 0.3, E.z + E.rz * 0.35, E.rx * 0.3, E.rz * 0.13, 0.5, 0, 7); ctx.fillStyle = '#5a5068'; ctx.fill(); };
    course.pits.forEach(tar);
    const R = course.river;
    for (const [m, c] of [[0.9, '#6b4f33'], [0, '#1f1a22']]) { ctx.beginPath(); for (let x = N.x - 11.5; x <= N.x + 11.5; x += 0.7) ctx.lineTo(x, R.z0 - m + Math.sin(x * 1.1) * 0.35); for (let x = N.x + 11.5; x >= N.x - 11.5; x -= 0.7) ctx.lineTo(x, R.z1 + m + Math.cos(x * 0.9) * 0.35); ctx.fillStyle = c; ctx.fill(); }
    for (let i = 0; i < 16; i++) { ctx.beginPath(); ctx.ellipse(N.x - 10 + vary(i, 3) * 20, R.z0 + 2 + vary(i, 4) * 18, 0.7 + vary(i) * 1.3, 0.24, 0, 0, 7); ctx.fillStyle = '#4c4358'; ctx.fill(); }
    ctx.fillStyle = '#5f4028'; ctx.fillRect(R.log - R.logW - 0.4, R.z0 - 2.4, R.logW * 2 + 0.8, R.z1 - R.z0 + 4.8);
    for (let x = R.log - R.logW, i = 0; x < R.log + R.logW - 0.1; x += 0.65, i++) { ctx.fillStyle = ['#a0713f', '#8c6136', '#b07f4a'][i % 3]; ctx.fillRect(x, R.z0 - 2, 0.56, R.z1 - R.z0 + 4); }
    // The nest: woven rings of straw.
    for (let r = N.r + 1, i = 0; r > 0; r -= 1.3, i++) ink2d.disc(ctx, N.x, N.z, r, ['#d9b56a', '#cfa757', '#e2c27c'][i % 3]);
    for (let i = 0; i < 900; i++) { const a = vary(i, 1) * 6.283, r = Math.sqrt(vary(i, 2)) * N.r, d = a + 1.57 + (vary(i, 3) - 0.5) * 0.7, x = N.x + Math.cos(a) * r, z = N.z + Math.sin(a) * r; ink2d.poly(ctx, [[x, z], [x + Math.cos(d) * 1.7, z + Math.sin(d) * 1.7]], ['#b98d42', '#f0d494', '#a87c38'][i % 3], 0.13); }
  };
}

// ---- the longneck lying down to graze: the ground makes its back, this wraps the rest of it round that
function longneck(course) {
  const B = course.back, parts = [], rings = [];
  for (let z = B.z0 - 2; z <= B.z1 + 1; z += 1.4) {
    const t = Math.max(0.05, B.topAt(z)), w = B.halfAt(z), f = t / B.top;
    rings.push([[0.35, 0.02], [0, 0.04], [-0.5, 0], [-1.3, -0.14], [-2, -0.34], [-2.35, -0.58], [-2.1, -0.84], [-1.2, -1.15]].map(([u, y]) => [-w + u * (0.5 + f * 0.7), t + (y < -0.1 ? y * (t + 0.6) : y), z]));
  }
  const hide = (x, y, z) => (wobble(x * 1.2, y * 1.2, z, 0.75) > 0.42 ? HIDE2 : y < 1.4 ? '#9ad3c3' : HIDE);
  parts.push(skin(rings, hide), skin(rings.map((r) => r.map(([x, y, z]) => [-x, y, z]).reverse()), hide));
  const s = new Sculpt(1.1);
  for (const p of course.props.filter((q) => q.kind === 'dinofoot')) {
    const e = Math.sign(p.x);
    s.limb([[p.x - e * 3, 4.6, p.z, 2.7], [p.x - e * 0.7, 3.4, p.z, 2.1], [p.x, 1, p.z, 1.7], [p.x, 0.3, p.z - 0.2, 1.95]], HIDE);
    for (let i = -1; i <= 1; i++) s.ball(p.x + i * 0.95, 0.35, p.z - 1.9, 0.5, BONE, { k: 0.12, s: [1, 0.9, 0.8] });
  }
  // The tail's tip curls round clear of the way on; the head lies in the grass to one side of its own neck.
  s.limb([[-3.4, 0.6, 126, 1.4], [-7, 0.5, 123.6, 1], [-10.4, 0.4, 125, 0.65], [-12.4, 0.5, 128.4, 0.35], [-11.6, 0.9, 131.4, 0.14]], HIDE);
  parts.push(s.geometry(0.36, { tint: (c, x, y, z) => (c.r < 0.6 && wobble(x, y, z, 0.75) > 0.42 ? HIDE2 : null) }));
  const g = new THREE.Group(), body = solidMesh(parts, vcolMat({ side: THREE.DoubleSide }));
  g.add(body);
  const h = new Sculpt(0.8);
  h.ball(0, 1.6, 0, 2, HIDE, { s: [0.95, 0.85, 1.1] }).ball(0, 1.1, 2.2, 1.5, HIDE, { s: [1.05, 0.72, 1.2] }).ball(0, 0.55, 2.3, 1.3, '#9ad3c3', { s: [1, 0.5, 1.2], k: 0.3 }).limb([[4.6, 1.2, -5, 1.9], [2, 1.5, -2.6, 1.7], [0, 1.5, 0, 1.6]], HIDE);
  for (const e of [-1, 1]) h.ball(e * 1.25, 2.9, 0.1, 0.85, HIDE2, { k: 0.4 }).ball(e * 0.55, 1.75, 3.6, 0.32, HIDE2, { k: 0.2 });
  const head = h.mesh(0.26, { tint: (c, x, y, z) => (y > 1.6 && wobble(x, y, z, 1.1) > 0.5 ? HIDE2 : null), outline: 0.08 });
  head.add(solidMesh([-1, 1].flatMap((e) => eye(e * 1.5, 3.05, 0.5, 0.56, e * 0.7, 0.2, 0.6)).concat([-1, 1].map((e) => paint(cone(0.12, 1.3, 5), '#6fb84a', mat4(e * 0.7, 0.75, 3.7, 1.3, 0, e * 0.6))))));
  head.position.set(-9.6, 0, 199.5); head.rotation.y = -0.5;
  g.add(head);
  return g;
}

function ribcage(course) {
  const R = course.ribs, w = R.hw, y = course.startY, s = new Sculpt(0.3), half = [];
  for (const e of [-1, 1]) half.push([[e * (w - 0.7), -0.7, 0, 0.26], [e * (w - 0.05), 1.6, 0, 0.42], [e * (w + 0.35), 4.4, 0, 0.5], [e * (w - 0.5), 7, 0, 0.5], [e * (w - 2.6), 8.9, 0, 0.48], [e * 1.4, 9.7, 0, 0.55]]);
  half.forEach((p) => s.limb(p, BONE));
  s.ball(0, 9.6, 0, 1.15, BONE, { s: [1.05, 0.85, 1.25], k: 0.6 }).limb([[0, 10, 0, 0.6], [0, 12, -0.7, 0.24]], BONE).limb([[-1.9, 10, 0, 0.3], [1.9, 10, 0, 0.3]], BONE, { k: 0.5 });
  const crack = (c, x, py, z) => (wobble(x, py, z, 1.5) > 0.6 ? BONE2 : null), geo = s.geometry(0.22, { tint: crack });
  const g = new THREE.Group(), at = Array.from({ length: R.n }, (_, i) => ({ x: 0, y, z: R.z0 + i * R.gap }));
  g.add(instances(at, geo, vcolMat(), (p) => p));
  // Neck bones reach on to a great skull resting on the bank.
  const z1 = R.z0 + (R.n - 1) * R.gap, k = new Sculpt(0.35);
  for (const [x, py, z] of [[2, 9.6, z1 + 3], [4.8, 9.4, z1 + 5.8], [8, 8.4, z1 + 8.2], [11.2, 6.6, z1 + 9.8], [14, 4.6, z1 + 10.6]]) k.ball(x, y + py, z, 0.95, BONE).limb([[x, y + py, z, 0.4], [x, y + py + 1.8, z, 0.16]], BONE);
  g.add(k.mesh(0.24, { tint: crack, outline: 0.06 }));
  const q = new Sculpt(0.6);
  q.ball(0, 3, -0.6, 2.7, BONE, { s: [1, 0.95, 1.15] }).box(0, 2.5, 3, [1.7, 1.25, 2.7], BONE, { r: 0.8 }).box(0, 0.1, 2.5, [1.6, 0.5, 2.9], BONE2, { r: 0.4, rot: [0.18, 0, 0], k: 0.3 }).limb([[-1.6, 1.6, -1, 0.5], [-1.7, 0.2, -0.2, 0.4]], BONE).limb([[1.6, 1.6, -1, 0.5], [1.7, 0.2, -0.2, 0.4]], BONE);
  for (const e of [-1, 1]) { q.limb([[e * 1.4, 4.6, 1.2, 0.35], [e * 2.2, 4.5, -0.6, 0.4]], BONE); q.carve((c) => c.ball(e * 2.1, 3.5, 0.6, 1, '#3a2f3a', { k: 0.2 }).ball(e * 0.75, 3.2, 5.5, 0.42, '#3a2f3a', { k: 0.12 }).ball(e * 1.9, 2.4, 2.6, 0.7, '#3a2f3a', { k: 0.2, s: [1, 0.7, 1.4] })); }
  const parts = [q.geometry(0.26, { tint: crack })];
  for (let i = 0; i < 7; i++) for (const e of [-1, 1]) { const f = i < 6 ? 1 : 0; parts.push(paint(cone(0.26, 1.2 - (i % 2) * 0.3, 6), '#fffaf0', mat4(e * (1.45 - (1 - f) * 0.8), 1, 0.9 + i * 0.75, Math.PI)), paint(cone(0.22, 0.8, 6), '#fffaf0', mat4(e * 1.35, 1, 1.2 + i * 0.7))); }
  const skull = inked(merge(parts), 0.08);
  skull.position.set(18, course.heightAt(18, z1 + 12) - 0.2, z1 + 12); skull.rotation.y = -2.5; skull.scale.setScalar(1.5);
  g.add(skull);
  return g;
}

// ---- T. rex: drawn facing +x with its tail to -x, over the lane
function rexBody() {
  const s = new Sculpt(1.4), hip = 3.4;
  s.limb([[-0.6, hip, 0, 1.4], [1.6, 5.4, 0, 2.5], [4.6, 7.4, 0, 3.1], [7.4, 9.6, 0, 2.7], [9, 12, 0, 1.9], [9.8, 13.6, 0, 1.7]], REX);
  for (const e of [-1, 1]) {
    s.limb([[2.4, 6, e * 2, 2.1], [4, 3.6, e * 2.9, 1.4], [2.6, 1.9, e * 3, 0.85], [2.9, 0.7, e * 3, 0.8]], REX);
    s.ball(3.8, 0.4, e * 3, 1.1, REX, { s: [1.5, 0.5, 1], k: 0.6 });
    for (let i = -1; i <= 1; i++) s.limb([[4.4, 0.4, e * 3 + i * 0.6, 0.42], [5.6, 0.3, e * 3 + i * 0.95, 0.36]], REX, { k: 0.3 }).limb([[5.7, 0.4, e * 3 + i * 0.95, 0.24], [6.4, 0.12, e * 3 + i, 0.07]], BONE, { k: 0.05 });
    s.limb([[8.4, 9, e * 1.9, 0.55], [9.6, 7.9, e * 2.3, 0.4], [10.6, 8.4, e * 2.1, 0.28]], REX, { k: 0.4 }); // silly little arms
    for (const f of [-0.16, 0.16]) s.limb([[10.6, 8.4, e * 2.1 + f, 0.16], [11.1, 8.2, e * 2.1 + f * 2, 0.05]], BONE, { k: 0.05 });
  }
  for (let i = 0; i < 9; i++) { const u = i / 8; s.limb([[-0.2 + u * 8.2, 4.8 + u * 7.4 + Math.sin(u * 3) * 1.2, 0, 0.5], [-1 + u * 8, 6.2 + u * 7.6 + Math.sin(u * 3) * 1.2, 0, 0.1]], REX2, { k: 0.3 }); }
  return s.geometry(0.34, { tint: (c, x, y, z, n) => (c.b > 0.55 ? null : (n.y < -0.25 || n.x > 0.72 && y > 5) && Math.abs(z) < 2.4 && y > 3 ? BELLY : n.y > -0.2 && Math.sin(x * 1.5 + y * 0.9 + wobble(x, y, z, 1) * 1.2) > 0.55 ? REX2 : null) });
}
function rexHead() {
  const s = new Sculpt(0.7);
  s.ball(-0.4, 1.4, 0, 2.2, REX, { s: [1.05, 1, 0.95] }).box(2.7, 1.35, 0, [2.6, 1.15, 1.4], REX, { r: 0.9 }).ball(4.7, 1.8, 0, 1, REX, { s: [0.9, 0.7, 1.2] });
  for (const e of [-1, 1]) s.limb([[-0.3, 3, e * 1.2, 0.5], [1.9, 2.9, e * 1.25, 0.34]], REX2, { k: 0.4 }).ball(5.3, 2.2, e * 0.55, 0.3, REX2, { k: 0.2 }).ball(-0.2, 0.6, e * 1.6, 1, REX, { k: 0.6 });
  const parts = [s.geometry(0.24, { tint: (c, x, y, z) => (y > 1 && Math.sin(x * 2.4) > 0.72 ? REX2 : null) })];
  for (const e of [-1, 1]) parts.push(...eye(0.9, 2.55, e * 1.5, 0.56, 0.55, 0, e * 0.8, '#ffe98a'), ...Array.from({ length: 7 }, (_, i) => paint(cone(0.22, 0.95 - (i % 2) * 0.25, 6), '#fffaf0', mat4(1 + i * 0.68, 0.05, e * (1.22 - (i > 5 ? 0.4 : 0)), Math.PI))));
  const head = new THREE.Group(), jaw = new THREE.Group();
  head.add(inked(merge(parts), 0.08));
  const j = new Sculpt(0.4).box(2.4, -0.35, 0, [2.6, 0.45, 1.2], REX2, { r: 0.4 }).ball(0, -0.2, 0, 1, REX2, { s: [1, 0.7, 1.5] }).box(2.2, 0.1, 0, [2, 0.18, 0.7], '#ff8fa0', { r: 0.15, k: 0.1 });
  jaw.add(inked(merge([j.geometry(0.2), ...[-1, 1].flatMap((e) => Array.from({ length: 6 }, (_, i) => paint(cone(0.17, 0.62, 6), '#fffaf0', mat4(1.3 + i * 0.68, 0.25, e * 1.02))))]), 0.07));
  jaw.position.set(-0.2, -0.3, 0);
  head.add(jaw);
  return { head, jaw };
}
function rexTail(L) {
  const s = new Sculpt(0.6);
  s.limb([[-1.4, 0.1, 0, 1.6], [L * 0.2, 0, 0, 1.35], [L * 0.5, 0, 0, 1.08], [L * 0.8, 0, 0, 0.84], [L, 0.05, 0, 0.55], [L + 0.7, 0.2, 0, 0.16]], REX);
  for (let i = 0; i < 12; i++) s.limb([[0.6 + i * L * 0.075, 1.05 - i * 0.05, 0, 0.4 - i * 0.015], [1.4 + i * L * 0.075, 2.1 - i * 0.09, 0, 0.08]], REX2, { k: 0.2 });
  return s.mesh(0.26, { tint: (c, x, y, z, n) => (n.y < -0.4 ? BELLY : Math.sin(x * 1.7 + wobble(x, y, z, 1)) > 0.5 ? REX2 : null), outline: 0.08 });
}

// ---- the brachiosaur, standing right across the lane with its body along z
function brachio(course) {
  const H = course.brachio.hip, s = new Sculpt(2);
  s.ball(0, H + 3.2, 0, 7, BRACH, { s: [1.02, 0.82, 1.55] });
  const neck = Array.from({ length: 9 }, (_, i) => { const u = i / 8; return [Math.sin(u * 2.4) * 2.4, H + 4 + u * 21 - Math.sin(u * 3.14) * 2.6, -8.5 - Math.sin(u * 1.7) * 8.5, 3.5 - u * 2.2]; });
  s.limb(neck, BRACH);
  s.limb(Array.from({ length: 9 }, (_, i) => { const u = i / 8; return [Math.sin(u * 4) * 2.4, H + 3.4 - u * u * 12.4, 9 + u * 21, 3.2 * (1 - u) + 0.2]; }), BRACH);
  const body = s.geometry(0.5, { tint: (c, x, y, z, n) => (n.y < -0.35 ? '#d8cdf2' : n.y > 0.1 && wobble(x, y, z, 0.62) > 0.4 ? BRACH2 : null) });
  const g = new THREE.Group();
  g.add(inked(body, 0.12));
  const [hx, hy, hz] = neck.at(-1), h = new Sculpt(0.6);
  h.ball(0, 0.4, 0, 2, BRACH, { s: [0.9, 0.95, 1.1] }).ball(0, -0.3, -2.3, 1.5, BRACH, { s: [1.1, 0.62, 1.15] }).ball(0, 2, -0.3, 1, BRACH2, { s: [0.6, 1, 1.1] }).ball(0, -0.95, -2, 1.2, '#d8cdf2', { s: [1, 0.45, 1.15], k: 0.3 });
  const head = new THREE.Group();
  head.add(inked(merge([h.geometry(0.25), ...[-1, 1].flatMap((e) => [...eye(e * 1.45, 1, -0.8, 0.5, e * 0.75, 0, -0.6), glaze(ball(0.2), BRACH2, mat4(e * 0.5, 0.3, -3.6))]), limb([[0, -0.6, -3.4, 0.09], [2, -1.1, -4, 0.07]], '#5a8a3a', 5), paint(ball(0.7), '#6fb84a', mat4(2.4, -1.2, -4.1, 0, 0.6, 0.5, 1.2, 0.18, 0.7))]), 0.08));
  head.position.set(hx, hy, hz);
  g.add(head);
  g.position.set(course.brachio.x, 0, course.brachio.z);
  return { g, head };
}
function brachioLeg(course) {
  const H = course.brachio.hip, s = new Sculpt(0.7);
  s.limb([[0, 1.4, 0, 2.7], [0, -3, 0, 2], [0, -H * 0.55, 0.15, 1.55], [0, -H + 1.7, 0, 1.6], [0, -H + 1, 0, 1.85]], BRACH);
  for (let i = -1; i <= 1; i++) s.ball(i * 0.95, -H + 0.75, -1.6, 0.52, BONE, { k: 0.12, s: [1, 0.95, 0.75] });
  return s.mesh(0.34, { tint: (c, x, y, z) => (c.g < 0.45 && wobble(x + 9, y, z, 0.8) > 0.45 ? BRACH2 : null), outline: 0.09 });
}

// ---- the ankylosaur beside the last lane, facing +x, club to -x
function ankylosaur() {
  const s = new Sculpt(0.9);
  s.ball(5.6, 3, 0, 4, ANK, { s: [1.5, 0.72, 1.12] }).ball(12.2, 2.5, 0, 1.9, ANK, { s: [1.25, 0.85, 1.1] }).ball(13.8, 2, 0, 1.2, '#c79a54', { s: [1, 0.8, 1.1] });
  for (const [x, e] of [[2.6, -1], [2.6, 1], [8.8, -1], [8.8, 1]]) s.limb([[x, 2.4, e * 3, 1.3], [x + 0.2, 0.7, e * 3.6, 0.95]], '#c79a54').ball(x + 0.6, 0.35, e * 3.7, 0.95, '#c79a54', { s: [1.2, 0.5, 1] });
  const parts = [s.geometry(0.32, { tint: (c, x, y, z, n) => (n.y < 0.05 && x < 11 ? '#d9b878' : wobble(x, y, z, 1.4) > 0.5 ? ANK2 : null) })];
  // Rows of armour plates, and spikes along the flanks.
  for (let i = 0; i < 7; i++) for (let k = -2; k <= 2; k++) {
    const u = (i - 3) / 3.6, a = k * 0.42, r = Math.sqrt(Math.max(0, 1 - u * u)), y = 3 + Math.cos(a) * 2.88 * r, z = Math.sin(a) * 4.48 * r;
    parts.push(glaze(new THREE.ConeGeometry(0.85, 0.95, 5), (k + i) % 2 ? '#e6cf9a' : '#cfb176', mat4(5.6 + u * 6, y + 0.12, z, a * 0.8, i, -u * 0.6)));
  }
  for (let i = 0; i < 6; i++) for (const e of [-1, 1]) { const u = (i - 2.5) / 3; parts.push(glaze(new THREE.ConeGeometry(0.42, 2.1, 7), BONE, mat4(5.6 + u * 5.6, 2.9, e * (4.7 * Math.sqrt(1 - u * u * 0.8) + 0.2), e * 1.75, 0, 0))); }
  for (const e of [-1, 1]) parts.push(...eye(13, 3.1, e * 1.35, 0.42, 0.5, 0.1, e * 0.8), glaze(new THREE.ConeGeometry(0.45, 1.5, 7), BONE, mat4(11.4, 3.6, e * 1.7, e * 0.9, 0, 0.6)), glaze(ball(0.14), '#4b3418', mat4(14.9, 2.3, e * 0.4)));
  return inked(merge(parts), 0.08);
}
function ankyTail(L) {
  const s = new Sculpt(0.5);
  s.limb([[-3, 0, 0, 1.5], [0, 0.2, 0, 1.1], [L * 0.5, 0.4, 0, 0.66], [L, 0.3, 0, 0.55]], ANK);
  s.ball(L + 1, 0, 0.9, 1.35, BONE2, { s: [1.15, 0.9, 1] }).ball(L + 1, 0, -0.9, 1.35, BONE2, { s: [1.15, 0.9, 1] }).ball(L + 2.1, 0, 0, 1.1, BONE2);
  for (let i = 0; i < 8; i++) for (const e of [-1, 1]) s.limb([[1 + i * L * 0.12, 0.6, e * 0.4, 0.26], [1 + i * L * 0.12, 1.25, e * 0.95, 0.06]], BONE, { k: 0.08 });
  return s.mesh(0.22, { tint: (c, x, y, z) => (x < L && c.b < 0.4 && Math.sin(x * 2.2) > 0.6 ? ANK2 : wobble(x, y, z, 2) > 0.6 ? '#bba87f' : null), outline: 0.07 });
}

function hollowLog(course) {
  const p = course.portals[0], g = new THREE.Group();
  const bark = (x, y, z) => (Math.sin(Math.atan2(y, x) * 15 + wobble(x, y, z, 0.8) * 1.5) > 0.3 ? '#6f4a2c' : '#8a5f3a');
  const tube = (L, r) => {
    const rings = (R, flip) => Array.from({ length: 11 }, (_, i) => Array.from({ length: 27 }, (_, k) => { const a = (k / 26) * Math.PI * 2 * (flip ? -1 : 1), q = R * (1 + Math.sin(a * 5 + i * 0.4) * 0.035); return [Math.cos(a) * q, Math.sin(a) * q, (i / 10) * L]; }));
    return merge([skin(rings(r, false), bark), skin(rings(r * 0.84, true), '#3b2718'), glaze(new THREE.RingGeometry(r * 0.83, r * 1.03, 26), '#e0b87e', mat4(0, 0, 0, 0, Math.PI, 0)), glaze(new THREE.RingGeometry(r * 0.83, r * 1.03, 26), '#e0b87e', mat4(0, 0, L)), glaze(new THREE.TorusGeometry(r * 0.94, 0.07, 6, 26), '#b98a52', mat4(0, 0, -0.02))]);
  };
  const add = (x, y, z, yaw, L, back) => {
    const m = new THREE.Mesh(tube(L, 3.3), vcolMat({ side: THREE.DoubleSide }));
    m.castShadow = m.receiveShadow = true;
    const o = new THREE.Group();
    m.position.set(0, 2.3, 0);
    const dark = new THREE.Mesh(new THREE.CircleGeometry(2.8, 24), new THREE.MeshBasicMaterial({ color: 0x120c08, side: THREE.DoubleSide }));
    dark.position.set(0, 2.3, back);
    const moss = new Sculpt(0.4);
    for (let i = 0; i < 6; i++) moss.ball((vary(i, 1) - 0.5) * 3, 5.45 - Math.abs(vary(i, 1) - 0.5) * 1.6, L * (0.12 + i * 0.15), 0.9, '#6fae3e', { s: [1.1, 0.35, 1.2] });
    o.add(m, dark, moss.mesh(0.26, { outline: 0 }));
    const caps = [];
    for (let i = 0; i < 4; i++) caps.push(glaze(new THREE.SphereGeometry(0.6 - i * 0.08, 12, 6, 0, 7, 0, 1.6), '#ff7a4a', mat4(3.1, 2 + i * 0.7, L * (0.2 + i * 0.2), 0, 0, -0.5, 1, 0.5, 1)));
    o.add(solidMesh(caps));
    o.position.set(x, y, z); o.rotation.y = yaw;
    g.add(o);
  };
  // In at the foot of the slope, out beyond the valley. A dark disc hides the end of each.
  add(p.x, p.y, p.z - 0.6, p.yaw, 7.5, 2.6);
  add(p.to.x, p.to.y, p.to.z - 6, p.to.yaw, 7, 4);
  return g;
}

function egg(p) {
  const spots = ['#7cc6a4', '#f2a65a', '#b78bd9', '#ff8f8f'][p.v % 4];
  const g = new THREE.SphereGeometry(p.r, 22, 16), q = g.attributes.position;
  for (let i = 0; i < q.count; i++) { const y = q.getY(i) / p.r; q.setXYZ(i, q.getX(i) * (1 - y * 0.12), q.getY(i) * 1.28, q.getZ(i) * (1 - y * 0.12)); }
  return glaze(g, (x, y, z) => (wobble(x / p.r + p.v, y / p.r, z / p.r, 2.1) > 0.36 ? spots : '#fbf3df'), mat4(p.x, p.y + p.r * 1.0, p.z, 0, p.v, 0));
}
function fern(v) {
  const parts = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + v, l = 2.3 + vary(i, v) * 0.7, pts = Array.from({ length: 5 }, (_, k) => { const u = k / 4; return [Math.cos(a) * l * u, 0.2 + Math.sin(u * 2.5) * 1.5, Math.sin(a) * l * u]; });
    const wide = [0.12, 0.46, 0.5, 0.34, 0.04], sx = -Math.sin(a), sz = Math.cos(a);
    parts.push(skin(pts.map(([x, y, z], k) => [[x + sx * wide[k], y - 0.14, z + sz * wide[k]], [x, y, z], [x - sx * wide[k], y - 0.14, z - sz * wide[k]]]), i % 2 ? '#4fae4a' : '#3a9448'));
  }
  return merge(parts);
}
function pterosaur() {
  const g = new THREE.Group();
  const s = new Sculpt(0.25).ball(0, 0, 0, 0.62, '#a0623f', { s: [0.85, 0.75, 2.1] }).limb([[0, 0.2, 1, 0.3], [0, 0.55, 1.8, 0.36]], '#a0623f').limb([[0, 0.55, 2, 0.24], [0, 0.35, 3.6, 0.05]], '#f2c14e', { k: 0.1 }).limb([[0, 0.7, 1.7, 0.24], [0, 1.25, 0.5, 0.06]], '#d8543a', { k: 0.1 });
  g.add(s.mesh(0.14, { outline: 0.05 }));
  const wings = [-1, 1].map((e) => {
    const w = new THREE.Group();
    const front = [[0, 0, 0.9], [e * 1.6, 0.25, 1.1], [e * 3.2, 0.15, 0.9], [e * 5.4, 0, -0.3]], back = [[0, 0, -1.1], [e * 1.4, 0.1, -0.7], [e * 3, 0.05, -0.55], [e * 5.4, 0, -0.35]];
    w.add(new THREE.Mesh(merge([skin([front, back], (x) => (Math.abs(x) > 3 ? '#e0a070' : '#c98358')), limb(front.map((p, i) => [...p, 0.14 - i * 0.03]), '#8a4f30', 5)]), vcolMat({ side: THREE.DoubleSide })));
    g.add(w);
    return w;
  });
  return { g, wings };
}

export default function build(course, theme) {
  const group = new THREE.Group(), mat = vcolMat(), N = course.nest;
  group.add(carpet(course, theme, groundPaint(course), { edge: 0.62 }));
  // Walls: two logs, one on the other, with cut ends; the nest is ringed with a tangle of twigs.
  const inNest = (r) => Math.hypot(r[0] - N.x, r[2] - N.z) < N.r + 1.6;
  const logs = [[-0.4, -3.2], [-0.5, -1.35], [-0.66, -1.1], [-0.68, -0.85], [-0.52, -0.62], [-0.6, -0.45], [-0.56, -0.15], [-0.28, 0.08], [0.14, 0.1], [0.46, -0.1], [0.56, -0.5], [0.6, -3.2]];
  const grain = ['#7a5232', '#8a5f3a', '#96683f', '#8a5f3a', '#5e3f26', '#96683f', '#ab7c4c', '#b98a58', '#ab7c4c', '#8a5f3a', '#7a5232'];
  group.add(sweepRails(course, 'bumperwall', logs, (i, a) => (Math.abs((a / 6.4) % 1 - 0.5) < 0.035 ? '#5e3f26' : grain[i])));
  // Slabs of slate stand across the corners.
  group.add(sweepRails(course, 'slab', [[-0.45, -5], [-0.5, -0.3], [-0.25, 0.05], [0.5, 0.05], [0.9, -0.5], [1, -5]], (i, a) => (i === 0 ? ['#8fa0a8', '#9fb0b6', '#83949d'][Math.floor(a / 2.4) % 3] : i < 3 ? '#c3d0d2' : '#74858e')));
  const twig = [];
  for (let i = 0; i < 16; i++) twig.push(glaze(cyl(0.11, 0.17, 4, 6), ['#8a6238', '#a97c48', '#6f4d2c', '#c49a5e'][i % 4], mat4((vary(i) - 0.5) * 1.5, -0.6 + i * 0.12, (vary(i, 2) - 0.5) * 0.6, Math.PI / 2 + (vary(i, 3) - 0.5) * 0.8, 0, (vary(i, 4) - 0.5) * 0.9)));
  const ringOf = course.decks.filter((d) => d.kind === 'bumperwall' && inNest([d.x, 0, d.z]));
  group.add(instances(ringOf, merge(twig), mat, (d, i) => ({ x: d.x, y: d.y, z: d.z, rot: d.yaw + (vary(i) - 0.5) * 0.2, s: [1.1, 1.2, 0.8 + vary(i) * 0.3] })));

  group.add(longneck(course), ribcage(course), hollowLog(course));
  // Plates along both edges of the longneck's back, over the scale colliders.
  group.add(drawDecks(course, 'scale', merge([paint(box(2, 1.6, 2.1), HIDE2, mat4(0, -0.2, 0)), glaze(new THREE.SphereGeometry(1, 10, 8), '#f2a65a', mat4(0, 1.0, 0, 0, 0, 0, 1, 1.25, 0.8))]), mat));
  // The logs that split the slope, and the bank the hollow log runs into.
  const split = course.decks.filter((d) => d.kind === 'divider');
  const round = merge([glaze(cyl(1, 1, 2, 14), (x, y) => (Math.sin(Math.atan2(y, x) * 11) > 0.2 ? '#8a5f3a' : '#75502f'), mat4(0, 0, 0, Math.PI / 2)), glaze(cyl(0.86, 0.86, 2.03, 14), '#e0b87e', mat4(0, 0, 0, Math.PI / 2)), glaze(cyl(0.5, 0.5, 2.06, 12), '#c99a5c', mat4(0, 0, 0, Math.PI / 2))]);
  group.add(instances(split, round, mat, (d) => ({ x: d.x, y: d.y, z: d.z, s: [d.hx * 1.15, d.hy, d.hz] })));
  const bank = new Sculpt(1);
  for (const d of course.decks.filter((q) => q.kind === 'logback')) for (let i = 0; i <= 5; i++) bank.ball(d.x - d.hx + (i / 5) * d.hx * 2, 1.4 + (i % 2) * 1.1, d.z + 0.7, 2, i % 2 ? '#8f8a78' : '#7d7867', { s: [1, 1.2, 0.8] });
  group.add(bank.mesh(0.36, { bump: (x, y, z) => wobble(x, y, z, 1.2) * 0.2, tint: (c, x, y, z, n) => (n.y > 0.6 ? '#6fae3e' : null) }));
  group.add(inked(merge(course.props.filter((p) => p.kind === 'egg').map(egg)), 0.06));
  group.add(drawProps(course, 'fern', [fern(0), fern(0.5)], vcolMat({ side: THREE.DoubleSide }), { shadow: false }));

  const R = course.rex, rex = new THREE.Group(), y0 = Math.max(0, Math.min(2.2, course.heightAt(R.x + 3, R.z)));
  const body = inked(rexBody(), 0.1), { head, jaw } = rexHead();
  // Stand its feet on the ground without moving the hips off the tail's collider.
  const up = new THREE.Group(), k = (3.4 - y0) / 3.4;
  body.scale.y = k; body.position.y = y0;
  const headY = y0 + 14 * k;
  head.position.set(9.9, headY, 0);
  up.add(body, head); rex.add(up); rex.position.set(R.x, 0, R.z);
  group.add(rex);

  const B = brachio(course);
  group.add(B.g);
  const A = course.anky, ank = ankylosaur();
  ank.position.set(A.x, course.heightAt(A.x + 6, A.z) - 0.2, A.z);
  group.add(ank);
  const pose = drawMovers(course, group, { rextail: () => rexTail(R.tail), leg: () => brachioLeg(course), ankytail: () => ankyTail(A.tail) });
  const rexM = course.movers.find((m) => m.id === 'rextail');

  // Bubbles in the tar.
  const spots = Array.from({ length: 16 }, (_, i) => (i < 4 ? [course.pits[i % 2].x + (vary(i) - 0.5) * 4, course.pits[i % 2].z + (vary(i, 1) - 0.5) * 6] : [N.x + (vary(i) < 0.35 ? -9 + vary(i, 2) * 8 : 7.2 + vary(i, 3) * 2), course.river.z0 + 3 + vary(i, 1) * 16]));
  const bubbles = spots.map(([x, z], i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 6, 0, 7, 0, 1.57), vcolMat()); m.geometry = glaze(m.geometry, '#3a3246'); m.position.set(x, course.heightAt(x, z), z); group.add(m); return { m, i }; });

  const flyers = [[56, 40, 0.12, 0], [78, 48, -0.09, 2], [42, 35, 0.15, 4], [66, 56, 0.1, 5]].map(([r, y, w, ph]) => { const p = pterosaur(); p.g.scale.setScalar(1.8); group.add(p.g); return { ...p, r, y, w, ph }; });
  return {
    group,
    update(t, tick) {
      pose(t, tick);
      const a = Math.sin(((tick ?? t * 60) / 60) * Math.PI * 2 / rexM.period);
      up.rotation.y = a * 0.05;
      head.position.y = headY + Math.sin(t * 1.3) * 0.25;
      head.rotation.y = Math.sin(t * 0.5) * 0.5;
      jaw.rotation.z = -0.12 - Math.max(0, Math.sin(t * 0.7)) ** 6 * 0.45;
      B.head.rotation.set(Math.sin(t * 0.8) * 0.12, Math.sin(t * 0.4) * 0.35, 0);
      for (const { m, i } of bubbles) { const u = (t * 0.4 + vary(i, 6)) % 1; m.scale.setScalar(u < 0.85 ? 0.15 + u * 1.3 : 0.001); }
      for (const f of flyers) {
        const b = t * f.w + f.ph;
        f.g.position.set(-10 + Math.cos(b) * f.r, f.y + Math.sin(t * 0.5 + f.ph) * 3, 130 + Math.sin(b) * f.r * 1.5);
        f.g.rotation.y = Math.atan2(-Math.sin(b) * f.w * f.r, Math.cos(b) * f.w * f.r * 1.5);
        f.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(t * 3.2 + f.ph) * 0.45; });
      }
    },
  };
}
