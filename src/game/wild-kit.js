// Drawing helpers shared by the wild nature mini golf holes (decor modules volcano, reef, crystal and dino).
import * as THREE from 'three';
import { vcolMat, paint, merge, mat4, toonGradient } from './toon.js';
import { qMul, qYaw, qFromAxisAngle } from '../../shared/math.js';
import { terrainFor } from '../../shared/sim.js';
import { contours } from '../../shared/courses/wild.js';

export const X = { x: 1, y: 0, z: 0 };
export const cyl = (rt, rb, h, seg = 7) => new THREE.CylinderGeometry(rt, rb, h, seg);
export const cone = (r, h, seg = 7) => new THREE.ConeGeometry(r, h, seg);
export const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
/** A stable 0..1 number for item i, for small variations. */
export const vary = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3();

/** One instanced mesh; place(item, i) returns { x, y, z, q or rot, s: number or [x, y, z] }. */
export function instances(list, geo, mat, place, { shadow = true } = {}) {
  const mesh = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach((it, i) => {
    const p = place(it, i), q = p.q || qYaw(p.rot || 0);
    q4.set(q.x, q.y, q.z, q.w);
    if (Array.isArray(p.s)) s3.set(...p.s); else s3.setScalar(p.s ?? 1);
    mesh.setMatrixAt(i, m4.compose(p3.set(p.x, p.y, p.z), q4, s3));
  });
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}
export const deckQ = (d) => d.q || qMul(qYaw(d.yaw), qFromAxisAngle(X, d.pitch));
/** Draws a unit (-1..1) geometry over every deck of a kind, stretched to the collider. */
export const drawDecks = (course, kind, geo, mat = vcolMat()) => instances(course.decks.filter((d) => d.kind === kind), geo, mat, (d) => ({ x: d.x, y: d.y, z: d.z, q: deckQ(d), s: [d.hx, d.hy, d.hz] }));

/** Draws the course's props of a kind, with one geometry per variant. */
export function drawProps(course, kind, variants, mat = vcolMat(), opts) {
  const g = new THREE.Group(), list = course.props.filter((p) => p.kind === kind);
  variants.forEach((geo, v) => {
    const own = list.filter((p) => (p.v || 0) % variants.length === v);
    if (own.length) g.add(instances(own, geo, Array.isArray(mat) ? mat[v % mat.length] : mat, (p) => ({ x: p.x, y: p.y, z: p.z, rot: p.rot, s: p.s }), opts));
  });
  return g;
}

/** A toon material that gives off its own light. */
export const glowMat = (color, k = 0.45, opts = {}) => new THREE.MeshToonMaterial({ color, emissive: color, emissiveIntensity: k, gradientMap: toonGradient(), ...opts });

