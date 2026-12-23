// Small building blocks shared by the hand-built adventure mini golf holes (Castle Siege, Pharaoh's Tomb, Wild West
// Mine, Ninja Dojo). Everything here only makes plain collider data; the matching decor modules draw it.
import { smoothstep } from '../math.js';

/** Metres from (x, z) to a rectangle { x0, x1, z0, z1 }: 0 inside. */
export const rectDist = (x, z, r) => Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1));
/** Signed distance to a rounded rectangle: negative inside. */
export function roundRectDist(x, z, r, rad) {
  const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
  const qx = Math.abs(x - cx) - (r.x1 - r.x0) / 2 + rad, qz = Math.abs(z - cz) - (r.z1 - r.z0) / 2 + rad;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - rad;
}
export const polyLen = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);

/** A shallow dish round the cup, flat for the last 3.5 m so the ball can drop. */
export const cupDish = (x, z, hole, depth = 0.4, r = 11) => -depth * (1 - smoothstep(3.5, r, Math.hypot(x - hole.x, z - hole.z)));

/** Gaps this wide let a cart out of the lane but keep the ball in. */
export const GATE = 2.6;

/** Collects colliders: `decks` are boxes, `solids` are cylinders and convex hulls. */
export function collector() {
  const decks = [], solids = [];
  const box = (x0, x1, y0, y1, z0, z1, kind, extra = {}) =>
    decks.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, yaw: 0, pitch: 0, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, kind, ...extra });
  /** A straight wall centred on the line; `gates` lists distances along it where a cart-sized gap is left. */
  function wall(x0, z0, x1, z1, kind, { h = 2.2, t = 0.9, y = 0, gates = [], ...extra } = {}) {
    const L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L;
    const cuts = [-t / 2, ...gates.flatMap((g) => [g - GATE / 2, g + GATE / 2]), L + t / 2];
    for (let i = 0; i < cuts.length; i += 2) {
      const a = cuts[i], b = cuts[i + 1], m = (a + b) / 2;
      decks.push({ x: x0 + dx * m, y: y + h / 2, z: z0 + dz * m, yaw: Math.atan2(dx, dz), pitch: 0, hx: t / 2, hy: h / 2, hz: (b - a) / 2, kind, ...extra });
    }
  }
  /** A box laid along a slope from one point to the next (bridges). Its top surface passes through both points. */
  function plank(a, b, hw, kind, { t = 0.5, side = 0, up = 0, ...extra } = {}) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, flat = Math.hypot(dx, dz), L = Math.hypot(flat, dy);
    const yaw = Math.atan2(dx, dz);
    decks.push({ x: (a.x + b.x) / 2 + Math.cos(yaw) * side, y: (a.y + b.y) / 2 - t / 2 + up, z: (a.z + b.z) / 2 - Math.sin(yaw) * side, yaw, pitch: -Math.atan2(dy, flat), hx: hw, hy: t / 2, hz: L / 2 + 0.05, kind, ...extra });
  }
  const post = (x, z, r, y, h, kind, extra = {}) => solids.push({ shape: 'cyl', x, y: y + h / 2, z, r, hh: h / 2, kind, ...extra });
  /** A convex solid from its corner points [x, y, z]. */
  function hull(points, kind, extra = {}) {
    const n = points.length, c = [0, 1, 2].map((k) => points.reduce((s, p) => s + p[k], 0) / n);
    const local = points.map((p) => p.map((v, k) => v - c[k]));
    solids.push({ shape: 'hull', x: c[0], y: c[1], z: c[2], points: local, hx: Math.max(...local.map((p) => Math.abs(p[0]))), hz: Math.max(...local.map((p) => Math.abs(p[2]))), kind, ...extra });
  }
  return { decks, solids, box, wall, plank, post, hull };
}
