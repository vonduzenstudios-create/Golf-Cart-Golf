// Spinosaur Swamp scenery: the sleeping spinosaur and its sail, lunging crocodiles, giant hopping frogs, lily pads, the
// creek, the hollow log and the cypress forest. Colliders live in shared/courses/swamp.js; this only draws.
import * as THREE from 'three';
import { cone, vary, instances, drawProps, solidMesh, vcolMat, paint, merge, mat4, sweepRails, carpet, ink2d, specks, glowMat } from '../wild-kit.js';
import { Sculpt, inked, wobble, glaze, skin } from '../sculpt.js';
import { terrainFor, moverPos } from '../../../shared/sim.js';
import { ball, eye, fern, hollowLog, rod } from '../dino-kit.js';

const HIDE = '#5f8f8a', HIDE2 = '#416b6c', BELLY = '#e6d6a4', SAIL = '#e8743f', SAIL2 = '#ffc05a', SAIL3 = '#b9402f';
const CROC = '#7d9450', CROC2 = '#566b38';

function lily(ctx, x, z, r, a, [rim, base, vein]) {
  ink2d.disc(ctx, x, z, r + 0.15, rim);
  ink2d.disc(ctx, x, z, r - 0.4, base);
  for (let i = 0; i < 14; i++) { const b = a + 0.3 + (i / 14) * 5.7; ink2d.poly(ctx, [[x, z], [x + Math.cos(b) * (r - 0.8), z + Math.sin(b) * (r - 0.8)]], vein, 0.2); }
  ink2d.disc(ctx, x, z, r * 0.52, vein, 0.14);
}
function groundPaint(course) {
  const L = course.lagoon, P = course.pad, RX = course.riverX, C = course.creek;
  return (ctx, V) => {
    ctx.fillStyle = '#8ab84a'; ctx.fillRect(V.x0, V.z0, V.x1 - V.x0, V.z1 - V.z0);
    for (let i = 0; i < 700; i++) { ctx.beginPath(); ctx.ellipse(V.x0 + vary(i, 1) * (V.x1 - V.x0), V.z0 + vary(i, 2) * (V.z1 - V.z0), 0.8 + vary(i, 3) * 2.2, 0.5 + vary(i, 4) * 1.2, i, 0, 7); ctx.fillStyle = i % 2 ? '#80ad43' : '#96c356'; ctx.fill(); }
    for (let i = 0; i < 1800; i++) { const x = V.x0 + vary(i, 5) * (V.x1 - V.x0), z = V.z0 + vary(i, 6) * (V.z1 - V.z0); ink2d.poly(ctx, [[x, z + 0.3], [x + (vary(i, 7) - 0.5) * 0.4, z - 0.3]], i % 2 ? '#6c9a38' : '#b0d66c', 0.12); }
    // The boardwalk: planks, nails, and warning paint where the crocodiles come out.
    for (let z = -20, i = 0; z < L.z0 + 1; z += 1.5, i++) { ctx.fillStyle = ['#a87a4a', '#9a6d40', '#b58756', '#a3744a'][(i * 7) % 4]; ctx.fillRect(-12, z, 24, 1.36); ctx.fillStyle = '#6f4a2c'; ctx.fillRect(-12, z + 1.36, 24, 0.14); for (const x of [-7.6, -7.2, 7.2, 7.6]) ink2d.disc(ctx, x, z + 0.68, 0.09, '#5a3c24'); }
    ctx.fillStyle = '#7a3a24'; ctx.fillRect(-9.6, -13, 19.2, 20); ctx.fillStyle = '#c96a3c'; ctx.fillRect(-9, -12.4, 18, 18.8); ctx.fillStyle = '#ffe9c0'; ctx.fillRect(-9, -0.25, 18, 0.5);
    for (const c of course.crocs) { for (let x = -9; x < 9; x += 1.8) for (const z of [c.z - 3.4, c.z + 2.8]) ink2d.poly(ctx, [[x, z], [x + 0.9, z], [x + 1.5, z + 0.6], [x + 0.6, z + 0.6]], '#ffcf4a'); ink2d.arrows(ctx, [[c.side * 8.4, c.z], [c.side * -2, c.z]], '#d8543a', { every: 3.2, size: 1.3 }); }
    // The bog and its lily pads.
    ctx.fillStyle = '#3f5134'; ctx.fillRect(-L.x - 1, L.z0 + 1, L.x * 2 + 2, L.z1 - L.z0 - 2);
    for (let i = 0; i < 90; i++) { ctx.beginPath(); ctx.ellipse(-L.x + vary(i, 1) * L.x * 2, L.z0 + vary(i, 2) * (L.z1 - L.z0), 1 + vary(i, 3) * 2, 0.4 + vary(i, 4), 0, 0, 7); ctx.fillStyle = i % 2 ? '#4a5f3c' : '#36462e'; ctx.fill(); }
    course.lilies.forEach(([x, z, r], i) => lily(ctx, x, z, r, i * 1.7, i % 2 ? ['#2f7a48', '#57b25a', '#8ed67a'] : ['#2f7a48', '#4aa656', '#80cc74']));
    ink2d.arrows(ctx, [[-2, 77], [-10, 84]], '#fff3cf', { every: 5, size: 1.3 }); ink2d.arrows(ctx, [[3, 77], [10, 85]], '#fff3cf', { every: 5, size: 1.3 });
    // Round the sail.
    const B = course.bend;
    for (let k = 0; k < 5; k++) { const a = 0.3 + k * 0.62, p = (b) => [B.x + Math.cos(b) * (B.r + 2), B.z + Math.sin(b) * (B.r + 2)]; ink2d.arrows(ctx, [p(a), p(a + 0.1)], '#fff3cf', { every: 2.4 }); }
    // The creek bed; the running water is drawn over it.
    ctx.fillStyle = '#7a8f58'; ctx.fillRect(RX - 17, C.z0 - 3, 34, C.z1 - C.z0 + 5);
    ctx.fillStyle = '#3f9f98'; ctx.fillRect(RX - 17, C.z0, 34, C.z1 - C.z0);
    // Past the frogs.
    for (const f of course.frogs) { ink2d.disc(ctx, f.x, f.z, 3, '#5f8a36'); ink2d.disc(ctx, f.x, f.z, 3, '#ffcf4a', 0.35); }
    ink2d.arrows(ctx, [[RX - 8, 50], [RX - 17, 50]], '#fff3cf', { every: 5 }); ink2d.arrows(ctx, [[-90, 50], [-99, 50]], '#fff3cf', { every: 5 });
    lily(ctx, P.x, P.z, P.r + 1, 3.6, ['#2f7a48', '#58b868', '#8ee07e']);
    ink2d.disc(ctx, P.x, P.z, P.r - 1, '#ff9ac0', 0.35);
  };
}

