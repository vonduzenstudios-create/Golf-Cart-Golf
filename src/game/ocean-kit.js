// Scenery shared by the Deep Sea holes: coral, kelp, rocks, shoals of fish, shafts of light, bubbles and rippled sand.
import * as THREE from 'three';
import { cyl, vary, instances, drawProps, sweepRails, specks, vcolMat, paint, merge, mat4, limb, ink2d } from './wild-kit.js';
import { Sculpt, inked, wobble } from './sculpt.js';

export const CORALS = ['#ff6f91', '#ff9e5e', '#c77dff', '#ffd166', '#ff5d6c'];
export const shade = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
export const pale = (hex, k = 0.5) => '#' + new THREE.Color(hex).lerp(new THREE.Color('#fff6ea'), k).getHexString();

// ---- coral, all sculpted once per colour and planted many times

export function branchcoral(color, k) {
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
export function fancoral(color) {
  const s = new Sculpt(0.16);
  s.limb([[0, -0.3, 0, 0.3], [0, 0.7, 0, 0.2]], color);
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.27, l = 3 - Math.abs(i) * 0.13, p = (r) => [Math.sin(a) * r, 0.5 + Math.cos(a) * r, Math.sin(i * 1.3) * 0.06];
    s.limb([[...p(0.1), 0.15], [...p(l * 0.6), 0.12], [...p(l), 0.09]], color);
    if (i < 4) for (const r of [1.1, 1.8, 2.45]) { const b = (i + 1) * 0.27; s.limb([[...p(r), 0.08], [Math.sin(b) * (r + 0.18), 0.5 + Math.cos(b) * (r + 0.18), 0, 0.08]], pale(color, 0.35)); }
  }
  return s.geometry(0.21);
}
export function tubecoral(color) {
  const s = new Sculpt(0.35);
  const t = Array.from({ length: 6 }, (_, i) => { const a = i * 1.1, r = i ? 0.8 : 0; return [Math.cos(a) * r, Math.sin(a) * r, 1.3 + vary(i, 9) * 1.6]; });
  for (const [x, z, h] of t) s.limb([[x * 0.6, -0.3, z * 0.6, 0.36], [x * 1.15, h, z * 1.15, 0.5]], color);
  for (const [x, z, h] of t) s.carve((q) => q.limb([[x * 1.1, h * 0.75, z * 1.1, 0.3], [x * 1.18, h + 0.7, z * 1.18, 0.36]], shade(color, 0.42), { k: 0.1 }));
  return s.geometry(0.27, { tint: (c, x, y) => (c.r + c.g + c.b > 0.9 && Math.sin(y * 9) > 0.7 ? pale(color, 0.3) : null) });
}
export function tablecoral(color) {
  const s = new Sculpt(0.4);
  s.limb([[0, -0.4, 0, 0.6], [0.1, 1.4, 0, 0.36]], shade(color, 0.8));
  s.ball(0.1, 1.75, 0, 2.3, color, { s: [1, 0.13, 0.9] }).ball(0.6, 2.5, 0.2, 1.4, pale(color, 0.2), { s: [1, 0.15, 1] }).limb([[0.2, 1.6, 0, 0.3], [0.6, 2.5, 0.2, 0.25]], shade(color, 0.8));
  return s.geometry(0.32, { bump: (x, y, z) => wobble(x, y, z, 3.2) * 0.05 });
}
export function braincoral(p) {
  const R = p.r, s = new Sculpt(0.2).ball(0, R * 0.75, 0, R, '#f4577f');
  const maze = (x, y, z) => Math.sin(x * 5 / R + Math.sin(z * 6 / R) * 1.3 + Math.sin(y * 5 / R)) * Math.cos(y * 4 / R + Math.sin(x * 5 / R));
  return s.geometry(0.13, { tint: (c, x, y, z) => (maze(x, y, z) > 0.12 ? '#ffa3bb' : null), bump: (x, y, z) => (maze(x, y, z) > 0.12 ? 0.05 : -0.07) }).applyMatrix4(mat4(p.x, p.y, p.z));
}
export function kelp(v) {
  const parts = [];
  for (let k = 0; k < 3; k++) {
    const h = 6 + k * 1.8 + v, a = k * 2.1, n = 9;
    const pts = Array.from({ length: n }, (_, i) => { const u = i / (n - 1); return [Math.cos(a) * 0.5 + Math.sin(u * 5 + a) * 0.6 * u, u * h - 0.3, Math.sin(a) * 0.5 + Math.cos(u * 4 + a) * 0.5 * u, 0.13 * (1 - u * 0.6)]; });
    parts.push(limb(pts, '#2f8a55', 5));
    for (let i = 1; i < n; i++) { const e = i % 2 ? 1 : -1; parts.push(paint(new THREE.SphereGeometry(0.55, 7, 5), i % 3 ? '#4fb86f' : '#3a9a5f', mat4(pts[i][0] + e * 0.5 * Math.cos(a), pts[i][1], pts[i][2] + e * 0.5 * Math.sin(a), 0, -a, e * 0.6, 1.1, 0.42, 0.14))); }
  }
  return merge(parts);
}
export function reefrock(v) {
  const s = new Sculpt(0.6);
  s.ball(0, 0.4, 0, 1.3, '#6f8aa0', { s: [1.2, 0.95, 1] }).ball(0.9, 0.2, 0.5, 0.9, '#5f7a92').ball(-0.7, 0.9, 0.2 + v, 0.8, '#7f9ab0');
  return s.geometry(0.34, { bump: (x, y, z) => wobble(x, y, z, 1.7 + v) * 0.14, tint: (c, x, y, z, n) => (n.y > 0.72 ? (wobble(x, y, z, 2.5) > 0 ? '#e58ab0' : '#a9d39a') : null) });
}
export const fishGeo = (color, stripe, fin) => new Sculpt(0.12)
  .ball(0, 0, 0, 0.62, color, { s: [0.45, 0.85, 1.3] }).ball(0, 0, -0.95, 0.4, fin, { s: [0.14, 1.2, 0.7] }).ball(0, 0.55, -0.1, 0.36, fin, { s: [0.16, 0.8, 1.2] }).ball(0, -0.5, -0.1, 0.28, fin, { s: [0.16, 0.8, 1] })
  .ball(0.26, 0.14, 0.45, 0.1, '#15151f', { k: 0.01 }).ball(-0.26, 0.14, 0.45, 0.1, '#15151f', { k: 0.01 })
  .geometry(0.17, { tint: (c, x, y, z) => (Math.abs(z - 0.18) < 0.12 || Math.abs(z + 0.3) < 0.1 ? stripe : null) });


