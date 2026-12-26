// Belly of the Whale: in at the mouth, out at the other end. Six puzzles:
//   1. Hop the chin with enough pace, between the teeth.
//   2. The tongue is humped: stay on top of it or slide off to the side, and mind the swinging tonsil at the throat.
//   3. The stomach: a narrow plank over the acid with a barrel bobbing across it, or the long way round the rim.
//   4. The beating heart throws the ball back. Behind it, a blowhole shoots a ball right out of the whale.
//   5. Or squeeze round the bends of the gut.
//   6. The tail slaps the lane outside, and a calf swims about in front of the green.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { lerp, smoothstep } from '../math.js';
import { rect, disc, alongPath, pathLen, rounded, contourWalls, post, inGate, cutCorners, onCut } from './wild.js';
import { UNDERWATER, seaBed, plant, oceanLook } from './ocean.js';

const seed = 179;
const tee = { x: 0, z: 0 };
const CHIN = { z: 44, h: 1.9, r: 7 };
const MOUTH = { z0: 48, z1: 98, hw: 15 };
const TONGUE = { z0: 56, z1: 94, hw: 9, h: 1.5 };
const THROAT = { z: 103, hw: 5.5 };
const STOMACH = { x: 0, z: 146, r: 27 };
const ACID = { x: -5, z: 146, r: 19.5, level: -1.3, plank: 3 };
const HEART = { x: 0, z: 194, r: 18.5, size: 4.2 };
const GUT_W = 5.6;
const gut = rounded([[0, 202], [2, 214], [24, 217], [24, 235], [-14, 235], [-16, 253], [0, 256], [0, 276]], 2);
const END = { z: 278, hw: 8 };
const GREEN = { x: -78, z: 238, r: 18 };
const hole = { x: GREEN.x, z: GREEN.z - 2 };
const corners = [{ x: 0, z: END.z, nx: 1, nz: 1 }, { x: GREEN.x, z: END.z, nx: -1, nz: 1 }];
const bounds = { minX: -140, maxX: 104, minZ: -62, maxZ: 346 };

const out = (x, z) => cutCorners(Math.min(
  rect(x, z, -11, 11, -20, 16), rect(x, z, -9, 9, 10, 52), rect(x, z, -MOUTH.hw, MOUTH.hw, MOUTH.z0 + 4, 88), disc(x, z, 0, 88, 13), rect(x, z, -THROAT.hw, THROAT.hw, 90, 126),
  disc(x, z, STOMACH.x, STOMACH.z, STOMACH.r), rect(x, z, -6, 6, 168, 182), disc(x, z, HEART.x, HEART.z, HEART.r),
  alongPath(x, z, gut).d - GUT_W, rect(x, z, GREEN.x - END.hw, END.hw, END.z - END.hw, END.z + END.hw),
  rect(x, z, GREEN.x - END.hw, GREEN.x + END.hw, GREEN.z, END.z + END.hw), disc(x, z, GREEN.x, GREEN.z, GREEN.r),
), corners, END.hw, x, z);
// Metres into the acid (positive in it). The plank is solid.
const acid = (x, z) => Math.min(-disc(x, z, ACID.x, ACID.z, ACID.r), Math.abs(x) - ACID.plank);

// The whale: half width, height of the back and height of the belly along its length. Past the belly it is all tail,
// up off the ground and curling away to the right.
const BODY = [
  // z, centre x, half width, top, underside
  [40, 0, 19, 24, -4], [50, 0, 22.5, 28, -4], [70, 0, 25, 31, -4], [96, 0, 28, 34, -4], [120, 0, 32, 36, -4], [146, 0, 35, 37, -4], [172, 0, 34, 36, -4], [196, 0, 32, 33, -4], [216, 0, 33, 29, -4], [236, 0, 29, 25, -4],
  [248, -1, 22, 22, 1], [258, -4, 14, 20.5, 8], [268, -10, 9, 19.5, 10.5], [277, -18, 6.5, 18.5, 11.5], [286, -28, 5, 17.5, 12], [293, -37, 4, 16.5, 12.2],
];
const bodyAt = (z) => {
  let i = 0;
  while (i < BODY.length - 2 && z > BODY[i + 1][0]) i++;
  const a = BODY[i], b = BODY[i + 1], t = smoothstep(a[0], b[0], z) * 0.4 + Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0]))) * 0.6;
  return a.map((v, k) => v + (b[k] - v) * t);
};
/** Inside the whale's skin, at floor level? */
const inside = (x, z) => { if (z < 40 || z > 247) return false; const b = bodyAt(z); return Math.abs(x - b[1]) < b[2] - 1; };

