// Drawing helpers shared by the adventure mini golf decor modules (castle, tomb, mine, dojo).
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { vcolMat, paint, merge, mat4, addOutline } from './toon.js';
import { terrainFor, moverAngle, moverPos } from '../../shared/sim.js';
import { qMul, qYaw, qFromAxisAngle } from '../../shared/math.js';

export const tint = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
export const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
export const box = (w, h, d, ...seg) => new THREE.BoxGeometry(w, h, d, ...seg);
export const cyl = (rt, rb, h, seg = 8) => new THREE.CylinderGeometry(rt, rb, h, seg);
export const cone = (r, h, seg = 8) => new THREE.ConeGeometry(r, h, seg);
export const ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);

/** Collects painted parts and turns them into one mesh. */
export class Bag {
  constructor() { this.parts = []; }
  add(geo, color, ...at) { this.parts.push(paint(geo, color, at[0]?.isMatrix4 ? at[0] : mat4(...at))); return this; }
  mesh(outline = 0) {
    const m = new THREE.Mesh(merge(this.parts), vcolMat());
    m.castShadow = m.receiveShadow = true;
    if (outline) addOutline(m, outline);
    return m;
  }
}

const deckMatrix = (d) => {
  const q = d.q || qMul(qYaw(d.yaw || 0), qFromAxisAngle({ x: 1, y: 0, z: 0 }, d.pitch || 0));
  return new THREE.Matrix4().compose(new THREE.Vector3(d.x, d.y, d.z), new THREE.Quaternion(q.x, q.y, q.z, q.w), new THREE.Vector3(1, 1, 1));
};
/** Matrix for a detail at (x, y, z) in a deck's own space (z along its length). */
export const onDeck = (d, ...at) => deckMatrix(d).multiply(mat4(...at));
/** A box collider drawn as courses of blocks, each a slightly different shade. */
export function blocks(bag, d, colors, bw = 3, bh = 1.5) {
  const W = d.hx * 2, H = d.hy * 2, D = d.hz * 2;
  const n = [Math.max(1, Math.round(W / bw)), Math.max(1, Math.round(H / bh)), Math.max(1, Math.round(D / bw))];
  const cell = (v, size, k) => Math.min(k - 1, Math.max(0, Math.floor((v / size + 0.5) * k)));
  const geo = paint(box(W, H, D, ...n), (x, y, z) => colors[Math.floor(hash(cell(x, W, n[0]) + cell(z, D, n[2]) * 17 + d.x, cell(y, H, n[1]) + d.z) * colors.length)]);
  geo.applyMatrix4(deckMatrix(d));
  bag.parts.push(geo);
}
export const byKind = (course, kind) => course.decks.filter((d) => d.kind === kind);
export const solidsOf = (course, kind) => course.solids.filter((s) => s.kind === kind);
export const hullGeo = (s) => new ConvexGeometry(s.points.map((p) => new THREE.Vector3(...p))).translate(s.x, s.y, s.z);

