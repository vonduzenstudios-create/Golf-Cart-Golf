// Drawing helpers shared by the Carnival, Pinball, Skate Park and Water Park scenery (src/game/decor/*.js).
import * as THREE from 'three';
import { vcolMat, paint, merge, mat4, addOutline } from './toon.js';
import { qMul, qYaw, qFromAxisAngle } from '../../shared/math.js';
import { moverAngle, moverPos, terrainFor } from '../../shared/sim.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadDriver } from '../cart/driver.js';

export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const cyl = (rt, rb, h, seg = 10) => new THREE.CylinderGeometry(rt, rb, h, seg);
export const cone = (r, h, seg = 10) => new THREE.ConeGeometry(r, h, seg);
/** A sphere. Small ones get fewer sides whatever is asked for: nobody can tell, and there are thousands of them. */
export const ball = (r, seg = 12) => { const n = Math.min(seg, r < 0.3 ? 7 : r < 0.6 ? 10 : seg); return new THREE.SphereGeometry(r, n, Math.ceil(n * 0.65)); };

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


export const rbox = (w, h, d, r = 0.2, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2));
/** A turned shape from [radius, height] pairs, bottom to top. */
export const lathe = (pts, seg = 20) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
export const torus = (r, t, arc = Math.PI * 2, seg = 28, sides = 8) => new THREE.TorusGeometry(r, t, sides, seg, arc);
export const capsule = (r, len, seg = 10) => new THREE.CapsuleGeometry(r, len, 5, seg);
export const curve = (pts, closed = false) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed);
export const tube = (pts, r, seg = pts.length * 4, sides = 8, closed = false) => new THREE.TubeGeometry(curve(pts, closed), seg, r, sides, closed);
/** A flat outline of [x, y] points given some thickness, centred on z = 0. */
export const slab = (pts, d, bevel = 0) => {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: d, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 14 });
  return g.translate(0, 0, -d / 2);
};

const tmpC = new THREE.Color();
/** Like paint(), but keeps the geometry's own normals, so round things shade as round. A colour function is asked per corner. */
export function soft(geo, color, matrix) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const p0 = g.attributes.position, col = new Float32Array(p0.count * 3);
  for (let i = 0; i < p0.count; i++) tmpC.set(typeof color === 'function' ? color(p0.getX(i), p0.getY(i), p0.getZ(i)) : color).toArray(col, i * 3);
  if (matrix) g.applyMatrix4(matrix);
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** Collects smooth and faceted parts of a model; at() places everything added inside it. */
export class Model {
  constructor() { this.parts = []; this.base = null; }
  put(fn, geo, color, m) { this.parts.push(fn(geo, color, this.base ? this.base.clone().multiply(m) : m)); return this; }
  /** A smooth part: geometry, colour, then position, rotation and scale as for mat4(). */
  s(geo, color, ...t) { return this.put(soft, geo, color, mat4(...t)); }
  /** A faceted part. */
  f(geo, color, ...t) { return this.put(paint, geo, color, mat4(...t)); }
  at(m, fn) { const old = this.base; this.base = old ? old.clone().multiply(m) : m; fn(this); this.base = old; return this; }
  /** A rod between two points. */
  rod(a, b, r, color, sides = 8, r2 = r) {
    const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p), l = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    return this.put(soft, cyl(r2, r, l, sides), color, new THREE.Matrix4().compose(p.addScaledVector(d, 0.5), q, new THREE.Vector3(1, 1, 1)));
  }
  mesh(opts) { return solid(this.parts, opts); }
}

// ------------------------------------------------------------------ ground
/**
 * Paints crisp shapes onto the terrain. The terrain's own colours change only from triangle to triangle, which leaves
 * saw-toothed edges; this cuts the very same triangles along each zone's outline and lays the result just on top.
 * zones: [{ in(x, z) -> below 0 inside, color: a colour or (x, z) -> colour, fine: how sharp (1 to 3) }], later ones on top.
 */
