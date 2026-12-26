// Koi Pond: the quiet corner of the yard. Time the bamboo deer scarer, then cross the pond by the stone bridge while the
// koi leap over it (or creep round the shore). Bank off the red board through the raked gravel, past the rake, and drop
// into the stream: the current does the rest. Rattle through the bamboo and finish on an island. Miss the stepping
// stones and the water carries the ball slowly round to the little beach on the far side.
import { SURF } from '../constants.js';
import { rectDist, solidsKit, pools, rect, disc, lanesDist, strips, cupDish } from './household.js';
import { basin, fence, lawn, planting, gardenFields } from './yard.js';

const tee = { x: 0, z: 0 }, hole = { x: 150, z: 8 };
const YARD = { x0: -56, x1: 208, z0: -46, z1: 202 };
const kit = solidsKit();

const POND = { x: 0, z: 102, r: 30, lane: 37 };
const BRIDGE = { hw: 6.5, z0: 70, z1: 134, h: 3.8 };
const ZEN = { x0: 13, x1: 75, z0: 155, z1: 181, path0: 162, path1: 174 };
const STREAM = { x0: 76, x1: 100, z0: 93, z1: 183 };
const GROVE = { x0: 75, x1: 163, z0: 61, z1: 87 };
const LAGOON = { x: hole.x, z: hole.z, lane: 42, r1: 39, r0: 15.5 };
const STONES = { hw: 4.4, z0: 20, z1: 50 };
const lanes = [
  rect(-13, 13, -20, 72), disc(POND.x, POND.z, POND.lane), rect(-13, 13, 132, 181), rect(-13, ZEN.x1, ZEN.z0, ZEN.z1), rect(75, 101, 61, 181),
  rect(GROVE.x0, GROVE.x1, GROVE.z0, GROVE.z1), rect(137, 163, 40, 87), disc(LAGOON.x, LAGOON.z, LAGOON.lane),
];
const laneDist = lanesDist(lanes);
const ringR = (x, z) => Math.hypot(x - LAGOON.x, z - LAGOON.z);
const waters = [
  basin((x, z) => Math.hypot(x - POND.x, z - POND.z) - POND.r, [-32, 32, 70, 134], { depth: 3.6, bank: 6, level: -1 }),
  basin((x, z) => rectDist(x, z, STREAM.x0, STREAM.x1, STREAM.z0, STREAM.z1), [75, 101, 92, 182], { depth: 3.6, bank: 6, level: -1 }),
  basin((x, z) => Math.max(ringR(x, z) - LAGOON.r1, LAGOON.r0 - ringR(x, z)), [110, 190, -32, 48], { depth: 3.4, bank: 6, level: -1 }),
];
const onBridge = (x, z) => Math.abs(x - POND.x) < BRIDGE.hw && z > BRIDGE.z0 && z < BRIDGE.z1;
const onStones = (x, z) => Math.abs(x - LAGOON.x) < STONES.hw && z > STONES.z0 && z < STONES.z1;
const bridgeY = (z) => BRIDGE.h * (1 - Math.abs((z - POND.z) / (BRIDGE.z1 - POND.z)) ** 1.4);

function heightAt(x, z) {
  if (onBridge(x, z)) return bridgeY(z);
  if (onStones(x, z)) return 0;
  const bed = Math.min(...waters.map((w) => w.bed(x, z)));
  return bed + lawn(x, z, laneDist(x, z), 41) + cupDish(hole, x, z, 0.5, 12);
}
function surfaceAt(x, z) {
  if (onBridge(x, z) || (onStones(x, z) && z < 47)) return SURF.BRIDGE;
  if (waters.some((w) => w.bed(x, z) < -0.05) && !(x > STREAM.x0 - 2 && x < STREAM.x1 + 2 && z > STREAM.z0 - 3 && z < STREAM.z0 + 1)) return SURF.ROCK;
  if (ringR(x, z) < LAGOON.r0 + 1) return SURF.GREEN;
  if (x > 14 && x < ZEN.x1 && z > ZEN.z0 && z < ZEN.z1) return z > ZEN.path0 && z < ZEN.path1 ? SURF.SNOW : SURF.SAND;
  if (Math.abs(x) < 12 && z > -16 && z < 6) return SURF.TEE;
  return laneDist(x, z) < 1 ? SURF.FAIRWAY : SURF.ROUGH;
}

