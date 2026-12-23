// Wild West Mine: roll out of a frontier town, down through a working gold mine where an ore cart keeps crossing the
// tunnel, and out onto a cliff. A powder-charged ramp fires a ball that hits it squarely over the canyon; the rickety
// trestle beside it is the safe way over for slow balls and for carts. Anything short goes into the river far below.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, smoothstep, lerp, pathDist, mulberry32 } from '../math.js';
import { collector, cupDish, polyLen, rectDist } from './adventure-kit.js';

const tee = { x: 0, z: 0 };
const hole = { x: 20, z: 201 };
const MX = 24; // centre line of the tunnel and ramp
const TOWN = { x0: -14, x1: 14, z0: -24, z1: 44 };
const TUNNEL = { x0: MX - 9, x1: MX + 9, z0: 80, z1: 126, h: 11 };
const SIDING = { x0: MX - 17, x1: MX + 17, z0: 98, z1: 106 }; // where the ore cart crosses
const LEDGE = { x0: 5, x1: 51, z0: 126, z1: 148 };
const FAR = { x0: -4, x1: 58, z0: 180, z1: 220 };
const KICKER = { x0: MX - 4, x1: MX + 4, z0: 136, z1: 148, h: 3.4 };
const TRESTLE = { x: 43, hw: 4.2, z0: 145.5, z1: 182.5 };
const GULCH = [[0, 38], [0, 48], [MX, 74], [MX, 84]];

// Floor height along the hole: town, a drop, the level siding, another drop, the ledge.
const floorZ = (z) => (z < 82 ? 7 : z < SIDING.z0 ? lerp(7, 3.5, smoothstep(82, SIDING.z0, z)) : z < SIDING.z1 ? 3.5 : lerp(3.5, 0, smoothstep(SIDING.z1, 126, z)));
const gulchHW = (z) => lerp(14, 9, smoothstep(50, 76, z));
/** Metres outside the playable floor on the near side of the canyon. */
function outDist(x, z) {
  return Math.min(rectDist(x, z, TOWN), Math.max(0, pathDist(x, z, GULCH).d - gulchHW(z)), rectDist(x, z, TUNNEL), rectDist(x, z, SIDING), rectDist(x, z, LEDGE));
}
function heightAt(x, z) {
  if (z > 160) {
    const out = rectDist(x, z, FAR);
    return cupDish(x, z, hole) + (fbm(x / 14, z / 14, 12) * 0.5 + 0.2) * smoothstep(16, 24, Math.hypot(x - hole.x, z - hole.z)) * smoothstep(181, 188, z) * (1 - smoothstep(0, 1, out));
  }
  const out = outDist(x, z);
  if (x > KICKER.x0 - 0.1 && x < KICKER.x1 + 0.1 && z > KICKER.z0) { const t = (z - KICKER.z0) / (KICKER.z1 - KICKER.z0); return KICKER.h * t * (0.4 + 0.6 * t); }
  if (out <= 0.6) return floorZ(z);
  // Red rock walls the hole in: steep cliffs with ledges, too high to fly over.
  return floorZ(z) + 25 * smoothstep(0.4, 8, out) + (fbm(x / 9, z / 9, 40) * 4 + 3) * smoothstep(5, 14, out);
}
function surfaceAt(x, z) {
  if (z > 160) return Math.hypot(x - hole.x, z - hole.z) < 15 ? SURF.GREEN : rectDist(x, z, FAR) > 0 ? SURF.ROCK : SURF.FAIRWAY;
  if (outDist(x, z) > 0.5) return SURF.ROCK;
  if (Math.abs(x) < 10 && z > -16 && z < 6) return SURF.TEE;
  if (x > KICKER.x0 && x < KICKER.x1 && z > KICKER.z0) return SURF.BRIDGE;
  if (z > 78 && z < TUNNEL.z1) return SURF.PATH;
  return SURF.FAIRWAY;
}
const maskAt = (x, z) => {
  if (z > 160) return z >= FAR.z0 + fbm(x / 6, 3, 9) * 0.8 && rectDist(x, z, FAR) < 3;
  return z <= LEDGE.z1 && z > -44 && x > -36 && x < 74 && outDist(x, z) < 22;
};

