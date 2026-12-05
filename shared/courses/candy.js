// Candy Land: a mini golf hole in a world of sweets. A mint-frosting lane is walled in by peppermint rails that
// bounce the ball back like a real mini golf course. Gaps in the rails let carts drive out to a ball that jumped
// the wall (or they can double-jump the rails). Gumdrop bumpers break up the first stretch, a frosting ramp
// launches the ball over a lip, and a lollipop grove rings the green.
// Kept in its own file (with its own look) so other mini golf holes can sit beside it without touching it.
import { SURF } from '../constants.js';
import { fbm, noise2, pathDist, smoothstep, mulberry32 } from '../math.js';

const seed = 41;
const path = [[0, -8], [0, 110], [-38, 146], [-38, 178]];
const tee = { x: 0, z: 0 };
const hole = { x: -38, z: 174 };
const LANE = 12; // half width of the lane floor
const BANK = 10; // flat strip outside the rails that carts drive along
const RAIL = { off: 0.5, hy: 1.5, cy: 1.1, step: 2.8, len: 3.3 }; // rail centre offset from the lane edge, collider half height, centre above ground
const GATES = [28, 72, 124, 150]; // metres along the path where the rails open for carts (both sides)
const GATE_W = 7;
const GREEN_R = 15;
const RAMP = { a0: 76, a1: 94, lip: 99, top: 3.4 }; // metres along the path: ramp foot, top, lip edge
const bunkers = [{ x: -22, z: 178, rx: 4.5, rz: 7 }];
const bounds = { minX: -110, maxX: 76, minZ: -70, maxZ: 248 };

// Distance from the lane floor's edge: <= 0 inside the lane or the round green.
function laneOut(x, z) {
  const pd = pathDist(x, z, path);
  const dg = Math.hypot(x - hole.x, z - hole.z) - GREEN_R;
  return { out: Math.min(pd.d - LANE, dg), along: pd.along, d: pd.d };
}

function rampAt(along, d) {
  if (along < RAMP.a0 - 2 || along > RAMP.lip + 2) return 0;
  return RAMP.top * smoothstep(RAMP.a0, RAMP.a1, along) * (1 - smoothstep(RAMP.lip - 0.5, RAMP.lip + 1.5, along)) * (1 - smoothstep(LANE + 1, LANE + 7, d));
}

const ell = (b, x, z) => Math.hypot((x - b.x) / b.rx, (z - b.z) / b.rz);

function heightAt(x, z) {
  const { out, along, d } = laneOut(x, z);
  let h = rampAt(along, d);
  if (out > 0) {
    // A flat strip for carts outside the rails, then candy hills.
    const far = Math.max(0, out - BANK);
    h += far * 0.06 + smoothstep(14, 40, far) * (3 + fbm(x / 40, z / 40, seed) * 5) + fbm(x / 15, z / 15, seed + 2) * 0.8 * smoothstep(4, 16, far);
    h += Math.min(30, Math.max(0, far - 34) ** 2 * 0.03);
  }
  for (const b of bunkers) h -= 0.8 * (1 - smoothstep(0.45, 1.05, ell(b, x, z)));
  return h;
}

function surfaceAt(x, z) {
  for (const b of bunkers) if (ell(b, x, z) < 0.92) return SURF.SAND;
  const { out, along, d } = laneOut(x, z);
  if (Math.hypot(x - hole.x, z - hole.z) < GREEN_R - 0.5) return SURF.GREEN;
  if (Math.hypot(x - tee.x, z - tee.z) < 9) return SURF.TEE;
  if (out <= 0.3) return rampAt(along, d) > 0.15 ? SURF.PATH : SURF.FAIRWAY;
  if (out < BANK + 1.5 + noise2(x / 7, z / 7, seed + 5)) return SURF.ROCK; // the frosting strip outside the rails
  return SURF.ROUGH;
}

const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ && laneOut(x, z).out < 62;

