// Lost City of Atlantis scenery: marble streets, the Oracle's temple with its three doors, the aqueduct, Poseidon and
// his trident, the turning rings and the drowned city round about. Colliders live in shared/courses/atlantis.js.
import * as THREE from 'three';
import { cone, box, vary, instances, drawProps, solidMesh, vcolMat, paint, merge, mat4, sweepRails, carpet, ink2d } from '../wild-kit.js';
import { Sculpt, wobble } from '../sculpt.js';
import { Bag, drawMovers, lathe, ringGeo, rbox, orb } from '../adventure-decor-kit.js';
import { pale, drawReef, drawBanks, paintShells, paintTee, shoals, lightShafts, bubbles, seahorses, swirl } from '../ocean-kit.js';

const MARBLE = ['#f4f1e6', '#e9e4d4', '#fbf8ee', '#ded9c8'], GOLD = '#f0b93a', TEAL = '#2f9fa6', MOSS = '#7fb89a';
const DOOR_INK = { trident: ['#c98a10', '#ffe07a', '#ffcf40'], kraken: ['#4b1f66', '#c77dff', '#b04fe0'], shell: ['#0f6f78', '#8ff5e6', '#3fd6c4'] };

// Mosaic pictures, about 5 m across, drawn at the origin with their tops towards +z (the way you are driving).
const EMBLEMS = {
  trident(c, ink) { ink2d.poly(c, [[0, -2], [0, 1.7]], ink, 0.36); ink2d.poly(c, [[-1.2, 1.7], [-1.2, 0.5], [1.2, 0.5], [1.2, 1.7]], ink, 0.36); for (const x of [-1.2, 0, 1.2]) ink2d.poly(c, [[x - 0.4, 1.4], [x, 2.1], [x + 0.4, 1.4]], ink); },
  shell(c, ink, bg) { ink2d.poly(c, Array.from({ length: 17 }, (_, i) => { const a = Math.PI * (0.02 + 0.96 * i / 16), r = 1.9 + (i % 2) * 0.16; return [Math.cos(a) * r, Math.sin(a) * r - 0.6]; }).concat([[-0.5, -1.7], [0.5, -1.7]]), ink); for (let i = 1; i < 6; i++) { const a = Math.PI * i / 6; ink2d.poly(c, [[0, -1.5], [Math.cos(a) * 1.7, Math.sin(a) * 1.7 - 0.6]], bg, 0.13); } },
  kraken(c, ink, bg) { ink2d.disc(c, 0, 0.8, 1.15, ink); for (let k = -2; k <= 2; k++) ink2d.poly(c, Array.from({ length: 9 }, (_, i) => { const u = i / 8; return [k * (0.35 + u * 0.65) + Math.sin(u * 5 + k) * 0.22, 0.4 - u * 2.4]; }), ink, 0.34); for (const e of [-1, 1]) ink2d.disc(c, e * 0.45, 0.8, 0.28, bg); },
};

