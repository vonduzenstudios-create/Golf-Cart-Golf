// Water Park: two slides start at the top of the hill. The Speed Slide (left) is straight and steep and ends in a kicker
// that can clear the whole pool; the Twister (right) snakes down and always drops you in the water. Balls float, and the
// pool's current carries them past the drifting inflatables to the beach, where the green is.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, pathDist, smoothstep, mulberry32, pointAlong } from '../math.js';
import { smoothPath, polyLen, DRY } from './fun-kit.js';

const TOP = 13;
const tee = { x: 0, z: 0 };
const hole = { x: 0, z: 170 };
const POOL = { x: 0, z: 118, rx: 34, rz: 22, depth: 3.2, level: 0 };
const GREEN_R = 16;

// Slides: a centre line, half width, how deep the trough is cut, and the water that pushes a ball along it.
const speed = { id: 'speed', pts: [[10, 9], [15, 24], [15, 94]], hw: 4.6, cut: 2.4, a: 16, max: 40 };
const twister = { id: 'twister', pts: smoothPath([[-9, 9], [-12, 20], [-26, 30], [-27, 46], [-13, 56], [-12, 70], [-22, 82], [-19, 100]], 3), hw: 4.6, cut: 3, a: 14, max: 18 };
const LIP = 1.3; // rim above the hill either side of a slide
const slides = [speed, twister];
for (const s of slides) s.len = polyLen(s.pts);
const KICK = { z0: 78, z1: 92, h: 2.6 };
const road = smoothPath([[0, 0], [24, 4], [38, 16], [42, 40], [44, 118], [36, 146], [20, 160], [6, 168]], 2);

const poolE = (x, z) => Math.hypot((x - POOL.x) / POOL.rx, (z - POOL.z) / POOL.rz);
/** Rough distance outside the pool's edge (negative inside). */
const poolDist = (x, z) => (poolE(x, z) - 1) * POOL.rz;

const bounds = { minX: -72, maxX: 76, minZ: -56, maxZ: 232 };
const edge = (x, z) => Math.min(x - bounds.minX, bounds.maxX - x, z - bounds.minZ, bounds.maxZ - z);
const hill = (z) => 1 + (TOP - 1) * (1 - smoothstep(10, 92, z));

function heightAt(x, z) {
  let h = hill(z);
  const dh = Math.hypot(x - hole.x, z - hole.z);
  if (z > 130) h += 0.6 * (1 - smoothstep(GREEN_R - 4, GREEN_R + 6, dh)) - 0.4 * (1 - smoothstep(3.5, 12, dh));
  // Pool bowl, with a long shallow beach on the green's side.
  const e = poolE(x, z), beach = z > POOL.z ? 0.3 : 0.12;
  if (e < 1 + beach) h += (-POOL.depth - h) * (1 - smoothstep(0.62, 1 + beach, e));
  for (const s of slides) {
    const pd = pathDist(x, z, s.pts);
    if (pd.d > s.hw + 3) continue;
    // Troughs start level with the tee deck, are cut into the hill, and run out over the pool's edge.
    const k = smoothstep(0, 10, pd.along) * (1 - smoothstep(s.len - 12, s.len, pd.along));
    const u = pd.d / s.hw;
    h += k * (u < 1 ? -s.cut * (1 - u * u) + LIP * u * u : LIP * (1 - smoothstep(1, 1 + 3 / s.hw, u)));
    if (s === speed && z > KICK.z0 && z < KICK.z1 + 2) h += KICK.h * smoothstep(KICK.z0, KICK.z1, z) * (1 - smoothstep(KICK.z1, KICK.z1 + 2, z)) * (1 - smoothstep(s.hw, s.hw + 3, pd.d));
  }
  const r = edge(x, z);
  if (r < 26) h += 12 * (1 - smoothstep(0, 26, r)) + fbm(x / 16, z / 16, 55) * 0.8 * smoothstep(26, 14, r);
  return h;
}
function slideAt(x, z) {
  for (const s of slides) {
    const pd = pathDist(x, z, s.pts);
    if (pd.d < s.hw && pd.along > 1 && pd.along < s.len - 1) return { s, along: pd.along };
  }
  return null;
}
function surfaceAt(x, z) {
  if (Math.hypot(x - hole.x, z - hole.z) < GREEN_R) return SURF.GREEN;
  if (Math.abs(x) < 16 && z > -16 && z < 8) return SURF.TEE;
  if (poolE(x, z) < 1) return SURF.ROCK;
  if (slideAt(x, z)) return SURF.ICE;
  if (pathDist(x, z, road).d < 3.4) return SURF.PATH;
  if (z > POOL.z && poolE(x, z) < 1.45) return SURF.SAND;
  return SURF.ROUGH;
}
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ;

