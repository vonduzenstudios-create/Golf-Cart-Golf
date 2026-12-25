// Magma Mountain: mini golf across a lake of lava and up a volcano, in six puzzles.
//   1. The first bend has a slab of polished obsidian across it: bank off it to turn the corner in one.
//   2. The next lane narrows to a bare causeway with no walls. Straight or soft, or it is in the lava.
//   3. Two boulders on chains swing across the lane north. Time it.
//   4. Three lava tubes in the foot of the mountain. The easy middle one comes out at the bottom of the climb, the one
//      on the left half way round, and the awkward one on the right, behind a basalt stack, right by the crater.
//   5. The ledge winds up round the mountain. Pillars of rock punch up out of it, and a steam vent sits out on the
//      edge: land a ball on that and it is blown straight up into the crater.
//   6. The cup is on an island in the crater, in a ring of lava crossed by three bridges.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, lerp, smoothstep, mulberry32, clamp } from '../math.js';
import { rect, disc, alongPath, pathLen, contourWalls, scatter, post, inGate, cutCorners, onCut } from './wild.js';

const seed = 77;
const W = 8;
const LAVA_Y = -2.2;
const tee = { x: 0, z: 0 };
const PEAK = { x: 0, z: 226, floor: 14, rCrater: 21, rim: 17.5, rRim: 24 };
const hole = { x: PEAK.x, z: PEAK.z };
const MOAT = { r0: 6.2, r1: 12.2, bridges: [1.15, 3.25, 5.35], w: 3 };
const corners = [{ x: 0, z: 64, nx: -1, nz: 1 }];
const CAUSEWAY = { x0: 18, x1: 42, w: 4.6 };
const LANE2 = 60; // x of the lane with the swinging boulders
const TUBE_X = -12;
const TUBES_Z = 138;

// The ledge up the mountain: a spiral, wide at the bottom, that turns in through a notch in the crater rim.
const LEDGE_W = 7;
const SWEEP = 4.0, A0 = -2.3, R0 = 49, R1 = 31;
const spiralAt = (u) => { const a = A0 - u, r = lerp(R0, R1, u / SWEEP); return [PEAK.x + Math.cos(a) * r, PEAK.z + Math.sin(a) * r]; };
const ledge = Array.from({ length: 41 }, (_, i) => spiralAt((i / 40) * SWEEP));
const inner = SWEEP + 0.1;
ledge.push([PEAK.x + Math.cos(A0 - inner) * 27, PEAK.z + Math.sin(A0 - inner) * 27], [PEAK.x + Math.cos(A0 - inner) * 16, PEAK.z + Math.sin(A0 - inner) * 16]);
const ledgeL = pathLen(ledge);
const START = { x: ledge[0][0], z: ledge[0][1], r: 10 };
const headingAt = (u) => { const [ax, az] = spiralAt(u), [bx, bz] = spiralAt(u + 0.05); return Math.atan2(bx - ax, bz - az); };
const VENT_U = 1.72;
const [vx, vz] = spiralAt(VENT_U), vl = Math.hypot(vx - PEAK.x, vz - PEAK.z);
const BULGE = { x: vx + ((vx - PEAK.x) / vl) * 7, z: vz + ((vz - PEAK.z) / vl) * 7, r: 8 };
const bounds = { minX: -112, maxX: 112, minZ: -62, maxZ: 330 };

const peakR = (x, z) => Math.hypot(x - PEAK.x, z - PEAK.z);
const lowOut = (x, z) => cutCorners(Math.min(
  rect(x, z, -11, 11, -20, 16), rect(x, z, -W, W, -20, 64 + W),
  rect(x, z, -W, CAUSEWAY.x0, 64 - W, 64 + W), rect(x, z, CAUSEWAY.x0 - 3, CAUSEWAY.x1 + 3, 64 - CAUSEWAY.w, 64 + CAUSEWAY.w),
  disc(x, z, LANE2, 65, 19), rect(x, z, LANE2 - W, LANE2 + W, 64, TUBES_Z + 4), disc(x, z, LANE2, TUBES_Z, 12),
  rect(x, z, TUBE_X - 2, LANE2, TUBES_Z - 9.5, TUBES_Z + 9.5),
), corners, W, x, z);
const highOut = (x, z) => Math.min(alongPath(x, z, ledge).d - LEDGE_W, disc(x, z, START.x, START.z, START.r), disc(x, z, BULGE.x, BULGE.z, BULGE.r), disc(x, z, PEAK.x, PEAK.z, PEAK.rCrater));
const out = (x, z) => Math.min(lowOut(x, z), highOut(x, z));

// Metres into the crater's lava ring: positive in the lava. The bridges are dry land.
function moatIn(x, z) {
  const r = peakR(x, z), a = Math.atan2(z - PEAK.z, x - PEAK.x);
  let d = Math.min(r - MOAT.r0, MOAT.r1 - r);
  for (const b of MOAT.bridges) if (Math.cos(a - b) > 0) d = Math.min(d, Math.abs(Math.sin(a - b)) * r - MOAT.w);
  return d;
}
const coneAt = (r) => PEAK.rim - Math.max(0, r - PEAK.rRim) * 0.62;
const ledgeY = (along) => { const u = clamp(along / (ledgeL - 14), 0, 1); return lerp(coneAt(R0) + 0.6, PEAK.floor, u); };

