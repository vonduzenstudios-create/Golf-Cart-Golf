// Small building blocks shared by the hand-built adventure mini golf holes (Castle Siege, Pharaoh's Tomb, Wild West
// Mine, Ninja Dojo). Everything here only makes plain collider data; the matching decor modules draw it.
import { smoothstep } from '../math.js';

/** `loft` for these holes: a low, putter-like shot, so walls, ramps and moving parts have to be played. */
export const PUTT_LOFT = 0.35;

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

/**
 * A floor plan made of overlapping rectangles { x0, x1, z0, z1, y }, where y is the floor height or a function (x, z).
 * Put edges on odd metres (the terrain grid is even) and leave 4 m between neighbouring lanes.
 */
export function floorPlan(rects) {
  const near = (x, z) => {
    let best = null, d = Infinity;
    for (const r of rects) { const k = rectDist(x, z, r); if (k < d) { d = k; best = r; if (!k) break; } }
    return { r: best, d };
  };
  const floor = (r, x, z) => (typeof r.y === 'function' ? r.y(Math.min(r.x1, Math.max(r.x0, x)), Math.min(r.z1, Math.max(r.z0, z))) : r.y || 0);
  const inside = (x, z) => rects.some((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
  /** The outline as straight edges { x0, z0, x1, z1, nx, nz }, normals pointing out. c0 / c1 mark outer corners. */
  function edges() {
    const xs = [...new Set(rects.flatMap((r) => [r.x0, r.x1]))].sort((a, b) => a - b), zs = [...new Set(rects.flatMap((r) => [r.z0, r.z1]))].sort((a, b) => a - b);
    const out = [];
    const scan = (lines, steps, vert) => {
      for (const c of lines) for (const n of [-1, 1]) {
        let run = null;
        for (let i = 0; i < steps.length - 1; i++) {
          const m = (steps[i] + steps[i + 1]) / 2;
          const at = (off) => (vert ? inside(c + off, m) : inside(m, c + off));
          const edge = at(-n * 0.5) && !at(n * 0.5);
          if (edge && run) run.b = steps[i + 1]; else if (edge) run = { a: steps[i], b: steps[i + 1] };
          if (run && (!edge || i === steps.length - 2)) {
            const on = (t) => (vert ? inside(c - n * 0.5, t) : inside(t, c - n * 0.5));
            const e = { nx: vert ? n : 0, nz: vert ? 0 : n, c0: !on(run.a - 0.5), c1: !on(run.b + 0.5) };
            out.push(vert ? { ...e, x0: c, x1: c, z0: run.a, z1: run.b } : { ...e, x0: run.a, x1: run.b, z0: c, z1: c });
            run = null;
          }
        }
      }
    };
    scan(xs, zs, true); scan(zs, xs, false);
    return out;
  }
  return { rects, near, inside, edges, floorAt: (x, z) => { const { r } = near(x, z); return floor(r, x, z); }, dist: (x, z) => near(x, z).d };
}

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
  /**
   * Walls along the outline of a floor plan, on the outside of it. Their tops slope inwards, so no ball comes to rest
   * up there. style(edge) gives { h, t, kind } or null for an open edge. Returns the walls for the decor to draw.
   */
  function planWalls(plan, style, { bounce = 0.75, friction = 0.15 } = {}) {
    const walls = [];
    for (const e of plan.edges()) {
      const st = style(e);
      if (!st) continue;
      const { h = 4, t = 2, kind = 'wall', foot = 2.5, cap = t } = st;
      const L = Math.hypot(e.x1 - e.x0, e.z1 - e.z0), dx = (e.x1 - e.x0) / L, dz = (e.z1 - e.z0) / L;
      const ya = [0, 0.25, 0.5, 0.75, 1].map((k) => plan.floorAt(e.x0 + (e.x1 - e.x0) * k - e.nx * 0.5, e.z0 + (e.z1 - e.z0) * k - e.nz * 0.5));
      const y0 = Math.min(...ya) - foot, y1 = Math.max(...ya) + h, a = e.c0 ? -t : 0, b = L + (e.c1 ? t : 0);
      const pts = [];
      for (const s of [a, b]) for (const [o, y] of [[0, y0], [t, y0], [t, y1 + cap], [0, y1]]) pts.push([e.x0 + dx * s + e.nx * o, y, e.z0 + dz * s + e.nz * o]);
      hull(pts, kind, { hx: 0, hz: 0, bounce, friction });
      walls.push({ ...e, dx, dz, a, b, L, t, h, y0, y1, cap, kind });
    }
    return walls;
  }
  /** Fills a square outer corner (x, z) with a lively 45 degree bank. (ix, iz) points into the lane. */
  function bank(x, z, ix, iz, cut, y, h, kind = 'bank', extra = {}) {
    const pts = [];
    for (const [px, pz, top] of [[x, z, h + cut * 0.5], [x + ix * cut, z, h], [x, z + iz * cut, h]]) pts.push([px, y - 1, pz], [px, y + top, pz]);
    hull(pts, kind, { hx: 0, hz: 0, bounce: 1.3, friction: 0, bank: { x, z, ix, iz, cut, y, h }, ...extra });
  }
  return { decks, solids, box, wall, plank, post, hull, planWalls, bank };
}
