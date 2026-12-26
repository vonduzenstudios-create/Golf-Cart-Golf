// Pterosaur Peaks: mini golf across sea stacks, high over the ocean, where the pterosaurs nest. Five puzzles:
//   1. Three thermals at the edge of the first stack. Each throws a ball (or a cart) to a different one.
//      Left: a curved gutter of a bridge, a sea monster's backbone. Middle: a straight lane that pterosaurs swoop across.
//      Right: a ramp and a long jump. All three meet at the Roost.
//   2. The windy ledge has no wall on its seaward side, and two great pterosaurs perched behind it flap in turn. Go between gusts.
//   3. Bank round the last corner.
//   4. A steep climb through eggs to the great nest. Too soft, and the ball rolls all the way back down.
//   5. Or find the small thermal tucked in beside the foot of the climb.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, lerp, smoothstep, mulberry32 } from '../math.js';
import { rect, disc, teeBox, alongPath, pathLen, rounded, contourWalls, scatter, post, inGate, cutCorners, onCut } from './wild.js';

const seed = 145;
const W = 8;
const SEA_Y = -30;
const tee = { x: 0, z: 0 };
const FIRST = { x: 0, z: 62, r: 17, y: 6 };
const LEFT = { x: 48, z: 112, r: 12 };
const RIGHT = { x: -44, z: 108, r: 13 };
const RAMP = { x: -44, z0: 126, z1: 138, h: 3.2, far: { x: -44, z: 166, r: 15 } };
const ROOST = { x: 0, z: 196, r: 18 };
const SWOOP = { z0: 114, z1: 182 };
const GUSTS = { x: [[25, 37], [45, 57]], z: ROOST.z, period: 5, on: 0.42 };
const corners = [{ x: 76, z: 196, nx: 1, nz: -1 }];
const CLIMB = { x: 76, z0: 208, z1: 232, h: 7 };
const NEST = { x: 76, z: 248, r: 16 };
const hole = { x: NEST.x + 2, z: NEST.z + 3 };
const BRIDGE_W = 4.4;
const bridge = rounded([[48, 112], [54, 134], [47, 158], [30, 176], [6, 190]]);
const landLane = [[-44, 172], [0, 196]];
const bounds = { minX: -130, maxX: 160, minZ: -80, maxZ: 326 };

const bridgeD = (x, z) => alongPath(x, z, bridge).d;
const onBridge = (x, z) => bridgeD(x, z) < BRIDGE_W + 1.2 && disc(x, z, LEFT.x, LEFT.z, LEFT.r) > -0.5 && disc(x, z, ROOST.x, ROOST.z, ROOST.r) > -0.5;
const out = (x, z) => cutCorners(Math.min(
  teeBox(x, z, W), rect(x, z, -W, W, -20, 56), disc(x, z, FIRST.x, FIRST.z, FIRST.r),
  disc(x, z, LEFT.x, LEFT.z, LEFT.r), bridgeD(x, z) - BRIDGE_W,
  rect(x, z, -W, W, SWOOP.z0 - 10, ROOST.z),
  disc(x, z, RIGHT.x, RIGHT.z, RIGHT.r), rect(x, z, RAMP.x - 7, RAMP.x + 7, RIGHT.z, RAMP.z1), disc(x, z, RAMP.far.x, RAMP.far.z, RAMP.far.r), alongPath(x, z, landLane).d - 7,
  disc(x, z, ROOST.x, ROOST.z, ROOST.r), rect(x, z, 0, 76 + W, 196 - W, 196 + W), rect(x, z, 76 - W, 76 + W, 196 - W, NEST.z), disc(x, z, NEST.x, NEST.z, NEST.r),
), corners, W, x, z);

