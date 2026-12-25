// A small modelling kit for the toy-scale household holes. Everything is vertex-coloured geometry merged into one mesh
// per Kit, so a whole kitchen costs a handful of draw calls. Curved faces are shaded smooth and corners stay crisp.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { vcolMat, toonMat, merge, mat4, addOutline } from './toon.js';
import { qMul, qYaw, qFromAxisAngle } from '../../shared/math.js';
import { blobR } from '../../shared/courses/household.js';

const deckQ = (d) => d.q || qMul(qYaw(d.yaw), qFromAxisAngle({ x: 1, y: 0, z: 0 }, d.pitch));
export const deckMat = (d) => { const q = deckQ(d); return new THREE.Matrix4().compose(new THREE.Vector3(d.x, d.y, d.z), new THREE.Quaternion(q.x, q.y, q.z, q.w), new THREE.Vector3(1, 1, 1)); };

const tmpColor = new THREE.Color(), CREASE = 0.7;
/** Like paint() in toon.js, but round things look round: only edges sharper than about 40 degrees stay hard. */
function smoothPaint(geo, color, matrix) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.deleteAttribute('uv');
  if (matrix) g.applyMatrix4(matrix);
  g = toCreasedNormals(g, CREASE);
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3);
  if (typeof color !== 'function') tmpColor.set(color);
  for (let i = 0; i < pos.count; i += 3) {
    if (typeof color === 'function') tmpColor.set(color((pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3, (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3, (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3));
    for (let k = 0; k < 3; k++) tmpColor.toArray(col, (i + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// Enough sides to look round at the size it is, and no more.
const sides = (r) => (r < 0.6 ? 10 : r < 1.6 ? 12 : r < 4 ? 18 : r < 9 ? 26 : 40);

export class Kit {
  constructor() { this.parts = []; this.base = null; }
  /** Adds a geometry; `color` is a colour or a function of the face centre. */
  add(geo, color, m = mat4()) { this.parts.push(smoothPaint(geo, color, this.base ? this.base.clone().multiply(m) : m)); return this; }
  /** Everything added inside fn is placed by matrix m. */
  within(m, fn) { const old = this.base; this.base = old ? old.clone().multiply(m) : m; fn(this); this.base = old; return this; }
  box(x, y, z, w, h, d, color, rx = 0, ry = 0, rz = 0) { return this.add(new THREE.BoxGeometry(w, h, d), color, mat4(x, y, z, rx, ry, rz)); }
  round(x, y, z, w, h, d, r, color, ry = 0, rx = 0, rz = 0) { return this.add(new RoundedBoxGeometry(w, h, d, r < 0.6 ? 1 : 2, Math.min(r, w / 2, h / 2, d / 2)), color, mat4(x, y, z, rx, ry, rz)); }
  cyl(x, y, z, rt, rb, h, color, seg = sides(Math.max(rt, rb)), rx = 0, ry = 0, rz = 0) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), color, mat4(x, y, z, rx, ry, rz)); }
  ball(x, y, z, r, color, sy = 1, sz = 1, sx = 1) { const n = r < 0.35 ? 7 : sides(r * Math.max(sx, sy, sz)); return this.add(new THREE.SphereGeometry(r, n, Math.round(n * 0.62)), color, mat4(x, y, z, 0, 0, 0, sx, sy, sz)); }
  torus(x, y, z, r, t, color, rx = Math.PI / 2, ry = 0, rz = 0, arc = Math.PI * 2) { return this.add(new THREE.TorusGeometry(r, t, t < 0.5 ? 8 : 10, sides(r + 1.5), arc), color, mat4(x, y, z, rx, ry, rz)); }
  /** A turned shape from [radius, height] pairs, bottom to top. */
  lathe(x, y, z, pts, color, seg = sides(Math.max(...pts.map((p) => p[0])))) { return this.add(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg), color, mat4(x, y, z)); }
  tube(pts, r, color, seg = pts.length * 3, around = r < 0.5 ? 6 : 10) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, around, false), color); }
  /** A flat outline [[x, y], ...] given depth `d` along z, with a rounded edge. Curve it with `smooth`. */
  slab(points, d, color, m = mat4(), { bevel = 0.2, smooth = false } = {}) {
    const v = points.map(([a, b]) => new THREE.Vector2(a, b)), s = new THREE.Shape();
    if (smooth) { s.moveTo(v[0].x, v[0].y); s.splineThru([...v.slice(1), v[0]]); } else s.setFromPoints(v);
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.01, d - bevel * 2), bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 6 });
    g.translate(0, 0, -(d - bevel * 2) / 2);
    return this.add(g, color, m);
  }
  /** A closed capsule between two points [x, y, z]. */
  rod(a, b, r, color, r2 = r) {
    const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), dir = q.clone().sub(p), L = dir.length();
    const m = new THREE.Matrix4().compose(p.clone().add(q).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()), new THREE.Vector3(1, 1, 1));
    this.add(new THREE.CylinderGeometry(r2, r, L, sides(r), 1, true), color, m);
    return this.ball(...a, r, color).ball(...b, r2, color);
  }
  get empty() { return !this.parts.length; }
  mesh({ outline = 0.06, shadow = true, side = THREE.FrontSide } = {}) {
    const mesh = new THREE.Mesh(merge(this.parts), vcolMat({ side }));
    mesh.castShadow = shadow; mesh.receiveShadow = true;
    if (outline) addOutline(mesh, outline);
    return mesh;
  }
}

