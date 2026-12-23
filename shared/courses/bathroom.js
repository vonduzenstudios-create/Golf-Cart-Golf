// Bathroom: tee off from the edge of the wash basin and down a wet towel to the tiles. Soap suds are as slippery as
// ice, an electric toothbrush is spinning on the floor and rubber ducks are on the loose. Turn right into the shower,
// where the water circling the drain carries a ball down into the cup.
import { SURF } from '../constants.js';
import { polyLen, polyDist, rectDist, blobDist, clamp01, solidsKit, DRY } from './household.js';

const tee = { x: 0, z: 0 }, hole = { x: -40, z: 146 };
const ROOM = { x0: -84, x1: 66, z0: -40, z1: 192 };
const kit = solidsKit();

const BASIN = { hw: 18, z0: -24, z1: 14, h: 12 };
const TOWEL = { hw: 13, z0: 14, z1: 54 };
const TRAY = { x: hole.x, z: hole.z, r: 24, depth: 2.4 };
const WHIRL = { r: 15 }; // the water circling the drain
const trayR = (x, z) => Math.hypot(x - TRAY.x, z - TRAY.z);

// The tiled lane: straight on from the towel, then a right turn to the shower.
const LANE = [[13, 54], [15, 64], [15, 110], [-22, 154], [-42, 134], [-15, 101], [-15, 64], [-13, 54]];
const suds = [{ x: -6, z: 66, r: 8, seed: 1.2 }, { x: 8, z: 104, r: 8.5, seed: 3 }, { x: -14, z: 116, r: 6, seed: 5 }];

const onBasin = (x, z) => rectDist(x, z, -BASIN.hw, BASIN.hw, BASIN.z0, BASIN.z1) <= 0;
const onTowel = (x, z) => Math.abs(x) < TOWEL.hw + 0.8 && z > TOWEL.z0 && z < TOWEL.z1;
function heightAt(x, z) {
  if (onBasin(x, z)) return BASIN.h;
  if (onTowel(x, z)) { const t = (z - TOWEL.z0) / (TOWEL.z1 - TOWEL.z0); return BASIN.h * (1 - t) * (1 - 0.25 * t); } // eases out at the bottom
  // The shower tray falls to the drain, flat under the cup.
  return -TRAY.depth * clamp01((TRAY.r - 2 - trayR(x, z)) / (TRAY.r - 6));
}
function surfaceAt(x, z) {
  if (onBasin(x, z)) return z > -16 && Math.abs(x) < 14 ? SURF.TEE : SURF.ROCK;
  if (onTowel(x, z)) return SURF.FAIRWAY;
  if (trayR(x, z) < WHIRL.r) return SURF.MILK; // shallow running water drags the same way
  if (trayR(x, z) < TRAY.r) return SURF.GREEN;
  if (suds.some((b) => blobDist(b, x, z) < 0)) return SURF.ICE;
  return SURF.PATH;
}
const maskAt = (x, z) => x > ROOM.x0 && x < ROOM.x1 && z > ROOM.z0 && z < ROOM.z1;

