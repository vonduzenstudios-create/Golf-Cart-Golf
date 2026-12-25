// Skate Park: all curves, no walls. Drop in off the tee deck and cross the street section between two giant rolling
// skateboards. From there the snake run winds up to the half-pipe hall, where two spines have to be hopped or slipped
// past on the open side; or, from beside the funbox, turn left and drive the ball into the full pipe, which comes out
// between the spines. Then down through the plaza, where a skateboard spins on its back, and into the double bowl:
// the cup sits at the bottom of the first, and anything hit too hard hops the hip into the second.
// The park is one height field: quarter pipes turn the ball back, and anything that flies out lands on the deck.
import { SURF } from '../constants.js';
import { fbm, pathDist, smoothstep, clamp, mulberry32 } from '../math.js';
import { rect, alongPath } from './wild.js';
import { smoothPath, polyLen, routeAim, DRY } from './fun-kit.js';

const LIP = 5; // height of the deck above the skate floor
const DROP = { top: 8, z0: 13.5, z1: 34.5, hw: 15 };
const STREET = { hw: 15, z0: 26, z1: 84 };
const HALL = { x0: -8, x1: 104, z0: 176, z1: 194 };
const PLAZA = { x: 118, x0: 101, x1: 135, z0: 92, z1: 148 };
const BOWL = { x: 118, z: 40, r: 9, trans: 13 };
const POCKET = { x: 118, z: 4, r: 7, trans: 13 };
const tee = { x: 0, z: 0 };
const hole = { x: BOWL.x, z: BOWL.z };
const snake = smoothPath([[0, 76], [0, 94], [28, 110], [28, 130], [-2, 144], [-2, 164], [6, 184]], 3);
const link = smoothPath([[96, 185], [118, 184], [118, 166], [118, 142]], 3);
const neck = [[118, 98], [118, 48]];
const SNAKE = { hw: 5.5, trans: 6 };

/** How far up the transition a point is: 0 on the flat floor, 1 at the lip. */
function rise(x, z) {
  const run = (pts) => Math.max(0, pathDist(x, z, pts).d - SNAKE.hw) / SNAKE.trans;
  const bowl = (b) => Math.max(0, Math.hypot(x - b.x, z - b.z) - b.r) / b.trans;
  return Math.min(
    Math.max(0, rect(x, z, -STREET.hw, STREET.hw, STREET.z0, STREET.z1)) / 6,
    Math.max(0, rect(x, z, HALL.x0, HALL.x1, HALL.z0, HALL.z1)) / 7,
    Math.max(0, rect(x, z, PLAZA.x0, PLAZA.x1, PLAZA.z0, PLAZA.z1)) / 6,
    run(snake), run(link), run(neck), bowl(BOWL), bowl(POCKET),
  );
}
// Funbox in the middle of the street section: a flat-topped pyramid.
const BOX = { x: 0, z: 58, top: 2.2, hx: 3.5, hz: 4, run: 6 };
const funbox = (x, z) => BOX.top * (1 - clamp(Math.max(Math.abs(x - BOX.x) - BOX.hx, Math.abs(z - BOX.z) - BOX.hz) / BOX.run, 0, 1));
// Spines: round-topped ridges most of the way across the hall, open at alternate sides.
const SPINES = [{ x: 34, z: 173, side: 1 }, { x: 66, z: 197, side: -1 }].map((s) => ({ ...s, len: 17, top: 2, run: 7 }));
function spine(x, z) {
  if (z < HALL.z0 - 8 || z > HALL.z1 + 8) return 0;
  let h = 0;
  for (const s of SPINES) {
    const u = Math.abs(x - s.x) / s.run, w = (z - s.z) * s.side; // metres out from the wall it grows from
    if (u < 1) h = Math.max(h, s.top * (0.5 + 0.5 * Math.cos(u * Math.PI)) * (1 - smoothstep(s.len - 5, s.len, w)));
  }
  return h;
}

