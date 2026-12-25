// Coral Reef scenery: the wreck, giant clams, the octopus, turtles, anemones and coral, the current's streaks, shafts of
// light, bubbles, shoals and a manta ray. Colliders live in shared/courses/reef.js; this only draws.
import * as THREE from 'three';
import { cyl, cone, ico, box, vary, instances, drawProps, specks, solidMesh, vcolMat, paint, merge, mat4, limb, sweepRails, carpet, ink2d } from '../wild-kit.js';
import { Sculpt, inked, wobble } from '../sculpt.js';
import { drawMovers } from '../adventure-decor-kit.js';
import { pathLen } from '../../../shared/courses/wild.js';
import { pointAlong } from '../../../shared/math.js';

const CORALS = ['#ff6f91', '#ff9e5e', '#c77dff', '#ffd166', '#ff5d6c'];
const shade = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
const pale = (hex, k = 0.5) => '#' + new THREE.Color(hex).lerp(new THREE.Color('#fff6ea'), k).getHexString();

function groundPaint(course) {
  const G = course.green, L = pathLen(course.current);
  return (ctx, B) => {
    ctx.fillStyle = '#f3dfa6'; ctx.fillRect(B.x0, B.z0, B.x1 - B.x0, B.z1 - B.z0);
    // Rippled sand.
    ctx.lineWidth = 0.28; ctx.strokeStyle = '#e4c98a';
    for (let z = B.z0; z < B.z1; z += 1.7) { ctx.beginPath(); for (let x = B.x0; x <= B.x1; x += 1.4) ctx.lineTo(x, z + Math.sin(x * 0.55 + Math.sin(z * 0.6) * 2) * 0.42 + Math.sin(x * 0.17 + z) * 0.5); ctx.stroke(); }
    // Shells and starfish pressed into it.
    for (let i = 0; i < 260; i++) {
      const x = B.x0 + vary(i, 1) * (B.x1 - B.x0), z = B.z0 + vary(i, 2) * (B.z1 - B.z0), c = ['#ffb59e', '#fff6e0', '#d9b8f0', '#ffd98a'][i % 4], r = 0.22 + vary(i, 3) * 0.2;
      if (i % 5) ink2d.disc(ctx, x, z, r, c);
      else for (let k = 0; k < 5; k++) { const a = k * 1.257 + i; ink2d.poly(ctx, [[x, z], [x + Math.cos(a) * r * 2.6, z + Math.sin(a) * r * 2.6]], '#ff9466', r * 0.9); }
    }
    ctx.fillStyle = '#ff7f6a'; ctx.fillRect(-9.6, -13, 19.2, 20);
    ctx.fillStyle = '#ff9e80'; ctx.fillRect(-9, -12.4, 18, 18.8);
    ctx.fillStyle = '#fff1dc'; ctx.fillRect(-9, -0.25, 18, 0.5);
    // Planks in the wreck.
    const W = course.wreck;
    for (let x = -8.4, i = 0; x < 8.4; x += 1.4, i++) { ctx.fillStyle = i % 2 ? '#8f6b4c' : '#9c7655'; ctx.fillRect(x, W.z0 - 3, 1.4, W.z1 - W.z0 + 6); ctx.fillStyle = '#6f5038'; ctx.fillRect(x, W.z0 - 3, 0.14, W.z1 - W.z0 + 6); for (let k = 0; k < 8; k++) ctx.fillRect(x, W.z0 + vary(i, k) * 44, 1.4, 0.16); }
    // The current: a band of blue, with arrows.
    const lane = course.current.filter((p, i, a) => { const d = pathLen(a.slice(0, i + 1)); return i > 0 && d > 15 && d < L - 12; });
    ink2d.poly(ctx, lane, '#7fd3ea', 15); ink2d.poly(ctx, lane, '#5cc0e2', 11.5);
    ink2d.arrows(ctx, lane, '#d8f8ff', { every: 8, size: 2 });
    // The ramp.
    const R = course.ramp;
    for (let z = R.z0, i = 0; z < R.z1 + 2; z += 2, i++) { ctx.fillStyle = i % 2 ? '#f7a354' : '#ffbe6e'; ctx.fillRect(-9.8, z, 19.6, 2); }
    ink2d.arrows(ctx, [[0, R.z0 - 8], [0, R.z1]], '#fff6dc', { every: 5, size: 2.4, width: 1 });
    ink2d.arrows(ctx, [[-14, 200], [-78, 200]], '#ff9e80', { every: 10 });
    ink2d.arrows(ctx, [[G.x, 194], [G.x, 112]], '#ff9e80', { every: 10 });
    // Sea grass round the green, and the sand dollar with its five petals.
    ink2d.disc(ctx, G.x, G.z, G.r + 1, '#4fc98d'); ink2d.disc(ctx, G.x, G.z, G.r - 2, '#5fd99b'); ink2d.disc(ctx, G.x, G.z, G.r - 5.6, '#4fc98d');
    ink2d.disc(ctx, G.x, G.z, 9.8, '#e2c79a'); ink2d.disc(ctx, G.x, G.z, 9.2, '#fff0d2');
    for (let k = 0; k < 5; k++) { const a = k * 1.2566 + 0.3, x = Math.cos(a), z = Math.sin(a); ctx.save(); ctx.translate(G.x + x * 5.8, G.z + z * 5.8); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(0, 0, 2.6, 1.15, 0, 0, 7); ctx.strokeStyle = '#d3ad79'; ctx.lineWidth = 0.34; ctx.stroke(); ctx.restore(); }
  };
}