/** Running water over part of the terrain, with streaks that slide the way it flows. */
function runningWater(course, inside, [base, streak], speed) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 15; i++) for (const o of [-128, 0]) { x.fillStyle = streak; x.globalAlpha = 0.5 + vary(i, 4) * 0.5; x.beginPath(); x.ellipse(6 + vary(i, 1) * 116, vary(i, 2) * 128 + o + 30, 1.6 + vary(i, 3) * 2, 10 + vary(i, 5) * 16, 0, 0, 7); x.fill(); }
  const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace;
  const { positions: P, indices: I } = terrainFor(course), pos = [], uv = [];
  for (let i = 0; i < I.length; i += 3) { const v = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3]; if (!v.some((k) => inside(P[k], P[k + 2]))) continue; for (const k of v) { pos.push(P[k], P[k + 1] + 0.1, P[k + 2]); uv.push(P[k] / 9, P[k + 2] / 9); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0.86, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  return { mesh, update: (t) => { map.offset.y = (t * speed) % 1; } };
}

// ---- the spinosaur, curled round the outside of the bend. Its sail stands on the wall.
function spinosaur(course) {
  const B = course.bend, y = course.top, R = B.r + 9.6, g = new THREE.Group();
  const at = (a, r) => [B.x + Math.cos(a) * r, B.z + Math.sin(a) * r];
  // Sail: tall in the middle, dipping between the spines.
  const n = 84, rings = [], top = (u) => 3.4 + 12.5 * Math.sin(Math.min(1, Math.max(0, u)) * Math.PI) ** 0.75, spines = 21;
  for (let i = 0; i <= n; i++) {
    const u = i / n, a = 0.03 + u * (Math.PI - 0.06), h = top(u) - Math.abs(Math.sin(u * spines * Math.PI)) * 0.55, ring = [];
    for (let k = 0; k <= 9; k++) { const f = k / 9, [x, z] = at(a, R - 0.5 + 0.8 * f * f); ring.push([x, y - 0.4 + f * h, z]); }
    rings.push(ring);
  }
  const color = (x, yy, z) => { const u = (Math.atan2(z - B.z, x - B.x) - 0.03) / (Math.PI - 0.06), f = (yy - y) / top(u), w = f + Math.sin(u * 42) * 0.035; return w > 0.9 ? SAIL3 : w > 0.62 ? SAIL2 : w > 0.5 ? SAIL3 : Math.sin(u * spines * 6.283) > 0.75 ? '#d2602f' : SAIL; };
  const sail = new THREE.Mesh(skin(rings, color), vcolMat({ side: THREE.DoubleSide }));
  sail.castShadow = sail.receiveShadow = true;
  g.add(sail);
  const ribs = [];
  for (let i = 0; i <= spines; i++) { const u = i / spines, a = 0.03 + u * (Math.PI - 0.06), h = top(u), p = (f, r) => { const [x, z] = at(a, R - 0.55 + 0.8 * f * f); return [x, y - 0.4 + f * h, z, r]; }; ribs.push(rod([p(0, 0.26), p(0.5, 0.2), p(1.05, 0.08)], '#8f3324', 6)); }
  g.add(solidMesh(ribs));
  // The body behind it, its neck coming round to a head that rests beside the lane, and the tail trailing off.
  const s = new Sculpt(2), body = [];
  for (let i = 0; i <= 16; i++) { const u = i / 16, a = -0.1 + u * (Math.PI + 0.2), [x, z] = at(a, R + 3); body.push([x, y + 0.4 + Math.sin(u * 3.14) * 1.3, z, 1.9 + 2.7 * Math.sin(u * 3.14) ** 0.8]); }
  const [tx, tz] = at(Math.PI + 0.1, R + 3);
  s.limb(body, HIDE).limb([[tx, y + 0.4, tz, 1.9], [tx - 3, 0.6, tz - 14, 1.3], [tx - 9, 0.3, tz - 26, 0.8], [tx - 17, 0.6, tz - 32, 0.2]], HIDE);
  for (const [a, e] of [[0.75, 1], [2.4, 1]]) { const [x, z] = at(a, R + 7), [fx, fz] = at(a - 0.1, R + 10.4); s.ball(x, y + 0.8, z, 2.9, HIDE, { s: [1, 0.9, 1] }).limb([[x, y + 0.6, z, 1.8], [fx, 0.8, fz, 1.1], [fx + 1.6 * e, 0.4, fz - 2.4, 0.9]], HIDE); }
  g.add(s.mesh(0.8, { outline: 0.12, tint: (c, x, yy, z, nn) => (nn.y < -0.25 ? BELLY : wobble(x, yy, z, 0.6) > 0.42 ? HIDE2 : null) }));
  const h = new Sculpt(0.8);
  h.ball(0, 1.9, 0, 2, HIDE, { s: [0.95, 0.95, 1.3] }).limb([[0, 1.7, -1.4, 1.6], [0, 1.45, -5, 1.05], [0, 1.4, -8.6, 0.95], [0, 1.2, -9.6, 0.8]], HIDE).limb([[0, 0.6, -0.6, 1.1], [0, 0.4, -5, 0.72], [0, 0.4, -8.8, 0.7]], BELLY, { k: 0.25 }).limb([[0, 2.9, 0.4, 0.5], [0, 3.4, -1.2, 0.4], [0, 2.8, -2.8, 0.2]], SAIL, { k: 0.3 }).limb([[1.2, 1.9, 2.4, 1.8], [3, 1.9, 6.5, 2.1]], HIDE);
  const parts = [h.geometry(0.28, { tint: (c, x, yy, z, nn) => (nn.y > 0.1 && wobble(x, yy, z, 0.9) > 0.45 ? HIDE2 : null) })];
  for (const e of [-1, 1]) { for (let i = 0; i < 9; i++) parts.push(paint(cone(0.17, 0.95 - (i % 2) * 0.3, 6), '#fffaf0', mat4(e * (0.95 - i * 0.015), 0.95, -2.6 - i * 0.78, Math.PI, 0, e * 0.12))); parts.push(glaze(ball(0.17), '#2a3a3a', mat4(e * 0.42, 2.3, -7.6))); }
  const awake = [-1, 1].flatMap((e) => eye(e * 1.55, 2.7, -0.9, 0.52, e * 0.8, 0.1, -0.5, '#ffe98a')), head = new THREE.Group();
  head.add(inked(merge(parts), 0.1), solidMesh(awake));
  const lids = solidMesh([-1, 1].map((e) => glaze(ball(0.6), HIDE2, mat4(e * 1.55, 2.76, -0.9))));
  head.add(lids);
  const [hx, hz] = at(-0.1, R + 3);
  head.position.set(hx - 2.8, course.heightAt(hx - 2.8, hz - 6) + 0.2, hz - 7); head.rotation.y = 0.1;
  g.add(head);
  return { g, head, lids };
}