// ------------------------------------------------------------------ colliders
for (const [x0, x1, z0, z1] of [[ROOM.x0 - 3, ROOM.x0, ROOM.z0, ROOM.z1], [ROOM.x1, ROOM.x1 + 3, ROOM.z0, ROOM.z1], [ROOM.x0, ROOM.x1, ROOM.z0 - 3, ROOM.z0], [ROOM.x0, ROOM.x1, ROOM.z1, ROOM.z1 + 3]]) kit.box(x0, x1, -4, 80, z0, z1, 'room');
// A lip round the basin top, and folded edges down the towel.
kit.wall(BASIN.hw - 0.8, BASIN.z0, BASIN.hw - 0.8, BASIN.z1, { kind: 'lip', y: BASIN.h, h: 2 });
kit.wall(-BASIN.hw + 0.8, BASIN.z0, -BASIN.hw + 0.8, BASIN.z1, { kind: 'lip', y: BASIN.h, h: 2 });
kit.wall(-BASIN.hw, BASIN.z0 + 0.8, BASIN.hw, BASIN.z0 + 0.8, { kind: 'lip', y: BASIN.h, h: 2 });
for (const s of [-1, 1]) kit.wall(s * (TOWEL.hw + 1), BASIN.z1 - 0.8, s * BASIN.hw, BASIN.z1 - 0.8, { kind: 'lip', y: BASIN.h, h: 2 });
for (let i = 0; i < 10; i++) {
  const z0 = TOWEL.z0 + (i / 10) * (TOWEL.z1 - TOWEL.z0), z1 = z0 + (TOWEL.z1 - TOWEL.z0) / 10;
  const y0 = heightAt(0, z0 + 0.01), y1 = heightAt(0, z1 - 0.01), pitch = Math.atan2(y0 - y1, z1 - z0);
  for (const s of [-1, 1]) kit.decks.push({ x: s * (TOWEL.hw + 0.3), y: (y0 + y1) / 2 + 0.7, z: (z0 + z1) / 2, yaw: 0, pitch, hx: 0.7, hy: 1, hz: (z1 - z0) / 2 / Math.cos(pitch) + 0.1, kind: 'fold' });
}
// Rolled flannels line the tiles; the last leg stops at the shower kerb.
const roll = { kind: 'flannel', h: 2.4, t: 2 };
for (const [a, b] of [[0, 1], [1, 2], [5, 6], [6, 7]]) kit.wall(...LANE[a], ...LANE[b], roll);
kit.wall(...LANE[2], -15.5, 146.3, roll);
kit.wall(...LANE[5], -32.2, 122, roll);
// The shower's kerb, open towards the lane.
const kerb = [];
for (let i = 0; i < 48; i++) {
  const a0 = (i / 48) * Math.PI * 2, a1 = ((i + 1) / 48) * Math.PI * 2, r = TRAY.r + 0.8, pt = (a) => [TRAY.x + Math.cos(a) * r, TRAY.z + Math.sin(a) * r];
  if (polyDist(...pt((a0 + a1) / 2), LANE) < 0.5) continue;
  kerb.push([...pt(a0), ...pt(a1)]);
  kit.wall(...pt(a0), ...pt(a1), { kind: 'kerb', h: 3 });
}

// Rubber ducks: soft and very bouncy.
const ducks = [[9, 68, 0.6, 1], [10, 92, -0.5, 1], [5, 111, 2.4, 0.8], [40, 116, -2, 2.1]].map(([x, z, rot, s]) => ({ x, z, rot, s }));
for (const d of ducks) kit.ball(d.x, 2.6 * d.s, d.z, 3.2 * d.s, { bounce: 0.95 });
// A cardboard tube guards the shower: through it, or squeeze past.
const TUBE = { x: -17, z: 130, yaw: Math.atan2(TRAY.x + 17, TRAY.z - 130), r: 4.6, len: 9 };
{
  // An open-ended tube built from flat staves. The bottom ones sit in the floor so it can be driven through.
  const n = 12, fx = Math.sin(TUBE.yaw), fz = Math.cos(TUBE.yaw);
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2, off = Math.sin(a) * TUBE.r, y = TUBE.r - 0.5 - Math.cos(a) * TUBE.r;
    if (y < 0.6) continue;
    const sy = Math.sin(TUBE.yaw / 2), cy = Math.cos(TUBE.yaw / 2), sr = Math.sin(a / 2), cr = Math.cos(a / 2);
    // Turn the stave about the tube's long axis, then turn the tube to face the shower.
    kit.decks.push({ x: TUBE.x + fz * off, y, z: TUBE.z - fx * off, yaw: 0, pitch: 0, q: { x: sy * sr, y: sy * cr, z: cy * sr, w: cy * cr }, hx: Math.tan(Math.PI / n) * TUBE.r + 0.15, hy: 0.25, hz: TUBE.len / 2, kind: 'tube' });
  }
}
// Big things on the floor.
const things = { bath: { x0: 34, x1: 66, z0: 18, z1: 100, h: 26 }, toilet: { x: 44, z: 160, r: 12, h: 20 }, bottle: { x: -34, z: 84, r: 5, h: 22 }, soap: { x: -30, z: 60, hx: 7, hy: 2.6, hz: 4.6 } };
kit.box(things.bath.x0, things.bath.x1, 0, things.bath.h, things.bath.z0, things.bath.z1, 'solid');
kit.cyl(things.toilet.x, things.toilet.z, things.toilet.r, things.toilet.h);
kit.cyl(things.bottle.x, things.bottle.z, things.bottle.r, things.bottle.h);
kit.box(things.soap.x - 7, things.soap.x + 7, 0, 5.2, things.soap.z - 4.6, things.soap.z + 4.6, 'solid', { friction: 0.05 });