// ------------------------------------------------------------------ colliders
fence(kit, YARD);
const GATES = [[13, 22], [-13, 145], [44, 155], [120, 87], [163, 52]];
kit.rails(lanes, {
  heightAt, open: (x, z) => GATES.some(([gx, gz]) => Math.hypot(x - gx, z - gz) < 1.4),
  style: (x, z, e) => (e.arc ? { kind: 'cobble', h: 2.4, t: 2 } : { kind: 'bamboo', h: 2.4, t: 1.8 }),
});
// The bridge's parapets follow the arch.
for (const s of [-1, 1]) for (let i = 0; i < 12; i++) {
  const L = (BRIDGE.z1 - BRIDGE.z0) / 12, z = BRIDGE.z0 + i * L, a = bridgeY(z + 0.01), b = bridgeY(z + L - 0.01);
  kit.decks.push({ x: POND.x + s * (BRIDGE.hw - 0.3), y: (a + b) / 2 + 0.7, z: z + L / 2, yaw: 0, pitch: -Math.atan2(b - a, L), hx: 0.4, hy: 1.1, hz: Math.hypot(L, b - a) / 2 + 0.05, kind: 'parapet', slick: true, bounce: 0.7 });
}
// Red boards in the corners: a straight ball comes off each one straight down the next lane.
kit.bank(-13.7, 154.3, 13.7, 181.7, { kind: 'lacquer' });
kit.bank(74.3, 87.7, 101.7, 60.3, { kind: 'lacquer' });
kit.bank(136.3, 87.7, 163.7, 60.3, { kind: 'lacquer' });
// Bonsai pots and lanterns narrow the walk round the shore.
const bonsai = [[-33, 92, 2.2], [33, 112, 2.2], [-31, 119, 1.9], [31, 86, 1.9]].map(([x, z, r], v) => ({ x, z, r, v }));
for (const b of bonsai) kit.cyl(b.x, b.z, b.r, 5, { bounce: 0.6 });
const zenRocks = [[27, 158, 1.9], [60, 178, 2.3], [66, 157.5, 1.6]].map(([x, z, r]) => ({ x, z, r }));
for (const r of zenRocks) kit.ball(r.x, r.r * 0.4, r.z, r.r, { bounce: 0.7 });
const midRock = { x: 88, z: 142, r: 3.8 };
kit.cyl(midRock.x, midRock.z, midRock.r, 6.5, { y: -3.6, bounce: 0.5 });
// The bamboo grove: springy canes. Straight down the middle looks open, and is not.
const canes = [[106, 67.5], [106, 80.5], [113, 74], [120, 66.5], [120, 81.5], [127, 74]].map(([x, z], v) => ({ x, z, r: 1.1, v }));
for (const c of canes) kit.cyl(c.x, c.z, c.r, 16, { bounce: 1.1 });
const lantern = { x: 157.5, z: 2, r: 1.7 };
kit.cyl(lantern.x, lantern.z, lantern.r, 6, { bounce: 0.5 });
const teahouse = { x: 30, z: 26, hx: 9, hz: 9, h: 16 };
kit.box(teahouse.x - teahouse.hx, teahouse.x + teahouse.hx, -2, teahouse.h, teahouse.z - teahouse.hz, teahouse.z + teahouse.hz);
const maple = { x: 122, z: 128, r: 3 }, willow = { x: -34, z: 34, r: 3 };
for (const t of [maple, willow]) kit.cyl(t.x, t.z, t.r, 22, { y: -1 });

// ------------------------------------------------------------------ moving parts
const SCARER = { x: 14.2, y: 2.1, z: 36, len: 26 };
const KOI = { r: 13, y: -6.4 };
const movers = [
  // The deer scarer: a bamboo pipe that lies across the lane until it fills, tips up, empties and drops again.
  { id: 'scarer', x: SCARER.x, y: SCARER.y, z: SCARER.z, axis: { x: 0, y: 0, z: 1 }, phase: -0.42, swing: 0.42, hold: 1.7, period: 7, boxes: [{ x: -SCARER.len / 2, y: 0, z: 0, hx: SCARER.len / 2, hy: 1, hz: 1 }] },
  // Koi leap right over the bridge, one from each side.
  { id: 'koi', x: POND.x, y: KOI.y, z: 95, axis: { x: 0, y: 0, z: 1 }, spin: 1.15, phase: 0, boxes: [{ x: KOI.r, y: 0, z: 0, hx: 1.1, hy: 2.5, hz: 1 }] },
  { id: 'koi', x: POND.x, y: KOI.y, z: 110, axis: { x: 0, y: 0, z: 1 }, spin: -1.15, phase: 2.6, boxes: [{ x: KOI.r, y: 0, z: 0, hx: 1.1, hy: 2.5, hz: 1 }] },
  { id: 'rake', x: 46, y: 0, z: 159.5, slide: { x: 0, y: 0, z: 17 }, period: 5.5, boxes: [{ x: 0, y: 1.3, z: 0, hx: 0.7, hy: 1.2, hz: 3.6 }] },
  // Mother duck and her ducklings paddle across the stream.
  { id: 'duck', x: 79.5, y: -0.1, z: 118, slide: { x: 17, y: 0, z: 0 }, period: 8, boxes: [{ x: 0, y: 0.6, z: 0, r: 2.4 }, { x: 0, y: 0.1, z: 4, r: 1.2 }, { x: 0, y: 0.1, z: 6.8, r: 1.2 }] },
  { id: 'frog', x: 141, y: 0, z: 33, slide: { x: 18, y: 0, z: 0 }, period: 6.5, boxes: [{ x: 0, y: 1.7, z: 0, r: 2.1 }] },
];

