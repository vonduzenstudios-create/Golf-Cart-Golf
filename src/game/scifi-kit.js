// Modelling kit for the Robot Factory, Mad Science Lab, Rooftop City and Moon Base decor: bevelled and smooth-shaded
// parts, bent pipes, gears, dressed walls, textured floors and canvas signs. Everything painted here has the same
// attributes as decor-kit's box/cyl/ball, so the parts merge together.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mat4, toonGradient } from './toon.js';
import { deckQ, solid } from './decor-kit.js';

const tmp = new THREE.Color();
/** Paints a geometry one colour (or by a function of position) and keeps its smooth normals. */
export function soft(geo, color, matrix) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (matrix) g.applyMatrix4(matrix);
  g.deleteAttribute('uv');
  const p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    if (typeof color === 'function') { const f = i - (i % 3), m = (k) => (p.getComponent(f, k) + p.getComponent(f + 1, k) + p.getComponent(f + 2, k)) / 3; tmp.set(color(m(0), m(1), m(2))); } else if (!i) tmp.set(color);
    tmp.toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
/** A box with rounded edges. */
export const rbox = (x, y, z, w, h, d, color, r = 0.18, ry = 0, rx = 0, rz = 0) => soft(new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w * 0.49, h * 0.49, d * 0.49)), color, mat4(x, y, z, rx, ry, rz));
export const orb = (x, y, z, r, color, sy = 1, sz = 1) => soft(new THREE.SphereGeometry(r, r < 0.5 ? 9 : r < 1.5 ? 12 : 20, r < 0.5 ? 6 : r < 1.5 ? 8 : 14), color, mat4(x, y, z, 0, 0, 0, 1, sy, sz));
export const rod = (x, y, z, r0, r1, h, color, rx = 0, rz = 0, n = Math.max(r0, r1) < 0.4 ? 7 : Math.max(r0, r1) < 1.2 ? 12 : 18) => soft(new THREE.CylinderGeometry(r0, r1, h, n), color, mat4(x, y, z, rx, 0, rz));
export const ringOf = (x, y, z, R, r, color, rx = 0, ry = 0, arc = Math.PI * 2) => soft(new THREE.TorusGeometry(R, r, r < 0.2 ? 5 : 8, R < 1.2 ? 14 : 26, arc), color, mat4(x, y, z, rx, ry, 0));
/** A turned shape from [radius, height] pairs. */
export const lathe = (pts, color, x = 0, y = 0, z = 0, n = 24) => soft(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), n), color, mat4(x, y, z));
/** An outline in the xy plane pushed out along z, centred, with bevelled edges. */
export function extrude(shape, depth, color, matrix, bevel = 0.08) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.01, depth - bevel * 2), bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 14 });
  g.translate(0, 0, -(depth - bevel * 2) / 2);
  return soft(g, color, matrix);
}
export function shapeOf(pts, holes = []) {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const [x, y, r] of holes) { const h = new THREE.Path(); h.absarc(x, y, r, 0, Math.PI * 2, true); s.holes.push(h); }
  return s;
}
/** A proper gear lying in the xy plane: r is the root radius, tooth how far the teeth stick out. */
export function gear(r, tooth, n, depth, color, holes = 5) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, w = (Math.PI * 2) / n;
    for (const [k, rr] of [[-0.3, r], [-0.17, r + tooth], [0.17, r + tooth], [0.3, r]]) pts.push([Math.sin(a + k * w) * rr, Math.cos(a + k * w) * rr]);
  }
  const cut = Array.from({ length: holes }, (_, i) => { const a = ((i + 0.5) / holes) * Math.PI * 2; return [Math.sin(a) * r * 0.62, Math.cos(a) * r * 0.62, r * 0.2]; });
  return extrude(shapeOf(pts, cut), depth, color, undefined, 0.12);
}
/** A pipe through a list of points with rounded bends, and a flange at every joint. */
export function pipe(points, r, color, { bend = 3, flange = null, n = 12 } = {}) {
  const P = points.map((p) => new THREE.Vector3(...p)), path = new THREE.CurvePath(), out = [];
  let from = P[0];
  for (let i = 1; i < P.length; i++) {
    const dir = P[i].clone().sub(P[i - 1]), len = dir.length(); dir.normalize();
    const cut = i < P.length - 1 ? Math.min(bend, len * 0.45, P[i + 1].distanceTo(P[i]) * 0.45) : 0;
    const to = P[i].clone().addScaledVector(dir, -cut);
    path.add(new THREE.LineCurve3(from, to));
    if (flange) for (const at of [from, to]) {
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      out.push(soft(new THREE.CylinderGeometry(r * 1.22, r * 1.22, r * 0.4, 20), flange, new THREE.Matrix4().compose(at, q, new THREE.Vector3(1, 1, 1))));
    }
    if (cut) { const next = P[i + 1].clone().sub(P[i]).normalize(); from = P[i].clone().addScaledVector(next, cut); path.add(new THREE.QuadraticBezierCurve3(to, P[i], from)); }
  }
  const L = path.getLength();
  out.unshift(soft(new THREE.TubeGeometry(path, Math.max(8, Math.round(L / 1.6)), r, n, false), color));
  return out;
}