function crocodile() {
  const g = new THREE.Group(), top = new THREE.Group();
  const tint = (c, x, y, z, n) => (n.y < -0.3 ? BELLY : n.y > 0.1 && Math.sin(x * 2.2 + wobble(x, y, z, 1.2)) > 0.4 ? CROC2 : null);
  const b = new Sculpt(0.6).limb([[-1, 0, 0, 1.45], [2, 0.1, 0, 1.9], [7, 0.2, 0, 2.3], [12, 0, 0, 1.8], [17, -0.6, 1.4, 0.9], [22, -1, 4, 0.2]], CROC).box(-2.6, -0.85, 0, [2.5, 0.42, 1.15], CROC, { r: 0.38, k: 0.3 });
  for (const e of [-1, 1]) b.limb([[3.4, -0.2, e * 1.6, 0.9], [2.8, -1.2, e * 2.9, 0.55], [1.8, -1.5, e * 3.1, 0.6]], CROC);
  const parts = [b.geometry(0.32, { tint })];
  for (let i = 0; i < 9; i++) for (const e of [-1, 0, 1]) parts.push(paint(cone(0.42, 1, 4), CROC2, mat4(1 + i * 1.5, 1.95 + Math.sin((i / 9) * 3) * 0.5 - Math.abs(e) * 0.3, e * 0.95)));
  for (let i = 0; i < 6; i++) for (const e of [-1, 1]) parts.push(paint(cone(0.17, 0.7, 5), '#fffaf0', mat4(-4.7 + i * 0.72, -0.2, e * 0.92)));
  parts.push(glaze(new THREE.SphereGeometry(1, 12, 8), '#e8788a', mat4(-2.6, -0.5, 0, 0, 0, 0, 2.1, 0.16, 0.7)));
  g.add(inked(merge(parts), 0.09));
  const h = new Sculpt(0.5).ball(-0.4, 0.25, 0, 1.35, CROC, { s: [1.1, 0.75, 1.1] }).box(-3, 0.05, 0, [2.5, 0.5, 1.2], CROC, { r: 0.42 }).ball(-5.1, 0.35, 0, 0.75, CROC, { s: [0.9, 0.75, 1.3] });
  for (const e of [-1, 1]) h.ball(-0.5, 1, e * 0.85, 0.62, CROC, { k: 0.3 });
  const hp = [h.geometry(0.24, { tint: (c, x, y, z, n) => (n.y > 0.2 && Math.sin(x * 2.6) > 0.55 ? CROC2 : null) })];
  for (const e of [-1, 1]) { hp.push(...eye(-0.8, 1.2, e * 1.02, 0.4, -0.5, 0.1, e * 0.75, '#ffe16a')); for (let i = 0; i < 7; i++) hp.push(paint(cone(0.18, 0.85 - (i % 2) * 0.25, 5), '#fffaf0', mat4(-5 + i * 0.68, -0.65, e * 1.0, Math.PI))); }
  top.add(inked(merge(hp), 0.08));
  top.position.set(0.4, 0.55, 0);
  g.add(top);
  return { g, top };
}
function frog(c1, c2) {
  const g = new THREE.Group();
  const s = new Sculpt(0.6).ball(0, 0, 0, 2.1, c1, { s: [1.05, 0.86, 1.1] }).ball(0, 0.7, 1.2, 1.5, c1, { s: [1.15, 0.72, 0.9] }).ball(0, -0.4, 0.6, 1.7, '#fbeeb4', { s: [1, 0.72, 0.9], k: 0.3 });
  for (const e of [-1, 1]) s.ball(e * 0.95, 1.7, 1.1, 0.68, c1, { k: 0.35 });
  const parts = [s.geometry(0.26, { tint: (c, x, y, z, n) => (n.y > 0.15 && wobble(x, y, z, 1.3) > 0.42 ? c2 : null) }), glaze(new THREE.TorusGeometry(1.42, 0.07, 5, 20, 2.4), '#5a3a2a', mat4(0, 0.75, 0.98, Math.PI / 2 + 0.1, 0, 0.37))];
  for (const e of [-1, 1]) parts.push(...eye(e * 1.05, 1.95, 1.3, 0.54, e * 0.45, 0.1, 0.8, '#fff2a8'));
  g.add(inked(merge(parts), 0.08));
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([e, f]) => {
    const l = new Sculpt(0.3).limb(f > 0 ? [[0, 0, 0, 0.55], [e * 0.4, -0.8, 0.4, 0.4], [e * 0.4, -1.5, 0.6, 0.34]] : [[0, 0, 0, 0.8], [e * 0.9, 0, 0.7, 0.65], [e * 1, -1.1, -0.5, 0.42], [e * 1, -1.5, 0.6, 0.34]], c1);
    for (let i = -1; i <= 1; i++) l.limb([[e * (f > 0 ? 0.4 : 1), -1.55, 0.6, 0.24], [e * (f > 0 ? 0.4 : 1) + i * 0.5, -1.62, 1.35, 0.2]], c2, { k: 0.1 });
    const m = l.mesh(0.2, { outline: 0.06 }); m.position.set(e * 1.4, -0.2, f > 0 ? 0.9 : -0.8); g.add(m);
    return { m, f };
  });
  return { g, legs };
}

