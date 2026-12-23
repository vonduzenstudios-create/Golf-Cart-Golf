// Backyard: a golden afternoon on the lawn. A garden hose marks out a dogleg fairway. Time your shot past the turning
// sprinkler, cut the corner over the paddling pool or go round it past the gnomes, then hop the molehills to the
// picnic blanket.
import { SURF, DT } from '../constants.js';
import { fbm, smoothstep, pathDist, pointAlong, mulberry32 } from '../math.js';
import { polyLen, chaikin, solidsKit, pools } from './household.js';

const tee = { x: 0, z: 0 }, hole = { x: 66, z: 146 };
const YARD = { x0: -56, x1: 112, z0: -44, z1: 184 };
const path = chaikin([[0, 0], [0, 58], [8, 80], [48, 92], [66, 112], [66, 146]], 3);
const HW = 13, greenR = 17;
const kit = solidsKit();

const startLine = [[0, -18], ...path]; // the lane starts behind the tee
const laneDist = (x, z) => Math.min(pathDist(x, z, startLine).d - HW, Math.hypot(x - hole.x, z - hole.z) - greenR);

// The paddling pool sits in the crook of the dogleg.
const POOL = { x: 27, z: 63, r: 16, depth: 4.5, bank: 7, level: -1.1 };
const poolDist = (x, z) => Math.hypot(x - POOL.x, z - POOL.z) - POOL.r;
const waters = [{
  box: { minX: POOL.x - POOL.r - 2, maxX: POOL.x + POOL.r + 2, minZ: POOL.z - POOL.r - 2, maxZ: POOL.z + POOL.r + 2 }, level: POOL.level,
  dist: (x, z) => poolDist(x, z) + (-POOL.level / POOL.depth) * POOL.bank,
}];
const inPlay = (x, z) => laneDist(x, z) < 0 || poolDist(x, z) < 0;

const molehills = [[60, 109, 1.7], [71, 118, 1.9], [58, 122, 1.6]].map(([x, z, h]) => ({ x, z, h, r: 4.6 }));

function heightAt(x, z) {
  const pd = poolDist(x, z);
  if (pd < 0) return -POOL.depth * Math.min(1, -pd / POOL.bank);
  let y = 0;
  for (const m of molehills) { const k = Math.max(0, 1 - ((x - m.x) ** 2 + (z - m.z) ** 2) / (m.r * m.r)); y += m.h * k * k * (3 - 2 * k); }
  const out = Math.min(laneDist(x, z), pd);
  if (out > 0) y += fbm(x / 26, z / 26, 77) * 2.6 * smoothstep(3, 16, out);
  return y;
}
function surfaceAt(x, z) {
  if (poolDist(x, z) < 0) return SURF.ROCK;
  if (molehills.some((m) => Math.hypot(x - m.x, z - m.z) < m.r)) return SURF.PATH;
  if (Math.hypot(x - hole.x, z - hole.z) < greenR) return SURF.GREEN;
  if (Math.abs(x) < 12 && z > -16 && z < 6) return SURF.TEE;
  return laneDist(x, z) < 0 ? SURF.FAIRWAY : SURF.ROUGH;
}
const maskAt = (x, z) => x > YARD.x0 && x < YARD.x1 && z > YARD.z0 && z < YARD.z1;

// ------------------------------------------------------------------ colliders
// The fence.
kit.box(YARD.x0 - 3, YARD.x0, -4, 40, YARD.z0 - 3, YARD.z1 + 3, 'room');
kit.box(YARD.x1, YARD.x1 + 3, -4, 40, YARD.z0 - 3, YARD.z1 + 3, 'room');
kit.box(YARD.x0 - 3, YARD.x1 + 3, -4, 40, YARD.z0 - 3, YARD.z0, 'room');
kit.box(YARD.x0 - 3, YARD.x1 + 3, -4, 40, YARD.z1, YARD.z1 + 3, 'room');

