// Track kit for the big sci-fi and city mini golf holes (Robot Factory, Mad Science Lab, Rooftop City, Moon Base).
// A hole is a list of areas: rectangles { x0, x1, z0, z1 } or discs { cx, cz, r }, each with a floor height `y` (a
// number or a function) and a `surf`. Areas that touch or overlap join up into one lane; everything else is empty
// air. The kit works out the ground, runs walls (and see-through fences where asked) round the outside, and has the moving
// gates. Keep rectangle edges on odd metres: the 2 m terrain grid then cuts them cleanly.
import { clamp } from '../math.js';

export const RECT = (x0, x1, z0, z1, o = {}) => ({ x0, x1, z0, z1, ...o });
export const DISC = (cx, cz, r, o = {}) => ({ cx, cz, r, ...o });
export const inside = (a, x, z) => (a.r ? Math.hypot(x - a.cx, z - a.cz) < a.r : x > a.x0 && x < a.x1 && z > a.z0 && z < a.z1);
/** Metres from the nearest point of an area; 0 inside. */
export const away = (a, x, z) => (a.r ? Math.max(0, Math.hypot(x - a.cx, z - a.cz) - a.r) : Math.hypot(Math.max(a.x0 - x, 0, x - a.x1), Math.max(a.z0 - z, 0, z - a.z1)));
/** A floor that slopes evenly from y0 at a to y1 at b along 'x' or 'z', and is level beyond. */
export const slope = (axis, a, b, y0, y1) => (x, z) => y0 + (y1 - y0) * clamp(((axis === 'x' ? x : z) - a) / (b - a), 0, 1);

/** Ground functions for a list of areas. Where areas overlap the first one wins. `pits` are holes in the floor. */
export function ground(areas, pits = []) {
  const at = (x, z) => areas.find((a) => inside(a, x, z));
  const yOf = (a, x, z) => (typeof a.y === 'function' ? a.y(x, z) : a.y || 0);
  const near = (x, z) => {
    let best = areas[0], d = Infinity;
    for (const a of areas) { const k = away(a, x, z); if (k < d) { d = k; best = a; } }
    return best;
  };
  const heightAt = (x, z) => {
    const a = at(x, z);
    if (a) return yOf(a, x, z);
    const n = near(x, z);
    if (n.r) { const l = Math.hypot(x - n.cx, z - n.cz) || 1, k = Math.min(1, (n.r - 0.01) / l); return yOf(n, n.cx + (x - n.cx) * k, n.cz + (z - n.cz) * k); }
    return yOf(n, clamp(x, n.x0 + 0.01, n.x1 - 0.01), clamp(z, n.z0 + 0.01, n.z1 - 0.01));
  };
  const maskAt = (x, z) => !!at(x, z) && !pits.some((p) => inside(p, x, z));
  return { at, heightAt, maskAt };
}

/**
 * Walls round the outside of the areas, added to `decks`, with a fence up to `fence` metres above them. `open` is a list of discs
 * { x, z, r } with no wall at all. An area can
 * set `edge` to override any deck field of its walls (`edge: null` leaves it bare) and `fence` for its own fence height.
 */