const bounds = { minX: -66, maxX: 190, minZ: -66, maxZ: 252 };
const edge = (x, z) => Math.min(x - bounds.minX, bounds.maxX - x, z - bounds.minZ, bounds.maxZ - z);
function heightAt(x, z) {
  const t = Math.min(1, rise(x, z));
  // An ellipse stopped short of vertical, so the lip is steep but still drivable.
  const curve = (1 - Math.sqrt(1 - (0.94 * t) ** 2)) / (1 - Math.sqrt(1 - 0.94 ** 2));
  let h = Math.max(LIP * curve, spine(x, z)) + funbox(x, z);
  // The roll-in: the tee deck stands above the rest and pours down into the street section.
  const roll = DROP.top * (1 - smoothstep(DROP.z0, DROP.z1, z)) * (1 - smoothstep(DROP.hw, DROP.hw + 5, Math.abs(x)));
  if (z < DROP.z1 && Math.abs(x) < DROP.hw + 5) h = z < DROP.z0 || Math.abs(x) < DROP.hw ? Math.max(roll, Math.abs(x) < DROP.hw ? 0 : LIP) : Math.max(h, roll);
  const e = edge(x, z);
  return h + 12 * (1 - smoothstep(0, 24, e)) + (t >= 1 && e < 30 ? fbm(x / 16, z / 16, 90) * 0.8 : 0);
}
function surfaceAt(x, z) {
  if (Math.hypot(x - hole.x, z - hole.z) < BOWL.r) return SURF.GREEN;
  if (Math.abs(x) < DROP.hw && z > -16.5 && z < DROP.z0) return SURF.TEE;
  const t = rise(x, z);
  if (t < 0.02 || (Math.abs(x) < DROP.hw && z >= DROP.z0 && z < DROP.z1)) return SURF.MAT;
  if (t < 1) return SURF.PATH;
  return t < 1.9 && edge(x, z) > 26 ? SURF.ROCK : SURF.ROUGH;
}
/** The snake run and the link after the hall are waxed and carry a ball along; the bottom of the first bowl drains to the cup. */
const WAX = [{ pts: snake, from: 14, to: 6 }, { pts: link, from: 14, to: 14 }];
for (const w of WAX) w.len = polyLen(w.pts);
function ballPush(x, z) {
  const dx = hole.x - x, dz = hole.z - z, d = Math.hypot(dx, dz);
  if (d < BOWL.r + 5) return d > 1 ? { x: dx / d, z: dz / d, a: 10, max: 6 } : null;
  for (const w of WAX) {
    const p = alongPath(x, z, w.pts);
    if (p.d < SNAKE.hw && p.along > w.from && p.along < w.len - w.to) return { x: p.tx, z: p.tz, a: 15, max: 17 };
  }
  return null;
}
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ;

// The full pipe: a tunnel through the deck from the street section to the hall. Its mouth is in the left-hand quarter pipe.
const PIPE = { x: 16.6, z: 58, r: 2.9 };
const portals = [{ x: PIPE.x, y: heightAt(PIPE.x, PIPE.z), z: PIPE.z, yaw: Math.PI / 2, r: PIPE.r, kind: 'pipe', to: { x: 50, y: 0, z: HALL.z0 + 1, yaw: 0.9 } }];
const decks = [];
// Wing walls either side of the pipe's mouth, and a grind ledge on the far side of the funbox.
for (const s of [-1, 1]) decks.push({ x: PIPE.x + 1.4, y: 3, z: PIPE.z + s * (PIPE.r + 0.6), yaw: 0, pitch: 0, hx: 2, hy: 3.2, hz: 0.6, kind: 'collar' });
decks.push({ x: -11.5, y: 0.5, z: 58, yaw: 0, pitch: 0, hx: 0.7, hy: 0.6, hz: 5, kind: 'ledge', friction: 0.2 });

