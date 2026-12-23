// Layout helpers for the toy-scale household holes (Kitchen Counter, Backyard, Kid's Bedroom, Bathroom), where a
// centimetre of the real thing is roughly half a metre of course. In game you look down +z, so +x is on your left.
import { segDist } from '../math.js';

export const polyLen = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
export const clamp01 = (v) => Math.max(0, Math.min(1, v));

/** Signed distance to a closed polygon in the ground plane: negative inside. */
export function polyDist(x, z, poly) {
  let d = Infinity, inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[j];
    d = Math.min(d, segDist(x, z, ax, az, bx, bz).d);
    if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
  }
  return inside ? -d : d;
}
/** Signed distance to an axis-aligned rectangle: negative inside. */
export function rectDist(x, z, x0, x1, z0, z1) {
  const dx = Math.max(x0 - x, x - x1), dz = Math.max(z0 - z, z - z1);
  return dx > 0 || dz > 0 ? Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) : Math.max(dx, dz);
}

/** Rounds the corners of an open line of points. */
export function chaikin(pts, n = 2) {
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

/** An irregular round spill: distance from its wavy edge, negative inside. */
export function blobDist(b, x, z) {
  const a = Math.atan2(z - b.z, x - b.x);
  return Math.hypot(x - b.x, z - b.z) - blobR(b, a);
}
export const blobR = (b, a) => b.r * (1 + 0.13 * Math.sin(a * 3 + b.seed) + 0.08 * Math.sin(a * 5 + b.seed * 2.3));

/**
 * Collects the static colliders of a hole. `decks` are boxes and `solids` are upright cylinders and balls, both
 * read by the simulation. Neither has a colour, so the hole's decor module draws them.
 */
export function solidsKit() {
  const decks = [], solids = [];
  return {
    decks, solids,
    /** A border wall from one point to another. */
    wall(x1, z1, x2, z2, { kind = 'edge', h = 2.4, t = 1.6, y = 0, ...extra } = {}) {
      const len = Math.hypot(x2 - x1, z2 - z1);
      decks.push({ x: (x1 + x2) / 2, y: y + h / 2, z: (z1 + z2) / 2, yaw: Math.atan2(x2 - x1, z2 - z1), pitch: 0, hx: t / 2, hy: h / 2, hz: len / 2 + t / 2, kind, ...extra });
    },
    box(x0, x1, y0, y1, z0, z1, kind = 'solid', extra = {}) {
      decks.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, yaw: 0, pitch: 0, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, kind, ...extra });
    },
    cyl(x, z, r, h, { y = 0, ...extra } = {}) { solids.push({ shape: 'cyl', x, y: y + h / 2, z, r, hh: h / 2, ...extra }); },
    ball(x, y, z, r, extra = {}) { solids.push({ shape: 'ball', x, y, z, r, ...extra }); },
  };
}

/** Fields every hole must have, for the ones with no water. */
export const DRY = { waterY: null, ponds: [], lakes: [], waters: [], inWater: () => false };

/** Water fields for a hole with sunken pools. Each body is { box, dist(x, z), level }, dist negative inside. */
export function pools(waters) {
  const at = (x, z) => waters.find((w) => w.dist(x, z) < 0);
  return { waterY: null, ponds: [], lakes: [], waters, waterAt: (x, z) => at(x, z)?.level ?? null, inWater: (x, z) => !!at(x, z) };
}
