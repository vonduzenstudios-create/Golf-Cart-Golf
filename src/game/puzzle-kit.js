// Drawing helpers for the long putt-putt holes (Windmill Wharf, Pirate Cove, Neon Nebula, Candy Land, Haunted Manor).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { paint, merge, mat4, vcolMat } from './toon.js';
import { instances, deckQ } from './wild-kit.js';
import { portalExit } from '../../shared/portals.js';
import { Kit as BaseKit, deckMat } from './household-kit.js';

export { deckMat, deckQ, mat4, paint, merge, vcolMat };
export { drawMovers, flames, hash, chevrons, sheet, skirt } from './adventure-decor-kit.js';
export { specks, glowMat, limb, loft, instances, drawProps } from './wild-kit.js';
/** The household modeller, spending fewer triangles on small parts: these holes are long and hold a lot of them. */
export class Kit extends BaseKit {
  ball(x, y, z, r, color, sy = 1, sz = 1, sx = 1) { const n = r < 0.55 ? 7 : r < 1.3 ? 10 : r < 5 ? 14 : 22; return this.add(new THREE.SphereGeometry(r, n, Math.round(n * 0.7)), color, mat4(x, y, z, 0, 0, 0, sx, sy, sz)); }
  round(x, y, z, w, h, d, r, color, ry = 0) { return this.add(new RoundedBoxGeometry(w, h, d, r < 0.7 ? 1 : 2, r), color, mat4(x, y, z, 0, ry, 0)); }
  torus(x, y, z, r, t, color, rx = Math.PI / 2, ry = 0, rz = 0, arc = Math.PI * 2) { return this.add(new THREE.TorusGeometry(r, t, t < 0.25 ? 5 : 8, r < 0.8 ? 10 : r < 1.8 ? 16 : 24, arc), color, mat4(x, y, z, rx, ry, rz)); }
}
export const of = (course, kind) => course.decks.filter((d) => d.kind === kind);
export const solidsOf = (course, kind) => course.solids.filter((s) => s.kind === kind);

/** A unit (-1..1) box part of a wall, for wallGeo(). */
export const slab = (y0, y1, w, color, l = 1) => paint(new THREE.BoxGeometry(w * 2, y1 - y0, l * 2), color, mat4(0, (y0 + y1) / 2, 0));

/** Every wall of some kinds, from one unit geometry stretched over each collider. `lift` keeps details in proportion. */
export function walls(course, kinds, geo, mat = vcolMat()) {
  return instances(course.decks.filter((d) => kinds.includes(d.kind)), geo, mat, (d) => ({ x: d.x, y: d.y, z: d.z, q: deckQ(d), s: [d.hx, d.hy, d.hz] }));
}

/** Bank corners: a bold wall with chevrons that show which way the ball comes off. */
export function banks(course, { body, stripe }) {
  const list = of(course, 'bank');
  const group = new THREE.Group();
  if (!list.length) return group;
  group.add(walls(course, ['bank'], merge([slab(-1, 1, 1, body), slab(0.78, 1.02, 1.25, stripe), slab(-0.3, -0.12, 1.06, stripe)])));
  // Diamonds along the face, both sides.
  const k = new Kit();
  for (const d of list) k.within(deckMat(d), () => { for (const s of [-1, 1]) k.box(s * (d.hx + 0.02), 0.45, 0, 0.12, 1, 1, stripe, Math.PI / 4); });
  group.add(k.mesh({ outline: 0, shadow: false }));
  return group;
}