// The wreck of a galleon: planked sides that curve up and in, ribs overhead where the deck has rotted away, a broken
// bow and a stern gallery. You go in at the bow.
function wreck(course) {
  const W = course.wreck, parts = [], n = 26, hw = W.hw, wood = ['#8a5f3d', '#7c5435', '#966a45', '#6f4a2f'];
  const half = (u) => hw + 0.6 + Math.sin(Math.PI * Math.min(1, 0.18 + u * 0.8)) * 0.9; // bulges amidships
  const rows = [[0, -1.6], [0.7, 0.6], [1.25, 2.6], [1.3, 4.4], [0.9, 6], [0.35, 7.4]];
  for (const s of [-1, 1]) for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < n; i++) {
    // Holes where the planking has gone.
    if ((r > 1 && vary(i, r * 7 + s) < 0.16) || (r === 4 && vary(i, 3 + s) < 0.35)) continue;
    const z0 = W.z0 - 3 + (i / n) * (W.z1 - W.z0 + 6), z1 = W.z0 - 3 + ((i + 1) / n) * (W.z1 - W.z0 + 6), u0 = i / n, u1 = (i + 1) / n;
    const [o0, y0] = rows[r], [o1, y1] = rows[r + 1], x = s * ((half(u0) + half(u1)) / 2 + (o0 + o1) / 2);
    const tilt = Math.atan2(o1 - o0, y1 - y0);
    for (const k of [0, 1]) parts.push(paint(box(0.32, Math.hypot(o1 - o0, y1 - y0) / 2 - 0.07, z1 - z0 + 0.06), wood[Math.floor(vary(i * 3 + k, r + s) * 4)], mat4(x + s * (k - 0.5) * (o1 - o0) / 2, (y0 + y1) / 2 + (k - 0.5) * (y1 - y0) / 2, (z0 + z1) / 2, 0, s * (half(u1) - half(u0)) / (z1 - z0), -s * tilt)));
  }
  // Ribs: great curved timbers, some snapped off.
  for (let i = 0; i <= 8; i++) {
    const z = W.z0 - 2 + (i / 8) * (W.z1 - W.z0 + 4), w = half(i / 8);
    for (const s of [-1, 1]) {
      const whole = vary(i, s + 5) > 0.35, pts = [[s * (w + 0.1), -1, z, 0.42], [s * (w + 1.5), 3, z, 0.42], [s * (w + 1), 7, z, 0.38], [s * (w - 1.6), 10, z, 0.34]];
      if (whole) pts.push([s * (w - 4.6), 12, z, 0.3]);
      parts.push(limb(pts, i % 2 ? '#5f4029' : '#6b4a30', 6));
    }
    if (i % 4 === 1) parts.push(limb([[-w - 0.8, 7.6, z, 0.4], [w + 0.8, 7.6, z, 0.4]], '#6b4a30', 6));
  }
  // Rails along the top, the bowsprit and a figurehead post at the way in, and a stern gallery at the way out.
  for (const s of [-1, 1]) {
    parts.push(limb(Array.from({ length: 9 }, (_, i) => [s * (half(i / 8) + 0.35), 7.55, W.z0 - 3 + (i / 8) * (W.z1 - W.z0 + 6), 0.34]), '#a87a50', 6));
    parts.push(limb([[s * (hw + 1.2), 0, W.z0 - 3, 0.7], [s * (hw + 1.4), 5, W.z0 - 4.4, 0.7], [s * 5, 9.6, W.z0 - 7, 0.6], [0, 11.6, W.z0 - 9, 0.55]], '#6b4a30', 7));
    parts.push(paint(box(2.2, 9, 1), '#7c5435', mat4(s * (hw + 2), 5, W.z1 + 3.4)), paint(box(2.6, 0.6, 1.4), '#d8a748', mat4(s * (hw + 2), 9.7, W.z1 + 3.4)), paint(box(1.1, 1.6, 0.3), '#ffe08a', mat4(s * (hw + 2), 6.8, W.z1 + 4)));
  }
  parts.push(limb([[0, 11.4, W.z0 - 8.6, 0.5], [0, 14.6, W.z0 - 17, 0.22]], '#a87a50', 7), paint(box(hw * 2 + 6.4, 1.7, 1.1), '#8a5f3d', mat4(0, 11, W.z1 + 3.4)), paint(box(hw * 2 + 7, 0.5, 1.5), '#d8a748', mat4(0, 12, W.z1 + 3.4)));
  for (let i = -2; i <= 2; i++) parts.push(paint(box(1.5, 0.8, 0.3), '#ffe08a', mat4(i * 3, 11, W.z1 + 4)));
  // One mast still stands; the other has come down across the reef.
  parts.push(limb([[hw + 1, 0, 40, 0.7], [hw - 0.6, 14, 41, 0.55], [hw - 1.4, 23, 42, 0.35]], '#a87a50', 8), limb([[hw - 8, 16.4, 41, 0.3], [hw + 6, 17.4, 41.6, 0.3]], '#8a5f3d', 6));
  parts.push(limb([[-hw - 1, 7.6, 50, 0.55], [-hw - 14, 3.4, 58, 0.45], [-hw - 24, 1.4, 64, 0.3]], '#a87a50', 8));
  const g = new THREE.Group();
  g.add(solidMesh(parts));
  // What is left of the sail.
  const sail = new THREE.PlaneGeometry(12, 9, 12, 9), p = sail.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), p.getY(i) - (p.getY(i) < -3 ? vary(i, 4) * 2.4 : 0), Math.sin(p.getX(i) * 0.5) * 0.6 + (4.5 - p.getY(i)) * 0.14);
  const cloth = new THREE.Mesh(paint(sail, (x, y) => (Math.floor((x + 6) / 2.4) % 2 ? '#e9dfc4' : '#d95f52')), vcolMat({ side: THREE.DoubleSide }));
  cloth.position.set(hw - 1, 12.2, 41.4); cloth.castShadow = true;
  g.add(cloth);
  return { g, cloth };
}
function cargo(p, i) {
  if (i % 2) {
    // A strapped treasure chest, gold spilling out.
    const r = p.r, parts = [paint(box(r * 1.7, r * 1.1, r * 1.5), '#8a4f33', mat4(0, r * 0.5, 0)), paint(cyl(r * 0.75, r * 0.75, r * 1.7, 14), '#9c5d3d', mat4(0, r * 1.6, r * 0.45, 0.5, 0, Math.PI / 2, 1, 1, 0.7))];
    for (const s of [-0.6, 0, 0.6]) parts.push(paint(box(0.24, r * 1.16, r * 1.56), '#e0ae45', mat4(s * r * 1.2, r * 0.5, 0)));
    for (let k = 0; k < 26; k++) parts.push(paint(cyl(0.2, 0.2, 0.08, 9), k % 3 ? '#ffd24a' : '#fff0a0', mat4((vary(k, 1) - 0.5) * r * 1.5, r * 1.1 + vary(k, 2) * 0.35, (vary(k, 3) - 0.6) * r * 1.2, vary(k, 4) * 2, 0, vary(k, 5) * 2)));
    return merge(parts).applyMatrix4(mat4(p.x, p.y, p.z, 0, 0.5));
  }
  const h = p.high * 0.86, pts = [[0, 0], [0.8, 0], [0.98, h * 0.3], [1, h * 0.5], [0.98, h * 0.7], [0.8, h], [0, h]].map(([r, y]) => new THREE.Vector2(r * p.r, y));
  const parts = [paint(new THREE.LatheGeometry(pts, 18), (x, y, z) => (Math.floor(((Math.atan2(z, x) + Math.PI) / Math.PI) * 9) % 2 ? '#a06a3c' : '#8c5a31'))];
  for (const y of [0.14, 0.4, 0.6, 0.86]) parts.push(paint(new THREE.TorusGeometry(p.r * (Math.abs(y - 0.5) > 0.3 ? 0.9 : 1.0), 0.1, 6, 20), '#6d7480', mat4(0, h * y, 0, Math.PI / 2, 0, 0, 1, 1, 1.6)));
  return merge(parts).applyMatrix4(mat4(p.x, p.y, p.z));
}