// Lone stacks out at sea, only to look at: [x, z, radius, top].
const FAR = [[-64, 30, 9, 2], [-84, 66, 14, 12], [58, 40, 11, 9], [86, 74, 8, -4], [108, 128, 15, 14], [-92, 140, 11, 5], [-78, 214, 15, 16], [-34, 244, 10, 3], [18, 262, 13, 11], [128, 206, 12, 6], [122, 276, 14, 18], [31, 215, 6.5, 0.5], [51, 215, 6.5, 0.5], [40, -40, 10, 0], [-52, -36, 13, 8]];
const RAMPS = (x, z) => (Math.abs(x - RAMP.x) < 11 && z > RAMP.z0 - 1 && z < RAMP.z1 + 5 ? RAMP.h * Math.max(0, Math.min(1, (z - RAMP.z0) / (RAMP.z1 - RAMP.z0))) : 0);
function floorAt(x, z) {
  if (z < 90) return FIRST.y;
  if (x > 40 && z > 200) return CLIMB.h * smoothstep(CLIMB.z0, CLIMB.z1, z);
  return RAMPS(x, z);
}
function heightAt(x, z) {
  const o = out(x, z);
  let h = floorAt(x, z);
  // The backbone bridge is a gutter: it carries a rolling ball round the bend.
  if (onBridge(x, z)) h += 1.5 * smoothstep(0, 1, bridgeD(x, z) / BRIDGE_W) * smoothstep(-0.5, 5, Math.min(disc(x, z, LEFT.x, LEFT.z, LEFT.r), disc(x, z, ROOST.x, ROOST.z, ROOST.r)));
  h -= 0.8 * (1 - smoothstep(3.6, 13, Math.hypot(x - hole.x, z - hole.z)));
  if (o < 0.8) return h;
  const crag = fbm(x / 7, z / 7, seed);
  let deep = lerp(h, -42, smoothstep(0.8, 4.6 + crag * 1.5, o));
  for (const [cx, cz, r, top] of FAR) {
    const d = Math.hypot(x - cx, z - cz) - r + crag * 3;
    if (d < 5) deep = Math.max(deep, lerp(top + crag * 1.5, -42, smoothstep(0, 5, d)));
  }
  return deep;
}
function surfaceAt(x, z) {
  if (out(x, z) > 0.8) return heightAt(x, z) > -6 ? SURF.ROUGH : SURF.ROCK;
  if (Math.hypot(x - NEST.x, z - NEST.z) < NEST.r) return SURF.GREEN;
  if (Math.abs(x) < 11.5 && z > -20 && z < 7) return SURF.TEE;
  if (onBridge(x, z)) return SURF.BRIDGE;
  return SURF.FAIRWAY;
}
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ;

// No walls on the backbone, at the lip of the ramp, on the near side of its landing, or on the seaward side of the ledge.
const open = (x, z) => onBridge(x, z) || (Math.abs(x - RAMP.x) < 6 && Math.abs(z - RAMP.z1) < 2) || (Math.hypot(x - RAMP.far.x, z - RAMP.far.z) < RAMP.far.r + 1 && z < RAMP.far.z - 9)
  || (x > 22 && x < 60 && z < GUSTS.z);
const gates = [{ x: 11, z: 6, r: 2.4 }, { x: -11, z: 6, r: 2.4 }];
const rails = [];
const decks = contourWalls({
  out, bounds, heightAt, rails, skip: (x, z) => open(x, z) || inGate(gates, x, z),
  style: (x, z) => (onCut(corners, W, x, z) >= 0 ? { kind: 'slab', h: 4, bounce: 1.3, slick: true } : null),
});

// A slab at the back of the landing turns a long jump towards the Roost.
decks.push({ kind: 'leapbank', x: RAMP.far.x - 1.6, y: 1.9, z: RAMP.far.z + 10.5, yaw: 0.53, pitch: 0, hx: 0.6, hy: 2.4, hz: 7, bounce: 0.9, slick: true });

const at = (x, z) => ({ x, z, y: heightAt(x, z) });
const PADS = [
  { ...at(9.4, 69), r: 3, to: at(LEFT.x, LEFT.z), T: 2.8, tint: '#ffd257' },
  { ...at(0, 73), r: 3, to: at(0, 114), T: 2.8, tint: '#7fe0ff' },
  { ...at(-9.4, 69), r: 3, to: at(RIGHT.x, RIGHT.z), T: 2.8, tint: '#ff9a7a' },
  { ...at(CLIMB.x - 5.4, 207), r: 2.1, to: at(NEST.x - 4, NEST.z - 5), T: 2.6, tint: '#c8a0ff' },
];
/** Is great pterosaur k (0 or 1) flapping? 0 calm, 1 blowing. */
const gust = (k, tick = 0) => { const u = (tick / 60 / GUSTS.period + k * 0.5) % 1; return u < GUSTS.on ? 1 : 0; };
const gustAt = (x, z) => (Math.abs(z - GUSTS.z) > W + 1 ? -1 : GUSTS.x.findIndex(([a, b]) => x > a && x < b));

