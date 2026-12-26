// Lost City of Atlantis: marble streets on the sea bed. Five puzzles:
//   1. The avenue: two toppled columns leave a gap first on one side, then on the other. Then up the great steps.
//   2. The Oracle's three doors. The trident leads to the aqueduct, the shell to the gardens, and the kraken in the
//      middle spits you back down the avenue.
//   3. The aqueduct: a straight, bare causeway over a gorge, wide at first and then half as wide.
//   4. The gardens: round a fountain court, then past Poseidon, who brings his trident down across the lane.
//   5. The city's rings: two round walls turn opposite ways about the cup. Shoot when their gaps line up.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { lerp, smoothstep, clamp, pathDist, pointAlong } from '../math.js';
import { rect, disc, pathLen, contourWalls, post, inGate, cutCorners, onCut } from './wild.js';
import { UNDERWATER, seaBed, plant, oceanLook } from './ocean.js';

const seed = 147;
const W = 8;
const tee = { x: 0, z: 0 };
const STEPS = { z0: 66, z1: 84, top: 4 };
const PLAZA = { x: 0, z: 138, r: 21, hw: 17, end: 157 };
const AQUA = { x: -60, z0: 128, z1: 232, mid: 184, midR: 9, wide: 4, thin: 3, x0: -86, x1: -36 };
const GARDEN = { x: 60, z0: 128, court: 192, r: 19 };
const ARENA = { x: 0, z: 300, r: 27 };
const hole = { x: ARENA.x, z: ARENA.z };
const corners = [{ x: AQUA.x, z: ARENA.z, nx: -1, nz: 1 }, { x: GARDEN.x, z: ARENA.z, nx: 1, nz: 1 }];
const bounds = { minX: -124, maxX: 124, minZ: -62, maxZ: 366 };

const out = (x, z) => cutCorners(Math.min(
  rect(x, z, -11, 11, -20, 16), rect(x, z, -9, 9, 10, 120), Math.max(disc(x, z, PLAZA.x, PLAZA.z, PLAZA.r), z - PLAZA.end), rect(x, z, -PLAZA.hw, PLAZA.hw, 134, PLAZA.end),
  disc(x, z, AQUA.x, AQUA.z0, 11), rect(x, z, AQUA.x - 9, AQUA.x + 9, AQUA.z0, AQUA.z1 + 6), rect(x, z, AQUA.x - W, AQUA.x + W, AQUA.z1, ARENA.z + W), rect(x, z, AQUA.x - W, 0, ARENA.z - W, ARENA.z + W),
  disc(x, z, GARDEN.x, GARDEN.z0, 11), rect(x, z, GARDEN.x - W, GARDEN.x + W, GARDEN.z0, ARENA.z + W), disc(x, z, GARDEN.x, GARDEN.court, GARDEN.r), rect(x, z, 0, GARDEN.x + W, ARENA.z - W, ARENA.z + W),
  disc(x, z, ARENA.x, ARENA.z, ARENA.r),
), corners, W, x, z);
// Metres out over the gorge under the aqueduct (positive over the drop).
const gorge = (x, z) => Math.min(x - AQUA.x0, AQUA.x1 - x, z - (AQUA.z0 + 10), AQUA.z1 - z, Math.abs(x - AQUA.x) - (z < AQUA.mid ? AQUA.wide : AQUA.thin), Math.hypot(x - AQUA.x, z - AQUA.mid) - AQUA.midR);

function heightAt(x, z) {
  // The avenue climbs to the upper city, which runs back down level with the arena further on.
  const h = STEPS.top * clamp((z - STEPS.z0) / (STEPS.z1 - STEPS.z0), 0, 1) * (1 - smoothstep(170, 262, z) * 1);
  return lerp(h + seaBed(x, z, out(x, z), seed), -26, smoothstep(0, 2, gorge(x, z)));
}
function surfaceAt(x, z) {
  if (gorge(x, z) > 0) return SURF.DEEPSNOW;
  if (Math.hypot(x - ARENA.x, z - ARENA.z) < ARENA.r) return SURF.GREEN;
  if (Math.abs(x) < 11.5 && z > -20 && z < 7) return SURF.TEE;
  return out(x, z) < 0.2 ? SURF.FAIRWAY : SURF.ROUGH;
}
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ && out(x, z) < 56;