function groundPaint(course) {
  const A = course.arena, P = course.plaza, Q = course.aqua, G = course.garden, S = course.steps;
  return (ctx, B) => {
    // Marble paving, laid in square slabs with a few cracked or mossy ones.
    ctx.fillStyle = '#d5d6cc'; ctx.fillRect(B.x0, B.z0, B.x1 - B.x0, B.z1 - B.z0);
    for (let x = Math.floor(B.x0 / 3) * 3; x < B.x1; x += 3) for (let z = Math.floor(B.z0 / 3) * 3; z < B.z1; z += 3) {
      const v = vary(x, z); ctx.fillStyle = v < 0.07 ? '#b9d6c4' : v < 0.45 ? '#f0efe6' : v < 0.8 ? '#e8e8de' : '#f8f6ee';
      ctx.fillRect(x + 0.07, z + 0.07, 2.86, 2.86);
      if (v > 0.93) ink2d.poly(ctx, [[x + 0.3, z + 0.5], [x + 1.3, z + 1.2], [x + 1.5, z + 2], [x + 2.6, z + 2.7]], '#c4c5ba', 0.1);
    }
    paintShells(ctx, B, 200);
    // A key-pattern border down the middle of the streets.
    const key = (x, z0, z1) => { for (let z = z0; z + 3 < z1; z += 3) ink2d.poly(ctx, [[x - 0.8, z], [x - 0.8, z + 2.2], [x + 0.8, z + 2.2], [x + 0.8, z + 0.8], [x, z + 0.8], [x, z + 1.5]], '#5bb9b8', 0.26); };
    for (const s of [-1, 1]) { key(s * 7.4, 10, S.z0 - 1); key(s * 7.4, S.z1 + 1, 118); key(G.x + s * 6.4, 214, 288); key(Q.x + s * 6.4, 236, 288); }
    for (const x of [Q.x, G.x]) ink2d.arrows(ctx, [[x, 236], [x, 290]], GOLD, { every: 12 });
    paintTee(ctx, '#b98a1f', '#e6b84a', '#fffbe8');
    // The great steps.
    for (let z = S.z0, i = 0; z < S.z1; z += 1.5, i++) { ctx.fillStyle = i % 2 ? '#cfc9b4' : '#fbf8ee'; ctx.fillRect(-9.6, z, 19.2, 1.5); ctx.fillStyle = '#a9a48f'; ctx.fillRect(-9.6, z, 19.2, 0.2); }
    ctx.fillStyle = '#c9423a'; ctx.fillRect(-2.6, S.z0, 5.2, S.z1 - S.z0); ctx.fillStyle = GOLD; for (const x of [-2.6, 2.2]) ctx.fillRect(x, S.z0, 0.4, S.z1 - S.z0);
    // The plaza: a sunburst, and a picture in front of each door.
    ink2d.disc(ctx, P.x, P.z - 4, 9, TEAL); ink2d.disc(ctx, P.x, P.z - 4, 8.4, '#f7edcf');
    for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; ink2d.poly(ctx, [[P.x + Math.cos(a - 0.12) * 3, P.z - 4 + Math.sin(a - 0.12) * 3], [P.x + Math.cos(a) * 8, P.z - 4 + Math.sin(a) * 8], [P.x + Math.cos(a + 0.12) * 3, P.z - 4 + Math.sin(a + 0.12) * 3]], k % 2 ? '#e58a3c' : GOLD); }
    ink2d.disc(ctx, P.x, P.z - 4, 2.6, '#c9423a');
    for (const d of course.doors) {
      const [dark, light] = DOOR_INK[d.id];
      ctx.save(); ctx.translate(d.x, 150.6); ink2d.disc(ctx, 0, 0, 2.95, dark); ink2d.disc(ctx, 0, 0, 2.6, light); ctx.scale(0.88, 0.88); EMBLEMS[d.id](ctx, dark, light); ctx.restore();
    }
    // The court.
    ink2d.disc(ctx, G.x, G.court, G.r - 1.5, '#8fd3c8'); ink2d.disc(ctx, G.x, G.court, G.r - 2.3, '#f3efe2');
    for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; ink2d.poly(ctx, [[G.x + Math.cos(a) * 6.5, G.court + Math.sin(a) * 6.5], [G.x + Math.cos(a) * (G.r - 2.6), G.court + Math.sin(a) * (G.r - 2.6)]], k % 2 ? '#d9b45c' : '#bfd9cf', 0.4); }
    ink2d.disc(ctx, G.x, G.court, 6.4, TEAL);
    // Where the trident lands.
    ctx.fillStyle = '#c9423a'; ctx.fillRect(G.x - 9, course.poseidon.z - 1.5, 18, 3); ctx.fillStyle = '#f7edcf'; for (let i = 0; i < 9; i++) ctx.fillRect(G.x - 9 + i * 2, course.poseidon.z - 1.5, 1, 3);
    // The city's rings: land and water by turns, as in the old story.
    for (const [r, c] of [[A.r + 1, '#d9c27a'], [A.r - 1.2, '#4fb8c4'], [21, '#f3efe2'], [15.4, '#4fb8c4'], [12.6, '#f3efe2'], [7.6, GOLD], [7, '#8fe0d0']]) ink2d.disc(ctx, A.x, A.z, r, c);
    for (const r of [24, 14]) for (let k = 0; k < r * 2; k++) { const a = (k / (r * 2)) * Math.PI * 2; ink2d.poly(ctx, [[A.x + Math.cos(a) * r, A.z + Math.sin(a) * r], [A.x + Math.cos(a + 0.07) * (r + 0.5), A.z + Math.sin(a + 0.07) * (r + 0.5)]], '#bff0f0', 0.22); }
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; ink2d.poly(ctx, [[A.x + Math.cos(a) * 16, A.z + Math.sin(a) * 16], [A.x + Math.cos(a) * 20.6, A.z + Math.sin(a) * 20.6]], '#d9b45c', 0.4); }
  };
}
// Leave the gorge bare: only the causeway is paved.
function gorgeCut(course) {
  return (ctx) => { const Q = course.aqua; for (let x = Q.x - 11; x < Q.x + 11; x += 0.5) for (let z = Q.z0; z < Q.z1 + 2; z += 0.5) if (course.gorge(x + 0.25, z + 0.25) > 0.35) ctx.fillRect(x, z, 0.52, 0.52); };
}