// The garden hose: offset both sides of the lane line, closed round the tee and the green. `runs` are the unbroken
// stretches, which the decor draws as tubes.
const HOSE_R = 1.2;
const outline = (() => {
  const L = polyLen(startLine), left = [], right = [];
  for (let a = 0; a <= L; a += 2) {
    const p = pointAlong(startLine, a), q = pointAlong(startLine, Math.min(L, a + 0.5)), r = pointAlong(startLine, Math.max(0, a - 0.5));
    const tl = Math.hypot(q.x - r.x, q.z - r.z), tx = (q.x - r.x) / tl, tz = (q.z - r.z) / tl;
    left.push([p.x + tz * HW, p.z - tx * HW]); right.push([p.x - tz * HW, p.z + tx * HW]);
  }
  const arc = (cx, cz, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; });
  // Anticlockwise from the right of the tee: round behind it, up the left side, round the green and back down the right.
  return [...arc(0, -18, HW, Math.PI, Math.PI * 2, 16), ...left, ...arc(hole.x, hole.z, greenR, -0.75, Math.PI + 0.75, 26), ...right.reverse()]
    .filter(([x, z]) => laneDist(x, z) > -0.35);
})();
const runs = [[]];
for (const p of [...outline, outline[0]]) {
  if (poolDist(p[0], p[1]) < 0.6) { if (runs.at(-1).length) runs.push([]); } else runs.at(-1).push(p);
}
for (const run of runs) for (let i = 1; i < run.length; i++) kit.wall(...run[i - 1], ...run[i], { kind: 'hose', h: HOSE_R * 2, t: HOSE_R * 1.7 });
// The pool's inflated ring, on the side away from the lane.
for (let i = 0; i < 40; i++) {
  const a0 = (i / 40) * Math.PI * 2, a1 = ((i + 1) / 40) * Math.PI * 2, r = POOL.r + 0.9;
  const pt = (a) => [POOL.x + Math.cos(a) * r, POOL.z + Math.sin(a) * r];
  if (laneDist(...pt((a0 + a1) / 2)) < 0) continue;
  kit.wall(...pt(a0), ...pt(a1), { kind: 'ring', h: 2.6, t: 1.8, bounce: 0.8 });
}

// Gnomes guard the long way round the corner. They are springy.
const gnomes = [[1, 74, 0], [12, 90, 1], [26, 84, 2], [38, 98, 3]].map(([x, z, v]) => ({ x, z, v, y: 0, r: 1.9 }));
for (const g of gnomes) kit.cyl(g.x, g.z, g.r, 5.5, { y: g.y, bounce: 0.95 });

// The sprinkler: two jets turning at a steady rate. The angle is a pure function of the tick, like course.movers,
// so the server, the predicting clients and the drawn water agree.
const SPRINKLER = { x: 0, z: 36, r: 22, spin: 0.75, jets: 2, half: 0.2 };
const sprinklerAngle = (tick) => SPRINKLER.spin * tick * DT;
kit.cyl(SPRINKLER.x, SPRINKLER.z, 1.3, 3.2);
function ballPush(x, z, tick = 0) {
  const dx = x - SPRINKLER.x, dz = z - SPRINKLER.z, r = Math.hypot(dx, dz);
  if (r > SPRINKLER.r || r < 1.5 || laneDist(x, z) > 0) return null;
  const step = (Math.PI * 2) / SPRINKLER.jets;
  let d = (Math.atan2(dz, dx) - sprinklerAngle(tick)) % step;
  if (d < 0) d += step;
  if (d > step / 2) d -= step;
  if (Math.abs(d) > SPRINKLER.half) return null;
  // Out along the jet, and a little round with it.
  const ux = dx / r, uz = dz / r, px = ux * 0.9 - uz * 0.44, pz = uz * 0.9 + ux * 0.44;
  return { x: px, z: pz, a: 75, max: 20 };
}