/** Builds parts for a wall deck in its own frame: z runs along it, y is up from its foot. fn(L, H, T, d) returns parts. */
export function dress(d, fn) {
  const q = deckQ(d), m = new THREE.Matrix4().compose(new THREE.Vector3(d.x, d.y, d.z), new THREE.Quaternion(q.x, q.y, q.z, q.w), new THREE.Vector3(1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(0, -d.hy, 0));
  return fn(d.hz * 2, d.hy * 2, d.hx * 2, d).map((g) => g.applyMatrix4(m));
}
export const dressAll = (decks, fn) => decks.flatMap((d) => dress(d, fn));
/** Even positions along a length, about `step` apart and `end` in from both ends. */
export const spread = (L, step, end = 0) => { const n = Math.max(1, Math.round((L - end * 2) / step)); return Array.from({ length: n + 1 }, (_, i) => -L / 2 + end + ((L - end * 2) * i) / n); };

/** The side of a raised floor: a band that hangs `drop` metres from the outer edge of the course's areas. */
export function skirt(course, color, drop = 1.6, trim = null) {
  const out = [], pos = [], pos2 = [], edge = (x1, z1, x2, z2, ox, oz) => {
    const mx = (x1 + x2) / 2 + ox * 0.3, mz = (z1 + z2) / 2 + oz * 0.3;
    if (course.maskAt(mx, mz)) return;
    const a = course.heightAt(x1 - ox * 0.2, z1 - oz * 0.2), b = course.heightAt(x2 - ox * 0.2, z2 - oz * 0.2);
    const face = (list, hi, lo, off) => { const X1 = x1 + ox * off, Z1 = z1 + oz * off, X2 = x2 + ox * off, Z2 = z2 + oz * off; list.push(X1, a + hi, Z1, X1, a + lo, Z1, X2, b + lo, Z2, X1, a + hi, Z1, X2, b + lo, Z2, X2, b + hi, Z2); };
    face(pos, 0.02, -drop, 0);
    if (trim) face(pos2, -0.15, -0.55, 0.06);
  };
  for (const a of [...course.areas, ...(course.vat ? [{ ...course.vat, pit: true }] : [])]) {
    const s = a.pit ? -1 : 1;
    if (a.r) { const n = Math.round(a.r * 3); for (let i = 0; i < n; i++) { const u = (i / n) * Math.PI * 2, v = ((i + 1) / n) * Math.PI * 2, m = (u + v) / 2; edge(a.cx + Math.cos(u) * a.r, a.cz + Math.sin(u) * a.r, a.cx + Math.cos(v) * a.r, a.cz + Math.sin(v) * a.r, Math.cos(m), Math.sin(m)); } continue; }
    for (let x = a.x0; x < a.x1; x += 2) { const e = Math.min(a.x1, x + 2); edge(x, a.z0, e, a.z0, 0, -s); edge(x, a.z1, e, a.z1, 0, s); }
    for (let z = a.z0; z < a.z1; z += 2) { const e = Math.min(a.z1, z + 2); edge(a.x0, z, a.x0, e, -s, 0); edge(a.x1, z, a.x1, e, s, 0); }
  }
  for (const [list, c] of [[pos, color], [pos2, trim]]) if (list.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); g.computeVertexNormals(); out.push(soft(g, c)); }
  const mesh = solid(out, { mat: new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient(), side: THREE.DoubleSide }) });
  mesh.castShadow = false;
  return mesh;
}