// A clam's shell: a scalloped fan, hinge at the origin, lips at -z.
function shell(w, len, dome, a, b) {
  const nu = 36, nv = 9, g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, v = 0.5 - p.getY(i), ang = u * 1.15, r = v * (1 + 0.05 * Math.cos(u * 22) * v), wave = Math.cos(u * 22) * 0.16 * v;
    p.setXYZ(i, Math.sin(ang) * r * w * 1.05, Math.sin(Math.min(1, v * 1.02) * Math.PI * 0.62) * dome * (1 - u * u * 0.35) + wave, -Math.cos(ang * 0.9) * r * len);
  }
  return paint(g, (x, y, z) => { const u = Math.atan2(x / w, -z / len); return Math.cos(u * 21) > 0 ? a : b; });
}
function clamParts() {
  const both = vcolMat({ side: THREE.DoubleSide });
  const top = new THREE.Group(), bottom = new THREE.Group();
  const up = shell(4.1, 6.6, 1.5, '#b48ae0', '#e0c4fa');
  top.add(solidMesh([up], both));
  // The curtain at the lip, teeth of shell hanging down to the sand.
  const teeth = [];
  for (let i = -5; i <= 5; i++) teeth.push(paint(cone(0.42, 4.6 - Math.abs(i) * 0.14, 6), i % 2 ? '#b48ae0' : '#e0c4fa', mat4(i * 0.62, -1.9, -5.8 + Math.abs(i) * 0.08, Math.PI, 0, 0, 1, 1, 0.8)));
  for (const s of [-1, 1]) teeth.push(paint(new THREE.SphereGeometry(0.62, 14, 10), '#ffffff', mat4(s * 1.3, 2, -4.6)), paint(new THREE.SphereGeometry(0.32, 12, 8), '#22223a', mat4(s * 1.36, 2.12, -5.1)));
  top.add(solidMesh(teeth));
  bottom.add(solidMesh([shell(4, 6.6, -0.35, '#9a72c9', '#c9a6ec')], both));
  const lip = new Sculpt(0.3).limb([[-3.1, 0.05, -3.6, 0.22], [-1.8, 0.05, -5.4, 0.26], [0, 0.05, -6.2, 0.26], [1.8, 0.05, -5.4, 0.26], [3.1, 0.05, -3.6, 0.22]], '#ff8fb1');
  bottom.add(lip.mesh(0.16, { outline: 0 }));
  return { top, bottom };
}