export function groundPaint(course, zones) {
  const { positions: P, indices: I } = terrainFor(course), pos = [], col = [], nrm = [];
  const H = course.heightAt, mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  // Layers share most of their corners, and heights can be slow to work out, so each slope is only measured once.
  const slopes = new Map(), slope = (x, z) => {
    const key = Math.round(x * 256) * 4194304 + Math.round(z * 256);
    let n = slopes.get(key);
    if (!n) {
      const nx = H(x - 0.8, z) - H(x + 0.8, z), nz = H(x, z - 0.8) - H(x, z + 0.8), l = Math.hypot(nx, 1.6, nz);
      slopes.set(key, n = [nx / l, 1.6 / l, nz / l]);
    }
    return n;
  };
  zones.forEach((zone, layer) => {
    const lift = 0.018 + layer * 0.007, f = zone.in;
    const emit = (tri) => {
      const v = tri.map((p) => f(p[0], p[2]));
      if (v.every((k) => k >= 0)) return;
      let poly = tri;
      if (v.some((k) => k >= 0)) {
        poly = [];
        for (let i = 0; i < 3; i++) {
          const j = (i + 1) % 3;
          if (v[i] < 0) poly.push(tri[i]);
          if (v[i] < 0 !== v[j] < 0) poly.push(mix(tri[i], tri[j], v[i] / (v[i] - v[j])));
        }
      }
      const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cz = (tri[0][2] + tri[1][2] + tri[2][2]) / 3;
      tmpC.set(typeof zone.color === 'function' ? zone.color(cx, cz) : zone.color);
      for (let i = 1; i < poly.length - 1; i++) for (const p of [poly[0], poly[i], poly[i + 1]]) {
        pos.push(p[0], p[1] + lift, p[2]);
        col.push(tmpC.r, tmpC.g, tmpC.b);
        nrm.push(...slope(p[0], p[2]));
      }
    };
    // Halve triangles that the outline runs through a few more times, for thin bands and small shapes.
    const near = (t) => { const v = t.map((p) => f(p[0], p[2])), s = Math.hypot(t[0][0] - t[1][0], t[0][2] - t[1][2]) + Math.hypot(t[1][0] - t[2][0], t[1][2] - t[2][2]); return (v[0] !== v[1] || v[1] !== v[2]) && Math.min(...v.map(Math.abs)) < s; };
    const split = (a, b, c, n) => {
      if (n <= 0 || !near([a, b, c])) { emit([a, b, c]); return; }
      const ab = mix(a, b, 0.5), bc = mix(b, c, 0.5), ca = mix(c, a, 0.5);
      split(a, ab, ca, n - 1); split(ab, b, bc, n - 1); split(ca, bc, c, n - 1); split(ab, bc, ca, n - 1);
    };
    const far = zone.pad ?? course.cell * 2;
    for (let i = 0; i < I.length; i += 3) {
      const [a, b, c] = [I[i], I[i + 1], I[i + 2]].map((k) => [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]]);
      if (Math.min(f(a[0], a[2]), f(b[0], b[2]), f(c[0], c[2])) > far) continue;
      split(a, b, c, zone.fine ?? 1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(g, vcolMat({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  mesh.receiveShadow = true;
  return mesh;
}
/** Zone helpers: a band just inside an outline, and harlequin diamonds. */
export const band = (out, w0, w1) => (x, z) => { const d = out(x, z); return Math.max(d + w0, -d - w1); };
export const diamonds = (out, a, b, inset = 2) => (x, z) => {
  const m = (v, s) => Math.abs(((((v / s) % 1) + 1.5) % 1) - 0.5) * s;
  return Math.max(out(x, z) + inset, (m(x, a) / (a / 2) + m(z, b) / (b / 2) - 1) * Math.min(a, b) * 0.35);
};

// ------------------------------------------------------------------ bumper walls
/**
 * Draws the pieces of a contourWalls() wall as a rounded kerb: colours[0] and colours[1] in turn, a round cap rail and
 * a turned post every `posts` pieces. `h` caps the drawn height when the collider is taller.
 */
export function kerb(list, { colors, cap, post = cap, every = 2, posts = 6, h = 2.4, knob = post }) {
  const group = new THREE.Group();
  if (!list.length) return group;
  const t = list[0].hx, body = [[-t, -0.6], [-t, h - 0.5], [-t * 0.7, h - 0.15], [t * 0.7, h - 0.15], [t, h - 0.5], [t, -0.6]];
  const run = (geo, items, place) => {
    if (!items.length) return;
    const mesh = new THREE.InstancedMesh(geo, vcolMat(), items.length), m = new THREE.Matrix4();
    items.forEach((d, i) => mesh.setMatrixAt(i, place(d, m)));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    group.add(mesh);
  };
  // The foot of every piece is 0.3 below the ground beside it (see contourWalls).
  const foot = (d) => boxMat(d, 0, -d.hy + 0.3, 0), along = (d, m) => m.copy(foot(d)).scale(new THREE.Vector3(1, 1, d.hz * 2 + 0.12));
  // Collider pieces overlap a little; drawn ones meet end to end, or the colours would flicker where they cross.
  const butt = (d, m) => m.copy(foot(d)).scale(new THREE.Vector3(1, 1, d.hz * 2 - 0.27));
  colors.forEach((c, k) => run(paint(slab(body, 1), c), list.filter((_, i) => Math.floor(i / every) % colors.length === k), butt));
  run(soft(cyl(t * 0.95, t * 0.95, 1, 10), cap, mat4(0, h - 0.05, 0, Math.PI / 2)), list, along);
  run(mergeGeometries([
    soft(lathe([[0, -0.6], [t * 1.35, -0.6], [t * 1.35, h - 0.3], [t * 1.7, h - 0.1], [t * 1.7, h + 0.1], [t * 0.9, h + 0.3], [0, h + 0.3]], 12), post),
    soft(ball(t * 1.25, 12), knob, mat4(0, h + 0.3 + t * 0.9, 0)),
  ]), list.filter((_, i) => i % posts === 0), (d, m) => m.copy(foot(d)).multiply(new THREE.Matrix4().makeTranslation(0, 0, -d.hz)));
  return group;
}

/** The dark way into a tunnel, with a bright spiral that turns. Faces +z before it is placed. */
export function tunnelMouth(r, colors) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: '#120a1c' })));
  const arms = [];
  for (let k = 0; k < colors.length * 2; k++) {
    const pts = [], n = 14, a0 = (k * Math.PI) / colors.length;
    for (let i = 0; i <= n; i++) { const u = i / n, a = a0 + u * 2.2; pts.push(new THREE.Vector2(Math.cos(a) * r * (0.12 + u * 0.88), Math.sin(a) * r * (0.12 + u * 0.88))); }
    for (let i = n; i >= 0; i--) { const u = i / n, a = a0 + u * 2.2 + 0.32; pts.push(new THREE.Vector2(Math.cos(a) * r * (0.12 + u * 0.88), Math.sin(a) * r * (0.12 + u * 0.88))); }
    arms.push(paint(new THREE.ShapeGeometry(new THREE.Shape(pts)), colors[k % colors.length], mat4(0, 0, 0.03)));
  }
  const swirl = glow(arms);
  g.add(swirl);
  return { group: g, update(time) { swirl.rotation.z = -time * 1.6; } };
}

// ------------------------------------------------------------------ people
/** Freezes a seated driver model into one plain vertex-coloured geometry. */
async function seated(id) {
  const { scene } = await loadDriver(id);
  scene.updateMatrixWorld(true);
  const parts = [], v = new THREE.Vector3();
  scene.traverse((o) => {
    if (!o.isSkinnedMesh || o.name.endsWith('_outline')) return;
    o.skeleton.update();
    const src = o.geometry, n = src.attributes.position.count, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), tint = src.attributes.color;
    for (let i = 0; i < n; i++) {
      o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld).toArray(pos, i * 3);
      tmpC.copy(o.material.color);
      if (o.material.vertexColors && tint) tmpC.multiply(new THREE.Color(tint.getX(i), tint.getY(i), tint.getZ(i)));
      tmpC.toArray(col, i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (src.index) g.setIndex(Array.from(src.index.array));
    g.computeVertexNormals();
    parts.push(g.index ? g.toNonIndexed() : g);
  });
  return coarse(mergeGeometries(parts), 0.16);
}
/** Cuts a dense model down by pulling its corners onto a grid and dropping the triangles that collapse. */
function coarse(geo, cell) {
  const p = geo.attributes.position, c = geo.attributes.color, cells = new Map(), ids = [];
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v / cell)).join();
    const k = cells.get(key) || { x: 0, y: 0, z: 0, n: 0 };
    k.x += p.getX(i); k.y += p.getY(i); k.z += p.getZ(i); k.n++;
    cells.set(key, k); ids.push(k);
  }
  const pos = [], col = [];
  for (let i = 0; i < p.count; i += 3) {
    const t = [ids[i], ids[i + 1], ids[i + 2]];
    if (t[0] === t[1] || t[1] === t[2] || t[2] === t[0]) continue;
    t.forEach((k, j) => { pos.push(k.x / k.n, k.y / k.n, k.z / k.n); col.push(c.getX(i + j), c.getY(i + j), c.getZ(i + j)); });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
/**
 * Spectators from the driver models, sitting at spots { x, y (top of the seat), z, yaw, s }. They load in the background
 * and bob along to the game. ids are driver ids, handed out in turn.
 */
export function crowd(spots, ids) {
  const group = new THREE.Group(), sets = [];
  ids.forEach((id, k) => {
    const mine = spots.filter((_, i) => i % ids.length === k);
    if (!mine.length) return;
    seated(id).then((geo) => {
      const mesh = new THREE.InstancedMesh(geo, vcolMat(), mine.length);
      mesh.frustumCulled = false;
      group.add(mesh);
      sets.push({ mesh, mine, k });
    }).catch((e) => console.warn('spectator', id, e));
  });
  return {
    group,
    update(time) {
      for (const { mesh, mine, k } of sets) {
        mine.forEach((p, i) => {
          const s = p.s || 1.2, hop = Math.max(0, Math.sin(time * 5 + i * 2.3 + k * 1.1) * Math.sin(time * 0.7 + i + k)) * 0.35;
          mesh.setMatrixAt(i, mat4(p.x, p.y - 0.5 * s + hop * s, p.z, 0, p.yaw + Math.sin(time * 0.8 + i * 1.7 + k) * 0.18, 0, s));
        });
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
export { paint, mat4 };
