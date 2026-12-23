// Carnival: a midway at dusk. The lane runs through a shooting gallery of giant sliding ducks, onto a round plaza
// where a carousel sweeps its horses across the middle (the ring round the outside is the slow, safe way), then
// left along the funhouse's rippling floor and into the big top, where circus drums guard the cup.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, smoothstep, qYaw, mulberry32 } from '../math.js';
import { wall, gatedWall, arcWall, polyLen, DRY } from './fun-kit.js';

const tee = { x: 0, z: 0 };
const hole = { x: 90, z: 86 };
const LANE = { hw: 11, z0: -17, z1: 64 };
const PLAZA = { x: 0, z: 86, r: 25 };
const FUN = { x0: 22, x1: 72, hw: 10 }; // the funhouse lane, along +x at the plaza's z
const TENT = { x: 88, z: 86, r: 21 };

const inLane = (x, z, pad = 0) => Math.abs(x) < LANE.hw + pad && z > LANE.z0 - pad && z < LANE.z1;
const inPlaza = (x, z, pad = 0) => Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + pad;
const inFun = (x, z, pad = 0) => x > FUN.x0 && x < FUN.x1 && Math.abs(z - PLAZA.z) < FUN.hw + pad;
const inTent = (x, z, pad = 0) => Math.hypot(x - TENT.x, z - TENT.z) < TENT.r + pad;
const onCarpet = (x, z, pad = 0) => inLane(x, z, pad) || inPlaza(x, z, pad) || inFun(x, z, pad) || inTent(x, z, pad);

const bounds = { minX: -80, maxX: 150, minZ: -60, maxZ: 160 };
const edge = (x, z) => Math.min(x - bounds.minX, bounds.maxX - x, z - bounds.minZ, bounds.maxZ - z);

const RIPPLE = { x0: 34, x1: 58, wave: 8, amp: 0.55 };
function heightAt(x, z) {
  // The rim of the fairground rises into a bank that keeps everything in.
  let h = 9 * (1 - smoothstep(0, 24, edge(x, z)));
  if (inFun(x, z, 2)) {
    const k = smoothstep(RIPPLE.x0 - 4, RIPPLE.x0 + 2, x) * (1 - smoothstep(RIPPLE.x1 - 2, RIPPLE.x1 + 4, x));
    h += RIPPLE.amp * (1 - Math.cos(((x - RIPPLE.x0) / RIPPLE.wave) * Math.PI * 2)) * k;
  }
  if (!onCarpet(x, z, 3)) h += Math.max(0, fbm(x / 18, z / 18, 71)) * 0.7;
  return h;
}
function surfaceAt(x, z) {
  if (inTent(x, z)) return SURF.GREEN;
  if (Math.abs(x) < 10 && z > -14 && z < 6) return SURF.TEE;
  if (inPlaza(x, z)) return SURF.BRIDGE;
  if (inLane(x, z) || inFun(x, z)) return SURF.FAIRWAY;
  return edge(x, z) < 26 ? SURF.ROUGH : SURF.PATH;
}
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ;

// ------------------------------------------------------------------ walls
const decks = [];
wall(decks, -LANE.hw, LANE.z0, LANE.hw, LANE.z0);
// The lane and the funhouse meet the round plaza where their edges cut its circle.
const cutLane = PLAZA.z - Math.sqrt(PLAZA.r ** 2 - LANE.hw ** 2);
for (const s of [-1, 1]) gatedWall(decks, s * LANE.hw, LANE.z0, s * LANE.hw, cutLane, [14, 60]);
const aLane = Math.atan2(cutLane - PLAZA.z, LANE.hw), aFun = Math.asin(FUN.hw / PLAZA.r);
arcWall(decks, PLAZA.x, PLAZA.z, PLAZA.r, aLane, -aFun, 3);
arcWall(decks, PLAZA.x, PLAZA.z, PLAZA.r, aFun, Math.PI * 0.72, 3);
arcWall(decks, PLAZA.x, PLAZA.z, PLAZA.r, Math.PI * 0.72 + 3 / PLAZA.r, Math.PI * 2 - Math.PI - aLane, 3);
const cutFun = Math.sqrt(PLAZA.r ** 2 - FUN.hw ** 2), aTent = Math.asin(FUN.hw / TENT.r), cutTent = TENT.x - TENT.r * Math.cos(aTent);
for (const s of [-1, 1]) gatedWall(decks, cutFun, PLAZA.z + s * FUN.hw, cutTent, PLAZA.z + s * FUN.hw, [22]);
arcWall(decks, TENT.x, TENT.z, TENT.r, -Math.PI + aTent, Math.PI - aTent, 3, { kind: 'ring' });
// Midway stalls behind the walls: solid, so they also back-stop a wild shot.
const stalls = [[17.5, 4, 0], [17.5, 18, 1], [17.5, 36, 2], [-17.5, 4, 3], [-17.5, 18, 4], [-17.5, 36, 0], [46, 104, 1, 1], [60, 104, 3, 1], [32, 104, 2, 1]]
  .map(([x, z, v, turn]) => ({ x, z, v, yaw: turn ? Math.PI : x > 0 ? -Math.PI / 2 : Math.PI / 2 }));
