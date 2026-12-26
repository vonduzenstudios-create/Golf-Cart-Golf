// Fossil Dig scenery: the biting T. rex skull, spoil belts, vertebrae, the crane and its thigh bone, the ammonite, a long
// skeleton being pieced together, and the museum's camp. Colliders live in shared/courses/fossil.js; this only draws.
import * as THREE from 'three';
import { cyl, cone, box, vary, instances, drawDecks, drawProps, solidMesh, vcolMat, paint, merge, mat4, sweepRails, carpet, ink2d } from '../wild-kit.js';
import { Sculpt, inked, wobble, glaze } from '../sculpt.js';
import { rod } from '../dino-kit.js';
import { drawMovers, sign } from '../adventure-decor-kit.js';
import { beltMesh } from '../decor-kit.js';
import { crowd } from '../crowd.js';

const BONE = '#f4ead2', BONE2 = '#dccba4', DARK = '#4a3428', WOOD = '#b98350', WOOD2 = '#96653a';
const crack = (c, x, y, z) => (wobble(x, y, z, 1.4) > 0.6 ? BONE2 : null);

function groundPaint(course) {
  const S = course.shell, B = course.belts;
  return (ctx, V) => {
    ctx.fillStyle = '#ecc98a'; ctx.fillRect(V.x0, V.z0, V.x1 - V.x0, V.z1 - V.z0);
    for (let i = 0; i < 1500; i++) { ctx.fillStyle = i % 3 ? '#e2ba76' : '#f5d9a2'; ctx.beginPath(); ctx.ellipse(V.x0 + vary(i, 1) * (V.x1 - V.x0), V.z0 + vary(i, 2) * (V.z1 - V.z0), 0.2 + vary(i, 3) * 0.7, 0.14 + vary(i, 4) * 0.3, vary(i, 5) * 3, 0, 7); ctx.fill(); }
    // The survey grid: string pegged out every four metres.
    for (let x = Math.ceil(V.x0 / 4) * 4; x < V.x1; x += 4) ink2d.poly(ctx, [[x, 15], [x, V.z1]], '#fff6de', 0.13);
    for (let z = 16; z < V.z1; z += 4) ink2d.poly(ctx, [[V.x0, z], [V.x1, z]], '#fff6de', 0.13);
    // Brushed-out fossils in the floor.
    const fern = (x, z, a, s) => { ctx.save(); ctx.translate(x, z); ctx.rotate(a); ctx.scale(s, s); ink2d.poly(ctx, [[0, -3], [0, 3]], '#b98a55', 0.2); for (let i = -5; i < 6; i++) for (const e of [-1, 1]) ink2d.poly(ctx, [[0, i * 0.5], [e * (1.5 - Math.abs(i) * 0.12), i * 0.5 - 0.7]], '#c79a62', 0.22); ctx.restore(); };
    const fish = (x, z, a) => { ctx.save(); ctx.translate(x, z); ctx.rotate(a); ink2d.poly(ctx, [[-2.4, 0], [2, 0]], '#a87a48', 0.2); for (let i = -5; i < 4; i++) ink2d.poly(ctx, [[i * 0.42, -1 + Math.abs(i) * 0.08], [i * 0.42 + 0.25, 0], [i * 0.42, 1 - Math.abs(i) * 0.08]], '#b98a55', 0.14); ink2d.poly(ctx, [[2, -0.8], [3.1, 0], [2, 0.8]], '#b98a55'); ink2d.poly(ctx, [[-2.2, 0], [-3.4, -0.9], [-3, 0], [-3.4, 0.9]], '#b98a55'); ctx.restore(); };
    fern(-4, 63, 0.5, 1); fern(66, 98, 2, 1.2); fern(-12, 158, 0.3, 1.1); fish(12, 75, 0.4); fish(73, 128, 2.1); fish(-6, 135, 1.2); fish(11, 167, -0.4);
    // The tee mat.
    ctx.fillStyle = '#2b6b68'; ctx.fillRect(-9.6, -13, 19.2, 20); ctx.fillStyle = '#3f9f98'; ctx.fillRect(-9, -12.4, 18, 18.8); ctx.fillStyle = '#fff0cc'; ctx.fillRect(-9, -0.25, 18, 0.5);
    ink2d.arrows(ctx, [[0, 58], [0, 70]], '#c9713f', { every: 5 });
    ctx.fillStyle = '#7a4c33'; ctx.fillRect(B.x0 - 0.8, B.z - 8, B.x1 - B.x0 + 1.6, 16);
    ink2d.arrows(ctx, [[66, 104], [66, 118]], '#d8543a', { every: 5 }); ink2d.arrows(ctx, [[57, 124], [49, 124]], '#c9713f', { every: 5 });
    ctx.fillStyle = '#a8483a'; ctx.fillRect(62, 132, 8, 16);
    // The ammonite: a pearly spiral with a rib every few degrees.
    const ring = (t, r) => S.at(t, r), TAU = Math.PI * 2;
    ink2d.disc(ctx, S.x, S.z, 16, '#79c9bb');
    for (let i = 0; i < 260; i++) {
      const t = (i / 260) * TAU * 2, t2 = ((i + 1.15) / 260) * TAU * 2, a = S.wallR(t), b = S.wallR(t2);
      ink2d.poly(ctx, [ring(t, a), ring(t2, b), ring(t2, Math.max(1, b - S.pitch)), ring(t, Math.max(1, a - S.pitch))], ['#8fd6c4', '#7cc9c0', '#a4dfc6', '#93cfd4'][Math.floor(i / 5) % 4]);
    }
    for (let i = 0; i < 52; i++) { const t = (i / 52) * TAU * 2, a = S.wallR(t); ink2d.poly(ctx, [ring(t, a), ring(t + 0.07, a - S.pitch * 0.5), ring(t + 0.03, Math.max(1.4, a - S.pitch))], '#5fb0a8', 0.28); }
    ctx.fillStyle = '#fff8e6'; ctx.fillRect(S.x - 0.35, S.z - S.r, 0.7, S.pitch);
    for (const [t0, n] of [[0.5, 6], [3.3, 6]]) for (let k = 0; k < n; k++) { const t = t0 + k * 0.4, r = S.wallR(t) - 5; ink2d.arrows(ctx, [ring(t, r), ring(t + 0.13, r)], '#fff8e6', { every: 2.4, size: 1.2, width: 0.45 }); }
  };
}