function heightAt(x, z) {
  const o = out(x, z), r = peakR(x, z);
  const wild = smoothstep(4, 14, o);
  // The lake bed, then a far shore of black hills.
  const edge = Math.max(0, Math.hypot((x - 5) / 0.75, z - 125) - 178);
  let h = lerp(-1.5, -9, smoothstep(0.8, 4, o)) + Math.min(34, edge * 0.75) + smoothstep(0, 10, edge) * fbm(x / 14, z / 14, seed) * 4;
  if (o < 0.8) h = 0;
  else h = lerp(0, h, smoothstep(0.8, 3.4, o));
  if (r < 78) {
    // The mountain, with the ledge cut into it.
    const cone = r < PEAK.rRim ? lerp(PEAK.floor, PEAK.rim, smoothstep(PEAK.rCrater - 0.5, PEAK.rRim, r)) : coneAt(r) + wild * fbm(x / 9, z / 9, seed + 1) * 2.2;
    let m = Math.max(cone, -9);
    const l = alongPath(x, z, ledge), y = ledgeY(l.along);
    const d = Math.min(l.d - LEDGE_W, disc(x, z, START.x, START.z, START.r), disc(x, z, BULGE.x, BULGE.z, BULGE.r));
    if (r > PEAK.rCrater - 2) m = lerp(y, m, smoothstep(0.8, 5, d));
    const low = lowOut(x, z);
    h = low < 0.8 ? 0 : Math.max(h, m);
    if (low >= 0.8 && low < 5) h = lerp(0, h, smoothstep(0.8, 5, low));
  }
  h -= 5 * smoothstep(0, 1.6, moatIn(x, z));
  if (r < 6) h -= 0.35 * (1 - smoothstep(3.4, 6, r));
  return h;
}

const BASALT = [[-4, 27, 1.6], [4.5, 38, 1.6], [-1, TUBES_Z - 6.8, 1.7], [22, TUBES_Z + 5.5, 1.5], [57, 67, 1.7]];
const TUBES = [
  { id: 'mid', z: TUBES_Z + 6.4, u: 1.95, color: '#ffb02e', rank: 2 },
  { id: 'low', z: TUBES_Z, u: 0.02, color: '#9aa7c4', rank: 1 },
  { id: 'high', z: TUBES_Z - 6.4, u: 3.3, color: '#ff5fa8', rank: 3 },
].map((t) => {
  const [x, z] = spiralAt(t.u);
  return { ...t, x: TUBE_X, y: 0, yaw: -Math.PI / 2, r: 2.5, to: { x, z, y: heightAt(x, z), yaw: headingAt(t.u) } };
});

const VENT = { x: BULGE.x, z: BULGE.z, r: 3.8, to: { x: PEAK.x + 9, z: PEAK.z + 13.5 }, T: 3 };
VENT.y = heightAt(VENT.x, VENT.z);
VENT.to.y = heightAt(VENT.to.x, VENT.to.z);

function surfaceAt(x, z) {
  const o = out(x, z), r = peakR(x, z);
  if (moatIn(x, z) > 0) return SURF.ROCK;
  if (r < PEAK.rCrater + 0.5) return SURF.GREEN;
  if (Math.abs(x) < 11.5 && z > -20 && z < 7) return SURF.TEE;
  if (o < 0.8) return SURF.FAIRWAY;
  if (r < 60) return SURF.BRIDGE; // the slopes of the mountain
  return SURF.ROUGH;
}
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ;

// Walls round everything but the causeway, the edge by the steam vent and the crater (its rim does the job there).
const open = (x, z) => (x > CAUSEWAY.x0 - 1 && x < CAUSEWAY.x1 + 1 && z > 56 && z < 72)
  || (Math.hypot(x - BULGE.x, z - BULGE.z) < BULGE.r + 1.5 && peakR(x, z) > vl + 9) || peakR(x, z) < PEAK.rRim + 0.5;
const gates = [{ x: 11, z: 6, r: 2.4 }, { x: -11, z: 6, r: 2.4 }];
const rails = [];
const decks = contourWalls({
  out, bounds, heightAt, rails, skip: (x, z) => open(x, z) || inGate(gates, x, z),
  style: (x, z) => (onCut(corners, W, x, z) >= 0 ? { kind: 'obsidian', h: 4.5, bounce: 1.3, slick: true } : null),
});
// The rock face round the mouths of the tubes.
for (const z of [TUBES_Z - 9.6, TUBES_Z - 3.2, TUBES_Z + 3.2, TUBES_Z + 9.6]) decks.push({ kind: 'tubeface', x: TUBE_X, y: 2.4, z, yaw: 0, pitch: 0, hx: 1.2, hy: 3, hz: 0.65, bounce: 0.5, friction: 0.2 });