/**
 * A tiled or papered room wall that can only be seen from inside. face: '+x', '-x', '+z' or '-z' is where it looks.
 * `color` is a colour, or a function of the tile's column and row.
 */
export function roomWall(kit, face, at, a0, a1, y0, y1, cell, color) {
  const w = a1 - a0, h = y1 - y0, nu = Math.max(1, Math.round(w / cell)), nv = Math.max(1, Math.round(h / cell));
  const pick = typeof color !== 'function' ? color : (x, y, z) => color(Math.floor((((face[1] === 'x' ? z : x) - a0) / w) * nu), Math.floor(((y - y0) / h) * nv));
  const geo = new THREE.PlaneGeometry(w, h, nu, nv);
  const ry = { '+z': 0, '-z': Math.PI, '+x': Math.PI / 2, '-x': -Math.PI / 2 }[face], along = (a0 + a1) / 2, y = (y0 + y1) / 2;
  kit.add(geo, pick, face[1] === 'x' ? mat4(at, y, along, 0, ry, 0) : mat4(along, y, at, 0, ry, 0));
}

/**
 * A smooth round dish drawn just over the terrain, whose 2 m grid gives circles ragged edges.
 * `height(r)` is the ground's height at that radius and `color(r)` its colour, both sampled ring by ring.
 */
export function dish(x, z, r0, r1, height, color, rings = 12, lift = 0.12) {
  const k = new Kit(), at = (i) => r0 + ((r1 - r0) * i) / rings;
  for (let i = 0; i < rings; i++) {
    const a = at(i), b = at(i + 1);
    // Outer edge first, so the faces look up.
    k.add(new THREE.LatheGeometry([new THREE.Vector2(b, height(b) + lift), new THREE.Vector2(a, height(a) + lift)], 72), color((a + b) / 2), mat4(x, 0, z));
  }
  return k.mesh({ outline: 0, shadow: false });
}

/** A flat spill on the ground, following the same outline the physics uses. */
export function puddle(b, color, y = 0.05, opts = {}) {
  const s = new THREE.Shape();
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, r = blobR(b, a); if (i) s.lineTo(Math.cos(a) * r, -Math.sin(a) * r); else s.moveTo(r, 0); }
  const geo = new THREE.ShapeGeometry(s);
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, toonMat(color, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...opts }));
  m.position.set(b.x, y, b.z);
  m.receiveShadow = true;
  return m;
}

