// Carnival: a walk through the midway at dusk, one game after another. Slip through the shooting gallery's sliding
// ducks onto the carousel plaza. The way on is left through the Hall of Mirrors, whose slanted mirrors make you bank,
// or straight through the Tunnel of Love behind the carousel, which skips it. Then down the Whack-a-Mole lane and up
// the ramp to the Clown Wall. The middle clown's teeth open and shut, and his mouth drops you beside the cup in the big
// top; the ones either side spit you out in the bottle alley, one further along than the other.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, smoothstep, qYaw, mulberry32 } from '../math.js';
import { rect, disc, contourWalls } from './wild.js';
import { wall, cut, polyLen, routeAim, DRY } from './fun-kit.js';

const tee = { x: 0, z: 0 };
const PLAZA = { x: 0, z: 92, r: 26 };
const TENT = { x: 134, z: 62, r: 25 };
const hole = { x: TENT.x, z: 68 };
const GALLERY = { hw: 11, z0: -17 };
const MIRROR = { x0: 20, x1: 98, z0: 82, z1: 102 };
const MOLES = { x: 88, x0: 78, x1: 98 };
const RAMP = { x0: 102, x1: 122, h: 3.6, z: -6 };
const CLOWN = { x: 147, z: -6, gap: 6.7, open: 2.6, end: 151 };
const ALLEY = { x: 172, x0: 162, x1: 182, z0: -16, z1: 72 };

// ------------------------------------------------------------------ lanes, as metres outside each floor
const gallery = (x, z) => rect(x, z, -GALLERY.hw, GALLERY.hw, GALLERY.z0, 80);
const plaza = (x, z) => disc(x, z, PLAZA.x, PLAZA.z, PLAZA.r);
// The bends have a slanted corner, so a firm shot banks round them.
const mirrors = (x, z) => cut(rect(x, z, MIRROR.x0, MIRROR.x1, MIRROR.z0, MIRROR.z1), x, z, 98, 90, 1, 1);
const moles = (x, z) => cut(cut(rect(x, z, MOLES.x0, MOLES.x1, -16, MIRROR.z1), x, z, 98, 90, 1, 1), x, z, 78, -4, -1, -1);
const ramp = (x, z) => cut(rect(x, z, MOLES.x0, CLOWN.end, -16, 4), x, z, 78, -4, -1, -1);
const tent = (x, z) => disc(x, z, TENT.x, TENT.z, TENT.r);
const alley = (x, z) => cut(rect(x, z, ALLEY.x0, ALLEY.x1, ALLEY.z0, ALLEY.z1), x, z, 182, 60, 1, 1);
const alleyEnd = (x, z) => cut(rect(x, z, 154, ALLEY.x1, 52, ALLEY.z1), x, z, 182, 60, 1, 1);
const out = (x, z) => Math.min(gallery(x, z), plaza(x, z), mirrors(x, z), moles(x, z), ramp(x, z), tent(x, z), alley(x, z), alleyEnd(x, z));

const bounds = { minX: -80, maxX: 232, minZ: -76, maxZ: 166 };
const edge = (x, z) => Math.min(x - bounds.minX, bounds.maxX - x, z - bounds.minZ, bounds.maxZ - z);

function heightAt(x, z) {
  // The rim of the fairground rises into a bank.
  let h = 9 * (1 - smoothstep(0, 24, edge(x, z)));
  h += RAMP.h * smoothstep(RAMP.x0, RAMP.x1, x) * (1 - smoothstep(1.5, 8, ramp(x, z)));
  const o = out(x, z);
  if (o > 3) h += Math.max(0, fbm(x / 18, z / 18, 71)) * 0.7 * smoothstep(3, 8, o);
  return h;
}
function surfaceAt(x, z) {
  if (tent(x, z) < 1) return SURF.GREEN;
  if (Math.abs(x) < 12 && z > -18 && z < 6) return SURF.TEE;
  if (plaza(x, z) < 1) return SURF.BRIDGE;
  if (out(x, z) < 1) return SURF.MAT;
  return edge(x, z) < 26 ? SURF.ROUGH : SURF.PATH;
}
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ;