/** A fluted column `h` tall and r thick, standing on its base; without a capital if it is broken. */
function column(bag, r, h, { broken = false, gold = true, at = [0, 0, 0] } = {}) {
  bag.within(at, (b) => {
    b.soft(rbox(r * 2.7, 0.5, r * 2.7, 0.1), MARBLE[1], 0, 0.25, 0).soft(new THREE.CylinderGeometry(r * 1.2, r * 1.25, 0.4, 20), gold ? GOLD : MARBLE[3], 0, 0.7, 0);
    const n = 24, pts = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, q = i % 2 ? 0.9 : 1.03; pts.push(new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q)); }
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: h - (broken ? 0.9 : 1.9), bevelEnabled: false }).rotateX(-Math.PI / 2);
    b.add(g, (x, y, z) => (Math.hypot(x, z) < r * 0.965 ? '#d8d3c0' : '#f7f4ea'), 0, 0.9, 0, 0, 0, 0, r, 1, r);
    if (broken) b.soft(new Sculpt(0.2).ball(0, 0, 0, r * 0.95, '#e9e4d4', { s: [1, 0.5, 1] }).ball(r * 0.4, 0.3, 0, r * 0.5, '#e9e4d4').geometry(0.24), '#e9e4d4', 0, h - 0.1, 0);
    else {
      b.soft(lathe([[r, 0], [r * 1.05, 0.15], [r * 1.45, 0.5], [r * 1.45, 0.6], [0, 0.6]], 20), MARBLE[2], 0, h - 1.05, 0).soft(rbox(r * 3, 0.45, r * 3, 0.08), gold ? GOLD : MARBLE[0], 0, h - 0.23, 0);
      for (const s of [-1, 1]) for (const z of [-1, 1]) b.soft(ringGeo(0.3 * r, 0.12 * r, Math.PI * 2, 12), MARBLE[1], s * r * 1.2, h - 0.72, z * r * 1.05);
    }
  });
  return bag;
}
const geoOf = (fn) => { const b = new Bag(); fn(b); return merge(b.parts); };

// The drowned city: small temples and domed towers, seen from the lanes. Lights still burn in some windows.
function house(v) {
  return geoOf((b) => {
    if (v % 3 === 0) {
      for (let i = 0; i < 3; i++) b.soft(rbox(13 - i * 1.2, 0.7, 10 - i * 1.2, 0.1), MARBLE[i], 0, 0.1 + i * 0.7, 0);
      b.add(box(8, 6, 5), '#dcd6c2', 0, 5, 0).add(box(2.2, 4, 0.2), '#2a5560', 0, 4, 2.6);
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) column(b, 0.55, 6.2, { at: [-4.2 + i * 2.8, 1.8, s * 3.6] });
      b.soft(rbox(11, 0.9, 8.6, 0.12), MARBLE[0], 0, 8.4, 0).add(box(11.2, 0.25, 8.8), GOLD, 0, 8.95, 0);
      b.add(new THREE.CylinderGeometry(5.8, 5.8, 8.8, 3), TEAL, 0, 10.2, 0, Math.PI / 2, 0, Math.PI, 1, 1, 0.42);
    } else if (v % 3 === 1) {
      b.soft(new THREE.CylinderGeometry(4.6, 5.2, 9, 24), '#efe9d8', 0, 4, 0).soft(new THREE.CylinderGeometry(5.1, 5.1, 0.7, 24), GOLD, 0, 8.7, 0).soft(new THREE.SphereGeometry(4.6, 24, 12, 0, 7, 0, 1.6), TEAL, 0, 9, 0).soft(orb(0.7), GOLD, 0, 13.9, 0).add(cone(0.25, 2, 6), GOLD, 0, 15.2, 0);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; b.add(box(1.2, 2.4, 0.4), i % 3 ? '#2a5560' : '#ffe9a0', Math.sin(a) * 4.8, 5, Math.cos(a) * 4.8, 0, a, 0); }
    } else {
      b.soft(rbox(7, 14, 7, 0.3), '#e4decb', 0, 6, 0).soft(rbox(7.8, 0.8, 7.8, 0.1), GOLD, 0, 13, 0).soft(rbox(5, 4, 5, 0.2), '#efe9d8', 0, 15, 0).add(cone(4.6, 4, 4), '#d96a4a', 0, 19, 0, 0, Math.PI / 4, 0);
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) b.add(box(1, 1.7, 0.2), vary(i, s) > 0.6 ? '#ffe9a0' : '#2a5560', -2.1 + (i % 3) * 2.1, 3 + Math.floor(i / 3) * 3.4, s * 3.52);
    }
  });
}
const ruin = (v) => geoOf((b) => {
  if (v === 0) column(b, 1, 5.5, { broken: true, gold: false });
  else if (v === 1) { column(b, 1, 3, { broken: true, gold: false }); b.within([2.6, 0.9, 1.6, Math.PI / 2, 0, 0.5], (q) => column(q, 0.95, 4.4, { broken: true, gold: false })); }
  else if (v === 2) { column(b, 0.9, 7, { gold: false, at: [-3, 0, 0] }); column(b, 0.9, 7, { gold: false, at: [3, 0, 0] }); b.soft(rbox(8.6, 1.1, 2.2, 0.15), MARBLE[1], 0, 7.4, 0, 0, 0, 0.03).add(box(8.7, 0.25, 2.3), MOSS, 0, 8, 0, 0, 0, 0.03); }
  else { b.soft(ringGeo(3.4, 0.7, Math.PI * 0.8, 20), MARBLE[1], 0, 0, 0).soft(rbox(2.4, 1.4, 2, 0.2), MARBLE[3], 3.8, 0.4, 1.4, 0.2, 0.5, 0.2); }
});
const amphora = (v) => geoOf((b) => {
  const c = ['#d9774a', '#c9643c', '#3f8f9a'][v % 3];
  b.within(v === 1 ? [0, 0.75, 0, 1.35, 0.4, 0] : [0, -0.2, 0, 0.1, 0, 0.12], (q) => {
    q.soft(lathe([[0, 0], [0.35, 0], [0.42, 0.2], [0.95, 1.2], [0.9, 1.7], [0.4, 2.3], [0.36, 2.7], [0.55, 2.9], [0.4, 2.95]], 18), c, 0, 0, 0).soft(ringGeo(0.94, 0.09, Math.PI * 2, 20), '#f7edcf', 0, 1.4, 0, Math.PI / 2);
    for (const s of [-1, 1]) q.soft(ringGeo(0.42, 0.09, Math.PI, 10), c, s * 0.62, 2.1, 0, 0, 0, s * -1.57);
  });
});