const push = strips([{ x0: STREAM.x0 - 1, x1: STREAM.x1 + 1, z0: 88, z1: 177, x: 0, z: -1, a: 26, max: 13 }]);
// The pond drifts towards the far shore. The lagoon turns round the island and washes up on its little beach.
const BEACH = { a: -Math.PI / 2, half: 0.42 };
function ballPush(x, z) {
  const px = x - POND.x, pz = z - POND.z;
  if (Math.hypot(px, pz) < POND.r + 2 && !onBridge(x, z)) {
    const tx = -px * 0.5, tz = 44 - pz, n = Math.hypot(tx, tz);
    return { x: tx / n, z: tz / n, a: 24, max: 8 };
  }
  const dx = x - LAGOON.x, dz = z - LAGOON.z, r = Math.hypot(dx, dz);
  if (r < LAGOON.r1 && r > LAGOON.r0 - 1 && !onStones(x, z)) {
    const ux = dx / r, uz = dz / r, a = Math.atan2(dz, dx) - BEACH.a, off = Math.atan2(Math.sin(a), Math.cos(a));
    if (Math.abs(off) < BEACH.half) return { x: -ux, z: -uz, a: 34, max: 8 };
    const s = off > 0 ? -1 : 1, k = (r - 26) * 0.05, n = Math.hypot(1, k); // either way round, whichever is shorter
    return { x: (-uz * s - ux * k) / n, z: (ux * s - uz * k) / n, a: 24, max: 9 };
  }
  return push(x, z);
}

const props = planting({
  yard: YARD, laneDist, heightAt, seed: 515, clear: [{ ...teahouse, r: 13 }, { ...maple, r: 6 }, { ...willow, r: 6 }],
  kinds: [['bush', 26, 3, 5, 12, 9], ['rock', 34, 1.4, 3, 4.5, 6], ['flowers', 40, 3, 5, 4, 4], ['plant', 60, 2.6, 4.6, 4, 4], ['grass', 180, 2, 4, 2.8, 2]],
});
const path = [[0, 0], [0, 168], [88, 168], [88, 74], [150, 74], [150, 8]];
const cartPath = [[0, 0], [0, 58], [0, 70], [0, 134], [0, 150], [16, 164], [40, 168], [70, 168], [81, 160], [81, 142], [88, 124], [88, 92], [94, 76], [100, 74], [106, 74], [113, 80.5], [120, 74], [127, 81], [136, 75], [148, 66], [150, 48], [150, 24]];

export default {
  id: 'koipond', name: 'Koi Pond', par: 6, theme: 'yard', music: 'sky', decor: 'koipond', loft: 0.25, roll: 0.8, aimNear: 40, aimAhead: 34,
  describe: 'A water garden with a mind of its own. Wait for the deer scarer, cross under the leaping koi, ride the stream and hop the stepping stones to the island.',
  look: {
    sky: ['#5aa6d8', '#ffd3dc', '#fff0e2'], fog: ['#f6dcdc', 280, 1000], sun: '#ffe6cc', sunDir: [0.45, 0.62, 0.4], hemi: ['#fff0f2', '#6c9a5c', 1.05], sunI: 2.1,
    cliff: '#8a8f94', clouds: { n: 14, y: [80, 130], color: '#fff2f4' }, sea: true, flag: '#e8453a',
    surf: { [SURF.ROUGH]: '#4e9450', [SURF.FAIRWAY]: '#7cc466', [SURF.TEE]: '#d9cdb4', [SURF.GREEN]: '#9ade74', [SURF.ROCK]: '#5f9fa0', [SURF.SAND]: '#efe6d2', [SURF.SNOW]: '#b4b2ae', [SURF.BRIDGE]: '#bdb8b0' },
    tint(x, z, s) {
      if (s === SURF.SAND) return Math.floor(z / 2) & 1 ? '#efe6d2' : '#e2d6bc';
      if (s === SURF.SNOW) return (Math.floor(x / 6) + Math.floor(z / 4)) % 2 ? '#bab8b4' : '#a9a7a4';
      if (s === SURF.TEE) return (Math.floor((x + 40) / 4) + Math.floor((z + 40) / 8)) % 2 ? '#dccf9e' : '#cfc08c';
      if (s === SURF.ROCK) return '#4f9496';
      return null;
    },
    swatch: 'linear-gradient(#ffd3dc 42%, #e8453a 42% 50%, #58b8c8 50% 78%, #7cc466 78%)',
  },
  ...gardenFields(YARD, path), tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, cartPath,
  heightAt, surfaceAt, outOfPlay: (x, z) => laneDist(x, z) > 2, ...pools(waters), props, decks: kit.decks, solids: kit.solids, movers, ballPush,
  // For the decor module.
  yard: YARD, pond: POND, bridge: { ...BRIDGE, y: bridgeY }, zen: ZEN, stream: STREAM, lagoon: LAGOON, stones: STONES, scarer: SCARER, koi: KOI, bonsai, zenRocks, midRock, canes, lantern, teahouse, maple, willow, laneDist,
};
