// Crystal Cavern: a bank-shot hole deep underground. The lane zigzags down through the rock, and every corner is
// cut off by a wall of polished crystal set at 45 degrees. Hit a mirror square and the ball ricochets cleanly round
// the bend and drops to the next terrace, so one good strike can clear two corners.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, lerp, smoothstep, mulberry32 } from '../math.js';
import { rect, disc, pathLen, contourWalls, scatter, post } from './wild.js';

const seed = 99;
const W = 9; // half width of the lane
const tee = { x: 0, z: 0 };
const corners = [{ x: 0, z: 58, nx: -1, nz: 1 }, { x: 48, z: 58, nx: 1, nz: -1 }, { x: 48, z: 108, nx: 1, nz: 1 }];
const hole = { x: 0, z: 108 };
const GREEN_R = 14;
const bounds = { minX: -58, maxX: 104, minZ: -70, maxZ: 168 };
const ROOF = 17; // top of the rock between the lanes

// How far behind a corner's mirror a point is. The mirror stands one ball radius back from the lane's centre line,
// so a ball played down the middle comes out down the middle.
const mirrorDist = (c, x, z) => ((x - c.x) * c.nx + (z - c.z) * c.nz) * Math.SQRT1_2 - 1.8;
function out(x, z) {
  let d = Math.min(
    rect(x, z, -W, W, -24, 58 + W), rect(x, z, -W, 48 + W, 58 - W, 58 + W),
    rect(x, z, 48 - W, 48 + W, 58 - W, 108 + W), rect(x, z, 0, 48 + W, 108 - W, 108 + W),
    disc(x, z, hole.x, hole.z, GREEN_R),
  );
  for (const c of corners) if (Math.abs(x - c.x) < W + 6 && Math.abs(z - c.z) < W + 6) d = Math.max(d, mirrorDist(c, x, z));
  return d;
}
// Four terraces, 3 m apart, each joined by a short steep step.
function floorAt(x, z) {
  if (z > 86) return 3 * smoothstep(27, 33, x);
  if (z > 58 + W + 1) return 6 - 3 * smoothstep(75, 81, z);
  return 9 - 3 * smoothstep(15, 21, x);
}
function heightAt(x, z) {
  const o = out(x, z), base = floorAt(x, z);
  const cup = 0.6 * (1 - smoothstep(3.6, 12, Math.hypot(x - hole.x, z - hole.z)));
  if (o < 0.5) return base - cup;
  // Rock: up past the top of the wall straight away (so nothing gets stuck behind it), then the cave side.
  const lip = base + 3.8 * smoothstep(2, 3.4, o);
  return lerp(lip, Math.max(ROOF, base + 8) + fbm(x / 9, z / 9, seed) * 3 + Math.max(0, o - 12) * 0.5, smoothstep(2, 13, o));
}
function surfaceAt(x, z) {
  if (out(x, z) > 0.8) return SURF.ROCK;
  if (Math.hypot(x - hole.x, z - hole.z) < GREEN_R) return SURF.GREEN;
  if (z > -16 && z < 7) return SURF.TEE;
  const e = 1;
  return Math.abs(floorAt(x + e, z) - floorAt(x - e, z)) + Math.abs(floorAt(x, z + e) - floorAt(x, z - e)) > 0.2 ? SURF.PATH : SURF.FAIRWAY;
}
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ && out(x, z) < 44;

// Lane walls, with the mirrors taller, slick and lively.
const onMirror = (x, z) => corners.findIndex((c) => Math.abs(x - c.x) < W + 2 && Math.abs(z - c.z) < W + 2 && Math.abs(mirrorDist(c, x, z) - 0.5) < 0.35);
const decks = contourWalls({
  out, bounds, heightAt, h: 3,
  style: (x, z) => { const i = onMirror(x, z); return i < 0 ? null : { kind: 'mirror', mirror: i, h: 6, bounce: 1.25, friction: 0 }; },
});

// Crystal pins: lively bumpers that a wayward shot pings off.
const props = [];
for (const [x, z, r] of [[-5.5, 30, 1.2], [5.5, 40, 1.2], [27, 53, 1.3], [43, 90, 1.2], [53.5, 86, 1.2], [18, 114, 1.3], [16, 102, 1.1]]) props.push(post('crystalpin', x, z, heightAt(x, z), r, { high: 4, v: props.length }));
const rng = mulberry32(seed * 101);
const rockOk = (min, max) => (x, z) => { const o = out(x, z); return o > min && o < max && maskAt(x, z); };
scatter(props, rng, bounds, heightAt, { kind: 'crystals', count: 120, pad: 4, s0: 0.7, s1: 2.4, ok: rockOk(3, 30), y: -0.4 });
scatter(props, rng, bounds, heightAt, { kind: 'stalagmite', count: 60, pad: 4, s0: 0.8, s1: 2.2, ok: rockOk(5, 34), y: -0.4 });
scatter(props, rng, bounds, heightAt, { kind: 'glowcap', count: 60, pad: 3, s0: 0.7, s1: 1.6, ok: rockOk(2.4, 14), y: -0.2 });

const path = [[0, 0], [0, 58], [48, 58], [48, 108], [hole.x, hole.z]];
export default {
  id: 'crystal', name: 'Crystal Cavern', par: 4, theme: 'crystal', music: 'christmas', decor: 'crystal',
  describe: 'Bank shots underground. Bounce the ball off crystal mirrors to turn each corner as the lane zigzags down through four glowing terraces.',
  length: Math.round(pathLen(path)), bounds, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) },
  killY: -30, waterY: null, ponds: [], lakes: [], waters: [], path,
  // The arrow follows the lane: the straight line to the cup runs through solid rock.
  aimNear: 40, aimAhead: 24,
  cartPath: [[0, 14], [0, 50], [8, 58], [40, 58], [48, 66], [48, 100], [40, 108], [6, 108]],
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, inWater: () => false,
  props, decks, corners, roof: ROOF,
  look: {
    sky: ['#0a0716', '#160f2c', '#1d1440'], fog: ['#1a1238', 45, 300], sun: '#c9d8ff', sunDir: [0.25, 0.92, -0.3], hemi: ['#a99cf0', '#3a2c66', 1.45], sunI: 1.25,
    cliff: '#4d4170', clouds: { n: 0, y: [80, 120], color: '#ffffff' }, night: true, sea: true,
    surf: { [SURF.ROCK]: '#54487a', [SURF.FAIRWAY]: '#3f7f94', [SURF.GREEN]: '#4fcf9a', [SURF.TEE]: '#8f6be0', [SURF.PATH]: '#c9a35a', [SURF.ROUGH]: '#54487a' },
    flag: '#ffe14d',
    swatch: 'linear-gradient(#1a1238 40%, #ff6ae0 40% 48%, #54e8ff 48% 56%, #3f7f94 56%)',
  },
};