// ------------------------------------------------------------------ colliders
const { decks, solids, box, wall, plank, post, hull } = collector();
// Main street: a row of false-front buildings either side, with sloping roofs behind them so no ball gets stuck up there.
const buildings = [[-1, -24, -8, 'BANK'], [-1, -8, 8, 'SALOON'], [-1, 8, 22, 'GENERAL STORE'], [-1, 22, 40, 'HOTEL'], [1, -24, -10, 'JAIL'], [1, -10, 6, 'BARBER'], [1, 6, 24, 'ASSAYER'], [1, 24, 40, 'LIVERY']]
  .map(([s, z0, z1, sign], i) => ({ s, z0, z1, sign, i, h: 7 + (i * 37 % 3) * 0.9, x0: 13, x1: 19, y: 7 }));
for (const b of buildings) {
  const pts = [];
  for (const z of [b.z0, b.z1]) pts.push([b.s * b.x0, b.y - 1, z], [b.s * b.x1, b.y - 1, z], [b.s * b.x0, b.y + b.h, z], [b.s * b.x1, b.y + b.h + 8, z]);
  hull(pts, 'building');
}
wall(-13, -23, 13, -23, 'fence', { y: 7, h: 2.4 });
hull([-14, 14].flatMap((x) => [[x, 6, -23], [x, 6, -29], [x, 9.4, -23], [x, 19, -29]]), 'slope'); // the bank behind it
// A stagecoach parked across the street.
box(-7.5, -1.5, 7, 10.6, 26, 29.4, 'coach');

// The mine: rock walls either side of the tunnel, open at the siding, and the mountain on top.
const T = TUNNEL;
for (const [z0, z1] of [[T.z0 - 2, SIDING.z0], [SIDING.z1, T.z1]]) for (const x of [T.x0 - 3, T.x1]) box(x, x + 3, -1, 20, z0, z1, 'rockwall');
for (const x of [SIDING.x0 - 2, SIDING.x1]) box(x, x + 2, 2, 16, SIDING.z0 - 1, SIDING.z1 + 1, 'rockwall');
box(T.x0 - 7, T.x1 + 7, 7 + T.h, 40, T.z0 - 2, SIDING.z0, 'rockroof');
box(T.x0 - 11, T.x1 + 11, 3.5 + T.h, 40, SIDING.z0, SIDING.z1, 'rockroof');
box(T.x0 - 7, T.x1 + 7, 3.5 + T.h, 40, SIDING.z1, T.z1, 'rockroof');

// The ledge: funnel fences feed the ramp, a rail runs along the drop, and the way to the trestle is open on the left.
const L = LEDGE, K = KICKER;
wall(9, 129, K.x0 - 0.5, 138, 'fence', { h: 2 });
wall(K.x0 - 0.5, 138, K.x0 - 0.5, L.z1 - 0.6, 'fence', { h: 4.6 });
wall(K.x1 + 0.5, 138, K.x1 + 0.5, L.z1 - 0.6, 'fence', { h: 4.6 });
wall(L.x0, L.z1 - 0.7, K.x0 - 0.5, L.z1 - 0.7, 'fence', { h: 2.2 });
wall(K.x1 + 0.5, L.z1 - 0.7, TRESTLE.x - TRESTLE.hw - 0.4, L.z1 - 0.7, 'fence', { h: 2.2 });
wall(TRESTLE.x + TRESTLE.hw + 0.4, L.z1 - 0.7, L.x1, L.z1 - 0.7, 'fence', { h: 2.2 });
// The trestle.
for (let z = TRESTLE.z0; z < TRESTLE.z1 - 0.1; z += 3.7) {
  plank({ x: TRESTLE.x, y: 0.12, z }, { x: TRESTLE.x, y: 0.12, z: z + 3.7 }, TRESTLE.hw, 'trestle');
  for (const s of [-1, 1]) plank({ x: TRESTLE.x, y: 0, z }, { x: TRESTLE.x, y: 0, z: z + 3.7 }, 0.25, 'trestlerail', { t: 2, up: 2, side: s * (TRESTLE.hw + 0.25) });
}
// The far mesa is fenced all round except where shots land.
const F = FAR;
wall(F.x0, F.z0 + 2, F.x0, F.z1, 'fence', { h: 2.8 });
wall(F.x1, F.z0 + 2, F.x1, F.z1, 'fence', { h: 2.8 });
wall(F.x0, F.z1, F.x1, F.z1, 'fence', { h: 5 });
const tower = { x: 41, z: 204 };
for (const dx of [-3, 3]) for (const dz of [-3, 3]) post(tower.x + dx, tower.z + dz, 0.45, 0, 10, 'towerleg');
post(tower.x, tower.z, 5, 10, 7, 'tank');
hull([...Array(8)].map((_, i) => [tower.x + Math.cos(i * Math.PI / 4) * 5.6, 17, tower.z + Math.sin(i * Math.PI / 4) * 5.6]).concat([[tower.x, 22, tower.z]]), 'tankroof');
const cacti = [[9, 190, 1], [32, 193, 1.1], [6, 212, 0.9], [33, 213, 1.1], [52, 188, 1], [52, 213, 0.9]];
for (const [x, z, s] of cacti) post(x, z, 0.8 * s, 0, 6 * s, 'cactus');