/** A door's picture on a round plaque. */
function emblemSign(id, r) {
  const cv = document.createElement('canvas'), c = cv.getContext('2d'), [dark, light] = DOOR_INK[id];
  cv.width = cv.height = 256;
  c.setTransform(46, 0, 0, -46, 128, 128);
  ink2d.disc(c, 0, 0, 2.8, light); EMBLEMS[id](c, dark, light);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ map }));
}

/** The Oracle's temple: a front with three arched doors, full height behind the plaza. */
function temple(course, group) {
  const y = course.heightAt(0, 150), z = 157.4, b = new Bag();
  for (const s of course.solids.filter((q) => q.kind === 'pier')) {
    b.soft(rbox(3.8, 1, 5.4, 0.12), MARBLE[1], s.x, y + 0.4, s.z);
    column(b, 1.45, 11.4, { at: [s.x, y, s.z - 0.8] });
    b.add(box(3.4, 11, 2), '#e0dac6', s.x, y + 5.5, s.z + 1.8);
  }
  for (const d of course.doors) {
    // The wall over each door, with an arch and its sign.
    b.soft(ringGeo(3.55, 0.45, Math.PI, 28), DOOR_INK[d.id][2], d.x, y + 3.6, z - 1.2).add(box(7.6, 3.6, 1.6), '#e9e4d4', d.x, y + 9.2, z).soft(ringGeo(1.62, 0.2, Math.PI * 2, 28), GOLD, d.x, y + 9.3, z - 0.86);
    const sign = emblemSign(d.id, 1.6);
    sign.position.set(d.x, y + 9.3, z - 0.9); sign.rotation.y = Math.PI;
    group.add(sign);
    for (const s of [-1, 1]) b.add(box(0.9, 3.9, 1.2), DOOR_INK[d.id][2], d.x + s * 3.55, y + 1.7, z - 1.2);
  }
  b.soft(rbox(41, 1.7, 6.4, 0.15), MARBLE[0], 0, y + 12.2, z).add(box(41.4, 0.35, 6.8), GOLD, 0, y + 13.2, z);
  for (let i = -9; i <= 9; i++) b.add(box(1.1, 1.1, 0.3), i % 2 ? TEAL : '#c9423a', i * 2.1, y + 12.2, z - 3.25);
  const roof = new THREE.ExtrudeGeometry(new THREE.Shape([[-21, 0], [21, 0], [0, 7.6]].map(([a, c]) => new THREE.Vector2(a, c))), { depth: 8, bevelEnabled: false });
  b.add(roof, (px, py, pz) => (pz < z - 3 ? '#efe9d8' : TEAL), 0, y + 13.4, z - 3.6);
  b.add(box(21.4, 0.6, 8.8), GOLD, 10.6, y + 17.3, z + 0.4, 0, 0, -0.347).add(box(21.4, 0.6, 8.8), GOLD, -10.6, y + 17.3, z + 0.4, 0, 0, 0.347).soft(orb(1.1, 16), GOLD, 0, y + 21.6, z);
  // The Oracle's all-seeing eye.
  b.soft(orb(2.4, 20), '#fffbe8', 0, y + 16, z - 3.2, 0, 0, 0, 1.25, 0.8, 0.35).soft(orb(1.2, 16), TEAL, 0, y + 16, z - 3.9, 0, 0, 0, 1, 1, 0.4).soft(orb(0.6, 12), '#1b1726', 0, y + 16, z - 4.25, 0, 0, 0, 1, 1, 0.4);
  // Behind the front: a dark hall and a dome.
  b.add(box(39, 12, 11), '#c9c3ae', 0, y + 5.6, z + 7).soft(new THREE.SphereGeometry(9, 28, 12, 0, 7, 0, 1.6), TEAL, 0, y + 13, z + 10).soft(orb(1.2, 14), GOLD, 0, y + 22.4, z + 10);
  group.add(b.mesh());
  const swirls = [];
  const put = (id, r, x, yy, zz, yaw) => { const [dark, light] = DOOR_INK[id], m = swirl(r, dark, light), g = new THREE.Group(); g.add(m); g.position.set(x, yy, zz); g.rotation.y = yaw; group.add(g); swirls.push(m); };
  for (const p of course.portals) {
    put(p.id, 3.4, p.x, y + 3.4, z - 0.9, Math.PI);
    // The other end: a free-standing arch in the same colours.
    const e = new Bag(), at = [p.to.x, p.to.y, p.to.z, 0, p.to.yaw, 0];
    e.within(at, (q) => {
      q.soft(ringGeo(3.7, 0.55, Math.PI, 28), DOOR_INK[p.id][2], 0, 3.4, 0);
      for (const s of [-1, 1]) q.soft(rbox(1.3, 4.2, 1.6, 0.12), MARBLE[1], s * 3.75, 1.5, 0).soft(rbox(1.7, 0.5, 2, 0.1), GOLD, s * 3.75, 3.5, 0);
    });
    if (p.id !== 'kraken') { group.add(e.mesh()); put(p.id, 3.5, p.to.x, p.to.y + 3.4, p.to.z, p.to.yaw); }
  }
  // The kraken's exit is a trapdoor in the avenue.
  const k = course.portals.find((p) => p.id === 'kraken').to, lid = swirl(3, ...DOOR_INK.kraken), hold = new THREE.Group();
  hold.add(lid); hold.position.set(k.x, k.y + 0.09, k.z); hold.rotation.x = -Math.PI / 2; group.add(hold); swirls.push(lid);
  group.add(solidMesh([paint(ringGeo(3.1, 0.22, Math.PI * 2, 30), DOOR_INK.kraken[2], mat4(k.x, k.y + 0.05, k.z, Math.PI / 2, 0, 0, 1, 1, 0.5))]));
  return swirls;
}

