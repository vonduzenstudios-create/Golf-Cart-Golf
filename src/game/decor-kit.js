// Shared helpers for course decor modules (src/game/decor/*.js).
import * as THREE from 'three';
import { vcolMat, paint, merge, mat4 } from './toon.js';
import { qMul, qYaw, qFromAxisAngle } from '../../shared/math.js';
import { moverAngle, moverPos } from '../../shared/sim.js';

export const deckQ = (d) => d.q || qMul(qYaw(d.yaw), qFromAxisAngle({ x: 1, y: 0, z: 0 }, d.pitch || 0));
export const hash = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
/** Unlit colour that ignores fog; below full opacity it glows additively. */
export const glow = (color, opacity = 1, opts = {}) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, blending: opacity < 1 ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false, ...opts });

/** One instanced mesh for a list of decks, from a unit (-1..1) geometry scaled by each deck's half sizes. */
export function instanced(list, geo, mat = vcolMat()) {
  const mesh = new THREE.InstancedMesh(geo, mat, list.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  list.forEach((d, i) => {
    const dq = deckQ(d);
    m.compose(new THREE.Vector3(d.x, d.y, d.z), q.set(dq.x, dq.y, dq.z, dq.w), new THREE.Vector3(d.hx, d.hy, d.hz));
    mesh.setMatrixAt(i, m);
  });
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}
export const ofKind = (course, ...kinds) => course.decks.filter((d) => kinds.includes(d.kind));

export const box = (x, y, z, w, h, d, color, ry = 0, rx = 0, rz = 0) => paint(new THREE.BoxGeometry(w, h, d), color, mat4(x, y, z, rx, ry, rz));
export const cyl = (x, y, z, r0, r1, h, color, n = 12, rx = 0, rz = 0) => paint(new THREE.CylinderGeometry(r0, r1, h, n), color, mat4(x, y, z, rx, 0, rz));
export const ball = (x, y, z, r, color, detail = 1) => paint(new THREE.IcosahedronGeometry(r, detail), color, mat4(x, y, z));
/** Merges painted parts into one toon mesh. */
export function solid(parts, { shadow = true, mat } = {}) {
  const mesh = new THREE.Mesh(merge(parts), mat || vcolMat());
  mesh.castShadow = mesh.receiveShadow = shadow;
  return mesh;
}

/** Puts a group exactly where a mover's collider is at a tick. */
const AX = new THREE.Vector3();
export function poseMover(group, m, tick) {
  const p = moverPos(m, tick), a = m.axis || { x: 0, y: 1, z: 0 };
  group.position.set(p.x, p.y, p.z);
  group.quaternion.setFromAxisAngle(AX.set(a.x, a.y, a.z), moverAngle(m, tick));
}

/** A flat sheet of chevrons whose texture scrolls along +v; used for conveyor belts and speed strips. */
export function chevronTexture(back, front) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = back; x.fillRect(0, 0, 64, 64);
  x.strokeStyle = front; x.lineWidth = 11; x.lineJoin = 'miter';
  for (const o of [-64, 0, 64]) { x.beginPath(); x.moveTo(6, 52 + o); x.lineTo(32, 22 + o); x.lineTo(58, 52 + o); x.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
/** Belt sheet over the rectangle s = { x0, x1, z0, z1, y, dir: [dx, dz] } following heightAt; update(time) scrolls it. */
export function beltMesh(course, s, back, front, speed) {
  const w = s.x1 - s.x0, d = s.z1 - s.z0, nx = 1, nz = Math.max(1, Math.round(d / 2));
  const geo = new THREE.PlaneGeometry(w, d, nx, nz);
  geo.rotateX(-Math.PI / 2);
  geo.translate((s.x0 + s.x1) / 2, 0, (s.z0 + s.z1) / 2);
  const p = geo.attributes.position, uv = geo.attributes.uv, tile = 4;
  const [dx, dz] = s.dir;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, course.heightAt(Math.min(s.x1 - 0.01, Math.max(s.x0 + 0.01, x)), Math.min(s.z1 - 0.01, Math.max(s.z0 + 0.01, z))) + 0.06);
    uv.setXY(i, (x * dz - z * dx) / tile, (x * dx + z * dz) / tile);
  }
  const map = chevronTexture(back, front);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  return { mesh, update: (time) => { map.offset.y = -(time * speed) / tile % 1; } };
}
