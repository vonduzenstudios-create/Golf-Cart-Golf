// Water Park: a whole day out. Two slides start at the top of the hill: the Speed Slide (left) is straight and steep and
// ends in a kicker that can clear most of the pool; the Twister (right) snakes down and always drops you in the water.
// Balls float, and the pool's current carries them past the drifting inflatables to the splash pad. There, time the
// jets: left is the lazy river, which drifts round the park past a turnstile and a flamingo to the lagoon; the back
// right corner hides the Black Hole, a tube that skips the river altogether. The green is an island in the lagoon,
// ringed by a whirlpool and guarded by sandcastle towers.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, pathDist, smoothstep, mulberry32, pointAlong } from '../math.js';
import { rect, alongPath, contourWalls } from './wild.js';
import { smoothPath, polyLen, routeAim, DRY } from './fun-kit.js';

const TOP = 16;
const tee = { x: 0, z: 0 };
const LAGOON = { x: 126, z: 134, r: 27, shore: 14.5, top: 9.5 };
const hole = { x: LAGOON.x, z: LAGOON.z };
const POOL = { x: 0, z: 118, rx: 34, rz: 22, depth: 3.2, level: 0 };
const PAD = { x0: -17, x1: 19, z0: 146, z1: 180, mouth: 15, river: { z0: 158, z1: 171 } };
const river = smoothPath([[14, 164], [40, 168], [62, 158], [76, 136], [62, 112], [66, 88], [88, 74], [110, 84], [118, 106], [122, 114]], 3);
const RIVER = { hw: 6.5, len: polyLen(river) };

// Slides: a centre line, half width, how deep the trough is cut, and the water that pushes a ball along it.
const speed = { id: 'speed', pts: [[10, 9], [15, 24], [15, 94]], hw: 4.6, cut: 2.4, a: 16, max: 40 };
const twister = { id: 'twister', pts: smoothPath([[-9, 9], [-12, 20], [-26, 30], [-27, 46], [-13, 56], [-12, 70], [-22, 82], [-19, 100]], 3), hw: 4.6, cut: 3, a: 14, max: 18 };
const LIP = 1.3; // rim above the hill either side of a slide
const slides = [speed, twister];
for (const s of slides) s.len = polyLen(s.pts);
const KICK = { z0: 78, z1: 92, h: 2.6 };

// ------------------------------------------------------------------ outlines, as metres outside each part
const poolE = (x, z) => Math.hypot((x - POOL.x) / POOL.rx, (z - POOL.z) / POOL.rz);
const poolDist = (x, z) => (poolE(x, z) - 1) * POOL.rz;
const riverDist = (x, z) => pathDist(x, z, river).d - RIVER.hw;
const lagoonR = (x, z) => Math.hypot(x - LAGOON.x, z - LAGOON.z);
const padDist = (x, z) => Math.min(rect(x, z, PAD.x0, PAD.x1, PAD.z0, PAD.z1), rect(x, z, -PAD.mouth, PAD.mouth, 134, PAD.z0 + 4));
/** The river and the lagoon round its island; the pool is shaped by its ellipse. */
const channel = (x, z) => Math.min(x < PAD.x1 ? Infinity : riverDist(x, z), Math.max(lagoonR(x, z) - LAGOON.r, LAGOON.shore - lagoonR(x, z)));

const bounds = { minX: -84, maxX: 196, minZ: -60, maxZ: 236 };
const edge = (x, z) => Math.min(x - bounds.minX, bounds.maxX - x, z - bounds.minZ, bounds.maxZ - z);