/** Every coral, kelp and rock the course has planted. */
export function drawReef(course, { rock = reefrock } = {}) {
  const g = new THREE.Group(), soft = vcolMat({ side: THREE.DoubleSide }), has = new Set(course.props.map((p) => p.kind));
  const add = (kind, make, mat, opts) => { if (has.has(kind)) g.add(drawProps(course, kind, make(), mat, opts)); };
  add('branchcoral', () => CORALS.slice(0, 4).map(branchcoral));
  add('fancoral', () => CORALS.slice(0, 4).map(fancoral), soft);
  add('tubecoral', () => CORALS.slice(1).map(tubecoral));
  add('tablecoral', () => [CORALS[0], '#5ad1c0', CORALS[2]].map(tablecoral));
  add('kelp', () => [kelp(0), kelp(1.5)], soft, { shadow: false });
  add('reefrock', () => [rock(0), rock(0.5)]);
  return g;
}

/** Cross-section of a rounded kerb for sweepRails: strips 0 and 9 are its sides, the rest its crust. */
export const KERB = [[-0.45, -3.2], [-0.52, -0.9], [-0.6, -0.8], [-0.72, -0.5], [-0.66, -0.12], [-0.35, 0.14], [0, 0.22], [0.35, 0.14], [0.66, -0.12], [0.72, -0.6], [0.6, -3.2]];
/** The tall slick banks at the corners: face colours, top and back. */
export const drawBanks = (course, kind, faces, top, rear) => sweepRails(course, kind, [[-0.45, -5], [-0.5, -0.3], [-0.2, 0.1], [0.4, 0.1], [0.8, -0.6], [0.9, -5]], (i, a) => (i === 0 ? faces[Math.floor(a / 1.1) % faces.length] : i < 3 ? top : rear));