function octopus(course) {
  const O = course.octo, skin = '#e8604c', dark = '#c4453b', under = '#ffb59a';
  const s = new Sculpt(1.6);
  s.ball(0, 9.6, 2.5, 6, skin, { s: [1, 1.12, 1.05] }).ball(0, 4, 0, 5, skin, { s: [1.15, 0.8, 1] }).ball(0, 13.4, 5.6, 4, skin);
  for (const e of [-1, 1]) s.ball(e * 2.7, 7.6, -4.2, 1.9, dark, { k: 0.5 }).limb([[e * 4.5, 9.9, -3.4, 0.6], [e * 1.4, 9.2, -4.6, 0.5]], dark, { k: 0.4 });
  // Arms that lie coiled on the sand.
  for (const [a, l, c] of [[0.2, 13, 1], [0.9, 12, -1], [Math.PI - 0.2, 13, -1], [Math.PI - 0.9, 12, 1], [1.57, 11, 1]]) {
    const pts = [];
    for (let i = 0; i <= 12; i++) { const u = i / 12, b = a + c * u * u * 2.2, r = 3 + u * l * (1 - u * 0.25); pts.push([Math.cos(b) * r, 1.5 - u * 0.9 + Math.sin(u * 7) * 0.35, Math.sin(b) * r, 1.8 * (1 - u) + 0.28]); }
    s.limb(pts, skin, { k: 1 });
  }
  const g = new THREE.Group();
  g.add(s.mesh(0.42, { outline: 0.1, tint: (c, x, y, z, n) => (n.y < -0.35 ? under : wobble(x, y, z, 1.1) > 0.52 && y > 2 ? dark : null) }));
  const eyes = [];
  for (const e of [-1, 1]) eyes.push(paint(new THREE.SphereGeometry(1.45, 18, 12), '#fffbe8', mat4(e * 2.7, 7.7, -5)), paint(box(1.5, 0.5, 0.4), '#22182a', mat4(e * 2.6, 7.6, -6.3)));
  // A stolen captain's hat.
  eyes.push(paint(cyl(4.6, 4.8, 0.5, 20), '#27304f', mat4(0.6, 15.4, 0.8, -0.35, 0, 0.12)), paint(new THREE.SphereGeometry(2.9, 18, 10, 0, 7, 0, 1.57), '#27304f', mat4(0.55, 15.5, 0.9, -0.35, 0, 0.12)), paint(new THREE.TorusGeometry(2.95, 0.28, 8, 24), '#ffd24a', mat4(0.55, 15.8, 0.8, Math.PI / 2 - 0.35, 0.12)));
  g.add(solidMesh(eyes));
  g.position.set(O.x, course.heightAt(O.x, O.z + 4) - 0.6, O.z + 4);
  return g;
}
function sweeper(course) {
  const L = course.octo.arm, pts = [], s = new Sculpt(0.5);
  for (let i = 0; i <= 14; i++) { const u = i / 14; pts.push([Math.sin(u * 5) * 0.32, Math.sin(u * 4 + 1) * 0.25 * u, -3 + u * (L + 3), 1.35 - u * 0.75]); }
  s.limb(pts, '#e8604c').ball(0.2, 0.3, L - 0.2, 0.75, '#e8604c');
  const parts = [s.geometry(0.24, { tint: (c, x, y, z) => (y < -0.35 ? '#ffb59a' : Math.sin(z * 1.5) > 0.78 ? '#c4453b' : null) })];
  for (let i = 0; i < 9; i++) for (const e of [-1, 1]) { const u = (i + 1) / 10, r = 0.42 - u * 0.2; parts.push(paint(new THREE.TorusGeometry(r, r * 0.42, 6, 10), '#ffd9c6', mat4(e * 0.5 * (1.2 - u * 0.6) + Math.sin(u * 5) * 0.32, -0.95 + u * 0.5, u * L, Math.PI / 2 - 0.3, 0, e * 0.7))); }
  return inked(merge(parts), 0.07);
}

function turtle() {
  const g = new THREE.Group(), s = new Sculpt(0.4), skin = '#6fc27a';
  s.ball(0, 0, 0, 2.1, '#3f8f5f', { s: [1, 0.72, 1.12] }).ball(0, -0.35, 0, 2.15, '#e7cf8f', { s: [1.02, 0.42, 1.14], k: 0.15 });
  s.ball(0, 0.35, 2.9, 0.85, skin, { s: [0.9, 0.85, 1.1] }).limb([[0, 0, 1.8, 0.55], [0, 0.3, 2.8, 0.5]], skin).limb([[0, -0.3, -2, 0.35], [0, -0.35, -3, 0.08]], skin);
  // Plates on its back.
  const plate = (c, x, y, z) => {
    if (y < 0.12 || z > 2.1 && y < 1) return null;
    const a = Math.atan2(x, z), r = Math.hypot(x, z / 1.12), ring = r < 0.85 ? 0 : 1, edge = ring ? Math.abs(Math.sin(a * 3)) < 0.14 || Math.abs(r - 0.85) < 0.1 : false;
    return edge ? '#2c6b47' : ring ? '#4ea56e' : '#66bd80';
  };
  g.add(s.mesh(0.17, { tint: plate, outline: 0.06 }));
  g.add(solidMesh([-1, 1].flatMap((e) => [paint(new THREE.SphereGeometry(0.24, 12, 8), '#ffffff', mat4(e * 0.6, 0.75, 3.25)), paint(new THREE.SphereGeometry(0.13, 10, 6), '#1c2333', mat4(e * 0.7, 0.8, 3.42))])));
  const fins = [[-1, 1.2, 1], [1, 1.2, 1], [-1, -1.5, 0.6], [1, -1.5, 0.6]].map(([e, z, k]) => {
    const f = new THREE.Group(), q = new Sculpt(0.2);
    q.ball(e * 1.3 * k, 0, -0.5 * k, 1.5 * k, skin, { s: [1.1, 0.16, 0.5], rot: [0, e * 0.5, 0] });
    f.add(q.mesh(0.15, { outline: 0.05, tint: (c, x, y, zz) => (wobble(x * 3, 0, zz * 3, 1) > 0.25 ? '#4f9c60' : null) }));
    f.position.set(e * 1.6, -0.3, z);
    f.userData.e = e;
    g.add(f);
    return f;
  });
  return { g, fins };
}

