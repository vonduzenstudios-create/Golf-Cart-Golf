// Wild West Mine: down the main street of a frontier town behind the noon stagecoach, through the roundhouse and its
// turning locomotive table, along a mine gallery crossed by ore carts, down the sluice past the water wheel, and out on
// a ledge over the canyon. A powder ramp fires a ball across; the trestle is the way over for carts and careful golfers.
// The cup is at the bottom of a giant gold pan on the far mesa, guarded by kegs of TNT that throw balls about.
// Shoot straight through the turntable when it lines up and you drop down the ore chute, right to the ramp.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, smoothstep, lerp, mulberry32 } from '../math.js';
import { PUTT_LOFT, collector, floorPlan, polyLen, rectDist } from './adventure-kit.js';

const tee = { x: 0, z: 0 };
const hole = { x: 30, z: 270 };
const PAN = { r: 15, depth: 1.7 };
const Y = { town: 10, yard: 6, gallery: 3 };

const TOWN = { x0: -13, x1: 13, z0: -21, z1: 71, y: Y.town };
const GULCH = { x0: -13, x1: 13, z0: 71, z1: 95, y: (x, z) => lerp(Y.town, Y.yard, smoothstep(71, 94, z)) };
const ROUND = { x0: -13, x1: 13, z0: 107, z1: 133, y: Y.yard };
const GALLERY = { x0: 31, x1: 111, z0: 109, z1: 131, y: (x) => lerp(Y.yard, Y.gallery, smoothstep(34, 88, x)) };
const SLUICE = { x0: 89, x1: 111, z0: 109, z1: 191, y: (x, z) => (z < 131 ? GALLERY.y(x) : lerp(Y.gallery, 0, smoothstep(133, 176, z))) };
const LEDGE = { x0: 67, x1: 111, z0: 189, z1: 212, y: 0 };
const FAR = { x0: 13, x1: 117, z0: 244, z1: 293 };
const CART_X = [54, 80]; // where ore carts cross the gallery
const alcoves = CART_X.map((x) => ({ x0: x - 3, x1: x + 3, z0: 99, z1: 141, y: GALLERY.y(x) }));
const KICKER = { x0: 74, x1: 82, z0: 200, z1: 212, h: 3.4 };
const TRESTLE = { x: 104, hw: 4, z0: 209.5, z1: 246.5 };

