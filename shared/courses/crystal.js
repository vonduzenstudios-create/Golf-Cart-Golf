// Crystal Cavern: a bank-shot hole deep underground. The lane zigzags down through the rock and every corner is cut
// off by a wall of polished crystal at 45 degrees, so a ball played square into it comes out down the next lane.
//   1. Two mirrors, then a step down after each.
//   2. A great prism turns in the middle of a round chamber. It can block you, turn your ball the right way (right), or
//      flick it left into the crystal gate, which comes out on the far side of the chasm.
//   3. The chasm: two bridges with no sides, one thin, one a little wider, and a runaway mine cart that crosses both.
//   4. Four mirrors close together. Square and hard, one shot takes the lot.
//   5. The green is the inside of a geode, with a ring of crystal pins round the cup.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, lerp, smoothstep, mulberry32 } from '../math.js';
import { rect, disc, pathLen, contourWalls, scatter, post, cutCorners, onCut } from './wild.js';

const seed = 99;
const W = 9; // half width of the lane
const tee = { x: 0, z: 0 };
const corners = [
  { x: 0, z: 64, nx: -1, nz: 1 }, { x: 60, z: 64, nx: 1, nz: -1 },
  { x: -26, z: 128, nx: -1, nz: -1 }, { x: -26, z: 164, nx: -1, nz: 1 }, { x: 10, z: 164, nx: 1, nz: -1 }, { x: 10, z: 202, nx: -1, nz: 1 },
];
const HUB = { x: 60, z: 128, r: 18, len: 6.6 };
const CHASM = { x0: 3, x1: 31, z0: 98, z1: 151 };
const BRIDGES = [{ z: 121.4, w: 2.7 }, { z: 134, w: 3.4 }];
const GATE = { x: 90 };
const GEODE = { x: 58, z: 202, r: 18 };
const hole = { x: 63, z: 205 };
const bounds = { minX: -92, maxX: 134, minZ: -70, maxZ: 268 };
const ROOF = 20; // top of the rock between the lanes

const laneOut = (x, z) => cutCorners(Math.min(
  rect(x, z, -W, W, -24, 64 + W), rect(x, z, -W, 60 + W, 64 - W, 64 + W), rect(x, z, 60 - W, 60 + W, 64 - W, 128),
  disc(x, z, HUB.x, HUB.z, HUB.r), rect(x, z, 60, GATE.x + 3, 128 - 5.5, 128 + 5.5),
  rect(x, z, -26 - W, 60, 128 - W, 128 + W), rect(x, z, -26 - W, -26 + W, 128 - W, 164 + W),
  rect(x, z, -26 - W, 10 + W, 164 - W, 164 + W), rect(x, z, 10 - W, 10 + W, 164 - W, 202 + W), rect(x, z, 10 - W, GEODE.x, 202 - W, 202 + W),
  disc(x, z, GEODE.x, GEODE.z, GEODE.r),
), corners, W, x, z);
// Metres into the chasm (positive over the drop). The bridges are solid ground.
const chasmIn = (x, z) => Math.min(x - CHASM.x0, CHASM.x1 - x, z - CHASM.z0, CHASM.z1 - z, ...BRIDGES.map((b) => Math.abs(z - b.z) - b.w));
const out = laneOut;

// Terraces 3 m apart, each joined by a short steep step.
function floorAt(x, z) {
  if (z > 183 || (z > 176 && x > -4)) return 3 - 3 * smoothstep(20, 26, x);
  if (z > 146) return 6 - 3 * smoothstep(-13, -7, x);
  if (z > 64 + W + 1) return 9 - 3 * smoothstep(82, 88, z);
  return 12 - 3 * smoothstep(18, 24, x);
}
function heightAt(x, z) {
  const o = out(x, z), base = floorAt(x, z), c = chasmIn(x, z);
  if (c > 0) return lerp(base, -34, smoothstep(0, 2, c));
  const g = Math.hypot(x - hole.x, z - hole.z);
  const cup = 0.8 * (1 - smoothstep(3.6, 14, g));
  if (o < 0.5) return base - cup;
  // Rock: up past the top of the wall straight away (so nothing gets stuck behind it), then the cave side.
  const lip = base + 3.8 * smoothstep(2, 3.4, o);
  const edge = smoothstep(0, 6, -c); // open the rock up at the chasm
  return lerp(lip, Math.max(ROOF, base + 8) + fbm(x / 9, z / 9, seed) * 3 + Math.max(0, o - 12) * 0.5, smoothstep(2, 11, o) * (0.35 + 0.65 * edge));
}
function surfaceAt(x, z) {
  if (out(x, z) > 0.8 || chasmIn(x, z) > 0) return SURF.ROCK;
  if (Math.hypot(x - GEODE.x, z - GEODE.z) < GEODE.r) return SURF.GREEN;
  if (z > -20 && z < 7) return SURF.TEE;
  return SURF.FAIRWAY;
}
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ && out(x, z) < 46;

