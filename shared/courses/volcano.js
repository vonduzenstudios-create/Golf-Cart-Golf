// Magma Mountain: mini golf up a volcano. The tee lane crosses a river of lava on a narrow stone causeway to a
// landing at the foot of the cone, and the green is down in the crater. Three ways up: smash the ball straight up
// the front chute, nudge it onto the steam vent that throws it over the rim, or play it round the winding ramp.
// Anything that rolls into the lava is gone (back to its last spot, plus a stroke).
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, lerp, smoothstep, mulberry32, clamp } from '../math.js';
import { rect, disc, alongPath, pathLen, rounded, contourWalls, scatter, post, inGate } from './wild.js';

const seed = 77;
const tee = { x: 0, z: 0 };
const CONE = { x: 0, z: 148, floor: 8, rim: 10.6, rCrater: 13, rRim: 17.5, rBase: 45 };
const hole = { x: 4, z: 153 };
const LAVA_Y = -2.2;
const RIVER = { z: 60, w: 8 };
const CAUSEWAY = 6.5; // half width
const PLAZA = { x: 0, z: 88, r: 17 };
const CHUTE = 9;
const RAMP_W = 7;
const ramp = rounded([[-8, 92], [-28, 98], [-42, 114], [-46, 136], [-38, 157], [-18, 160], [-6, 154]]);
const rampL = pathLen(ramp);
const bounds = { minX: -86, maxX: 84, minZ: -58, maxZ: 226 };

// Metres outside the lava river (negative in it). The causeway is dry land.
const lavaDist = (x, z) => Math.max(Math.abs(z - RIVER.z - 3 * Math.sin(x / 9) * smoothstep(8, 20, Math.abs(x))) - RIVER.w, CAUSEWAY - Math.abs(x));
const coneR = (x, z) => Math.hypot(x - CONE.x, z - CONE.z);

function out(x, z) {
  return Math.min(
    rect(x, z, -12, 12, -20, RIVER.z - RIVER.w),
    rect(x, z, -CAUSEWAY, CAUSEWAY, RIVER.z - RIVER.w - 2, RIVER.z + RIVER.w + 4),
    disc(x, z, PLAZA.x, PLAZA.z, PLAZA.r),
    rect(x, z, -CHUTE, CHUTE, PLAZA.z, CONE.z - 12),
    alongPath(x, z, ramp).d - RAMP_W,
    disc(x, z, CONE.x, CONE.z, CONE.rCrater),
  );
}

function coneHeight(r) {
  if (r < CONE.rRim) return CONE.floor + (CONE.rim - CONE.floor) * smoothstep(CONE.rCrater - 1, CONE.rRim, r);
  const t = clamp((r - CONE.rRim) / (CONE.rBase - CONE.rRim), 0, 1);
  return CONE.rim * (1 - t) * (1 - 0.25 * t);
}
function heightAt(x, z) {
  const r = coneR(x, z), o = out(x, z);
  // Lumpy lava fields either side, rising into a ring of black hills.
  let h = coneHeight(r);
  const wild = smoothstep(3, 14, o);
  if (r > CONE.rBase - 6) h += wild * (fbm(x / 13, z / 13, seed) * 1.6 + 0.4) + Math.min(26, (Math.max(0, o - 22) / 8) ** 2 * 2);
  const rp = alongPath(x, z, ramp);
  h = lerp(CONE.floor * smoothstep(8, rampL - 22, rp.along), h, smoothstep(RAMP_W + 1, RAMP_W + 6, rp.d));
  // The crater floor tips gently to the cup, flat for the last few metres.
  if (r < CONE.rRim) h -= 0.6 * (1 - smoothstep(3.6, 11, Math.hypot(x - hole.x, z - hole.z)));
  // The river cuts through everything.
  return lerp(h, -8, smoothstep(0, -2.5, lavaDist(x, z)));
}

const VENT = { x: 10.5, z: 93, r: 3.8, to: { x: -4, z: 144 }, T: 2.5 };
const pads = [VENT];
VENT.y = heightAt(VENT.x, VENT.z);
VENT.to.y = heightAt(VENT.to.x, VENT.to.z);

