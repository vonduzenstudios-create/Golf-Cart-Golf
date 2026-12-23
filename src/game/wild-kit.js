// Drawing helpers shared by the wild nature mini golf holes (decor modules volcano, reef, crystal and dino).
import * as THREE from 'three';
import { vcolMat, paint, merge, mat4, toonGradient } from './toon.js';
import { qMul, qYaw, qFromAxisAngle } from '../../shared/math.js';

export const X = { x: 1, y: 0, z: 0 };
export const cyl = (rt, rb, h, seg = 7) => new THREE.CylinderGeometry(rt, rb, h, seg);
export const cone = (r, h, seg = 7) => new THREE.ConeGeometry(r, h, seg);
export const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
/** A stable 0..1 number for item i, for small variations. */
export const vary = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3();

/** One instanced mesh; place(item, i) returns { x, y, z, q or rot, s: number or [x, y, z] }. */
export function instances(list, geo, mat, place, { shadow = true } = {}) {
  const mesh = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach((it, i) => {
    const p = place(it, i), q = p.q || qYaw(p.rot || 0);
    q4.set(q.x, q.y, q.z, q.w);
    if (Array.isArray(p.s)) s3.set(...p.s); else s3.setScalar(p.s ?? 1);
    mesh.setMatrixAt(i, m4.compose(p3.set(p.x, p.y, p.z), q4, s3));
  });
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}
export const deckQ = (d) => d.q || qMul(qYaw(d.yaw), qFromAxisAngle(X, d.pitch));
/** Draws a unit (-1..1) geometry over every deck of a kind, stretched to the collider. */
export const drawDecks = (course, kind, geo, mat = vcolMat()) => instances(course.decks.filter((d) => d.kind === kind), geo, mat, (d) => ({ x: d.x, y: d.y, z: d.z, q: deckQ(d), s: [d.hx, d.hy, d.hz] }));

/** Draws the course's props of a kind, with one geometry per variant. */
export function drawProps(course, kind, variants, mat = vcolMat(), opts) {
  const g = new THREE.Group(), list = course.props.filter((p) => p.kind === kind);
  variants.forEach((geo, v) => {
    const own = list.filter((p) => (p.v || 0) % variants.length === v);
    if (own.length) g.add(instances(own, geo, Array.isArray(mat) ? mat[v % mat.length] : mat, (p) => ({ x: p.x, y: p.y, z: p.z, rot: p.rot, s: p.s }), opts));
  });
  return g;
}

/** A toon material that gives off its own light. */
export const glowMat = (color, k = 0.45, opts = {}) => new THREE.MeshToonMaterial({ color, emissive: color, emissiveIntensity: k, gradientMap: toonGradient(), ...opts });

/** Drifting specks (embers, bubbles, spores) that rise through a box and wrap round. */
export function specks({ n, box: B, color, size, speed, sway = 1, opacity = 0.9, additive = false }) {
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) pos.set([B[0] + vary(i, 1) * (B[1] - B[0]), B[2] + vary(i, 2) * (B[3] - B[2]), B[4] + vary(i, 3) * (B[5] - B[4])], i * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const x0 = pos.slice();
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, map: dot(), transparent: true, opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
  pts.frustumCulled = false;
  const H = B[3] - B[2];
  return {
    pts,
    update(t) {
      for (let i = 0; i < n; i++) {
        const u = x0[i * 3 + 1] - B[2] + t * speed * (0.6 + vary(i, 4) * 0.8);
        pos[i * 3 + 1] = B[2] + (((u % H) + H) % H);
        pos[i * 3] = x0[i * 3] + Math.sin(t * 0.9 + i) * sway;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
let dotTex = null;
function dot() {
  if (dotTex) return dotTex;
  const n = 32, px = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) px.set([255, 255, 255, Math.hypot(x - 15.5, y - 15.5) < 14 ? 255 : 0], (y * n + x) * 4);
  dotTex = new THREE.DataTexture(px, n, n);
  dotTex.needsUpdate = true;
  return dotTex;
}

/** A skin stretched over rings of points: rings[i] is a list of [x, y, z], all the same length. */
export function loft(rings, color, { closed = false } = {}) {
  const v = [];
  const n = rings[0].length;
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < (closed ? n : n - 1); k++) {
    const a = rings[i][k], b = rings[i][(k + 1) % n], c = rings[i + 1][k], d = rings[i + 1][(k + 1) % n];
    v.push(...a, ...c, ...b, ...b, ...c, ...d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(v.length), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((v.length / 3) * 2), 2));
  return paint(g, color);
}
/** A round limb through points [x, y, z, radius]. */
export function limb(pts, color, seg = 8) {
  const at = pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const rings = pts.map((p, i) => {
    const dir = at[Math.min(i + 1, pts.length - 1)].clone().sub(at[Math.max(i - 1, 0)]).normalize();
    const side = new THREE.Vector3().crossVectors(Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), dir).normalize();
    const up = new THREE.Vector3().crossVectors(dir, side);
    return Array.from({ length: seg }, (_, k) => {
      const a = (k / seg) * Math.PI * 2;
      const o = at[i].clone().addScaledVector(side, Math.cos(a) * p[3]).addScaledVector(up, Math.sin(a) * p[3]);
      return [o.x, o.y, o.z];
    });
  });
  return loft(rings, color, { closed: true });
}
export const solidMesh = (parts, mat = vcolMat({ side: THREE.DoubleSide })) => {
  const m = new THREE.Mesh(merge(parts), mat);
  m.castShadow = m.receiveShadow = true;
  return m;
};
export { vcolMat, paint, merge, mat4 };
