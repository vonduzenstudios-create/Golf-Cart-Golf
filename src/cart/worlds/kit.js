// Helpers shared by the world cart sets. Everything is in cart space (see src/cart/README.md) unless a comment says otherwise.
import * as THREE from 'three';
import { MODEL as M } from '../model.js';
import { both, cone, latheX, mergeGeometries, normalize, place, sphere, strut } from '../geo.js';

export const RIM_FACE = 0.07; // x of the rim face in wheel space

/** Extrudes an outline drawn in the X-Y plane (seen from the front), `depth` thick, centred on z. */
export function plate(points, depth, { z = 0, bevel = 0.008, holes = [] } = {}) {
  const outline = (Kind, pts) => {
    const s = new Kind();
    pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    s.closePath();
    return s;
  };
  const shape = outline(THREE.Shape, points);
  for (const h of holes) shape.holes.push(outline(THREE.Path, h));
  const d = Math.max(0.002, depth - bevel * 2);
  const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1 });
  g.translate(0, 0, z - d / 2);
  return normalize(g, { facet: true });
}

/** Points round a circle or ellipse in the X-Y plane. */
export function ring(n, rx, ry = rx, cx = 0, cy = 0, from = 0) {
  return Array.from({ length: n }, (_, i) => {
    const a = from + (i / n) * Math.PI * 2;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });
}

/** Turns art drawn facing +Z into rim art facing outwards on a wheel; art at z = 0 sits on the rim face. */
export function onRim(geometry, out = 0) {
  geometry.rotateY(Math.PI / 2);
  geometry.translate(RIM_FACE + out, 0, 0);
  return geometry;
}

/** The dark barrel that sits behind every generated rim. */
export const rimBarrel = () => latheX([[-0.075, 0.118], [0.045, 0.124], [0.045, 0.0]], 16);

/** Four roof posts standing where the stock ones do. */
export function posts(parts, material, topY = M.roofY + 0.03, r = 0.026, seg = 6) {
  const f = M.strutFront;
  parts.add(material, both(strut([M.strutX, f.baseY - 0.06, f.baseZ], [M.strutX, topY, f.topZ], r, seg)));
  parts.add(material, both(strut([M.strutX, M.strutRear.baseY - 0.06, M.strutRear.z], [M.strutX, topY, M.strutRear.z], r, seg)));
}

/** A solid with a flat rectangular bottom that tapers to a (smaller) rectangle on top. */
export function taper(w0, d0, w1, d1, h, [x, y, z]) {
  const a = [[-w0 / 2, 0, -d0 / 2], [w0 / 2, 0, -d0 / 2], [w0 / 2, 0, d0 / 2], [-w0 / 2, 0, d0 / 2]];
  const b = [[-w1 / 2, h, -d1 / 2], [w1 / 2, h, -d1 / 2], [w1 / 2, h, d1 / 2], [-w1 / 2, h, d1 / 2]];
  const out = [];
  const quad = (p, q, r, s) => out.push(...p, ...q, ...r, ...p, ...r, ...s);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    quad(a[j], a[i], b[i], b[j]);
  }
  quad(a[0], a[1], a[2], a[3]);
  quad(b[3], b[2], b[1], b[0]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  return place(normalize(g, { facet: true }), [x, y, z]);
}

/** A thin sheet through a grid of points, visible from both sides. at(u, v) returns [x, y, z] for u, v in 0..1. */
export function sheet(at, nu, nv, thickness = 0.014) {
  const out = [];
  const tri = (p, q, r) => {
    out.push(...p, ...q, ...r);
    for (const c of [p, r, q]) out.push(c[0], c[1] - thickness, c[2]);
  };
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const p = at(i / nu, j / nv);
      const q = at((i + 1) / nu, j / nv);
      const r = at((i + 1) / nu, (j + 1) / nv);
      const s = at(i / nu, (j + 1) / nv);
      tri(p, r, q);
      tri(p, s, r);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  return normalize(g, { facet: true });
}

/** Cartoon eye: white ball, dark pupil, looking along `dir`. */
export function eye(parts, [x, y, z], r, dir = [0, 0, 1]) {
  const d = new THREE.Vector3(...dir).normalize().multiplyScalar(r * 0.62);
  parts.add('white', sphere(r, [x, y, z]));
  parts.add('dark', sphere(r * 0.55, [x + d.x, y + d.y, z + d.z]));
}

/** A row of teeth between two points; `down` is the way they point. */
export function teeth(parts, a, b, n, size, down = -1, material = 'bone') {
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const p = a.map((v, k) => v + (b[k] - v) * t);
    parts.add(material, cone(size * 0.42, size, 4, [p[0], p[1] + (down * size) / 2, p[2]], [down < 0 ? Math.PI : 0, 0, 0]));
  }
}

// ---- trail particles: geometry with its own colours baked in ----

/** Gives a geometry one flat vertex colour. */
export function tint(geometry, color) {
  const g = normalize(geometry);
  const c = new THREE.Color(color);
  const arr = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < arr.length; i += 3) c.toArray(arr, i);
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}
export const merge = (...list) => mergeGeometries(list.flat());

/** Particle size over its life: pops in, holds, shrinks away. */
export const popScale = (t) => (t < 0.12 ? t / 0.12 : t > 0.75 ? (1 - t) / 0.25 : 1);
