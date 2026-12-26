// Models shared by the Dinosaur world's holes: eggs, nests, ferns, footprints, hollow logs, pterosaurs and triceratops.
import * as THREE from 'three';
import { cyl, cone, vary, instances, solidMesh, vcolMat, paint, merge, mat4, limb } from './wild-kit.js';
import { Sculpt, inked, wobble, glaze, skin } from './sculpt.js';

export const ball = (r) => new THREE.SphereGeometry(r, 16, 12);
/** Eyes for a creature: white, pupil and a glint, looking along dir. */
export const eye = (x, y, z, r, dx, dy, dz, white = '#fff8dc') => [glaze(ball(r), white, mat4(x, y, z)), glaze(ball(r * 0.55), '#1f1a24', mat4(x + dx * r * 0.62, y + dy * r * 0.62, z + dz * r * 0.62)), glaze(ball(r * 0.16), '#ffffff', mat4(x + dx * r * 1.05, y + r * 0.3 + dy * r, z + dz * r * 1.05))];

/** limb() with its faces always turned outwards, for bones, horns and struts that carry an ink outline. */
export function rod(pts, color, seg = 7) {
  const g = limb(pts, color, seg), p = g.attributes.position, n = g.attributes.normal, [a, b] = pts;
  const t = (i) => p.getComponent(0, i) - (a[i] + b[i]) / 2;
  if (t(0) * n.getX(0) + t(1) * n.getY(0) + t(2) * n.getZ(0) >= 0) return g;
  for (const { array: v } of Object.values(g.attributes)) for (let i = 0; i < v.length; i += 9) for (let k = 0; k < 3; k++) { const q = v[i + k]; v[i + k] = v[i + 3 + k]; v[i + 3 + k] = q; }
  g.computeVertexNormals();
  return g;
}

/** Paints a three-toed footprint on a carpet() canvas, heading along yaw a. */
export function footprint(ctx, x, z, a, s, color) {
  ctx.save(); ctx.translate(x, z); ctx.rotate(-a); ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(0, 0, 0.75 * s, 0.9 * s, 0, 0, 7); ctx.fill();
  for (const e of [-1, 0, 1]) { ctx.save(); ctx.rotate(-e * 0.5); ctx.beginPath(); ctx.ellipse(0, 1.5 * s, 0.32 * s, 0.85 * s, 0, 0, 7); ctx.fill(); ctx.restore(); }
  ctx.restore();
}

/** A tangle of twigs over a run of wall colliders. */
export function nestRing(decks) {
  const twig = [];
  for (let i = 0; i < 16; i++) twig.push(glaze(cyl(0.11, 0.17, 4, 6), ['#8a6238', '#a97c48', '#6f4d2c', '#c49a5e'][i % 4], mat4((vary(i) - 0.5) * 1.5, -0.6 + i * 0.12, (vary(i, 2) - 0.5) * 0.6, Math.PI / 2 + (vary(i, 3) - 0.5) * 0.8, 0, (vary(i, 4) - 0.5) * 0.9)));
  return instances(decks, merge(twig), vcolMat(), (d, i) => ({ x: d.x, y: d.y, z: d.z, rot: d.yaw + (vary(i) - 0.5) * 0.2, s: [1.1, 1.2, 0.8 + vary(i) * 0.3] }));
}

/** A speckled egg over an 'egg' prop. */
export function egg(p) {
  const spots = ['#7cc6a4', '#f2a65a', '#b78bd9', '#ff8f8f'][p.v % 4];
  const g = new THREE.SphereGeometry(p.r, 22, 16), q = g.attributes.position;
  for (let i = 0; i < q.count; i++) { const y = q.getY(i) / p.r; q.setXYZ(i, q.getX(i) * (1 - y * 0.12), q.getY(i) * 1.28, q.getZ(i) * (1 - y * 0.12)); }
  return glaze(g, (x, y, z) => (wobble(x / p.r + p.v, y / p.r, z / p.r, 2.1) > 0.36 ? spots : '#fbf3df'), mat4(p.x, p.y + p.r * 1.0, p.z, 0, p.v, 0));
}
export function fern(v) {
  const parts = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + v, l = 2.3 + vary(i, v) * 0.7, pts = Array.from({ length: 5 }, (_, k) => { const u = k / 4; return [Math.cos(a) * l * u, 0.2 + Math.sin(u * 2.5) * 1.5, Math.sin(a) * l * u]; });
    const wide = [0.12, 0.46, 0.5, 0.34, 0.04], sx = -Math.sin(a), sz = Math.cos(a);
    parts.push(skin(pts.map(([x, y, z], k) => [[x + sx * wide[k], y - 0.14, z + sz * wide[k]], [x, y, z], [x - sx * wide[k], y - 0.14, z - sz * wide[k]]]), i % 2 ? '#4fae4a' : '#3a9448'));
  }
  return merge(parts);
}
/** Faces +z, wings along x, 5.4 m each. Returns { g, wings }: turn the wings about z to flap (right one is -1). */
export function pterosaur({ body = '#a0623f', crest = '#d8543a', beak = '#f2c14e', skinA = '#c98358', skinB = '#e0a070' } = {}) {
  const g = new THREE.Group();
  const s = new Sculpt(0.25).ball(0, 0, 0, 0.62, body, { s: [0.85, 0.75, 2.1] }).limb([[0, 0.2, 1, 0.3], [0, 0.55, 1.8, 0.36]], body).limb([[0, 0.55, 2, 0.24], [0, 0.35, 3.6, 0.05]], beak, { k: 0.1 }).limb([[0, 0.7, 1.7, 0.24], [0, 1.25, 0.5, 0.06]], crest, { k: 0.1 });
  g.add(s.mesh(0.14, { outline: 0.05 }));
  const wings = [-1, 1].map((e) => {
    const w = new THREE.Group();
    const front = [[0, 0, 0.9], [e * 1.6, 0.25, 1.1], [e * 3.2, 0.15, 0.9], [e * 5.4, 0, -0.3]], back = [[0, 0, -1.1], [e * 1.4, 0.1, -0.7], [e * 3, 0.05, -0.55], [e * 5.4, 0, -0.35]];
    w.add(new THREE.Mesh(merge([skin([front, back], (x) => (Math.abs(x) > 3 ? skinB : skinA)), limb(front.map((p, i) => [...p, 0.14 - i * 0.03]), '#8a4f30', 5)]), vcolMat({ side: THREE.DoubleSide })));
    g.add(w);
    return w;
  });
  return { g, wings };
}

