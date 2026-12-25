// Coral Reef: mini golf on the sea bed. Everything is under water, so gravity is weak. Six puzzles:
//   1. Thread the wreck of a galleon, round the cargo in its hold.
//   2. Three giant clams open and shut in turn. Get through one while it yawns.
//   3. The Abyss: hit it hard up the ramp and clear a trench with no bottom, or roll gently left into the ocean current
//      and be carried the long way round.
//   4. A garden of springy anemones that throw the ball about.
//   5. An octopus sweeps its arms across the lane, one after another.
//   6. Turtles swim to and fro over the last lane, and the cup is on top of a sand dollar: too soft rolls back down.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, noise2, lerp, smoothstep, mulberry32, clamp } from '../math.js';
import { rect, disc, alongPath, pathLen, rounded, contourWalls, scatter, post, inGate, cutCorners, onCut } from './wild.js';

const seed = 88;
const W = 9;
const tee = { x: 0, z: 0 };
const WRECK = { z0: 20, z1: 64, hw: 7.2 };
const CLAM_Z = 98;
const RAMP = { z0: 134, z1: 148, top: 3 };
const TRENCH = { z0: 149, z1: 171, x1: 17 }; // open to the right, all the way to the edge of the reef
const GARDEN = { x: 0, z: 200, r: 21 };
const LANE = { x: -84, z: 200 }; // where the octopus lane turns back towards you
const GREEN = { x: LANE.x, z: 92, r: 18 };
const hole = { x: GREEN.x, z: GREEN.z };
const MOUND = { r0: 4, r1: 9.5, top: 1.5 };
const corners = [{ x: LANE.x, z: LANE.z, nx: -1, nz: 1 }];
const CURRENT_W = 8;
const current = rounded([[4, 118], [24, 119], [42, 130], [52, 156], [48, 184], [34, 198], [10, 201]]);
const currentL = pathLen(current);
const bounds = { minX: -150, maxX: 112, minZ: -62, maxZ: 272 };

const trenchDist = (x, z) => Math.max(TRENCH.z0 - z, z - TRENCH.z1, x - TRENCH.x1, -46 - x) + noise2(x / 6, z / 6, seed + 3) * 1.4 * smoothstep(14, 24, Math.abs(x));
const out = (x, z) => cutCorners(Math.min(
  rect(x, z, -11, 11, -20, 16), rect(x, z, -WRECK.hw, WRECK.hw, 10, 70), disc(x, z, 0, 80, 16), rect(x, z, -13.5, 13.5, 80, 118), disc(x, z, 0, 118, 16),
  rect(x, z, -W, W, 118, TRENCH.z0 - 1), rect(x, z, -13, 13, TRENCH.z1 + 1, 196),
  alongPath(x, z, current).d - CURRENT_W, disc(x, z, GARDEN.x, GARDEN.z, GARDEN.r),
  rect(x, z, LANE.x - W, 0, LANE.z - W, LANE.z + W), rect(x, z, LANE.x - W, LANE.x + W, GREEN.z, LANE.z + W), disc(x, z, GREEN.x, GREEN.z, GREEN.r),
), corners, W, x, z);

function heightAt(x, z) {
  const o = out(x, z);
  let h = smoothstep(1.5, 12, o) * (fbm(x / 16, z / 16, seed) * 2.6 + 1.2) + Math.min(34, (Math.max(0, o - 20) / 8) ** 2 * 1.5);
  if (Math.abs(x) < 14 && z > RAMP.z0 && z < TRENCH.z0 + 2) h += RAMP.top * clamp((z - RAMP.z0) / (RAMP.z1 - RAMP.z0), 0, 1) * (1 - smoothstep(9.8, 13, Math.abs(x)));
  // A low lip on the far side, so that a ball knocked back does not trickle in.
  if (Math.abs(x) < 16) h += 0.9 * Math.max(0, 1 - Math.abs(z - TRENCH.z1 - 5) / 3.5);
  h += MOUND.top * (1 - smoothstep(MOUND.r0, MOUND.r1, Math.hypot(x - hole.x, z - hole.z)));
  return lerp(h, -16, smoothstep(0, -2.5, trenchDist(x, z)));
}
function surfaceAt(x, z) {
  if (trenchDist(x, z) < 0) return SURF.DEEPSNOW;
  if (Math.hypot(x - GREEN.x, z - GREEN.z) < GREEN.r) return SURF.GREEN;
  if (Math.abs(x) < 11.5 && z > -20 && z < 7) return SURF.TEE;
  return out(x, z) < 0.8 ? SURF.FAIRWAY : SURF.ROUGH;
}
// The current: carries a rolling ball along the lane and draws it in towards the middle.
function ballPush(x, z) {
  const c = alongPath(x, z, current);
  if (c.d > CURRENT_W - 1 || c.along < 17 || c.along > currentL - 14) return null;
  const dx = c.tx + (c.x - x) * 0.12, dz = c.tz + (c.z - z) * 0.12, l = Math.hypot(dx, dz);
  return { x: dx / l, z: dz / l, a: 34, max: 19 };
}
// Carts drift with it too, gently enough to drive against.
function belt(x, z) {
  const p = ballPush(x, z);
  return p && { x: p.x * 6, z: p.z * 6 };
}
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ && out(x, z) < 58;

