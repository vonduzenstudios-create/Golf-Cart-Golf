// Tiny vector / quaternion helpers on plain {x,y,z} / {x,y,z,w} objects (no three.js on the server).
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export const v3 = (x = 0, y = 0, z = 0) => ({ x, y, z });
export const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
export const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
export const scale = (a, s) => ({ x: a.x * s, y: a.y * s, z: a.z * s });
export const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
export const cross = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
export const len = (a) => Math.hypot(a.x, a.y, a.z);
export const norm = (a) => { const l = len(a); return l > 1e-9 ? scale(a, 1 / l) : { x: 0, y: 0, z: 0 }; };
export const addScaled = (a, b, s) => ({ x: a.x + b.x * s, y: a.y + b.y * s, z: a.z + b.z * s });

export function qRotate(q, v) {
  const { x, y, z, w } = q;
  const tx = 2 * (y * v.z - z * v.y), ty = 2 * (z * v.x - x * v.z), tz = 2 * (x * v.y - y * v.x);
  return { x: v.x + w * tx + (y * tz - z * ty), y: v.y + w * ty + (z * tx - x * tz), z: v.z + w * tz + (x * ty - y * tx) };
}
export const qConj = (q) => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w });
export const qYaw = (yaw) => ({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) });
// Yaw such that local +Z points along (dx, dz).
export const yawFromDir = (dx, dz) => Math.atan2(dx, dz);
export function qFromAxisAngle(ax, angle) {
  const s = Math.sin(angle / 2);
  return { x: ax.x * s, y: ax.y * s, z: ax.z * s, w: Math.cos(angle / 2) };
}
export function qMul(a, b) {
  return {
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  };
}

// Deterministic RNG and value noise so client and server build identical courses.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash2(ix, iz, seed) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function noise2(x, z, seed = 1) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz, seed), b = hash2(ix + 1, iz, seed), c = hash2(ix, iz + 1, seed), d = hash2(ix + 1, iz + 1, seed);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uz) * 2 - 1;
}
export const fbm = (x, z, seed) => noise2(x, z, seed) * 0.6 + noise2(x * 2.1, z * 2.1, seed + 7) * 0.28 + noise2(x * 4.3, z * 4.3, seed + 13) * 0.12;

// Distance from point to segment in the XZ plane. Returns { d, t }.
export function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz;
  const t = l2 > 0 ? clamp(((px - ax) * dx + (pz - az) * dz) / l2, 0, 1) : 0;
  return { d: Math.hypot(px - (ax + dx * t), pz - (az + dz * t)), t };
}
export function pathDist(px, pz, pts) {
  let best = Infinity, along = 0, acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const r = segDist(px, pz, a[0], a[1], b[0], b[1]);
    const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (r.d < best) { best = r.d; along = acc + r.t * segLen; }
    acc += segLen;
  }
  return { d: best, along };
}

/** Point a given distance along a polyline. */
export function pointAlong(pts, dist) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (dist <= l) return { x: a[0] + ((b[0] - a[0]) * dist) / l, z: a[1] + ((b[1] - a[1]) * dist) / l };
    dist -= l;
  }
  const e = pts[pts.length - 1];
  return { x: e[0], z: e[1] };
}
/** Where to aim from (x, z): the hole when it is close, otherwise a point further along the course's route. */
export function aimPoint(course, x, z) {
  const h = course.hole;
  // A hole with puzzles in it can point at the next bend or gap itself.
  if (course.aimAt) return course.aimAt(x, z);
  // `aimNear` / `aimAhead`: twisting holes keep pointing along the route instead of through the walls.
  if (Math.hypot(h.x - x, h.z - z) < (course.aimNear ?? 85)) return { x: h.x, z: h.z };
  const pd = pathDist(x, z, course.path);
  const p = pointAlong(course.path, pd.along + (course.aimAhead ?? 55));
  return !course.aimAhead && Math.hypot(p.x - h.x, p.z - h.z) < 30 ? { x: h.x, z: h.z } : p;
}