/** Both ends of a hollow log tunnel. p is the portal; the far end sticks out behind its exit. */
export function hollowLog(p) {
  const g = new THREE.Group();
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
  // The log starts at the portal, and ends behind the exit. A dark disc hides the end of each.
  const back = (q, d) => [q.x - Math.sin(q.yaw) * d, q.y, q.z - Math.cos(q.yaw) * d, q.yaw];
  add(...back(p, 0.6), 7.5, 2.6);
  add(...back(p.to, 6), 7, 4);
  return g;
}

/**
 * A triceratops, 9 m long, facing +z with its feet on y = 0. Returns { g, legs, head }: legs swing about x.
 * Geometry is built once per colour set, so a herd is cheap.
 */
const herds = new Map();
export function triceratops({ hide = '#6f93ad', dark = '#4d6f8c', frill = '#f0a04a', belly = '#d5dfc8' } = {}) {
  const key = hide + frill;
  if (!herds.has(key)) {
    const s = new Sculpt(0.9);
    s.ball(0, 3, -0.6, 2.2, hide, { s: [0.92, 0.88, 1.4] }).ball(0, 3, 1.6, 1.5, hide).limb([[0, 3, -3, 1.3], [0, 2.4, -4.4, 0.7], [0, 1.7, -5.6, 0.2]], hide);
    const body = s.geometry(0.3, { tint: (c, x, y, z, n) => (n.y < -0.45 ? belly : n.y > 0 && Math.sin(z * 2.6 + wobble(x, y, z, 0.9) * 1.4) > 0.55 ? dark : null) });
    const l = new Sculpt(0.4).limb([[0, 0.5, 0, 0.95], [0, -0.9, 0, 0.66], [0, -1.7, 0.05, 0.72]], hide);
    for (const e of [-1, 0, 1]) l.ball(e * 0.42, -1.78, 0.6, 0.27, '#f1e8d2', { k: 0.08 });
    const h = new Sculpt(0.45);
    h.ball(0, 0.1, 0.9, 1.25, hide, { s: [0.9, 0.85, 1.25] }).ball(0, -0.25, 2.3, 0.8, hide, { s: [0.75, 0.85, 1.1] }).ball(0, -0.45, 2.95, 0.5, '#e6cf9a', { s: [0.6, 1, 0.9], k: 0.15 });
    h.ball(0, 1.35, -0.35, 2.05, frill, { s: [1, 0.86, 0.17], rot: [-0.5, 0, 0], k: 0.25 });
    const parts = [h.geometry(0.2, { tint: (c, x, y, z) => { const r = Math.hypot(x, y - 1.2); return y > 0.7 && z < 0.6 && r > 0.9 ? (r > 1.6 ? dark : Math.sin(Math.atan2(x, y - 0.6) * 9) > 0.2 ? '#fff0c4' : frill) : null; } })];
    for (const e of [-1, 1]) parts.push(rod([[e * 0.62, 0.75, 1.3, 0.3], [e * 0.85, 1.35, 2.3, 0.22], [e * 0.9, 1.5, 3.4, 0.03]], '#fff6e0', 8), ...eye(e * 0.98, 0.3, 1.35, 0.3, e * 0.85, 0.05, 0.4));
    parts.push(rod([[0, 0.3, 2.6, 0.26], [0, 0.95, 3, 0.03]], '#fff6e0', 8));
    for (let i = -4; i <= 4; i++) { const a = i * 0.36; parts.push(paint(cone(0.2, 0.6, 5), '#fff6e0', mat4(Math.sin(a) * 2.02, 1.3 + Math.cos(a) * 1.62, -1.05 - Math.cos(a) * 0.2, -0.4, 0, -a))); }
    herds.set(key, { body, leg: l.geometry(0.2), head: merge(parts) });
  }
  const G = herds.get(key), g = new THREE.Group(), head = inked(G.head, 0.06);
  g.add(inked(G.body, 0.08));
  head.position.set(0, 3.1, 2.7);
  const legs = [[-1.2, 1.5], [1.2, 1.5], [-1.25, -2], [1.25, -2]].map(([x, z]) => { const m = inked(G.leg, 0.06); m.position.set(x, 2.4, z); g.add(m); return m; });
  g.add(head);
  return { g, legs, head };
}