function cypress(v) {
  const s = new Sculpt(0.7), T = '#7a6350';
  s.limb([[0, 1, 0, 1], [0.2, 6, 0, 0.6], [0.1, 11, 0.2, 0.4]], T);
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + v; s.limb([[0, 3, 0, 0.6], [Math.cos(a) * 1.1, 1, Math.sin(a) * 1.1, 0.4], [Math.cos(a) * 1.9, -1, Math.sin(a) * 1.9, 0.34]], T, { k: 0.4 }); }
  const parts = [s.geometry(0.62, { tint: (c, x, y, z) => (Math.sin(Math.atan2(z, x) * 7 + y * 0.4) > 0.5 ? '#604c3e' : null) })];
  for (let i = 0; i < 5; i++) {
    const a = i * 1.9 + v, r = i ? 2 : 0, y = 9.6 + (i % 3) * 1.1 + (i ? 0 : 1.8), g = new THREE.IcosahedronGeometry(2.3 - i * 0.16, 1);
    parts.push(paint(g, (x, yy) => (yy > y + 0.5 ? '#7fae58' : yy > y - 0.5 ? '#648f4a' : '#4f7842'), mat4(Math.cos(a) * r, y, Math.sin(a) * r, i, i * 2, 0, 1.2, 0.62, 1.2)));
    // Hanging moss.
    for (let k = 0; k < 4; k++) { const b = a + k * 1.6, l = 1.6 + vary(i, k) * 2; parts.push(paint(cone(0.34, l, 4), '#a9b878', mat4(Math.cos(a) * r + Math.cos(b) * 1.9, y - 0.7 - l / 2, Math.sin(a) * r + Math.sin(b) * 1.9, Math.PI))); }
  }
  return merge(parts);
}
const reeds = (v) => merge(Array.from({ length: 7 }, (_, i) => { const x = (vary(i, v) - 0.5) * 1.8, z = (vary(i, v + 3) - 0.5) * 1.8, h = 2 + vary(i, v + 5) * 1.6; const p = [paint(cone(0.1, h, 4), '#7fa04a', mat4(x, h / 2, z, (vary(i, 2) - 0.5) * 0.3, 0, (vary(i, 9) - 0.5) * 0.3))]; if (i % 2) p.push(paint(new THREE.CylinderGeometry(0.17, 0.17, 0.8, 6), '#7a4a2c', mat4(x, h * 0.92, z))); return merge(p); }));
const shroomStem = merge([[0, 0, 1], [0.9, 0.3, 0.6], [-0.6, 0.7, 0.5]].map(([x, z, s]) => paint(new THREE.CylinderGeometry(0.14 * s, 0.22 * s, 1.5 * s, 7), '#f1e6cc', mat4(x, 0.7 * s, z))));
const shroomCap = merge([[0, 0, 1], [0.9, 0.3, 0.6], [-0.6, 0.7, 0.5]].map(([x, z, s]) => glaze(new THREE.SphereGeometry(0.8 * s, 12, 6, 0, 7, 0, 1.6), '#ffffff', mat4(x, 1.35 * s, z, 0, 0, 0, 1, 0.75, 1))));
function knee() {
  return new Sculpt(0.4).limb([[0, -0.6, 0, 1.5], [0, 1.4, 0, 1.15], [0.1, 3, 0, 0.95], [0, 3.8, 0, 0.6]], '#8a6e58').geometry(0.24, { bump: (x, y, z) => Math.sin(Math.atan2(z, x) * 8) * 0.07, tint: (c, x, y, z, n) => (n.y > 0.5 ? '#8fbf5a' : Math.sin(Math.atan2(z, x) * 8 + y) > 0.5 ? '#6f5644' : null) });
}
/** A water lily flower. */
function lotus(color, tip) {
  const parts = [];
  for (const [n, r, a, l] of [[9, 0.9, 1.0, 1.7], [7, 0.55, 0.55, 1.6], [5, 0.25, 0.25, 1.4]]) for (let i = 0; i < n; i++) { const b = (i / n) * 6.283 + r; parts.push(glaze(new THREE.SphereGeometry(0.5, 8, 6), (x, y) => (y > 0.18 ? tip : color), new THREE.Matrix4().makeRotationY(b).multiply(mat4(0, 0.5, r, a, 0, 0, 0.85, l, 0.3)))); }
  parts.push(glaze(ball(0.4), '#ffd23f', mat4(0, 0.7, 0)));
  return merge(parts);
}