/** A canvas texture drawn by fn(ctx, w, h). */
export function canvasTex(w, h, fn, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
/**
 * A textured floor laid over part of a course, following the ground. `tile` is how many metres the texture spans; with
 * `fit` it is stretched once over the whole rectangle, and with `cut` the texture's clear parts are left out. It sits on the terrain grid, so it never dips under it.
 */
export function floorSheet(course, r, tex, { tile = 4, fit = false, lift = 0.03, opacity = 1, holes = true, cut = false } = {}) {
  const cuts = (a, b) => { const o = [a]; for (let v = Math.floor(a / 2) * 2 + 2; v < b - 0.01; v += 2) o.push(v); o.push(b); return o; };
  const X = cuts(r.x0, r.x1), Z = cuts(r.z0, r.z1), pos = [], uv = [], idx = [], W = X.length;
  for (const z of Z) for (const x of X) {
    const cx = Math.min(r.x1 - 0.02, Math.max(r.x0 + 0.02, x)), cz = Math.min(r.z1 - 0.02, Math.max(r.z0 + 0.02, z));
    pos.push(x, course.heightAt(cx, cz) + lift, z);
    if (fit) uv.push((r.x1 - x) / (r.x1 - r.x0), (z - r.z0) / (r.z1 - r.z0)); else uv.push(-x / tile, z / tile);
  }
  for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < W - 1; i++) {
    const mx = (X[i] + X[i + 1]) / 2, mz = (Z[j] + Z[j + 1]) / 2;
    if (holes && !course.maskAt(mx, mz)) continue;
    const a = j * W + i, b = a + 1, c = a + W, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshToonMaterial({ map: tex, gradientMap: toonGradient(), transparent: opacity < 1, opacity, alphaTest: cut ? 0.5 : 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  m.receiveShadow = true;
  return m;
}
/** A flat lit sign facing +z in its own frame, w by h metres. */
export function sign(w, h, draw, { px = 48, glow = true } = {}) {
  const map = canvasTex(Math.round(w * px), Math.round(h * px), draw, false);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow ? new THREE.MeshBasicMaterial({ map }) : new THREE.MeshToonMaterial({ map, gradientMap: toonGradient() }));
}
/** Fills the background and writes centred bold text. */
export function label(x, w, h, text, { bg = '#1b2233', fg = '#ffe45c', size = 0.6, edge = null, font = '"Trebuchet MS", sans-serif' } = {}) {
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  if (edge) { x.strokeStyle = edge; x.lineWidth = h * 0.09; x.strokeRect(x.lineWidth / 2, x.lineWidth / 2, w - x.lineWidth, h - x.lineWidth); }
  x.font = `900 ${h * size}px ${font}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = fg; x.fillText(text, w / 2, h * 0.54, w * 0.9);
}
/** Copies one built geometry to many places as an instanced mesh: spots are { x, y, z, yaw, s }. */
export function copies(geo, spots, mat, shadow = true) {
  const mesh = new THREE.InstancedMesh(geo, mat, spots.length);
  spots.forEach((p, i) => mesh.setMatrixAt(i, mat4(p.x, p.y, p.z, 0, p.yaw || 0, 0, p.s || 1)));
  mesh.castShadow = mesh.receiveShadow = shadow; mesh.frustumCulled = false;
  return mesh;
}
/** A see-through material for glass. */
export const glassMat = (color = '#bff4ff', opacity = 0.28) => new THREE.MeshToonMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, gradientMap: toonGradient() });