// Swinging boulders, then pillars that punch up out of the ledge.
const BOULDER = { r: 2.5, len: 12, y: 14.6 };
const movers = [{ z: 92, offset: 0 }, { z: 112, offset: 0.3 }].map((b, i) => ({
  id: 'boulder', x: LANE2, y: BOULDER.y, z: b.z, axis: { x: 0, y: 0, z: 1 }, swing: 0.62, period: 3.8, offset: b.offset, phase: 0, n: i,
  boxes: [{ x: 0, y: -BOULDER.len, z: 0, r: BOULDER.r }],
}));
const PILLAR = { h: 5, half: 1.7 };
for (const [u, off, side] of [[0.85, 0, -3.3], [0.85, 0.5, 3.3], [2.72, 0.2, -3.3], [2.72, 0.7, 3.3]]) {
  const [px, pz] = spiralAt(u), l = peakR(px, pz), x = px + ((px - PEAK.x) / l) * side, z = pz + ((pz - PEAK.z) / l) * side, y = heightAt(x, z);
  movers.push({
    id: 'pillar', x, y: y - PILLAR.h / 2 - 0.4, z, slide: { x: 0, y: PILLAR.h - 0.4, z: 0 }, piston: true, period: 4.4, offset: off, phase: headingAt(u),
    boxes: [{ x: 0, y: 0, z: 0, hx: PILLAR.half, hy: PILLAR.h / 2, hz: PILLAR.half }],
  });
}

const props = BASALT.map(([x, z, r]) => post('basalt', x, z, heightAt(x, z), r, { high: 4.4 }));
const rng = mulberry32(seed * 101);
const shore = (x, z) => heightAt(x, z) > 0.5 && out(x, z) > 30 && maskAt(x, z);
scatter(props, rng, bounds, heightAt, { kind: 'deadtree', count: 34, pad: 9, s0: 1.1, s1: 2, ok: shore });
scatter(props, rng, bounds, heightAt, { kind: 'crag', count: 34, pad: 8, s0: 1.2, s1: 3, ok: shore });

const low = [[0, 0], [0, 64], [60, 64], [60, TUBES_Z], [TUBE_X, TUBES_Z]];
const path = [...low, ...ledge.filter((p, i) => i % 2 === 0 || i > 39), [hole.x, hole.z]];
export default {
  id: 'volcano', name: 'Magma Mountain', par: 7, theme: 'volcano', music: 'haunted', decor: 'volcano',
  describe: 'Bank off the obsidian, cross the lava on a bare causeway, dodge the swinging boulders and pick a lava tube up the volcano. The cup is on an island inside the crater.',
  length: Math.round(pathLen(low) + ledgeL + 16), bounds, cell: 2, loft: 0.25, roll: 0.3, aimNear: 24, aimAhead: 24,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) },
  killY: LAVA_Y - 1.4, waterY: null, ponds: [], lakes: [], waters: [],
  lost: (x, y, z, what) => moatIn(x, z) > 0.4 && peakR(x, z) < 14 && y < PEAK.floor + (what === 'ball' ? 0.9 : -0.6),
  outOfPlay: (x, z) => out(x, z) > 2.5 && peakR(x, z) > PEAK.rRim,
  path, cartPath: [[0, 14], [0, 58], [6, 64], [46, 63], [58, 58], [66, 64], [61, 78], [60, TUBES_Z - 6], [52, TUBES_Z], [TUBE_X + 1, TUBES_Z], ...ledge.filter((p, i) => i > 1 && i % 3 === 0), ...ledge.slice(-2), [PEAK.x + Math.cos(MOAT.bridges[2]) * 15, PEAK.z + Math.sin(MOAT.bridges[2]) * 15], [hole.x, hole.z]],
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, inWater: (x, z) => moatIn(x, z) > -1 || heightAt(x, z) < -0.6,
  props, decks, rails, movers, pads: [VENT], portals: TUBES, lowG: 0.5,
  out, peak: PEAK, moat: MOAT, moatIn, lavaY: LAVA_Y, vent: VENT, ledge, ledgeW: LEDGE_W, boulder: BOULDER, pillar: PILLAR, corners,
  look: {
    sky: ['#4b2f5c', '#c65a52', '#ffb36b'], fog: ['#a3584c', 170, 640], sun: '#ffd0a0', sunDir: [-0.45, 0.75, -0.4], hemi: ['#ffd2b0', '#7a4650', 1.2], sunI: 1.9,
    cliff: '#5c4654', clouds: { n: 20, y: [90, 140], color: '#6e4148' }, sea: true,
    surf: { [SURF.ROUGH]: '#54465a', [SURF.BRIDGE]: '#7d4a48', [SURF.FAIRWAY]: '#8d7f9c', [SURF.GREEN]: '#7fbf5c', [SURF.TEE]: '#e58a3c', [SURF.PATH]: '#b0643f', [SURF.ROCK]: '#2f2830' },
    flag: '#ffe14d',
    swatch: 'linear-gradient(#a3432f 40%, #ffb45e 40% 50%, #8d7f9c 50% 80%, #ff5a1c 80%)',
  },
};