function heightAt(x, z) {
  const o = out(x, z), b = z > 30 && z < 262 ? bodyAt(Math.max(40, Math.min(247, z))) : null;
  // Under the whale the bed stays low, so that no dune comes up through its side.
  const under = b ? 1 - smoothstep(b[2] - 2, b[2] + 12, Math.abs(x)) * 1 : 0, ends = smoothstep(30, 42, z) * (1 - smoothstep(244, 262, z));
  let h = lerp(seaBed(x, z, o, seed), smoothstep(1, 7, o) * 1.6, under * ends);
  h += CHIN.h * smoothstep(CHIN.r, 0, Math.abs(z - CHIN.z)) * (1 - smoothstep(18, 24, Math.abs(x)));
  h += TONGUE.h * (1 - smoothstep(1.5, TONGUE.hw, Math.abs(x))) * smoothstep(TONGUE.z0 - 6, TONGUE.z0 + 4, z) * (1 - smoothstep(TONGUE.z1 - 8, TONGUE.z1 + 2, z));
  return lerp(h, -6, smoothstep(0, 2.4, acid(x, z)));
}
function surfaceAt(x, z) {
  if (acid(x, z) > 0) return SURF.SYRUP;
  if (Math.hypot(x - GREEN.x, z - GREEN.z) < GREEN.r) return SURF.GREEN;
  if (Math.abs(x) < 11.5 && z > -20 && z < 7) return SURF.TEE;
  if (inside(x, z)) return out(x, z) < 0.2 ? SURF.PATH : SURF.ROCK;
  return out(x, z) < 0.2 ? SURF.FAIRWAY : SURF.ROUGH;
}
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ && out(x, z) < 56;

const cartGates = [{ x: 11, z: 8, r: 2.4 }, { x: -11, z: 8, r: 2.4 }];
const rails = [];
const decks = contourWalls({
  out, bounds, heightAt, rails, skip: (x, z) => inGate(cartGates, x, z),
  style: (x, z) => (onCut(corners, END.hw, x, z) >= 0 ? { kind: 'shellbank', h: 4, bounce: 1.3, slick: true } : inside(x, z) ? { kind: 'flesh', h: 2.8, bounce: 0.75 } : null),
});

const movers = [
  // The tonsil hangs in front of the throat.
  { id: 'tonsil', x: 0, y: 15, z: THROAT.z - 6, axis: { x: 0, y: 0, z: 1 }, swing: 0.5, period: 4, boxes: [{ x: 0, y: -12.8, z: 0, r: 2 }] },
  { id: 'barrel', x: -9, y: 1.5, z: ACID.z, slide: { x: 18, y: 0, z: 0 }, period: 5.2, offset: 0.1, boxes: [{ x: 0, y: 0, z: 0, r: 1.8 }] },
  // The tail is hinged beyond the lane and slaps down over it.
  { id: 'fluke', x: -38, y: 12.5, z: 294, axis: { x: 1, y: 0, z: 0 }, swing: 0.36, phase: -0.24, period: 5, hold: 1.7, boxes: [{ x: 0, y: 0, z: -13.5, hx: 9.5, hy: 0.7, hz: 6.5 }, { x: 0, y: -2.5, z: -16, hx: 6, hy: 2.4, hz: 0.8 }] },
  { id: 'calf', x: GREEN.x - 5, y: 1.9, z: 260, slide: { x: 10, y: 0, z: 0 }, period: 5.4, boxes: [{ x: 0, y: 0, z: 0, r: 2 }] },
];
const pads = [{ id: 'blowhole', x: -12, z: 202, y: heightAt(-12, 202), r: 2.7, T: 3.4, to: { x: -16, z: END.z, y: 0 } }];
const posts = [{ kind: 'heart', x: HEART.x, z: HEART.z, y: 0, r: HEART.size, h: 7, kick: 9 }];

