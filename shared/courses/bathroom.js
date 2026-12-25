// Bathroom: tee off from the edge of the wash basin and down a wet towel to the tiles, past an electric toothbrush and
// round to the shampoo bottles, which are all springy pumps. Three pipes lead out: one floats you down the bath, one is a
// shortcut under the floor and one flushes you back. Then it is through the shower door to the plughole.
import { SURF } from '../constants.js';
import { polyLen, rectDist, blobDist, clamp01, solidsKit, rect, disc, lanesDist, strips } from './household.js';
import { smoothstep } from '../math.js';

const tee = { x: 0, z: 0 }, hole = { x: -54, z: 34 };
const ROOM = { x0: -164, x1: 60, z0: -64, z1: 168 };
const kit = solidsKit();

const BASIN = { hw: 18, z0: -24, z1: 14, h: 12 };
const TOWEL = { hw: 13, z0: 14, z1: 54 };
const TILES = { x0: -15, x1: 15, z0: 52, z1: 126 };
const SHELF = { x0: -86, x1: 15, z0: 98, z1: 126 }; // the run of shampoo bottles
const TUB = { x0: -150, x1: -100, z0: -38, z1: 98, bed: 3, step: 9, top: 12, level: 7.7, wall: 3 };
const MAT = { x0: -100, x1: -66, z0: -34, z1: -14 }; // a towel hung over the side of the bath
const FLOOR = { x0: -82, x1: -22, z0: -38, z1: -10 };
const DOOR = { x0: -64, x1: -44, z0: -12, z1: 16 };
const TRAY = { x: hole.x, z: hole.z, r: 24, depth: 2.4 };
const WHIRL = { r: 15 }; // the water circling the drain
const lanes = [
  rect(-BASIN.hw, BASIN.hw, BASIN.z0, BASIN.z1), rect(-TOWEL.hw, TOWEL.hw, 12, 54), rect(TILES.x0, TILES.x1, TILES.z0, TILES.z1), rect(SHELF.x0, SHELF.x1, SHELF.z0, SHELF.z1),
  rect(TUB.x0, TUB.x1, TUB.z0, TUB.z1), rect(MAT.x0 - 2, MAT.x1, MAT.z0, MAT.z1), rect(FLOOR.x0, FLOOR.x1, FLOOR.z0, FLOOR.z1), rect(DOOR.x0, DOOR.x1, DOOR.z0, DOOR.z1), disc(TRAY.x, TRAY.z, TRAY.r),
];
const laneDist = lanesDist(lanes);
const inR = (r, x, z, p = 0) => rectDist(x, z, r.x0, r.x1, r.z0, r.z1) <= p;
const trayR = (x, z) => Math.hypot(x - TRAY.x, z - TRAY.z);
const suds = [{ x: -5, z: 66, r: 7.5, seed: 1.2 }, { x: -20, z: 117, r: 7, seed: 3 }, { x: -70, z: 107, r: 7, seed: 5 }, { x: -70, z: -20, r: 6, seed: 0.4 }];

const onBasin = (x, z) => rectDist(x, z, -BASIN.hw, BASIN.hw, BASIN.z0, BASIN.z1) <= 0;
const onTowel = (x, z) => Math.abs(x) < TOWEL.hw + 0.8 && z > TOWEL.z0 && z < TOWEL.z1;
function heightAt(x, z) {
  if (onBasin(x, z)) return BASIN.h;
  if (onTowel(x, z)) { const t = (z - TOWEL.z0) / (TOWEL.z1 - TOWEL.z0); return BASIN.h * (1 - t) * (1 - 0.25 * t); } // eases out at the bottom
  // The bath is raised, with a sloping end to climb out by.
  if (inR(TUB, x, z, 1.9) && !(x > TUB.x1 && inR(MAT, x, z))) return TUB.bed + (TUB.step - TUB.bed) * smoothstep(14, -12, z);
  if (inR(MAT, x, z, 0.8)) { const t = (x - MAT.x0) / (MAT.x1 - MAT.x0); return TUB.step * clamp01(1 - t) * (1 - 0.25 * t); }
  // The shower tray falls to the drain, flat under the cup.
  return -TRAY.depth * clamp01((TRAY.r - 2 - trayR(x, z)) / (TRAY.r - 6));
}
function surfaceAt(x, z) {
  if (onBasin(x, z)) return z > -16 && Math.abs(x) < 14 ? SURF.TEE : SURF.ROCK;
  if (onTowel(x, z) || (inR(MAT, x, z, 0.8) && x > TUB.x1)) return SURF.FAIRWAY;
  if (inR(TUB, x, z, 1.9)) return SURF.SNOW; // wet enamel
  if (trayR(x, z) < WHIRL.r) return SURF.MILK; // shallow running water drags the same way
  if (trayR(x, z) < TRAY.r) return SURF.GREEN;
  if (suds.some((b) => blobDist(b, x, z) < 0)) return SURF.ICE;
  return SURF.PATH;
}
const maskAt = (x, z) => x > ROOM.x0 && x < ROOM.x1 && z > ROOM.z0 && z < ROOM.z1;
const bathDist = (x, z) => Math.max(rectDist(x, z, TUB.x0 - 1.5, TUB.x1 + 1.5, -40, TUB.z1 + 1.5), z < 20 ? (heightAt(x, z) - TUB.level) * 4 : -9);
const waters = [{ box: { minX: TUB.x0 - 2, maxX: TUB.x1 + 2, minZ: -14, maxZ: TUB.z1 + 2 }, level: TUB.level, dist: bathDist }];
const water = { waterY: null, ponds: [], lakes: [], waters, waterAt: (x, z) => (bathDist(x, z) < 0 ? TUB.level : null), inWater: (x, z) => bathDist(x, z) < 0 };

