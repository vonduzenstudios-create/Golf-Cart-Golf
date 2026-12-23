// Castle Siege: storm a castle on its own island. From the siege camp a palisade lane runs to the moat, where a
// drawbridge rises and falls on a timer. Miss it and the ball floats in the moat (playable, but it costs you). Past the
// gatehouse a spinning jousting quintain guards the courtyard, and the cup sits up on the castle mound. The brave can
// bank a ball behind the mantlet onto the trebuchet, which throws it clean over the walls.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, smoothstep, lerp, mulberry32 } from '../math.js';
import { collector, cupDish, polyLen, roundRectDist, rectDist } from './adventure-kit.js';

const tee = { x: 0, z: 0 };
const hole = { x: 0, z: 156 };
const LANE = { hw: 16, z0: -22, z1: 54 };
const LAKE_Y = -1.2;
const MOAT = { x: 36, z0: 56, z1: 80, bed: -3.6 };
const CASTLE = { x: 34, z0: 80, z1: 179, t: 3, h: 11, gate: 5.5, gateH: 9 };
const ISLE = { x0: -39, x1: 39, z0: -36, z1: 185 };
const MOUND = { y: 2.2, r0: 13, r1: 24 };

const { decks, solids, box, wall, post, hull } = collector();
const maskAt = (x, z) => roundRectDist(x, z, ISLE, 14) < fbm(x / 9, z / 9, 5) * 1.5;
const inCastle = (x, z) => Math.abs(x) < CASTLE.x + CASTLE.t && z > CASTLE.z0;

function heightAt(x, z) {
  if (z > MOAT.z0 && z < MOAT.z1) {
    const k = Math.min(smoothstep(MOAT.z0, MOAT.z0 + 10, z), 1 - smoothstep(MOAT.z1 - 6, MOAT.z1, z), 1 - smoothstep(MOAT.x - 6, MOAT.x, Math.abs(x)));
    return MOAT.bed * k;
  }
  if (inCastle(x, z)) return MOUND.y * (1 - smoothstep(MOUND.r0, MOUND.r1, Math.hypot(x - hole.x, z - hole.z))) + cupDish(x, z, hole);
  // Meadow either side of the lane: level at the palisade, then rolling a little.
  const k = smoothstep(LANE.hw + 1, LANE.hw + 9, Math.abs(x)) * (1 - smoothstep(MOAT.z0 - 12, MOAT.z0 - 2, z));
  return (0.9 + fbm(x / 15, z / 15, 8) * 1.1) * k;
}
function surfaceAt(x, z) {
  if (inCastle(x, z)) return Math.hypot(x - hole.x, z - hole.z) < MOUND.r0 ? SURF.GREEN : z < CASTLE.z0 + 4 || Math.abs(x) > 22 ? SURF.PATH : SURF.FAIRWAY;
  if (z > MOAT.z0 + 1) return SURF.ROCK;
  if (Math.abs(x) > LANE.hw || z < LANE.z0) return SURF.ROUGH;
  return Math.abs(x) < 10 && z > -16 && z < 6 ? SURF.TEE : SURF.FAIRWAY;
}

// The moat: everywhere the ground is below the lake.
const WET = { x0: -33.6, x1: 33.6, z0: 59.9, z1: 77.7 };
const moatDist = (x, z) => (rectDist(x, z, WET) || -Math.min(x - WET.x0, WET.x1 - x, z - WET.z0, WET.z1 - z));
const waters = [{ level: LAKE_Y, depth: LAKE_Y - MOAT.bed, box: { minX: -37, maxX: 37, minZ: 57, maxZ: 80 }, contains: (x, z) => moatDist(x, z) < 0, dist: moatDist }];

// ------------------------------------------------------------------ colliders
// Palisade round the siege camp, with cart gates.
for (const s of [-1, 1]) wall(s * LANE.hw, LANE.z0, s * LANE.hw, LANE.z1, 'palisade', { h: 2.2, gates: [24, 46, 66] });
wall(-LANE.hw, LANE.z0, LANE.hw, LANE.z0, 'palisade');