/** Drifting specks (embers, bubbles, spores) that rise through a box and wrap round. */
export function specks({ n, box: B, color, size, speed, sway = 1, opacity = 0.9, additive = false }) {
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) pos.set([B[0] + vary(i, 1) * (B[1] - B[0]), B[2] + vary(i, 2) * (B[3] - B[2]), B[4] + vary(i, 3) * (B[5] - B[4])], i * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const x0 = pos.slice();
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, map: dot(), transparent: true, opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
  pts.frustumCulled = false;
  const H = B[3] - B[2];
  return {
    pts,
    update(t) {
      for (let i = 0; i < n; i++) {
        const u = x0[i * 3 + 1] - B[2] + t * speed * (0.6 + vary(i, 4) * 0.8);
        pos[i * 3 + 1] = B[2] + (((u % H) + H) % H);
        pos[i * 3] = x0[i * 3] + Math.sin(t * 0.9 + i) * sway;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
let dotTex = null;
function dot() {
  if (dotTex) return dotTex;
  const n = 32, px = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) px.set([255, 255, 255, Math.hypot(x - 15.5, y - 15.5) < 14 ? 255 : 0], (y * n + x) * 4);
  dotTex = new THREE.DataTexture(px, n, n);
  dotTex.needsUpdate = true;
  return dotTex;
}

/** A skin stretched over rings of points: rings[i] is a list of [x, y, z], all the same length. */
export function loft(rings, color, { closed = false } = {}) {
  const v = [];
  const n = rings[0].length;
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < (closed ? n : n - 1); k++) {
    const a = rings[i][k], b = rings[i][(k + 1) % n], c = rings[i + 1][k], d = rings[i + 1][(k + 1) % n];
    v.push(...a, ...c, ...b, ...b, ...c, ...d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(v.length), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((v.length / 3) * 2), 2));
  return paint(g, color);
}
/** A round limb through points [x, y, z, radius]. */
export function limb(pts, color, seg = 8) {
  const at = pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const rings = pts.map((p, i) => {
    const dir = at[Math.min(i + 1, pts.length - 1)].clone().sub(at[Math.max(i - 1, 0)]).normalize();
    const side = new THREE.Vector3().crossVectors(Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), dir).normalize();
    const up = new THREE.Vector3().crossVectors(dir, side);
    return Array.from({ length: seg }, (_, k) => {
      const a = (k / seg) * Math.PI * 2;
      const o = at[i].clone().addScaledVector(side, Math.cos(a) * p[3]).addScaledVector(up, Math.sin(a) * p[3]);
      return [o.x, o.y, o.z];
    });
  });
  return loft(rings, color, { closed: true });
}
export const solidMesh = (parts, mat = vcolMat({ side: THREE.DoubleSide })) => {
  const m = new THREE.Mesh(merge(parts), mat);
  m.castShadow = m.receiveShadow = true;
  return m;
};

/**
 * The bumper walls as one smooth sweep each, following course.rails. profile: [outward, up] points from the lane side
 * over the top to the far side, with `up` measured from the wall's top; colors: one per strip between points, or a
 * function of (strip, metres along). `kind` picks the runs.
 */
export function sweepRails(course, kind, profile, colors, mat = vcolMat()) {
  const pos = [], nor = [], col = [], c = new THREE.Color();
  const pick = typeof colors === 'function' ? colors : (i) => colors[i % colors.length];
  for (const run of course.rails.filter((r) => r.kind === kind)) {
    const pts = [];
    for (let i = 0; i < run.pts.length - 1; i++) for (let k = 0; k < 3; k++) pts.push(run.pts[i].map((v, a) => v + (run.pts[i + 1][a] - v) * (k / 3)));
    pts.push(run.pts.at(-1));
    const n = pts.length;
    // Which way is out, from the run's own direction, eased over the neighbours so that bends stay round.
    const side = pts.map((p, i) => {
      const a = pts[run.closed ? (i - 1 + n - 1) % (n - 1) : Math.max(0, i - 1)], b = pts[run.closed ? (i + 1) % (n - 1) : Math.min(n - 1, i + 1)];
      let x = b[2] - a[2], z = a[0] - b[0];
      const l = Math.hypot(x, z) || 1;
      if (x * p[3] + z * p[4] < 0) { x = -x; z = -z; }
      return [x / l, z / l];
    });
    const flip = (pts[1][0] - pts[0][0]) * side[0][1] - (pts[1][2] - pts[0][2]) * side[0][0] > 0;
    const at = (i, [u, y]) => [pts[i][0] + side[i][0] * u, pts[i][1] + y, pts[i][2] + side[i][1] * u];
    let along = 0;
    for (let i = 0; i < n - 1; i++) {
      along += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][2] - pts[i][2]);
      for (let k = 0; k < profile.length - 1; k++) {
        const p = profile[k], q = profile[k + 1], du = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(du, dy) || 1;
        const N = (j) => [side[j][0] * (-dy / l), du / l, side[j][1] * (-dy / l)];
        const quad = [[i, p], [i + 1, p], [i, q], [i, q], [i + 1, p], [i + 1, q]];
        if (flip) quad.reverse();
        c.set(pick(k, along));
        for (const [j, r] of quad) { pos.push(...at(j, r)); nor.push(...N(j)); col.push(c.r, c.g, c.b); }
      }
    }
    if (!run.closed) for (const [i, back] of [[0, true], [n - 1, false]]) {
      // Flat ends.
      for (let k = 1; k < profile.length - 1; k++) {
        const tri = [[i, profile[0]], [i, profile[k]], [i, profile[k + 1]]];
        if (back !== flip) tri.reverse();
        c.set(pick(0, 0));
        const a = at(...tri[0]), b = at(...tri[1]), d = at(...tri[2]);
        const m = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new THREE.Vector3(d[0] - a[0], d[1] - a[1], d[2] - a[2])).normalize();
        for (const v of [a, b, d]) { pos.push(...v); nor.push(m.x, m.y, m.z); col.push(c.r, c.g, c.b); }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, 3));
  const m = new THREE.Mesh(g, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}

/**
 * The playing surface as a painted sheet laid exactly over the terrain, so patterns and edges can be far finer than the
 * terrain grid. draw(ctx) paints in course metres (x across, z down the canvas); everything outside the lanes is cut
 * away. `cut(ctx)` can erase holes in it (rivers, trenches).
 */
