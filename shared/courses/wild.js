// Building blocks for the wild nature mini golf holes (Volcano, Coral Reef, Crystal Cavern, Dinosaur Valley).
// A hole describes its lanes as a signed distance function `out(x, z)`: metres outside the playable floor,
// negative inside. Forks, islands and round greens all fall out of combining a few simple shapes with min and max,
// and contourWalls() then runs a bumper wall along the outline, whatever its shape.
import { segDist, lerp, smoothstep } from '../math.js';

export const rect = (x, z, x0, x1, z0, z1) => {
  const dx = Math.max(x0 - x, x - x1), dz = Math.max(z0 - z, z - z1);
  return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0);
};
/** A tee box 22 m wide that narrows gently to a lane of half width W, so a straight shot from an outer tee is not stopped by a step in the wall. */
export const teeBox = (x, z, W) => Math.max(Math.abs(x) - lerp(11, W, smoothstep(6, 40, z)), -20 - z, z - 42);
export const disc = (x, z, cx, cz, r) => Math.hypot(x - cx, z - cz) - r;

/** Distance to a polyline, how far along it the nearest point is, that point, and the direction of travel there. */
export function alongPath(x, z, pts) {
  let best = { d: Infinity }, acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const r = segDist(x, z, ax, az, bx, bz), l = Math.hypot(bx - ax, bz - az);
    if (r.d < best.d) best = { d: r.d, along: acc + r.t * l, x: ax + (bx - ax) * r.t, z: az + (bz - az) * r.t, tx: (bx - ax) / l, tz: (bz - az) / l };
    acc += l;
  }
  return best;
}
export const pathLen = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);

/** Rounds the corners of a polyline (Chaikin). The ends stay put. */
export function rounded(pts, n = 3) {
  for (let k = 0; k < n; k++) {
    const next = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      next.push([ax * 0.75 + bx * 0.25, az * 0.75 + bz * 0.25], [ax * 0.25 + bx * 0.75, az * 0.25 + bz * 0.75]);
    }
    next.push(pts.at(-1));
    pts = next;
  }
  return pts;
}

/** The outline out(x, z) = level as polylines (marching squares on a 1 m grid). */
export function contours(out, B, level) {
  const nx = Math.ceil(B.maxX - B.minX), nz = Math.ceil(B.maxZ - B.minZ), W = nx + 1;
  const f = new Float64Array(W * (nz + 1));
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) f[j * W + i] = out(B.minX + i, B.minZ + j) - level || 1e-9;
  // A crossing on a grid edge is keyed by the edge, so neighbouring cells share it.
  const pts = new Map(), links = new Map();
  const cross = (i, j, vert) => {
    const key = (j * W + i) * 2 + vert, a = f[j * W + i], b = vert ? f[(j + 1) * W + i] : f[j * W + i + 1];
    if (a < 0 === b < 0) return -1;
    const t = a / (a - b);
    pts.set(key, vert ? [B.minX + i, B.minZ + j + t] : [B.minX + i + t, B.minZ + j]);
    return key;
  };
  const link = (a, b) => { for (const [p, q] of [[a, b], [b, a]]) (links.get(p) || links.set(p, []).get(p)).push(q); };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const e = [cross(i, j, 0), cross(i + 1, j, 1), cross(i, j + 1, 0), cross(i, j, 1)].filter((k) => k >= 0);
    if (e.length === 2) link(e[0], e[1]);
    else if (e.length === 4) { link(e[0], e[1]); link(e[2], e[3]); }
  }
  const lines = [], seen = new Set();
  // Open ends first, then closed loops.
  const starts = [...links.keys()].sort((a, b) => links.get(a).length - links.get(b).length || a - b);
  for (const s of starts) {
    if (seen.has(s)) continue;
    const line = [];
    for (let k = s; k !== undefined;) { seen.add(k); line.push(pts.get(k)); k = links.get(k).find((q) => !seen.has(q)); }
    if (links.get(s).length === 2) line.push(line[0]);
    lines.push(line);
  }
  return lines;
}

/**
 * Bumper walls along the outline of the lanes, as deck colliders. They follow the ground just inside the lane.
 * skip(x, z) leaves gaps (gates for carts, open edges); style(x, z) can override any deck field per piece.
 * Pass a `rails` array to also get the walls as smooth runs { kind, closed, pts: [[x, top y, z, nx, nz]] } for drawing,
 * where (nx, nz) points away from the lane.
 */