// ---- the T. rex skull. The upper half is one piece hung from the hinge; it faces -z.
function skullTop(K) {
  const s = new Sculpt(0.7), L = K.len;
  s.box(0, 3, -3.4, [3.9, 2.5, 3.6], BONE, { r: 1.5 }).box(0, 2, -L * 0.72, [3.5, 1.7, 3.6], BONE, { r: 1.3 }).ball(0, 2.1, -L - 0.2, 2.5, BONE, { s: [1.25, 0.72, 0.62] });
  for (const e of [-1, 1]) s.limb([[e * 2.4, 5.2, -5.4, 0.6], [e * 3.2, 5, -3.4, 0.75], [e * 3.4, 3.8, -0.6, 0.7]], BONE).limb([[e * 1.1, 4, -6, 0.5], [e * 1, 3.4, -L, 0.4]], BONE);
  s.carve((c) => { for (const e of [-1, 1]) c.ball(e * 3.9, 3.3, -3.4, 1.5, DARK, { s: [0.9, 1, 1.05], k: 0.3 }).ball(e * 3.7, 2.2, -6.6, 1.2, DARK, { s: [0.8, 0.7, 1.2], k: 0.3 }).ball(e * 1.2, 3.1, -L - 1.4, 0.62, DARK, { k: 0.2 }); });
  const parts = [s.geometry(0.34, { tint: crack, bump: (x, y, z) => wobble(x, y, z, 1.5) * 0.06 })];
  const tooth = (x, z, h) => parts.push(rod([[x, 0.7, z, 0.48], [x, 0.7 - h * 0.6, z + 0.08, 0.36], [x, 0.7 - h, z + 0.3, 0.04]], '#fffbf0', 7));
  for (let i = 0; i < 6; i++) tooth(-2.9 + i * 1.16, -L - 0.75 + Math.abs(i - 2.5) * 0.22, 3 - (i % 2) * 0.6);
  for (let i = 0; i < 6; i++) for (const e of [-1, 1]) tooth(e * 3.45, -L + 1 + i * 1.15, 2.5 - (i % 2) * 0.7);
  return inked(merge(parts), 0.1);
}
function skullBase(course) {
  const K = course.skull, s = new Sculpt(0.6), y = 3, g = new THREE.Group();
  for (const e of [-1, 1]) s.limb([[e * 4.6, y + 0.9, K.z - 11.6, 0.9], [e * 5, y + 1.1, K.z - 6, 1.2], [e * 5, y + 2.2, K.z - 1, 1.5], [e * 4.4, y + 4, K.z + 0.6, 1.3]], BONE);
  s.ball(0, y + 4.6, K.z + 2.6, 4, BONE, { s: [1.1, 0.95, 0.8] });
  const parts = [s.geometry(0.36, { tint: crack })];
  for (let i = 0; i < 6; i++) for (const e of [-1, 1]) parts.push(rod([[e * 4.4, y + 1.4, K.z - 11.4 + i * 1.5, 0.42], [e * 4.4, y + 2.8 - (i % 2) * 0.4, K.z - 11.3 + i * 1.5, 0.05]], '#fffbf0', 7));
  const m = inked(merge(parts), 0.09), dark = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 7), new THREE.MeshBasicMaterial({ color: 0x1c0f0c }));
  m.position.x = K.x;
  dark.rotation.y = Math.PI; dark.position.set(K.x, y + 3.4, 144);
  g.add(m, dark);
  return g;
}