const inWreck = (x, z) => Math.abs(x) < 10 && z > WRECK.z0 - 4 && z < WRECK.z1 + 4;
const overTrench = (x, z) => Math.abs(x) < 14 && z > TRENCH.z0 - 4 && z < TRENCH.z1 + 4;
const gates = [{ x: 11, z: 6, r: 2.4 }, { x: -11, z: 6, r: 2.4 }];
const rails = [];
const decks = contourWalls({
  out, bounds, heightAt, rails, skip: (x, z) => overTrench(x, z) || inGate(gates, x, z),
  style: (x, z) => (inWreck(x, z) ? { kind: 'hull', h: 6 } : onCut(corners, W, x, z) >= 0 ? { kind: 'shellbank', h: 4, bounce: 1.3, slick: true } : null),
});

// Giant clams. The top shell swings up and down on a hinge at the back; its front edge is a curtain that shuts the way.
const CLAM_Y = 4.5; // height of the hinge, clear of a ball rolling under it
const CLAMS = [-9, 0, 9].map((x, i) => ({ x, z: CLAM_Z, offset: i / 3 }));
const movers = CLAMS.map((c) => ({
  id: 'clam', x: c.x, y: CLAM_Y, z: c.z + 3.4, axis: { x: 1, y: 0, z: 0 }, swing: 0.52, phase: 0.55, period: 6, offset: c.offset, hold: 1.6,
  boxes: [{ x: 0, y: 0.1, z: -3, hx: 3.4, hy: 0.4, hz: 3 }, { x: 0, y: -2, z: -5.8, hx: 3.3, hy: 2.1, hz: 0.4 }],
}));
// Shells and rocks between the clams, so that the clams are the only way on.
const solids = [];
for (const x of [-13.5, -4.5, 4.5, 13.5]) solids.push({ shape: 'box', x, y: 2, z: CLAM_Z, hx: 0.9, hy: 3, hz: 4, yaw: 0, kind: 'clamrock', friction: 0.2 });

// The octopus sits beside the lane. Three arms sweep over it at ball height.
const OCTO = { x: -44, z: 217, arm: 15 };
for (let i = 0; i < 3; i++) {
  const x = OCTO.x + (i - 1) * 10;
  movers.push({
    id: 'arm', n: i, x, y: 2, z: OCTO.z - 6, axis: { x: 0, y: 1, z: 0 }, swing: 1.15, phase: Math.PI, period: 6.5, offset: i * 0.1, // a wave: go with it and you are through
    boxes: [{ x: 0, y: 0, z: OCTO.arm / 2, hx: 0.9, hy: 1.1, hz: OCTO.arm / 2 }],
  });
}
// Turtles cross the last lane.
for (const [z, off] of [[166, 0], [146, 0.4]]) movers.push({
  id: 'turtle', x: LANE.x - 4.4, y: 1.9, z, slide: { x: 8.8, y: 0, z: 0 }, period: 5.4, offset: off,
  boxes: [{ x: 0, y: 0, z: 0, r: 2.1 }],
});