// Springy anemones: a fat striped stalk and a crown of soft tentacles that sway.
function anemones(course) {
  const g = new THREE.Group(), tops = [];
  course.posts.forEach((p, i) => {
    const color = CORALS[(i * 2) % 5], s = new Sculpt(0.5), h = p.h;
    s.limb([[0, -0.4, 0, p.r * 1.1], [0, h * 0.4, 0, p.r * 0.86], [0, h * 0.8, 0, p.r * 0.95]], color);
    const stalk = s.mesh(0.2, { tint: (c, x, y, z) => (Math.sin(Math.atan2(z, x) * 9) > 0.45 ? pale(color, 0.35) : null) });
    const parts = [];
    for (let k = 0; k < 30; k++) {
      const a = k * 2.4, r = Math.sqrt((k + 0.5) / 30) * p.r * 0.95, o = r / p.r, len = 1.5 + vary(k, i) * 0.6;
      const x = Math.cos(a), z = Math.sin(a);
      parts.push(limb([[x * r, 0, z * r, 0.2], [x * (r + o * 0.5), len * 0.55, z * (r + o * 0.5), 0.18], [x * (r + o * 1.2), len, z * (r + o * 1.2), 0.15]], pale(color, 0.45), 6), paint(ico(0.24, 1), pale(color, 0.9), mat4(x * (r + o * 1.2), len + 0.05, z * (r + o * 1.2))));
    }
    const top = solidMesh(parts);
    top.position.y = h * 0.95;
    const one = new THREE.Group();
    one.add(stalk, top);
    one.position.set(p.x, p.y, p.z);
    g.add(one); tops.push(top);
  });
  return { g, tops };
}

// ---- coral, all sculpted once per colour and planted many times