function heightAt(x, z) {
  const ch = channel(x, z), pad = padDist(x, z);
  let h = 1 + (TOP - 1) * (1 - smoothstep(10, 92, z)) * (1 - smoothstep(26, 50, x));
  // Beyond the pool the ground climbs away from the water, so everything drains back into play.
  const near = Math.min(ch, pad, poolDist(x, z), lagoonR(x, z) - LAGOON.r);
  const far = Math.max(smoothstep(98, 114, z), smoothstep(26, 44, x));
  h = Math.max(h, 1 + 5 * smoothstep(4.5, 17, near) * far);
  // Pool bowl, with a long shallow beach on the splash pad's side.
  const e = poolE(x, z), beach = z > POOL.z ? 0.3 : 0.12;
  if (e < 1 + beach) h += (-POOL.depth - h) * (1 - smoothstep(0.62, 1 + beach, e));
  if (ch < 2) h += (-POOL.depth - h) * (1 - smoothstep(-4.5, 2, ch));
  // The island: a flat top with sandy sides.
  const r = lagoonR(x, z);
  if (r < 20) h = Math.max(h, 0.9 - (0.9 + POOL.depth) * smoothstep(LAGOON.top, 20, r));
  for (const s of slides) {
    const pd = pathDist(x, z, s.pts);
    if (pd.d > s.hw + 3) continue;
    // Troughs start level with the tee deck, are cut into the hill, and run out over the pool's edge.
    const k = smoothstep(0, 10, pd.along) * (1 - smoothstep(s.len - 12, s.len, pd.along));
    const u = pd.d / s.hw;
    h += k * (u < 1 ? -s.cut * (1 - u * u) + LIP * u * u : LIP * (1 - smoothstep(1, 1 + 3 / s.hw, u)));
    if (s === speed && z > KICK.z0 && z < KICK.z1 + 2) h += KICK.h * smoothstep(KICK.z0, KICK.z1, z) * (1 - smoothstep(KICK.z1, KICK.z1 + 2, z)) * (1 - smoothstep(s.hw, s.hw + 3, pd.d));
  }
  const rim = edge(x, z);
  if (rim < 26) h += 12 * (1 - smoothstep(0, 26, rim)) + fbm(x / 16, z / 16, 55) * 0.8 * smoothstep(26, 14, rim);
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
  const r = lagoonR(x, z);
  if (r < LAGOON.top + 0.5) return SURF.GREEN;
  if (Math.abs(x) < 16 && z > -16 && z < 8) return SURF.TEE;
  if (padDist(x, z) < 1 && z > 137) return SURF.MAT;
  if (r < 17) return SURF.SAND;
  if (poolE(x, z) < 1 || channel(x, z) < 0) return SURF.ROCK;
  if (slideAt(x, z)) return SURF.ICE;
  if (channel(x, z) < 2.4 || poolE(x, z) < (z > POOL.z ? 1.4 : 1.12)) return SURF.SAND;
  return SURF.ROUGH;
}
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ;

const wet = (x, z) => poolE(x, z) < 1.3 || channel(x, z) < 1.5;
const waterAt = (x, z) => (wet(x, z) && heightAt(x, z) < POOL.level ? POOL.level : null);
const shore = (x, z) => Math.min(poolDist(x, z), channel(x, z));
const waters = [{
  level: POOL.level, dist: (x, z) => (waterAt(x, z) !== null ? -1 : Math.max(0.6, shore(x, z) + 1.5)),
  box: { minX: -46, maxX: LAGOON.x + LAGOON.r + 6, minZ: 60, maxZ: 178 },
}];

