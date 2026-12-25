// Building blocks shared by the Carnival, Pinball, Skate Park and Water Park holes.
import { segDist } from '../math.js';
export const polyLen = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);

// Gaps in walls are this wide: a cart (1.25 m) drives through, a ball (3.6 m) cannot.
const GATE_W = 3;

/** Adds one straight wall box to `decks`. */
export function wall(decks, x1, z1, x2, z2, { kind = 'wall', h = 2.4, t = 0.9, y = 0, ...extra } = {}) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  decks.push({ x: (x1 + x2) / 2, y: y + h / 2, z: (z1 + z2) / 2, yaw: Math.atan2(x2 - x1, z2 - z1), pitch: 0, hx: t / 2, hy: h / 2, hz: len / 2 + t / 4, kind, ...extra });
}
/** A wall with cart gates centred at the given distances along it. */
export function gatedWall(decks, x1, z1, x2, z2, gates, opts) {
  const L = Math.hypot(x2 - x1, z2 - z1), ux = (x2 - x1) / L, uz = (z2 - z1) / L;
  let from = 0;
  for (const g of [...gates, L + GATE_W / 2]) {
    const to = g - GATE_W / 2;
    if (to - from > 0.2) wall(decks, x1 + ux * from, z1 + uz * from, x1 + ux * to, z1 + uz * to, opts);
    from = g + GATE_W / 2;
  }
}
/** Short wall pieces along an arc, x = cx + cos(a) * r, z = cz + sin(a) * r. */
export function arcWall(decks, cx, cz, r, a0, a1, step, opts) {
  const n = Math.max(1, Math.ceil((Math.abs(a1 - a0) * r) / step));
  for (let i = 0; i < n; i++) {
    const p = a0 + ((a1 - a0) * i) / n, q = a0 + ((a1 - a0) * (i + 1)) / n;
    wall(decks, cx + Math.cos(p) * r, cz + Math.sin(p) * r, cx + Math.cos(q) * r, cz + Math.sin(q) * r, opts);
  }
}

/** Rounds the corners of a polyline (Chaikin). */
export function smoothPath(pts, n = 3) {
  for (let k = 0; k < n; k++) {
    const out = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      out.push([ax * 0.75 + bx * 0.25, az * 0.75 + bz * 0.25], [ax * 0.25 + bx * 0.75, az * 0.25 + bz * 0.75]);
    }
    out.push(pts.at(-1));
    pts = out;
  }
  return pts;
}

/** The course fields every one of these holes leaves at the same value. */
export const DRY = { waterY: null, ponds: [], lakes: [], waters: [], inWater: () => false };

/** Cuts a corner off a lane shape: keeps the side of the line through (x0, z0) that (nx, nz) points away from. */
export const cut = (d, x, z, x0, z0, nx, nz) => Math.max(d, ((x - x0) * nx + (z - z0) * nz) / Math.hypot(nx, nz));

/**
 * Points the aim arrow along a hole with bends in it. Each route is a line of points through the lanes (a shortcut or a
 * side lane is a route of its own); from anywhere, aim at the end of the nearest stretch, or the one after it when
 * the ball is nearly there. A route that ends short of the cup hands over to the cup.
 */
export function routeAim(hole, routes, near = 11) {
  return (x, z) => {
    let best = { d: Infinity };
    for (const pts of routes) for (let i = 0; i < pts.length - 1; i++) {
      const { d } = segDist(x, z, ...pts[i], ...pts[i + 1]);
      if (d < best.d - 0.01) best = { d, pts, i: i + 1 };
    }
    const { pts } = best;
    let { i } = best;
    while (i < pts.length && Math.hypot(pts[i][0] - x, pts[i][1] - z) < near) i++;
    return i < pts.length ? { x: pts[i][0], z: pts[i][1] } : { x: hole.x, z: hole.z };
  };
}
