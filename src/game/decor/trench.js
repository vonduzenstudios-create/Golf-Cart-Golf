// Midnight Zone scenery: the anglerfish, vents and smoking chimneys, jellyfish, isopods and everything else that glows in
// the dark. Colliders live in shared/courses/trench.js; this only draws.
import * as THREE from 'three';
import { cone, vary, instances, drawProps, solidMesh, paint, merge, mat4, limb, sweepRails, carpet, ink2d, specks } from '../wild-kit.js';
import { Sculpt, wobble } from '../sculpt.js';
import { drawMovers } from '../adventure-decor-kit.js';
import { KERB, drawReef, drawBanks, paintTee, shoals, swirl } from '../ocean-kit.js';
import { moverPos } from '../../../shared/sim.js';

const GLOW = ['#54e8ff', '#ff6ae0', '#b6ff6a', '#ffb84d', '#a78bff'];
/** Colours that shine at full strength however dark it is. */
const lit = (opts = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, ...opts });
const litMesh = (parts, opts) => new THREE.Mesh(merge(parts), lit(opts));

function groundPaint(course) {
  const C = course.crater, L = course.ledge, V = course.vents;
  return (ctx, B) => {
    ctx.fillStyle = '#4a7390'; ctx.fillRect(B.x0, B.z0, B.x1 - B.x0, B.z1 - B.z0);
    ink2d.stones(ctx, B, 3.2, ['#4d7894', '#456d8a', '#53809b', '#416781'], 0.05);
    // Specks of light in the rock.
    for (let i = 0; i < 700; i++) ink2d.disc(ctx, B.x0 + vary(i, 1) * (B.x1 - B.x0), B.z0 + vary(i, 2) * (B.z1 - B.z0), 0.1 + vary(i, 3) * 0.12, GLOW[i % 5]);
    paintTee(ctx, '#5b3fa8', '#8a63d8', '#d9fbff');
    const way = (pts, c, every = 9) => ink2d.arrows(ctx, pts, c, { every, size: 1.7, width: 0.55 });
    way([[-3, 14], [-3, 60]], GLOW[0]);
    way([[-16, 74], [L.x + 6, 74]], GLOW[3]); way([[L.x, 80], [L.x, 146]], GLOW[3]); way([[L.x + 8, 152], [-22, 152]], GLOW[3]);
    way([[-16, course.last.z], [-44, course.last.z]], GLOW[0]); way([[48, 214], [48, 238]], GLOW[1]); way([[44, 240], [18, 240]], GLOW[1]);
    // The edges of every drop, marked in warning light.
    for (let x = B.x0; x < B.x1; x += 0.8) for (let z = B.z0; z < B.z1; z += 0.8) { const d = course.drop(x, z); if (d > -0.9 && d < -0.05 && Math.floor((x + z) / 2.4) % 2) { ctx.fillStyle = '#ff9d3c'; ctx.fillRect(x, z, 0.82, 0.82); } }
    // Where the lure swings.
    for (let i = -8; i <= 8; i++) ink2d.disc(ctx, i * 1.1, course.lure.z, 0.22, '#fff3a8');
    // Cracks of heat round the vents, and rings round each one.
    for (let i = 0; i < 26; i++) { const a = vary(i, 5) * 6.3, r = 4 + vary(i, 6) * 14; let x = V.x + Math.cos(a) * r, z = V.z + Math.sin(a) * r; const pts = [[x, z]]; for (let k = 0; k < 4; k++) { x += (vary(i, k) - 0.5) * 4; z += (vary(i, k + 9) - 0.5) * 4; pts.push([x, z]); } ink2d.poly(ctx, pts, '#ff7a3c', 0.22); }
    for (const p of course.pads) { ink2d.disc(ctx, p.x, p.z, p.r + 1.3, '#1d3148'); ink2d.disc(ctx, p.x, p.z, p.r + 0.9, p.color, 0.35); ink2d.disc(ctx, p.to.x, p.to.z, 3, p.color, 0.3); ink2d.disc(ctx, p.to.x, p.to.z, 1.8, p.color, 0.3); }
    // The crater: rings of light that get closer together.
    ink2d.disc(ctx, C.x, C.z, C.r + 1, '#2f9c94');
    for (let k = 0; k < 7; k++) ink2d.disc(ctx, C.x, C.z, C.r - 1.4 - k * 2.7, k % 2 ? '#2b8f8c' : '#37aba0');
    for (let k = 0; k < 7; k++) for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2 + k * 0.5, r = C.r - 1.4 - k * 2.7; ink2d.disc(ctx, C.x + Math.cos(a) * r, C.z + Math.sin(a) * r, 0.17, GLOW[k % 2 ? 0 : 2]); }
  };
}
const dropCut = (course) => (ctx, B = course.bounds) => { ctx.beginPath(); for (let x = B.minX; x < B.maxX; x += 0.5) for (let z = 16; z < 216; z += 0.5) if (course.drop(x + 0.25, z + 0.25) > 0.35 && course.out(x, z) < 2) ctx.rect(x, z, 0.52, 0.52); ctx.fill(); };