function surfaceAt(x, z) {
  if (lavaDist(x, z) < 0.6) return SURF.ROCK;
  if (coneR(x, z) < CONE.rCrater + 0.5) return SURF.GREEN;
  if (Math.abs(x) < 12.8 && z > -16 && z < 7) return SURF.TEE;
  if (out(x, z) < 0.8) return z > 104 && Math.abs(x) < CHUTE + 1 ? SURF.PATH : SURF.FAIRWAY;
  if (coneR(x, z) < CONE.rBase - 2) return SURF.BRIDGE; // the slopes of the cone
  return SURF.ROUGH;
}
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ && out(x, z) < 58;

// Walls round everything except the lava's edge, the crater (its rim does the job) and two gates for carts.
const gates = [{ x: 12, z: 20, r: 4 }, { x: -12, z: 20, r: 4 }, { x: 17, z: 88, r: 4 }, { x: -52, z: 136, r: 5 }];
const decks = contourWalls({ out, bounds, heightAt, skip: (x, z) => (z > 49 && z < 72.5) || coneR(x, z) < 24 || inGate(gates, x, z) });

// Basalt columns stand in the tee lane and guard the way off the causeway.
const props = [];
for (const [x, z, r] of [[-5.5, 26, 1.7], [6, 36, 1.7], [-8.5, 44, 1.3], [0, 86, 1.9], [-12, 80, 1.3]]) props.push(post('basalt', x, z, heightAt(x, z), r, { high: 4.4 }));
const rng = mulberry32(seed * 101);
const wildOk = (min, max) => (x, z) => { const o = out(x, z); return o > min && o < max && lavaDist(x, z) > 3 && maskAt(x, z); };
scatter(props, rng, bounds, heightAt, { kind: 'deadtree', count: 26, pad: 9, s0: 0.9, s1: 1.5, ok: wildOk(6, 46) });
scatter(props, rng, bounds, heightAt, { kind: 'rock', count: 46, pad: 5, s0: 0.8, s1: 2.0, ok: wildOk(4, 50) });
scatter(props, rng, bounds, heightAt, { kind: 'palm', count: 10, pad: 10, s0: 1, s1: 1.4, ok: (x, z) => z < 40 && wildOk(5, 40)(x, z) });

export default {
  id: 'volcano', name: 'Magma Mountain', par: 3, theme: 'volcano', music: 'haunted', decor: 'volcano',
  describe: 'Cross the lava on a narrow causeway, then get up the volcano: smash it up the chute, ride the steam vent or take the winding ramp to a green inside the crater.',
  length: 162, bounds, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) },
  killY: LAVA_Y - 1.8, waterY: null, ponds: [], lakes: [], waters: [],
  path: [[0, 0], [0, 72], [3, 88], [0, 104], [0, 140], [hole.x, hole.z]],
  cartPath: [[0, 14], [0, 74], [-6, 90], ...ramp.filter((p, i) => i > 2 && i % 3 === 0), [hole.x - 3, hole.z]],
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, inWater: (x, z) => lavaDist(x, z) < 1.5,
  props, decks, pads, lowG: 0.42,
  cone: CONE, lavaY: LAVA_Y, lavaDist, vent: VENT, ramp,
  look: {
    sky: ['#5a3550', '#d9694a', '#ffc27a'], fog: ['#b0604a', 130, 560], sun: '#ffc48a', sunDir: [-0.45, 0.7, -0.4], hemi: ['#ffc9a0', '#6a3a48', 1.15], sunI: 2.0,
    cliff: '#5c4550', clouds: { n: 20, y: [80, 130], color: '#6e4148' },
    surf: { [SURF.ROUGH]: '#66586a', [SURF.BRIDGE]: '#8a4238', [SURF.FAIRWAY]: '#8d7f9c', [SURF.GREEN]: '#8fcf5c', [SURF.TEE]: '#e58a3c', [SURF.PATH]: '#b0643f', [SURF.ROCK]: '#2f2830' },
    flag: '#ffe14d',
    swatch: 'linear-gradient(#a3432f 40%, #ffb45e 40% 50%, #8d7f9c 50% 80%, #ff5a1c 80%)',
  },
};