const plan = floorPlan([TOWN, GULCH, { x0: -5, x1: 5, z0: 95, z1: 107, y: Y.yard }, ROUND, { x0: -5, x1: 5, z0: 133, z1: 147, y: Y.yard }, { x0: 13, x1: 31, z0: 114, z1: 126, y: Y.yard }, SLUICE, GALLERY, ...alcoves, LEDGE]);
const inRect = (x, z, r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
const panY = (x, z) => { const d = Math.hypot(x - hole.x, z - hole.z); return -PAN.depth * (1 - smoothstep(3.5, PAN.r, d)); };

function heightAt(x, z) {
  if (z > 224) return panY(x, z);
  if (x > KICKER.x0 - 0.1 && x < KICKER.x1 + 0.1 && z > KICKER.z0) { const t = (z - KICKER.z0) / (KICKER.z1 - KICKER.z0); return KICKER.h * t * (0.4 + 0.6 * t); }
  const out = plan.dist(x, z), y = plan.floorAt(x, z);
  if (out < 1.1) return y;
  // Red rock walls the hole in: steep cliffs with ledges. The town gets level ground behind its buildings first.
  const back = z < 74 ? 7 : 0.6;
  return y + 24 * smoothstep(back, back + 8, out) + (fbm(x / 9, z / 9, 40) * 4 + 3) * smoothstep(back + 4, back + 13, out);
}
function surfaceAt(x, z) {
  if (z > 224) return Math.hypot(x - hole.x, z - hole.z) < PAN.r || rectDist(x, z, FAR) === 0 ? SURF.GREEN : SURF.ROCK;
  if (plan.dist(x, z) > 1) return z < 74 && plan.dist(x, z) < 8 ? SURF.ROUGH : SURF.ROCK;
  if (Math.abs(x) < 10 && z > -16 && z < 6) return SURF.TEE;
  if (inRect(x, z, KICKER)) return SURF.BRIDGE;
  return SURF.GREEN;
}
const maskAt = (x, z) => {
  if (z > 224) return z >= FAR.z0 + fbm(x / 6, 3, 9) * 0.8 && rectDist(x, z, FAR) < 3;
  return z <= LEDGE.z1 && plan.dist(x, z) < 20 && x < 134;
};

// ------------------------------------------------------------------ colliders
const { decks, solids, box, wall, plank, post, hull, planWalls, bank } = collector();
// Timber kerbs along every lane except the open edge of the ledge. Main street's kerbs are its boardwalks.
const walls = planWalls(plan, (e) => (e.z0 === LEDGE.z1 && e.z1 === LEDGE.z1 ? null : { h: 2.6, t: 1, cap: 0.8, foot: 2, kind: 'kerb' }));
// A row of false-front buildings either side, with sloping roofs behind them.
const buildings = [[-1, -22, -6, 'BANK'], [-1, -5, 12, 'SALOON'], [-1, 13, 28, 'GENERAL STORE'], [-1, 29, 48, 'HOTEL'], [-1, 49, 64, 'UNDERTAKER'], [1, -22, -8, 'JAIL'], [1, -7, 8, 'BARBER'], [1, 9, 26, 'ASSAYER'], [1, 27, 44, 'LIVERY'], [1, 45, 64, 'OPERA HOUSE']]
  .map(([s, z0, z1, sign], i) => ({ s, z0, z1, sign, i, h: 8.8 + ((i * 37) % 3) * 0.9, x0: 14.2, x1: 20, y: Y.town }));
for (const b of buildings) {
  const pts = [];
  for (const z of [b.z0, b.z1]) pts.push([b.s * b.x0, b.y - 1, z], [b.s * b.x1, b.y - 1, z], [b.s * b.x0, b.y + b.h, z], [b.s * b.x1, b.y + b.h + 6, z]);
  hull(pts, 'building', { hx: 0, hz: 0 });
}
// Water troughs and a hay wagon to steer round in the street.
box(-13, -5, Y.town, Y.town + 1.7, 24, 26.4, 'trough', { bounce: 0.6 });
box(5, 13, Y.town, Y.town + 1.7, 24, 26.4, 'trough', { bounce: 0.6 });
box(-4.4, 4.4, Y.town, Y.town + 3.4, 57, 61, 'haywagon', { bounce: 0.5 });
// Banks: a funnel into the roundhouse and the turns out of the gallery.
bank(-13, 95, 1, -1, 7, Y.yard, 2.6, 'timberbank', { bounce: 0.9 });
bank(13, 95, -1, -1, 7, Y.yard, 2.6, 'timberbank', { bounce: 0.9 });
bank(111, 109, -1, 1, 13, Y.gallery, 3, 'timberbank');

// Canvas flaps where the ore cart tracks leave the gallery: they stop golf balls, not ore carts.
for (const a of alcoves) for (const z of [109, 131]) box(a.x0, a.x1, a.y, a.y + 2.8, z - 0.25, z + 0.25, 'flap', { bounce: 0.6, friction: 0.2 });

// The ledge: fences feed the ramp, a rail runs along the drop, and the way to the trestle is open on the left.
const L = LEDGE, K = KICKER;
wall(68, 194.5, K.x0 - 0.5, 201, 'fence', { h: 2.2 });
wall(K.x0 - 0.5, 201, K.x0 - 0.5, L.z1 - 0.6, 'fence', { h: 4.6 });
wall(K.x1 + 0.5, 201, K.x1 + 0.5, L.z1 - 0.6, 'fence', { h: 4.6 });
wall(L.x0, L.z1 - 0.7, K.x0 - 0.5, L.z1 - 0.7, 'fence', { h: 2.4 });
wall(K.x1 + 0.5, L.z1 - 0.7, TRESTLE.x - TRESTLE.hw - 0.4, L.z1 - 0.7, 'fence', { h: 2.4 });
wall(TRESTLE.x + TRESTLE.hw + 0.4, L.z1 - 0.7, L.x1, L.z1 - 0.7, 'fence', { h: 2.4 });
for (let z = TRESTLE.z0; z < TRESTLE.z1 - 0.1; z += 3.7) {
  plank({ x: TRESTLE.x, y: 0.12, z }, { x: TRESTLE.x, y: 0.12, z: z + 3.7 }, TRESTLE.hw, 'trestle');
  for (const s of [-1, 1]) plank({ x: TRESTLE.x, y: 0, z }, { x: TRESTLE.x, y: 0, z: z + 3.7 }, 0.25, 'trestlerail', { t: 2, up: 2, side: s * (TRESTLE.hw + 0.25), friction: 0.2 });
}
// The far mesa is fenced all round except where shots land, with a second fence and one wide gap before the gold pan.
const F = FAR;
wall(F.x0, F.z0 + 2, F.x0, F.z1, 'fence', { h: 2.8, bounce: 0.7 });
wall(F.x1, F.z0 + 2, F.x1, F.z1, 'fence', { h: 2.8, bounce: 0.7 });
wall(F.x0, F.z1, F.x1, F.z1, 'fence', { h: 5, bounce: 0.7 });
wall(F.x0, F.z0 + 1.2, 58, F.z0 + 1.2, 'fence', { h: 2.8, bounce: 0.7 });
const GAP = { x: 54, z0: 263, z1: 277 };
wall(GAP.x, F.z0 + 1.2, GAP.x, GAP.z0, 'fence', { h: 2.8, bounce: 0.7 });
wall(GAP.x, GAP.z1, GAP.x, F.z1, 'fence', { h: 2.8, bounce: 0.7 });
const tower = { x: 74, z: 280 };
for (const dx of [-3, 3]) for (const dz of [-3, 3]) post(tower.x + dx, tower.z + dz, 0.45, 0, 10, 'towerleg');
post(tower.x, tower.z, 5, 10, 7, 'tank');
hull([...Array(8)].map((_, i) => [tower.x + Math.cos((i * Math.PI) / 4) * 5.6, 17, tower.z + Math.sin((i * Math.PI) / 4) * 5.6]).concat([[tower.x, 22, tower.z]]), 'tankroof');
const cacti = [[92, 262, 1.1], [83, 270, 0.9], [66, 256, 1], [64, 270, 1.1], [106, 284, 1], [20, 288, 0.9]];
for (const [x, z, s] of cacti) post(x, z, 0.8 * s, 0, 6 * s, 'cactus', { bounce: 0.8 });
// TNT round the pan: touch a keg and it throws the ball away.
const kegs = [[44, 259], [44, 281], [29, 253.5], [17.5, 262]];
const posts = kegs.map(([x, z]) => ({ x, z, y: 0, r: 1.5, h: 2.8, kick: 20 }));

// ------------------------------------------------------------------ the ore chute
const portals = [{ x: 0, z: 145, y: Y.yard, yaw: 0, r: 2.6, to: { x: 78, z: 191, y: 0, yaw: 0 } }];

// ------------------------------------------------------------------ moving parts
const TABLE = { x: 0, z: 120, half: 5.4, gap: 4.2 };
const WHEEL = { x: 100, z: 160, r: 7, hw: 4, n: 8 };
WHEEL.y = SLUICE.y(WHEEL.x, WHEEL.z) + WHEEL.r + 1;
const turn = (a) => ({ x: Math.sin(a / 2), y: 0, z: 0, w: Math.cos(a / 2) });
const movers = [
  { id: 'coach', x: -9, y: Y.town + 2, z: 42, slide: { x: 18, y: 0, z: 0 }, period: 7, boxes: [{ x: 0, y: 0, z: 0, hx: 3.2, hy: 1.8, hz: 1.7 }] },
  { id: 'turntable', x: TABLE.x, y: Y.yard, z: TABLE.z, axis: { x: 0, y: 1, z: 0 }, spin: 0.32, boxes: [-1, 1].map((s) => ({ x: s * TABLE.gap, y: 1.2, z: 0, hx: 0.4, hy: 1.2, hz: TABLE.half })) },
  ...CART_X.map((x, i) => ({ id: 'orecart', x, y: GALLERY.y(x) + 1.7, z: 103.5, slide: { x: 0, y: 0, z: 33 }, period: 8, offset: i * 0.3, boxes: [{ x: 0, y: 0, z: 0, hx: 1.7, hy: 1.4, hz: 2.4 }] })),
  // Turns with the water, so its paddles help a ball along if it catches one.
  { id: 'waterwheel', x: WHEEL.x, y: WHEEL.y, z: WHEEL.z, axis: { x: 1, y: 0, z: 0 }, spin: -0.85,
    boxes: Array.from({ length: WHEEL.n }, (_, i) => { const a = (i / WHEEL.n) * Math.PI * 2, r = WHEEL.r - 1.1; return { x: 0, y: -Math.cos(a) * r, z: -Math.sin(a) * r, hx: WHEEL.hw, hy: 1.1, hz: 0.18, q: turn(a) }; }) },
];
// Sluice water runs down the middle of the lane, and black powder on the ramp shoves a ball over the canyon.
const FLUME = { x0: 96, x1: 104, z0: 135, z1: 178 };
const STRIP = { x0: K.x0, x1: K.x1, z0: 196, z1: 211.4 };
const ballPush = (x, z) => (inRect(x, z, STRIP) ? { x: 0, z: 1, a: 110, max: 35 } : inRect(x, z, FLUME) ? { x: 0, z: 1, a: 26, max: 17 } : null);

// ------------------------------------------------------------------ scenery
const props = [];
const rng = mulberry32(1849);
for (let i = 0; i < 70; i++) {
  const x = lerp(F.x0 + 2, F.x1 - 2, rng()), z = lerp(F.z0 + 4, F.z1 - 2, rng());
  if (Math.hypot(x - hole.x, z - hole.z) < PAN.r + 1 || Math.abs(x - TRESTLE.x) < 5 || cacti.some((c) => Math.hypot(c[0] - x, c[1] - z) < 3)) continue;
  props.push({ kind: 'grass', x, z, y: heightAt(x, z), s: 0.7 + rng() * 0.4, rot: rng() * 6, v: Math.floor(rng() * 1000) });
}

const path = [[0, 0], [0, 120], [100, 120], [100, 200], [TRESTLE.x, 248], [66, 266], [hole.x, hole.z]];
const cartPath = [[0, 12], [0, 28], [-9, 52], [-9, 62], [0, 88], [0, 104], [0, 120], [20, 120], [44, 120], [92, 120], [101, 130], [93, 148], [93, 172], [103, 190], [TRESTLE.x, 206], [TRESTLE.x, 248], [96, 268], [76, 266], [56, 268], [34, 270]];
function aimAt(x, z) {
  const to = (a, b) => ({ x: a, z: b });
  if (z > 224) return x > GAP.x + 1 ? to(GAP.x - 1, 270) : to(hole.x, hole.z);
  if (x < 14) return z < 54 ? to(z < 22 ? 0 : 8.5, z < 22 ? 26 : 60) : z < 105 ? to(0, 108) : to(z < 134 ? 28 : 0, z < 134 ? 120 : 150);
  if (z < 133 && x < 92) return to(103, 119);
  if (z < 186) return to(z < 131 ? 100 : x, 190);
  return x < 86 && z > 190 ? to(78, 212) : to(TRESTLE.x, 214);
}

export default {
  id: 'mine', name: 'Wild West Mine', par: 7, theme: 'mine', music: 'green', decor: 'mine',
  describe: 'Dodge the stagecoach, time the locomotive turntable and the ore carts, then leap the canyon and roll into a giant gold pan. Watch out for the TNT.',
  look: {
    swatch: 'linear-gradient(#ffd3a1 40%, #c4552f 40% 66%, #8a4a2c 66% 74%, #d99a5b 74%)',
    sky: ['#3b86cf', '#ffe0b5', '#ffb877'], fog: ['#f2c79c', 210, 760], sun: '#ffe2ae', sunDir: [0.4, 0.8, 0.34], hemi: ['#fff0d8', '#b0714a', 1.1], sunI: 2.1,
    cliff: '#c25a34', clouds: { n: 10, y: [90, 130], color: '#fff3df' }, sea: true,
    surf: { [SURF.ROUGH]: '#d39a5e', [SURF.FAIRWAY]: '#dca467', [SURF.GREEN]: '#dca467', [SURF.TEE]: '#b8432f', [SURF.PATH]: '#8a6a50', [SURF.ROCK]: '#cc6a3e', [SURF.BRIDGE]: '#a8713f' },
    // Packed dirt in town, planks in the roundhouse, dark earth underground, water in the flume and gold in the pan.
    tint(x, z, s) {
      if (s !== SURF.GREEN) return null;
      if (z > 224) { const d = Math.hypot(x - hole.x, z - hole.z); return d > PAN.r ? null : d > 9 ? '#c9952e' : d > 5 ? '#e0ad3a' : '#f2c750'; }
      if (inRect(x, z, FLUME)) return '#3fa9c9';
      if (z > 94 && z < 148 && x < 31) return Math.floor(x / 2) & 1 ? '#a9784a' : '#9c6d42';
      if (z > 98 && z < 192 && x > 30) return (Math.floor(x / 4) + Math.floor(z / 4)) & 1 ? '#8f6a4c' : '#866246';
      return null;
    },
    flag: '#c8102e',
  },
  length: Math.round(polyLen(path)), bounds: { minX: -40, maxX: 138, minZ: -44, maxZ: 300 }, cell: 2, loft: PUTT_LOFT,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, aimAt,
  killY: -16, waterY: null, waters: [], ponds: [], lakes: [], path, cartPath,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, inWater: () => false,
  props, decks, solids, movers, ballPush, portals, posts,
  walls, alcoves, kicker: KICKER, trestle: TRESTLE, strip: STRIP, flume: FLUME, buildings, waterTower: tower, cacti, kegs, far: FAR, table: TABLE, wheel: WHEEL, pan: PAN, floorAt: plan.floorAt, levels: Y,
};