// Giant skateboards rolling wall to wall across the street, one before the funbox and one after it. They ride high enough
// for a cart to duck through between the wheels; a ball cannot.
const BOARD = [{ x: 0, y: 2.95, z: 0, hx: 4.8, hy: 0.25, hz: 1.4 }, { x: -3.3, y: 1.4, z: 0, hx: 0.8, hy: 1.3, hz: 1.2 }, { x: 3.3, y: 1.4, z: 0, hx: 0.8, hy: 1.3, hz: 1.2 }];
const Y = { x: 0, y: 1, z: 0 };
const board = (z, offset, v) => ({ id: 'board', v, x: -10.5, y: 0, z, axis: Y, slide: { x: 21, y: 0, z: 0 }, period: 6.5, offset, boxes: BOARD });
const SPIN = { x: PLAZA.x, z: 118 };
const movers = [board(41, 0, 0), board(76, 0.5, 1), { id: 'spinboard', v: 2, x: SPIN.x, y: 1.5, z: SPIN.z, axis: Y, spin: 0.9, boxes: [{ x: 0, y: 0, z: 0, hx: 8.5, hy: 1.3, hz: 1.5 }] }];
const posts = [];
for (const [x, z] of [[106.5, 136], [129.5, 136], [106.5, 101], [129.5, 101]]) posts.push({ kind: 'cone', x, z, y: 0, r: 1.3, h: 4.4 });

const rng = mulberry32(909), props = [];
for (let i = 0; i < 1200 && props.length < 90; i++) {
  const x = bounds.minX + rng() * (bounds.maxX - bounds.minX), z = bounds.minZ + rng() * (bounds.maxZ - bounds.minZ);
  if (edge(x, z) > 25 || edge(x, z) < 3 || rise(x, z) < 1.6 || props.some((p) => Math.hypot(p.x - x, p.z - z) < 7)) continue;
  props.push({ kind: 'tree', x, z, y: heightAt(x, z), s: 0.9 + rng() * 0.6, rot: rng() * 6.28, v: Math.floor(rng() * 1000) });
}

const street = [[0, -12], [0, 40], [0, 80]];
const run = [[0, 92], [28, 112], [28, 128], [-2, 146], [-2, 164], [4, 183]];
const hall = [[4, 188], [38, 190], [68, 180], [112, 184]];
const tail = [[118, 162], [118, 146], [108, 118], [118, 92], [hole.x, hole.z + 1]];
const path = [...street, ...snake.slice(1), ...hall.slice(1), ...tail];
const look = {
  sky: ['#2f86e8', '#ffd9a0', '#ffb38a'], fog: ['#ffd9b8', 260, 860], sun: '#ffe9c4', sunDir: [0.55, 0.7, -0.4], hemi: ['#fff0e0', '#8a86a0', 1.1], sunI: 2.0,
  cliff: '#a9adb8', clouds: { n: 14, y: [80, 130], color: '#fff2e2' },
  surf: { [SURF.ROUGH]: '#5aa84f', [SURF.ROCK]: '#d9d3c8', [SURF.MAT]: '#b2bac6', [SURF.PATH]: '#9cc3cf', [SURF.GREEN]: '#6fdc8c', [SURF.TEE]: '#ffcf4a' },
  flag: '#ff3d6e',
  swatch: 'linear-gradient(#ffd9a0 40%, #d9d3c8 40% 50%, #8fd0d8 50% 72%, #aeb4c0 72%)',
};

export default {
  id: 'skatepark', name: 'Skate Park', par: 7, theme: 'skatepark', music: 'menu', decor: 'skatepark', look,
  describe: 'Dodge the giant skateboards, carve the snake run or thread the full pipe, slip past the spines and drop into the double bowl.',
  length: Math.round(polyLen(path) - 12), bounds, cell: 1.5, loft: 0.3,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, cupLift: 0.12, killY: -30, ...DRY,
  path, aimAt: routeAim(hole, [[...street, ...run, ...hall, ...tail]], 9), cartPath: [[0, 30], [8.5, 44], [8.5, 70], [0, 82], ...snake.filter((p) => p[1] > 84), ...hall, [118, 162], [118, 144], [109, 128], [107, 116], [110, 100], [118, 86], [118, 44]],
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, ballPush,
  props, decks, posts, movers, portals, lip: LIP, bowl: BOWL, pocket: POCKET, street: STREET, drop: DROP, wax: WAX, hall: HALL, plaza: PLAZA, pipe: PIPE, spines: SPINES, funbox: BOX, snake, link, rise,
};