/** Rippled sand, for carpet(). */
export function paintSand(ctx, B, base, ripple) {
  ctx.fillStyle = base; ctx.fillRect(B.x0, B.z0, B.x1 - B.x0, B.z1 - B.z0);
  ctx.lineWidth = 0.28; ctx.strokeStyle = ripple;
  for (let z = B.z0; z < B.z1; z += 1.7) { ctx.beginPath(); for (let x = B.x0; x <= B.x1; x += 1.4) ctx.lineTo(x, z + Math.sin(x * 0.55 + Math.sin(z * 0.6) * 2) * 0.42 + Math.sin(x * 0.17 + z) * 0.5); ctx.stroke(); }
}
/** Shells and starfish pressed into the floor. */
export function paintShells(ctx, B, n, colors = ['#ffb59e', '#fff6e0', '#d9b8f0', '#ffd98a'], star = '#ff9466') {
  for (let i = 0; i < n; i++) {
    const x = B.x0 + vary(i, 1) * (B.x1 - B.x0), z = B.z0 + vary(i, 2) * (B.z1 - B.z0), r = 0.22 + vary(i, 3) * 0.2;
    if (i % 5) ink2d.disc(ctx, x, z, r, colors[i % colors.length]);
    else for (let k = 0; k < 5; k++) { const a = k * 1.257 + i; ink2d.poly(ctx, [[x, z], [x + Math.cos(a) * r * 2.6, z + Math.sin(a) * r * 2.6]], star, r * 0.9); }
  }
}
/** The tee mat, with a line to tee up on. */
export function paintTee(ctx, edge, mat, line) {
  ctx.fillStyle = edge; ctx.fillRect(-9.6, -13, 19.2, 20);
  ctx.fillStyle = mat; ctx.fillRect(-9, -12.4, 18, 18.8);
  ctx.fillStyle = line; ctx.fillRect(-9, -0.25, 18, 0.5);
}