function aqueduct(course) {
  const Q = course.aqua, b = new Bag();
  // Kerb stones, some of them missing, and lamps at the ends of each span.
  for (let z = Q.z0 + 12; z < Q.z1 - 1; z += 2.4) {
    const w = z < Q.mid ? Q.wide : Q.thin;
    if (Math.abs(z - Q.mid) < Q.midR + 1.5) continue;
    for (const s of [-1, 1]) if (vary(z, s) > 0.3) b.soft(rbox(0.7, 0.42, 2.1, 0.1), MARBLE[Math.floor(vary(z, s + 3) * 4)], Q.x + s * (w + 0.35), course.heightAt(Q.x, z) + 0.1, z, 0, (vary(z, s + 9) - 0.5) * 0.2, 0);
  }
  // The arches of the old upper channel march alongside, half fallen in.
  for (let i = 0; i < 6; i++) {
    const z = Q.z0 + 16 + i * 17, x = Q.x + 17;
    b.soft(rbox(4, 42, 3.4, 0.3), MARBLE[i % 4], x, -6, z);
    for (const y of [2, 6, 10]) b.add(box(4.3, 0.5, 3.7), MARBLE[3], x, y, z);
    if (i < 5 && i !== 2) { b.soft(ringGeo(6.8, 1, Math.PI, 20), MARBLE[1], x, 13.2, z + 8.5, 0, Math.PI / 2, 0, 1, 1, 2.6).soft(rbox(4.6, 2.2, 17, 0.2), MARBLE[2], x, 22, z + 8.5).add(box(4.8, 0.4, 17), i % 2 ? MOSS : GOLD, x, 23.2, z + 8.5); }
    else if (i === 2) b.soft(rbox(4.6, 2.2, 6, 0.3), MARBLE[2], x - 1, 21, z + 2, 0.18, 0, 0);
  }
  return b.mesh();
}

