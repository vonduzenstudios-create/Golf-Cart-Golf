// Royal Garden: a summer party behind the castle. Putt through the croquet hoops on the lawn, where each hoop speeds a
// ball on and the flower beds beside it slow one down. Then the hedge maze: the turnstile in the middle is the quick way
// if you time it, the long way round to the right always works, and a sliding topiary guards a secret rose arch in the
// dead end on the left. After that come the fountain's island, the peacocks on the terrace, and a hedge that turns
// round the cup.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { smoothstep, mulberry32, lerp, qFromAxisAngle } from '../math.js';
import { collector, cupDish, rectDist } from './adventure-kit.js';
import { R, inRect, ground, stronghold } from './stronghold.js';

const tee = { x: 0, z: 0 };
const hole = { x: -22, z: 173 };
const LAWN = R(-13, 13, -21, 79);
const MAZE = R(-41, 41, 83, 147);
const COURT = R(45, 111, 107, 157);
const WALK = R(5, 111, 161, 185);
const ROTUNDA = R(-45, 1, 149, 197);

// The fountain pool: an island in the middle with a causeway in and another one out, not in line with each other.
const POOL = { x0: 57, x1: 99, bed: -4, level: -1.6, isle: { x: 78, z: 131, r: 12.5 }, in: R(55, 78, 131, 141), out: R(78, 101, 117, 127) };
const offLand = (x, z) => Math.max(0, Math.min(x - POOL.x0, POOL.x1 - x, Math.hypot(x - POOL.isle.x, z - POOL.isle.z) - POOL.isle.r, rectDist(x, z, POOL.in), rectDist(x, z, POOL.out)));
// The near bank is a long gentle slope, so the current can roll a ball back up it.
const poolY = (x, z) => POOL.bed * Math.min(smoothstep(0, 5, offLand(x, z)), smoothstep(POOL.x0, POOL.x0 + 15, x));
const wetDist = (x, z) => (inRect(x, z, COURT) ? (poolY(x, z) - POOL.level) * 1.4 : 3);

const TERRACE = { y: 3, x0: 35, x1: 75, run: 12 };
const terraceY = (x) => TERRACE.y * smoothstep(TERRACE.x0 - TERRACE.run, TERRACE.x0, x) * (1 - smoothstep(TERRACE.x1, TERRACE.x1 + TERRACE.run, x));

const HOOPS = [{ x: -5, z: 24 }, { x: 5, z: 46 }, { x: 0, z: 66 }];
const BEDS = HOOPS.flatMap((h) => [R(-13, h.x - 4, h.z - 4, h.z + 4), R(h.x + 4, 13, h.z - 4, h.z + 4)]);
const g = ground({
  tee, margin: 26,
  rects: [LAWN, R(-9, 9, 79, 83), { ...MAZE }, R(41, 45, 127, 145), { ...COURT, y: poolY }, R(99, 111, 157, 161), { ...WALK, y: terraceY }, R(1, 5, 163, 183), { ...ROTUNDA, y: (x, z) => cupDish(x, z, hole) }],
  surf: (x, z) => (BEDS.some((b) => inRect(x, z, b)) ? SURF.ROUGH : inRect(x, z, COURT) && offLand(x, z) > 0.5 ? SURF.ROCK : inRect(x, z, COURT) ? SURF.PATH : null),
});

// ------------------------------------------------------------------ hedges and stone
const { decks, solids, wall, post, planWalls, bank } = collector();
const walls = planWalls(g.plan, (e) => ({ h: 3.4, t: 2, cap: 0.8, foot: Math.min(e.x0, e.x1) >= 45 && e.z0 < 160 ? 6 : 2, kind: 'hedge' }), { bounce: 0.65 });
for (const [x, z, ix, iz] of [[-41, 83, 1, 1], [-41, 147, 1, -1], [111, 185, -1, -1]]) bank(x, z, ix, iz, 13, 0, 3.4, 'bank', { bounce: 1.15 });
for (const [x, z, ix, iz] of [[-45, 149, 1, 1], [-45, 197, 1, -1], [1, 149, -1, 1], [1, 197, -1, -1]]) bank(x, z, ix, iz, 11, 0, 3.4, 'bank', { bounce: 0.7 });
for (const h of HOOPS) for (const s of [-1, 1]) post(h.x + s * 3.1, h.z, 0.4, 0, 5, 'hoop', { bounce: 0.7 });

const hedge = (x0, z0, x1, z1) => wall(x0, z0, x1, z1, 'mazehedge', { h: 3.4, t: 1.6, bounce: 0.65 });
hedge(-14, 105, -7.8, 105); hedge(7.8, 105, 14, 105); // either side of the turnstile
hedge(14, 105, 40.2, 105); // the dead end
hedge(-14, 105, -14, 125); hedge(-14, 125, 14, 125);
const STILE = { x: 0, z: 105, arm: 6.4 };
post(STILE.x, STILE.z, 0.7, 0, 5, 'stile');
const FOUNTAIN = { x: 78, z: 128, r: 3 };
post(FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r, 0, 6, 'fountain', { bounce: 0.8 });
const pergola = [[84, 167], [84, 179], [18, 167], [18, 179]];
for (const [x, z] of pergola) post(x, z, 0.8, 0, 7, 'pergola', { bounce: 0.7 });

