// Small helpers for hand-built mini golf holes: box colliders (decks) for walls and blocks, a cup funnel, lengths.
import { smoothstep } from '../math.js';

export const polyLen = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);

/** Shallow funnel round a cup, flat for the last few metres so the ball can drop. */
export const funnel = (hole, x, z, depth = 0.6, r1 = 13) => -depth * (1 - smoothstep(3.5, r1, Math.hypot(x - hole.x, z - hole.z)));

/** Wall options for a lively board that turns a ball round a corner without killing its speed. */
export const BANK = { kind: 'bank', bounce: 1.6, friction: 0 };

/** Collects decks. Kinds other than deck/rail/bumper are invisible until the hole's decor module draws them. */
export function boxKit() {
  const decks = [];
  /** A wall from one ground point to another. y0 and y1 are the floor heights at its ends; gaps are [from, to] metres along it. */
  function wall(x1, z1, x2, z2, { kind = 'wall', h = 2.4, t = 0.9, y0 = 0, y1 = y0, gaps = [], ...extra } = {}) {
    const L = Math.hypot(x2 - x1, z2 - z1), dx = (x2 - x1) / L, dz = (z2 - z1) / L;
    let a = -t / 2;
    for (const [g0, g1] of [...gaps, [L + t / 2, 0]]) {
      if (g0 > a + 0.2) {
        const m = (a + g0) / 2, slope = (y1 - y0) / L;
        decks.push({ x: x1 + dx * m, y: y0 + slope * m + h / 2 - 0.2, z: z1 + dz * m, yaw: Math.atan2(dx, dz), pitch: -Math.atan(slope), hx: t / 2, hy: h / 2 + 0.2, hz: ((g0 - a) / 2) * Math.hypot(1, slope), kind, ...extra });
      }
      a = g1;
    }
  }
  /** A ring of wall pieces round a point; skip(angle) leaves openings. Angle 0 is +x, a quarter turn is +z. */
  function ring(cx, cz, r, { n = 48, y = 0, skip = () => false, ...o } = {}) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2;
      if (skip((a + b) / 2)) continue;
      wall(cx + Math.cos(a) * r, cz + Math.sin(a) * r, cx + Math.cos(b) * r, cz + Math.sin(b) * r, { t: 0.7, y0: y, ...o });
    }
  }
  const box = (x, y, z, hx, hy, hz, kind = 'block', yaw = 0, extra = {}) => decks.push({ x, y, z, hx, hy, hz, yaw, pitch: 0, kind, ...extra });
  /** A round post (an octagon of boxes) standing on y. */
  function post(x, z, r, h, kind = 'post', y = 0) {
    for (let i = 0; i < 4; i++) box(x, y + h / 2, z, r * 0.96, h / 2, r * 0.4, kind, (i * Math.PI) / 4, { bounce: 0.6 });
  }
  return { decks, wall, ring, box, post };
}