export function contourWalls({ out, bounds, heightAt, h = 2.2, t = 0.45, step = 2.6, skip = () => false, style = () => null, rails = null }) {
  const walls = [];
  let run = null;
  const endRun = () => { if (run && run.pts.length > 1) rails.push(run); run = null; };
  for (const line of contours(out, bounds, t + 0.05)) {
    // Resample by arc length into even pieces.
    const L = pathLen(line), n = Math.round(L / step);
    if (n < 2) continue;
    const at = [];
    let i = 0, acc = 0;
    for (let k = 0; k <= n; k++) {
      const want = (k / n) * L;
      let l;
      while ((l = Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1])), acc + l < want && i < line.length - 2) { acc += l; i++; }
      const u = l ? Math.min(1, (want - acc) / l) : 0;
      at.push([line[i][0] + (line[i + 1][0] - line[i][0]) * u, line[i][1] + (line[i + 1][1] - line[i][1]) * u]);
    }
    const away = (x, z) => {
      const gx = out(x + 0.5, z) - out(x - 0.5, z), gz = out(x, z + 0.5) - out(x, z - 0.5), g = Math.hypot(gx, gz) || 1;
      return [gx / g, gz / g];
    };
    const ground = (x, z) => { const [gx, gz] = away(x, z); return heightAt(x - gx * 1.4, z - gz * 1.4); };
    for (let k = 0; k < n; k++) {
      const [ax, az] = at[k], [bx, bz] = at[k + 1], x = (ax + bx) / 2, z = (az + bz) / 2;
      if (skip(x, z)) { if (rails) endRun(); continue; }
      const st = { h, ...style(x, z) };
      const ya = ground(ax, az), yb = ground(bx, bz), len = Math.hypot(bx - ax, bz - az);
      const { h: high, ...rest } = st;
      walls.push({ kind: 'bumperwall', x, y: (ya + yb) / 2 + high / 2 - 0.3, z, yaw: Math.atan2(bx - ax, bz - az), pitch: -Math.atan2(yb - ya, len), hx: t, hy: high / 2 + 0.3, hz: Math.hypot(len, yb - ya) / 2 + 0.15, bounce: 0.6, friction: 0.3, ...rest });
      if (!rails) continue;
      const w = walls.at(-1);
      if (run && run.kind !== w.kind) endRun();
      if (!run) run = { kind: w.kind, closed: false, high, style: st, pts: [[ax, ya + high, az, ...away(ax, az)]] };
      run.pts.push([bx, yb + high, bz, ...away(bx, bz)]);
      if (k === n - 1 && run.pts.length === n + 1 && Math.hypot(at[0][0] - bx, at[0][1] - bz) < 0.1) run.closed = true;
    }
    if (rails) endRun();
  }
  return walls;
}

/** Scatters props where ok(x, z) allows, spaced `pad` apart. Mutates and returns `props`. */
export function scatter(props, rng, bounds, heightAt, { kind, count, pad, s0, s1, ok, y = 0 }) {
  const kinds = [].concat(kind);
  let placed = 0;
  for (let i = 0; i < count * 40 && placed < count; i++) {
    const x = bounds.minX + rng() * (bounds.maxX - bounds.minX), z = bounds.minZ + rng() * (bounds.maxZ - bounds.minZ);
    if (!ok(x, z) || props.some((p) => Math.hypot(p.x - x, p.z - z) < pad)) continue;
    props.push({ kind: kinds[Math.floor(rng() * kinds.length)], x, z, y: heightAt(x, z) + y, s: s0 + rng() * (s1 - s0), rot: rng() * Math.PI * 2, v: Math.floor(rng() * 1000) });
    placed++;
  }
  return props;
}

/** A round obstacle in play: a cylinder `r` wide, or a ball sunk so that `r * 0.75` is its centre height. */
export function post(kind, x, z, y, r, { high = 0, ...rest } = {}) {
  const solid = high ? { shape: 'cyl', x, y: y + high / 2 - 0.5, z, r, hh: high / 2 + 0.5 } : { shape: 'ball', x, y: y + r * 0.75, z, r };
  return { kind, x, z, y, s: 1, r, high, rot: 0, v: 0, solid, ...rest };
}

/**
 * Cuts the outside of a right-angled corner off at 45 degrees. c = { x, z, nx, nz }: where the centre lines cross and
 * which way the corner points. The cut stands one ball radius back from the centre lines, so a ball played down the
 * middle of one lane banks off it and comes out down the middle of the next.
 */
export const cutDist = (c, x, z) => ((x - c.x) * c.nx + (z - c.z) * c.nz) * Math.SQRT1_2 - 1.8;
export function cutCorners(d, corners, W, x, z) {
  for (const c of corners) {
    const near = Math.max(Math.abs(x - c.x), Math.abs(z - c.z));
    // Fades out beyond the corner, so the ground there has no step in it.
    if (near < W + 12) d = Math.max(d, cutDist(c, x, z) * Math.min(1, (W + 12 - near) / 9));
  }
  return d;
}
/** Which corner's cut the wall at (x, z) belongs to, or -1. */
export const onCut = (corners, W, x, z) => corners.findIndex((c) => Math.abs(x - c.x) < W + 2 && Math.abs(z - c.z) < W + 2 && Math.abs(cutDist(c, x, z) - 0.5) < 0.35);

/** Is (x, z) inside any gate { x, z, r }? */
export const inGate = (gates, x, z) => gates.some((g) => Math.hypot(g.x - x, g.z - z) < g.r);