export function outline(areas, heightAt, decks, { h = 2.4, t = 0.9, fence = 0, open = [], kind = 'wall', ...rest } = {}) {
  const EPS = 0.06, STEP = 0.5;
  const piece = (a, p, q) => {
    // Split where the floor is not a straight line from one end to the other.
    const [x1, z1] = p, [x2, z2] = q, mx = (x1 + x2) / 2, mz = (z1 + z2) / 2, L = Math.hypot(x2 - x1, z2 - z1);
    const y = (x, z) => heightAt(x + a.nx, z + a.nz);
    const y1 = y(x1, z1), y2 = y(x2, z2);
    let bend = 0;
    for (const k of [0.25, 0.5, 0.75]) bend = Math.max(bend, Math.abs(y(x1 + (x2 - x1) * k, z1 + (z2 - z1) * k) - (y1 + (y2 - y1) * k)));
    if (bend > 0.08 && L > 1.5) { piece(a, p, [mx, mz]); piece(a, [mx, mz], q); return; }
    const e = { kind, ...rest, ...a.edge }, high = a.edge?.h ?? h, cy = (y1 + y2) / 2, len = Math.hypot(L, y2 - y1) / 2 + t * 0.45;
    const at = { yaw: Math.atan2(x2 - x1, z2 - z1), pitch: -Math.atan2(y2 - y1, L), hz: len };
    decks.push({ x: mx, y: cy + high / 2 - 0.3, z: mz, hx: t / 2, hy: high / 2 + 0.3, ...at, ...e, h: undefined });
    const f = a.fence ?? fence;
    if (f > high) decks.push({ x: mx, y: cy + (high + f) / 2, z: mz, hx: 0.15, hy: (f - high) / 2, ...at, kind: 'fence', bounce: 0.35, friction: 0.1 });
  };
  const bare = (x, z) => open.some((o) => Math.hypot(o.x - x, o.z - z) < o.r);
  for (const a of areas) {
    if (a.edge === null) continue;
    const runs = [];
    const run = (n, pt, nrm, joined) => {
      let from = null;
      for (let i = 0; i <= n; i++) {
        const [x, z] = pt(i < n ? i + 0.5 : n), [ox, oz] = nrm(i + 0.5);
        const wall = i < n && !bare(x, z) && !areas.some((b) => b !== a && inside(b, x + ox * EPS, z + oz * EPS));
        if (wall && from === null) from = i;
        if (!wall && from !== null) { runs.push([from, i, pt, nrm, joined]); from = null; }
      }
    };
    const T = t / 2;
    if (a.r) {
      const n = Math.max(24, Math.round((a.r * Math.PI * 2) / 0.5)), R = a.r - T;
      const ang = (i) => (i / n) * Math.PI * 2;
      run(n, (i) => [a.cx + Math.cos(ang(i)) * a.r, a.cz + Math.sin(ang(i)) * a.r], (i) => [Math.cos(ang(i)), Math.sin(ang(i))]);
      for (const [f, to] of runs) {
        const k = Math.max(1, Math.round((to - f) / 5));
        for (let j = 0; j < k; j++) {
          const u = ang(f + ((to - f) * j) / k), v = ang(f + ((to - f) * (j + 1)) / k), m = (u + v) / 2;
          piece({ ...a, nx: -Math.cos(m) * 1.2, nz: -Math.sin(m) * 1.2 }, [a.cx + Math.cos(u) * R, a.cz + Math.sin(u) * R], [a.cx + Math.cos(v) * R, a.cz + Math.sin(v) * R]);
        }
      }
      continue;
    }
    for (const [axis, c, s] of [['x', a.x0, -1], ['x', a.x1, 1], ['z', a.z0, -1], ['z', a.z1, 1]]) {
      const lo = axis === 'x' ? a.z0 : a.x0, hi = axis === 'x' ? a.z1 : a.x1, n = Math.round((hi - lo) / STEP);
      runs.length = 0;
      const pt = (i, inset = 0) => (axis === 'x' ? [c - s * inset, lo + i * STEP] : [lo + i * STEP, c - s * inset]);
      run(n, (i) => pt(i), () => (axis === 'x' ? [s, 0] : [0, s]));
      for (const [f, to] of runs) piece({ ...a, nx: axis === 'x' ? -s * 1.2 : 0, nz: axis === 'z' ? -s * 1.2 : 0 }, pt(f, T), pt(to, T));
    }
  }
  return decks;
}

/** Gaps this wide let a cart (1.25 m) through but never a ball (3.6 m). */
export const CART_GAP = 3;

/**
 * A wall across a lane that slides from side to side with a window in it: time and place the shot. It runs along `axis`
 * from a to b at the cross position c, on a floor at y, and the window `gap` metres wide travels `travel` either way.
 */
export function windowGate(id, { axis = 'x', a, b, c, y = 0, gap = 7, travel = 7, period = 6, offset = 0, h = 4.2, t = 0.5, part = 'window' }) {
  const mid = (a + b) / 2, half = (b - a) / 2, len = half - gap / 2 + travel, along = axis === 'x';
  const boxes = [-1, 1].map((s) => { const k = s * (gap / 2 + len / 2); return { x: along ? k : 0, y: 0, z: along ? 0 : k, hx: along ? len / 2 : t, hy: h / 2, hz: along ? t : len / 2 }; });
  return { id, part, axis2: axis, gap, travel, half, h, t, x: along ? mid - travel : c, y: y + h / 2 + 0.12, z: along ? c : mid - travel, slide: { x: along ? travel * 2 : 0, y: 0, z: along ? 0 : travel * 2 }, period, offset, boxes };
}

/** The fields every hole without water or props leaves at the same value. */
export const PLAIN = { waterY: null, waters: [], ponds: [], lakes: [], inWater: () => false, props: [], cell: 2 };
/** Course bounds that hold every area with a margin, snapped to even metres. */
export function boundsOf(areas, pad = 4) {
  const lo = (v) => Math.floor((v - pad) / 2) * 2, hi = (v) => Math.ceil((v + pad) / 2) * 2;
  return {
    minX: lo(Math.min(...areas.map((a) => (a.r ? a.cx - a.r : a.x0)))), maxX: hi(Math.max(...areas.map((a) => (a.r ? a.cx + a.r : a.x1)))),
    minZ: lo(Math.min(...areas.map((a) => (a.r ? a.cz - a.r : a.z0)))), maxZ: hi(Math.max(...areas.map((a) => (a.r ? a.cz + a.r : a.z1)))),
  };
}

/** An aimAt(x, z) for a course: the first [area, target] whose area holds the ball gives the arrow's target. */
export const aimer = (list, hole) => (x, z) => { const hit = list.find(([a]) => inside(a, x, z)); return hit ? { x: hit[1][0], z: hit[1][1] } : { x: hole.x, z: hole.z }; };