/** The anglerfish, facing back up the lane with its mouth open. */
function angler(course) {
  const A = course.angler, y = A.y, skin = '#5a4a72', dark = '#453a5c', s = new Sculpt(1.6);
  s.ball(0, y + 6.2, 98.5, 9, skin, { s: [1.08, 0.92, 0.95] }).ball(0, y + 5, 107, 6, skin, { s: [0.85, 0.9, 1.3] }).limb([[0, y + 5, 111, 3], [0, y + 5.4, 118, 1.6]], skin);
  s.limb([[-6.2, y + 7, 90.6, 1.8], [-3.6, y + 9.7, 88.8, 1.9], [0, y + 10.6, 88.2, 2], [3.6, y + 9.7, 88.8, 1.9], [6.2, y + 7, 90.6, 1.8]], dark); // top lip
  s.limb([[-6.4, y + 7, 90.6, 1.7], [-6.6, y + 3, 89.6, 1.9], [-6, y - 0.6, 89, 1.9]], dark).limb([[6.4, y + 7, 90.6, 1.7], [6.6, y + 3, 89.6, 1.9], [6, y - 0.6, 89, 1.9]], dark);
  s.carve((q) => q.ball(0, y + 3.8, 90.6, 5.2, '#7a1f3d', { s: [0.98, 1.08, 1.2], k: 0.6 }));
  for (const e of [-1, 1]) {
    s.ball(e * 5.6, y + 11.6, 92.6, 2, dark, { k: 0.5 });
    s.ball(e * 9.6, y + 4.4, 101, 3.4, '#7d68a0', { s: [0.9, 0.24, 0.75], rot: [0, e * 0.6, e * -0.5], k: 0.4 });
  }
  s.ball(0, y + 5.4, 121.5, 4.4, '#7d68a0', { s: [0.13, 1.1, 0.8], k: 0.5 });
  for (let i = 0; i < 5; i++) s.limb([[0, y + 13.6 - i * 0.4, 97 + i * 3, 0.5], [0, y + 16.4 - i * 0.7, 99.4 + i * 3, 0.16]], '#7d68a0', { k: 0.4 });
  // The rod.
  s.limb([[0, y + 13.6, 94, 0.8], [0, y + 17.4, 90.5, 0.5], [0, y + 18, 85, 0.36], [0, course.lure.y, course.lure.z, 0.26]], dark, { k: 0.5 });
  const g = new THREE.Group();
  g.add(s.mesh(0.5, { outline: 0.12, bump: (x, yy, z) => wobble(x, yy, z, 1.6) * 0.07, tint: (c, x, yy, z) => (c.r < 0.12 && wobble(x, yy, z, 0.9) > 0.5 ? '#7d68a0' : null) }));
  const teeth = [], eyes = [];
  for (let i = -5; i <= 5; i++) { const a = i * 0.27, l = 2.3 - Math.abs(i) * 0.12 + vary(i + 6) * 0.7; teeth.push(paint(cone(0.42, l, 6), '#f2fbe4', mat4(Math.sin(a) * 5.3, y + 9.4 - (1 - Math.cos(a)) * 5.2 - l / 2, 87.7 + Math.abs(i) * 0.22, Math.PI))); }
  for (const e of [-1, 1]) {
    for (let i = 0; i < 3; i++) teeth.push(paint(cone(0.42, 2, 6), '#f2fbe4', mat4(e * (5.1 - i * 0.1), y + 2 + i * 1.6, 88 + i * 0.3, 0, 0, e * 1.25)));
    eyes.push(paint(new THREE.SphereGeometry(1.45, 20, 14), '#d9ffe9', mat4(e * 5.6, y + 12, 91.5)));
    teeth.push(paint(new THREE.SphereGeometry(0.62, 14, 10), '#0b1020', mat4(e * 5.4, y + 11.9, 90.2)));
  }
  for (let i = 0; i < 22; i++) { const e = i % 2 ? 1 : -1, z = 92 + vary(i, 1) * 24, u = (z - 98) / 16; eyes.push(paint(new THREE.SphereGeometry(0.3, 8, 6), GLOW[0], mat4(e * (9.6 - Math.max(0, u) * 7) * 0.98, y + 6 + (vary(i, 2) - 0.5) * 2, z))); }
  g.add(solidMesh(teeth), litMesh(eyes));
  const throat = swirl(4.7, '#4a1030', '#c23a6b');
  throat.position.set(0, y + 3.9, A.mouth + 1); throat.rotation.y = Math.PI;
  g.add(throat);
  return { g, throat };
}
function lure(course) {
  const g = new THREE.Group(), L = course.lure.len;
  g.add(solidMesh([limb([[0, 0, 0, 0.26], [0.2, -L * 0.4, 0, 0.18], [-0.1, -L * 0.75, 0, 0.16], [0, -L + 1.2, 0, 0.3]], '#7d68a0', 7), ...Array.from({ length: 6 }, (_, i) => { const a = i * 1.05; return limb([[Math.cos(a) * 1.2, -L - 0.8, Math.sin(a) * 1.2, 0.14], [Math.cos(a) * 1.7, -L - 1.7, Math.sin(a) * 1.7, 0.05]], '#ffb84d', 5); })]));
  const orb = new THREE.Mesh(new THREE.SphereGeometry(1.55, 24, 18), new THREE.MeshBasicMaterial({ color: '#fff3a8' }));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(2.5, 24, 18), new THREE.MeshBasicMaterial({ color: '#ffe15a', transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending }));
  const light = new THREE.PointLight('#ffe9a0', 140, 42, 1.5);
  for (const m of [orb, halo, light]) { m.position.y = -L; g.add(m); }
  g.userData.halo = halo;
  return g;
}
/** A cave mouth where the anglerfish spits the ball out. */
function spout(course) {
  const p = course.portals[0].to, s = new Sculpt(0.8), g = new THREE.Group();
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; s.ball(p.x + Math.cos(a) * 4.8, p.y + 0.6 + Math.sin(a) * 5.6, p.z - 0.6, 1.5 + vary(i) * 0.6, i % 2 ? '#3c4f6e' : '#465c7e'); }
  g.add(s.mesh(0.36, { bump: (x, y, z) => wobble(x, y, z, 2) * 0.12 }));
  const m = swirl(4.4, '#4a1030', '#c23a6b');
  m.position.set(p.x, p.y + 3.4, p.z - 0.4);
  g.add(m);
  return { g, m };
}