// ------------------------------------------------------------------ colliders
for (const [x0, x1, z0, z1] of [[ROOM.x0 - 3, ROOM.x0, ROOM.z0, ROOM.z1], [ROOM.x1, ROOM.x1 + 3, ROOM.z0, ROOM.z1], [ROOM.x0, ROOM.x1, ROOM.z0 - 3, ROOM.z0], [ROOM.x0, ROOM.x1, ROOM.z1, ROOM.z1 + 3]]) kit.box(x0, x1, -4, 80, z0, z1, 'room');
// Rolled flannels line the tiles, with gaps a cart can use. The basin has a lip, the towels folded edges, the shower a kerb.
const GATES = [[15, 84], [-40, 98], [-40, 126], [-22, -34], [-50, -38]];
kit.rails(lanes, {
  heightAt, open: (x, z) => GATES.some(([gx, gz]) => Math.hypot(x - gx, z - gz) < 1.4),
  style: (x, z, e) => {
    const ix = x - e.nx * 0.5, iz = z - e.nz * 0.5;
    if (inR(TUB, ix, iz)) return null;
    if (onBasin(ix, iz)) return { kind: 'lip', h: 2.2, t: 1.6 };
    if (onTowel(ix, iz) || inR(MAT, ix, iz)) return { kind: 'fold', h: 2.2, t: 1.4 };
    if (inR(SHELF, ix, iz) && ix < -84) return null;
    if (e.arc || inR(DOOR, ix, iz, 0.1)) return { kind: 'kerb', h: 2.6, t: 1.6 };
    return { kind: 'flannel', h: 2.4, t: 2 };
  },
});
// The bath's sides, open where the towel hangs over the edge.
{
  const T = TUB, w = T.wall, side = { slick: true, bounce: 0.7 };
  kit.box(T.x0 - w, T.x0, 0, T.top, T.z0 - w, T.z1 + w, 'tub', side);
  kit.box(T.x0, T.x1 + w, 0, T.top, T.z1, T.z1 + w, 'tub', side);
  kit.box(T.x0, T.x1 + w, 0, T.top, T.z0 - w, T.z0, 'tub', side);
  kit.box(T.x1, T.x1 + w, 0, T.top, MAT.z1, T.z1, 'tub', side);
  kit.box(T.x1, T.x1 + w, 0, T.top, T.z0, MAT.z0, 'tub', side);
}