// The secret arch in the dead end comes out past the fountain.
const portals = [{ x: 38.5, z: 94, y: 0, yaw: Math.PI / 2, r: 2.6, to: { x: 105, z: 143, y: 0, yaw: 0 } }];

// ------------------------------------------------------------------ pushes: hoops, and the pool's current
const PUSH = HOOPS.map((h) => ({ ...R(h.x - 2.6, h.x + 2.6, h.z - 1, h.z + 9), to: { x: 0, z: 1, a: 34, max: 27 } }));
function ballPush(x, z) {
  if (z < 80) return PUSH.find((p) => inRect(x, z, p))?.to || null;
  if (!inRect(x, z, COURT) || offLand(x, z) < 0.4 || x > POOL.x1) return null;
  // Back to the near shore, going round the island on whichever side the ball is.
  if (x < POOL.x0 + 9) return { x: -1, z: 0, a: 26, max: 8 };
  const dx = x - POOL.isle.x, dz = z - POOL.isle.z, r = Math.hypot(dx, dz);
  const side = z > (x < 78 ? 136 : 122) ? 1 : -1;
  return dx > -9 && r < POOL.isle.r + 7 ? { x: -0.6 * Math.abs(dz / r) + (dx / r) * 0.3, z: side * 0.8, a: 16, max: 8 } : { x: -1, z: 0, a: 16, max: 8 };
}

// ------------------------------------------------------------------ moving parts
const Y = { x: 0, y: 1, z: 0 }, turned = (a) => qFromAxisAngle(Y, a);
const RING = { r: 12, n: 18, gaps: [0, 1, 2, 9, 10, 11], spin: 0.3 };
const ringBoxes = Array.from({ length: RING.n }, (_, i) => i).filter((i) => !RING.gaps.includes(i)).map((i) => {
  const a = ((i + 0.5) / RING.n) * Math.PI * 2;
  return { x: Math.sin(a) * RING.r, y: 0, z: Math.cos(a) * RING.r, hx: (Math.PI * RING.r) / RING.n + 0.15, hy: 1.4, hz: 0.75, q: turned(a) };
});
const TAIL = 15;
const movers = [
  { id: 'stile', x: STILE.x, y: 1.8, z: STILE.z, axis: Y, spin: 0.9, boxes: [{ x: 0, y: 0, z: 0, hx: STILE.arm, hy: 1.3, hz: 0.35 }] },
  { id: 'topiary', x: 27, y: 2.4, z: 88.5, slide: { x: 0, y: 0, z: 11 }, period: 5, boxes: [{ x: 0, y: 0, z: 0, hx: 1.7, hy: 2.3, hz: 2 }] },
  // Peacocks on the terrace: each stands at one side and fans its tail right across every few seconds.
  { id: 'peacock', x: 66, y: TERRACE.y + 1.9, z: 162, axis: Y, phase: 0, flick: -1.6, duty: 0.42, period: 7, boxes: [{ x: TAIL / 2 + 1, y: 0, z: 0, hx: TAIL / 2, hy: 1.7, hz: 0.4 }] },
  { id: 'peacock', x: 44, y: TERRACE.y + 1.9, z: 184, axis: Y, phase: 0, flick: 1.6, duty: 0.42, period: 7, offset: 0.5, boxes: [{ x: TAIL / 2 + 1, y: 0, z: 0, hx: TAIL / 2, hy: 1.7, hz: 0.4 }] },
  { id: 'rosering', x: hole.x, y: 1.35, z: hole.z, axis: Y, spin: RING.spin, boxes: ringBoxes },
];

// ------------------------------------------------------------------ planting outside the hedges
const props = [];
const rng = mulberry32(1558), KEEP = { x: -52, z: 60, r: 20 };
for (const [kind, n, pad, s0, s1] of [['tree', 22, 8, 0.8, 1.2], ['birch', 10, 7, 0.8, 1.1], ['bush', 24, 4, 0.8, 1.2], ['flowers', 70, 2, 0.9, 1.3]]) {
  for (let i = 0, placed = 0; i < n * 40 && placed < n; i++) {
    const x = lerp(-70, 136, rng()), z = lerp(-44, 222, rng());
    if (g.plan.dist(x, z) < (kind === 'flowers' ? 4 : 7) || !g.maskAt(x + 3 * Math.sign(x - 20), z) || !g.maskAt(x, z + 3) || !g.maskAt(x, z - 3) || Math.hypot(x - KEEP.x, z - KEEP.z) < KEEP.r || props.some((p) => Math.hypot(p.x - x, p.z - z) < pad)) continue;
    props.push({ kind, x, z, y: 0, s: lerp(s0, s1, rng()), rot: rng() * 6.28, v: Math.floor(rng() * 1000) });
    placed++;
  }
}