// ------------------------------------------------------------------ garden dressing
const pots = [[-24, 12, 4.4], [-28, 96, 5], [90, 100, 4.6], [34, 24, 4.2], [94, 158, 5]].map(([x, z, r]) => ({ x, z, r, y: heightAt(x, z) }));
for (const p of pots) kit.cyl(p.x, p.z, p.r, p.r * 1.7, { y: p.y - 0.5 });
const basket = { x: 94, z: 138, r: 8, hx: 6, hy: 4, hz: 4.5, y: heightAt(94, 138) };
kit.box(basket.x - 6, basket.x + 6, basket.y - 1, basket.y + 8, basket.z - 4.5, basket.z + 4.5);
const ladybird = { x: 21, z: 14, r: 3, y: heightAt(21, 14) };
kit.ball(ladybird.x, ladybird.y + 1, ladybird.z, ladybird.r);
const rng = mulberry32(909), props = [];
function scatter(kind, n, s0, s1, min, pad) {
  let placed = 0;
  for (let i = 0; i < n * 40 && placed < n; i++) {
    const x = YARD.x0 + 4 + rng() * (YARD.x1 - YARD.x0 - 8), z = YARD.z0 + 4 + rng() * (YARD.z1 - YARD.z0 - 8);
    if (Math.min(laneDist(x, z), poolDist(x, z)) < min || props.some((p) => Math.hypot(p.x - x, p.z - z) < pad)) continue;
    if ([...pots, basket, ladybird].some((p) => Math.hypot(p.x - x, p.z - z) < p.r + 3)) continue;
    props.push({ kind, x, z, y: heightAt(x, z) - 0.1, s: s0 + rng() * (s1 - s0), rot: rng() * 6.28, v: Math.floor(rng() * 1000) });
    placed++;
  }
}
scatter('bush', 16, 3, 5, 14, 9);
scatter('rock', 12, 1.6, 2.8, 5, 7);
scatter('flowers', 46, 3, 5, 4, 4);
scatter('plant', 30, 2.6, 4.4, 4, 4);
scatter('grass', 150, 2, 4, 2.6, 2);

const cartPath = [[0, 0], [0, 18], [-7, 28], [-7, 42], [-5, 60], [-5, 74], [3, 84], [14, 82], [26, 91], [40, 91], [52, 96], [65, 111], [65, 138]];

export default {
  id: 'backyard', name: 'Backyard', par: 3, theme: 'household', music: 'green', decor: 'backyard',
  describe: 'Ant-sized golf on the lawn. Beat the sprinkler, cut the corner over the paddling pool or bounce off the gnomes on the way round.',
  look: {
    sky: ['#4a8fe0', '#ffd9a0', '#fff0c8'], fog: ['#ffe2b4', 220, 820], sun: '#ffd48a', sunDir: [-0.7, 0.42, 0.45], hemi: ['#fff0d0', '#6f9a45', 1.05], sunI: 2.3,
    cliff: '#7d6a4a', clouds: { n: 12, y: [80, 130], color: '#fff1dc' }, sea: true, flag: '#ff4b3e',
    surf: { [SURF.ROUGH]: '#5a9a3c', [SURF.FAIRWAY]: '#86c94e', [SURF.TEE]: '#9adb5c', [SURF.GREEN]: '#e8433a', [SURF.PATH]: '#8a6238', [SURF.ROCK]: '#5cc4ea' },
    // The picnic blanket's checks, and the paddling pool's printed floor.
    tint(x, z, s) {
      if (s === SURF.GREEN) { const a = Math.floor(x / 4) & 1, b = Math.floor(z / 4) & 1; return a && b ? '#e23b34' : a || b ? '#f59a90' : '#fff6ee'; }
      if (s === SURF.ROCK) return (Math.floor(x / 4) + Math.floor(z / 4)) % 2 ? '#7fd6f2' : '#58bfe6';
      return null;
    },
    swatch: 'linear-gradient(#ffd9a0 42%, #b98a55 42% 55%, #86c94e 55% 82%, #e8433a 82%)',
  },
  length: Math.round(polyLen(path)), bounds: { minX: YARD.x0 - 2, maxX: YARD.x1 + 2, minZ: YARD.z0 - 2, maxZ: YARD.z1 + 2 }, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, killY: -30, path, cartPath,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, ...pools(waters), props, decks: kit.decks, solids: kit.solids, ballPush,
  yard: YARD, pool: POOL, hoseRuns: runs, hoseR: HOSE_R, gnomes, sprinkler: SPRINKLER, sprinklerAngle, pots, basket, ladybird, molehills, inPlay,
};