// Hand-placed sweets. Gumdrop bumpers and the lollipops have colliders; see candySolids in this file.
const props = [];
const add = (kind, x, z, s = 1, rot = 0, v = 0) => props.push({ kind, x, z, s, rot, v });
// Gumdrop bumper field on the opening stretch: staggered so the ball can thread a gap.
[[-5.5, 30, 0], [5.5, 30, 1], [0, 44, 2], [-9.2, 46, 3], [9.2, 46, 4], [-5, 58, 5], [5, 58, 0]].forEach(([x, z, v]) => add('gumdrop', x, z, 1, v * 0.7, v));
// Two big gumdrops guard the green's mouth.
add('gumdrop', -31, 152, 1.25, 0.4, 1); add('gumdrop', -45, 152, 1.25, 1.1, 3);
// Lollipop grove around the green, on the shoulders.
for (let i = 0; i < 9; i++) {
  const a = -0.4 + (i / 8) * Math.PI * 1.35 + Math.PI * 0.08;
  const r = GREEN_R + BANK + 4 + (i % 2) * 3;
  const x = hole.x + Math.cos(a) * r, z = hole.z + Math.sin(a) * r;
  if (laneOut(x, z).out > BANK + 2) add('lollipop', x, z, 0.9 + (i % 3) * 0.15, a, i);
}
// Lollipops line the first stretch like lamp posts.
for (let z = 10; z <= 110; z += 18) for (const sx of [-1, 1]) add('lollipop', sx * (LANE + BANK + 3.5), z, 0.85 + ((z / 18) % 2) * 0.15, z, Math.floor(z / 9) + (sx > 0 ? 1 : 0));
// Candy canes at the tee and the ramp lip.
add('candy', -9, -6, 1, 0.3, 0); add('candy', 9, -6, 1, 2.8, 0);
add('candy', -(LANE + 1.5), RAMP.lip - 8, 1, 1.2, 0); add('candy', LANE + 1.5, RAMP.lip - 8, 1, 2.0, 0);
// A giant cupcake and an ice cream cone as landmarks.
add('cupcake', 32, 64, 1.4, 0.6, 0); add('cupcake', -48, 100, 1.2, 1.3, 1); add('icecream', 30, 150, 1.2, 0.4, 0);
add('icecream', -74, 186, 1.0, 2.2, 1);

// Scatter cotton candy trees, peppermints and more sweets over the hills.
const rng = mulberry32(seed * 977);
const blocked = (x, z, pad) => props.some((p) => Math.hypot(p.x - x, p.z - z) < pad);
const scatter = (kinds, count, min, max, pad, s0, s1) => {
  let placed = 0;
  for (let i = 0; i < count * 14 && placed < count; i++) {
    const x = bounds.minX + rng() * (bounds.maxX - bounds.minX), z = bounds.minZ + rng() * (bounds.maxZ - bounds.minZ);
    const o = laneOut(x, z).out;
    if (o < min || o > max || blocked(x, z, pad) || !maskAt(x, z)) continue;
    add(kinds[Math.floor(rng() * kinds.length)], x, z, s0 + rng() * (s1 - s0), rng() * Math.PI * 2, Math.floor(rng() * 1000));
    placed++;
  }
};
scatter(['cottontree', 'cottontree', 'cottontree', 'lollipop'], 70, 15, 56, 7, 0.8, 1.4);
scatter(['gumdrop', 'cupcake', 'candy'], 16, 16, 50, 9, 0.9, 1.6);
scatter(['peppermint'], 40, BANK + 2, 50, 4, 0.7, 1.3);
scatter(['sprinkle'], 90, BANK + 1, 46, 1.6, 0.7, 1.3);
for (const p of props) p.y = heightAt(p.x, p.z);

// Peppermint rails along the lane edge and round the green: short box segments that follow the ground.
// Samples along every edge (and arcs round each path vertex for the corners and the tee end) are kept only
// where they lie exactly on the lane's outline, so corners close up and nothing pokes into the lane.
{
  const R = LANE + RAIL.off;
  const onOutline = (x, z) => Math.abs(laneOut(x, z).out - RAIL.off) < 0.25;
  const pts = [];
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, az] = path[i], [bx, bz] = path[i + 1];
    const L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L;
    for (let d = 0; d <= L; d += RAIL.step) for (const sd of [-1, 1]) pts.push({ x: ax + tx * d - tz * R * sd, z: az + tz * d + tx * R * sd, yaw: Math.atan2(tx, tz) });
  }
  for (const [vx, vz] of path.slice(0, -1)) for (let a = 0; a < Math.PI * 2; a += RAIL.step / R) pts.push({ x: vx + Math.cos(a) * R, z: vz + Math.sin(a) * R, yaw: Math.atan2(-Math.sin(a), Math.cos(a)) + Math.PI / 2 });
  const GR = GREEN_R + RAIL.off;
  for (let a = 0; a < Math.PI * 2; a += RAIL.step / GR) pts.push({ x: hole.x + Math.cos(a) * GR, z: hole.z + Math.sin(a) * GR, yaw: Math.atan2(-Math.sin(a), Math.cos(a)) + Math.PI / 2 });
  for (const q of pts) {
    if (!onOutline(q.x, q.z)) continue;
    const along = pathDist(q.x, q.z, path).along;
    if (GATES.some((g) => Math.abs(along - g) < GATE_W / 2)) continue;
    if (props.some((p) => p.kind === 'candyrail' && Math.hypot(p.x - q.x, p.z - q.z) < RAIL.step * 0.6)) continue;
    props.push({ kind: 'candyrail', x: q.x, z: q.z, y: heightAt(q.x, q.z), s: 1, rot: q.yaw, v: props.length % 2 });
  }
}