// ---- props
function vertebra() {
  const s = new Sculpt(0.4);
  s.limb([[0, -0.5, 0, 1.35], [0, 1.2, 0, 1.1], [0, 3, 0, 1.35]], BONE).limb([[0, 3.2, 0, 0.8], [0, 4.6, 0, 0.45], [0, 5.6, 0.2, 0.5]], BONE);
  for (const e of [-1, 1]) s.limb([[e * 0.6, 2.8, 0, 0.6], [e * 2.1, 3.7, 0.2, 0.36], [e * 2.5, 3.8, 0.3, 0.46]], BONE);
  return s.geometry(0.24, { tint: crack });
}
/** A bone in its plaster jacket, strapped and numbered. */
function jacket(v) {
  const s = new Sculpt(0.5).ball(0, 1.2, 0, 1.75, '#f3f0e6', { s: [1.05, 0.95, 1.05] }).ball(0.5, 2, 0.3, 1, '#f3f0e6');
  return merge([s.geometry(0.26, { bump: (x, y, z) => wobble(x, y, z, 2) * 0.07 }), glaze(new THREE.TorusGeometry(1.86, 0.13, 5, 20), v ? '#d8543a' : '#3f9f98', mat4(0, 1.3, 0, 0, 0.6, 0)), paint(box(3.8, 0.3, 3.8), WOOD2, mat4(0, 0.05, 0))]);
}
function cactus(v) {
  const s = new Sculpt(0.3), G = '#5f9f58';
  s.limb([[0, -0.4, 0, 0.62], [0, 3, 0, 0.7], [0, 5.4 + v, 0, 0.55]], G);
  s.limb([[0, 2.2, 0, 0.4], [1.5, 2.3, 0.2, 0.42], [1.75, 4 + v * 0.4, 0.2, 0.4]], G);
  if (v !== 1) s.limb([[0, 3, 0, 0.36], [-1.4, 3.1, -0.2, 0.38], [-1.6, 4.6, -0.2, 0.34]], G);
  return merge([s.geometry(0.24, { tint: (c, x, y, z) => (Math.sin(Math.atan2(z, x) * 7) > 0.55 ? '#4b8548' : null) }), glaze(new THREE.SphereGeometry(0.34, 8, 6), '#ff7aa0', mat4(0, 5.9 + v, 0))]);
}
const sandstone = (v) => new Sculpt(0.35).ball(0, 0.4, 0, 1.1, '#d98a52', { s: [1.2, 0.8, 1] }).ball(0.7 - v * 1.3, 0.9 + v * 0.4, 0.2, 0.75, '#d98a52', { s: [1, 0.8, 1.1] }).geometry(0.3, { bump: (x, y, z) => wobble(x, y, z, 1.7) * 0.12, tint: (c, x, y) => (Math.sin(y * 5 + x * 0.6) > 0.2 ? '#eebb7c' : '#c9713f') });
const boneBits = () => [
  merge([-1, 0, 1].map((i) => rod([[i * 0.9, -0.3, 0, 0.2], [i * 0.9 + 0.1, 1.5 - Math.abs(i) * 0.3, 0.2, 0.17], [i * 0.9 + 0.2, 2.2 - Math.abs(i) * 0.4, 1, 0.07]], BONE, 6))),
  new Sculpt(0.25).limb([[-1.2, 0.4, 0, 0.26], [1.2, 0.5, 0, 0.26]], BONE).ball(-1.4, 0.55, 0.3, 0.42, BONE).ball(-1.4, 0.4, -0.3, 0.4, BONE).ball(1.4, 0.65, 0.3, 0.42, BONE).ball(1.4, 0.45, -0.3, 0.4, BONE).geometry(0.16),
  merge([glaze(new THREE.TorusGeometry(0.8, 0.34, 7, 18), '#cfa070', mat4(0, 0.5, 0, 1.1)), glaze(new THREE.TorusGeometry(0.34, 0.24, 7, 14), '#b98a5a', mat4(0, 0.56, 0, 1.1))]),
];