// ------------------------------------------------------------------ moving parts
const movers = [
  { id: 'orecart', x: MX - 13.5, y: 3.5 + 1.9, z: 102, slide: { x: 27, y: 0, z: 0 }, period: 9, boxes: [{ x: 0, y: 0, z: 0, hx: 2.4, hy: 1.5, hz: 1.7 }] },
];
// Powder charge: shoves a ball along the ramp fast enough to clear the canyon.
const STRIP = { x0: K.x0, x1: K.x1, z0: 131, z1: 147.4 };
const ballPush = (x, z) => (x > STRIP.x0 && x < STRIP.x1 && z > STRIP.z0 && z < STRIP.z1 ? { x: 0, z: 1, a: 110, max: 35 } : null);

// ------------------------------------------------------------------ scenery
const props = [];
const rng = mulberry32(1849);
for (let i = 0; i < 40; i++) {
  const x = lerp(-2, 56, rng()), z = lerp(184, 218, rng());
  if (Math.hypot(x - hole.x, z - hole.z) < 13 || Math.abs(x - TRESTLE.x) < 5 || cacti.some((c) => Math.hypot(c[0] - x, c[1] - z) < 3)) continue;
  props.push({ kind: 'grass', x, z, y: heightAt(x, z), s: 0.7 + rng() * 0.4, rot: rng() * 6, v: Math.floor(rng() * 1000) });
}

const path = [[0, 0], [0, 48], [MX, 76], [MX, 182], [hole.x, hole.z]];
const cartPath = [[4, 14], [5, 40], [2, 50], [MX - 2, 74], [MX, 84], [MX, 126], [31, 132], [40, 138], [TRESTLE.x, 146], [TRESTLE.x, 184], [32, 198], [22, 201]];

export default {
  id: 'mine', name: 'Wild West Mine', par: 4, theme: 'mine', music: 'green', decor: 'mine',
  describe: 'Out of town, down the gold mine past the ore cart, then hit the powder ramp square to leap the canyon. Or play safe over the trestle.',
  look: {
    swatch: 'linear-gradient(#ffd3a1 40%, #c4552f 40% 66%, #8a4a2c 66% 74%, #d99a5b 74%)',
    sky: ['#3b86cf', '#ffe0b5', '#ffb877'], fog: ['#f2c79c', 190, 700], sun: '#ffe2ae', sunDir: [0.5, 0.7, 0.42], hemi: ['#fff0d8', '#b0714a', 1.1], sunI: 2.1,
    cliff: '#c25a34', clouds: { n: 10, y: [90, 130], color: '#fff3df' }, sea: true,
    surf: { [SURF.ROUGH]: '#d39a5e', [SURF.FAIRWAY]: '#dca467', [SURF.GREEN]: '#8fc257', [SURF.TEE]: '#b8432f', [SURF.PATH]: '#8a6a50', [SURF.ROCK]: '#cc6a3e', [SURF.BRIDGE]: '#a8713f' },
    flag: '#c8102e',
  },
  length: Math.round(polyLen(path)), bounds: { minX: -44, maxX: 80, minZ: -50, maxZ: 226 }, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, aimNear: 60, aimAhead: 45,
  killY: -16, waterY: null, waters: [], ponds: [], lakes: [], path, cartPath,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, inWater: () => false,
  props, decks, solids, movers, ballPush,
  tunnel: TUNNEL, siding: SIDING, kicker: KICKER, trestle: TRESTLE, strip: STRIP, buildings, waterTower: tower, cacti, far: FAR, floorZ,
};