export const laneOutAt = (x, z) => laneOut(x, z).out;

/** Colliders for this hole's own prop kinds (null for kinds it does not own). */
export function candySolids(p) {
  const s = p.s || 1;
  switch (p.kind) {
    case 'gumdrop': return [{ shape: 'ball', x: p.x, y: p.y + 0.2 * s, z: p.z, r: 2.3 * s }];
    case 'lollipop': return [{ shape: 'cyl', x: p.x, y: p.y + 4 * s, z: p.z, r: 0.35 * s, hh: 4 * s }, { shape: 'box', x: p.x, y: p.y + 10.6 * s, z: p.z, hx: 3 * s, hy: 3 * s, hz: 0.5 * s, yaw: p.rot || 0 }];
    case 'cottontree': return [{ shape: 'cyl', x: p.x, y: p.y + 2.5 * s, z: p.z, r: 0.5 * s, hh: 2.5 * s }];
    case 'cupcake': return [{ shape: 'cyl', x: p.x, y: p.y + 3 * s, z: p.z, r: 4.2 * s, hh: 3 * s }];
    case 'icecream': return [{ shape: 'cyl', x: p.x, y: p.y + 5 * s, z: p.z, r: 2.6 * s, hh: 5 * s }];
    case 'candyrail': return [{ shape: 'box', x: p.x, y: p.y + RAIL.cy, z: p.z, hx: 0.5, hy: RAIL.hy, hz: RAIL.len / 2, yaw: p.rot || 0 }];
    case 'peppermint': case 'sprinkle': return [];
    default: return null;
  }
}

// Sky, light and ground colours for the client (same shape as the THEMES table in src/game/world.js).
const look = {
  sky: ['#7ec4ff', '#ffd3ee', '#fff1c9'], fog: ['#ffd9ef', 170, 640], sun: '#fff1e0', sunDir: [0.4, 0.85, 0.35], hemi: ['#fff0fa', '#d08ab8', 1.1], sunI: 2.0,
  cliff: '#c68bd8', clouds: { n: 22, y: [70, 120], color: '#ffd0ea' },
  surf: { [SURF.ROUGH]: '#f6a9cf', [SURF.FAIRWAY]: '#8fe3c4', [SURF.GREEN]: '#a9f0a0', [SURF.SAND]: '#fff6fb', [SURF.TEE]: '#ffd36e', [SURF.ROCK]: '#ff7fa8', [SURF.PATH]: '#fffaf2' },
  flag: '#ff3d8b',
  swatch: 'linear-gradient(#ffd3ee 45%, #8fe3c4 45% 70%, #f6a9cf 70%)',
};

let length = 0;
for (let i = 1; i < path.length; i++) length += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
length = Math.round(length - 8 - Math.hypot(path.at(-1)[0] - hole.x, path.at(-1)[1] - hole.z));

export default {
  id: 'candy', name: 'Candy Land', par: 3, theme: 'candy', music: 'sky', look, length,
  describe: 'Thread the gumdrop bumpers, launch off the frosting ramp and roll into the lollipop grove.',
  bounds, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) },
  killY: -30, waterY: null, ponds: [], lakes: [], waters: [], path,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, inWater: () => false,
  props, decks: [],
  // Driving line through the hole (tee to green), used by the course test.
  cartPath: [[0, 20], [0, 36], [-4.6, 44], [0, 52], [0, 62], [0, 112], [-20, 130], [-38, 148], [-38, 162]],
};