/** A longneck's skeleton on its stand, half put together, along x. */
function longneckSkeleton() {
  const s = new Sculpt(0.25), spine = [[-20, 2.4], [-15, 3.6], [-10, 6.4], [-5, 8.4], [0, 9.2], [5, 8.8], [9, 9.6], [13, 12.4], [16, 15.6], [19, 17.6]];
  const at = (u) => { const f = u * (spine.length - 1), i = Math.min(spine.length - 2, Math.floor(f)), k = f - i; return [spine[i][0] + (spine[i + 1][0] - spine[i][0]) * k, spine[i][1] + (spine[i + 1][1] - spine[i][1]) * k]; };
  for (let i = 0; i <= 44; i++) { const [x, y] = at(i / 44), big = 0.35 + 0.5 * Math.sin((i / 44) * Math.PI) ** 1.5; s.ball(x, y, 0, big, BONE, { k: 0.1 }).limb([[x, y, 0, big * 0.4], [x - 0.3, y + big * 2.2, 0, 0.12]], BONE, { k: 0.1 }); }
  for (let i = 0; i < 8; i++) for (const e of [-1, 1]) { const x = -4 + i * 1.35, y = 8.7, w = 2.6 - Math.abs(i - 3.5) * 0.3; s.limb([[x, y, e * 0.3, 0.26], [x + 0.1, y - 0.8, e * w, 0.24], [x + 0.3, y - 3.4, e * w, 0.2], [x + 0.6, y - 4.9, e * w * 0.45, 0.12]], BONE, { k: 0.1 }); }
  for (const [x, y] of [[-5.4, 8], [6.4, 8]]) for (const e of [-1, 1]) s.limb([[x, y, e * 1.2, 0.6], [x + 0.4, y * 0.52, e * 1.9, 0.38], [x, 0.6, e * 1.9, 0.5]], BONE).ball(x + 0.4, 0.4, e * 1.9, 0.75, BONE, { s: [1.3, 0.6, 1] });
  s.box(20.4, 17.6, 0, [1.7, 0.75, 0.75], BONE, { r: 0.5 }).ball(19.4, 18.1, 0, 1, BONE).carve((c) => { for (const e of [-1, 1]) c.ball(19.6, 18.3, e * 0.95, 0.42, DARK, { k: 0.1 }); });
  const parts = [s.geometry(0.26, { tint: crack })];
  // Scaffolding, planks and a ladder.
  for (const x of [-9, 0, 9]) for (const z of [-4.6, 4.6]) parts.push(paint(cyl(0.13, 0.13, 9, 6), '#5b7f96', mat4(x, 4.5, z)));
  for (const z of [-4.6, 4.6]) parts.push(paint(cyl(0.11, 0.11, 18.4, 6), '#5b7f96', mat4(0, 8.4, z, 0, 0, Math.PI / 2)), paint(box(18.6, 0.2, 1.5), WOOD, mat4(0, 5, z)));
  for (let i = 0; i < 9; i++) parts.push(paint(box(1, 0.12, 0.14), WOOD2, mat4(8, 0.5 + i * 0.55, 5.6)));
  for (const e of [-1, 1]) parts.push(paint(box(0.13, 5.4, 0.16), WOOD2, mat4(8 + e * 0.5, 2.6, 5.6)));
  return inked(merge(parts), 0.05);
}

