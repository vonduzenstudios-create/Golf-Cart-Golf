// What the Deep Sea holes have in common: weak gravity, a sandy sea bed that rises away from the lanes, and the light.
import { SURF } from '../constants.js';
import { fbm, smoothstep, mulberry32 } from '../math.js';
import { scatter } from './wild.js';

/** Rules shared by every hole under water. */
export const UNDERWATER = { sheltered: true, cell: 2, gravity: 0.6, loft: 0.25, roll: 0.3, aimNear: 24, aimAhead: 26, waterY: null, ponds: [], lakes: [], waters: [] };

/** Height of the sea bed `o` metres outside the lane: flat beside the wall, then dunes, then the side of the basin. */
export const seaBed = (x, z, o, seed, rim = 34) => smoothstep(1.5, 12, o) * (fbm(x / 16, z / 16, seed) * 2.6 + 1.2) + Math.min(rim, (Math.max(0, o - 20) / 8) ** 2 * 1.5);

/** Plants scenery outside the lanes. list: [[kinds, count, pad, s0, s1, nearest, farthest], ...]; ok(x, z) can rule places out. */
export function plant(props, seed, { bounds, heightAt, out, maskAt }, ok, list) {
  const rng = mulberry32(seed * 101);
  for (const [kind, count, pad, s0, s1, min, max] of list) {
    scatter(props, rng, bounds, heightAt, { kind, count, pad, s0, s1, ok: (x, z) => { const o = out(x, z); return o > min && o < max && maskAt(x, z) && ok(x, z); } });
  }
  return props;
}

/** The light under water. Each hole passes its own colours over these. */
export const oceanLook = ({ surf = {}, ...own }) => ({
  sky: ['#5fe0ee', '#1690b8', '#0b4f80'], fog: ['#1583ab', 45, 330], sun: '#d8fff4', sunDir: [0.25, 0.95, 0.2], hemi: ['#b6f6ff', '#2f7f9a', 1.35], sunI: 1.9,
  cliff: '#4b6f8c', clouds: { n: 0, y: [80, 120], color: '#ffffff' }, sea: true, aurora: false, flag: '#ff4f7b',
  surf: { [SURF.ROUGH]: '#cdbb8c', [SURF.FAIRWAY]: '#f3dfa6', [SURF.GREEN]: '#59d69a', [SURF.TEE]: '#ff9e80', [SURF.ROCK]: '#6f8aa0', [SURF.DEEPSNOW]: '#0c2f55', ...surf },
  ...own,
});