export default function build(course, theme) {
  const group = new THREE.Group(), mat = vcolMat(), P = course.pad, RX = course.riverX;
  group.add(carpet(course, theme, groundPaint(course), { edge: 0.62 }));
  // Walls: bundled reeds tied with rope along the lanes, slate on the corner, a curled leaf edge round the last pad.
  const inPad = (x, z) => Math.hypot(x - P.x, z - P.z) < P.r + 1.6;
  const reed = [[-0.36, -3.4], [-0.5, -1.2], [-0.4, -0.86], [-0.56, -0.6], [-0.44, -0.3], [-0.5, -0.06], [-0.12, 0.14], [0.35, 0.05], [0.6, -0.3], [0.62, -3.4]];
  group.add(sweepRails(course, 'bumperwall', reed, (i, a) => { if (Math.abs((a / 3.9) % 1 - 0.5) < 0.05) return '#e0c48a'; return i > 5 ? ['#9db05a', '#8aa04c', '#7a8f42'][i % 3] : ['#8a7442', '#a08a52', '#7f6a3a', '#a08a52', '#b09a60', '#a8b064'][i]; }));
  const lip = course.decks.filter((d) => d.kind === 'bumperwall' && inPad(d.x, d.z));
  group.add(instances(lip, merge([glaze(new THREE.SphereGeometry(1, 10, 8), (x, y) => (y > 0.35 ? '#ff9ac0' : '#4aa656'), mat4(0, 0, 0, 0, 0, 0, 0.9, 1.5, 1.7))]), mat, (d) => ({ x: d.x, y: d.y - 0.1, z: d.z, rot: d.yaw })));
  group.add(sweepRails(course, 'slab', [[-0.45, -5], [-0.5, -0.3], [-0.25, 0.05], [0.5, 0.05], [0.9, -0.5], [1, -5]], (i, a) => (i === 0 ? ['#6f8f88', '#7f9f96', '#64837c'][Math.floor(a / 2.4) % 3] : i < 3 ? '#a8c4b4' : '#55706a')));

  // Black water, with duckweed drifting on it.
  const B = course.bounds, water = new THREE.Mesh(new THREE.PlaneGeometry(B.maxX - B.minX + 700, B.maxZ - B.minZ + 700).rotateX(-Math.PI / 2), new THREE.MeshToonMaterial({ color: theme.night ? '#16283a' : '#3a6a5c', transparent: true, opacity: 0.8 }));
  water.position.set((B.minX + B.maxX) / 2, -0.42, (B.minZ + B.maxZ) / 2);
  group.add(water);
  const weed = [], bloom = [];
  for (let i = 0; i < 900 && weed.length < 130; i++) { const x = B.minX + vary(i, 1) * (B.maxX - B.minX), z = B.minZ + vary(i, 2) * (B.maxZ - B.minZ), o = course.out(x, z); if (course.heightAt(x, z) < -0.8 && (o > 3.5 ? o < 34 : o < -2 && course.lilyD(x, z) > 2.2)) { const p = { x, z, y: -0.38, s: o < 0 ? 0.8 : 1 + vary(i, 4) * 1.6, rot: i }; weed.push(p); if (weed.length % 4 === 0) bloom.push({ ...p, s: 0.7 + vary(i, 5) * 0.7 }); } }
  group.add(instances(weed, merge([paint(new THREE.CircleGeometry(1, 18, 0.35, 5.6), '#4aa656', mat4(0, 0.03, 0, -Math.PI / 2)), paint(new THREE.CircleGeometry(0.6, 14, 0.4, 5.5), '#6cc26a', mat4(0, 0.05, 0, -Math.PI / 2))]), vcolMat({ side: THREE.DoubleSide }), (p) => p, { shadow: false }));
  group.add(instances(bloom, lotus('#ff8fb8', '#ffe0ec'), mat, (p) => p));
  const big = lotus('#ffd9e6', '#ff7aa8');
  group.add(instances([[-23, 77, 1.7], [22, 122, 1.8], [2, 100, 1.5], [P.x + 2, P.z + 20.5, 2.4], [P.x - 19.5, P.z - 7, 2.2]], big, mat, ([x, z, s]) => ({ x, z, y: Math.max(-0.4, course.heightAt(x, z)), s })));

  const creek = runningWater(course, (x, z) => Math.abs(x - RX) < 17 && z > course.creek.z0 && z < course.creek.z1 && course.out(x, z) < 0.3, ['#4fb8b4', '#c9f4ee'], 1.15);
  group.add(creek.mesh, hollowLog(course.portals[0]));
  // The dam and the log jam: piles of driftwood.
  const bark = (x, y, z) => (Math.sin(Math.atan2(y, x) * 9 + z) > 0.2 ? '#8a6448' : '#75523a');
  const stick = merge([glaze(new THREE.CylinderGeometry(1, 1, 2, 10), bark, mat4(0, 0, 0, Math.PI / 2)), glaze(new THREE.CylinderGeometry(0.8, 0.8, 2.03, 10), '#dcb27a', mat4(0, 0, 0, Math.PI / 2))]), piles = [];
  for (const d of course.decks.filter((q) => q.kind === 'dam')) for (let k = 0; k < 5; k++) { const along = d.hx > d.hz; piles.push({ x: d.x, y: 0.2 + k * 0.68, z: d.z + (along ? (k % 2 ? 0.25 : -0.25) : 0), rot: (along ? Math.PI / 2 : 0) + (vary(k, d.x) - 0.5) * 0.16, s: [0.46, 0.46, Math.max(d.hx, d.hz) * (0.96 + vary(k, 3) * 0.16)] }); }
  const J = course.jam;
  for (let k = 0; k < 16; k++) piles.push({ x: RX + (vary(k, 1) - 0.5) * 3.6, y: 0.7 + Math.floor(k / 6) * 1.1, z: J.z0 - 1 + vary(k, 2) * (J.z1 - J.z0 + 2), rot: (vary(k, 3) - 0.5) * 1.7, s: [0.6, 0.6, 2.6 + vary(k, 4) * 1.6] });
  group.add(instances(piles, stick, mat, (p) => p));

  group.add(drawProps(course, 'knee', [knee()], mat), drawProps(course, 'cypress', [cypress(0), cypress(1.4)], mat), drawProps(course, 'reeds', [reeds(0), reeds(7)], mat, { shadow: false }));
  group.add(drawProps(course, 'fern', [fern(0), fern(0.5)], vcolMat({ side: THREE.DoubleSide }), { shadow: false }));
  group.add(drawProps(course, 'shroom', [shroomStem], mat), drawProps(course, 'shroom', [shroomCap, shroomCap], [glowMat('#59e0c8', 0.55, { vertexColors: false }), glowMat('#ff9a6a', 0.5, { vertexColors: false })]));

  const spino = spinosaur(course);
  group.add(spino.g);
  const crocs = course.movers.filter((m) => m.id === 'croc').map((m) => { const c = crocodile(); if (m.slide.x > 0) c.g.rotation.y = Math.PI; group.add(c.g); return { ...c, m }; });
  const coats = [['#6fbf4a', '#3f8f3a'], ['#e0a03a', '#a8642a'], ['#4fb0c0', '#2f7a96']];
  const frogs = course.movers.filter((m) => m.id === 'frog').map((m, i) => { const f = frog(...coats[i % 3]); f.g.rotation.y = Math.PI / 2; group.add(f.g); return { ...f, m }; });

  // Dragonflies as long as a cart, and fireflies.
  const flies = Array.from({ length: 5 }, (_, i) => {
    const g = new THREE.Group(), c = ['#5fd0e8', '#ff8a5a', '#a8e05a'][i % 3];
    g.add(solidMesh([glaze(ball(0.34), c, mat4(0, 0, 0.5)), rod([[0, 0, 0.4, 0.26], [0, 0, -0.6, 0.14], [0, 0.06, -2.4, 0.07]], c, 7), ...[-1, 1].map((e) => glaze(ball(0.2), '#3a1f2a', mat4(e * 0.2, 0.1, 0.75)))]));
    const wm = new THREE.MeshBasicMaterial({ color: '#eafcff', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
    const wings = [-1, 1].map((e) => { const w = new THREE.Group(); for (const z of [0.25, -0.25]) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 12), wm); m.rotation.x = -Math.PI / 2; m.scale.set(1.25, 0.3, 1); m.position.set(e * 1.25, 0, z * 1.6); w.add(m); } g.add(w); return w; });
    group.add(g);
    return { g, wings, i };
  });
  const [lx, lz] = [(B.minX + B.maxX) / 2, 100], glows = specks({ n: 240, box: [lx - 100, lx + 100, 0.3, 11, -20, lz + 110], color: '#ffe98a', size: 0.5, speed: 0.5, sway: 1.8, additive: true });
  group.add(glows.pts);

  return {
    group,
    update(t, tick) {
      const k = tick ?? t * 60;
      creek.update(t); glows.update(t);
      water.position.y = -0.42 + Math.sin(t * 0.8) * 0.03;
      for (const { g, top, m } of crocs) {
        const p = moverPos(m, k), u = ((k / 60 / m.period + m.offset) % 1 + 1) % 1;
        g.position.set(p.x + Math.sign(m.x) * 0.4, p.y, p.z);
        // Jaws creep open as it waits, and snap at the end of the lunge.
        const open = u < 0.4 ? 0.12 + 0.5 * (u / 0.4) ** 3 : u < 0.5 ? 0.62 : u < 0.54 ? 0.62 - (u - 0.5) * 15 : 0.02;
        top.rotation.z = -Math.max(0, open);
      }
      for (const { g, legs, m } of frogs) {
        const p = moverPos(m, k), up = (p.y - m.y) / m.slide.y;
        g.position.set(p.x, p.y, p.z);
        g.scale.set(1.05 - up * 0.1, 0.92 + up * 0.16, 1.05 - up * 0.1);
        for (const { m: l, f } of legs) l.rotation.x = f > 0 ? -up * 0.7 : up * 1.5;
      }
      spino.head.position.y += (course.top * 0.1 + Math.sin(t * 0.9) * 0.12 - (spino.bob || 0)); spino.bob = course.top * 0.1 + Math.sin(t * 0.9) * 0.12;
      const peek = Math.sin(t * 0.37) > 0.55;
      spino.lids.position.y = peek ? 0.36 : 0; spino.lids.scale.y = peek ? 0.9 : 1;
      for (const { g, wings, i } of flies) {
        const a = t * (0.35 + i * 0.05) + i * 2, c = [[0, 100], [-24, 150], [RX, 100], [-80, 50], [0, 40]][i], r = 9 + i * 2;
        g.position.set(c[0] + Math.cos(a) * r * 1.3, 6 + Math.sin(t * 1.3 + i) * 1.2 + (i === 1 ? 3 : 0), c[1] + Math.sin(a * 1.4) * r);
        g.rotation.y = Math.atan2(-Math.sin(a) * 1.3, Math.cos(a * 1.4) * 1.4);
        wings.forEach((w, e) => { w.rotation.z = (e ? 1 : -1) * Math.sin(t * 60 + i) * 0.35; });
      }
    },
  };
}
