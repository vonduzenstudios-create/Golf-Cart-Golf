// Castle Siege: storm a castle on its own island, lane by lane. Weave through the siege camp's barricades to the moat
// and its drawbridge, get past the jousting quintain, then ride the tournament lists, the high gallery with its walking
// chess pieces and the barrel cellar round to the keep, where the cup sits inside a broken battlement.
// Two ways to cut it short: a trebuchet hidden behind a mantlet, and three dungeon tunnels in the courtyard. The
// shields over the tunnels say what waits: the crown is the good one, and the dragon is in the moat.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, smoothstep, lerp, mulberry32 } from '../math.js';
import { PUTT_LOFT, collector, cupDish, floorPlan, polyLen, roundRectDist, rectDist } from './adventure-kit.js';

const tee = { x: 0, z: 0 };
const hole = { x: 10, z: 170 };
const LAKE_Y = -2.5;
const MOAT = { x: 27, z0: 75, z1: 99, bed: -5 };
const GALLERY = { y: 4.5, x0: 17, x1: 33 }; // flat top between -x0 and x0, ramps out to x1
const MOUND = { y: 2.2, r0: 8.5, r1: 17 };

const moatY = (x, z) => MOAT.bed * Math.min(smoothstep(MOAT.z0, MOAT.z0 + 14, z), 1 - smoothstep(MOAT.z1 - 6, MOAT.z1, z), 1 - smoothstep(MOAT.x - 6, MOAT.x, Math.abs(x)));
const galleryY = (x) => GALLERY.y * (1 - smoothstep(GALLERY.x0, GALLERY.x1, Math.abs(x)));
const moundY = (x, z) => MOUND.y * (1 - smoothstep(MOUND.r0, MOUND.r1, Math.hypot(x - hole.x, z - hole.z))) + cupDish(x, z, hole);

const CAMP = { x0: -13, x1: 13, z0: -21, z1: 75 };
const COURT = { x0: -31, x1: 31, z0: 107, z1: 147 };
const LISTS = { x0: 35, x1: 57, z0: 111, z1: 215 };
const WEST = { x0: -57, x1: -35, z0: 151, z1: 215 };
const KEEP = { x0: -31, x1: 31, z0: 151, z1: 189, y: moundY };
const HALL = { x0: -57, x1: 57, z0: 193, z1: 215, y: galleryY };
const plan = floorPlan([
  CAMP, { x0: -MOAT.x, x1: MOAT.x, z0: MOAT.z0, z1: MOAT.z1, y: moatY }, { x0: -5, x1: 5, z0: MOAT.z1, z1: COURT.z0 },
  COURT, { x0: 31, x1: 35, z0: 111, z1: 127 }, LISTS, WEST, { x0: -35, x1: -31, z0: 155, z1: 171 }, KEEP, HALL,
]);