/** Rock or earth hanging below the edge of the terrain, following its outline exactly. */
export function skirt(course, colors, depth = 12, inset = 0.12) {
  const { positions: P, indices: I } = terrainFor(course);
  const edges = new Map();
  for (let i = 0; i < I.length; i += 3) for (let k = 0; k < 3; k++) {
    const a = I[i + k], b = I[i + ((k + 1) % 3)], key = a < b ? `${a},${b}` : `${b},${a}`;
    if (edges.has(key)) edges.set(key, null); else edges.set(key, [a, b]);
  }
  const B = course.bounds, cx = (B.minX + B.maxX) / 2, cz = (B.minZ + B.maxZ) / 2;
  const pos = [], col = [], c = new THREE.Color(), rows = 4;
  // Each edge point drops in a few steps, drawing in towards the middle with a little roughness.
  const at = (v, r) => {
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], k = r / rows, j = r ? (hash(v, r) - 0.5) * 1.6 : 0;
    return [x + (cx - x) * inset * k * k + j, y - depth * k, z + (cz - z) * inset * k * k + j];
  };
  for (const e of edges.values()) {
    if (!e) continue;
    for (let r = 0; r < rows; r++) {
      const a = at(e[0], r), b = at(e[1], r), a2 = at(e[0], r + 1), b2 = at(e[1], r + 1);
      pos.push(...a, ...a2, ...b, ...b, ...a2, ...b2);
      c.set(colors[Math.min(r, colors.length - 1)]).multiplyScalar(0.92 + hash(e[0], r + 5) * 0.16);
      for (let i = 0; i < 6; i++) col.push(c.r, c.g, c.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, vcolMat({ side: THREE.DoubleSide }));
}
export function sheet(y, color, r = 900, x = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshToonMaterial({ color }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  return m;
}

/** Draws every mover of a kind with build(mover) -> Object3D and returns a function that poses them for a tick. */
export function drawMovers(course, group, builders) {
  const list = course.movers.filter((m) => builders[m.id]).map((m) => { const o = builders[m.id](m); group.add(o); return { m, o }; });
  const axis = new THREE.Vector3();
  return (time, tick) => {
    const t = tick ?? time * 60;
    for (const { m, o } of list) {
      const p = moverPos(m, t);
      o.position.set(p.x, p.y, p.z);
      if (m.axis) o.quaternion.setFromAxisAngle(axis.set(m.axis.x, m.axis.y, m.axis.z), moverAngle(m, t));
    }
  };
}

/** Fires that flicker: put them at [x, y, z, size]. Returns { mesh, update }. */
export function flames(spots) {
  const geo = merge([paint(cone(0.5, 1.6, 6), '#ff8a1f', mat4(0, 0.6, 0)), paint(cone(0.28, 1.05, 6), '#ffe27a', mat4(0, 0.45, 0.24))]);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true }), spots.length);
  mesh.frustumCulled = false;
  const update = (time) => {
    spots.forEach(([x, y, z, s = 1], i) => {
      const k = 1 + Math.sin(time * 11 + i * 2.1) * 0.16 + Math.sin(time * 17 + i) * 0.1;
      mesh.setMatrixAt(i, mat4(x, y, z, 0, time * 2 + i, 0, s, s * k, s));
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { mesh, update };
}

/** A painted sign board with lettering, facing +z before rotation. */
export function sign(text, w, h, { bg = '#5a3a22', fg = '#ffe9b8', font = 'Georgia, serif' } = {}) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = Math.round((512 * h) / w);
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(10, 10, c.width - 20, c.height - 20);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  let px = c.height * 0.62;
  do { g.font = `bold ${px}px ${font}`; px -= 2; } while (g.measureText(text).width > c.width - 60 && px > 8);
  g.fillText(text, c.width / 2, c.height / 2 + px * 0.05);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map }));
}

/** Chevrons on the floor along a ball strip { x0, x1, z0, z1 } that run in its direction. */
export function chevrons(course, strip, dir, [base, lit], step = 2.6) {
  const group = new THREE.Group(), list = [];
  const geo = merge([-1, 1].map((s) => paint(new THREE.PlaneGeometry(0.6, 2.6), '#ffffff', mat4(s * 0.8, 0, 0, -Math.PI / 2, s * -0.75))));
  const alongX = !!dir.x, a0 = alongX ? strip.x0 : strip.z0, a1 = alongX ? strip.x1 : strip.z1;
  const mid = alongX ? (strip.z0 + strip.z1) / 2 : (strip.x0 + strip.x1) / 2, n = Math.max(1, Math.floor((a1 - a0) / step));
  for (let i = 0; i < n; i++) {
    const a = a0 + (i + 0.5) * ((a1 - a0) / n), x = alongX ? a : mid, z = alongX ? mid : a;
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: base, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    const slope = Math.atan2(course.heightAt(x + (dir.x || 0), z + (dir.z || 0)) - course.heightAt(x - (dir.x || 0), z - (dir.z || 0)), 2);
    m.position.set(x, course.heightAt(x, z) + 0.12, z);
    m.rotation.set(-slope, Math.atan2(dir.x || 0, dir.z || 0), 0, 'YXZ');
    group.add(m); list.push(m);
  }
  if ((dir.x || dir.z) < 0) list.reverse();
  return { group, update(time) { const k = Math.floor(time * 8) % (list.length + 2); list.forEach((m, i) => m.material.color.set(i === k || i === k - 1 ? lit : base)); } };
}
