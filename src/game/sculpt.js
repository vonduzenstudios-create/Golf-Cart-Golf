// Clay for rounded models: creatures, coral, boulders. Shapes are added as blobs that melt into each other (a signed
// distance field), then skinned with one smooth mesh. The result is an ordinary vertex-coloured geometry that merges
// with everything made by toon.js.
import * as THREE from 'three';
import { vcolMat, mat4 } from './toon.js';
import { inkMaterial } from '../gfx/cel.js';

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

export class Sculpt {
  /** blend: how far shapes melt into each other, in metres. */
  constructor(blend = 0.5) { this.blend = blend; this.prims = []; }
  _add(d, lo, hi, color, { k = this.blend, cut = false } = {}) { this.prims.push({ d, lo, hi, k: Math.max(k, 1e-3), cut, color: new THREE.Color(color) }); return this; }
  /** A ball, or an ellipsoid with s = [sx, sy, sz] and an Euler rotation rot = [rx, ry, rz]. */
  ball(x, y, z, r, color, { s = [1, 1, 1], rot = null, ...o } = {}) {
    const [a, b, c] = s.map((v) => v * r), R = Math.max(a, b, c);
    const e = rot ? mat4(0, 0, 0, ...rot).invert().elements : null;
    const d = (px, py, pz) => {
      let X = px - x, Y = py - y, Z = pz - z;
      if (e) { const u = X, v = Y, w = Z; X = e[0] * u + e[4] * v + e[8] * w; Y = e[1] * u + e[5] * v + e[9] * w; Z = e[2] * u + e[6] * v + e[10] * w; }
      const k0 = Math.hypot(X / a, Y / b, Z / c);
      if (k0 < 1e-4) return -Math.min(a, b, c);
      return (k0 * (k0 - 1)) / Math.hypot(X / (a * a), Y / (b * b), Z / (c * c));
    };
    return this._add(d, [x - R, y - R, z - R], [x + R, y + R, z + R], color, o);
  }
  /** A limb through points [x, y, z, radius]. */
  limb(pts, color, o = {}) {
    const lo = [0, 1, 2].map((i) => Math.min(...pts.map((p) => p[i] - p[3]))), hi = [0, 1, 2].map((i) => Math.max(...pts.map((p) => p[i] + p[3])));
    const d = (x, y, z) => {
      let best = Infinity;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l2 = dx * dx + dy * dy + dz * dz;
        const t = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / l2)) : 0;
        const q = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - a[3] - (b[3] - a[3]) * t;
        if (q < best) best = q;
      }
      return best;
    };
    return this._add(d, lo, hi, color, o);
  }
  /** A rounded box, half sizes [hx, hy, hz]. */
  box(x, y, z, h, color, { r = 0.2, rot = null, ...o } = {}) {
    const e = rot ? mat4(0, 0, 0, ...rot).invert().elements : null, R = Math.hypot(...h);
    const d = (px, py, pz) => {
      let X = px - x, Y = py - y, Z = pz - z;
      if (e) { const u = X, v = Y, w = Z; X = e[0] * u + e[4] * v + e[8] * w; Y = e[1] * u + e[5] * v + e[9] * w; Z = e[2] * u + e[6] * v + e[10] * w; }
      const qx = Math.abs(X) - h[0] + r, qy = Math.abs(Y) - h[1] + r, qz = Math.abs(Z) - h[2] + r;
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
    };
    const b = rot ? [R, R, R] : h;
    return this._add(d, [x - b[0], y - b[1], z - b[2]], [x + b[0], y + b[1], z + b[2]], color, o);
  }
  /** Carves the next shape away: sculpt.carve((s) => s.ball(...)). The hollow takes the colour of the carving shape. */
  carve(fn) { const n = this.prims.length; fn(this); for (let i = n; i < this.prims.length; i++) this.prims[i].cut = true; return this; }

  /**
   * Skins the sculpture. cell: mesh size in metres. tint(color, x, y, z, normal) can repaint each point (spots, bellies).
   * bump(x, y, z) pushes the surface in and out for rough rock.
   */
  geometry(cell = 0.3, { tint = null, bump = null } = {}) {
    const P = this.prims, solid = P.filter((p) => !p.cut), pad = cell * 2 + this.blend * 0.3;
    const lo = [0, 1, 2].map((i) => Math.min(...solid.map((p) => p.lo[i])) - pad), hi = [0, 1, 2].map((i) => Math.max(...solid.map((p) => p.hi[i])) + pad);
    const [nx, ny, nz] = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / cell) + 1);
    const F = new Float32Array(nx * ny * nz).fill(1e3), sx = 1, sy = nx, sz = nx * ny;
    // Each shape only touches the part of the grid it can reach. Beyond that the field just has to be positive.
    for (const p of [...solid, ...P.filter((q) => q.cut)]) {
      const m = p.k + cell * 2;
      const a = [0, 1, 2].map((i) => Math.max(0, Math.floor((p.lo[i] - m - lo[i]) / cell))), b = [0, 1, 2].map((i) => Math.min([nx, ny, nz][i] - 1, Math.ceil((p.hi[i] + m - lo[i]) / cell)));
      for (let k = a[2]; k <= b[2]; k++) for (let j = a[1]; j <= b[1]; j++) for (let i = a[0]; i <= b[0]; i++) {
        const n = i + j * sy + k * sz, d = p.d(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
        F[n] = p.cut ? -smin(-F[n], d, p.k) : smin(F[n], d, p.k);
      }
    }
    // Surface nets: one point in every cell the surface passes through, one quad across every edge it crosses.
    const at = new Int32Array(nx * ny * nz).fill(-1), V = [];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const n = i + j * sy + k * sz;
      let mask = 0;
      for (let c = 0; c < 8; c++) if (F[n + (c & 1) * sx + ((c >> 1) & 1) * sy + (c >> 2) * sz] < 0) mask |= 1 << c;
      if (mask === 0 || mask === 255) continue;
      let X = 0, Y = 0, Z = 0, m = 0;
      for (const [c, d] of EDGES) {
        const fa = F[n + (c & 1) + ((c >> 1) & 1) * sy + (c >> 2) * sz], fb = F[n + (d & 1) + ((d >> 1) & 1) * sy + (d >> 2) * sz];
        if (fa < 0 === fb < 0) continue;
        const t = fa / (fa - fb);
        X += (c & 1) + ((d & 1) - (c & 1)) * t; Y += ((c >> 1) & 1) + (((d >> 1) & 1) - ((c >> 1) & 1)) * t; Z += (c >> 2) + ((d >> 2) - (c >> 2)) * t; m++;
      }
      at[n] = V.length / 3;
      V.push(lo[0] + (i + X / m) * cell, lo[1] + (j + Y / m) * cell, lo[2] + (k + Z / m) * cell);
    }
    const I = [];
    const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const n = i + j * sy + k * sz, f = F[n] < 0;
      if (f !== F[n + sx] < 0) quad(at[n - sy - sz], at[n - sz], at[n], at[n - sy], f);
      if (f !== F[n + sy] < 0) quad(at[n - sx - sz], at[n - sx], at[n], at[n - sz], f);
      if (f !== F[n + sz] < 0) quad(at[n - sx - sy], at[n - sy], at[n], at[n - sx], f);
    }
    const nv = V.length / 3;
    if (bump) {
      const N = normals(V, I);
      for (let v = 0; v < nv; v++) { const d = bump(V[v * 3], V[v * 3 + 1], V[v * 3 + 2]); for (let a = 0; a < 3; a++) V[v * 3 + a] += N[v * 3 + a] * d; }
    }
    const N = normals(V, I), C = new Float32Array(nv * 3), c = new THREE.Color(), nrm = new THREE.Vector3();
    const D = new Float32Array(P.length);
    for (let v = 0; v < nv; v++) {
      const x = V[v * 3], y = V[v * 3 + 1], z = V[v * 3 + 2];
      let near = Infinity;
      for (let i = 0; i < P.length; i++) {
        const p = P[i], m = 0.6 + p.k;
        D[i] = x < p.lo[0] - m || y < p.lo[1] - m || z < p.lo[2] - m || x > p.hi[0] + m || y > p.hi[1] + m || z > p.hi[2] + m ? 1e3 : Math.abs(p.d(x, y, z));
        if (D[i] < near) near = D[i];
      }
      let w = 0;
      c.setRGB(0, 0, 0);
      for (let i = 0; i < P.length; i++) { const u = D[i] - near; if (u > 0.5) continue; const q = Math.exp(-u * 14); w += q; c.r += P[i].color.r * q; c.g += P[i].color.g * q; c.b += P[i].color.b * q; }
      c.multiplyScalar(1 / w);
      if (tint) { nrm.set(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]); const t = tint(c, x, y, z, nrm); if (t && t !== c) c.set(t); }
      C[v * 3] = c.r; C[v * 3 + 1] = c.g; C[v * 3 + 2] = c.b;
    }
    const n = I.length, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { pos[i * 3 + a] = V[I[i] * 3 + a]; nor[i * 3 + a] = N[I[i] * 3 + a]; col[i * 3 + a] = C[I[i] * 3 + a]; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }
  /** The skinned sculpture as a mesh with an ink outline. */
  mesh(cell, { outline = 0.07, mat = vcolMat(), ...opts } = {}) { return inked(this.geometry(cell, opts), outline, mat); }
}

