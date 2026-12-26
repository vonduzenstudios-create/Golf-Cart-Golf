// Meteor Night: the last night of the dinosaurs, with a comet overhead. Five puzzles:
//   1. Three small craters in the first lane bend every shot. Read the slopes, or the ball ends up in one.
//   2. A herd of triceratops gallops round and round a ring. The lane crosses its track twice, with a safe island between.
//   3. Meteors land on three marked targets, over and over. Cross each one while it is quiet.
//   4. The great crater. You come in at one side and leave at another, a quarter turn round, with a meteorite in the middle.
//      Send the ball round the wall hard enough to climb out again.
//   5. A ring of triceratops guards the young one by the cup, walking slowly round it. Putt between them.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, lerp, smoothstep, mulberry32 } from '../math.js';
import { rect, disc, teeBox, pathLen, contourWalls, scatter, post, inGate, cutCorners, onCut } from './wild.js';

const seed = 65;
const W = 9;
const tee = { x: 0, z: 0 };
const DENTS = [{ x: -3.4, z: 28, r: 7.5, d: 1.5 }, { x: 4, z: 46, r: 7.5, d: 1.5 }, { x: -3, z: 63, r: 7, d: 1.4 }];
const HERD = { x: 0, z: 118, r: 27, w: 3.4, spin: 0.34, at: [0, 0.62, Math.PI, Math.PI + 0.62] };
const TURN = { x: 0, z: 176 };
const corners = [{ x: TURN.x, z: TURN.z, nx: -1, nz: 1 }];
const STRIKES = [{ x: 24, z: 172.5, offset: 0 }, { x: 40, z: 179.5, offset: 0.36 }, { x: 56, z: 174, offset: 0.7 }];
const CRATER = { x: 104, z: 190, r: 27, flat: 7, d: 4, exit: 122 };
const GUARD = { x: CRATER.exit, z: 270, r: 12.5, n: 5, spin: 0.2 };
const GREEN = { x: GUARD.x, z: GUARD.z, r: 23 };
const hole = { x: GREEN.x, z: GREEN.z };
const bounds = { minX: -84, maxX: 208, minZ: -66, maxZ: 352 };

const out = (x, z) => cutCorners(Math.min(
  teeBox(x, z, W), rect(x, z, -W, W, -20, 92), disc(x, z, HERD.x, HERD.z, 14), rect(x, z, -W, W, 90, TURN.z + W),
  rect(x, z, -W, CRATER.x - 14, TURN.z - W, TURN.z + W), disc(x, z, CRATER.x, CRATER.z, CRATER.r),
  rect(x, z, CRATER.exit - W, CRATER.exit + W, CRATER.z + 14, GREEN.z), disc(x, z, GREEN.x, GREEN.z, GREEN.r),
), corners, W, x, z);
const herdR = (x, z) => Math.hypot(x - HERD.x, z - HERD.z);
const onTrack = (x, z) => Math.abs(herdR(x, z) - HERD.r) < HERD.w + 1.6;
const craterR = (x, z) => Math.hypot(x - CRATER.x, z - CRATER.z);

function heightAt(x, z) {
  const o = out(x, z);
  // Open country, burnt and rolling. Flat where the herd runs.
  let h = smoothstep(1.5, 12, o) * (fbm(x / 20, z / 20, seed) * 3 + 1.2) + Math.min(34, (Math.max(0, o - 26) / 8) ** 2 * 1.4);
  h *= smoothstep(HERD.w + 1, HERD.w + 9, Math.abs(herdR(x, z) - HERD.r));
  for (const c of DENTS) {
    const r = Math.hypot(x - c.x, z - c.z) / c.r;
    if (r < 1.5) h += -c.d * (1 - smoothstep(0.1, 1, r)) + 0.3 * Math.max(0, 1 - Math.abs(r - 1.08) / 0.4);
  }
  // A bowl whose sides get steeper all the way up, then a thrown-up rim outside the walls.
  const r = craterR(x, z);
  if (r < CRATER.r + 14) {
    h -= CRATER.d * (1 - Math.min(1, Math.max(0, r - CRATER.flat) / (CRATER.r - 1.5 - CRATER.flat)) ** 1.8);
    h += 3.4 * smoothstep(1, 5, o) * (1 - smoothstep(CRATER.r + 4, CRATER.r + 14, r));
  }
  h -= 0.7 * (1 - smoothstep(3.6, 9, Math.hypot(x - hole.x, z - hole.z)));
  return h;
}
function surfaceAt(x, z) {
  if (disc(x, z, GREEN.x, GREEN.z, GREEN.r) < 0) return SURF.GREEN;
  if (Math.abs(x) < 11.5 && z > -20 && z < 7) return SURF.TEE;
  if (onTrack(x, z) && out(x, z) < 1.2) return SURF.PATH;
  return out(x, z) < 0.8 ? SURF.FAIRWAY : SURF.ROUGH;
}
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ && out(x, z) < 60;

const gates = [{ x: 11, z: 6, r: 2.4 }, { x: -11, z: 6, r: 2.4 }];
const rails = [];
const decks = contourWalls({
  out, bounds, heightAt, rails, step: 1.6, skip: (x, z) => inGate(gates, x, z) || onTrack(x, z),
  style: (x, z) => (onCut(corners, W, x, z) >= 0 ? { kind: 'slab', h: 4, bounce: 1.3, slick: true } : craterR(x, z) < CRATER.r + 2 ? { kind: 'craterwall', h: 3, bounce: 0.25, slick: true } : null),
});