// 1. The toothbrush on the tiles, and a comb across the corner to bank off.
const BRUSH = { x: 0, z: 84, spin: 0.8, len: 9.5 };
kit.bank(15.7, 98, -13, 126.7, { kind: 'comb' });
// 2. Shampoo pumps: springy posts that throw a ball off.
const posts = [[-34, 105, 0], [-34, 119, 1], [-48, 112, 2], [-61, 104, 3], [-61, 120, 0]].map(([x, z, v]) => ({ x, z, y: 0, r: 2.5, h: 9, kick: 15, v }));
// 3. The pipes. Each is a teleporter: `to` is where it comes out.
const PIPES = { x: -84, r: 3.2, h: 12 };
const pipes = [
  { z: 102.5, to: { x: -27, z: -24, y: 0, yaw: -Math.PI / 2 }, color: '#f2b632', sign: 'shower' },
  { z: 112, to: { x: -125, z: 92, y: TUB.bed, yaw: Math.PI }, color: '#4a9fd8', sign: 'bath' },
  { z: 121.5, to: { x: 9, z: 57, y: 0, yaw: 0 }, color: '#e05a4a', sign: 'back' },
];
const portals = pipes.map((p) => ({ x: PIPES.x + 1.2, z: p.z, y: 0, yaw: -Math.PI / 2, r: PIPES.r, to: p.to }));
{
  let z = SHELF.z0;
  for (const p of pipes) { kit.box(-90, PIPES.x + 2.2, 0, PIPES.h, z, p.z - PIPES.r - 0.3, 'panel', { slick: true, bounce: 0.6 }); z = p.z + PIPES.r + 0.3; }
  kit.box(-90, PIPES.x + 2.2, 0, PIPES.h, z, SHELF.z1, 'panel', { slick: true, bounce: 0.6 });
  kit.box(-90, PIPES.x - 1.5, 0, PIPES.h, SHELF.z0, SHELF.z1, 'panel');
}
// 4. Ducks drift from side to side in the bath, and the sponge floats at the far end.
const ducks = [[-141, 66, 32, 7, 0], [-109, 42, -32, 8.5, 0.3], [-141, 20, 32, 7.5, 0.6]].map(([x, z, dx, period, offset]) => ({ x, z, dx, period, offset, s: 1.1 }));
// 5. A wedge of soap in the middle of the floor turns a ball from either side towards the shower.
const WEDGE = { x: -54, z: -17.5, d: 20.5 };
kit.bank(WEDGE.x - WEDGE.d, WEDGE.z - WEDGE.d, WEDGE.x, WEDGE.z, { kind: 'soap', t: 1.6 });
kit.bank(WEDGE.x, WEDGE.z, WEDGE.x + WEDGE.d, WEDGE.z - WEDGE.d, { kind: 'soap', t: 1.6 });

// Big things on the floor.
const things = { toilet: { x: 34, z: 146, r: 12, h: 20 }, bottle: { x: -34, z: 74, r: 5, h: 22 }, duck: { x: 40, z: 70, s: 2.4 }, scales: { x: 38, z: 20, hx: 11, hy: 1.6, hz: 11 }, slippers: [[34, 106, 0.3], [44, 103, 0.1]] };
kit.cyl(things.toilet.x, things.toilet.z, things.toilet.r, things.toilet.h);
kit.cyl(things.bottle.x, things.bottle.z, things.bottle.r, things.bottle.h);
kit.ball(things.duck.x, 6, things.duck.z, 7.5);
for (const [x, z, yaw] of things.slippers) kit.decks.push({ x, y: 1.6, z, yaw, pitch: 0, hx: 3.2, hy: 1.6, hz: 8, kind: 'solid' });
kit.box(things.scales.x - 11, things.scales.x + 11, 0, 3.2, things.scales.z - 11, things.scales.z + 11);

// ------------------------------------------------------------------ moving parts
const GLASS = { x: -63.4, z: 3, len: 17.5 };
const movers = [
  { id: 'brush', x: BRUSH.x, y: 0, z: BRUSH.z, axis: { x: 0, y: 1, z: 0 }, spin: BRUSH.spin, phase: 0.4, boxes: [{ x: 0, y: 1.5, z: 0, hx: 0.9, hy: 0.9, hz: BRUSH.len }, { x: 0, y: 1.7, z: BRUSH.len - 2.2, hx: 1.3, hy: 1.3, hz: 2.4 }] },
  ...ducks.map((d, i) => ({ id: 'duck', x: d.x, y: TUB.level + 1.4, z: d.z, slide: { x: d.dx, y: 0, z: 0 }, period: d.period, offset: d.offset, boxes: [{ x: 0, y: 0, z: 0, r: 3.4 }], i })),
  // The shower's glass door swings to and fro on its hinge.
  { id: 'door', x: GLASS.x, y: 0, z: GLASS.z, axis: { x: 0, y: 1, z: 0 }, phase: 0.86, swing: 0.72, period: 6, hold: 1.3, offset: 0.7, boxes: [{ x: 0, y: 6.2, z: GLASS.len / 2, hx: 0.3, hy: 6, hz: GLASS.len / 2 }] },
];