const props = [];
for (const [x, z, r] of [[-4.4, 26, 1.2], [4.4, 34, 1.2]]) props.push(post('braincoral', x, z, heightAt(x, z), r));
for (const [x, z] of [[-9.5, 58], [9.5, 58], [-12, 70], [12, 70]]) props.push(post('tooth', x, z, heightAt(x, z), 1.2, { high: 4 }));
for (const [x, z, r] of [[23.6, 140, 1.3], [23, 157, 1.3], [-13, 187, 1.2], [13.5, 187, 1.2], [12.5, 201, 1.2]]) props.push(post('polyp', x, z, heightAt(x, z), r, { v: props.length }));
for (const [x, z, r] of [[-60, 281, 1.3], [-84, 232, 1.3], [-71, 246, 1.3], [-70, 230, 1.2]]) props.push(post('barnacle', x, z, heightAt(x, z), r, { high: 2.8, v: props.length }));
const clear = (x, z) => { const b = bodyAt(z); return z < 32 || z > 262 ? Math.hypot(x + 38, z - 296) > 13 : Math.abs(x - b[1]) > b[2] + 3; };
plant(props, seed, { bounds, heightAt, out, maskAt }, clear, [
  [['branchcoral', 'fancoral', 'tubecoral', 'tablecoral'], 100, 5, 0.8, 1.9, 3, 46], ['kelp', 90, 3.5, 0.8, 1.6, 5, 52], ['reefrock', 34, 7, 1.2, 3, 5, 52],
]);

const path = [[0, 0], [0, 190], ...gut, [0, END.z], [GREEN.x, END.z], [hole.x, hole.z]];
export default {
  ...UNDERWATER,
  id: 'whale', name: 'Belly of the Whale', par: 7, theme: 'whale', music: 'sky', decor: 'whale', lowG: 0.55,
  describe: 'Swallowed whole! Over the tongue and past the tonsil, across the stomach acid, round a beating heart, then out by the blowhole or the long way, under a slapping tail.',
  length: Math.round(pathLen(path)), bounds, tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, killY: -12,
  outOfPlay: (x, z) => out(x, z) > 2.5, inWater: (x, z) => acid(x, z) > -1,
  lost: (x, y, z, kind) => acid(x, z) > 0 && y < (kind === 'ball' ? 0 : -1.2),
  path, cartPath: [[0, 14], [0, 64], [0, 122], [6, 128], [19, 134], [17.5, 147], [18, 160], [6, 170], [0, 178], [7, 184], [9, 193], [5, 202], ...gut.slice(3), [-8, END.z], [-70, END.z], [GREEN.x, 268], [GREEN.x, 250], [hole.x, hole.z]],
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, props, decks, rails, movers, pads, posts,
  out, acid, acidPool: ACID, tongue: TONGUE, chin: CHIN, mouth: MOUTH, throat: THROAT, stomach: STOMACH, heart: HEART, gut, green: GREEN, end: END, body: BODY, bodyAt, inside,
  look: oceanLook({
    sky: ['#6fc4f2', '#1f6fb2', '#0d3a78'], fog: ['#1b64a4', 60, 360], hemi: ['#c4e6ff', '#3f6ea8', 1.4], cliff: '#94707a',
    surf: { [SURF.ROUGH]: '#c2b48f', [SURF.PATH]: '#f59aa2', [SURF.ROCK]: '#c9566c', [SURF.SYRUP]: '#7a9c2e' },
    swatch: 'radial-gradient(ellipse at 50% 70%, #f59aa2 0 26%, #2f5f9c 27% 52%, transparent 53%), linear-gradient(#6fc4f2, #0d3a78)',
  }),
};
