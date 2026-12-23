// Coral Reef: mini golf on the sea bed. Everything is under water, so gravity is weak and balls hang in the
// current. Past a slowly turning starfish the hole forks: straight on, a ramp throws a brave shot over the Abyss
// (a trench with no bottom); to the left, an ocean current carries a gentle one all the way round to the green.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, noise2, lerp, smoothstep, mulberry32, clamp } from '../math.js';
import { rect, disc, alongPath, pathLen, rounded, contourWalls, scatter, post, inGate } from './wild.js';

const seed = 88;
const tee = { x: 0, z: 0 };
const GREEN = { x: 0, z: 134, r: 18 };
const hole = { x: -8, z: 139 }; // off to one side, so the big leap alone does not find it
const TRENCH = { z0: 63, z1: 82, x1: 15 }; // open to the right, all the way to the edge of the reef
const KICKER = { z0: 46, z1: 61, top: 3.2 };
const CURRENT_W = 8;
const current = rounded([[4, 34], [22, 37], [38, 50], [45, 73], [39, 98], [21, 112], [5, 117]]);
const currentL = pathLen(current);
const bounds = { minX: -82, maxX: 98, minZ: -62, maxZ: 206 };

const trenchDist = (x, z) => Math.max(TRENCH.z0 - z, z - TRENCH.z1, x - TRENCH.x1) + noise2(x / 6, z / 6, seed + 3) * 1.4 * smoothstep(14, 24, Math.abs(x));
function out(x, z) {
  return Math.min(
    rect(x, z, -12, 12, -20, TRENCH.z0 - 1),
    rect(x, z, -13, 13, TRENCH.z1 + 1, 124),
    alongPath(x, z, current).d - CURRENT_W,
    disc(x, z, GREEN.x, GREEN.z, GREEN.r),
  );
}
function heightAt(x, z) {
  const o = out(x, z);
  const wild = smoothstep(2, 12, o);
  let h = wild * (fbm(x / 16, z / 16, seed) * 2.4 + 0.8) + Math.min(30, (Math.max(0, o - 16) / 8) ** 2 * 1.6);
  h += KICKER.top * clamp((z - KICKER.z0) / (KICKER.z1 - KICKER.z0), 0, 1) * (z < TRENCH.z0 + 2 ? 1 : 0) * (1 - smoothstep(12, 14.5, Math.abs(x)));
  h -= 0.6 * (1 - smoothstep(3.6, 9, Math.hypot(x - hole.x, z - hole.z)));
  return lerp(h, -16, smoothstep(0, -2.5, trenchDist(x, z)));
}
function surfaceAt(x, z) {
  if (trenchDist(x, z) < 0) return SURF.DEEPSNOW;
  if (Math.hypot(x - GREEN.x, z - GREEN.z) < GREEN.r) return SURF.GREEN;
  if (Math.abs(x) < 12.8 && z > -16 && z < 7) return SURF.TEE;
  if (out(x, z) < 0.8) return ballPush(x, z, 0.8) ? SURF.ICE : Math.abs(x) < 12 && z > KICKER.z0 && z < TRENCH.z0 ? SURF.PATH : SURF.FAIRWAY;
  return SURF.ROUGH;
}
// The current: carries a rolling ball along the lane and draws it in towards the middle.
function ballPush(x, z, margin = -1) {
  const c = alongPath(x, z, current);
  if (c.d > CURRENT_W + margin || c.along < 17 || c.along > currentL - 8) return null;
  const dx = c.tx + (c.x - x) * 0.12, dz = c.tz + (c.z - z) * 0.12, l = Math.hypot(dx, dz);
  return { x: dx / l, z: dz / l, a: 34, max: 19 };
}
// Carts drift with it too, gently enough to drive against.
function belt(x, z) {
  const p = ballPush(x, z);
  return p && { x: p.x * 6, z: p.z * 6 };
}
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ && out(x, z) < 56;

