// Kelp Forest: a winding hole between giant kelp. Five puzzles:
//   1. A glade full of kelp stalks to thread or ping off.
//   2. A fork. Straight on is Eel Alley, where morays dart out of their burrows; the loop to the left is safe but long.
//   3. Hermit crabs march round and round a rock. Slip through between them.
//   4. Two pairs of kelp gates swing open and shut, one after the other.
//   5. The green is inside a giant nautilus shell: get the ball running round the wall and it winds its way in to the cup.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { smoothstep } from '../math.js';
import { rect, disc, alongPath, pathLen, rounded, contourWalls, post, inGate, cutCorners, onCut } from './wild.js';
import { UNDERWATER, seaBed, plant, oceanLook } from './ocean.js';

const seed = 131;
const tee = { x: 0, z: 0 };
const GLADE = { x: 0, z: 72, r: 20 };
const ALLEY = { hw: 7, z0: 86, z1: 146 };
const LOOP_W = 7;
const loop = rounded([[10, 72], [40, 74], [56, 94], [56, 128], [40, 156], [8, 166]]);
const CRABS = { x: 0, z: 166, r: 22, rock: 5 };
const GATE_LANE = { z: 166, hw: 8 };
const RUN = { x: -96, hw: 7 }; // the lane that leads down into the shell
const SHELL = { x: RUN.x + 20.4, z: 102, r0: 20.4, pitch: 10.2, hw: 4, cup: 6.6 };
const hole = { x: SHELL.x, z: SHELL.z };
const corners = [{ x: RUN.x, z: GATE_LANE.z, nx: -1, nz: 1 }];
const bounds = { minX: -160, maxX: 116, minZ: -62, maxZ: 236 };

// The way into the shell: once round and a bit, one lane's width closer with every turn.
const whorl = Array.from({ length: 73 }, (_, i) => {
  const u = (i / 72) * 1.2, a = Math.PI * (1 + 2 * u), r = SHELL.r0 - SHELL.pitch * u;
  return [SHELL.x + Math.cos(a) * r, SHELL.z + Math.sin(a) * r];
});
const inShell = (x, z) => Math.hypot(x - SHELL.x, z - SHELL.z) < SHELL.r0 + 5.5 && z < SHELL.z + 19;

const out = (x, z) => cutCorners(Math.min(
  rect(x, z, -11, 11, -20, 16), rect(x, z, -8, 8, 10, 60), disc(x, z, GLADE.x, GLADE.z, GLADE.r),
  rect(x, z, -ALLEY.hw, ALLEY.hw, ALLEY.z0, ALLEY.z1), alongPath(x, z, loop).d - LOOP_W, disc(x, z, CRABS.x, CRABS.z, CRABS.r),
  rect(x, z, RUN.x - RUN.hw, 0, GATE_LANE.z - GATE_LANE.hw, GATE_LANE.z + GATE_LANE.hw),
  rect(x, z, RUN.x - RUN.hw, RUN.x + RUN.hw, 130, GATE_LANE.z), disc(x, z, RUN.x, 130, RUN.hw), rect(x, z, RUN.x - SHELL.hw, RUN.x + SHELL.hw, SHELL.z, 130),
  alongPath(x, z, whorl).d - SHELL.hw, disc(x, z, SHELL.x, SHELL.z, SHELL.cup),
), corners, 8, x, z);

function heightAt(x, z) {
  // The gates stand on a rise.
  const rise = 2.6 * smoothstep(-24, -36, x) * smoothstep(132, 152, z);
  return rise + (inShell(x, z) ? 0 : seaBed(x, z, out(x, z), seed));
}
function surfaceAt(x, z) {
  if (inShell(x, z) && out(x, z) < 0.2) return SURF.GREEN;
  if (Math.abs(x) < 11.5 && z > -20 && z < 7) return SURF.TEE;
  return out(x, z) < 0.2 ? SURF.FAIRWAY : SURF.ROUGH;
}
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ && out(x, z) < 56;

// Moray eels, waiting in the walls: [z, side, when].
const EELS = [[98, 1, 0], [114, -1, 0.3], [130, 1, 0.6]].map(([z, side, offset]) => ({ z, side, offset }));
const EEL = { len: 11, r: 1.05, home: ALLEY.hw + 6.8, reach: 8.6 };
const movers = EELS.map((e) => ({
  id: 'eel', side: e.side, x: e.side * EEL.home, y: 1.9, z: e.z, slide: { x: -e.side * EEL.reach, y: 0, z: 0 }, piston: true, period: 4.4, offset: e.offset,
  boxes: [{ x: 0, y: 0, z: 0, hx: EEL.len / 2, hy: 1, hz: 0.95 }],
}));
// Two crabs march on the inside track and two on the outside.
const MARCH = [[9.4, 0], [16.4, Math.PI / 2], [9.4, Math.PI], [16.4, Math.PI * 1.5]].map(([r, a]) => ({ r, a, x: Math.cos(a) * r, z: Math.sin(a) * r }));
movers.push({ id: 'crabs', x: CRABS.x, y: 1.7, z: CRABS.z, axis: { x: 0, y: 1, z: 0 }, spin: 0.36, boxes: MARCH.map((c) => ({ x: c.x, y: 0, z: c.z, r: 2.1 })) });
// Kelp gates: a pair of leaves hinged on either wall.
const GATES = [{ x: -46, offset: 0 }, { x: -66, offset: 0.36 }];
for (const g of GATES) for (const s of [-1, 1]) {
  movers.push({
    id: 'kelpgate', s, x: g.x, y: heightAt(g.x, GATE_LANE.z) + 1.9, z: GATE_LANE.z + s * GATE_LANE.hw, axis: { x: 0, y: 1, z: 0 },
    swing: s * -0.65, phase: s < 0 ? -0.65 : Math.PI + 0.65, period: 6, offset: g.offset, hold: 1.7,
    boxes: [{ x: 0, y: 0, z: 3.8, hx: 0.35, hy: 1.6, hz: 3.7 }],
  });
}