const swirlTex = () => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128);
  g.translate(64, 64); g.strokeStyle = '#fff'; g.lineWidth = 11;
  for (let k = 0; k < 4; k++) { g.beginPath(); for (let i = 0; i < 40; i++) { const a = i * 0.13 + (k * Math.PI) / 2, r = 4 + i * 1.5; g.globalAlpha = 1 - i / 60; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
/**
 * The pipes of a course: a mouth with a turning swirl at each way in, and a ring in the same colour on the floor where it
 * comes out. A pipe with a `cycle` marks every end in its own colour and its mouth takes the colour of the one that is
 * open, so pass the tick to update(). mouth(kit, pipe) can add its own dressing round a mouth; the kit's origin is on the floor, +z going in.
 */
export function pipes(course, { mouth = () => {}, rim = true, lip = '#fff3d6' } = {}) {
  const group = new THREE.Group(), spin = [], tex = swirlTex();
  const flat = { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 };
  for (const p of course.portals || []) {
    const k = new Kit();
    k.within(mat4(p.x, p.y, p.z, 0, p.yaw, 0), () => {
      if (rim) {
        k.torus(0, 2.35, -0.6, 2.75, 0.42, p.color, 0).torus(0, 2.35, -0.95, 2.72, 0.16, lip, 0);
        k.add(new THREE.CylinderGeometry(2.85, 2.85, 3, 24, 1, true), p.color, mat4(0, 2.35, 1.1, Math.PI / 2, 0, 0));
      }
      mouth(k, p);
    });
    if (k.parts.length) group.add(k.mesh());
    const hole = new THREE.Mesh(new THREE.CircleGeometry(2.6, 28), new THREE.MeshBasicMaterial({ map: tex, color: p.color, side: THREE.DoubleSide }));
    hole.position.set(p.x + Math.sin(p.yaw) * 0.9, p.y + 2.35, p.z + Math.cos(p.yaw) * 0.9);
    hole.rotation.y = p.yaw + Math.PI;
    group.add(hole); spin.push({ hole, p });
    // Where it comes out.
    for (const to of p.cycle ? p.cycle.to : [p.to]) {
      const color = to.color || p.color;
      const x = to.x + Math.sin(to.yaw) * 1.5, z = to.z + Math.cos(to.yaw) * 1.5;
      const mat = new THREE.MeshBasicMaterial({ color: color, ...flat });
      const pad = new THREE.Mesh(new THREE.CircleGeometry(2.5, 28), new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.35, ...flat }));
      pad.rotation.x = -Math.PI / 2; pad.position.set(x, to.y + 0.08, z);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.22, 8, 32), mat);
      ring.rotation.x = -Math.PI / 2; ring.position.set(x, to.y + 0.05, z);
      const arrow = new THREE.Mesh(new THREE.CircleGeometry(1, 3), mat);
      arrow.rotation.set(-Math.PI / 2, 0, to.yaw - Math.PI / 2, 'XYZ');
      arrow.position.set(x + Math.sin(to.yaw) * 4, to.y + 0.1, z + Math.cos(to.yaw) * 4);
      group.add(pad, ring, arrow);
    }
  }
  return {
    group,
    update(t, tick = t * 60) {
      for (const { hole, p } of spin) { hole.rotation.z = -t * 2.4; if (p.cycle) hole.material.color.set(portalExit(p, tick).color || p.color); }
    },
  };
}

/** A flat, gently rolling sheet of liquid with bright flecks that drift: { x0, x1, z0, z1 } at height y. */
export function liquid(r, y, { color, fleck, flow = [0, 0], opacity = 1, n = 26 }) {
  const group = new THREE.Group(), w = r.x1 - r.x0, d = r.z1 - r.z0;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshToonMaterial({ color, transparent: opacity < 1, opacity, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.rotation.x = -Math.PI / 2; m.position.set((r.x0 + r.x1) / 2, y, (r.z0 + r.z1) / 2); m.receiveShadow = true;
  const f = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.22).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: fleck, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), n);
  f.frustumCulled = false;
  group.add(m, f);
  const rnd = (i, k) => { const s = Math.sin(i * 91.7 + k * 47.3) * 43758.5453; return s - Math.floor(s); };
  const yaw = Math.atan2(-flow[1], flow[0]), wrap = (v, L) => ((v % L) + L) % L;
  return {
    group,
    update(t) {
      for (let i = 0; i < n; i++) {
        const v = 0.7 + rnd(i, 3) * 0.6, x = r.x0 + wrap(rnd(i, 1) * w + flow[0] * t * v, w), z = r.z0 + wrap(rnd(i, 2) * d + flow[1] * t * v, d);
        const e = Math.min(1, (x - r.x0) / 2, (r.x1 - x) / 2, (z - r.z0) / 2, (r.z1 - z) / 2);
        f.setMatrixAt(i, mat4(x, y + 0.04, z, 0, yaw, 0, Math.max(0.01, e * (1 + rnd(i, 4) * 2 + Math.sin(t + i) * 0.3))));
      }
      f.instanceMatrix.needsUpdate = true;
    },
  };
}
/** A mesh from a Kit, built in place. */
export const build = (fn, opts) => { const k = new Kit(); fn(k); return k.mesh(opts); };
/** The same model at many places [x, y, z, yaw, scale]. */
export function many(spots, fn, opts) {
  const k = new Kit(); fn(k);
  return instances(spots, merge(k.parts), vcolMat(), ([x, y, z, rot = 0, s = 1]) => ({ x, y, z, rot, s }), opts);
}