const inRect = (x, z, r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
const maskAt = (x, z) => Math.min(roundRectDist(x, z, { x0: -42, x1: 42, z0: -36, z1: 110 }, 14), roundRectDist(x, z, { x0: -66, x1: 66, z0: 97, z1: 238 }, 10)) < fbm(x / 9, z / 9, 5) * 1.5;
function heightAt(x, z) {
  if (plan.dist(x, z) < 1.6) return plan.floorAt(x, z);
  if (z > MOAT.z0 - 4) return 0.2;
  // Meadow either side of the camp: level at the palisade, then rolling a little.
  return (0.9 + fbm(x / 15, z / 15, 8) * 1.1) * smoothstep(CAMP.x1 + 1, CAMP.x1 + 9, Math.abs(x)) * (1 - smoothstep(MOAT.z0 - 16, MOAT.z0 - 5, z));
}
// Sand traps on the safe side of the lists.
const traps = [{ x0: 35, x1: 42, z0: 141, z1: 153 }, { x0: 39, x1: 46, z0: 167, z1: 179 }];
function surfaceAt(x, z) {
  if (plan.dist(x, z) > 1) return SURF.ROUGH;
  if (inRect(x, z, { x0: -MOAT.x, x1: MOAT.x, z0: MOAT.z0 + 1, z1: MOAT.z1 })) return SURF.ROCK;
  if (traps.some((r) => inRect(x, z, r))) return SURF.SAND;
  return Math.abs(x) < 10 && z > -16 && z < 6 ? SURF.TEE : SURF.GREEN;
}

const WET = { x0: -MOAT.x + 3, x1: MOAT.x - 3, z0: MOAT.z0 + 7, z1: MOAT.z1 - 3 };
const moatDist = (x, z) => rectDist(x, z, WET) || -Math.min(x - WET.x0, WET.x1 - x, z - WET.z0, WET.z1 - z);
const waters = [{ level: LAKE_Y, depth: LAKE_Y - MOAT.bed, box: { minX: -28, maxX: 28, minZ: 76, maxZ: 100 }, contains: (x, z) => moatDist(x, z) < 0, dist: moatDist }];

// ------------------------------------------------------------------ colliders
const { decks, solids, box, wall, post, planWalls, bank } = collector();
// Camp: a palisade with cart gates, and two barricades to weave through.
for (const s of [-1, 1]) wall(s * CAMP.x1, CAMP.z0, s * CAMP.x1, CAMP.z1, 'palisade', { h: 2.4, gates: [30, 56], bounce: 0.7 });
wall(CAMP.x0, CAMP.z0, CAMP.x1, CAMP.z0, 'palisade', { h: 2.4 });
wall(-13, 24, 2, 24, 'barricade', { h: 2.8, bounce: 0.7 });
wall(-2, 42, 13, 42, 'barricade', { h: 2.8, bounce: 0.7 });
const TREB = { x: 8.5, z: 65 };
wall(4, 57, 13, 57, 'mantlet', { h: 3, t: 0.7 });

// Everything from the moat on is stone. Lanes that sit back to back share a 4 m thick wall.
const walls = planWalls(plan, (e) => {
  const mx = (e.x0 + e.x1) / 2, mz = (e.z0 + e.z1) / 2;
  if (mz < MOAT.z0 - 1 || e.z1 < MOAT.z0) return null;
  if (e.z0 === MOAT.z0 && e.z1 === MOAT.z0) return { h: 2.6, t: 2, kind: 'quay' };
  if (mz < MOAT.z1 - 1) return { h: 4.5, t: 3, kind: 'quay' };
  if (Math.abs(mx) < 6 && mz < COURT.z0 && mz > MOAT.z1) return { h: 9, t: 3, kind: 'gatewall', foot: 5 };
  const shared = plan.dist(mx + e.nx * 4.5, mz + e.nz * 4.5) === 0;
  return { h: shared ? 6 : 8.5, t: shared ? 2 : 3, kind: 'castle', foot: mz < COURT.z0 ? 5 : 2.5 };
});
// Gatehouse towers, the arch over the gate, and round towers on the corners.
const GATE = { x: 5, z0: MOAT.z1, z1: COURT.z0, h: 8.5 };
for (const s of [-1, 1]) box(Math.min(s * 5, s * 12.5), Math.max(s * 5, s * 12.5), -5, 17, GATE.z0 - 1.5, GATE.z1 - 0.5, 'gatetower');
box(-5, 5, GATE.h, 14, GATE.z0 - 0.5, GATE.z1 - 1, 'gatetower');
const towers = [[-34, 103, 5], [34, 103, 5], [62, 106, 5], [62, 220, 5.4], [-62, 220, 5.4], [-62, 146, 5]];
for (const [x, z, r] of towers) post(x, z, r, -5, 23, 'tower');

const DONJON = { x: 0, z: 227, hx: 17, hz: 6, h: 26 }; // the great keep behind the gallery
box(-DONJON.hx, DONJON.hx, -5, DONJON.h, DONJON.z - DONJON.hz, DONJON.z + DONJON.hz, 'donjon');

// Banks across the outer corners carry a firm putt round the bend.
const CUT = 13;
bank(57, 111, -1, 1, CUT, 0, 5);
bank(57, 215, -1, -1, CUT, 0, 5);
bank(-57, 215, 1, -1, CUT, 0, 5);
bank(-57, 151, 1, 1, CUT, 0, 5);

// Lists: a tilt barrier splits the lane into the flails' side and the sandy side.
const TILT = { x: 46, z0: 131, z1: 191 };
wall(TILT.x, TILT.z0, TILT.x, TILT.z1, 'tilt', { h: 2.2, t: 0.8, gates: [30], bounce: 0.7 });
// Courtyard well, in front of the crown tunnel.
const WELL = { x: -20, z: 135, r: 2.6 };
post(WELL.x, WELL.z, WELL.r, 0, 2.6, 'well', { bounce: 0.8 });
// Barrel cellar.
const barrels = [[-41, 190], [-51, 190], [-46, 180], [-40, 172], [-52, 170]];
for (const [x, z] of barrels) post(x, z, 1.7, 0, 3.4, 'barrel', { bounce: 1 });
// The broken battlement round the cup, open either side of the front and once at the back.
const ringPoint = (a, r) => [hole.x + Math.sin(a) * r, hole.z - Math.cos(a) * r];
const ring = (a0, a1, r = 11) => { const n = Math.ceil((a1 - a0) / 0.45); for (let i = 0; i < n; i++) wall(...ringPoint(lerp(a0, a1, i / n), r), ...ringPoint(lerp(a0, a1, (i + 1) / n), r), 'battlement', { y: MOUND.y - 1.6, h: 3.2, t: 1.1, bounce: 0.6 }); };
ring(-Math.PI / 2 - 0.42, -Math.PI / 2 + 0.2);
ring(-0.1, 1.2); ring(1.95, 3.5);

// ------------------------------------------------------------------ tunnels and pads
const tunnel = (x, to, sign) => ({ x, z: COURT.z1 - 2, y: 0, yaw: 0, r: 2.5, to, sign });
const portals = [
  tunnel(-20, { x: -26, z: 182, y: 0, yaw: Math.PI / 2 }, 'crown'),
  tunnel(0, { x: 17, z: 87, y: 1.5, yaw: Math.PI }, 'dragon'),
  tunnel(20, { x: 45, z: 204, y: 0, yaw: -Math.PI / 2 }, 'sword'),
];
// The trebuchet is a jump pad: touch it and it throws you over the gatehouse to the courtyard's left-hand arch.
const landing = { x: 21, z: 119 };
const pads = [{ x: TREB.x, z: TREB.z, y: 0, r: 2.8, to: { ...landing, y: 0 }, T: 2.9 }];

// The moat gives balls back: its current turns them out from under the drawbridge, then up the bank onto the camp's lawn.
function ballPush(x, z, tick, y) {
  if (z < MOAT.z0 - 1 || z > MOAT.z1 || Math.abs(x) > MOAT.x) return null;
  const s = x < 0 ? -1 : 1, ax = Math.abs(x);
  // Out from under the drawbridge first, but leave a ball on top of it alone.
  if (ax < 7.5) return y < 1.2 ? { x: s, z: 0, a: 24, max: 8 } : null;
  if (z > 88) return ax < 9 ? { x: s, z: 0, a: 14, max: 7 } : { x: 0, z: -1, a: 14, max: 7 };
  return ax > 10.5 ? { x: -s * 0.8, z: -0.6, a: 24, max: 7 } : { x: 0, z: -1, a: 24, max: 7 };
}

// ------------------------------------------------------------------ moving parts
const BRIDGE = { hinge: MOAT.z1 + 0.5, len: 25, hw: 5.2 };
const QUINTAIN = { x: 0, z: 126, arm: 11 };
const flail = (z, offset) => ({ id: 'flail', x: 51.5, y: 12, z, axis: { x: 0, y: 0, z: 1 }, swing: 0.42, period: 3.6, offset, boxes: [{ x: 0, y: -9.9, z: 0, r: 1.7 }] });
const chess = (id, x, offset) => ({ id, x, y: GALLERY.y + 2.6, z: 198.5, slide: { x: 0, y: 0, z: 11 }, period: 6, offset, boxes: [{ x: 0, y: 0, z: 0, hx: 1.7, hy: 2.6, hz: 1.7 }] });
const movers = [
  // Hinged at the gate, lying flat for about half of each cycle.
  { id: 'drawbridge', x: 0, y: -0.25, z: BRIDGE.hinge, axis: { x: 1, y: 0, z: 0 }, phase: 0.42, swing: 0.42, period: 10, hold: 1.7, bias: -0.8, offset: 0.03,
    boxes: [{ x: 0, y: 0, z: -BRIDGE.len / 2, hx: BRIDGE.hw, hy: 0.35, hz: BRIDGE.len / 2 }] },
  { id: 'quintain', x: QUINTAIN.x, y: 2, z: QUINTAIN.z, axis: { x: 0, y: 1, z: 0 }, spin: 0.75, phase: 0.4,
    boxes: [{ x: 0, y: 0, z: 0, hx: QUINTAIN.arm, hy: 0.55, hz: 0.35 }, { x: QUINTAIN.arm - 0.6, y: 0, z: 0, hx: 0.6, hy: 1.5, hz: 1.4 }, { x: 0.6 - QUINTAIN.arm, y: 0, z: 0, hx: 0.6, hy: 1.5, hz: 1.4 }] },
  flail(148, 0), flail(172, 0.5),
  chess('rook', 9, 0), chess('knight', -1, 0.33), chess('bishop', -11, 0.66),
];
post(QUINTAIN.x, QUINTAIN.z, 1.1, 0, 5, 'quintain');

// ------------------------------------------------------------------ scenery
const props = [];
const tents = [[27, -8], [-28, 4], [29, 24], [-27, 36], [28, 54]];
const rng = mulberry32(1066);
const scatter = (kinds, n, pad, s0, s1) => {
  for (let i = 0, placed = 0; i < n * 40 && placed < n; i++) {
    const x = -44 + rng() * 88, z = -34 + rng() * 104;
    if (!maskAt(x + 2 * Math.sign(x), z - 2) || (Math.abs(x) < CAMP.x1 + 4 && z > CAMP.z0 - 3) || tents.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 7.5) || props.some((p) => Math.hypot(p.x - x, p.z - z) < pad)) continue;
    props.push({ kind: kinds[Math.floor(rng() * kinds.length)], x, z, y: heightAt(x, z), s: lerp(s0, s1, rng()), rot: rng() * 6.28, v: Math.floor(rng() * 1000) });
    placed++;
  }
};
scatter(['tree', 'birch', 'pine'], 20, 7, 0.7, 1.1);
scatter(['bush', 'rock', 'stump'], 16, 4, 0.7, 1.1);
scatter(['grass', 'flowers'], 70, 2, 0.8, 1.2);

