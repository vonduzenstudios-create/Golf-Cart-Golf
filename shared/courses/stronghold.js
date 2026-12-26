// The frame shared by the Castle world's holes after Castle Siege (Royal Garden, Dragon's Hoard, Wizard's Tower,
// Dungeon Escape): a floor plan of walled lanes, with pits to fall into and hints for where to aim.
import { SURF } from '../constants.js';
import { fbm } from '../math.js';
import { PUTT_LOFT, floorPlan, polyLen } from './adventure-kit.js';

export const R = (x0, x1, z0, z1, y = 0) => ({ x0, x1, z0, z1, y });
export const inRect = (x, z, r, pad = 0) => x > r.x0 + pad && x < r.x1 - pad && z > r.z0 + pad && z < r.z1 - pad;
/** Where in its cycle (0..1) something with a period in seconds is at a tick. Scenery uses it too, to stay in step. */
export const phaseAt = (tick, period, offset = 0) => ((tick / 60 / period + offset) % 1 + 1) % 1;

/**
 * The ground of a hole. `rects` are the lanes (see floorPlan), `pits` rectangles on even metres that drop to `pitY`,
 * and `land(x, z, d)` the ground d metres outside the lanes, which reaches out `margin` metres with a rough edge.
 */
export function ground({ rects, pits = [], pitY = -16, land = () => 0, margin = 9, tee, surf }) {
  const plan = floorPlan(rects);
  const inPit = (x, z) => pits.some((p) => inRect(x, z, p));
  const maskAt = (x, z) => plan.dist(x, z) - margin < fbm(x / 8, z / 8, 21) * 1.6;
  function heightAt(x, z) {
    const d = plan.dist(x, z);
    if (d >= 1.6) return land(x, z, d);
    return inPit(x, z) ? pitY : plan.floorAt(x, z);
  }
  function surfaceAt(x, z) {
    if (plan.dist(x, z) > 1) return SURF.ROUGH;
    if (inPit(x, z)) return SURF.ROCK;
    const own = surf?.(x, z);
    if (own !== undefined && own !== null) return own;
    return Math.abs(x - tee.x) < 10 && z > tee.z - 16 && z < tee.z + 6 ? SURF.TEE : SURF.GREEN;
  }
  return { plan, pits, inPit, maskAt, heightAt, surfaceAt };
}

/**
 * Finishes a course. `aims` is a list of [rect, x, z]: a ball inside the first rect that holds it should head for (x, z),
 * and one in none of them for the cup. A ball that ends up outside the walls, or down a pit, is out of play.
 */
export function stronghold({ ground: g, aims, path, hole, pitDepth = 5, ...rest }) {
  const { plan, pits, inPit, maskAt, heightAt, surfaceAt } = g;
  return {
    loft: PUTT_LOFT, cell: 2, killY: -14, waterY: null, waters: [], ponds: [], lakes: [], props: [], lowG: 1, inWater: () => false,
    ...rest,
    path, length: Math.round(polyLen(path)), hole: { ...hole, y: heightAt(hole.x, hole.z) },
    heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, pits, plan,
    outOfPlay: (x, z) => plan.dist(x, z) > 2.5,
    ...(pits.length ? { lost: (x, y, z) => inPit(x, z) && y < plan.floorAt(x, z) - pitDepth } : null),
    aimAt(x, z) {
      const a = aims.find(([r]) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
      return a ? { x: a[1], z: a[2] } : { x: hole.x, z: hole.z };
    },
  };
}