function poseidon(course) {
  const P = course.poseidon, y = course.heightAt(P.x - 8, P.z), stone = '#efeade', hair = '#9fcfc0', s = new Sculpt(1);
  // Waist up, risen from a rock, with one hand on the trident.
  s.ball(0, 7.4, 0, 3.6, stone, { s: [0.75, 1.05, 1.15] }).ball(0, 3.6, 0, 3, stone, { s: [0.75, 1.3, 0.95] });
  for (const e of [-1, 1]) s.ball(-0.6, 9.6, e * 3.6, 1.75, stone).ball(-1.8, 8.3, e * 1.5, 1.6, stone, { s: [0.6, 0.8, 1] });
  s.limb([[-0.6, 9.4, 4, 1.3], [-2.6, 6.8, 5.6, 1.1], [-5.6, 5.4, 3.6, 0.9]], stone).limb([[-0.6, 9.4, -4, 1.3], [-3.2, 7, -5, 1.1], [-6.6, 4.6, -1.6, 0.9]], stone).ball(-7.4, 3.8, -0.4, 1.2, stone);
  s.ball(-0.5, 13.8, 0, 2.5, stone, { s: [0.95, 1.15, 0.95], k: 0.7 }).ball(-3, 13.7, 0, 0.62, stone, { s: [1, 1.2, 0.9], k: 0.25 }).limb([[-2.2, 15.1, -1.9, 0.3], [-2.75, 14.75, -0.4, 0.36]], hair, { k: 0.1 }).limb([[-2.2, 15.1, 1.9, 0.3], [-2.75, 14.75, 0.4, 0.36]], hair, { k: 0.1 }).limb([[-2.4, 12.7, -1.7, 0.3], [-3, 13, 0, 0.36], [-2.4, 12.7, 1.7, 0.3]], hair, { k: 0.1 });
  // Hair and beard in thick curls.
  for (let i = -3; i <= 3; i++) s.limb([[-2.1 + Math.abs(i) * 0.3, 12, i * 0.6, 0.55], [-2.9 + Math.abs(i) * 0.24, 11.4, i * 0.68, 0.55], [-2.5 + Math.abs(i) * 0.2, 9.6 + Math.abs(i) * 0.55, i * 0.55, 0.28]], hair, { k: 0.18 });
  for (let i = 0; i < 9; i++) { const a = -1.9 + i * 0.475; s.limb([[Math.cos(a) * 1.8, 15.2, Math.sin(a) * 2, 0.7], [Math.cos(a) * 2.9 + 0.4, 13, Math.sin(a) * 2.7, 0.62], [Math.cos(a) * 2.8 + 0.7, 10.9, Math.sin(a) * 2.9, 0.4]], hair, { k: 0.25 }); }
  const g = new THREE.Group();
  g.add(s.mesh(0.42, { outline: 0.1, tint: (c, x, py, z, n) => (n.y > 0.75 && wobble(x, py, z, 1.3) > 0.25 && py < 11.5 ? '#9cc7a8' : null) }));
  const b = new Bag();
  b.soft(ringGeo(2.5, 0.35, Math.PI * 2, 28), GOLD, -0.4, 16, 0, Math.PI / 2, 0, 0, 1, 1, 1.6);
  for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9; b.soft(new THREE.ConeGeometry(0.5, 2, 8), GOLD, -0.4 + Math.cos(a) * 2.5, 17.2, Math.sin(a) * 2.5).soft(orb(0.26, 8), '#e2504a', -0.4 + Math.cos(a) * 2.9, 16.1, Math.sin(a) * 2.9); }
  for (const e of [-1, 1]) b.soft(orb(0.52, 14), '#fffbe8', -2.3, 14, e * 1.05).soft(orb(0.27, 12), '#157f8c', -2.72, 14, e * 1.08);
  g.add(b.mesh());
  const rock = new Sculpt(1).ball(0.5, 0.4, 0, 5, '#6f8a94', { s: [1, 0.75, 1.2] }).ball(-3.4, 0.4, 3, 2.6, '#7f9aa4').ball(-3, 0.2, -3.4, 2.8, '#64808c');
  g.add(rock.mesh(0.45, { bump: (x, py, z) => wobble(x, py, z, 1.3) * 0.2 }));
  g.position.set(P.x, y - 0.4, P.z);
  g.rotation.y = -0.45; // half turned towards whoever is coming
  return g;
}
function trident() {
  const b = new Bag(), X = -Math.PI / 2;
  b.soft(new THREE.CylinderGeometry(0.42, 0.42, 21, 14), GOLD, -4.5, 0, 0, 0, 0, X).soft(orb(0.8), GOLD, 6.2, 0, 0);
  for (const x of [1, -3, -7]) b.soft(new THREE.CylinderGeometry(0.62, 0.62, 0.8, 14), '#fbe08a', x, 0, 0, 0, 0, X);
  b.soft(rbox(0.9, 1, 5.6, 0.2), GOLD, -13, 0, 0);
  for (const s of [-1, 0, 1]) b.soft(new THREE.CylinderGeometry(0.34, 0.42, 4, 12), GOLD, -15, 0, s * 2.3, 0, 0, X).soft(new THREE.ConeGeometry(0.8, 1.8, 4), '#fbe08a', -17.6, 0, s * 2.3, 0, 0, -X, 1, 1, 0.5);
  return b.mesh(0.07);
}
/** One turning ring: straight stones with a coping, and a lamp at each side of every gap. */
function ring(course, m) {
  const R = course.rings[m.n], b = new Bag(), [wall, band] = m.n ? ['#f4f1e6', '#c9423a'] : ['#e9e4d4', TEAL], lamps = [];
  m.boxes.forEach((q, i) => {
    const a = Math.atan2(q.x, q.z), len = q.hx * 2 + 0.16;
    b.within([q.x, 0, q.z, 0, a, 0], (w) => {
      w.soft(rbox(len, R.h, 1.2, 0.08), i % 2 ? wall : pale(wall, 0.5), 0, 0, 0).soft(rbox(len, 0.4, 1.6, 0.1), GOLD, 0, R.h / 2, 0);
      for (const s of [-1, 1]) w.add(box(len, 0.55, 0.08), band, 0, 0.15, s * 0.62).add(box(0.5, 0.5, 0.12), GOLD, 0, 0.15, s * 0.66, 0, 0, Math.PI / 4);
    });
  });
  for (let k = 0; k < R.n; k += R.gap) for (const e of [k + R.open, k + R.n]) {
    const a = (e / R.n) * Math.PI * 2, x = Math.sin(a) * R.r, z = Math.cos(a) * R.r;
    b.soft(new THREE.CylinderGeometry(0.62, 0.7, R.h + 1, 14), MARBLE[2], x, 0.4, z).soft(rbox(1.7, 0.35, 1.7, 0.08), GOLD, x, R.h / 2 + 0.9, z, 0, a, 0);
    lamps.push([x, R.h / 2 + 1.6, z]);
  }
  const o = new THREE.Group();
  o.add(b.mesh(), instances(lamps, new THREE.SphereGeometry(0.55, 14, 10), new THREE.MeshBasicMaterial({ color: m.n ? '#ff8f6b' : '#7dfbe8' }), ([x, y, z]) => ({ x, y, z }), { shadow: false }));
  return o;
}
function fountain(course) {
  const p = course.props.find((q) => q.kind === 'fountain'), b = new Bag();
  b.within([p.x, p.y, p.z], (q) => {
    q.soft(lathe([[0, 0], [3.7, 0], [3.7, 0.5], [3.4, 0.8], [3.4, 1.6], [3.75, 1.9], [3.75, 2.2], [3.1, 2.2], [3, 1.7], [0, 1.7]], 32), MARBLE[0], 0, 0, 0).soft(new THREE.CylinderGeometry(3.05, 3.05, 0.1, 28), '#4fd0d8', 0, 1.95, 0);
    q.soft(lathe([[0.9, 0], [0.6, 0.6], [0.55, 1.8], [1, 2.3], [0.5, 2.4], [0, 2.4]], 18), GOLD, 0, 1.9, 0);
  });
  const g = new THREE.Group(), d = dolphin('#e9e4d4', '#f7f4ea');
  d.position.set(p.x, p.y + 6.6, p.z); d.rotation.x = -0.75; d.scale.setScalar(0.9);
  g.add(b.mesh(), d);
  return g;
}
function dolphin(c = '#5f8fb8', belly = '#e8f1f6') {
  const s = new Sculpt(0.5);
  s.limb([[0, 0, 2.6, 0.75], [0, 0.25, 1, 1.05], [0, 0.2, -0.8, 0.9], [0, -0.1, -2.6, 0.42], [0, -0.35, -3.6, 0.22]], c).limb([[0, -0.1, 3, 0.36], [0, -0.2, 4, 0.2]], c, { k: 0.25 });
  s.limb([[0, 1, 0.4, 0.3], [0, 1.9, -0.5, 0.1]], c, { k: 0.3 });
  for (const e of [-1, 1]) s.ball(e * 1.25, -0.35, 1, 0.85, c, { s: [1, 0.14, 0.45], rot: [0, e * 0.6, e * -0.35], k: 0.2 }).ball(e * 0.75, -0.42, -4, 0.8, c, { s: [1, 0.14, 0.5], rot: [0, e * 0.5, 0], k: 0.2 }).ball(e * 0.66, 0.2, 2.8, 0.13, '#1b1726', { k: 0.01 });
  return s.mesh(0.22, { outline: 0.06, tint: (k, x, y, z) => (y < -0.25 + z * 0.05 && Math.abs(x) < 0.9 ? belly : null) });
}