function crane(course) {
  const C = course.crane, x = C.x - 17, y0 = course.heightAt(x, C.z), g = new THREE.Group(), Y = '#f0b02e', top = C.y + 1.6, parts = [];
  const bar = (a, b, r = 0.16) => parts.push(rod([[...a, r], [...b, r]], Y, 5));
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) bar([x + dx, y0 - 1, C.z + dz], [x + dx, top, C.z + dz], 0.2);
  for (let y = y0, i = 0; y < top - 2; y += 2, i++) for (const d of [-1, 1]) { bar([x - 1, y + (i % 2) * 2, C.z + d], [x + 1, y + 2 - (i % 2) * 2, C.z + d], 0.09); bar([x + d, y + (i % 2) * 2, C.z - 1], [x + d, y + 2 - (i % 2) * 2, C.z + 1], 0.09); }
  for (const d of [-0.8, 0.8]) { bar([x - 6, top, C.z + d], [C.x + 4, top, C.z + d], 0.2); bar([x - 5, top + 1.6, C.z + d * 0.4], [C.x + 3, top + 1.6, C.z + d * 0.4], 0.14); }
  for (let i = 0; i < 13; i++) bar([x - 5 + i * 2, top + (i % 2) * 1.6, C.z + 0.6], [x - 3 + i * 2, top + ((i + 1) % 2) * 1.6, C.z + 0.6], 0.09);
  parts.push(paint(box(3, 2.6, 2.6), '#6f6a72', mat4(x - 5, top - 0.6, C.z)), paint(box(2.6, 2.4, 2.8), '#d8543a', mat4(x, top + 1.4, C.z)), paint(box(1.6, 1.2, 2.9), '#bfe4f2', mat4(x + 0.7, top + 1.7, C.z)), paint(box(1.4, 0.8, 1.8), '#5a5560', mat4(C.x, top - 0.6, C.z)));
  g.add(inked(merge(parts), 0.04));
  return g;
}
function femur(L) {
  const s = new Sculpt(0.6).limb([[-3, -L, 0, 0.85], [0, -L + 0.12, 0, 0.7], [3, -L, 0, 0.85]], BONE);
  for (const e of [-1, 1]) s.ball(e * 3.3, -L + 0.45, 0.35, 1.05, BONE).ball(e * 3.3, -L - 0.45, -0.3, 1.05, BONE);
  return inked(merge([s.geometry(0.26, { tint: crack }), paint(cyl(0.09, 0.09, L - 2.4, 5), '#4a4650', mat4(0, -L / 2 + 0.9, 0)), rod([[0, -2.4 - (L - 4.6), 0, 0.09], [-2, -L + 0.6, 0, 0.09]], '#4a4650', 5), rod([[0, -2.4 - (L - 4.6), 0, 0.09], [2, -L + 0.6, 0, 0.09]], '#4a4650', 5), glaze(new THREE.TorusGeometry(0.95, 0.14, 5, 14), '#d8543a', mat4(-2, -L, 0, 0, Math.PI / 2, 0)), glaze(new THREE.TorusGeometry(0.95, 0.14, 5, 14), '#d8543a', mat4(2, -L, 0, 0, Math.PI / 2, 0))]), 0.08);
}
function tent(color, stripe) {
  const parts = [], w = 4.4, h = 4.4, d = 4.6;
  const roof = (e) => { for (let i = 0; i < 6; i++) { const g = new THREE.PlaneGeometry(Math.hypot(w, h), (d * 2) / 6); parts.push(paint(g, i % 2 ? color : stripe, mat4((e * w) / 2, h / 2, -d + (i + 0.5) * (d / 3), -Math.PI / 2, 0, 0).multiply(new THREE.Matrix4().makeRotationY(e * Math.atan2(h, w))))); } };
  roof(1); roof(-1);
  const back = new THREE.BufferGeometry();
  back.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, d, w, 0, d, 0, h, d, -w, 0, -d, -1.2, 0, -d, 0, h, -d, 1.2, 0, -d, w, 0, -d, 0, h, -d], 3));
  back.computeVertexNormals();
  parts.push(paint(back, stripe), paint(cyl(0.1, 0.1, h + 1, 5), WOOD2, mat4(0, h / 2 + 0.5, -d)), paint(cyl(0.1, 0.1, h + 1, 5), WOOD2, mat4(0, h / 2 + 0.5, d)));
  return solidMesh(parts);
}

