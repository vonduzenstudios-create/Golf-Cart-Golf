// Small geometry toolkit for the procedural cart parts. Every helper returns
// a non-indexed BufferGeometry with position + normal (+ uv), already placed
// in cart space, so parts can be merged per material.

import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _up = new THREE.Vector3(0, 1, 0);

/** Makes any geometry mergeable: non-indexed, with only position/normal/uv. */
export function normalize(geometry, { facet = false } = {}) {
  let g = geometry.index ? geometry.toNonIndexed() : geometry;
  for (const name of Object.keys(g.attributes)) {
    if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name);
  }
  if (facet || !g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) {
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  }
  g.morphAttributes = {};
  return g;
}

/** Move/rotate/scale a geometry. `rot` is [x, y, z] Euler radians. */
export function place(geometry, pos = [0, 0, 0], rot = null, scale = null) {
  _e.set(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0);
  _q.setFromEuler(_e);
  const s = scale == null ? [1, 1, 1] : typeof scale === 'number' ? [scale, scale, scale] : scale;
  _m.compose(new THREE.Vector3(...pos), _q, new THREE.Vector3(...s));
  geometry.applyMatrix4(_m);
  return geometry;
}

export function box(w, h, d, pos, rot) {
  return place(normalize(new THREE.BoxGeometry(w, h, d)), pos, rot);
}

/** Box with chamfered edges, for a softer low-poly look. */
export function roundBox(w, h, d, r, pos, rot, smooth = true) {
  r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001);
  const shape = new THREE.Shape();
  const x = w / 2;
  const y = h / 2;
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y);
  shape.quadraticCurveTo(x, -y, x, -y + r);
  shape.lineTo(x, y - r);
  shape.quadraticCurveTo(x, y, x - r, y);
  shape.lineTo(-x + r, y);
  shape.quadraticCurveTo(-x, y, -x, y - r);
  shape.lineTo(-x, -y + r);
  shape.quadraticCurveTo(-x, -y, -x + r, -y);
  const bevel = Math.min(r, d / 2 - 0.001);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: d - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 2,
    curveSegments: 3,
  });
  g.translate(0, 0, -(d - bevel * 2) / 2);
  return place(smooth ? smoothed(g) : normalize(g, { facet: true }), pos, rot);
}

/** Cylinder along Y by default. */
export function cyl(rTop, rBottom, h, seg, pos, rot, open = false) {
  return place(normalize(new THREE.CylinderGeometry(rTop, rBottom, h, seg, 1, open)), pos, rot);
}

export function sphere(r, pos, scale, detail = 1) {
  return place(smoothed(new THREE.IcosahedronGeometry(r, detail)), pos, null, scale);
}

export function cone(r, h, seg, pos, rot) {
  return place(normalize(new THREE.ConeGeometry(r, h, seg)), pos, rot);
}

export function torus(R, r, pos, rot, radial = 6, tubular = 14, arc = Math.PI * 2) {
  return place(normalize(new THREE.TorusGeometry(R, r, radial, tubular, arc)), pos, rot);
}

/** A round bar between two points. */
export function strut(a, b, r = 0.02, seg = 6) {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const dir = vb.clone().sub(va);
  const len = dir.length();
  const g = normalize(new THREE.CylinderGeometry(r, r, len, seg, 1));
  _q.setFromUnitVectors(_up, dir.normalize());
  _m.compose(va.add(vb).multiplyScalar(0.5), _q, new THREE.Vector3(1, 1, 1));
  g.applyMatrix4(_m);
  return g;
}

/** A bent tube through a list of points (smooth curve). */
export function tube(points, r = 0.02, seg = 6, steps = 12, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed, 'catmullrom', 0.4);
  const g = normalize(new THREE.TubeGeometry(curve, steps, r, seg, closed));
  if (closed) return g;
  // cap the ends with little spheres so tubes read as solid
  const a = points[0];
  const b = points[points.length - 1];
  return mergeGeometries([g, sphere(r, a, null, 0), sphere(r, b, null, 0)]);
}