export default function build(course, theme) {
  const group = new THREE.Group();
  group.add(carpet(course, theme, groundPaint(course), { edge: 0.62, cut: gorgeCut(course) }));
  // Low marble walls with a gold line, and polished gold to bank off.
  group.add(sweepRails(course, 'bumperwall', [[-0.5, -3.4], [-0.5, -1.5], [-0.62, -1.4], [-0.62, -1.1], [-0.5, -1], [-0.5, -0.35], [-0.72, -0.2], [-0.72, 0.12], [0.72, 0.12], [0.72, -0.3], [0.55, -3.4]], (i, a) => (i === 1 || i === 2 || i === 3 ? GOLD : i < 6 ? (Math.floor(a / 2.2) % 2 ? '#dcd7c6' : '#e8e3d3') : i < 8 ? '#fbf8ee' : '#d2ccb8')));
  group.add(drawBanks(course, 'goldbank', ['#ffd968', '#f5c545', '#ffe28a', '#eeb52e'], '#fff3c4', '#b98a1f'));

  const has = (kind) => course.props.filter((p) => p.kind === kind);
  group.add(drawReef(course), drawProps(course, 'house', [house(0), house(1), house(2)]), drawProps(course, 'ruin', [0, 1, 2, 3].map(ruin)), drawProps(course, 'amphora', [0, 1, 2].map(amphora)));
  group.add(instances(has('column'), geoOf((b) => column(b, 1.05, 8)), vcolMat(), (p) => ({ x: p.x, y: p.y, z: p.z })));
  const swirls = temple(course, group);
  group.add(aqueduct(course), poseidon(course), fountain(course));
  for (const f of course.fallen) {
    const b = new Bag();
    b.within([f.x + f.side * f.len / 2, f.y, f.z, 0, f.yaw, 0], (q) => q.within([0, 0, 0, 0, 0, f.side * Math.PI / 2], (c) => column(c, 1.25, f.len + 1.4, { broken: true, gold: false })));
    group.add(b.mesh(0.06));
  }
  // Statues line the avenue: seahorses on plinths.
  const spots = [[-14, 66], [14, 66], [-14, 86], [14, 86], [-30, 276], [30, 276], [-32, 322], [32, 322]].map(([x, z], i) => [x, course.heightAt(x, z), z, i % 2 ? -1.57 : 1.57, 1.4]);
  const plinths = new Bag();
  for (const [x, y, z] of spots) plinths.soft(rbox(3.2, 2.4, 3.2, 0.15), MARBLE[1], x, y + 0.6, z).soft(rbox(3.7, 0.4, 3.7, 0.1), GOLD, x, y + 1.9, z);
  const horses = seahorses(spots.map(([x, y, z, a, k]) => [x, y + 2.3, z, a, k]), [['#f4efe0', '#d9b45c'], ['#8fe0d0', '#2f9fa6']]);
  group.add(plinths.mesh(), horses.group);

  const pose = drawMovers(course, group, { trident, ring: (m) => ring(course, m) });
  const pod = [dolphin(), dolphin('#7aa7c9'), dolphin('#4f7fa8')];
  const fish = shoals([
    { c: [0, 19, 110], r: 34, n: 26, sp: 0.16, col: ['#ffd23f', '#ffffff', '#ff9e3d'] }, { c: [40, 15, 230], r: 26, n: 20, sp: -0.2, col: ['#5ad1ff', '#1d5f9a', '#ffe14d'] }, { c: [-50, 16, 250], r: 22, n: 18, sp: 0.22, col: ['#ff8fb1', '#fff0f4', '#c77dff'] },
  ]);
  const shafts = lightShafts({ x0: -90, x1: 100, z0: -30, z1: 340 }, 20, 0xfff3c8, 1.2), fizz = bubbles([-100, 100, -20, 36, -30, 340], 460);
  const water = fountainFizz(course);
  group.add(...pod, fish.group, shafts.group, fizz.pts, water.pts);
  return {
    group,
    update(t, tick) {
      pose(t, tick);
      swirls.forEach((m, i) => { m.rotation.z = -t * (i % 2 ? 1.4 : 1.1); });
      horses.update(0); fish.update(t); shafts.update(t); fizz.update(t); water.update(t);
      pod.forEach((m, i) => {
        const at = (b) => new THREE.Vector3(Math.cos(b) * (60 - i * 5), 19 + Math.sin(b * 5 + i) * 3.4, 170 + Math.sin(b) * (120 - i * 6)), a = t * 0.13 - i * 0.09;
        m.position.copy(at(a)); m.lookAt(at(a + 0.02)); m.scale.setScalar(1.5);
      });
    },
  };
}
/** The fountain's bubbles. */
function fountainFizz(course) { const G = course.garden, y = course.heightAt(G.x, G.court); return bubbles([G.x - 1.4, G.x + 1.4, y + 2, y + 15, G.court - 1.4, G.court + 1.4], 60, { size: 0.5, speed: 5, sway: 0.4 }); }