const SKY = 26;
const movers = [
  // The herd: four of them, in two pairs, fixed to one great wheel.
  { id: 'herd', x: HERD.x, y: 2.3, z: HERD.z, axis: { x: 0, y: 1, z: 0 }, spin: HERD.spin, phase: 0, boxes: HERD.at.map((a) => ({ x: Math.cos(a) * HERD.r, y: 0, z: -Math.sin(a) * HERD.r, hx: 1.9, hy: 1.7, hz: 3.8, q: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) } })) },
  ...STRIKES.map((s, n) => ({ id: 'meteor', n, x: s.x, y: SKY + 1.9, z: s.z, slide: { x: 0, y: -SKY, z: 0 }, piston: true, period: 5, offset: s.offset, boxes: [{ x: 0, y: 0, z: 0, r: 2.5 }] })),
  // The guards face outwards.
  { id: 'guard', x: GUARD.x, y: 2.1, z: GUARD.z, axis: { x: 0, y: 1, z: 0 }, spin: GUARD.spin, phase: 0, boxes: Array.from({ length: GUARD.n }, (_, i) => { const a = (i / GUARD.n) * Math.PI * 2; return { x: Math.sin(a) * GUARD.r, y: 0, z: Math.cos(a) * GUARD.r, hx: 1.8, hy: 1.6, hz: 3.4, q: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) } }; }) },
];

const props = [];
props.push(post('meteorite', CRATER.x, CRATER.z, heightAt(CRATER.x, CRATER.z), 3.2, { bounce: 1 }));
for (const [x, z] of [[-6.4, 118], [6.4, 118]]) props.push(post('boulder', x, z, heightAt(x, z), 1.7, { v: props.length }));
const rng = mulberry32(seed * 101);
const wildOk = (min, max) => (x, z) => { const o = out(x, z); return o > min && o < max && maskAt(x, z) && !(Math.abs(herdR(x, z) - HERD.r) < 9); };
scatter(props, rng, bounds, heightAt, { kind: ['palm', 'deadtree', 'deadtree'], count: 100, pad: 8, s0: 1.1, s1: 2, ok: wildOk(6, 54) });
scatter(props, rng, bounds, heightAt, { kind: 'ember', count: 40, pad: 8, s0: 1, s1: 2, ok: wildOk(3.4, 34) });
scatter(props, rng, bounds, heightAt, { kind: 'fern', count: 90, pad: 3.6, s0: 0.8, s1: 1.8, ok: wildOk(2.8, 34) });
scatter(props, rng, bounds, heightAt, { kind: 'rock', count: 44, pad: 6, s0: 0.8, s1: 2.2, ok: wildOk(4, 50) });

const path = [[0, 0], [0, TURN.z], [CRATER.x, TURN.z - 2], [CRATER.x + 13, CRATER.z - 12], [CRATER.x + 19, CRATER.z], [CRATER.exit, CRATER.z + 26], [hole.x, hole.z]];
export default {
  id: 'meteor', name: 'Meteor Night', par: 6, theme: 'meteor', music: 'haunted', decor: 'meteor',
  describe: 'Cross a triceratops stampede, run the gauntlet of falling meteors, swing round the inside of a great crater and putt through the guard round the cup.',
  length: Math.round(pathLen(path)), bounds, cell: 2, loft: 0.22, roll: 0.3, aimNear: 26, aimAhead: 24,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) },
  killY: -30, waterY: null, ponds: [], lakes: [], waters: [],
  outOfPlay: (x, z) => out(x, z) > 2.5,
  path, cartPath: [[0, 14], [0, 60], [0, 82], [0, 118], [0, 164], [10, 176], [18, 181], [32, 170], [48, 170], [66, 181], [84, 176], [104, 173], [118, 178], [123, 192], [122, 216], [122, 244], [hole.x, hole.z - 5]],
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, inWater: () => false,
  props, decks, rails, movers, corners,
  out, dents: DENTS, herd: HERD, onTrack, strikes: STRIKES, strikeSky: SKY, crater: CRATER, guard: GUARD, green: GREEN,
  look: {
    sky: ['#0d0a2a', '#5a2a5e', '#ff8a4a'], fog: ['#7a4664', 130, 600], sun: '#ffc49a', sunDir: [0.5, 0.7, -0.45], hemi: ['#c9a8e8', '#8a5f58', 1.75], sunI: 1.8,
    cliff: '#5c4048', clouds: { n: 12, y: [90, 140], color: '#7a4268' }, night: true, aurora: false,
    surf: { [SURF.ROUGH]: '#6b8560', [SURF.FAIRWAY]: '#7fae66', [SURF.GREEN]: '#8fcf74', [SURF.TEE]: '#a8503a', [SURF.PATH]: '#a87858', [SURF.ROCK]: '#5c4048' },
    flag: '#ffe14d',
    swatch: 'linear-gradient(#2a1848 26%, #ff8a4a 26% 40%, #4f6248 40% 56%, #6f9a5a 56% 82%, #ff5a2c 82%)',
  },
};