const ANEMONES = [[-7, 190, 1.6], [6, 192, 1.6], [5, 201, 1.8], [-8, 205, 1.6], [9, 205, 1.6], [1, 213, 1.6], [13, 197, 1.3]];
const posts = ANEMONES.map(([x, z, r], i) => ({ x, z, y: heightAt(x, z), r, h: 3.4, kick: 14, kind: 'anemone', v: i }));

const props = [];
for (const [x, z, r, kind] of [[-3.6, 32, 1.5, 'cargo'], [3.8, 44, 1.5, 'cargo'], [-3.4, 55, 1.4, 'cargo'], [5, 82, 1.5, 'braincoral'], [-60, 196, 1.5, 'braincoral'], [-90, 122, 1.6, 'braincoral'], [-79, 113, 1.5, 'braincoral']]) props.push(post(kind, x, z, heightAt(x, z), r, { high: kind === 'cargo' ? 3.4 : 0 }));
const rng = mulberry32(seed * 101);
const wildOk = (min, max) => (x, z) => { const o = out(x, z); return o > min && o < max && trenchDist(x, z) > 3 && maskAt(x, z) && !inWreck(x * 0.75, z) && Math.hypot(x - OCTO.x, z - OCTO.z) > 15; };
scatter(props, rng, bounds, heightAt, { kind: ['fancoral', 'tubecoral', 'branchcoral', 'tablecoral'], count: 150, pad: 5, s0: 0.9, s1: 2.1, ok: wildOk(3, 34) });
scatter(props, rng, bounds, heightAt, { kind: 'kelp', count: 110, pad: 3.5, s0: 0.8, s1: 1.7, ok: wildOk(7, 50) });
scatter(props, rng, bounds, heightAt, { kind: 'reefrock', count: 34, pad: 7, s0: 1.2, s1: 3, ok: wildOk(6, 50) });

const path = [[0, 0], [0, 200], [LANE.x, LANE.z], [hole.x, hole.z]];
export default {
  id: 'reef', name: 'Coral Reef', par: 6, theme: 'reef', music: 'sky', decor: 'reef',
  describe: 'Low-gravity golf on the sea bed: through a wreck, past snapping clams, over the Abyss or round it on the current, then anemones, an octopus and a pair of turtles.',
  length: Math.round(pathLen(path)), bounds, cell: 2, gravity: 0.6, loft: 0.25, roll: 0.3, aimNear: 24, aimAhead: 26,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) },
  killY: -9, waterY: null, ponds: [], lakes: [], waters: [],
  outOfPlay: (x, z) => out(x, z) > 2.5 && trenchDist(x, z) > 0,
  path, cartPath: [[0, 14], [0, 24], [2.6, 33], [-2.4, 44], [2.6, 55], [0, 66], [0, 78], [0, 90], [0, 104], ...current.filter((p, i) => i > 3 && i % 3 === 0 && i < current.length - 6), [22, 206], [6, 207.5], [-6, 197], [-16, 200], [-76, 200], [LANE.x, 190], [LANE.x, 118], [hole.x, hole.z]],
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, inWater: (x, z) => trenchDist(x, z) < 1.5,
  props, decks, rails, solids, posts, movers, ballPush, belt,
  out, current, trench: TRENCH, trenchDist, ramp: RAMP, wreck: WRECK, clams: CLAMS, octo: OCTO, garden: GARDEN, green: GREEN, mound: MOUND,
  look: {
    sky: ['#5fe0ee', '#1690b8', '#0b4f80'], fog: ['#1583ab', 45, 330], sun: '#d8fff4', sunDir: [0.25, 0.95, 0.2], hemi: ['#b6f6ff', '#2f7f9a', 1.35], sunI: 1.9,
    cliff: '#4b6f8c', clouds: { n: 0, y: [80, 120], color: '#ffffff' }, sea: true,
    surf: { [SURF.ROUGH]: '#cdbb8c', [SURF.FAIRWAY]: '#f3dfa6', [SURF.GREEN]: '#59d69a', [SURF.TEE]: '#ff9e80', [SURF.PATH]: '#f7b267', [SURF.ICE]: '#63c8e8', [SURF.DEEPSNOW]: '#0c2f55', [SURF.ROCK]: '#6f8aa0' },
    flag: '#ff4f7b',
    swatch: 'linear-gradient(#5fe0ee, #1583ab 50%, #f3dfa6 50% 78%, #ff6f91 78%)',
  },
};
