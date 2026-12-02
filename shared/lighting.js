// Day or night for a round. Purely visual: the physics never reads this, so carts and balls behave the same
// either way. The host picks it in the lobby and the server sends it with each hole so every player matches.
import { pointAlong } from './math.js';
import { waterLevel } from './weather.js';

export const LIGHTING_CHOICES = ['day', 'night'];
export const LIGHTING_NAMES = { day: 'Day', night: 'Night' };
export const cleanLighting = (v) => (LIGHTING_CHOICES.includes(v) ? v : 'day');
export const isNight = (v) => cleanLighting(v) === 'night';

/**
 * Lamp posts along a hole's cart path, for night play: [{ x, y, z }] in the order they fall along the route.
 * A lamp stands beside the path, on the side that is still course and dry. Courses without a path get none.
 */
export function lampSpots(course, { every = 60, offset = 7, max = 12 } = {}) {
  const pts = course.path;
  if (!pts || pts.length < 2) return [];
  let L = 0;
  for (let i = 0; i < pts.length - 1; i++) L += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
  const spots = [];
  for (let d = every / 2; d < L && spots.length < max; d += every) {
    const p = pointAlong(pts, d), a = pointAlong(pts, Math.max(0, d - 1)), b = pointAlong(pts, Math.min(L, d + 1));
    let tx = b.x - a.x, tz = b.z - a.z;
    const tl = Math.hypot(tx, tz) || 1;
    tx /= tl; tz /= tl;
    for (const side of [1, -1]) {
      const x = p.x - tz * offset * side, z = p.z + tx * offset * side;
      if (course.maskAt && !course.maskAt(x, z)) continue;
      if (waterLevel(course, x, z) !== null) continue;
      spots.push({ x, y: course.heightAt(x, z), z });
      break;
    }
  }
  return spots;
}
