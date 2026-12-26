// Campout: a night under canvas at the bottom of the yard. Roll over the sleeping bags and through the tent, but not
// straight out of the back, because the campfire is waiting. Get round it past the marshmallow sticks, sneak by the
// raccoons, and cross the ditch by the log or with one bounce of the airbed. The cup is up on the stargazing hill.
import { SURF } from '../constants.js';
import { smoothstep } from '../math.js';
import { solidsKit, DRY, rect, disc, lanesDist, cupDish } from './household.js';
import { fence, lawn, planting, gardenFields } from './yard.js';

const tee = { x: 0, z: 0 }, hole = { x: 92, z: -14 };
const YARD = { x0: -58, x1: 152, z0: -48, z1: 226 };
const kit = solidsKit();

const TENT = { hw: 17, z0: 89, z1: 139, h: 25, door: 5, flap: 6.5 };
const FIRE = { x: 0, z: 176, r: 39, pit: 5.2, ring: 7.6 };
const TRAIL = { x0: 30, x1: 113, z0: 163, z1: 189 };
const DITCH = { z0: 116, z1: 138, depth: 3, bank: 7 };
const LOG = { x: 93, hw: 3.2 };
const HILL = { x: 100, z: -8, r: 26, h: 5, z0: 14, z1: 40 };
const lanes = [
  rect(-13, 13, -20, 91), rect(-TENT.hw, TENT.hw, TENT.z0, TENT.z1), disc(FIRE.x, FIRE.z, FIRE.r), rect(TRAIL.x0, TRAIL.x1, TRAIL.z0, TRAIL.z1), rect(87, 113, 10, 189), disc(HILL.x, HILL.z, HILL.r),
];
const laneDist = lanesDist(lanes);
// Three sleeping bags lie across the way to the tent.
const bags = [[42, 1.7], [54, 2.1], [66, 1.7]].map(([z, h], v) => ({ z, h, half: 5, v }));
const bagY = (z) => bags.reduce((y, b) => { const u = Math.abs(z - b.z) / b.half; return u < 1 ? Math.max(y, b.h * Math.cos((u * Math.PI) / 2) ** 1.4) : y; }, 0);
const onLog = (x, z) => Math.abs(x - LOG.x) < LOG.hw && z > DITCH.z0 && z < DITCH.z1;
const hillY = (x, z) => HILL.h * (1 - smoothstep(HILL.z0, HILL.z1, z));
function heightAt(x, z) {
  const out = laneDist(x, z);
  let y = 0;
  if (Math.abs(x) < 13.8 && z < 80) y = bagY(z);
  if (x > 60 && z < HILL.z1) y = Math.max(0, hillY(x, z) - 0.55 * Math.max(0, out - 2));
  if (x > 86 && x < 114.5 && z > DITCH.z0 && z < DITCH.z1 && !onLog(x, z)) y = -DITCH.depth * smoothstep(0, DITCH.bank, Math.min(z - DITCH.z0, DITCH.z1 - z));
  return y + lawn(x, z, out, 88) + cupDish(hole, x, z, 0.5, 12);
}
function surfaceAt(x, z) {
  if (onLog(x, z)) return SURF.BRIDGE;
  if (laneDist(x, z) > 1) return SURF.ROUGH;
  if (x > 86 && z > DITCH.z0 + 2 && z < DITCH.z1 - 2) return SURF.ROCK;
  if (Math.hypot(x - HILL.x, z - HILL.z) < HILL.r - 1.5) return SURF.GREEN;
  if (Math.abs(x) < TENT.hw + 1 && z > TENT.z0 - 1 && z < TENT.z1 - 1) return SURF.SNOW; // groundsheet
  if (Math.abs(x) < 13 && bagY(z) > 0.03 && z > 30 && z < 80) return SURF.MAT; // slippery nylon
  if (Math.hypot(x - FIRE.x, z - FIRE.z) < 14) return SURF.PATH;
  if (Math.abs(x) < 12 && z > -16 && z < 6) return SURF.TEE;
  return SURF.FAIRWAY;
}