// Lane walls, with the mirrors taller, slick and lively. None at the chasm.
const rails = [];
const decks = contourWalls({
  out, bounds, heightAt, h: 3, rails, skip: (x, z) => x > CHASM.x0 - 1 && x < CHASM.x1 + 1 && z > CHASM.z0 && z < CHASM.z1,
  style: (x, z) => { const i = onCut(corners, W, x, z); return i < 0 ? null : { kind: 'mirror', mirror: i, h: 6, bounce: 1.3, slick: true }; },
});

const movers = [
  { id: 'prism', x: HUB.x, y: floorAt(HUB.x, HUB.z) + 1.9, z: HUB.z, axis: { x: 0, y: 1, z: 0 }, spin: 0.6, phase: 0.4, boxes: [{ x: 0, y: 0, z: 0, hx: HUB.len, hy: 1.7, hz: 0.9 }] },
  { id: 'minecart', x: 17, y: 7.9, z: 105, slide: { x: 0, y: 0, z: 39 }, period: 7, offset: 0.1, boxes: [{ x: 0, y: 0, z: 0, hx: 1.7, hy: 1.7, hz: 2.3 }] },
];
const PORTAL = { x: GATE.x, z: 128, y: heightAt(GATE.x, 128), yaw: Math.PI / 2, r: 4, color: '#ffd257', to: { x: 0, z: 128, y: heightAt(0, 128), yaw: -Math.PI / 2 } };

// Crystal pins: lively bumpers that a wayward shot pings off.
const props = [];
const PINS = [[-5.5, 28, 1.2], [5.5, 44, 1.2], [30, 59, 1.3], [38, 69.5, 1.2], [54, 100, 1.2], [66, 94, 1.2], [36, 206.5, 1.2]];
for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.55; PINS.push([hole.x + Math.cos(a) * 7.4, hole.z + Math.sin(a) * 7.4, 1]); }
for (const [x, z, r] of PINS) props.push(post('crystalpin', x, z, heightAt(x, z), r, { high: 4, v: props.length }));
const rng = mulberry32(seed * 101);
const rockOk = (min, max) => (x, z) => { const o = out(x, z); return o > min && o < max && maskAt(x, z) && chasmIn(x, z) < -3; };
scatter(props, rng, bounds, heightAt, { kind: 'crystals', count: 170, pad: 4.5, s0: 0.8, s1: 2.6, ok: rockOk(3, 30), y: -0.4 });
scatter(props, rng, bounds, heightAt, { kind: 'stalagmite', count: 80, pad: 4.5, s0: 0.9, s1: 2.4, ok: rockOk(5, 34), y: -0.4 });
scatter(props, rng, bounds, heightAt, { kind: 'glowcap', count: 90, pad: 3, s0: 0.8, s1: 1.8, ok: rockOk(2.4, 14), y: -0.2 });

const path = [[0, 0], [0, 64], [60, 64], [60, 128], [-26, 128], [-26, 164], [10, 164], [10, 202], [hole.x, hole.z]];
export default {
  id: 'crystal', name: 'Crystal Cavern', par: 7, theme: 'crystal', music: 'christmas', decor: 'crystal',
  describe: 'Bank shots underground. Ricochet off six crystal mirrors, time the turning prism and the runaway mine cart over the chasm, and finish inside a giant geode.',
  length: Math.round(pathLen(path)), bounds, cell: 2, loft: 0.25, roll: 0.3,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) },
  killY: -12, waterY: null, ponds: [], lakes: [], waters: [], path,
  // The arrow follows the lane: the straight line to the cup runs through solid rock.
  aimNear: 40, aimAhead: 24,
  cartPath: [[0, 14], [0, 56], [8, 64], [52, 64], [60, 72], [60, 104], [47, 116], [40, 132], [34, 134], [1, 134], [-18, 128], [-26, 136], [-26, 156], [-18, 164], [2, 164], [10, 172], [10, 194], [18, 202], [48, 202], [hole.x - 3, hole.z - 1]],
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, inWater: (x, z) => chasmIn(x, z) > -1,
  outOfPlay: (x, z) => out(x, z) > 2.5 && chasmIn(x, z) < 0,
  props, decks, rails, movers, portals: [PORTAL], corners,
  out, roof: ROOF, hub: HUB, chasm: CHASM, chasmIn, bridges: BRIDGES, geode: GEODE, floorAt,
  look: {
    sky: ['#0a0716', '#160f2c', '#1d1440'], fog: ['#1a1238', 55, 340], sun: '#c9d8ff', sunDir: [0.25, 0.92, -0.3], hemi: ['#a99cf0', '#3a2c66', 1.45], sunI: 1.25,
    cliff: '#4d4170', clouds: { n: 0, y: [80, 120], color: '#ffffff' }, night: true, sea: true,
    surf: { [SURF.ROCK]: '#54487a', [SURF.FAIRWAY]: '#3f7f94', [SURF.GREEN]: '#4fcf9a', [SURF.TEE]: '#8f6be0', [SURF.PATH]: '#c9a35a', [SURF.ROUGH]: '#54487a' },
    flag: '#ffe14d',
    swatch: 'linear-gradient(#1a1238 40%, #ff6ae0 40% 48%, #54e8ff 48% 56%, #3f7f94 56%)',
  },
};
