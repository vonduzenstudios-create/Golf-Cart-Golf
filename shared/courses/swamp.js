// Spinosaur Swamp: mini golf in a misty Cretaceous bayou at dusk. Six puzzles:
//   1. A boardwalk with a giant crocodile on each side. They take turns to lunge across it.
//   2. The lily pads: two chains of them lead over the bog. Hop from pad to pad, or wallow in the mud between.
//   3. The spinosaur has lain down round the bend. Its sail is one long curved cushion: hit it hard and it carries the
//      ball all the way round.
//   4. The creek runs your way and splits at a log jam. The narrow left arm leads to a hollow log past the frogs.
//   5. Three giant frogs hop on the spot. Roll underneath one while it is in the air.
//   6. The cup sits on a giant lily pad with a turned-up rim.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, lerp, smoothstep, mulberry32, segDist } from '../math.js';
import { rect, disc, teeBox, pathLen, contourWalls, scatter, post, inGate, cutCorners, onCut } from './wild.js';

const seed = 95;
const W = 9;
const tee = { x: 0, z: 0 };
const CROCS = [{ z: 32, side: 1, offset: 0 }, { z: 50, side: -1, offset: 0.5 }];
const LAGOON = { x: 24, z0: 72, z1: 128 };
const LILIES = [[0, 74, 8], [-12, 85, 5.6], [-16.5, 98, 5.2], [-11, 110, 5.6], [11.5, 88, 4.6], [16, 103, 4.4], [9, 115, 4.8], [0, 125, 8.5]];
const BEND = { x: -24, z: 160, r: 24 };
const RIVER_X = -48;
const CREEK = { z0: 72, z1: 146, w: 16, top: 128, foot: 84 };
const JAM = { z0: 98, z1: 114, r: 4.4 };
const corners = [{ x: RIVER_X, z: 50, nx: 1, nz: -1 }];
const FROGS = [{ x: -68, z: 45.4, offset: 0 }, { x: -72, z: 54.6, offset: 0.5 }, { x: -84, z: 50, offset: 0.25 }];
const PAD = { x: -114, z: 50, r: 17 };
const hole = { x: PAD.x - 2, z: PAD.z + 7 }; // off to one side, so the hollow log does not feed straight into it
const TOP = 2.4; // the bend stands this much higher than the bog
const BOG = 0.95; // depth of the bog between the lily pads
const bounds = { minX: -186, maxX: 86, minZ: -66, maxZ: 246 };

const jamD = (x, z) => segDist(x, z, RIVER_X, JAM.z0, RIVER_X, JAM.z1).d - JAM.r;
const bendOut = (x, z) => (z >= BEND.z ? Math.abs(Math.hypot(x - BEND.x, z - BEND.z) - BEND.r) - W : Infinity);
const creekOut = (x, z) => {
  const half = lerp(W, CREEK.w, smoothstep(CREEK.top + 8, CREEK.top - 6, z) * smoothstep(CREEK.foot - 14, CREEK.foot, z));
  return Math.max(Math.abs(x - RIVER_X) - half, 50 - W - z, z - BEND.z - 0.5);
};
const out = (x, z) => cutCorners(Math.max(Math.min(
  teeBox(x, z, W), rect(x, z, -W, W, -20, LAGOON.z0 + 2), rect(x, z, -LAGOON.x, LAGOON.x, LAGOON.z0, LAGOON.z1), rect(x, z, -W, W, LAGOON.z1 - 2, BEND.z + 0.5),
  bendOut(x, z), creekOut(x, z), rect(x, z, -104, RIVER_X + W, 50 - W, 50 + W), disc(x, z, PAD.x, PAD.z, PAD.r),
), -jamD(x, z)), corners, W, x, z);
/** Metres from the nearest lily pad, negative on one; only means anything in the lagoon. */
const lilyD = (x, z) => Math.min(...LILIES.map(([a, b, r]) => Math.hypot(x - a, z - b) - r));
const bogIn = (x, z) => Math.min(z - LAGOON.z0, LAGOON.z1 - z, LAGOON.x - Math.abs(x), lilyD(x, z));