/** Running water in the slides, the pool's current, the lazy river and the whirlpool round the island. */
function ballPush(x, z) {
  const on = slideAt(x, z);
  if (on) {
    const a = pointAlong(on.s.pts, Math.max(0, on.along - 1)), b = pointAlong(on.s.pts, on.along + 1);
    const l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    return { x: (b.x - a.x) / l, z: (b.z - a.z) / l, a: on.s.a, max: on.s.max };
  }
  if (poolE(x, z) < 1 && z < POOL.z + POOL.rz * 0.8) {
    // Ease towards the middle of the beach as well as across.
    const dx = -x, dz = PAD.z0 - z, l = Math.hypot(dx, dz);
    return { x: dx / l, z: dz / l, a: 11, max: 6 };
  }
  const r = lagoonR(x, z);
  if (r < LAGOON.r && r > LAGOON.shore - 2) {
    // Round the island, and in towards it.
    const ux = (x - LAGOON.x) / r, uz = (z - LAGOON.z) / r;
    return { x: uz * 0.86 - ux * 0.51, z: -ux * 0.86 - uz * 0.51, a: 11, max: 6 };
  }
  if (x > PAD.x1 && riverDist(x, z) < 0) {
    const p = alongPath(x, z, river), pull = Math.min(0.5, p.d * 0.1), l = Math.hypot(1, pull);
    const cx = (p.x - x) / (p.d || 1), cz = (p.z - z) / (p.d || 1);
    return { x: (p.tx + cx * pull) / l, z: (p.tz + cz * pull) / l, a: 15, max: 9 };
  }
  return null;
}

// ------------------------------------------------------------------ the splash pad's walls and the Black Hole
const decks = contourWalls({
  out: padDist, bounds, heightAt: () => 1, h: 2, step: 2.4,
  skip: (x, z) => z < 142 || (x > PAD.x1 - 1 && z > PAD.river.z0 && z < PAD.river.z1),
  style: () => ({ kind: 'padwall', slick: true, bounce: 0.7 }),
});
const TUBE = { x: PAD.x0 + 1.6, z: 173, r: 2.8 };
const portals = [{ x: TUBE.x, y: 1, z: TUBE.z, yaw: -Math.PI / 2, r: TUBE.r, kind: 'blackhole', to: { x: 103, y: heightAt(103, 156), z: 156, yaw: Math.atan2(LAGOON.x - 103, LAGOON.z - 156) } }];

// ------------------------------------------------------------------ fountains, towers and things that move
const posts = [[-16, 116], [3, 126], [20, 114]].map(([x, z]) => ({ kind: 'mushroom', x, z, y: -POOL.depth - 0.5, r: 0.9, h: 8 }));
for (const [x, z] of [[-9, 168], [8, 155]]) posts.push({ kind: 'umbrella', x, z, y: 1, r: 0.7, h: 7 });
for (const a of [0.3, 2.4, 4.5]) posts.push({ kind: 'tower', x: LAGOON.x + Math.cos(a) * 9, z: LAGOON.z + Math.sin(a) * 9, y: 0.6, r: 1.6, h: 4 });
const Y = { x: 0, y: 1, z: 0 };
const float = (kind, x, z, slide, T, offset, hx, hz = 1.4) => ({ id: 'float', kind, x: x - slide.x / 2, y: 0.9, z: z - slide.z / 2, axis: Y, slide, period: T, offset, boxes: [{ x: 0, y: 0, z: 0, hx, hy: 1.6, hz }] });
const at = (d) => alongPath(...Object.values(pointAlong(river, d)), river);
const gate = at(RIVER.len * 0.42), bird = at(RIVER.len * 0.74);
const movers = [
  float('croc', 0, 111, { x: 30, y: 0, z: 0 }, 9, 0, 3.2), float('duck', 0, 133, { x: 18, y: 0, z: 0 }, 9, 0.35, 1.8),
  float('flamingo', bird.x, bird.z, { x: -bird.tz * 8, y: 0, z: bird.tx * 8 }, 6, 0, 1.7, 1.7),
  // A turnstile that turns with the river: three arms, one always on its way out of the road.
  { id: 'turnstile', x: gate.x + gate.tz * 5.5, y: 0.7, z: gate.z - gate.tx * 5.5, axis: Y, spin: -0.8, boxes: [0, 1, 2].map((k) => { const a = (k * Math.PI * 2) / 3; return { x: Math.cos(a) * 4, y: 0, z: -Math.sin(a) * 4, hx: 4, hy: 0.9, hz: 0.35, q: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) } }; }) },
];
// Jets that shoot up out of the splash pad in turn.
const JETS = [[-10, 157], [-1, 163], [-3, 173], [8, 166], [6, 175]];
JETS.forEach(([x, z], i) => movers.push({ id: 'jet', x, y: -1.4, z, axis: Y, slide: { x: 0, y: 4.2, z: 0 }, period: 4, offset: i / JETS.length, boxes: [{ x: 0, y: 0, z: 0, hx: 0.95, hy: 2.1, hz: 0.95 }] }));