const cartGates = [{ x: 11, z: 8, r: 2.4 }, { x: -11, z: 8, r: 2.4 }];
const rails = [];
const decks = contourWalls({
  out, bounds, heightAt, rails, skip: (x, z) => inGate(cartGates, x, z) || (x < AQUA.x1 && gorge(x, z) > -1),
  style: (x, z) => (onCut(corners, W, x, z) >= 0 ? { kind: 'goldbank', h: 4, bounce: 1.3, slick: true } : null),
});

// Toppled columns: they lie across the avenue from one wall and stop short of the other.
const solids = [];
const FALLEN = [{ z: 30, side: 1, yaw: 0.16 }, { z: 50, side: -1, yaw: -0.16 }].map((f) => ({ ...f, x: f.side * 5, y: 1.3, len: 10, r: 1.4 }));
for (const f of FALLEN) solids.push({ shape: 'box', kind: 'fallen', x: f.x, y: f.y, z: f.z, hx: f.len / 2, hy: 1.5, hz: 1.3, yaw: f.yaw, friction: 0.2, bounce: 0.6 });

// The Oracle's doors.
const plazaY = heightAt(0, 150);
const DOORS = [{ id: 'trident', x: -11.2 }, { id: 'kraken', x: 0 }, { id: 'shell', x: 11.2 }];
const exits = { trident: { x: AQUA.x, z: 120, yaw: 0 }, kraken: { x: 0, z: 116, yaw: Math.PI, speed: 9 }, shell: { x: GARDEN.x, z: 120, yaw: 0 } };
const portals = DOORS.map((d) => ({ id: d.id, x: d.x, z: 156, y: plazaY, yaw: 0, r: 3.3, to: { ...exits[d.id], y: heightAt(exits[d.id].x, exits[d.id].z + 2) } }));
for (const x of [-16.6, -5.6, 5.6, 16.6]) solids.push({ shape: 'box', kind: 'pier', x, y: plazaY + 5, z: 155.4, hx: 1.9, hy: 6, hz: 2.6, yaw: 0, friction: 0.2 });

// Poseidon stands beside the garden lane and brings his trident down across it.
const POSEIDON = { x: 80, z: 246, hinge: 70 };
const movers = [{
  id: 'trident', x: POSEIDON.hinge, y: heightAt(GARDEN.x, POSEIDON.z) + 1.9, z: POSEIDON.z, axis: { x: 0, y: 0, z: 1 }, swing: 0.5, phase: -0.5, period: 5.6, hold: 1.6,
  boxes: [{ x: -8, y: 0, z: 0, hx: 9.8, hy: 0.7, hz: 0.7 }, { x: -15, y: 0, z: 0, hx: 2.6, hy: 0.9, hz: 2.6 }],
}];
// The rings: walls of straight stones with gaps.
const RINGS = [{ r: 18, n: 24, gap: 8, open: 3, spin: 0.11, h: 2.4 }, { r: 10, n: 16, gap: 8, open: 2, spin: -0.16, h: 2.4 }];
RINGS.forEach((R, i) => {
  const half = R.r * Math.tan(Math.PI / R.n), boxes = [];
  for (let k = 0; k < R.n; k++) {
    if (k % R.gap < R.open) continue;
    const a = ((k + 0.5) / R.n) * Math.PI * 2;
    boxes.push({ x: Math.sin(a) * R.r, y: 0, z: Math.cos(a) * R.r, hx: half, hy: R.h / 2, hz: 0.6, q: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) } });
  }
  movers.push({ id: 'ring', n: i, x: ARENA.x, y: heightAt(ARENA.x, ARENA.z) + R.h / 2, z: ARENA.z, axis: { x: 0, y: 1, z: 0 }, spin: R.spin, boxes });
});

