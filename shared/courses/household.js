// Layout helpers for the toy-scale household holes (Kitchen Counter, Backyard, Kid's Bedroom, Bathroom), where a
// centimetre of the real thing is roughly half a metre of course. In game you look down +z, so +x is on your left.
import { segDist, smoothstep } from '../math.js';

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

// ------------------------------------------------------------------ lanes
// A lane is a list of shapes that together make the playable floor: rectangles, polygons and discs.
export const rect = (x0, x1, z0, z1) => ({ poly: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] });
export const quad = (...poly) => ({ poly });
export const disc = (x, z, r) => ({ disc: { x, z, r } });
const shapeDist = (s, x, z) => (s.disc ? Math.hypot(x - s.disc.x, z - s.disc.z) - s.disc.r : polyDist(x, z, s.poly));
/** Signed distance to the edge of the playable floor: negative inside. */
export const lanesDist = (shapes) => (x, z) => { let d = Infinity; for (const s of shapes) d = Math.min(d, shapeDist(s, x, z)); return d; };

/**
 * The outline of a lane as unbroken stretches [{ a, b, nx, nz }], n pointing away from the floor. Edges where two
 * shapes join are left out, and so is anything for which open(x, z) is true (cart gates, drops).
 */
export function outline(shapes, open = () => false) {
  const out = [], inside = (x, z) => shapes.some((s) => shapeDist(s, x, z) < -1e-3);
  const covered = (x, z, nx, nz) => inside(x + nx * 0.06, z + nz * 0.06) || open(x, z);
  shapes.forEach((s, k) => {
    // Two overlapping shapes can share an edge: the first one keeps it.
    const taken = (x, z) => shapes.some((o, j) => j < k && Math.abs(shapeDist(o, x, z)) < 0.02);
    if (s.disc) {
      const { x, z, r } = s.disc, n = Math.max(16, Math.round((Math.PI * 2 * r) / 4));
      for (let i = 0; i < n; i++) {
        const at = (q) => { const a = (q / n) * Math.PI * 2; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; };
        // Trim the piece where the arc runs into another shape.
        let from = null, to = null;
        for (let j = 0; j < 8; j++) { const q = i + (j + 0.5) / 8, [px, pz] = at(q); if (!covered(px, pz, (px - x) / r, (pz - z) / r)) { from ??= i + j / 8; to = i + (j + 1) / 8; } }
        if (from === null) continue;
        const a = at(from), b = at(to), m = at((from + to) / 2);
        out.push({ a, b, nx: (m[0] - x) / r, nz: (m[1] - z) / r, arc: true });
      }
      return;
    }
    let area = 0;
    s.poly.forEach(([x, z], i) => { const [u, w] = s.poly[(i + 1) % s.poly.length]; area += x * w - u * z; });
    s.poly.forEach(([ax, az], i) => {
      const [bx, bz] = s.poly[(i + 1) % s.poly.length], L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
      const nx = area > 0 ? dz : -dz, nz = area > 0 ? -dx : dx, n = Math.ceil(L * 4), at = (q) => [ax + dx * L * (q / n), az + dz * L * (q / n)];
      let from = -1;
      for (let q = 0; q <= n; q++) {
        const [mx, mz] = at(q + 0.5), free = q < n && !covered(mx, mz, nx, nz) && !taken(mx, mz);
        if (free && from < 0) from = q;
        if (!free && from >= 0) { if (q - from > 1) out.push({ a: at(from), b: at(q), nx, nz }); from = -1; }
      }
    });
  });
  return out;
}