// Castle walls, their feet in the moat, and the gatehouse.
const C = CASTLE, FOOT = -4.5;
for (const s of [-1, 1]) {
  const x0 = Math.min(s * C.gate, s * (C.x + C.t)), x1 = Math.max(s * C.gate, s * (C.x + C.t));
  box(x0, x1, FOOT, C.h, C.z0, C.z0 + C.t, 'castle');
  box(Math.min(s * C.x, s * (C.x + C.t)), Math.max(s * C.x, s * (C.x + C.t)), -1, C.h, C.z0, C.z1 + C.t, 'castle');
  box(Math.min(s * C.gate, s * 12.5), Math.max(s * C.gate, s * 12.5), FOOT, 17, C.z0 - 1.5, C.z0 + 6, 'gatetower');
}
box(-C.x, C.x, -1, C.h, C.z1, C.z1 + C.t, 'castle');
box(-C.gate, C.gate, C.gateH, 14, C.z0 - 0.5, C.z0 + 5, 'gatetower');
for (const [x, z] of [[-1, C.z0 + 1.5], [1, C.z0 + 1.5], [-1, C.z1 + 1.5], [1, C.z1 + 1.5]]) post(x * (C.x + 1), z, 4.6, FOOT, 20.5, 'tower');

// Market stalls and the smithy line the courtyard. Their roofs lean inwards so a ball always rolls off.
const sheds = [[-1, 90, 104, 0], [-1, 108, 124, 1], [1, 90, 108, 1], [1, 112, 126, 2]].map(([s, z0, z1, v]) => ({ s, z0, z1, v, x0: 23, x1: C.x, h0: 4.5, h1: 9 }));
for (const S of sheds) {
  const pts = [];
  for (const z of [S.z0, S.z1]) pts.push([S.s * S.x0, 0, z], [S.s * S.x1, 0, z], [S.s * S.x0, S.h0, z], [S.s * S.x1, S.h1, z]);
  hull(pts, 'shed');
}
// A broken battlement on the mound: blocks the straight putt, stops overcooked ones.
const ring = (a0, a1, r) => { const p = (a) => [hole.x + Math.sin(a) * r, hole.z - Math.cos(a) * r]; const [ax, az] = p(a0), [bx, bz] = p(a1); wall(ax, az, bx, bz, 'battlement', { y: MOUND.y - 0.9, h: 2.5, t: 1.1 }); };
ring(-0.36, 0.36, 14.5);
for (const s of [-1, 1]) { ring(s * 1.25, s * 1.75, 15); ring(s * 2.25, s * 2.7, 16); }
ring(2.9, 3.38, 16);

// Siege camp clutter: the mantlet that hides the trebuchet, and a siege tower beside it.
const TREB = { x: 9, z: 45 };
wall(4.4, 35, 13.6, 35, 'mantlet', { h: 3, t: 0.7 });
box(-14, -9, 0, 13, 26, 32, 'siegetower');

// ------------------------------------------------------------------ moving parts
const BRIDGE = { hinge: C.z0 + 0.5, len: 25, hw: 5.2 };
const QUINTAIN = { x: 0, z: 114, arm: 11 };
const movers = [
  // Hinged at the gate, lying flat for about half of each cycle.
  { id: 'drawbridge', x: 0, y: -0.25, z: BRIDGE.hinge, axis: { x: 1, y: 0, z: 0 }, phase: 0.42, swing: 0.42, period: 10, hold: 1.7, bias: -0.8, offset: 0.03,
    boxes: [{ x: 0, y: 0, z: -BRIDGE.len / 2, hx: BRIDGE.hw, hy: 0.35, hz: BRIDGE.len / 2 }] },
  { id: 'quintain', x: QUINTAIN.x, y: 2, z: QUINTAIN.z, axis: { x: 0, y: 1, z: 0 }, spin: 0.75, phase: 0.4,
    boxes: [{ x: 0, y: 0, z: 0, hx: QUINTAIN.arm, hy: 0.55, hz: 0.35 }, { x: QUINTAIN.arm - 0.6, y: 0, z: 0, hx: 0.6, hy: 1.5, hz: 1.4 }, { x: 0.6 - QUINTAIN.arm, y: 0, z: 0, hx: 0.6, hy: 1.5, hz: 1.4 }] },
];
post(QUINTAIN.x, QUINTAIN.z, 1.1, 0, 5, 'quintain');