const props = [];
for (const [x, z, r] of [[-5, 98, 1.2], [5, 108, 1.2], [-11.2, 143, 1.2], [GARDEN.x - 4, 150, 1.2], [GARDEN.x + 4, 164, 1.2], [GARDEN.x - 11, 184, 1.2], [GARDEN.x + 11, 200, 1.2], [GARDEN.x + 3.5, 226, 1.2], [AQUA.x + 3.6, 254, 1.2], [AQUA.x - 3.6, 270, 1.2], [-40, 303, 1.2]]) props.push(post('column', x, z, heightAt(x, z), r, { high: 7, v: props.length }));
props.push(post('fountain', GARDEN.x, GARDEN.court, heightAt(GARDEN.x, GARDEN.court), 3.6, { high: 2.6 }));
const clear = (x, z) => gorge(x, z) < -5 && Math.hypot(x - POSEIDON.x, z - POSEIDON.z) > 14 && !(Math.abs(x) < 26 && z > 150 && z < 186);
plant(props, seed, { bounds, heightAt, out, maskAt }, clear, [
  ['house', 16, 17, 0.8, 1.3, 11, 40], ['ruin', 40, 7, 0.8, 1.5, 4, 32], ['amphora', 40, 4, 0.8, 1.5, 2.6, 10],
  [['branchcoral', 'fancoral', 'tubecoral', 'tablecoral'], 90, 5, 0.8, 1.8, 3, 34], ['kelp', 70, 3.5, 0.7, 1.5, 6, 46], ['reefrock', 20, 7, 1.2, 2.8, 8, 46],
]);

const path = [[0, 0], [-5, 30], [5, 50], [0, 62], [0, 128], [-11.2, 155], [AQUA.x, 122], [AQUA.x, ARENA.z], [hole.x, hole.z]];
// The path hops through a door between these two points, which is no distance at all.
const HOP = 5, hop = Math.hypot(path[HOP + 1][0] - path[HOP][0], path[HOP + 1][1] - path[HOP][1]);
const legs = [path.slice(0, HOP + 1), path.slice(HOP + 1), [[GARDEN.x, 122], [GARDEN.x, ARENA.z], [hole.x, hole.z]]];
/** Points along the way you are on: up to the doors, over the aqueduct or through the gardens. */
function aimAt(x, z) {
  if (Math.hypot(hole.x - x, hole.z - z) < UNDERWATER.aimNear) return { x: hole.x, z: hole.z };
  const near = legs.map((pts) => ({ pts, ...pathDist(x, z, pts) })).sort((a, b) => a.d - b.d)[0];
  return pointAlong(near.pts, near.along + UNDERWATER.aimAhead);
}
export default {
  ...UNDERWATER,
  id: 'atlantis', name: 'Lost City of Atlantis', par: 7, theme: 'atlantis', music: 'sky', decor: 'atlantis',
  describe: 'Up the great steps to the Oracle: pick the right door of three, cross the bare aqueduct or brave Poseidon’s trident, then thread the turning rings of the lost city.',
  length: Math.round(pathLen(path) - hop), bounds, tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, killY: -14,
  outOfPlay: (x, z) => out(x, z) > 2.5 && gorge(x, z) < 0, inWater: (x, z) => gorge(x, z) > -1,
  aimAt, path, hop: HOP, cartPath: [[0, 14], [-3, 22], [-6.6, 30], [0, 40], [6.6, 50], [0, 60], [0, 118], [11, 132], [11.2, 157], [GARDEN.x, 124], [GARDEN.x, 142], [GARDEN.x + 3, 152], [GARDEN.x - 3, 164], [GARDEN.x - 3, 172], [GARDEN.x + 9, 186], [GARDEN.x + 6, 206], [GARDEN.x - 2, 222], [GARDEN.x, 290], [50, 300], [30, 300], [hole.x, hole.z]],
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, props, decks, rails, solids, movers, portals,
  out, steps: STEPS, plaza: PLAZA, doors: DOORS, aqua: AQUA, gorge, garden: GARDEN, arena: ARENA, rings: RINGS, poseidon: POSEIDON, fallen: FALLEN,
  look: oceanLook({
    sky: ['#9ff3ff', '#2aa9c9', '#12627f'], fog: ['#2593b0', 60, 380], sun: '#fff6d8', hemi: ['#d8fbff', '#4a8fa0', 1.35], cliff: '#6f8a94',
    surf: { [SURF.ROUGH]: '#c9c39c', [SURF.FAIRWAY]: '#e9ecea', [SURF.GREEN]: '#8fe0d0', [SURF.TEE]: '#e6b84a' }, flag: '#ffc93c',
    swatch: 'linear-gradient(90deg, transparent 15%, #f4f1e4 15% 27%, transparent 27% 44%, #f4f1e4 44% 56%, transparent 56% 73%, #f4f1e4 73% 85%, transparent 85%) 0 60% / 100% 50% no-repeat, linear-gradient(#9ff3ff, #2593b0 60%, #e6b84a 80%)',
  }),
};
