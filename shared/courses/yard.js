// What the holes of the Yard world share: the garden fence, sunken water, the rough beyond the lanes and its planting.
import { fbm, smoothstep, mulberry32 } from '../math.js';
import { polyLen } from './household.js';

/**
 * A pool or stream dug into level ground. `edge(x, z)` is the signed distance to the rim (negative inside), the bed falls
 * to `depth` over `bank` metres and the surface stands at `level`. `bed` is the ground, the rest is a course water body.
 */
export function basin(edge, box, { depth, bank, level }) {
  const [minX, maxX, minZ, maxZ] = box;
  return {
    box: { minX, maxX, minZ, maxZ }, level, dist: (x, z) => edge(x, z) + (-level / depth) * bank,
    bed: (x, z) => { const d = edge(x, z); return d < 0 ? -depth * Math.min(1, -d / bank) : 0; },
  };
}

/** Tall walls round the garden, `Y` being its { x0, x1, z0, z1 }. */
export function fence(kit, Y, h = 40) {
  for (const [x0, x1, z0, z1] of [[Y.x0 - 3, Y.x0, Y.z0 - 3, Y.z1 + 3], [Y.x1, Y.x1 + 3, Y.z0 - 3, Y.z1 + 3], [Y.x0 - 3, Y.x1 + 3, Y.z0 - 3, Y.z0], [Y.x0 - 3, Y.x1 + 3, Y.z1, Y.z1 + 3]]) kit.box(x0, x1, -8, h, z0, z1, 'room');
}

/** Gentle lumps in the lawn, level beside the lanes. `out` is the distance from the nearest one. */
export const lawn = (x, z, out, seed, h = 2.4) => (out > 0 ? (fbm(x / 26, z / 26, seed) * h + 0.8) * smoothstep(3, 16, out) : 0);

/**
 * Plants and stones over the rough. `kinds` is a list of [kind, count, min scale, max scale, metres from a lane, spacing]
 * and `clear` a list of { x, z, r } to keep free.
 */
export function planting({ yard: Y, laneDist, heightAt, seed, kinds, clear = [] }) {
  const rng = mulberry32(seed), props = [];
  for (const [kind, n, s0, s1, min, pad] of kinds) {
    for (let i = 0, placed = 0; i < n * 40 && placed < n; i++) {
      const x = Y.x0 + 4 + rng() * (Y.x1 - Y.x0 - 8), z = Y.z0 + 4 + rng() * (Y.z1 - Y.z0 - 8);
      if (laneDist(x, z) < min || clear.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 3) || props.some((p) => Math.hypot(p.x - x, p.z - z) < pad)) continue;
      props.push({ kind, x, z, y: heightAt(x, z) - 0.1, s: s0 + rng() * (s1 - s0), rot: rng() * 6.28, v: Math.floor(rng() * 1000) });
      placed++;
    }
  }
  return props;
}

/** The course fields that follow from a fenced garden and its route. */
export function gardenFields(Y, path) {
  const maskAt = (x, z) => x > Y.x0 && x < Y.x1 && z > Y.z0 && z < Y.z1;
  return { length: Math.round(polyLen(path)), bounds: { minX: Y.x0 - 2, maxX: Y.x1 + 2, minZ: Y.z0 - 2, maxZ: Y.z1 + 2 }, cell: 2, killY: -30, maskAt, terrainMaskAt: maskAt, path };
}
