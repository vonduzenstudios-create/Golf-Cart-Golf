// Pharaoh's Tomb: a maze cut into the desert. Pinball your way through a passage of obelisks to the Hall of Doors, where
// a golden wall turns a straight putt towards the boulder run. Read the mural by the tee first: it shows which of the
// three doors is the good one. The others send you back to the start or drop you in the quicksand.
// After the boulders and the quicksand comes a row of swinging axes, a sliding stone, and the cup on top of a pyramid.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, smoothstep, lerp, mulberry32, pathDist } from '../math.js';
import { PUTT_LOFT, collector, cupDish, floorPlan, polyLen } from './adventure-kit.js';

const tee = { x: 0, z: 0 };
const hole = { x: -17, z: 162 };
const TOP = 5; // the desert above the passage floors
const ALTAR = { y: 3.2, top: 6.5, foot: 17 }; // the stepped pyramid the cup sits on

const altarY = (x, z) => ALTAR.y * (1 - smoothstep(ALTAR.top, ALTAR.foot, Math.max(Math.abs(x - hole.x), Math.abs(z - hole.z)))) + cupDish(x, z, hole, 0.35, 6.5);
const ENTRY = { x0: -13, x1: 13, z0: -21, z1: 71 };
const HALL = { x0: -27, x1: 27, z0: 75, z1: 107 };
const RUN = { x0: 31, x1: 127, z0: 79, z1: 101 };
const PIT = { x0: 105, x1: 127, z0: 79, z1: 175 };
const AXES = { x0: 17, x1: 127, z0: 153, z1: 175 };
const CHAMBER = { x0: -45, x1: 13, z0: 135, z1: 189, y: altarY };
const plan = floorPlan([ENTRY, { x0: -9, x1: 9, z0: 71, z1: 75 }, HALL, { x0: 27, x1: 31, z0: 81, z1: 99 }, RUN, PIT, AXES, { x0: 13, x1: 17, z0: 155, z1: 173 }, CHAMBER]);
const inRect = (x, z, r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;

function heightAt(x, z) {
  const out = plan.dist(x, z);
  if (out < 1.6) return plan.floorAt(x, z);
  // Level sand round the tomb, then dunes, then a bowl round the whole valley.
  const over = Math.max(0, out - 30);
  return TOP + (fbm(x / 24, z / 24, 77) * 3.2 + 1.2) * smoothstep(8, 22, out) + Math.min(30, (over / 9) ** 2 * 3);
}
// Quicksand leaves a stone path down one side, then down the other.
const quicksand = [{ x0: 113, x1: 127, z0: 105, z1: 123 }, { x0: 105, x1: 119, z0: 131, z1: 149 }];
function surfaceAt(x, z) {
  const out = plan.dist(x, z);
  if (out > 1) return out < 14 ? SURF.ROUGH : SURF.SAND;
  if (quicksand.some((r) => inRect(x, z, r))) return SURF.SAND;
  return Math.abs(x) < 10 && z > -16 && z < 6 ? SURF.TEE : SURF.GREEN;
}
const bounds = { minX: -100, maxX: 184, minZ: -80, maxZ: 246 };
const path = [[0, 0], [0, 90], [116, 90], [116, 164], [4, 164], [hole.x, hole.z]];
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ && (pathDist(x, z, path).d < 58 || inRect(x, z, { x0: 0, x1: 116, z0: 90, z1: 164 }));

// ------------------------------------------------------------------ colliders
const { decks, solids, box, wall, post, hull, planWalls, bank } = collector();
const walls = planWalls(plan, () => ({ h: TOP - 1, t: 2, cap: 1, kind: 'tombwall' }));
const CUT = 13;
bank(127, 79, -1, 1, CUT, 0, TOP - 1);
bank(127, 175, -1, -1, CUT, 0, TOP - 1);
// Obelisks in the first passage.
const obelisks = [[-6, 27], [6, 27], [0, 41], [-7, 55], [7, 55]];
for (const [x, z] of obelisks) post(x, z, 1.4, 0, 9, 'obelisk', { bounce: 0.9 });
// The golden wall in the Hall of Doors turns a straight putt to the left. Go round it to reach the doors.
const SUNWALL = { x0: -9, z0: 90, x1: 2, z1: 101 };
wall(SUNWALL.x0, SUNWALL.z0, SUNWALL.x1, SUNWALL.z1, 'sunwall', { h: 4, t: 2.2, bounce: 1.2, slick: true });
// Columns in the burial chamber, and the sarcophagus on the far wall.
const columns = [[-38, 142], [6, 142], [-38, 182], [6, 182]];
for (const [x, z] of columns) post(x, z, 1.8, 0, 11, 'column', { bounce: 0.8 });
box(-44.5, -40, 0, 3, 156, 168, 'sarcophagus');
// Scenery up on the sand: a full-size pyramid in the middle of the maze.
const PYRAMID = { x: 62, z: 127, half: 21, y: TOP - 0.5, h: 32 };
{
  const P = PYRAMID;
  hull([[P.x - P.half, P.y, P.z - P.half], [P.x + P.half, P.y, P.z - P.half], [P.x - P.half, P.y, P.z + P.half], [P.x + P.half, P.y, P.z + P.half], [P.x, P.y + P.h, P.z]], 'pyramid');
}

// ------------------------------------------------------------------ the three doors
const door = (x, to, sign) => ({ x, z: HALL.z1 - 2, y: 0, yaw: 0, r: 2.6, to, sign });
const portals = [
  door(-18, { x: 104, z: 164, y: 0, yaw: -Math.PI / 2 }, 'scarab'), // past the boulders and the quicksand
  door(3, { x: -9, z: -14, y: 0, yaw: 0 }, 'eye'), // back to the start
  door(19, { x: 123, z: 112, y: 0, yaw: 0 }, 'cobra'), // into the quicksand
];

// ------------------------------------------------------------------ moving parts
const BOULDER = 3.2;
const axe = (x, offset) => ({ id: 'axe', x, y: 14, z: 164, axis: { x: 1, y: 0, z: 0 }, swing: 0.5, period: 4, offset, boxes: [{ x: 0, y: -11.4, z: 0, hx: 0.35, hy: 1.7, hz: 2.6 }] });
const movers = [
  // Two boulders roll opposite ways. There is just room for a ball between their tracks.
  { id: 'boulder', x: 42, y: BOULDER, z: 84, slide: { x: 58, y: 0, z: 0 }, period: 12, boxes: [{ x: 0, y: 0, z: 0, r: BOULDER }] },
  { id: 'boulder', x: 42, y: BOULDER, z: 96, slide: { x: 58, y: 0, z: 0 }, period: 12, offset: 0.5, boxes: [{ x: 0, y: 0, z: 0, r: BOULDER }] },
  axe(90, 0), axe(68, 0.33), axe(46, 0.66),
  { id: 'block', x: 8, y: 2.3, z: 157, slide: { x: 0, y: 0, z: 14 }, period: 8, boxes: [{ x: 0, y: 0, z: 0, hx: 1.6, hy: 2.3, hz: 4 }] },
];

// ------------------------------------------------------------------ scenery
const props = [];
const rng = mulberry32(1922);
const clear = (x, z) => plan.dist(x, z) > 6 && Math.max(Math.abs(x - PYRAMID.x), Math.abs(z - PYRAMID.z)) > PYRAMID.half + 4 && !(x < -14 && x > -48 && z > -10 && z < 30);
for (const [kind, n, pad, s0, s1] of [['palm', 46, 7, 0.8, 1.3], ['rock', 30, 6, 0.6, 1.3], ['deadtree', 8, 9, 0.7, 1]]) {
  for (let i = 0, placed = 0; i < n * 30 && placed < n; i++) {
    const x = lerp(-72, 160, rng()), z = lerp(-56, 220, rng());
    if (!maskAt(x, z) || !clear(x, z) || props.some((p) => Math.hypot(p.x - x, p.z - z) < pad)) continue;
    props.push({ kind, x, z, y: heightAt(x, z), s: lerp(s0, s1, rng()), rot: rng() * 6.28, v: Math.floor(rng() * 1000) });
    placed++;
  }
}

const cartPath = [[0, 26], [5, 41], [0, 55], [0, 74], [10, 84], [28, 90], [100, 90], [111, 97], [109, 108], [109, 122], [115, 127], [123, 134], [123, 148], [117, 160], [104, 164], [20, 164], [5, 153], [-6, 153], [-16, 161]];
function aimAt(x, z) {
  const to = (a, b) => ({ x: a, z: b });
  if (z < 73) return z < 41 ? to(Math.abs(x) < 3 ? 0 : x > 0 ? 4.5 : -4.5, 46) : to(0, 92);
  if (x < 30 && z < 110) return x < 12 && z < 88 ? to(-2, 97) : to(40, 90);
  if (z < 103 && x < 112) return to(120, 90);
  if (x > 104 && z < 124) return to(109, 126);
  if (x > 104 && z < 151) return to(x < 114 && z < 130 ? 123 : 123, 138 + Math.max(0, z - 128));
  if (x > 14) return to(6, 164);
  return to(hole.x, hole.z);
}

export default {
  id: 'tomb', name: "Pharaoh's Tomb", par: 7, theme: 'tomb', music: 'haunted', decor: 'tomb',
  describe: 'A maze of boulders, quicksand and swinging axes. The mural by the tee shows which of the three doors to trust. The cup is on top of a pyramid.',
  look: {
    swatch: 'linear-gradient(#ffd9a0 42%, #e0b266 42% 60%, #c9a26a 60% 80%, #1f9e95 80%)',
    sky: ['#3d7fc4', '#ffdca6', '#ffc983'], fog: ['#f3d3a0', 200, 700], sun: '#ffe9b8', sunDir: [-0.4, 0.82, -0.32], hemi: ['#fff0d2', '#b98d52', 1.05], sunI: 2.15,
    cliff: '#c99a5c', clouds: { n: 6, y: [90, 130], color: '#fff2da' },
    surf: { [SURF.ROUGH]: '#e6be78', [SURF.FAIRWAY]: '#c8a878', [SURF.GREEN]: '#c3a06c', [SURF.TEE]: '#2f6fb8', [SURF.PATH]: '#d3ab6c', [SURF.SAND]: '#f0cd86', [SURF.ROCK]: '#b88d57' },
    // Painted floors: lapis and gold borders, a teal burial chamber, a red altar.
    tint(x, z, s) {
      if (s !== SURF.GREEN) return null;
      const chk = (Math.floor(x / 4) + Math.floor(z / 4)) & 1;
      if (inRect(x, z, CHAMBER)) {
        const k = Math.max(Math.abs(x - hole.x), Math.abs(z - hole.z));
        if (k < ALTAR.top) return '#35b8a4';
        if (k < ALTAR.foot) return Math.floor((k - ALTAR.top) / 2.1) % 2 ? '#e3b54c' : '#cf9a3c';
        return chk ? '#2a8f8a' : '#26837f';
      }
      if (inRect(x, z, HALL)) return chk ? '#b9925c' : '#a98350';
      return chk ? '#cba873' : '#bf9b66';
    },
    flag: '#1f56c4',
  },
  length: Math.round(polyLen(path)), bounds, cell: 2, loft: PUTT_LOFT,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, aimAt,
  killY: -30, waterY: null, waters: [], ponds: [], lakes: [], path, cartPath,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, inWater: () => false,
  props, decks, solids, movers, portals,
  walls, pyramid: PYRAMID, columns, obelisks, quicksand, boulder: BOULDER, top: TOP, altar: ALTAR, chamber: CHAMBER, hall: HALL,
};