// ------------------------------------------------------------------ the toothbrush
const BRUSH = { x: 0, z: 82, spin: 0.8, len: 10 };
const movers = [{
  id: 'brush', x: BRUSH.x, y: 0, z: BRUSH.z, axis: { x: 0, y: 1, z: 0 }, spin: BRUSH.spin, phase: 0.4,
  boxes: [{ x: 0, y: 1.5, z: 0, hx: 0.9, hy: 0.9, hz: BRUSH.len }, { x: 0, y: 1.7, z: BRUSH.len - 2.2, hx: 1.3, hy: 1.3, hz: 2.4 }],
}];

// A ball inside the whirlpool is swept round and in.
function ballPush(x, z) {
  if (Math.abs(x) < TOWEL.hw && z > TOWEL.z0 + 2 && z < TOWEL.z1) return { x: 0, z: 1, a: 9, max: 16 }; // nothing stops on the wet towel
  const dx = TRAY.x - x, dz = TRAY.z - z, r = Math.hypot(dx, dz);
  if (r > WHIRL.r || r < 0.5) return null;
  const ux = dx / r, uz = dz / r, k = r < 7 ? 0 : 0.7, n = Math.hypot(1, k);
  return { x: (ux - uz * k) / n, z: (uz + ux * k) / n, a: 26, max: 9 };
}

const path = [[0, 0], [0, 100], [-17, 128], [-40, 146]];
const cartPath = [[0, 0], [0, 56], [0, 62], [-11, 74], [-12, 84], [-9, 98], [-5, 112], [-7, 123], [-17, 130], [-29, 138], [-34, 142]];

export default {
  id: 'bathroom', name: 'Bathroom Splash', par: 3, theme: 'household', music: 'sky', decor: 'bathroom',
  describe: 'Down the wet towel, over the soap suds and past a runaway toothbrush, then let the shower drain do the rest.',
  look: {
    sky: ['#e6f6fb', '#cdeaf2', '#b5dbe6'], fog: ['#d3edf4', 260, 900], sun: '#fff8ea', sunDir: [0.35, 0.85, -0.4], hemi: ['#f2fbff', '#9fc3cc', 1.15], sunI: 1.9,
    cliff: '#f4f8fa', clouds: { n: 0 }, sea: true, flag: '#ff7a3d',
    surf: { [SURF.PATH]: '#bfe3ea', [SURF.TEE]: '#ffd9e0', [SURF.ROCK]: '#fafdff', [SURF.FAIRWAY]: '#ff9eb0', [SURF.GREEN]: '#e4f1f6', [SURF.ICE]: '#cfeaf6' },
    tint(x, z, s) {
      const tile = (a, b) => ((Math.floor(x / 6) + Math.floor(z / 6)) & 1 ? a : b);
      if (s === SURF.PATH || s === SURF.ICE) return polyDist(x, z, LANE) < 0 ? tile('#7cc4d2', '#a9dde6') : tile('#dcebee', '#f3f8f9');
      if (s === SURF.FAIRWAY) return Math.floor(z / 4) & 1 ? '#ff9eb0' : '#fff0f2';
      if (s === SURF.TEE) return '#ffc9d3';
      if (s === SURF.GREEN || s === SURF.MILK) return Math.floor(trayR(x, z) / 4) & 1 ? '#d3e6ee' : '#edf6fa';
      return null;
    },
    swatch: 'linear-gradient(#cdeaf2 42%, #ff9eb0 42% 55%, #7cc4d2 55% 82%, #ffd23f 82%)',
  },
  length: Math.round(polyLen(path)), bounds: { minX: ROOM.x0 - 2, maxX: ROOM.x1 + 2, minZ: ROOM.z0 - 2, maxZ: ROOM.z1 + 2 }, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, killY: -20, path, cartPath,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, ...DRY, props: [], decks: kit.decks, solids: kit.solids, movers, ballPush,
  room: ROOM, basin: BASIN, towel: TOWEL, tray: TRAY, lane: LANE, suds, kerb, ducks, tube: TUBE, things, brush: BRUSH, whirl: WHIRL,
};