const path = [[0, 0], [0, 94], [-27, 94], [-27, 136], [60, 136], [78, 137], [105, 122], [105, 173], [hole.x, hole.z]];
const cartPath = [[4, 14], [5, 28], [-5, 38], [-6, 50], [7, 60], [7, 72], [0, 82], [-8, 94], [-27, 97], [-27, 134], [-10, 137], [40, 136], [66, 137], [78, 138], [88, 131], [92, 122], [105, 122], [105, 158], [103, 173], [80, 173], [34, 173], [6, 173], [-6, 173]];
export default stronghold({
  id: 'royalgarden', name: 'Royal Garden', par: 7, theme: 'royalgarden', music: 'green', decor: 'royalgarden',
  describe: 'Croquet hoops that fling the ball on, a hedge maze with a turnstile and a secret arch, a fountain island, peacocks, and a rose hedge that turns round the cup.',
  look: {
    swatch: 'linear-gradient(#9fdcff 42%, #2f8a45 42% 62%, #ff7fae 62% 68%, #7ed35c 68%)',
    sky: ['#3a94ea', '#bdeaff', '#fff4dc'], fog: ['#d6f0f6', 220, 780], sun: '#fff5d8', sunDir: [0.4, 0.86, -0.32], hemi: ['#eef9ff', '#79ad62', 1.1], sunI: 2.1,
    cliff: '#a08a66', clouds: { n: 16, y: [80, 125], color: '#ffffff' },
    surf: { [SURF.ROUGH]: '#4fa348', [SURF.FAIRWAY]: '#6fc653', [SURF.GREEN]: '#74ca56', [SURF.TEE]: '#8a4fc0', [SURF.PATH]: '#e8d9b8', [SURF.SAND]: '#f1dd9c', [SURF.ROCK]: '#86b8b0' },
    // Mown stripes on the lawn, pale gravel in the maze, tiles by the pool, a checked terrace.
    tint(x, z, s) {
      const chk = (Math.floor(x / 4) + Math.floor(z / 4)) & 1;
      if (s === SURF.PATH) return chk ? '#efe2c6' : '#d9c6a2';
      if (s === SURF.ROUGH && inRect(x, z, LAWN)) return '#7a5236';
      if (s !== SURF.GREEN) return null;
      if (inRect(x, z, MAZE)) return chk ? '#e6d3a8' : '#dcc798';
      if (inRect(x, z, WALK)) return x > TERRACE.x0 - 1 && x < TERRACE.x1 + 1 ? (chk ? '#f3e8f2' : '#c9a6d6') : chk ? '#79cf5a' : '#6dc34f';
      if (inRect(x, z, ROTUNDA)) return Math.hypot(x - hole.x, z - hole.z) < 10.5 ? '#9ae66e' : chk ? '#6fc653' : '#67bb4c';
      return Math.floor(z / 6) & 1 ? '#7fd45f' : '#6cc24e';
    },
    flag: '#c92a6b',
  },
  bounds: { minX: -78, maxX: 144, minZ: -54, maxZ: 230 }, tee, hole, ground: g, path, cartPath,
  aims: [
    [R(-13, 13, -30, 23), -5, 25], [R(-13, 13, 23, 45), 5, 47], [R(-13, 13, 45, 82), 0, 94],
    [R(-14, 14, 82, 105), -30, 94], [R(14, 41, 82, 105), 0, 94], [R(-41, -14, 82, 121), -27, 138], [R(-14, 14, 105, 125), 30, 116], [R(14, 41, 105, 126), 30, 136], [R(-41, 45, 121, 150), 72, 136.5],
    [R(45, 66, 105, 158), 78, 137], [R(66, 92, 126, 146), 97, 122], [R(66, 101, 105, 126), 107, 122], [R(92, 112, 105, 161), 105, 175], [R(3, 112, 160, 186), 0, 173],
  ],
  waters: [{ level: POOL.level, depth: POOL.level - POOL.bed, box: { minX: 56, maxX: 100, minZ: 106, maxZ: 158 }, contains: (x, z) => wetDist(x, z) < 0, dist: wetDist }],
  waterAt: (x, z) => (wetDist(x, z) < 0.4 ? POOL.level : null), inWater: (x, z) => wetDist(x, z) < 1,
  props, decks, solids, movers, portals, ballPush,
  walls, hoops: HOOPS, beds: BEDS, pool: POOL, fountain: FOUNTAIN, pergola, stile: STILE, ring: RING, terrace: TERRACE, tail: TAIL, keep: KEEP, rotunda: ROTUNDA,
});