// ------------------------------------------------------------------ colliders
fence(kit, YARD);
const GATES = [[-13, 24], [-27.6, 203.6], [60, 163], [113, 90]];
kit.rails(lanes, {
  heightAt, open: (x, z) => GATES.some(([gx, gz]) => Math.hypot(x - gx, z - gz) < 1.6),
  style: (x, z, e) => {
    if (z > TENT.z0 - 0.5 && z < TENT.z1 + 0.5 && Math.abs(x) < TENT.hw + 1 && Math.abs(x) > 12.5) return Math.abs(e.nx) > 0.5 ? { kind: 'canvas', h: 4, t: 1, bounce: 0.5 } : null;
    return { kind: 'lograil', h: 2.4, t: 2 };
  },
});
// The tent's two ends, each with a way through.
for (const [z, open] of [[TENT.z0, TENT.door], [TENT.z1, TENT.flap]]) for (const s of [-1, 1]) kit.box(s < 0 ? -TENT.hw - 1 : open, s < 0 ? -open : TENT.hw + 1, 0, 9, z - 0.5, z + 0.5, 'tentend', { slick: true, bounce: 0.5 });
const tentPole = { x: 0, z: 108, r: 0.9 }, pack = { x: 9.5, z: 121, r: 3.2 }, boots = { x: -10, z: 104, r: 2.6 };
kit.cyl(tentPole.x, tentPole.z, tentPole.r, 24, { bounce: 0.8 });
kit.cyl(pack.x, pack.z, pack.r, 7, { bounce: 0.4 });
kit.cyl(boots.x, boots.z, boots.r, 5, { bounce: 0.5 });
// Stones ring the fire, with a gap on the side the tent faces. Straight on is a trap.
const stones = [];
for (let i = 0; i < 13; i++) { const a = (i / 13) * Math.PI * 2 + Math.PI / 2 + Math.PI / 13; if (Math.sin(a) > -0.86) stones.push({ x: FIRE.x + Math.cos(a) * FIRE.ring, z: FIRE.z + Math.sin(a) * FIRE.ring, r: 1.75, v: i }); }
for (const s of stones) kit.ball(s.x, 0.7, s.z, s.r, { bounce: 0.8 });
const lost = (x, y, z) => Math.hypot(x - FIRE.x, z - FIRE.z) < FIRE.pit && y < 3.2;
const seats = [[-26, 158, 0.6], [-27, 192, -0.6], [12, 207, -1.25]].map(([x, z, yaw]) => ({ x, z, yaw, hx: 1.6, hy: 1.6, hz: 6 }));
for (const s of seats) kit.decks.push({ x: s.x, y: s.hy, z: s.z, yaw: s.yaw, pitch: 0, hx: s.hx, hy: s.hy, hz: s.hz, kind: 'seat', slick: true, bounce: 0.7 });
kit.bank(86.3, 189.7, 113.7, 162.3, { kind: 'plankbank' });
const coolbox = { x: 100, z: 92, hx: 4.4, hy: 2.6, hz: 2.8 }, chairs = [{ x: 91.5, z: 74, r: 2.6, yaw: 0.5 }, { x: 108.5, z: 70, r: 2.6, yaw: -0.4 }];
kit.box(coolbox.x - coolbox.hx, coolbox.x + coolbox.hx, 0, coolbox.hy * 2, coolbox.z - coolbox.hz, coolbox.z + coolbox.hz, 'coolbox', { slick: true, bounce: 0.6 });
for (const c of chairs) kit.cyl(c.x, c.z, c.r, 6, { bounce: 0.4 });
const telescope = { x: 111, z: -16, r: 2 }, flask = { x: 84, z: -2, r: 1.5 };
kit.cyl(telescope.x, telescope.z, telescope.r, 9, { y: HILL.h, bounce: 0.6 });
kit.cyl(flask.x, flask.z, flask.r, 5, { y: HILL.h, bounce: 0.7 });
const oak = { x: -36, z: 118, r: 5 }, bins = [{ x: 60, z: 199, r: 4.5 }, { x: 72, z: 200, r: 4.5 }], van = { x: 46, z: 60, hx: 11, hz: 24, h: 24 };
kit.cyl(oak.x, oak.z, oak.r, 30, { y: -1 });
for (const b of bins) kit.cyl(b.x, b.z, b.r, 14, { y: -1 });
kit.box(van.x - van.hx, van.x + van.hx, -2, van.h, van.z - van.hz, van.z + van.hz);

