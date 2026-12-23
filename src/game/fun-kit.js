// Drawing helpers shared by the Carnival, Pinball, Skate Park and Water Park scenery (src/game/decor/*.js).
import * as THREE from 'three';
import { vcolMat, paint, merge, mat4, addOutline } from './toon.js';
import { qMul, qYaw, qFromAxisAngle } from '../../shared/math.js';
import { moverAngle, moverPos } from '../../shared/sim.js';

export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const cyl = (rt, rb, h, seg = 10) => new THREE.CylinderGeometry(rt, rb, h, seg);
export const cone = (r, h, seg = 10) => new THREE.ConeGeometry(r, h, seg);
export const ball = (r, seg = 12) => new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.65));

const quat = (d) => { const q = d.q || qMul(qYaw(d.yaw || 0), qFromAxisAngle({ x: 1, y: 0, z: 0 }, d.pitch || 0)); return new THREE.Quaternion(q.x, q.y, q.z, q.w); };
/** The world matrix of a collider box, optionally nudged in its own axes. */
export const boxMat = (d, x = 0, y = 0, z = 0) => new THREE.Matrix4().compose(new THREE.Vector3(d.x, d.y, d.z), quat(d), new THREE.Vector3(1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(x, y, z));

/** Merges painted parts into one shadow-casting toon mesh, with an ink outline if asked. */
export function solid(parts, { outline = 0, shadow = true, mat = vcolMat() } = {}) {
  const mesh = new THREE.Mesh(merge(parts), mat);
  mesh.castShadow = mesh.receiveShadow = shadow;
  if (outline) addOutline(mesh, outline);
  return mesh;
}
/** Unlit, vertex-coloured: neon tubes, light bulbs and painted floor markings. */
export const glow = (parts) => new THREE.Mesh(merge(parts), new THREE.MeshBasicMaterial({ vertexColors: true }));

/** A row of bulbs that chase: every third one is lit, moving along with time. */
export function chaser(points, r = 0.32, on = '#fff3a8', off = '#c8803a') {
  const mesh = new THREE.InstancedMesh(ball(r, 6), new THREE.MeshBasicMaterial(), points.length);
  const m = new THREE.Matrix4(), cOn = new THREE.Color(on), cOff = new THREE.Color(off);
  points.forEach((p, i) => { mesh.setMatrixAt(i, m.makeTranslation(p[0], p[1], p[2])); mesh.setColorAt(i, cOff); });
  mesh.frustumCulled = false;
  let last = -1;
  mesh.userData.update = (time) => {
    const step = Math.floor(time * 5);
    if (step === last) return;
    last = step;
    for (let i = 0; i < points.length; i++) mesh.setColorAt(i, (i - step) % 3 === 0 ? cOn : cOff);
    mesh.instanceColor.needsUpdate = true;
  };
  return mesh;
}

/** Puts a drawn object on a moving course part and keeps it exactly where the collider is. */
export function follow(mover, object) {
  const axis = new THREE.Vector3(mover.axis.x, mover.axis.y, mover.axis.z);
  return {
    mover, object,
    update(tick) {
      const p = moverPos(mover, tick);
      object.position.set(p.x, p.y, p.z);
      object.quaternion.setFromAxisAngle(axis, moverAngle(mover, tick));
    },
  };
}

/** A flat sign with text drawn on a canvas. */
export function sign(text, w, h, { bg = '#1c1440', fg = '#ffd23f', font = 'bold 150px sans-serif' } = {}) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = Math.round((1024 * h) / w);
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  const lines = text.split('\n');
  lines.forEach((t, i) => g.fillText(t, c.width / 2, (c.height * (i + 0.5)) / lines.length, c.width * 0.92));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  mesh.material.addEventListener('dispose', () => tex.dispose());
  return mesh;
}
export { paint, mat4 };