const rng = mulberry32(555), props = [];
const free = (x, z) => slides.every((s) => pathDist(x, z, s.pts).d > 9) && poolE(x, z) > 1.5 && padDist(x, z) > 5 && channel(x, z) > 5 && lagoonR(x, z) > LAGOON.r + 4 && Math.hypot(x - 103, z - 156) > 8 && !(Math.abs(x) < 20 && z < 14 && z > -20);
for (let i = 0; i < 2400 && props.length < 150; i++) {
  const x = bounds.minX + rng() * (bounds.maxX - bounds.minX), z = bounds.minZ + rng() * (bounds.maxZ - bounds.minZ);
  if (edge(x, z) < 3 || !free(x, z) || props.some((p) => Math.hypot(p.x - x, p.z - z) < 7)) continue;
  props.push({ kind: rng() < 0.75 ? 'palm' : 'bush', x, z, y: heightAt(x, z), s: 0.9 + rng() * 0.5, rot: rng() * 6.28, v: Math.floor(rng() * 1000) });
}

const path = [[0, -12], [0, 6], ...speed.pts, [6, 130], [0, 150], [3, 163], ...river.slice(1), [hole.x, hole.z - 1]];
const start = [[0, -12], [9, 10], [15, 26], [15, 96], [2, 140], [3, 163], [28, 166]];
const lazy = [[28, 166], [48, 165], [73, 142], [66, 118], [67, 90], [88, 77], [108, 85], [118, 106], [hole.x, hole.z]];
const twist = [[-9, 10], [-12, 20], [-26, 32], [-26, 46], [-13, 58], [-13, 70], [-21, 84], [-19, 104], [0, 140]];
const look = {
  sky: ['#1f8fe8', '#a8ecff', '#fff6d8'], fog: ['#d0f2fa', 260, 860], sun: '#fff6dc', sunDir: [0.4, 0.86, -0.3], hemi: ['#effcff', '#7ac0c0', 1.1], sunI: 2.1,
  cliff: '#c9b48a', clouds: { n: 14, y: [80, 130], color: '#ffffff' },
  surf: { [SURF.ROUGH]: '#63bf55', [SURF.GREEN]: '#8fe36a', [SURF.TEE]: '#ff9a5c', [SURF.ICE]: '#3fc4f0', [SURF.MAT]: '#ffb86b', [SURF.SAND]: '#f8e3a6', [SURF.ROCK]: '#7fdcec' },
  flag: '#ff5a4f',
  swatch: 'linear-gradient(#a8ecff 35%, #63bf55 35% 55%, #3fc4f0 55% 80%, #f8e3a6 80%)',
};

export default {
  id: 'waterpark', name: 'Water Park', par: 7, theme: 'waterpark', music: 'green', decor: 'waterpark', look,
  describe: 'Pick a slide, float the pool, time the jets, then drift round the lazy river or find the Black Hole. The green is an island.',
  length: Math.round(polyLen(path) - 12), bounds, cell: 2, loft: 0.35,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, cupLift: 0.12, killY: -30, ...DRY,
  waters, waterAt, inWater: (x, z) => waterAt(x, z) !== null,
  path, aimAt: routeAim(hole, [start, lazy, twist]), cartPath: [[9, 10], ...speed.pts.slice(1), [10, 118], [0, 140], [3, 156], [12, 164], ...river.slice(1), [135, 124], [hole.x, hole.z]],
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, ballPush,
  props, decks, posts, movers, portals, pool: POOL, slides, poolE, river, riverW: RIVER, lagoon: LAGOON, pad: PAD, padDist, tube: TUBE, jets: JETS, channel, gate, wet,
};
