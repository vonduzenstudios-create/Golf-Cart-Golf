// Skate Park: all curves, no walls. Drop in off the tee deck, cross the street section between two giant rolling
// skateboards, carve the snake run like a bobsled and drop into the big bowl, where the cup sits at the bottom.
// The park is one height field: quarter pipes turn the ball back, and anything that flies out lands on the deck.
import { SURF } from '../constants.js';
import { fbm, pathDist, smoothstep, clamp, mulberry32 } from '../math.js';
import { smoothPath, polyLen, DRY } from './fun-kit.js';

const LIP = 5; // height of the deck above the skate floor
const DROP = { top: 8, z0: 13.5, z1: 34.5, hw: 15 };
const STREET = { hw: 15, z0: 26, z1: 78 };
const BOWL = { x: 14, z: 176, r: 9, trans: 13 };
const tee = { x: 0, z: 0 };
const hole = { x: BOWL.x, z: BOWL.z };
const snake = smoothPath([[0, 70], [0, 88], [26, 104], [26, 124], [2, 138], [4, 154], [BOWL.x, BOWL.z]], 3);
const SNAKE = { hw: 5.5, trans: 6 };

const boxDist = (x, z, b) => Math.hypot(Math.max(0, Math.abs(x) - b.hw), Math.max(0, b.z0 - z, z - b.z1));
/** How far up the transition a point is: 0 on the flat floor, 1 at the lip. */
function rise(x, z) {
  return Math.min(
    boxDist(x, z, STREET) / 6,
    Math.max(0, pathDist(x, z, snake).d - SNAKE.hw) / SNAKE.trans,
    Math.max(0, Math.hypot(x - BOWL.x, z - BOWL.z) - BOWL.r) / BOWL.trans,
  );
}
// Funbox in the middle of the street section: a flat-topped pyramid.
const BOX = { x: 0, z: 55, top: 2.2, hx: 3.5, hz: 4, run: 6 };
const funbox = (x, z) => BOX.top * (1 - clamp(Math.max(Math.abs(x - BOX.x) - BOX.hx, Math.abs(z - BOX.z) - BOX.hz) / BOX.run, 0, 1));

const bounds = { minX: -66, maxX: 78, minZ: -54, maxZ: 246 };
const edge = (x, z) => Math.min(x - bounds.minX, bounds.maxX - x, z - bounds.minZ, bounds.maxZ - z);
function heightAt(x, z) {
  const t = Math.min(1, rise(x, z));
  // An ellipse stopped short of vertical, so the lip is steep but still drivable.
  const curve = (1 - Math.sqrt(1 - (0.94 * t) ** 2)) / (1 - Math.sqrt(1 - 0.94 ** 2));
  let h = LIP * curve + funbox(x, z);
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
  if (t < 0.02 || (Math.abs(x) < DROP.hw && z >= DROP.z0 && z < DROP.z1)) return funbox(x, z) > 0.1 ? SURF.BRIDGE : SURF.FAIRWAY;
  if (t < 1) return SURF.PATH;
  return t < 1.9 && edge(x, z) > 26 ? SURF.ROCK : SURF.ROUGH;
}
/** The bottom of the bowl drains towards the cup. */
function ballPush(x, z) {
  const dx = hole.x - x, dz = hole.z - z, d = Math.hypot(dx, dz);
  return d < BOWL.r + 5 && d > 1 ? { x: dx / d, z: dz / d, a: 10, max: 6 } : null;
}
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ;

// Grind ledges either side of the funbox.
const decks = [-1, 1].map((s) => ({ x: s * 11.5, y: 0.5, z: 55, yaw: 0, pitch: 0, hx: 0.7, hy: 0.6, hz: 5, kind: 'ledge', friction: 0.2 }));
// Giant skateboards rolling wall to wall across the street, one before the funbox and one after it. They ride high enough
// for a cart to duck through between the wheels; a ball cannot.
const board = (z, offset, v) => ({
  id: 'board', v, x: -10.5, y: 0, z, axis: { x: 0, y: 1, z: 0 }, slide: { x: 21, y: 0, z: 0 }, period: 6.5, offset,
  boxes: [{ x: 0, y: 2.95, z: 0, hx: 4.8, hy: 0.25, hz: 1.4 }, { x: -3.3, y: 1.4, z: 0, hx: 0.8, hy: 1.3, hz: 1.2 }, { x: 3.3, y: 1.4, z: 0, hx: 0.8, hy: 1.3, hz: 1.2 }],
});
const movers = [board(39, 0, 0), board(72, 0.5, 1)];

const rng = mulberry32(909), props = [];
for (let i = 0; i < 600 && props.length < 60; i++) {
  const x = bounds.minX + rng() * (bounds.maxX - bounds.minX), z = bounds.minZ + rng() * (bounds.maxZ - bounds.minZ);
  if (edge(x, z) > 25 || edge(x, z) < 3 || rise(x, z) < 1.6 || props.some((p) => Math.hypot(p.x - x, p.z - z) < 7)) continue;
  props.push({ kind: 'tree', x, z, y: heightAt(x, z), s: 0.9 + rng() * 0.6, rot: rng() * 6.28, v: Math.floor(rng() * 1000) });
}

const path = [[0, -12], ...snake];
const look = {
  sky: ['#2f86e8', '#ffd9a0', '#ffb38a'], fog: ['#ffd9b8', 210, 760], sun: '#ffe9c4', sunDir: [0.55, 0.7, -0.4], hemi: ['#fff0e0', '#8a86a0', 1.1], sunI: 2.0,
  cliff: '#a9adb8', clouds: { n: 14, y: [80, 130], color: '#fff2e2' },
  surf: { [SURF.ROUGH]: '#5aa84f', [SURF.ROCK]: '#d9d3c8', [SURF.FAIRWAY]: '#b2bac6', [SURF.PATH]: '#9cc3cf', [SURF.BRIDGE]: '#ff8a5c', [SURF.GREEN]: '#6fdc8c', [SURF.TEE]: '#ffcf4a' },
  flag: '#ff3d6e',
  swatch: 'linear-gradient(#ffd9a0 40%, #d9d3c8 40% 50%, #8fd0d8 50% 72%, #aeb4c0 72%)',
};

export default {
  id: 'skatepark', name: 'Skate Park', par: 3, theme: 'skatepark', music: 'menu', decor: 'skatepark', look,
  describe: 'Drop in, dodge the giant skateboards, carve the snake run and let the bowl swallow your ball.',
  length: Math.round(polyLen(path) - 12), bounds, cell: 1.5,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, killY: -30, ...DRY,
  path, cartPath: [[0, 30], [8.5, 44], [8.5, 64], [0, 76], ...snake.filter((p) => p[1] > 80)],
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, ballPush,
  props, decks, movers, lip: LIP, bowl: BOWL, street: STREET, drop: DROP, snake, rise,
};