for (const s of stalls) decks.push({ x: s.x, y: 2.5, z: s.z, yaw: s.yaw, pitch: 0, hx: 4.5, hy: 2.5, hz: 3, kind: 'stall', v: s.v });
// The Ferris wheel stands in the crook of the dogleg; its base is solid.
const WHEEL = { x: 48, z: 42, r: 17, y: 20 };
decks.push({ x: WHEEL.x, y: 1.5, z: WHEEL.z, yaw: Math.PI / 4, pitch: 0, hx: 11, hy: 1.5, hz: 4, kind: 'wheelbase' });

// ------------------------------------------------------------------ carousel, tent poles and drums
const HUB = { r: 4.2, h: 9, canopy: 15 };
const posts = [
  { x: PLAZA.x, y: 0, z: PLAZA.z, r: HUB.r, h: HUB.h, kind: 'hub' },
  { x: PLAZA.x, y: HUB.h, z: PLAZA.z, r: HUB.canopy, h: 1, kind: 'canopy' },
  { x: 81, y: 0, z: 86, r: 1.9, h: 2.2, kind: 'drum' },
  { x: 88, y: 0, z: 95, r: 1.6, h: 2.0, kind: 'drum' },
  { x: 88, y: 0, z: 77, r: 1.6, h: 2.0, kind: 'drum' },
  { x: 100, y: 0, z: 86, r: 0.6, h: 24, kind: 'pole' },
];
const ARMS = 4, HORSE_R = 12.5;
const horses = [];
for (let k = 0; k < ARMS; k++) {
  const a = (k * Math.PI * 2) / ARMS, q = qYaw(a);
  horses.push({ x: Math.sin(a) * HORSE_R, y: 1.7, z: Math.cos(a) * HORSE_R, hx: 2.6, hy: 1.5, hz: 0.8, q });
}
const movers = [{ id: 'carousel', x: PLAZA.x, y: 0, z: PLAZA.z, axis: { x: 0, y: 1, z: 0 }, spin: 0.55, boxes: horses }];
// Two rows of ducks on rails, sliding against each other.
const DUCK_ROWS = [{ z: 34, dir: 1 }, { z: 47, dir: -1 }];
for (const row of DUCK_ROWS) for (const x of [-5.6, 5.6]) {
  movers.push({ id: 'duck', dir: row.dir, x: x - 3.4 * row.dir, y: 1.9, z: row.z, axis: { x: 0, y: 1, z: 0 }, slide: { x: 6.8 * row.dir, y: 0, z: 0 }, period: 5, boxes: [{ x: 0, y: 0, z: 0, hx: 1.6, hy: 1.7, hz: 0.8 }] });
}

// Trees round the rim, clear of the stalls and the wheel.
const rng = mulberry32(7171), props = [];
for (let i = 0; i < 400 && props.length < 46; i++) {
  const x = bounds.minX + rng() * (bounds.maxX - bounds.minX), z = bounds.minZ + rng() * (bounds.maxZ - bounds.minZ);
  if (edge(x, z) > 20 || edge(x, z) < 3 || props.some((p) => Math.hypot(p.x - x, p.z - z) < 8)) continue;
  props.push({ kind: 'tree', x, z, y: heightAt(x, z), s: 0.9 + rng() * 0.6, rot: rng() * 6.28, v: Math.floor(rng() * 1000) });
}

const path = [[0, -12], [0, 58], [14, 68], [22, 80], [30, 86], [89, 86]];

const look = {
  sky: ['#3a4a9a', '#f0a08a', '#ffd59a'], fog: ['#dc9a94', 210, 760], sun: '#ffd0a0', sunDir: [-0.45, 0.62, -0.5], hemi: ['#ffd9d0', '#7a5a7a', 1.15], sunI: 1.9,
  cliff: '#7a5a66', clouds: { n: 16, y: [80, 130], color: '#ffb8a8' },
  surf: { [SURF.ROUGH]: '#5c8a4c', [SURF.PATH]: '#c9a37e', [SURF.FAIRWAY]: '#d8455a', [SURF.BRIDGE]: '#f2d9a8', [SURF.GREEN]: '#46b574', [SURF.TEE]: '#ffd23f' },
  flag: '#ffd23f',
  swatch: 'linear-gradient(#e0718a 40%, #ffc27a 40% 55%, #d8455a 55% 75%, #46b574 75%)',
};

export default {
  id: 'carnival', name: 'Carnival Midway', par: 3, theme: 'carnival', music: 'green', decor: 'carnival', look,
  describe: 'Slip between the sliding ducks, time the carousel, ride the funhouse floor and sink it in the big top.',
  length: Math.round(polyLen(path) - 12), bounds, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, killY: -30, ...DRY,
  path, cartPath: [[0, 20], [0, 58], [13, 68], [21, 78], [30, 86], [64, 86], [74, 90], [82, 91], [88, 87]],
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt,
  props, decks, posts, movers,
  plaza: PLAZA, tent: TENT, hub: HUB, wheel: WHEEL, stalls, duckRows: DUCK_ROWS, funhouse: FUN, onCarpet,
};