function branchcoral(color, k) {
  const s = new Sculpt(0.25);
  const grow = (x, y, z, dx, dy, dz, l, r, d, n) => {
    const X = x + dx * l, Y = y + dy * l, Z = z + dz * l;
    s.limb([[x, y, z, r], [X, Y, Z, r * 0.78]], d ? color : pale(color, 0.35));
    if (!d) return;
    for (let i = 0; i < 2 + (d > 1); i++) { const a = n * 2.1 + i * 2.2 + k, t = 0.75; const vx = dx + Math.cos(a) * t, vy = dy + 0.45, vz = dz + Math.sin(a) * t, m = Math.hypot(vx, vy, vz); grow(X, Y, Z, vx / m, vy / m, vz / m, l * 0.82, r * 0.78, d - 1, n * 3 + i); }
  };
  grow(0, -0.3, 0, 0, 1, 0, 1.1, 0.4, 2, 1);
  return s.geometry(0.3);
}
function fancoral(color) {
  const s = new Sculpt(0.16);
  s.limb([[0, -0.3, 0, 0.3], [0, 0.7, 0, 0.2]], color);
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.27, l = 3 - Math.abs(i) * 0.13, p = (r) => [Math.sin(a) * r, 0.5 + Math.cos(a) * r, Math.sin(i * 1.3) * 0.06];
    s.limb([[...p(0.1), 0.15], [...p(l * 0.6), 0.12], [...p(l), 0.09]], color);
    if (i < 4) for (const r of [1.1, 1.8, 2.45]) { const b = (i + 1) * 0.27; s.limb([[...p(r), 0.08], [Math.sin(b) * (r + 0.18), 0.5 + Math.cos(b) * (r + 0.18), 0, 0.08]], pale(color, 0.35)); }
  }
  return s.geometry(0.21);
}
function tubecoral(color) {
  const s = new Sculpt(0.35);
  const t = Array.from({ length: 6 }, (_, i) => { const a = i * 1.1, r = i ? 0.8 : 0; return [Math.cos(a) * r, Math.sin(a) * r, 1.3 + vary(i, 9) * 1.6]; });
  for (const [x, z, h] of t) s.limb([[x * 0.6, -0.3, z * 0.6, 0.36], [x * 1.15, h, z * 1.15, 0.5]], color);
  for (const [x, z, h] of t) s.carve((q) => q.limb([[x * 1.1, h * 0.75, z * 1.1, 0.3], [x * 1.18, h + 0.7, z * 1.18, 0.36]], shade(color, 0.42), { k: 0.1 }));
  return s.geometry(0.27, { tint: (c, x, y) => (c.r + c.g + c.b > 0.9 && Math.sin(y * 9) > 0.7 ? pale(color, 0.3) : null) });
}
function tablecoral(color) {
  const s = new Sculpt(0.4);
  s.limb([[0, -0.4, 0, 0.6], [0.1, 1.4, 0, 0.36]], shade(color, 0.8));
  s.ball(0.1, 1.75, 0, 2.3, color, { s: [1, 0.13, 0.9] }).ball(0.6, 2.5, 0.2, 1.4, pale(color, 0.2), { s: [1, 0.15, 1] }).limb([[0.2, 1.6, 0, 0.3], [0.6, 2.5, 0.2, 0.25]], shade(color, 0.8));
  return s.geometry(0.32, { bump: (x, y, z) => wobble(x, y, z, 3.2) * 0.05 });
}
function braincoral(p) {
  const R = p.r, s = new Sculpt(0.2).ball(0, R * 0.75, 0, R, '#f4577f');
  const maze = (x, y, z) => Math.sin(x * 5 / R + Math.sin(z * 6 / R) * 1.3 + Math.sin(y * 5 / R)) * Math.cos(y * 4 / R + Math.sin(x * 5 / R));
  return s.geometry(0.13, { tint: (c, x, y, z) => (maze(x, y, z) > 0.12 ? '#ffa3bb' : null), bump: (x, y, z) => (maze(x, y, z) > 0.12 ? 0.05 : -0.07) }).applyMatrix4(mat4(p.x, p.y, p.z));
}
function kelp(v) {
  const parts = [];
  for (let k = 0; k < 3; k++) {
    const h = 6 + k * 1.8 + v, a = k * 2.1, n = 9;
    const pts = Array.from({ length: n }, (_, i) => { const u = i / (n - 1); return [Math.cos(a) * 0.5 + Math.sin(u * 5 + a) * 0.6 * u, u * h - 0.3, Math.sin(a) * 0.5 + Math.cos(u * 4 + a) * 0.5 * u, 0.13 * (1 - u * 0.6)]; });
    parts.push(limb(pts, '#2f8a55', 5));
    for (let i = 1; i < n; i++) { const e = i % 2 ? 1 : -1; parts.push(paint(new THREE.SphereGeometry(0.55, 7, 5), i % 3 ? '#4fb86f' : '#3a9a5f', mat4(pts[i][0] + e * 0.5 * Math.cos(a), pts[i][1], pts[i][2] + e * 0.5 * Math.sin(a), 0, -a, e * 0.6, 1.1, 0.42, 0.14))); }
  }
  return merge(parts);
}
function reefrock(v) {
  const s = new Sculpt(0.6);
  s.ball(0, 0.4, 0, 1.3, '#6f8aa0', { s: [1.2, 0.95, 1] }).ball(0.9, 0.2, 0.5, 0.9, '#5f7a92').ball(-0.7, 0.9, 0.2 + v, 0.8, '#7f9ab0');
  return s.geometry(0.34, { bump: (x, y, z) => wobble(x, y, z, 1.7 + v) * 0.14, tint: (c, x, y, z, n) => (n.y > 0.72 ? (wobble(x, y, z, 2.5) > 0 ? '#e58ab0' : '#a9d39a') : null) });
}
const fishGeo = (color, stripe, fin) => new Sculpt(0.12)
  .ball(0, 0, 0, 0.62, color, { s: [0.45, 0.85, 1.3] }).ball(0, 0, -0.95, 0.4, fin, { s: [0.14, 1.2, 0.7] }).ball(0, 0.55, -0.1, 0.36, fin, { s: [0.16, 0.8, 1.2] }).ball(0, -0.5, -0.1, 0.28, fin, { s: [0.16, 0.8, 1] })
  .ball(0.26, 0.14, 0.45, 0.1, '#15151f', { k: 0.01 }).ball(-0.26, 0.14, 0.45, 0.1, '#15151f', { k: 0.01 })
  .geometry(0.17, { tint: (c, x, y, z) => (Math.abs(z - 0.18) < 0.12 || Math.abs(z + 0.3) < 0.1 ? stripe : null) });