// ------------------------------------------------------------------ walls
const decks = contourWalls({ out, bounds, heightAt, h: 2.4,
  // A net stands over the walls of the mole lane, where balls get tossed.
  style: (x, z) => ({ kind: tent(x, z) < 2 ? 'ring' : 'wall', slick: true, bounce: 0.7, ...(moles(x, z) < 2 && z > 6 && z < 80 ? { kind: 'netwall', h: 6 } : {}) }),
});
// The clown wall: pillars either side of three mouths, with a solid face above.
const MOUTHS = [-1, 0, 1].map((k) => ({ x: CLOWN.x, z: CLOWN.z + k * CLOWN.gap, k }));
{
  const y = RAMP.h, edges = [CLOWN.z - 10, ...MOUTHS.flatMap((m) => [m.z - CLOWN.open, m.z + CLOWN.open]), CLOWN.z + 10];
  for (let i = 0; i < edges.length; i += 2) decks.push({ x: CLOWN.x, y: y + 3, z: (edges[i] + edges[i + 1]) / 2, yaw: 0, pitch: 0, hx: 1, hy: 3, hz: (edges[i + 1] - edges[i]) / 2, kind: 'clownpillar', bounce: 0.4 });
  decks.push({ x: CLOWN.x, y: y + 8, z: CLOWN.z, yaw: 0, pitch: 0, hx: 1, hy: 3, hz: 10, kind: 'clownface' });
}
wall(decks, 38, 81.5, 45, 89.5, { kind: 'mirror', h: 6, slick: true, bounce: 0.8 });
wall(decks, 55, 102.5, 62, 94.8, { kind: 'mirror', h: 6, slick: true, bounce: 0.8 });
// Midway stalls behind the walls.
const stalls = [[19, 4, 0], [19, 18, 1], [19, 32, 2], [19, 46, 4], [-19, 4, 3], [-19, 18, 4], [-19, 32, 0], [-19, 46, 1], [104, 40, 3], [104, 26, 1]]
  .map(([x, z, v]) => ({ x, z, v, yaw: x === 104 || (x < 0) ? Math.PI / 2 : -Math.PI / 2 }));
for (const s of stalls) decks.push({ x: s.x, y: 2.5, z: s.z, yaw: s.x === 104 ? -Math.PI / 2 : s.yaw, pitch: 0, hx: 4.5, hy: 2.5, hz: 3, kind: 'stall', v: s.v });
// The Ferris wheel stands in the middle of it all; its base is solid.
const WHEEL = { x: 50, z: 44, r: 19, y: 22 };
decks.push({ x: WHEEL.x, y: 1.5, z: WHEEL.z, yaw: Math.PI / 4, pitch: 0, hx: 11, hy: 1.5, hz: 4, kind: 'wheelbase' });

// ------------------------------------------------------------------ carousel, mirrors, bottles and drums
const HUB = { r: 4.2, h: 9, canopy: 15 };
const posts = [
  { x: PLAZA.x, y: 0, z: PLAZA.z, r: HUB.r, h: HUB.h, kind: 'hub' },
  { x: PLAZA.x, y: HUB.h, z: PLAZA.z, r: HUB.canopy, h: 1, kind: 'canopy' },
];
for (const [x, z] of [[172, 20], [167.5, 36], [176.5, 36]]) posts.push({ kind: 'bottle', x, z, y: 0, r: 1.5, h: 5.5 });
for (const [a, r] of [[0.5, 1.7], [2.64, 1.7], [4.2, 1.5], [5.2, 1.5]]) posts.push({ kind: 'drum', x: hole.x + Math.cos(a) * 9, z: hole.z + Math.sin(a) * 9, y: 0, r, h: 2.2 });
posts.push({ kind: 'pole', x: TENT.x, z: TENT.z + 20, y: 0, r: 0.6, h: 26 });

const ARMS = 4, HORSE_R = 12.5;
const horses = [];
for (let k = 0; k < ARMS; k++) {
  const a = (k * Math.PI * 2) / ARMS;
  horses.push({ x: Math.sin(a) * HORSE_R, y: 1.7, z: Math.cos(a) * HORSE_R, hx: 2.6, hy: 1.5, hz: 0.8, q: qYaw(a) });
}
const Y = { x: 0, y: 1, z: 0 };
const movers = [{ id: 'carousel', x: PLAZA.x, y: 0, z: PLAZA.z, axis: Y, spin: 0.55, boxes: horses }];
// Ducks on two rails: one on its own, then a pair coming the other way.
const DUCK_ROWS = [{ z: 28, dir: 1, ducks: [0] }, { z: 44, dir: -1, ducks: [-5.6, 5.6] }];
for (const row of DUCK_ROWS) for (const x of row.ducks) {
  movers.push({ id: 'duck', dir: row.dir, x: x - 4 * row.dir, y: 1.9, z: row.z, axis: Y, slide: { x: 8 * row.dir, y: 0, z: 0 }, period: 5, boxes: [{ x: 0, y: 0, z: 0, hx: 1.6, hy: 1.7, hz: 0.8 }] });
}
// Moles pop up out of five holes. The two in a pair take turns, so there is always a way past.
const MOLE = { r: 1.4, up: 3.3, T: 4.4 };
[[-4.8, 60, 0], [4.8, 60, 0.5], [0, 47, 0.25], [-4.8, 34, 0.5], [4.8, 34, 0]].forEach(([dx, z, offset], v) => movers.push({
  id: 'mole', v, x: MOLES.x + dx, y: -1.9, z, axis: Y, slide: { x: 0, y: MOLE.up, z: 0 }, period: MOLE.T, offset, boxes: [{ x: 0, y: 0, z: 0, hx: 1.4, hy: 1.75, hz: 1.4 }],
}));
// The middle clown's teeth, and a trapeze ball swinging across the ring.
movers.push({ id: 'teeth', x: CLOWN.x - 1.5, y: RAMP.h + 2.3, z: CLOWN.z, axis: Y, slide: { x: 0, y: 4.6, z: 0 }, period: 5, boxes: [{ x: 0, y: 0, z: 0, hx: 0.35, hy: 2.2, hz: CLOWN.open }] });
const TRAPEZE = { x: TENT.x, y: 17, z: 54, len: 15, r: 2 };
movers.push({ id: 'trapeze', ...TRAPEZE, axis: { x: 0, y: 0, z: 1 }, swing: 0.62, period: 4.4, boxes: [{ x: 0, y: -TRAPEZE.len, z: 0, r: TRAPEZE.r }] });