const path = [[0, 0], [0, 119], [46, 119], [46, 204], [-46, 204], [-46, 162], [-20, 162], [hole.x, hole.z]];
const cartPath = [[8, 20], [8, 27], [-7, 38], [-8, 46], [0, 60], [0, 109], [14, 113], [40, 119], [41, 134], [41, 188], [44, 200], [34, 204], [-40, 204], [-46, 192], [-52, 181], [-47, 170], [-44, 162], [-12, 157], [2, 162], [9, 169]];
/** Where the ball should head next: gaps in the barricades, the drawbridge, then bend by bend to the keep. */
function aimAt(x, z) {
  const to = (a, b) => ({ x: a, z: b });
  if (z < 24 && Math.abs(x) < 20) return to(7.5, 25);
  if (z < 42 && Math.abs(x) < 20) return to(-7.5, 43);
  if (z < 106 && Math.abs(x) < 32) return to(0, 108);
  if (inRect(x, z, COURT)) return to(38, 118);
  if (x > 31 && z < 200) return z < 126 && x < 48 ? to(52, 118) : to(z < 131 ? 41 : x, 206);
  if (z > 191) return x > -40 ? to(-46, 204) : to(-46, 186);
  if (x < -33) return z > 167 ? to(-46, 160) : to(-28, 163);
  return x < 2 && z > 158 ? to(2, 161.5) : to(hole.x, hole.z);
}