function floorAt(x, z) {
  if (x > -24) return TOP * smoothstep(132, 148, z);
  return TOP * smoothstep(122, 146, z) + 0.95 * smoothstep(-90, -98, x);
}
function heightAt(x, z) {
  const o = out(x, z);
  let h = floorAt(x, z);
  h -= BOG * smoothstep(0, 1.8, bogIn(x, z));
  h -= 0.8 * (1 - smoothstep(3.6, 14, Math.hypot(x - hole.x, z - hole.z)));
  if (o < 0.8) return h;
  // Soft mud banks and hummocks standing in black water, rising to a ring of forest.
  const hum = fbm(x / 13, z / 13, seed);
  const wild = -1.6 + smoothstep(0.05, 0.5, hum) * 3 + Math.min(16, (Math.max(0, o - 26) / 9) ** 2 * 1.6);
  return lerp(h - 0.3, wild, smoothstep(0.8, 5, o));
}
function surfaceAt(x, z) {
  const o = out(x, z);
  if (o > 0.8) return heightAt(x, z) < -0.7 ? SURF.ROCK : SURF.ROUGH;
  if (bogIn(x, z) > 0.7) return SURF.SAND;
  if (Math.hypot(x - PAD.x, z - PAD.z) < PAD.r) return SURF.GREEN;
  if (Math.abs(x) < 11.5 && z > -20 && z < 7) return SURF.TEE;
  if (Math.abs(x) < W + 1 && z < LAGOON.z0) return SURF.BRIDGE;
  return SURF.FAIRWAY;
}
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ && out(x, z) < 58;

const gates = [{ x: 11, z: 6, r: 2.4 }, { x: -11, z: 6, r: 2.4 }];
const rails = [];
const onSail = (x, z) => z > BEND.z + 1 && Math.hypot(x - BEND.x, z - BEND.z) > BEND.r;
const decks = contourWalls({
  out, bounds, heightAt, rails, skip: (x, z) => inGate(gates, x, z) || CROCS.some((c) => Math.sign(x) === c.side && Math.abs(z - c.z) < 3.2 && Math.abs(x) < 12),
  style: (x, z) => (onCut(corners, W, x, z) >= 0 ? { kind: 'slab', h: 4, bounce: 1.3, slick: true } : onSail(x, z) ? { kind: 'sail', h: 5, bounce: 0.2, slick: true } : null),
});
// A dam closes the left arm of the creek round the hollow log.
const LOGX = RIVER_X + 10;
for (const [x0, x1] of [[RIVER_X, LOGX - 2.7], [LOGX + 2.7, RIVER_X + CREEK.w + 1]]) decks.push({ kind: 'dam', x: (x0 + x1) / 2, y: 1.2, z: 88, yaw: 0, pitch: 0, hx: (x1 - x0) / 2, hy: 1.8, hz: 0.8, bounce: 0.4, friction: 0.2 });
decks.push({ kind: 'dam', x: RIVER_X, y: 1.2, z: 91, yaw: 0, pitch: 0, hx: 0.8, hy: 1.8, hz: 3.4, bounce: 0.4, friction: 0.2 });
const LOG = { x: LOGX, z: 87.4, y: 0, yaw: Math.PI, r: 2.7, to: { x: -90, z: 50, y: 0, yaw: -Math.PI / 2, speed: 13 } };

const movers = [
  // Snout first: each crocodile waits beyond the rail, then lunges most of the way over the boards.
  ...CROCS.map((c, n) => ({ id: 'croc', n, x: c.side * 14.4, y: 1.7, z: c.z, slide: { x: -c.side * 11, y: 0, z: 0 }, piston: true, period: 4.6, offset: c.offset, boxes: [{ x: 0, y: 0, z: 0, hx: 5, hy: 1.5, hz: 1.7 }] })),
  ...FROGS.map((f, n) => ({ id: 'frog', n, x: f.x, y: 1.9, z: f.z, slide: { x: 0, y: 7.4, z: 0 }, period: 3.6, offset: f.offset, boxes: [{ x: 0, y: 0, z: 0, r: 2.3 }] })),
];