// ------------------------------------------------------------------ tunnels
const at = (x, z, yaw) => ({ x, y: heightAt(x, z), z, yaw });
const portals = [
  { ...at(0, PLAZA.z + PLAZA.r - 2.4, 0), r: 2.8, kind: 'love', to: at(MOLES.x, 82, Math.PI) },
  { ...at(CLOWN.x + 0.4, MOUTHS[1].z, Math.PI / 2), r: 2.6, kind: 'clown', to: at(TENT.x, TENT.z - TENT.r + 1, 0) },
  { ...at(CLOWN.x + 0.4, MOUTHS[0].z, Math.PI / 2), r: 2.6, kind: 'clown', to: at(ALLEY.x, ALLEY.z0 + 2, 0) },
  { ...at(CLOWN.x + 0.4, MOUTHS[2].z, Math.PI / 2), r: 2.6, kind: 'clown', to: at(ALLEY.x, 25, 0) },
];

// Trees round the rim.
const rng = mulberry32(7171), props = [];
for (let i = 0; i < 900 && props.length < 50; i++) {
  const x = bounds.minX + rng() * (bounds.maxX - bounds.minX), z = bounds.minZ + rng() * (bounds.maxZ - bounds.minZ);
  if (edge(x, z) > 20 || edge(x, z) < 3 || props.some((p) => Math.hypot(p.x - x, p.z - z) < 8)) continue;
  props.push({ kind: 'tree', x, z, y: heightAt(x, z), s: 0.9 + rng() * 0.6, rot: rng() * 6.28, v: Math.floor(rng() * 1000) });
}

// ------------------------------------------------------------------ the way round
const lead = [[0, -12], [0, 62], [24, 92], [88, 92], [88, -6], [CLOWN.x + 20, CLOWN.z]];
const last = [[TENT.x, 38], [hole.x, hole.z - 1]];
// Near the clowns, aim for whichever mouth is in front.
const sides = MOUTHS.filter((m) => m.k).map((m) => [[128, m.z], [CLOWN.x + 20, m.z]]);
const path = [...lead.slice(0, -1), [CLOWN.x - 1, CLOWN.z], ...last];
const alleyWay = [[172, -14], [165, 22], [172, 42], [163, 56], [150, 62], [138, 66]];

const look = {
  sky: ['#33408f', '#f0988a', '#ffd59a'], fog: ['#dc9a94', 260, 860], sun: '#ffd0a0', sunDir: [-0.45, 0.62, -0.5], hemi: ['#ffd9d0', '#7a5a7a', 1.15], sunI: 1.9,
  cliff: '#7a5a66', clouds: { n: 16, y: [90, 140], color: '#ffb8a8' },
  surf: { [SURF.ROUGH]: '#5c8a4c', [SURF.PATH]: '#c9a37e', [SURF.MAT]: '#d8455a', [SURF.BRIDGE]: '#f2d9a8', [SURF.GREEN]: '#46b574', [SURF.TEE]: '#ffd23f' },
  flag: '#ffd23f',
  swatch: 'linear-gradient(#e0718a 40%, #ffc27a 40% 55%, #d8455a 55% 75%, #46b574 75%)',
};

export default {
  id: 'carnival', name: 'Carnival Midway', par: 8, theme: 'carnival', music: 'green', decor: 'carnival', look,
  describe: 'Ducks, a carousel, a hall of mirrors and whack-a-mole. Then pick a clown: one mouth leads straight to the big top.',
  length: Math.round(polyLen(path) - polyLen(path.slice(-3, -1)) - 12), bounds, cell: 2, loft: 0.25,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, cupLift: 0.12, killY: -30, ...DRY,
  path, aimAt: routeAim(hole, [lead, last, alleyWay, ...sides]), cartPath: path.slice(1),
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, outOfPlay: (x, z) => out(x, z) > 1.5,
  props, decks, posts, movers, portals,
  plaza: PLAZA, tent: TENT, hub: HUB, wheel: WHEEL, stalls, duckRows: DUCK_ROWS, clown: CLOWN, mouths: MOUTHS, ramp: RAMP, alley: ALLEY, mole: MOLE, moleX: MOLES.x, trapeze: TRAPEZE, out, lanes: { plaza, tent },
};