/** An isopod curled up into a ball of plates. */
function isopod() {
  const s = new Sculpt(0.15).ball(0, 0, 0, 1.85, '#c9a7d8');
  const g = new THREE.Group(), ball = new THREE.Group();
  // Plates run round it, side to side, so that you can see it roll.
  ball.add(s.mesh(0.17, { outline: 0.07, tint: (c, x, y, z) => { const a = ((Math.atan2(y, x) / (Math.PI * 2)) * 11 + 11) % 1; return a < 0.12 ? '#6d4a86' : a > 0.7 ? '#e6cdf0' : Math.abs(z) > 1.45 ? '#8a63a4' : null; }, bump: (x, y) => (((Math.atan2(y, x) / (Math.PI * 2)) * 11 + 11) % 1 < 0.12 ? -0.1 : 0) }));
  const bits = [];
  for (const e of [-1, 1]) { bits.push(paint(new THREE.SphereGeometry(0.34, 12, 8), '#7dfbff', mat4(1.25, 0.9, e * 0.95))); for (let i = 0; i < 6; i++) { const a = -0.6 - i * 0.3; bits.push(limb([[Math.cos(a) * 1.6, Math.sin(a) * 1.6, e * 0.8, 0.12], [Math.cos(a) * 2, Math.sin(a) * 2, e * 1.5, 0.05]], '#e6cdf0', 5)); } }
  ball.add(litMesh(bits));
  g.add(ball); g.userData.ball = ball;
  return g;
}