export default function build(course, theme) {
  const group = new THREE.Group(), mat = vcolMat(), soft = vcolMat({ side: THREE.DoubleSide });
  group.add(carpet(course, theme, groundPaint(course), { edge: 0.62, cut: (ctx) => { const T = course.trench; ctx.fillRect(-15, T.z0 - 0.4, 32, T.z1 - T.z0 + 0.8); } }));

  // Walls: rounded coral rock with a scalloped crust that changes colour along its length.
  const kerb = [[-0.45, -3.2], [-0.52, -0.9], [-0.6, -0.8], [-0.72, -0.5], [-0.66, -0.12], [-0.35, 0.14], [0, 0.22], [0.35, 0.14], [0.66, -0.12], [0.72, -0.6], [0.6, -3.2]];
  group.add(sweepRails(course, 'bumperwall', kerb, (i, a) => (i === 0 || i === 9 ? (Math.floor(a / 1.3) % 2 ? '#8a6fae' : '#7d63a0') : Math.floor(a / 1.75) % 2 ? CORALS[Math.floor(a / 14) % 5] : pale(CORALS[Math.floor(a / 14) % 5], 0.35))));
  // Mother-of-pearl to bank off.
  group.add(sweepRails(course, 'shellbank', [[-0.45, -5], [-0.5, -0.3], [-0.2, 0.1], [0.4, 0.1], [0.8, -0.6], [0.9, -5]], (i, a) => (i === 0 ? ['#fbe8f4', '#dff4f6', '#f4e6ff', '#fff6df'][Math.floor(a / 1.1) % 4] : i < 3 ? '#ffb7cf' : '#c79ac0')));
  const knobs = [];
  course.rails.filter((r) => r.kind === 'bumperwall').forEach((r, n) => r.pts.forEach((p, i) => { if (vary(i, n) > 0.45) knobs.push({ x: p[0] + p[3] * 0.4, y: p[1] - 0.1, z: p[2] + p[4] * 0.4, s: 0.5 + vary(i, n + 9) * 0.5, rot: i, c: Math.floor(vary(i, n + 5) * 5) }); }));
  const knob = new Sculpt(0.25).ball(0, 0, 0, 0.8, '#fff').ball(0.6, 0.15, 0.3, 0.5, '#fff').ball(-0.5, 0.25, -0.3, 0.55, '#fff').geometry(0.36, { bump: (x, y, z) => wobble(x, y, z, 4) * 0.06 });
  CORALS.forEach((c, k) => { const own = knobs.filter((q) => q.c === k); if (own.length) group.add(instances(own, knob, vcolMat({ color: c }), (q) => q)); });

  const ship = wreck(course);
  group.add(ship.g, solidMesh(course.props.filter((p) => p.kind === 'cargo').map(cargo)));
  group.add(drawProps(course, 'branchcoral', CORALS.slice(0, 4).map(branchcoral)), drawProps(course, 'fancoral', CORALS.slice(0, 4).map(fancoral), soft), drawProps(course, 'tubecoral', CORALS.slice(1).map(tubecoral)), drawProps(course, 'tablecoral', [CORALS[0], '#5ad1c0', CORALS[2]].map(tablecoral)));
  group.add(drawProps(course, 'kelp', [kelp(0), kelp(1.5)], soft, { shadow: false }), drawProps(course, 'reefrock', [reefrock(0), reefrock(0.5)]));
  group.add(solidMesh(course.props.filter((p) => p.kind === 'braincoral').map(braincoral), mat));

  // Clams, the rocks between them and the coral arch that carries their hinges.
  const clams = course.clams.map((c) => { const k = clamParts(); k.bottom.position.set(c.x, 0.06, c.z + 3.4); group.add(k.bottom); return k; });
  const rocks = new Sculpt(0.8);
  for (const r of course.solids.filter((q) => q.kind === 'clamrock')) rocks.box(r.x, 1.7, r.z, [1, 3.1, 4], '#8a6fae', { r: 0.8 }).ball(r.x, 5, r.z + 3, 1.5, '#7d63a0', { s: [0.9, 1, 0.9] }).ball(r.x, 4.8, r.z - 2.6, 1.1, '#9a80be');
  rocks.limb([[-14, 5.7, course.clams[0].z + 3.6, 0.75], [14, 5.7, course.clams[0].z + 3.6, 0.75]], '#7d63a0');
  group.add(rocks.mesh(0.32, { bump: (x, y, z) => wobble(x, y, z, 1.4) * 0.12, tint: (c, x, y, z) => (wobble(x, y, z, 1.9) > 0.56 ? '#ff9ab8' : null) }));

  group.add(octopus(course));
  const turtles = [];
  let nClam = 0;
  const pose = drawMovers(course, group, { clam: () => clams[nClam++].top, arm: () => sweeper(course), turtle: () => { const t = turtle(), g = new THREE.Group(); g.add(t.g); turtles.push(t); return g; } });
  const turtleMovers = course.movers.filter((m) => m.id === 'turtle');
  const anem = anemones(course);
  group.add(anem.g);

  // The current: pale streaks racing along the lane.
  const L = pathLen(course.current), streakGeo = new THREE.PlaneGeometry(0.3, 3.4).rotateX(-Math.PI / 2);
  const N = 50, streaks = new THREE.InstancedMesh(streakGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), N);
  streaks.frustumCulled = false;
  group.add(streaks);

  // Shafts of sunlight from the surface, and lights down in the Abyss.
  const shafts = [];
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(cyl(1.5 + vary(i) * 2, 5 + vary(i, 1) * 4, 80, 10).toNonIndexed(), new THREE.MeshBasicMaterial({ color: 0xc9fff4, transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    m.position.set(-110 + vary(i, 2) * 180, 36, -10 + i * 17);
    m.rotation.set(0.12, 0, -0.22);
    shafts.push(m);
    group.add(m);
  }
  const deep = instances(Array.from({ length: 40 }, (_, i) => ({ x: -42 + vary(i, 1) * 56, y: -13 + vary(i, 2) * 8, z: course.trench.z0 + 3 + vary(i, 3) * 16, s: 0.16 + vary(i, 4) * 0.2 })), ico(1, 1), new THREE.MeshBasicMaterial({ color: 0x7df9ff }), (p) => p, { shadow: false });
  group.add(deep);

  // Shoals circle over the reef; each fish keeps its place in its shoal.
  const shoals = [
    { c: [0, 13, 100], r: 27, n: 24, sp: 0.16, col: ['#ffb703', '#ffffff', '#ff8500'] }, { c: [-44, 10, 60], r: 15, n: 18, sp: -0.24, col: ['#4cc9f0', '#1d3557', '#ffd166'] },
    { c: [-60, 15, 170], r: 24, n: 22, sp: 0.2, col: ['#ff6b6b', '#ffe8d6', '#ff9e5e'] },
  ].map((s) => { const m = new THREE.InstancedMesh(fishGeo(...s.col), mat, s.n); m.frustumCulled = false; group.add(m); return { ...s, m }; });

  const manta = new THREE.Group();
  const ray = new Sculpt(0.5).ball(0, 0, 0, 1.7, '#33527d', { s: [1.1, 0.4, 1.7] }).limb([[0, 0, -2.4, 0.22], [0, 0.1, -5, 0.12], [0, 0, -8, 0.05]], '#33527d').limb([[0.8, 0, 2.3, 0.3], [0.7, -0.1, 3.5, 0.16]], '#33527d').limb([[-0.8, 0, 2.3, 0.3], [-0.7, -0.1, 3.5, 0.16]], '#33527d');
  manta.add(ray.mesh(0.24, { tint: (c, x, y) => (y < -0.12 ? '#e8f1fa' : null) }));
  const wings = [-1, 1].map((e) => {
    const w = new THREE.Group();
    w.add(new Sculpt(0.4).ball(e * 2, 0, 0.3, 2.4, '#3f6494', { s: [1, 0.12, 0.85] }).limb([[e * 2.5, 0, 0.5, 0.42], [e * 5.6, 0, -0.7, 0.1]], '#3f6494', { k: 0.9 }).mesh(0.24, { tint: (c, x, y) => (y < -0.05 ? '#e8f1fa' : Math.abs(x) > 1.5 && wobble(x, y, 0, 2) > 0.5 ? '#8fb1dc' : null) }));
    manta.add(w);
    return w;
  });
  manta.scale.setScalar(1.8);
  group.add(manta);

  const bubbles = specks({ n: 420, box: [-130, 70, -8, 34, -20, 230], color: 0xdffaff, size: 0.36, speed: 2.4, sway: 0.7, opacity: 0.65 });
  group.add(bubbles.pts);

  const o = new THREE.Object3D();
  return {
    group,
    update(t, tick) {
      const k = tick ?? t * 60;
      pose(t, tick);
      turtles.forEach((q, i) => {
        // Face the way it is swimming, and paddle.
        const m = turtleMovers[i], u = ((k / 60 / m.period + (m.offset || 0)) % 1 + 1) % 1, dir = u < 0.5 ? 1 : -1, turn = Math.max(-1, Math.min(1, Math.sin(u * Math.PI * 2) * 4));
        q.g.rotation.set(0, Math.PI / 2 * turn, Math.sin(t * 2) * 0.06); void dir;
        q.fins.forEach((f, n) => { f.rotation.z = f.userData.e * Math.sin(t * 3.4 + (n > 1 ? 1.6 : 0)) * 0.55; });
      });
      anem.tops.forEach((m, i) => { m.rotation.set(Math.sin(t * 1.4 + i) * 0.12, 0, Math.cos(t * 1.1 + i * 2) * 0.12); });
      ship.cloth.rotation.x = Math.sin(t * 0.8) * 0.06;
      for (let i = 0; i < N; i++) {
        const a = 15 + ((vary(i, 1) * (L - 29) + t * 12) % (L - 29)), p = pointAlong(course.current, a), q = pointAlong(course.current, a + 1);
        const tx = q.x - p.x, tz = q.z - p.z, off = (vary(i, 2) - 0.5) * 12;
        o.position.set(p.x + tz * off, 0, p.z - tx * off);
        o.position.y = course.heightAt(o.position.x, o.position.z) + 0.1;
        o.rotation.set(0, Math.atan2(tx, tz), 0);
        o.scale.setScalar(Math.max(0.01, Math.min(1, (a - 15) / 6, (L - 14 - a) / 6)));
        o.updateMatrix();
        streaks.setMatrixAt(i, o.matrix);
      }
      streaks.instanceMatrix.needsUpdate = true;
      o.scale.setScalar(1.2);
      for (const s of shoals) {
        for (let i = 0; i < s.n; i++) {
          const a = t * s.sp + vary(i, 3) * 1.5, r = s.r + (vary(i, 4) - 0.5) * 7;
          o.position.set(s.c[0] + Math.cos(a) * r, s.c[1] + (vary(i, 5) - 0.5) * 4 + Math.sin(t + i) * 0.3, s.c[2] + Math.sin(a) * r);
          o.rotation.set(0, Math.atan2(-Math.sin(a) * s.sp, Math.cos(a) * s.sp) + Math.sin(t * 7 + i) * 0.12, 0);
          o.updateMatrix();
          s.m.setMatrixAt(i, o.matrix);
        }
        s.m.instanceMatrix.needsUpdate = true;
      }
      const b = t * 0.08;
      manta.position.set(-35 + Math.cos(b) * 70, 23 + Math.sin(t * 0.4) * 2, 110 + Math.sin(b) * 90);
      manta.rotation.y = Math.atan2(-Math.sin(b) * 70, Math.cos(b) * 90);
      wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(t * 1.5) * 0.35; });
      shafts.forEach((m, i) => { m.material.opacity = 0.05 + 0.035 * Math.sin(t * 0.6 + i * 1.7); });
      bubbles.update(t);
    },
  };
}