export default {
  id: 'castle', name: 'Castle Siege', par: 8, theme: 'castle', music: 'green', decor: 'castle',
  describe: 'Weave through the siege camp, time the drawbridge, pick a dungeon tunnel by its shield and dodge the walking chess pieces on the way to the keep.',
  look: {
    swatch: 'linear-gradient(#a9d8f5 40%, #9aa0ab 40% 62%, #3aaee4 62% 72%, #5fbb4e 72%)',
    sky: ['#3f86d8', '#bfe2fa', '#f6ecd2'], fog: ['#cfe4f0', 200, 760], sun: '#fff0cf', sunDir: [0.42, 0.85, -0.35], hemi: ['#e6f2ff', '#7d9468', 1.05], sunI: 2.1,
    cliff: '#8d8577', clouds: { n: 20, y: [75, 125], color: '#ffffff' }, sea: true,
    surf: { [SURF.ROUGH]: '#4f9a45', [SURF.FAIRWAY]: '#69bd52', [SURF.GREEN]: '#5fb84e', [SURF.TEE]: '#c94a42', [SURF.PATH]: '#b5a88e', [SURF.SAND]: '#e9d395', [SURF.ROCK]: '#8b8f7c' },
    // Royal red runner in the gallery, checkerboard under the chess pieces, a paler lawn round the cup.
    tint(x, z, s) {
      if (s !== SURF.GREEN) return null;
      const chk = (Math.floor(x / 4) + Math.floor(z / 4)) & 1;
      if (z > 192 && Math.abs(x) < 34) return Math.abs(x) < 18 ? (chk ? '#efe6cf' : '#5a5f74') : '#b23a3f';
      if (inRect(x, z, KEEP)) return Math.hypot(x - hole.x, z - hole.z) < 10 ? '#93de68' : chk ? '#68c254' : '#61b94e';
      if (inRect(x, z, COURT)) return chk ? '#c3b79c' : '#b8ac92';
      if (x > 34 && z < 192) return chk ? '#5db34c' : '#57ab47';
      return null;
    },
    flag: '#d8262f',
  },
  length: Math.round(polyLen(path)), bounds: { minX: -72, maxX: 72, minZ: -42, maxZ: 246 }, cell: 2, loft: PUTT_LOFT,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, aimAt,
  killY: LAKE_Y - 5, waterY: null, waters, ponds: [], lakes: [], path, cartPath,
  waterAt: (x, z) => (moatDist(x, z) < 0.4 ? LAKE_Y : null), inWater: (x, z) => moatDist(x, z) < 3,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt,
  props, decks, solids, movers, pads, portals, ballPush, lowG: 1,
  lakeY: LAKE_Y, walls, gate: GATE, bridge: BRIDGE, quintain: QUINTAIN, trebuchet: TREB, tents, towers, barrels, well: WELL, tilt: TILT, gallery: GALLERY, moat: MOAT, traps, donjon: DONJON,
};