/** Shoals that circle over the course: [{ c: [x, y, z], r, n, sp, col: [body, stripe, fin], s }]. Returns { group, update }. */
export function shoals(list, mat = vcolMat()) {
  const group = new THREE.Group(), o = new THREE.Object3D();
  const all = list.map((s) => { const m = new THREE.InstancedMesh(fishGeo(...s.col), mat, s.n); m.frustumCulled = false; group.add(m); return { ...s, m }; });
  return {
    group,
    update(t) {
      for (const s of all) {
        o.scale.setScalar(s.s || 1.2);
        for (let i = 0; i < s.n; i++) {
          const a = t * s.sp + vary(i, 3) * 1.5, r = s.r + (vary(i, 4) - 0.5) * 7;
          o.position.set(s.c[0] + Math.cos(a) * r, s.c[1] + (vary(i, 5) - 0.5) * 4 + Math.sin(t + i) * 0.3, s.c[2] + Math.sin(a) * r);
          o.rotation.set(0, Math.atan2(-Math.sin(a) * s.sp, Math.cos(a) * s.sp) + Math.sin(t * 7 + i) * 0.12, 0);
          o.updateMatrix();
          s.m.setMatrixAt(i, o.matrix);
        }
        s.m.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
/** Shafts of light down from the surface, scattered over { x0, x1, z0, z1 }. */
export function lightShafts({ x0, x1, z0, z1 }, n = 14, color = 0xc9fff4, k = 1) {
  const group = new THREE.Group(), list = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(cyl(1.5 + vary(i) * 2, 5 + vary(i, 1) * 4, 80, 10).toNonIndexed(), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.07 * k, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    m.position.set(x0 + vary(i, 2) * (x1 - x0), 36, z0 + ((i + 0.5) / n) * (z1 - z0));
    m.rotation.set(0.12, 0, -0.22);
    list.push(m); group.add(m);
  }
  return { group, update(t) { list.forEach((m, i) => { m.material.opacity = (0.05 + 0.035 * Math.sin(t * 0.6 + i * 1.7)) * k; }); } };
}
export const bubbles = (box, n = 420, o = {}) => specks({ n, box, color: 0xdffaff, size: 0.36, speed: 2.4, sway: 0.7, opacity: 0.65, ...o });

/** A disc of turning water for the mouth of a door or a vent. Spin it with mesh.rotation.z. */
export function swirl(r, dark, light, opacity = 1) {
  const cv = document.createElement('canvas'), n = 256;
  cv.width = cv.height = n;
  const c = cv.getContext('2d');
  c.translate(n / 2, n / 2); c.scale(n / 2, n / 2);
  ink2d.disc(c, 0, 0, 1, dark);
  for (let k = 0; k < 5; k++) ink2d.poly(c, Array.from({ length: 24 }, (_, i) => { const u = i / 23, a = k * 1.2566 + u * 3.6; return [Math.cos(a) * u, Math.sin(a) * u]; }), light, 0.13);
  ink2d.disc(c, 0, 0, 0.16, light);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ map, transparent: opacity < 1, opacity, side: THREE.DoubleSide }));
}

/** A seahorse, standing 5 m tall on its curled tail and looking down +z. */
export function seahorse(color, fin) {
  const s = new Sculpt(0.4), belly = pale(color, 0.45);
  s.limb([[0, 3.7, -0.1, 0.42], [0, 2.9, -0.35, 0.62], [0, 2.1, -0.2, 0.72], [0, 1.3, 0.1, 0.5], [0, 0.6, 0.05, 0.34], [0, 0.2, -0.4, 0.26], [0, 0.35, -0.9, 0.2], [0, 0.75, -0.85, 0.15], [0, 0.7, -0.55, 0.1]], color);
  s.ball(0, 4.1, 0.15, 0.62, color, { s: [0.85, 1, 1.05] }).limb([[0, 4, 0.5, 0.3], [0, 3.75, 1.35, 0.17], [0, 3.72, 1.5, 0.22]], color);
  for (let i = 0; i < 4; i++) s.ball(0, 4.75 - i * 0.12, 0.25 - i * 0.28, 0.17, fin, { k: 0.15 });
  s.ball(0, 2.6, -1, 0.75, fin, { s: [0.12, 1, 0.7], k: 0.1 });
  for (const e of [-1, 1]) s.ball(e * 0.5, 4.2, 0.35, 0.2, '#fffbe8', { k: 0.03 }).ball(e * 0.62, 4.22, 0.44, 0.11, '#1b1726', { k: 0.01 });
  return s.geometry(0.15, { tint: (c, x, y, z, n) => (y < 3.6 && n.z > 0.45 && c.r + c.g + c.b < 2.4 ? (Math.sin(y * 9) > 0.2 ? belly : null) : null) });
}
/** Seahorses that bob up and down where they stand: spots [[x, y, z, yaw, size], ...]. */
export function seahorses(spots, colors) {
  const group = new THREE.Group(), geos = colors.map(([a, b]) => seahorse(a, b));
  const all = spots.map(([x, y, z, yaw, k = 1], i) => { const m = inked(geos[i % geos.length], 0.05); m.position.set(x, y, z); m.rotation.y = yaw; m.scale.setScalar(k); m.userData.y = y; group.add(m); return m; });
  return { group, update(t) { all.forEach((m, i) => { m.position.y = m.userData.y + 0.5 + Math.sin(t * 1.6 + i * 1.9) * 0.4; m.rotation.z = Math.sin(t * 1.1 + i) * 0.08; }); } };
}