const gates = [{ x: -12, z: 14, r: 4 }, { x: 12, z: 6, r: 4 }, { x: 53, z: 73, r: 4 }, { x: -13, z: 104, r: 4 }];
const decks = contourWalls({ out, bounds, heightAt, skip: (x, z) => (Math.abs(x) < 13.6 && z > 58 && z < 87) || inGate(gates, x, z) });

// The starfish turnstile: five fat arms sweeping round at ball height.
const STAR = { x: 0, z: 25, len: 6.4, arms: 5 };
const movers = [{
  id: 'starfish', x: STAR.x, y: 1.3, z: STAR.z, axis: { x: 0, y: 1, z: 0 }, spin: 0.75, phase: 0,
  boxes: Array.from({ length: STAR.arms }, (_, k) => {
    const a = (k / STAR.arms) * Math.PI * 2;
    return { x: Math.sin(a) * STAR.len / 2, y: 0, z: Math.cos(a) * STAR.len / 2, hx: 0.8, hy: 1.1, hz: STAR.len / 2, q: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) } };
  }),
}];

const props = [];
for (const [x, z, r] of [[-6, 97, 2.2], [6.5, 104, 2], [-7, 126, 1.5], [9.5, 141, 1.6]]) props.push(post('braincoral', x, z, heightAt(x, z), r));
const rng = mulberry32(seed * 101);
const wildOk = (min, max) => (x, z) => { const o = out(x, z); return o > min && o < max && trenchDist(x, z) > 3 && maskAt(x, z); };
scatter(props, rng, bounds, heightAt, { kind: ['fancoral', 'tubecoral', 'branchcoral'], count: 110, pad: 4, s0: 0.8, s1: 2, ok: wildOk(2.5, 40) });
scatter(props, rng, bounds, heightAt, { kind: 'kelp', count: 90, pad: 3, s0: 0.8, s1: 1.7, ok: wildOk(6, 50) });
scatter(props, rng, bounds, heightAt, { kind: 'rock', count: 26, pad: 6, s0: 0.8, s1: 2, ok: wildOk(5, 50) });
scatter(props, rng, bounds, heightAt, { kind: 'clam', count: 8, pad: 12, s0: 1, s1: 1.6, ok: wildOk(3.5, 14) });

export default {
  id: 'reef', name: 'Coral Reef', par: 3, theme: 'reef', music: 'sky', decor: 'reef',
  describe: 'Low-gravity golf on the sea bed. Leap the bottomless trench off the ramp, or roll into the ocean current and let it sweep your ball round to the green.',
  length: 139, bounds, cell: 2, gravity: 0.6,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) },
  killY: -9, waterY: null, ponds: [], lakes: [], waters: [],
  path: [[0, 0], [0, 124], [hole.x, hole.z]],
  cartPath: [[9.8, 12], [9.8, 30], ...current.filter((p, i) => i > 6 && i % 3 === 0), [2, 124], [hole.x + 3, hole.z - 3]],
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, inWater: (x, z) => trenchDist(x, z) < 1.5,
  props, decks, movers, ballPush, belt, star: STAR, current, trench: TRENCH,
  look: {
    sky: ['#5fe0ee', '#1690b8', '#0b4f80'], fog: ['#1583ab', 35, 290], sun: '#d8fff4', sunDir: [0.25, 0.95, 0.2], hemi: ['#b6f6ff', '#2f7f9a', 1.35], sunI: 1.9,
    cliff: '#4b6f8c', clouds: { n: 0, y: [80, 120], color: '#ffffff' }, sea: true,
    surf: { [SURF.ROUGH]: '#cdbb8c', [SURF.FAIRWAY]: '#f3dfa6', [SURF.GREEN]: '#59d69a', [SURF.TEE]: '#ff9e80', [SURF.PATH]: '#f7b267', [SURF.ICE]: '#63c8e8', [SURF.DEEPSNOW]: '#0c2f55', [SURF.ROCK]: '#6f8aa0' },
    flag: '#ff4f7b',
    swatch: 'linear-gradient(#5fe0ee, #1583ab 50%, #f3dfa6 50% 78%, #ff6f91 78%)',
  },
};