export default function build(course, theme) {
  const group = new THREE.Group(), mat = vcolMat(), K = course.skull, B = course.belts;
  group.add(carpet(course, theme, groundPaint(course), { edge: 0.62 }));
  // Shored-up planks along the trenches, slate on the corners, mother-of-pearl round the ammonite.
  const plank = [[-0.35, -3.4], [-0.4, -1.15], [-0.4, -1.08], [-0.42, -0.1], [-0.62, -0.08], [-0.62, 0.14], [0.5, 0.14], [0.5, -3.4]];
  group.add(sweepRails(course, 'bumperwall', plank, (i, a) => (i < 3 && Math.abs((a / 5.2) % 1 - 0.5) < 0.05 ? '#6f4a2c' : [WOOD, '#6f4a2c', '#c99360', '#d9ad74', '#e2ba82', '#d9ad74', WOOD2][i])));
  group.add(sweepRails(course, 'slab', [[-0.45, -5], [-0.5, -0.3], [-0.25, 0.05], [0.5, 0.05], [0.9, -0.5], [1, -5]], (i, a) => (i === 0 ? ['#7f98a8', '#8fa8b6', '#738c9c'][Math.floor(a / 2.4) % 3] : i < 3 ? '#c3d6dc' : '#64798a')));
  const pearl = (i, a) => (Math.floor(a / 1.5) % 2 ? ['#e8a878', '#f6cfa0', '#fff0d8', '#f6cfa0', '#d98f62'] : ['#d98f62', '#eebb8a', '#fbe2c0', '#eebb8a', '#c97b4a'])[Math.min(4, i)];
  group.add(sweepRails(course, 'shellwall', [[-0.4, -3.4], [-0.45, -0.7], [-0.2, 0.05], [0.4, 0.3], [1, -0.1], [1.3, -4]], pearl));
  const coil = course.coil.map(([x, z], i) => { const [nx, nz] = [x - course.shell.x, z - course.shell.z], l = Math.hypot(nx, nz), f = Math.min(1, i / 3, (course.coil.length - 1 - i) / 3); return [[-0.5, -2.6], [-0.52, -0.6], [-0.3, 0.05], [0, 0.22], [0.3, 0.05], [0.52, -0.6], [0.5, -2.6]].map(([u, y]) => [x + (nx / l) * u, 2.6 * (0.55 + 0.45 * f) + y, z + (nz / l) * u]); });
  const strips = [];
  for (let i = 0; i < coil.length - 1; i++) for (let k = 0; k < 6; k++) {
    const q = new THREE.BufferGeometry(), [a, b, c, d] = [coil[i][k], coil[i][k + 1], coil[i + 1][k], coil[i + 1][k + 1]];
    q.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...b, ...d, ...c], 3)); q.computeVertexNormals();
    strips.push(paint(q, i % 2 ? '#f6cfa0' : '#e0a070'));
  }
  for (const i of [0, course.coil.length - 1]) { const [x, z] = course.coil[i]; strips.push(paint(new THREE.SphereGeometry(0.85, 10, 8), '#fbe2c0', mat4(x, 1.2, z, 0, 0, 0, 1, 1.5, 1))); }
  group.add(solidMesh(strips));

  // Belts: the pattern runs whichever way the belt does.
  const belts = [[B.z - B.half, B.z - 0.4, 1, '#4b5560', '#ffcf4a'], [B.z + 0.4, B.z + B.half, -1, '#4b5560', '#ff8a5a']].map(([z0, z1, way, back, front]) => { const b = beltMesh(course, { x0: B.x0, x1: B.x1, z0, z1, dir: [1, 0] }, back, front, 0); group.add(b.mesh); return { map: b.mesh.material.map, way }; });
  const metal = [];
  for (const x of [B.x0, B.x1]) metal.push(paint(cyl(0.45, 0.45, 15, 10), '#8a93a0', mat4(x, 5.8, B.z, Math.PI / 2)));
  const n = 14, len = (B.x1 - B.x0) / n;
  for (let i = 0; i < n; i++) metal.push(paint(box(len, 2.2, 0.8), i % 2 ? '#2f333c' : '#ffcf4a', mat4(B.x0 + (i + 0.5) * len, 6.6, B.z)));
  group.add(solidMesh(metal));
  // Lamps on the kerb show the way each belt is going: green with you, red against.
  const lamp = () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), new THREE.MeshBasicMaterial()); group.add(m); return m; };
  const lamps = [-1, 1].map((s) => { const m = lamp(); m.position.set(B.x0 + 0.4, 8.3, B.z + s * 0.75); return m; });

  group.add(drawDecks(course, 'baffle', merge([paint(box(2, 2, 2), WOOD), paint(box(2.3, 0.22, 2.04), '#e2ba82', mat4(0, 0.95, 0)), paint(box(2.2, 0.12, 2.02), WOOD2, mat4(0, 0.3, 0)), paint(box(2.6, 2.1, 0.12), WOOD2, mat4(0, 0, -0.7)), paint(box(2.6, 2.1, 0.12), WOOD2, mat4(0, 0, 0.7))]), mat));
  const kinds = (kind) => course.props.filter((p) => p.kind === kind);
  group.add(instances(kinds('vertebra'), vertebra(), mat, (p) => p), instances(kinds('jacket').slice(0, 1), jacket(0), mat, (p) => p), instances(kinds('jacket').slice(1), jacket(1), mat, (p) => p));
  group.add(drawProps(course, 'cactus', [cactus(0), cactus(1), cactus(0.5)], mat), drawProps(course, 'bonebit', boneBits(), mat), drawProps(course, 'sandstone', [sandstone(0), sandstone(1)], mat));

  group.add(skullBase(course), crane(course));
  const pose = drawMovers(course, group, { jaw: () => skullTop(K), femur: () => femur(course.crane.len) });

  const put = (o, x, z, ry = 0, s = 1, dy = 0) => { o.position.set(x, course.heightAt(x, z) + dy, z); o.rotation.y = ry; o.scale.setScalar(s); group.add(o); return o; };
  put(longneckSkeleton(), 30, 97, 0, 1.05, -0.3);
  for (const [x, z, ry, a] of [[-28, 34, 1.2, '#f4ead2'], [-32, 52, 1.7, '#3f9f98'], [90, 104, -1.4, '#e58a4a']]) put(tent(a, '#fff6e0'), x, z, ry, 1.3, -0.2);
  const board = sign('FOSSIL DIG', 9, 2.6, { bg: '#7a4c2c', fg: '#ffe9b8' });
  put(board, 16, 24, -0.5, 1, 3.6);
  // Crates of finds by the camp.
  const crates = [];
  for (let i = 0; i < 9; i++) { const x = -24 + vary(i, 1) * 5, z = 40 + i * 0.9, y = course.heightAt(x, z); crates.push(paint(box(1.6, 1.4, 1.6), i % 2 ? WOOD : '#c99360', mat4(x, y + 0.6, z, 0, vary(i) * 3, 0)), paint(box(1.7, 0.2, 1.7), WOOD2, mat4(x, y + 1.2, z, 0, vary(i) * 3, 0))); }
  group.add(solidMesh(crates));
  const people = crowd([['explorer', 20, 90, 0.6], ['explorer-f', 39, 91, -0.4], ['explorer', -18, 30, 1.4], ['explorer-f', -19, 46, 1.7], ['explorer', 84, 118, -1.6], ['explorer-f', 70, 206, -2]].map(([id, x, z, ry], i) => ({ id, x, y: course.heightAt(x, z), z, ry, s: 1.15, hop: i % 2 ? 0.5 : 0 })));
  group.add(people.group);

  return {
    group,
    update(t, tick) {
      const k = tick ?? t * 60;
      pose(t, tick);
      people.update(t);
      // How far the near belt has run, there and back.
      const u = (k / 60 / B.swap) % 2, run = (u < 1 ? u : 2 - u) * B.swap * B.speed * 0.7, way = course.beltWay(k);
      belts.forEach((b) => { b.map.offset.y = -((run * b.way) / 4) % 1; });
      lamps.forEach((m, i) => m.material.color.set(way * (i ? -1 : 1) > 0 ? '#5dff7a' : '#ff4a3a'));
    },
  };
}