const cartGates = [{ x: 11, z: 8, r: 2.4 }, { x: -11, z: 8, r: 2.4 }];
const rails = [];
const decks = contourWalls({
  out, bounds, heightAt, rails, skip: (x, z) => inGate(cartGates, x, z),
  style: (x, z) => (inShell(x, z) ? { kind: 'nautilus', h: 3, bounce: 1, slick: true } : onCut(corners, 8, x, z) >= 0 ? { kind: 'driftbank', h: 4, bounce: 1.3, slick: true } : null),
});

const props = [];
for (const [x, z, r] of [[-3.4, 34, 1], [3.6, 48, 1], [-7, 62, 1.1], [5, 65, 1.1], [-1, 74, 1.2], [-12, 74, 1], [10, 78, 1.1], [-7, 85, 1]]) props.push(post('stalk', x, z, heightAt(x, z), r, { high: 6, v: props.length }));
for (const [x, z, r] of [[49.6, 97, 1.3], [60.4, 114, 1.3], [47.6, 137, 1.3], [-56, 163, 1.3], [-93, 146, 1.3]]) props.push(post('urchin', x, z, heightAt(x, z), r, { v: props.length }));
props.push(post('crabrock', CRABS.x, CRABS.z, 0, CRABS.rock, { high: 5 }));
const clear = (x, z) => !EELS.some((e) => Math.hypot(x - e.side * 13, z - e.z) < 8) && !(inShell(x, z));
plant(props, seed, { bounds, heightAt, out, maskAt }, clear, [
  ['giantkelp', 130, 6, 0.8, 1.35, 4, 46], ['kelp', 120, 3, 0.6, 1.3, 3, 40],
  [['branchcoral', 'fancoral', 'tubecoral'], 50, 5, 0.8, 1.6, 3, 24], ['reefrock', 34, 6, 1, 2.8, 5, 48],
]);

const path = [[0, 0], [0, 166], [RUN.x, GATE_LANE.z], [RUN.x, SHELL.z], ...whorl.filter((p, i) => i && i % 6 === 0), [hole.x, hole.z]];
export default {
  ...UNDERWATER,
  id: 'kelp', name: 'Kelp Forest', par: 7, theme: 'kelp', music: 'sky', decor: 'kelp',
  describe: 'Wind through the giant kelp: dodge the morays of Eel Alley or take the long way, slip between marching crabs, time two swinging gates and spiral into a nautilus shell.',
  length: Math.round(pathLen(path)), bounds, tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, killY: -9,
  outOfPlay: (x, z) => out(x, z) > 2.5, inWater: () => false,
  path, cartPath: [[0, 14], [0, 40], [-1.5, 56], [2, 68], [4, 84], [18, 76], ...loop.filter((p, i) => i > 6 && i % 4 === 0), [14, 178], [-14, 176], [-24, 166], [-80, 166], [RUN.x, 154], [RUN.x, 130], ...whorl.filter((p, i) => i % 5 === 0), [hole.x, hole.z]],
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, props, decks, rails, movers,
  out, glade: GLADE, alley: ALLEY, loop, eels: EELS, eel: EEL, crabs: CRABS, march: MARCH, gates: GATES, gateLane: GATE_LANE, run: RUN, shell: SHELL, whorl, inShell,
  look: oceanLook({
    sky: ['#bff5b0', '#2fa58c', '#0d5a5e'], fog: ['#1f8078', 40, 290], sun: '#f3ffc4', hemi: ['#d2ffd2', '#2e7a62', 1.3], cliff: '#4e7466',
    surf: { [SURF.ROUGH]: '#9da565', [SURF.FAIRWAY]: '#e6d692', [SURF.GREEN]: '#ffe9d2', [SURF.TEE]: '#f7a24f' }, flag: '#ff7b2e',
    swatch: 'linear-gradient(90deg, transparent 20%, #2f8a45 20% 28%, transparent 28% 55%, #3a9a4f 55% 64%, transparent 64%), linear-gradient(#bff5b0, #1f8078 60%, #e6d692 78%)',
  }),
};