// The trebuchet is a jump pad: touch it and it throws you onto the edge of the mound.
const landing = { x: 9, z: 141 };
const pads = [{ x: TREB.x, z: TREB.z, y: heightAt(TREB.x, TREB.z), r: 2.8, to: { ...landing, y: heightAt(landing.x, landing.z) }, T: 2.9 }];

// ------------------------------------------------------------------ scenery
const props = [];
const tents = [[27, -6], [-27, 2], [27, 28], [-28, 34]];
const rng = mulberry32(1066);
const scatter = (kinds, n, pad, s0, s1) => {
  for (let i = 0, placed = 0; i < n * 40 && placed < n; i++) {
    const x = ISLE.x0 + rng() * 78, z = ISLE.z0 + rng() * 86;
    if (!maskAt(x + 2 * Math.sign(x), z - 2) || (Math.abs(x) < LANE.hw + 3.5 && z > LANE.z0 - 3) || tents.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 6.5) || props.some((p) => Math.hypot(p.x - x, p.z - z) < pad)) continue;
    props.push({ kind: kinds[Math.floor(rng() * kinds.length)], x, z, y: heightAt(x, z), s: lerp(s0, s1, rng()), rot: rng() * 6.28, v: Math.floor(rng() * 1000) });
    placed++;
  }
};
scatter(['tree', 'birch', 'pine'], 16, 7, 0.7, 1.1);
scatter(['bush', 'rock', 'stump'], 14, 4, 0.7, 1.1);
scatter(['grass', 'flowers'], 50, 2, 0.8, 1.2);

const path = [[0, 0], [0, 98], [13, 108], [15, 124], [11, 143], [0, 156]];
const cartPath = [[0, 30], [0, 98], [14, 106], [17, 122], [11, 141], [0, 154]];

export default {
  id: 'castle', name: 'Castle Siege', par: 3, theme: 'castle', music: 'green', decor: 'castle',
  describe: 'Time the drawbridge, dodge the jousting quintain and storm the mound. Or find the trebuchet and fly over the walls.',
  look: {
    swatch: 'linear-gradient(#a9d8f5 40%, #9aa0ab 40% 62%, #3aaee4 62% 72%, #5fbb4e 72%)',
    sky: ['#3f86d8', '#bfe2fa', '#f6ecd2'], fog: ['#cfe4f0', 200, 760], sun: '#fff0cf', sunDir: [0.5, 0.75, -0.4], hemi: ['#e6f2ff', '#7d9468', 1.05], sunI: 2.1,
    cliff: '#8d8577', clouds: { n: 20, y: [75, 125], color: '#ffffff' }, sea: true,
    surf: { [SURF.ROUGH]: '#4f9a45', [SURF.FAIRWAY]: '#69bd52', [SURF.GREEN]: '#93de68', [SURF.TEE]: '#c94a42', [SURF.PATH]: '#b5a88e', [SURF.ROCK]: '#8b8f7c' },
    flag: '#d8262f',
  },
  length: Math.round(polyLen(path)), bounds: { minX: -44, maxX: 44, minZ: -42, maxZ: 192 }, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) },
  killY: LAKE_Y - 4.5, waterY: null, waters, ponds: [], lakes: [], path, cartPath,
  waterAt: (x, z) => (moatDist(x, z) < 0.4 ? LAKE_Y : null), inWater: (x, z) => moatDist(x, z) < 3,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt,
  props, decks, solids, movers, pads, lowG: 1,
  lakeY: LAKE_Y, castle: CASTLE, bridge: BRIDGE, quintain: QUINTAIN, sheds, trebuchet: TREB, tents,
};