// Nothing stops on the wet towels, and the bath water runs towards the sloping end.
const runs = [
  { x0: -TOWEL.hw, x1: TOWEL.hw, z0: TOWEL.z0 + 2, z1: TOWEL.z1, x: 0, z: 1, a: 9, max: 16 },
  { x0: MAT.x0 - 4, x1: MAT.x1, z0: MAT.z0, z1: MAT.z1, x: 1, z: 0, a: 12, max: 15 },
  { x0: TUB.x0, x1: TUB.x1, z0: -18, z1: TUB.z1, x: 0, z: -1, a: 26, max: 13 },
];
const push = strips(runs);
function ballPush(x, z) {
  const dx = TRAY.x - x, dz = TRAY.z - z, r = Math.hypot(dx, dz);
  if (r > WHIRL.r || r < 0.5) return push(x, z);
  // A ball inside the whirlpool is swept round and in.
  const ux = dx / r, uz = dz / r, k = r < 7 ? 0 : 0.7, n = Math.hypot(1, k);
  return { x: (ux - uz * k) / n, z: (uz + ux * k) / n, a: 26, max: 9 };
}

const path = [[0, 0], [0, 92], [-8, 110], [-84, 112], [-125, 92], [-125, -22], [-104, -24], [-66, -24], [-59, -16], [-54, 4], [-54, 34]];
const cartPath = [[0, 0], [0, 56], [0, 64], [-11, 74], [-12, 86], [-8, 98], [-12, 110], [-40, 112], [-48, 119], [-58, 112], [-70, 112], [-82, 112], [-125, 86], [-125, -20], [-112, -24], [-94, -24], [-70, -20], [-60, -10], [-50, 0], [-48, 14], [-50, 28]];

export default {
  id: 'bathroom', name: 'Bathroom Splash', par: 5, theme: 'household', music: 'sky', decor: 'bathroom', loft: 0.25, aimNear: 36, aimAhead: 34,
  describe: 'Down the wet towel, through the springy shampoo and into the plumbing. Pick the right pipe, float down the bath and beat the shower door.',
  look: {
    sky: ['#e6f6fb', '#cdeaf2', '#b5dbe6'], fog: ['#d3edf4', 320, 1100], sun: '#fff8ea', sunDir: [0.35, 0.85, -0.4], hemi: ['#f2fbff', '#9fc3cc', 1.15], sunI: 1.9,
    cliff: '#f4f8fa', clouds: { n: 0 }, sea: true, flag: '#ff7a3d',
    surf: { [SURF.PATH]: '#bfe3ea', [SURF.TEE]: '#ffd9e0', [SURF.ROCK]: '#fafdff', [SURF.FAIRWAY]: '#ff9eb0', [SURF.GREEN]: '#e4f1f6', [SURF.ICE]: '#cfeaf6', [SURF.SNOW]: '#f4fafc' },
    tint(x, z, s) {
      const tile = (a, b) => ((Math.floor(x / 6) + Math.floor(z / 6)) & 1 ? a : b);
      if (s === SURF.PATH || s === SURF.ICE) return laneDist(x, z) < 1 ? tile('#7cc4d2', '#a9dde6') : tile('#dcebee', '#f3f8f9');
      if (s === SURF.FAIRWAY) return x < -60 ? (Math.floor(x / 4) & 1 ? '#7fcf9e' : '#f0fff4') : Math.floor(z / 4) & 1 ? '#ff9eb0' : '#fff0f2';
      if (s === SURF.TEE) return '#ffc9d3';
      if (s === SURF.GREEN || s === SURF.MILK) return '#e8f3f8';
      return null;
    },
    swatch: 'linear-gradient(#cdeaf2 42%, #ff9eb0 42% 55%, #7cc4d2 55% 82%, #ffd23f 82%)',
  },
  length: Math.round(polyLen(path)), bounds: { minX: ROOM.x0 - 2, maxX: ROOM.x1 + 2, minZ: ROOM.z0 - 2, maxZ: ROOM.z1 + 2 }, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, killY: -20, path, cartPath,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, outOfPlay: (x, z) => laneDist(x, z) > 1.8, ...water, props: [], decks: kit.decks, solids: kit.solids, posts, movers, portals, ballPush,
  belt: (x, z) => (inR(TUB, x, z) && z > -14 ? { x: 0, z: -5 } : null),
  // For the decor module.
  room: ROOM, basin: BASIN, towel: TOWEL, tray: TRAY, shelf: SHELF, tub: TUB, mat: MAT, floor: FLOOR, suds, pipes, pipeWall: PIPES, ducks, wedge: WEDGE, glass: GLASS, things, brush: BRUSH, whirl: WHIRL, laneDist,
};