/** A painted sign or label. draw(ctx, w, h) paints a canvas; the plane is `w` by `h` course metres. */
export function label(w, h, draw, px = 256) {
  const c = document.createElement('canvas');
  c.width = px; c.height = Math.round((px * h) / w);
  draw(c.getContext('2d'), c.width, c.height);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), toonMat('#ffffff', { map, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
}
export function words(ctx, text, x, y, size, color, stroke) {
  ctx.font = `900 ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = size * 0.18; ctx.lineJoin = 'round'; ctx.strokeText(text, x, y); }
  ctx.fillStyle = color; ctx.fillText(text, x, y);
}

/** Puffs that rise, swell and fade: steam over a kettle, bubbles over a bath. */
export function puffs({ n, x, y, z, spread, rise, size, color = '#ffffff', opacity = 0.35, speed = 0.12, drift = [0, 0], grow = 1.6 }) {
  const group = new THREE.Group(), geo = new THREE.IcosahedronGeometry(1, 1), list = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false }));
    list.push({ m, p: i / n, a: i * 2.4, r: ((i * 7) % n) / n });
    group.add(m);
  }
  return {
    group,
    update(time) {
      for (const { m, p, a, r } of list) {
        const u = (time * speed + p) % 1, s = size * (0.6 + r * 0.6) * (1 + u * grow);
        m.position.set(x + Math.cos(a + u * 2) * spread * r + drift[0] * u, y + rise * u, z + Math.sin(a + u * 2) * spread * r + drift[1] * u);
        m.scale.setScalar(s);
        m.material.opacity = opacity * Math.sin(Math.PI * Math.min(1, u * 1.05));
      }
    },
  };
}
export const glow = (color, opts = {}) => new THREE.MeshBasicMaterial({ color, ...opts });

/** A window with a sky behind the panes, on a wall facing `ry`. */
export function windowPane(kit, group, x, y, z, w, h, ry, sky) {
  kit.within(mat4(x, y, z, 0, ry, 0), (k) => {
    for (const s of [-1, 1]) { k.box(s * (w / 2 + 1), 0, 0.5, 2, h + 4, 2, '#fdfaf2'); k.box(0, s * (h / 2 + 1), 0.5, w + 4, 2, 2, '#fdfaf2'); }
    k.box(0, 0, 0.5, 1.2, h, 1.4, '#fdfaf2').box(0, 0, 0.5, w, 1.2, 1.4, '#fdfaf2').box(0, -h / 2 - 2.5, 2, w + 8, 1.4, 5, '#f1e9da');
  });
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow(sky, { fog: false }));
  pane.position.set(x, y, z); pane.rotation.y = ry; pane.translateZ(0.2);
  group.add(pane);
}

/** One label picture per kind of thing: `at` is a matrix, so signs can go on any face. */
export function sticker(group, w, h, m, draw, px = 256) {
  const l = label(w, h, draw, px);
  l.applyMatrix4(m);
  group.add(l);
  return l;
}
export const byKind = (course, ...kinds) => course.decks.filter((d) => kinds.includes(d.kind));

/** Chevrons over the ground that run along a push strip { x0, x1, z0, z1, x, z }. */
export function arrows(course, s, base, lit, { step = 5, size = 1, lift = 0.14 } = {}) {
  const group = new THREE.Group(), list = [], along = s.x ? s.x1 - s.x0 : s.z1 - s.z0, n = Math.max(1, Math.floor(along / step));
  const shape = new THREE.Shape([[-1.9, -1], [0, 0.6], [1.9, -1], [1.9, -0.1], [0, 1.5], [-1.9, -0.1]].map(([a, b]) => new THREE.Vector2(a * size, b * size)));
  const geo = new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2).scale(1, -1, 1);
  const xm = (s.x0 + s.x1) / 2, zm = (s.z0 + s.z1) / 2;
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) / n - 0.5) * along, x = xm + s.x * u, z = zm + s.z * u;
    const m = new THREE.Mesh(geo, glow(base, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    m.position.set(x, course.heightAt(x, z) + lift, z);
    m.rotation.set(-Math.atan2(course.heightAt(x + s.x, z + s.z) - course.heightAt(x - s.x, z - s.z), 2), Math.atan2(s.x, s.z), 0, 'YXZ');
    group.add(m); list.push(m);
  }
  return { group, update(time) { const k = Math.floor(time * 8) % (n + 2); list.forEach((m, i) => m.material.color.set(i === k || i === k - 1 ? lit : base)); } };
}
