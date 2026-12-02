// Cel-shading helpers: stepped toon materials, vertex-coloured merged geometry and ink outlines.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

let gradient = null;
export function toonGradient() {
  if (gradient) return gradient;
  const steps = new Uint8Array([105, 105, 105, 255, 170, 170, 170, 255, 228, 228, 228, 255, 255, 255, 255, 255]);
  gradient = new THREE.DataTexture(steps, 4, 1, THREE.RGBAFormat);
  gradient.minFilter = gradient.magFilter = THREE.NearestFilter;
  gradient.needsUpdate = true;
  return gradient;
}
export const toonMat = (color, opts = {}) => new THREE.MeshToonMaterial({ color, gradientMap: toonGradient(), ...opts });
export const vcolMat = (opts = {}) => new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient(), ...opts });

const tmpColor = new THREE.Color();
/** Flat-shades a geometry and paints every vertex one colour (or by a function of the face centroid). */
export function paint(geo, color, matrix) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (matrix) g.applyMatrix4(matrix);
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 3) {
    if (typeof color === 'function') {
      const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3, cy = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3, cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
      tmpColor.set(color(cx, cy, cz));
    } else tmpColor.set(color);
    for (let k = 0; k < 3; k++) { col[(i + k) * 3] = tmpColor.r; col[(i + k) * 3 + 1] = tmpColor.g; col[(i + k) * 3 + 2] = tmpColor.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
export const merge = (parts) => mergeGeometries(parts, false);
export const mat4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

const outlineMat = new THREE.MeshBasicMaterial({ color: 0x1a1a22, side: THREE.BackSide });
/** Inverted-hull outline: a slightly inflated back-face copy. */
export function addOutline(mesh, thickness = 0.04) {
  const g = mesh.geometry.clone();
  const pos = g.attributes.position, nrm = g.attributes.normal;
  // Smooth normals for the hull so flat-shaded edges do not split apart.
  const key = (i) => `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`;
  const acc = new Map();
  for (let i = 0; i < pos.count; i++) {
    const k = key(i);
    const a = acc.get(k) || new THREE.Vector3();
    a.x += nrm.getX(i); a.y += nrm.getY(i); a.z += nrm.getZ(i);
    acc.set(k, a);
  }
  for (let i = 0; i < pos.count; i++) {
    const a = acc.get(key(i)).clone().normalize();
    pos.setXYZ(i, pos.getX(i) + a.x * thickness, pos.getY(i) + a.y * thickness, pos.getZ(i) + a.z * thickness);
  }
  const hull = new THREE.Mesh(g, outlineMat);
  hull.userData.outline = true;
  mesh.add(hull);
  return hull;
}