/** A jellyfish hanging over its post: a clear bell, frilled arms and long strings. */
function jelly(p, i) {
  const g = new THREE.Group(), c = GLOW[i % 5], r = p.r * 1.35;
  const pts = Array.from({ length: 14 }, (_, k) => { const a = (k / 13) * 1.75; return new THREE.Vector2(Math.sin(a) * r, Math.cos(a) * r * 0.95); });
  const bell = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), new THREE.MeshToonMaterial({ color: c, emissive: c, emissiveIntensity: 0.55, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false }));
  const core = litMesh([0, 1, 2, 3].map((k) => paint(new THREE.TorusGeometry(r * 0.24, r * 0.07, 6, 16), '#ffffff', mat4(Math.cos(k * 1.571) * r * 0.36, r * 0.52, Math.sin(k * 1.571) * r * 0.36, Math.PI / 2))));
  const strings = [];
  for (let k = 0; k < 12; k++) { const a = k * 0.524, q = k % 3 ? 0.9 : 0.4, l = k % 3 ? 2.7 : 3; strings.push(limb(Array.from({ length: 7 }, (_, j) => [Math.cos(a) * r * q + Math.sin(j * 1.4 + k) * 0.13, -j / 6 * l, Math.sin(a) * r * q + Math.cos(j * 1.2 + k) * 0.13, (k % 3 ? 0.07 : 0.2) * (1 - j / 9)]), k % 3 ? c : '#ffffff', 5)); }
  const tails = litMesh(strings, { transparent: true, opacity: 0.85 });
  g.add(bell, core, tails);
  g.position.set(p.x, p.y + 3.1, p.z);
  g.userData = { bell, tails, y: p.y + 3.1 };
  return g;
}

function vent(p) {
  const s = new Sculpt(0.6);
  for (let i = 0; i < 11; i++) { const a = i * 0.571; s.ball(p.x + Math.cos(a) * (p.r + 0.7), p.y - 0.25, p.z + Math.sin(a) * (p.r + 0.7), 0.62 + vary(i, p.x) * 0.22, i % 2 ? '#3a4d6b' : '#46597a'); }
  const g = new THREE.Group();
  g.add(s.mesh(0.26, { outline: 0 }));
  const m = swirl(p.r, '#10263c', p.color), hold = new THREE.Group();
  hold.add(m); hold.position.set(p.x, p.y + 0.12, p.z); hold.rotation.x = -Math.PI / 2;
  g.add(hold);
  const plume = specks({ n: 110, box: [p.x - p.r * 0.6, p.x + p.r * 0.6, p.y, p.y + 26, p.z - p.r * 0.6, p.z + p.r * 0.6], color: p.color, size: 0.8, speed: 11, sway: 0.5, opacity: 0.8, additive: true });
  g.add(plume.pts);
  return { g, m, plume };
}
const smoker = (v) => {
  const s = new Sculpt(0.9), h = 11 + v * 4;
  s.limb([[0, -1, 0, 2.6], [0.5, h * 0.4, 0.2, 1.7], [-0.2, h, 0, 1.15]], '#4a4560').limb([[1.8, -1, 1, 1.8], [2.7, h * 0.5, 1.5, 1.05]], '#554e6e').limb([[-1.9, -1, -0.8, 1.6], [-2.6, h * 0.34, -1.2, 0.9]], '#403b54');
  for (const [x, y, z, r] of [[-0.2, h, 0, 0.75], [2.7, h * 0.5, 1.5, 0.66], [-2.6, h * 0.34, -1.2, 0.55]]) s.carve((q) => q.limb([[x, y - 0.6, z, r * 0.8], [x, y + 2.4, z, r]], '#ff7a3c', { k: 0.15 }));
  return s.geometry(0.5, { bump: (x, y, z) => wobble(x, y, z, 1.5) * 0.2 });
};
const worms = (p, i) => {
  const tubes = [], tips = [], n = 9;
  for (let k = 0; k < n; k++) {
    const a = k * 2.4, r = Math.sqrt(k / n) * p.r * 0.95, h = p.high * (0.7 + vary(k, i) * 0.45), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, X = x + Math.cos(a) * 0.35, Z = z + Math.sin(a) * 0.35;
    tubes.push(limb([[x, p.y - 0.3, z, 0.3], [X, p.y + h, Z, 0.36]], k % 2 ? '#e8e4d8' : '#cfcad8', 8));
    for (let j = 0; j < 6; j++) { const b = j * 1.05; tips.push(limb([[X, p.y + h - 0.1, Z, 0.14], [X + Math.cos(b) * 0.34, p.y + h + 0.7, Z + Math.sin(b) * 0.34, 0.12]], j % 2 ? '#ff4f6d' : '#ff8f9f', 5)); }
  }
  return { tubes, tips };
};
const glowcoral = (c) => { const s = new Sculpt(0.2); for (let i = 0; i < 7; i++) { const a = i * 0.9, r = 0.3 + (i % 3) * 0.35, h = 1.1 + vary(i, 7) * 1.7; s.limb([[Math.cos(a) * r * 0.4, -0.3, Math.sin(a) * r * 0.4, 0.2], [Math.cos(a) * r * 1.5, h, Math.sin(a) * r * 1.5, 0.15]], '#38507a').ball(Math.cos(a) * r * 1.5, h + 0.1, Math.sin(a) * r * 1.5, 0.34, c, { k: 0.05 }); } return s.geometry(0.2); };
const seapen = (c) => { const parts = [limb([[0, -0.3, 0, 0.2], [0.1, 1.6, 0, 0.16], [0.4, 3.4, 0, 0.06]], '#dfeaff', 6)]; for (let i = 0; i < 8; i++) for (const e of [-1, 1]) { const y = 0.9 + i * 0.32, l = 0.9 - Math.abs(i - 3) * 0.12; parts.push(limb([[0.1 + i * 0.03, y, 0, 0.09], [0.2 + i * 0.03, y + 0.5, e * l, 0.05]], c, 4)); } return merge(parts); };