const waterAt = (x, z) => (poolE(x, z) < 1.16 && heightAt(x, z) < POOL.level ? POOL.level : null);
const waters = [{
  level: POOL.level, dist: (x, z) => (heightAt(x, z) < POOL.level && poolE(x, z) < 1.3 ? -1 : Math.max(0.6, poolDist(x, z) + 1.5)),
  box: { minX: POOL.x - POOL.rx * 1.3, maxX: POOL.x + POOL.rx * 1.3, minZ: POOL.z - POOL.rz * 1.3, maxZ: POOL.z + POOL.rz * 1.3 },
}];

/** Running water in the slides, and the pool's current towards the beach. */
function ballPush(x, z) {
  const on = slideAt(x, z);
  if (on) {
    const a = pointAlong(on.s.pts, Math.max(0, on.along - 1)), b = pointAlong(on.s.pts, on.along + 1);
    const l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    return { x: (b.x - a.x) / l, z: (b.z - a.z) / l, a: on.s.a, max: on.s.max };
  }
  if (poolE(x, z) < 1 && z < POOL.z + POOL.rz * 0.8) {
    // Ease towards the middle of the beach as well as across.
    const dx = hole.x - x, dz = hole.z - z, l = Math.hypot(dx, dz);
    return { x: dx / l, z: dz / l, a: 11, max: 6 };
  }
  return null;
}

// Mushroom fountains in the pool and drifting inflatables.
const posts = [[-16, 116], [3, 126], [20, 114]].map(([x, z]) => ({ kind: 'mushroom', x, z, y: -POOL.depth - 0.5, r: 0.9, h: 8 }));
const float = (kind, z, T, offset, reach, hx) => ({
  id: 'float', kind, x: -reach, y: 0.9, z, axis: { x: 0, y: 1, z: 0 }, slide: { x: reach * 2, y: 0, z: 0 }, period: T, offset, boxes: [{ x: 0, y: 0, z: 0, hx, hy: 1.6, hz: 1.4 }],
});
const movers = [float('croc', 111, 9, 0, 15, 3.2), float('duck', 133, 9, 0.35, 9, 1.8)];

const rng = mulberry32(555), props = [];
const free = (x, z) => slides.every((s) => pathDist(x, z, s.pts).d > 9) && pathDist(x, z, road).d > 6 && poolE(x, z) > 1.5 && Math.hypot(x - hole.x, z - hole.z) > GREEN_R + 7 && !(Math.abs(x) < 20 && z < 14 && z > -20);
for (let i = 0; i < 900 && props.length < 70; i++) {
  const x = bounds.minX + rng() * (bounds.maxX - bounds.minX), z = bounds.minZ + rng() * (bounds.maxZ - bounds.minZ);
  if (edge(x, z) < 3 || !free(x, z) || props.some((p) => Math.hypot(p.x - x, p.z - z) < 7)) continue;
  props.push({ kind: rng() < 0.75 ? 'palm' : 'bush', x, z, y: heightAt(x, z), s: 0.9 + rng() * 0.5, rot: rng() * 6.28, v: Math.floor(rng() * 1000) });
}

const path = [[0, -12], [0, 6], ...speed.pts.slice(0), [6, 130], [0, 169]];
const look = {
  sky: ['#1f8fe8', '#a8ecff', '#fff6d8'], fog: ['#d0f2fa', 220, 780], sun: '#fff6dc', sunDir: [0.4, 0.86, -0.3], hemi: ['#effcff', '#7ac0c0', 1.1], sunI: 2.1,
  cliff: '#c9b48a', clouds: { n: 14, y: [80, 130], color: '#ffffff' },
  surf: { [SURF.ROUGH]: '#63bf55', [SURF.GREEN]: '#8fe36a', [SURF.TEE]: '#ff9a5c', [SURF.ICE]: '#3fc4f0', [SURF.PATH]: '#f3e4c4', [SURF.SAND]: '#f8e3a6', [SURF.ROCK]: '#7fdcec' },
  flag: '#ff5a4f',
  swatch: 'linear-gradient(#a8ecff 35%, #63bf55 35% 55%, #3fc4f0 55% 80%, #f8e3a6 80%)',
};

export default {
  id: 'waterpark', name: 'Water Park', par: 3, theme: 'waterpark', music: 'green', decor: 'waterpark', look,
  describe: 'Pick your slide: the Speed Slide can clear the pool, the Twister drops you in and lets the current do the work.',
  length: Math.round(polyLen(path) - 12), bounds, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, killY: -30, ...DRY,
  waters, waterAt, inWater: (x, z) => waterAt(x, z) !== null,
  path, cartPath: road.slice(1),
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, ballPush,
  props, decks: [], posts, movers, pool: POOL, slides, poolE,
};
