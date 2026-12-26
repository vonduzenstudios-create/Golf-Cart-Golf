// Models shared by the haunted mini golf holes (Haunted Manor, Witch's Hollow, Bone Catacombs, Midnight Clock Tower and
// Phantom Express): ghosts, skulls, candles, bare trees and bats.
import * as THREE from 'three';
import { Kit, merge, mat4, loft, hash, vcolMat } from './puzzle-kit.js';

const BONE = '#efe6cf', WAX = '#efe6cf';

/** A round limb through points [x, y, z, radius], safe to put in a Kit: its faces look outwards and bends never pinch. */
export function limb(pts, color, seg = 8) {
  const at = pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  let side = null;
  const rings = pts.map((p, i) => {
    const dir = at[Math.min(i + 1, pts.length - 1)].clone().sub(at[Math.max(i - 1, 0)]).normalize();
    // Each ring's sideways direction carries on from the last one's.
    side = side ? side.clone().addScaledVector(dir, -side.dot(dir)).normalize() : new THREE.Vector3().crossVectors(Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), dir).normalize();
    const up = new THREE.Vector3().crossVectors(dir, side);
    return Array.from({ length: seg }, (_, k) => { const a = (-k / seg) * Math.PI * 2, o = at[i].clone().addScaledVector(side, Math.cos(a) * p[3]).addScaledVector(up, Math.sin(a) * p[3]); return [o.x, o.y, o.z]; });
  });
  return loft(rings, color, { closed: true });
}

/** A skull about 2 m tall, facing +z, its middle near the origin. */
export const skull = (k, s = 1) => k.within(mat4(0, 0, 0, 0, 0, 0, s), () => {
  k.ball(0, 0.3, 0, 1, BONE, 0.95, 0.8).round(0, -0.6, 0.15, 1.1, 0.6, 0.9, 0.15, BONE);
  for (const e of [-1, 1]) k.ball(e * 0.4, 0.3, 0.62, 0.29, '#1b1726', 1, 0.6);
  for (let i = -1; i <= 1; i++) k.box(i * 0.25, -0.75, 0.6, 0.06, 0.3, 0.06, '#1b1726');
});
/** A candle, and where its flame goes. */
export const candle = (k, fires, x, y, z, h = 0.9, s = 0.32) => { k.cyl(x, y + h / 2, z, 0.14, 0.17, h, WAX, 7); const f = new THREE.Vector3(x, y + h, z); if (k.base) f.applyMatrix4(k.base); fires.push([f.x, f.y, f.z, s]); };

/** A sheet of a ghost, facing +z, its middle at the origin. */
export function ghost(s = 1, tint = '#eef1ff') {
  const k = new Kit(), dark = '#1b1726', N = 20;
  const ring = (r, y, wave) => Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2, w = 1 + Math.sin(a * 5) * wave; return [Math.cos(a) * r * w * s, y * s, Math.sin(a) * r * w * s]; });
  const rings = [[0.05, 1.95, 0], [0.75, 1.8, 0], [1.15, 1.3, 0], [1.25, 0.5, 0.02], [1.35, -0.4, 0.06], [1.6, -1.2, 0.12], [1.85, -1.75, 0.2]].map((r) => ring(...r));
  const pos = []; for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < N; j++) { const a = rings[i][j], b = rings[i][(j + 1) % N], c = rings[i + 1][j], d = rings[i + 1][(j + 1) % N]; pos.push(...a, ...b, ...c, ...b, ...d, ...c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  k.add(g, tint);
  for (const e of [-1, 1]) k.add(limb([[e * s * 0.9, 0.5 * s, 0.4 * s, 0.4 * s], [e * s * 1.4, 0.6 * s, 0.95 * s, 0.32 * s], [e * s * 1.5, 0.95 * s, 1.5 * s, 0.12 * s]], tint, 7), tint).ball(e * s * 0.42, 1.12 * s, 1.03 * s, 0.24 * s, dark, 1.4, 0.5).ball(e * s * 0.75, 0.75 * s, 0.98 * s, 0.16 * s, '#ffb3c8', 0.7, 0.4);
  k.ball(0, 0.55 * s, 1.2 * s, 0.26 * s, dark, 1.3, 0.4);
  const m = new THREE.Mesh(merge(k.parts), new THREE.MeshToonMaterial({ vertexColors: true, transparent: true, opacity: 0.9, emissive: '#5f6bb0', emissiveIntensity: 0.3, side: THREE.DoubleSide }));
  m.castShadow = true;
  return m;
}

/** A bare, twisted tree with roots. */
export function tree(k, x, y, z, s, ry, c = '#3a2f3f') {
  k.within(mat4(x, y, z, 0, ry, 0, s), () => {
    k.add(limb([[0, -1, 0, 2.2], [0.2, 1.2, 0, 1.45], [-0.4, 4, 0.2, 1.1], [0.5, 7, 0, 0.85], [1.6, 9.6, 0.3, 0.55], [1.2, 12, 0.5, 0.12]], c, 9), c);
    for (const b of [[[-0.3, 5, 0, 0.7], [-2.4, 6.6, 0.8, 0.45], [-4.4, 6.4, 1.4, 0.3], [-5.8, 7.8, 1.2, 0.06]], [[0.5, 7, 0, 0.6], [2.8, 7.4, -0.8, 0.4], [4.8, 6.8, -1, 0.25], [6, 7.8, -1.4, 0.05]], [[1.2, 8.6, 0.2, 0.5], [-0.6, 10.6, -0.8, 0.3], [-2.6, 11.2, -1, 0.05]], [[-2.4, 6.6, 0.8, 0.35], [-3, 8.4, 1.6, 0.2], [-2.6, 9.8, 2, 0.04]], [[2.8, 7.4, -0.8, 0.3], [3.6, 9.2, -0.2, 0.18], [4.8, 10, 0, 0.04]]]) k.add(limb(b, c, 6), c);
    for (let i = 0; i < 5; i++) { const a = i * 1.257; k.add(limb([[0, 0.4, 0, 0.9], [Math.cos(a) * 2, 0, Math.sin(a) * 2, 0.5], [Math.cos(a) * 3.6, -0.8, Math.sin(a) * 3.6, 0.1]], c, 6), c); }
  });
}

/** `n` bats wheeling round; centre(i) says where each one circles, as [x, y, z]. */
export function batFlock(n, centre, color = '#1b1430') {
  const group = new THREE.Group();
  const wing = merge([-1, 1].map((s) => { const w = new THREE.Shape(); [[0, 0.2], [0.8, 0.7], [1.9, 0.5], [1.5, 0], [1.05, 0.12], [0.7, -0.25], [0.3, 0], [0, -0.3]].forEach(([a, b], i) => (i ? w.lineTo(a * s, b) : w.moveTo(a * s, b))); return new Kit().add(new THREE.ShapeGeometry(w), color, mat4(0, 0, 0, -Math.PI / 2)).parts[0]; }));
  const bats = Array.from({ length: n }, (_, i) => { const m = new THREE.Mesh(wing, vcolMat({ side: THREE.DoubleSide })); m.scale.setScalar(0.9 + hash(i) * 0.7); group.add(m); return m; });
  return {
    group,
    update(time) {
      bats.forEach((m, i) => { const a = time * (0.35 + hash(i, 2) * 0.3) + i * 0.8, c = centre(i), r = 14 + hash(i, 3) * 14; m.position.set(c[0] + Math.cos(a) * r, c[1] + Math.sin(time * 1.3 + i) * 3, c[2] + Math.sin(a) * r); m.rotation.set(0, -a, Math.sin(time * 14 + i) * 0.35); });
    },
  };
}