const WING = [{ x: 0, y: 0, z: 0, hx: 2.6, hy: 0.8, hz: 0.8 }, { x: 0.2, y: 0.1, z: 0, hx: 0.9, hy: 0.35, hz: 5 }];
const movers = [{ z: 136, period: 6.4, offset: 0 }, { z: 160, period: 5.4, offset: 0.35 }].map((m, n) => ({ id: 'swoop', n, x: -19, y: 3.4, z: m.z, slide: { x: 38, y: 0, z: 0 }, period: m.period, offset: m.offset, boxes: WING }));

const props = [];
for (const [x, z] of [[-2.4, 30], [2.4, 43], [-2, 60]]) props.push(post('spire', x, z, heightAt(x, z), 1.5, { high: 4.6, v: props.length }));
for (const [x, z] of [[72, 216], [80, 220], [75.4, 226]]) props.push(post('egg', x, z, heightAt(x, z), 1.25, { v: props.length, bounce: 0.8 }));
for (const [dx, dz, r] of [[-9, 5, 1.9], [9.5, -5, 1.8], [8, 9, 1.9]]) props.push(post('egg', NEST.x + dx, NEST.z + dz, heightAt(NEST.x + dx, NEST.z + dz), r, { v: props.length }));
for (const [x, z] of [[-4, 203], [6, 188]]) props.push(post('spire', x, z, heightAt(x, z), 1.5, { high: 4.6, v: props.length }));
const rng = mulberry32(seed * 101);
const tops = (x, z) => out(x, z) > 3 && heightAt(x, z) > -3;
scatter(props, rng, bounds, heightAt, { kind: ['pine', 'pine', 'bush'], count: 90, pad: 3.6, s0: 0.7, s1: 1.3, ok: tops, y: -0.3 });
scatter(props, rng, bounds, heightAt, { kind: ['grass', 'flowers'], count: 80, pad: 2, s0: 0.9, s1: 1.4, ok: tops });

const path = [[0, 0], [0, 196], [76, 196], [76, 236], [hole.x, hole.z]];
export default {
  id: 'ptero', name: 'Pterosaur Peaks', par: 6, theme: 'ptero', music: 'sky', decor: 'ptero',
  describe: 'Ride a thermal to one of three sea stacks: a backbone bridge, a lane of swooping pterosaurs or a long jump. Then beat the gusts and climb to the great nest.',
  length: Math.round(pathLen(path)), bounds, cell: 2, loft: 0.22, roll: 0.3, aimNear: 24, aimAhead: 24, lowG: 0.3,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) },
  killY: -14, waterY: null, ponds: [], lakes: [], waters: [],
  outOfPlay: (x, z) => out(x, z) > 2.5 && heightAt(x, z) > -10,
  path, cartPath: [[0, 14], [3.6, 30], [-3.4, 43], [3, 58], [0, 73], [0, 114], [0, 182], [3, 196], [20, 199], [66, 199], [76, 206], [76, 214], [76, 220], [71, 228], [76, 238], [hole.x - 2, hole.z - 3]],
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, inWater: () => false,
  ballPush: (x, z, tick) => { const k = gustAt(x, z); return k >= 0 && gust(k, tick) ? { x: 0, z: -1, a: 30, max: 13 } : null; },
  props, decks, rails, movers, pads: PADS, corners,
  out, seaY: SEA_Y, first: FIRST, ramp: RAMP, roost: ROOST, bridge, bridgeW: BRIDGE_W, onBridge, gusts: GUSTS, gust, climb: CLIMB, nest: NEST, left: LEFT, right: RIGHT, far: FAR,
  look: {
    sky: ['#5a8fe4', '#ffe6d6', '#fff4e4'], fog: ['#fbe0cf', 190, 760], sun: '#ffe6bc', sunDir: [-0.55, 0.62, 0.35], hemi: ['#fff0e4', '#7f9ab8', 1.1], sunI: 2.15,
    cliff: '#b98468', clouds: { n: 18, y: [75, 130], color: '#fff6ee' }, sea: true,
    surf: { [SURF.ROCK]: '#b98468', [SURF.ROUGH]: '#7dbb5a', [SURF.FAIRWAY]: '#a6d66a', [SURF.GREEN]: '#d9b56a', [SURF.TEE]: '#d8703f', [SURF.BRIDGE]: '#efe4cc' },
    flag: '#ff5a2c',
    swatch: 'linear-gradient(#ffd9c0 34%, #a6d66a 34% 48%, #b98468 48% 72%, #3fa6c8 72%)',
  },
};