export function carpet(course, theme, draw, { edge = 0.7, cut = null } = {}) {
  const lines = contours(course.out, course.bounds, edge), all = lines.flat();
  const x0 = Math.min(...all.map((p) => p[0])) - 1, x1 = Math.max(...all.map((p) => p[0])) + 1, z0 = Math.min(...all.map((p) => p[1])) - 1, z1 = Math.max(...all.map((p) => p[1])) + 1;
  const ppm = Math.min(11, 4096 / Math.max(x1 - x0, z1 - z0));
  const cv = document.createElement('canvas');
  cv.width = Math.round((x1 - x0) * ppm); cv.height = Math.round((z1 - z0) * ppm);
  const ctx = cv.getContext('2d');
  ctx.setTransform(ppm, 0, 0, ppm, -x0 * ppm, -z0 * ppm);
  ctx.beginPath();
  for (const l of lines) { l.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); }
  ctx.save();
  ctx.clip('evenodd');
  draw(ctx, { x0, x1, z0, z1 });
  ctx.restore();
  if (cut) { ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000'; cut(ctx); }
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.flipY = false;
  map.anisotropy = 8;
  const { positions: P, indices: I } = terrainFor(course), pos = [], uv = [];
  for (let i = 0; i < I.length; i += 3) {
    const v = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3];
    if (Math.min(...v.map((k) => course.out(P[k], P[k + 2]))) > edge) continue;
    for (const k of v) { pos.push(P[k], P[k + 1], P[k + 2]); uv.push((P[k] - x0) / (x1 - x0), (P[k + 2] - z0) / (z1 - z0)); }
  }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  // At night the ground is tinted a little bluer and darker, but stays easy to read.
  const dim = theme.night && !course.look.night ? '#a9b4e0' : '#ffffff';
  const m = new THREE.Mesh(g, new THREE.MeshToonMaterial({ map, color: dim, gradientMap: toonGradient(), alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  m.receiveShadow = true;
  return m;
}
/** Painting helpers for carpet(). */
export const ink2d = {
  poly(ctx, pts, color, width) { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); if (width) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(); } else { ctx.fillStyle = color; ctx.fill(); } },
  disc(ctx, x, z, r, color, width) { ctx.beginPath(); ctx.arc(x, z, r, 0, Math.PI * 2); if (width) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); } else { ctx.fillStyle = color; ctx.fill(); } },
  /** Irregular paving: rounded, slightly shaded stones on a jittered grid. */
  stones(ctx, { x0, x1, z0, z1 }, size, colors, gap = 0.12, ok = () => true) {
    const nx = Math.ceil((x1 - x0) / size) + 1, nz = Math.ceil((z1 - z0) / size) + 1;
    const p = (i, j) => [x0 + (i + (vary(i, j + 31) - 0.5) * 0.7) * size, z0 + (j + (vary(j, i + 57) - 0.5) * 0.7) * size];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const q = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)], cx = (q[0][0] + q[2][0]) / 2, cz = (q[0][1] + q[2][1]) / 2;
      if (!ok(cx, cz)) continue;
      const k = 1 - gap;
      ctx.fillStyle = colors[Math.floor(vary(i * 7 + j, j) * colors.length)];
      ctx.beginPath();
      for (let e = 0; e < 4; e++) {
        const a = q[e], b = q[(e + 1) % 4], m = [cx + ((a[0] + b[0]) / 2 - cx) * k, cz + ((a[1] + b[1]) / 2 - cz) * k], c = [cx + (a[0] - cx) * k, cz + (a[1] - cz) * k];
        if (!e) { const d = q[3]; ctx.moveTo(cx + ((a[0] + d[0]) / 2 - cx) * k, cz + ((a[1] + d[1]) / 2 - cz) * k); }
        ctx.quadraticCurveTo(c[0], c[1], m[0], m[1]);
      }
      ctx.fill();
    }
  },
  /** Chevrons along a path, pointing down it. */
  arrows(ctx, pts, color, { size = 1.6, every = 6, width = 0.6 } = {}) {
    let d = every / 2;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], l = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / l, tz = (bz - az) / l;
      for (; d < l; d += every) { const x = ax + tx * d, z = az + tz * d; ink2d.poly(ctx, [[x - tx * size - tz * size, z - tz * size + tx * size], [x, z], [x - tx * size + tz * size, z - tz * size - tx * size]], color, width); }
      d -= l;
    }
  },
};
/** Bright lava: veins crawling between darker plates. Give the mesh positions in course metres. */
export const lavaMat = () => new THREE.ShaderMaterial({
  uniforms: { t: { value: 0 } },
  vertexShader: 'varying vec2 p; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); p = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `
    varying vec2 p; uniform float t;
    vec2 h(vec2 c){ return fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))) * 43758.5453); }
    void main(){
      vec2 q = p * 0.2 + vec2(t * 0.1, sin(p.x * 0.2 + t * 0.4) * 0.15);
      vec2 c = floor(q), f = fract(q);
      float a = 8.0, b = 8.0;
      for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
        vec2 o = vec2(float(i), float(j)), k = h(c + o);
        float d = length(o + 0.5 + 0.38 * sin(t * 0.5 + 6.28 * k) - f);
        if (d < a) { b = a; a = d; } else if (d < b) b = d;
      }
      float e = b - a;
      vec3 col = mix(vec3(1.0, 0.62, 0.1), vec3(1.0, 0.26, 0.02), step(0.07, e));
      col = mix(col, vec3(0.62, 0.075, 0.015), step(0.17, e));
      col = mix(col, vec3(0.36, 0.03, 0.02), step(0.42, e));
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`,
});
export { vcolMat, paint, merge, mat4 };