/** A mesh with an ink outline round it. For geometry whose normals are smooth, so the outline can share it. */
export function inked(geo, outline = 0.07, mat = vcolMat()) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  if (outline) { const o = new THREE.Mesh(geo, inkMaterial(outline)); o.userData.outline = true; m.add(o); }
  return m;
}

/** Like toon.js paint(), but keeps the geometry's smooth normals. color(x, y, z) is asked for every point. */
export function glaze(geo, color, matrix) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(color.call ? '#fff' : color);
  for (let i = 0; i < p.count; i++) { if (color.call) c.set(color(p.getX(i), p.getY(i), p.getZ(i))); c.toArray(col, i * 3); }
  g.deleteAttribute('uv');
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (matrix) g.applyMatrix4(matrix);
  return g;
}
/** A smooth skin over rings of points [x, y, z], all the same length. */
export function skin(rings, color, { closed = false } = {}) {
  const n = rings[0].length, I = [], m = closed ? n : n - 1;
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < m; k++) { const a = i * n + k, b = i * n + ((k + 1) % n), c = a + n, d = b + n; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(rings.flat(2), 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return glaze(g, color);
}

const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
function normals(V, I) {
  const N = new Float32Array(V.length);
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
    const ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], vx = V[c] - V[a], vy = V[c + 1] - V[a + 1], vz = V[c + 2] - V[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const k of [a, b, c]) { N[k] += x; N[k + 1] += y; N[k + 2] += z; }
  }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  return N;
}
/** Cheap wobbly noise in space, about -1..1, for bumps and mottling. */
export const wobble = (x, y, z, f = 1) => (Math.sin(x * f * 1.7 + Math.sin(y * f * 1.3) * 1.4) + Math.sin(y * f * 1.9 + Math.sin(z * f * 1.1) * 1.6) + Math.sin(z * f * 1.6 + Math.sin(x * f * 1.4) * 1.5)) / 3;