const props = [];
for (const [x, z] of [[RIVER_X + 6.4, 121], [RIVER_X + 10.8, 112], [RIVER_X - 14.2, 106]]) props.push(post('knee', x, z, heightAt(x, z), 1.3, { high: 4, v: props.length }));
for (const [x, z] of [[-3.6, 137], [3.6, 147]]) props.push(post('knee', x, z, heightAt(x, z), 1.3, { high: 4, v: props.length }));
const rng = mulberry32(seed * 101);
const clear = (x, z) => !CROCS.some((c) => Math.sign(x) === c.side && Math.abs(z - c.z) < 7 && Math.abs(x) < 36) && Math.hypot(x - BEND.x, z - BEND.z) > BEND.r + W + 9;
const wildOk = (min, max) => (x, z) => { const o = out(x, z); return o > min && o < max && maskAt(x, z) && clear(x, z); };
scatter(props, rng, bounds, heightAt, { kind: 'cypress', count: 95, pad: 9, s0: 0.9, s1: 1.7, ok: wildOk(6, 52), y: -0.4 });
scatter(props, rng, bounds, heightAt, { kind: 'willow', count: 22, pad: 11, s0: 1.2, s1: 1.8, ok: (x, z) => wildOk(8, 50)(x, z) && heightAt(x, z) > 0 });
scatter(props, rng, bounds, heightAt, { kind: 'fern', count: 90, pad: 3.6, s0: 0.8, s1: 1.8, ok: (x, z) => wildOk(2.8, 30)(x, z) && heightAt(x, z) > -0.4 });
scatter(props, rng, bounds, heightAt, { kind: 'reeds', count: 120, pad: 2.8, s0: 0.8, s1: 1.5, ok: (x, z) => wildOk(2.6, 26)(x, z) && heightAt(x, z) < 0.2 });
scatter(props, rng, bounds, heightAt, { kind: 'shroom', count: 60, pad: 3, s0: 0.7, s1: 1.7, ok: (x, z) => wildOk(2.8, 24)(x, z) && heightAt(x, z) > -0.3 });

const bend = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return [BEND.x + Math.cos(a) * BEND.r, BEND.z + Math.sin(a) * BEND.r]; });
const path = [[0, 0], [0, 74], [-12, 85], [-16.5, 98], [-11, 110], [0, 125], ...bend, [RIVER_X, 130], [RIVER_X - 10, 112], [RIVER_X - 10, 96], [RIVER_X, 76], [RIVER_X, 50], [hole.x, hole.z]];
export default {
  id: 'swamp', name: 'Spinosaur Swamp', par: 5, theme: 'swamp', music: 'haunted', decor: 'swamp',
  describe: 'Slip past lunging crocodiles, hop the lily pads, ride round a spinosaur’s sail, pick an arm of the creek and roll under the giant hopping frogs.',
  length: Math.round(pathLen(path)), bounds, cell: 2, loft: 0.22, roll: 0.5, aimNear: 24, aimAhead: 22,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) },
  killY: -30, waterY: null, ponds: [], lakes: [], waters: [],
  outOfPlay: (x, z) => out(x, z) > 2.5,
  path, cartPath: [[0, 14], [0, 72], [-12, 85], [-16.5, 98], [-11, 110], [0, 125], [4, 137], [-4, 147], [0, 160], ...bend.slice(1), [RIVER_X, 130], [RIVER_X - 7.5, 118], [RIVER_X - 7.5, 108], [RIVER_X - 7, 92], [RIVER_X, 76], [RIVER_X, 58], [RIVER_X - 8, 50], [-61, 51], [-76, 47], [-90, 45], [-98, 50], [hole.x + 3, hole.z]],
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, inWater: () => false,
  // The creek carries a ball down towards the frogs.
  ballPush: (x, z) => (Math.abs(x - RIVER_X) < CREEK.w && z > CREEK.z0 && z < CREEK.z1 && out(x, z) < 0.8 ? { x: 0, z: -1, a: 11, max: 12 } : null),
  props, decks, rails, movers, portals: [LOG], corners,
  out, lagoon: LAGOON, lilies: LILIES, lilyD, bogIn, bend: BEND, creek: CREEK, riverX: RIVER_X, jam: JAM, crocs: CROCS, frogs: FROGS, pad: PAD, top: TOP,
  look: {
    sky: ['#5c8aa0', '#ffdfb0', '#fff0cc'], fog: ['#a9b08a', 90, 430], sun: '#ffd49a', sunDir: [-0.6, 0.5, 0.4], hemi: ['#ffe6c4', '#3f6a5a', 1.15], sunI: 1.9,
    cliff: '#5a4a38', clouds: { n: 12, y: [80, 130], color: '#ffcfa4' }, sea: true,
    surf: { [SURF.ROCK]: '#2f4a40', [SURF.ROUGH]: '#57803f', [SURF.FAIRWAY]: '#8ab84a', [SURF.GREEN]: '#58b868', [SURF.TEE]: '#b5683a', [SURF.BRIDGE]: '#a87a4a', [SURF.SAND]: '#4a5a3a' },
    flag: '#ffd23f',
    swatch: 'linear-gradient(#e8a06a 34%, #57803f 34% 52%, #2f4a40 52% 62%, #8ab84a 62% 82%, #d8543a 82%)',
  },
};