/** Extrude a 2D outline (in the Z-Y side plane: x = forward, y = up) across the cart's width. */
export function extrudeSide(points, width, { bevel = 0.015, x = 0, smooth = false } = {}) {
  const shape = new THREE.Shape();
  points.forEach(([z, y], i) => (i ? shape.lineTo(z, y) : shape.moveTo(z, y)));
  shape.closePath();
  const depth = Math.max(0.002, width - bevel * 2);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 1,
  });
  g.translate(0, 0, -depth / 2);
  g.rotateY(-Math.PI / 2); // outline x -> cart z, extrusion -> cart x
  g.translate(x, 0, 0);
  return smooth ? smoothed(g) : normalize(g, { facet: true });
}

/** Extrude a 2D outline lying flat (x, z) upward by `height`. */
export function extrudeUp(points, height, y = 0, bevel = 0.01) {
  const shape = new THREE.Shape();
  points.forEach(([px, pz], i) => (i ? shape.lineTo(px, -pz) : shape.moveTo(px, -pz)));
  shape.closePath();
  const depth = Math.max(0.002, height - bevel * 2);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 1,
  });
  g.rotateX(-Math.PI / 2); // shape y -> -z, extrusion -> +y
  g.translate(0, y + bevel, 0);
  return normalize(g, { facet: true });
}

/** Lathe around the X axis (for wheels). Profile points are [x, radius]. */
export function latheX(profile, seg = 16, facet = false) {
  const pts = profile.map(([x, r]) => new THREE.Vector2(r, x));
  const g = new THREE.LatheGeometry(pts, seg);
  g.rotateZ(-Math.PI / 2); // lathe axis Y -> X
  return facet ? normalize(g, { facet: true }) : smoothed(g);
}

/** Welds vertices and recomputes normals so the surface shades smoothly. */
export function smoothed(geometry, angleSafe = true) {
  let g = geometry.clone();
  g.deleteAttribute('normal');
  if (g.attributes.uv && angleSafe) g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-4);
  g.computeVertexNormals();
  return normalize(g);
}

/** Mirror a geometry across the YZ plane (left <-> right), fixing winding. */
export function mirrorX(geometry) {
  const g = geometry.clone();
  g.scale(-1, 1, 1);
  const pos = g.attributes.position;
  const swap = (attr) => {
    if (!attr) return;
    const n = attr.itemSize;
    for (let i = 0; i < attr.count; i += 3) {
      for (let k = 0; k < n; k++) {
        const a = attr.array[(i + 1) * n + k];
        attr.array[(i + 1) * n + k] = attr.array[(i + 2) * n + k];
        attr.array[(i + 2) * n + k] = a;
      }
    }
  };
  swap(pos);
  swap(g.attributes.normal);
  swap(g.attributes.uv);
  return g;
}

/** Both a part and its mirror image. */
export function both(geometry) {
  return [geometry, mirrorX(geometry)];
}

/**
 * Collects geometries per named material, then merges each bucket into one
 * mesh so a whole cart is only a handful of draw calls.
 */
export class Parts {
  constructor() {
    /** @type {Map<string, THREE.BufferGeometry[]>} */
    this.buckets = new Map();
  }

  add(material, ...geometries) {
    const list = this.buckets.get(material) || [];
    for (const g of geometries.flat()) if (g) list.push(g);
    this.buckets.set(material, list);
    return this;
  }

  /** Bake a transform into everything collected so far. */
  transform(matrix) {
    for (const list of this.buckets.values()) list.forEach((g) => g.applyMatrix4(matrix));
    return this;
  }

  merged() {
    const out = new Map();
    for (const [name, list] of this.buckets) {
      if (!list.length) continue;
      out.set(name, list.length === 1 ? list[0] : mergeGeometries(list.map((g) => normalize(g))));
    }
    return out;
  }
}

/** Geometry for the ink outline: welded so the hull has no cracks at hard edges. */
export function outlineGeometry(geometries) {
  const stripped = geometries.map((g) => {
    const c = new THREE.BufferGeometry();
    c.setAttribute('position', (g.index ? g.toNonIndexed() : g).attributes.position.clone());
    return c;
  });
  let g = stripped.length === 1 ? stripped[0] : mergeGeometries(stripped);
  g = mergeVertices(g, 2e-3);
  g.computeVertexNormals();
  return g;
}

export { mergeGeometries };