/** A little yellow research submarine with its lights on. */
function submarine() {
  const s = new Sculpt(0.4), Y = '#ffc93c', g = new THREE.Group();
  s.ball(0, 0, 0, 2.6, Y, { s: [1, 0.95, 1.55] }).ball(0, 2.5, -0.3, 1.05, Y, { s: [0.9, 1, 1.2] }).limb([[0, 3.3, -0.4, 0.16], [0, 4.6, -0.4, 0.16], [0, 4.7, 0.3, 0.2]], '#8a93a5', { k: 0.1 });
  s.limb([[-1.8, -2.6, -2.2, 0.26], [-1.8, -2.6, 2.2, 0.26]], '#8a93a5', { k: 0.1 }).limb([[1.8, -2.6, -2.2, 0.26], [1.8, -2.6, 2.2, 0.26]], '#8a93a5', { k: 0.1 });
  g.add(s.mesh(0.27, { outline: 0.08, tint: (c, x, y, z) => (c.r > 0.8 && Math.abs(z + 1.4) < 0.3 ? '#e2504a' : null) }));
  g.add(litMesh([paint(new THREE.SphereGeometry(1.7, 22, 16), '#bdf6ff', mat4(0, 0.2, 2.7)), paint(new THREE.SphereGeometry(0.42, 12, 8), '#fffbd8', mat4(-1.7, -1.2, 3)), paint(new THREE.SphereGeometry(0.42, 12, 8), '#fffbd8', mat4(1.7, -1.2, 3))]));
  for (const e of [-1, 1]) { const b = new THREE.Mesh(new THREE.ConeGeometry(3.4, 20, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#fff6c8', transparent: true, opacity: 0.13, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); b.position.set(e * 1.7, -3.6, 12.6); b.rotation.x = -Math.PI / 2 + 0.24; g.add(b); }
  const prop = solidMesh([0, 1, 2].map((k) => paint(new THREE.SphereGeometry(0.8, 10, 6), '#8a93a5', mat4(Math.cos(k * 2.09) * 0.7, Math.sin(k * 2.09) * 0.7, 0, 0, 0, k * 2.09, 1, 0.35, 0.14))));
  prop.position.z = -4.4; g.add(prop); g.userData.prop = prop;
  return g;
}
/** A giant squid that drifts about over the Abyss. */
function squid() {
  const s = new Sculpt(0.7), c = '#e2566a', g = new THREE.Group();
  s.limb([[0, 0, 0, 1.9], [0, 0, -5, 2.1], [0, 0, -10, 0.5]], c);
  for (const e of [-1, 1]) s.ball(e * 2, 0, -8.6, 1.9, c, { s: [1, 0.15, 1], k: 0.4 });
  s.ball(0, 0, 1.6, 1.8, '#c74058');
  g.add(s.mesh(0.42, { outline: 0.1, tint: (k, x, y, z) => (wobble(x, y, z, 1.4) > 0.45 ? '#ff93a0' : null) }));
  g.add(litMesh([-1, 1].flatMap((e) => [paint(new THREE.SphereGeometry(0.85, 16, 12), '#fff7c8', mat4(e * 1.5, 0.3, 1.9)), paint(new THREE.SphereGeometry(0.45, 12, 8), '#141022', mat4(e * 2, 0.35, 2.1))])));
  const arms = Array.from({ length: 10 }, (_, i) => { const a = i * 0.628, l = i % 5 ? 7 : 13, m = solidMesh([limb([[0, 0, 0, 0.5], [0, 0.4, l * 0.35, 0.4], [0, -0.3, l * 0.7, 0.26], [0, 0.3, l, i % 5 ? 0.08 : 0.5]], i % 2 ? c : '#c74058', 7)]); m.position.set(Math.cos(a) * 1.1, Math.sin(a) * 1.1, 2.6); m.userData.a = a; g.add(m); return m; });
  g.userData.arms = arms;
  return g;
}

export default function build(course, theme) {
  const group = new THREE.Group(), glow = lit();
  group.add(carpet(course, theme, groundPaint(course), { edge: 0.62, cut: (ctx) => dropCut(course)(ctx) }));
  // Dark kerbs beaded with light, and walls of volcanic glass to bank off.
  group.add(sweepRails(course, 'bumperwall', KERB, (i, a) => (i === 0 || i === 9 ? '#2c4260' : i === 4 || i === 5 ? (Math.floor(a / 1.6) % 2 ? '#7a63b8' : '#6652a0') : Math.floor(a / 1.6) % 2 ? '#4d6590' : '#435a84')));
  group.add(drawBanks(course, 'glassbank', ['#5fd8e8', '#4a8fd0', '#7fe9f0', '#5a78d8'], '#d9fbff', '#2f4f8c'));
  const beads = [];
  course.rails.filter((r) => r.kind === 'bumperwall').forEach((r, n) => r.pts.forEach((p, i) => beads.push({ x: p[0] - p[3] * 0.1, y: p[1] + 0.2, z: p[2] - p[4] * 0.1, c: Math.floor(n * 1.7 + i / 7) % 5 })));
  GLOW.forEach((c, k) => { const own = beads.filter((b) => b.c === k); if (own.length) group.add(instances(own, new THREE.SphereGeometry(0.24, 8, 6), new THREE.MeshBasicMaterial({ color: c }), (p) => p, { shadow: false })); });

  const has = (kind) => course.props.filter((p) => p.kind === kind);
  const rock = (v) => new Sculpt(0.6).ball(0, 0.4, 0, 1.3, '#3a4f70', { s: [1.2, 0.95, 1] }).ball(0.9, 0.2, 0.5, 0.9, '#324564').ball(-0.7, 0.9, 0.2 + v, 0.8, '#435a80').geometry(0.34, { bump: (x, y, z) => wobble(x, y, z, 1.7 + v) * 0.14, tint: (c, x, y, z, n) => (n.y > 0.72 && wobble(x, y, z, 2.5) > 0.1 ? '#6a58a8' : null) });
  group.add(drawReef(course, { rock }), drawProps(course, 'smoker', [smoker(0), smoker(1)]), drawProps(course, 'glowcoral', GLOW.map(glowcoral), glow, { shadow: false }), drawProps(course, 'seapen', GLOW.map(seapen), glow, { shadow: false }));
  const w = has('tubeworms').map(worms);
  group.add(solidMesh(w.flatMap((q) => q.tubes)), litMesh(w.flatMap((q) => q.tips)));

  const fish = angler(course), exit = spout(course), vents = course.pads.map(vent), jellies = course.posts.map(jelly);
  group.add(fish.g, exit.g, ...vents.map((v) => v.g), ...jellies);
  const balls = [];
  let bait = null;
  const pose = drawMovers(course, group, { lure: () => (bait = lure(course)), isopod: (m) => { const o = isopod(); balls.push({ m, o }); return o; } });
  // The holes in the wall that the isopods roll out of.
  const dens = new Sculpt(0.8);
  for (const m of course.movers.filter((q) => q.id === 'isopod')) { dens.ball(m.x - 1.4, m.y + 0.2, m.z, 3.6, '#3a4f70', { s: [0.9, 1, 1.1] }).ball(m.x - 3, m.y - 0.8, m.z + 2.6, 2.6, '#324564').ball(m.x - 3, m.y - 0.8, m.z - 2.6, 2.6, '#435a80'); dens.carve((q) => q.limb([[m.x - 0.6, m.y, m.z, 2.2], [m.x + 6, m.y, m.z, 2.4]], '#141d30', { k: 0.3 })); }
  group.add(dens.mesh(0.42, { bump: (x, y, z) => wobble(x, y, z, 1.7) * 0.14 }));

  const sub = submarine(), kraken = squid();
  kraken.scale.setScalar(1.5);
  group.add(sub, kraken);
  const shoal = shoals([
    { c: [0, 24, 60], r: 24, n: 26, sp: 0.2, col: ['#7dfbff', '#1b5f9a', '#b6ff6a'], s: 0.8 }, { c: [-40, 16, 215], r: 26, n: 26, sp: -0.17, col: ['#ff8fe6', '#6a2f8f', '#ffd6f6'], s: 0.8 }, { c: [40, 18, 130], r: 20, n: 20, sp: 0.22, col: ['#ffd98a', '#a3541c', '#ffb84d'], s: 0.8 },
  ], glow);
  // Marine snow, always falling.
  const snow = specks({ n: 900, box: [-130, 100, -34, 44, -50, 310], color: '#bcd9ff', size: 0.26, speed: -0.9, sway: 0.5, opacity: 0.7 });
  const deep = instances(Array.from({ length: 90 }, (_, i) => ({ x: -80 + vary(i, 1) * 130, y: -30 + vary(i, 2) * 26, z: i % 2 ? 98 + vary(i, 3) * 28 : 178 + vary(i, 3) * 32, s: 0.16 + vary(i, 4) * 0.26 })), new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: '#54e8ff' }), (p) => p, { shadow: false });
  group.add(shoal.group, snow.pts, deep);
  for (const [x, y, z, c, k] of [[0, 9, 150, '#ff9a5c', 260], [-4, 8, 240, '#ff8fe6', 260], [course.crater.x, 7, course.crater.z, '#6affe0', 240]]) { const l = new THREE.PointLight(c, k, 46, 1.5); l.position.set(x, y, z); group.add(l); }

  return {
    group,
    update(t, tick) {
      const k = tick ?? t * 60;
      pose(t, tick);
      bait.userData.halo.scale.setScalar(1 + Math.sin(t * 5) * 0.12);
      fish.throat.rotation.z = t * 1.5; exit.m.rotation.z = -t * 1.5;
      for (const v of vents) { v.m.rotation.z = t * 2.2; v.plume.update(t); }
      // No slipping: it turns as far as it has rolled.
      for (const { m, o } of balls) o.userData.ball.rotation.z = -(moverPos(m, k).x - m.x) / 1.9;
      jellies.forEach((j, i) => { const u = Math.sin(t * 2.2 + i * 1.3); j.userData.bell.scale.set(1 + u * 0.1, 1 - u * 0.12, 1 + u * 0.1); j.position.y = j.userData.y + u * 0.22; j.userData.tails.rotation.y = Math.sin(t * 0.8 + i) * 0.4; });
      const a = t * 0.1; sub.position.set(42 + Math.cos(a) * 16, 17 + Math.sin(t * 0.7) * 0.8, 232 + Math.sin(a) * 26); sub.rotation.y = Math.atan2(-Math.sin(a) * 16, Math.cos(a) * 26); sub.userData.prop.rotation.z = t * 9;
      const b = t * 0.07 + 1; kraken.position.set(-30 + Math.cos(b) * 34, 24 + Math.sin(t * 0.5) * 2.5, 160 + Math.sin(b) * 40); kraken.rotation.y = Math.atan2(Math.sin(b) * 34, -Math.cos(b) * 40);
      kraken.userData.arms.forEach((m, i) => { m.rotation.x = Math.sin(t * 1.4 + i) * 0.16 - Math.sin(m.userData.a) * 0.12; m.rotation.y = Math.cos(t * 1.2 + i) * 0.16 + Math.cos(m.userData.a) * 0.12; });
      shoal.update(t); snow.update(t);
    },
  };
}