// ------------------------------------------------------------------ moving parts and the airbed
const STICKS = { r0: 12, r1: 33, n: 3, spin: 0.42 };
const raccoon = (x, z, d, period, offset) => ({ id: 'raccoon', x, y: 0, z, slide: { x: 0, y: 0, z: d }, period, offset, boxes: [{ x: 0, y: 1.6, z: 0, hx: 1.3, hy: 1.5, hz: 2.6 }] });
const movers = [
  // The back flap of the tent lifts and drops in the breeze.
  { id: 'flap', x: 0, y: 9, z: TENT.z1 + 0.3, axis: { x: 1, y: 0, z: 0 }, phase: -0.6, swing: 0.6, hold: 1.6, period: 6, boxes: [{ x: 0, y: -4.3, z: 0, hx: TENT.flap - 0.3, hy: 4.2, hz: 0.25 }] },
  { id: 'sticks', x: FIRE.x, y: 0, z: FIRE.z, axis: { x: 0, y: 1, z: 0 }, spin: STICKS.spin, boxes: Array.from({ length: STICKS.n }, (_, i) => { const a = (i / STICKS.n) * Math.PI * 2, r = (STICKS.r0 + STICKS.r1) / 2; return { x: Math.sin(a) * r, y: 1.6, z: Math.cos(a) * r, hx: 0.5, hy: 0.5, hz: (STICKS.r1 - STICKS.r0) / 2, q: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) } }; }) },
  raccoon(50, 167, 18, 4.4, 0), raccoon(64, 167, 18, 5.6, 0.35), raccoon(78, 167, 18, 4, 0.6),
];
const pads = [{ x: 106.5, z: 147, r: 4, y: 0, to: { x: 100, z: 56, y: 0 }, T: 2.8 }];

const props = planting({
  yard: YARD, laneDist, heightAt, seed: 77, clear: [{ ...oak, r: 9 }, { ...van, r: 27 }, ...bins],
  kinds: [['bush', 22, 3, 5, 12, 9], ['rock', 24, 1.4, 2.8, 4.5, 6], ['flowers', 34, 3, 5, 4, 4], ['plant', 44, 2.6, 4.4, 4, 4], ['grass', 180, 2, 4, 2.8, 2]],
});
const path = [[0, 0], [0, 138], [18, 152], [28, 170], [40, 176], [100, 176], [100, 10], [92, -14]];
const cartPath = [[0, 0], [0, 84], [2, 96], [6, 108], [1, 122], [0, 134], [2, 146], [18, 154], [27, 166], [38, 176], [92, 176], [96, 166], [93, 150], [93, 138], [93, 116], [92, 104], [92, 90], [100, 78], [100, 60], [100, 10], [95, -4]];

export default {
  id: 'campout', name: 'Campout', par: 7, theme: 'yard', music: 'haunted', decor: 'campout', loft: 0.25, roll: 0.8, aimNear: 36, aimAhead: 32,
  describe: 'Midnight at the bottom of the yard. Over the sleeping bags, through the tent, round the campfire and past the raccoons to a cup under the stars.',
  look: {
    sky: ['#0a1236', '#26397c', '#5a5a9c'], fog: ['#2a3a72', 150, 620], sun: '#b9c9ff', sunDir: [-0.5, 0.7, -0.35], hemi: ['#8fa2ea', '#2f4a3a', 1.2], sunI: 1.25,
    cliff: '#4a4a52', clouds: { n: 0 }, sea: true, night: true, aurora: false, flag: '#ffd23f',
    surf: { [SURF.ROUGH]: '#2f6a40', [SURF.FAIRWAY]: '#4f9a54', [SURF.TEE]: '#5aa0c8', [SURF.GREEN]: '#5a6ac8', [SURF.PATH]: '#8a7058', [SURF.ROCK]: '#6a5240', [SURF.SNOW]: '#c87a3a', [SURF.BRIDGE]: '#8a6242', [SURF.MAT]: '#c8504a' },
    tint(x, z, s) {
      if (z > bags[0].z - 6 && z < bags[2].z + 6 && Math.abs(x) < 14 && s !== SURF.ROUGH) return Math.floor((x + 40) / 4) & 1 ? '#3b4a7c' : '#435389'; // the blanket under the bags
      if (s === SURF.GREEN) return (Math.floor(x / 4) + Math.floor(z / 4)) % 2 ? '#5667c4' : '#6b7bd6';
      if (s === SURF.TEE) return (Math.floor(x / 4) + Math.floor(z / 4)) % 2 ? '#4f94bc' : '#d8ecf4';
      if (s === SURF.SNOW) return '#b8743c';
      return null;
    },
    swatch: 'linear-gradient(#26397c 45%, #ff9a3a 45% 58%, #4f9a54 58%)',
  },
  ...gardenFields(YARD, path), ...DRY, tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, cartPath, lost,
  heightAt, surfaceAt, outOfPlay: (x, z) => laneDist(x, z) > 2, props, decks: kit.decks, solids: kit.solids, movers, pads, lowG: 1,
  // For the decor module.
  yard: YARD, tent: TENT, fire: FIRE, trail: TRAIL, ditch: DITCH, log: LOG, hill: HILL, bags, tentPole, pack, boots, stones, seats, coolbox, chairs, telescope, flask, oak, bins, van, sticks: STICKS, laneDist,
};