/** Turning a corner: a wall a rolling ball leaves at the angle it came in, with its speed. */
export const BANK = { kind: 'bank', slick: true, bounce: 1.15 };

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
    /**
     * Walls along a lane's outline, standing just outside the floor and following its height.
     * style(x, z, piece) can return deck fields for a piece, or null to leave it out.
     */
    rails(shapes, { heightAt = () => 0, open, h = 2.4, t = 1.6, style = () => ({}), ...extra } = {}) {
      for (const e of outline(shapes, open)) {
        const L = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]);
        const pt = (u) => [e.a[0] + (e.b[0] - e.a[0]) * u, e.a[1] + (e.b[1] - e.a[1]) * u], y = (u) => { const [x, z] = pt(u); return heightAt(x - e.nx * 0.6, z - e.nz * 0.6); };
        // One long wall on level ground, short tilted ones where the floor rises or falls.
        const cuts = [0], n = Math.max(1, Math.round(L / 4)), U = (i) => Math.min(1 - 0.02 / L, Math.max(0.02 / L, i / n));
        for (let i = 1; i < n; i++) { const a = y(U(i - 1)), b = y(U(i)), c = y(U(i + 1)); if (Math.abs(b - a) > 0.02 || Math.abs(c - b) > 0.02) cuts.push(i / n); }
        cuts.push(1);
        for (let i = 1; i < cuts.length; i++) {
          const u0 = cuts[i - 1], u1 = cuts[i], [ax, az] = pt(u0), [bx, bz] = pt(u1), mx = (ax + bx) / 2, mz = (az + bz) / 2;
          const st = style(mx, mz, e);
          if (!st) continue;
          const o = { h, t, kind: 'rail', ...extra, ...st }, ya = y(Math.max(u0, 0.02 / L)), yb = y(Math.min(u1, 1 - 0.02 / L)), len = L * (u1 - u0);
          const { h: H, t: T, ...rest } = o;
          decks.push({ x: mx + e.nx * (T / 2), y: (ya + yb) / 2 + H / 2 - 0.3, z: mz + e.nz * (T / 2), yaw: Math.atan2(bx - ax, bz - az), pitch: -Math.atan2(yb - ya, len), hx: T / 2, hy: H / 2 + 0.3, hz: Math.hypot(len, yb - ya) / 2 + (e.arc ? 0.25 : T / 2), slick: true, bounce: 0.8, ...rest, floor: (ya + yb) / 2 });
        }
      }
    },
    /** A lively board across a corner, `t` thick, standing behind the line from one point to the other. */
    bank(x1, z1, x2, z2, { h = 3, t = 2, ...extra } = {}) { this.wall(x1, z1, x2, z2, { ...BANK, h, t, ...extra }); },
    box(x0, x1, y0, y1, z0, z1, kind = 'solid', extra = {}) {
      decks.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, yaw: 0, pitch: 0, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, kind, ...extra });
    },
    cyl(x, z, r, h, { y = 0, ...extra } = {}) { solids.push({ shape: 'cyl', x, y: y + h / 2, z, r, hh: h / 2, ...extra }); },
    ball(x, y, z, r, extra = {}) { solids.push({ shape: 'ball', x, y, z, r, ...extra }); },
  };
}

/** Speed strips, slides and currents: `ballPush` for a list of { x0, x1, z0, z1, x, z, a, max } rectangles. */
export const strips = (list) => (x, z) => list.find((s) => x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) || null;

/** A shallow funnel round the cup, flat for the last few metres so the ball can drop. */
export const cupDish = (hole, x, z, depth = 0.6, r1 = 13) => -depth * (1 - smoothstep(3.5, r1, Math.hypot(x - hole.x, z - hole.z)));

/** Fields every hole must have, for the ones with no water. */
export const DRY = { waterY: null, ponds: [], lakes: [], waters: [], inWater: () => false };

/** Water fields for a hole with sunken pools. Each body is { box, dist(x, z), level }, dist negative inside. */
export function pools(waters) {
  const at = (x, z) => waters.find((w) => w.dist(x, z) < 0);
  return { waterY: null, ponds: [], lakes: [], waters, waterAt: (x, z) => at(x, z)?.level ?? null, inWater: (x, z) => !!at(x, z) };
}
