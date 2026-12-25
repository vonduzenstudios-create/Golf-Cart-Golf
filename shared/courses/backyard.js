// Backyard: a golden afternoon on the lawn. A garden hose marks out the course. Beat the sprinkler, cross the plank over
// the paddling pool or go round it with the tortoise, slip past the robot mower, then pick a mole hole: one is a
// shortcut, one goes nowhere much and one sends you back. Climb the rockery to the decking and choose between the
// slide and the vegetable patch on the way down to the picnic.
import { SURF, DT } from '../constants.js';
import { fbm, smoothstep, mulberry32 } from '../math.js';
import { polyLen, rectDist, solidsKit, pools, rect, disc, lanesDist, strips, cupDish } from './household.js';

const tee = { x: 0, z: 0 }, hole = { x: 152, z: 18 };
const YARD = { x0: -56, x1: 196, z0: -44, z1: 222 };
const kit = solidsKit();

const RING = { x: 0, z: 110, r: 40 }; // the lawn round the paddling pool
const POOL = { x: 0, z: 110, r: 19, depth: 4.5, bank: 7, level: -1.1 };
const PLANK = { hw: 4.5, z0: 88, z1: 132, lift: 1.3 };
const DECK = { x0: 60, x1: 108, z0: 90, z1: 132, h: 8 };
const RAMP = { x0: 72, x1: 98, z0: 132, z1: 174 };
const STEPS = { x0: 74, x1: 96, z0: 58, z1: 90 };
const SLIDE = { x0: 108, x1: 144, z0: 104, z1: 118 };
const VEG = { x0: 58, x1: 114, z0: 0, z1: 60 };
const BLANKET = { x: hole.x, z: 20, r: 25 };
const lanes = [
  rect(-13, 13, -20, 82), disc(RING.x, RING.z, RING.r), rect(-13, 13, 140, 201), rect(-13, 98, 175, 201), rect(RAMP.x0, RAMP.x1, 130, 201), rect(DECK.x0, DECK.x1, DECK.z0, DECK.z1),
  rect(STEPS.x0, STEPS.x1, 56, 92), rect(SLIDE.x0 - 2, SLIDE.x1 + 2, SLIDE.z0, SLIDE.z1), rect(144, 170, 34, 126), rect(VEG.x0, VEG.x1, VEG.z0, VEG.z1), rect(112, 134, 2, 26), disc(BLANKET.x, BLANKET.z, BLANKET.r),
];
const laneDist = lanesDist(lanes);

const poolDist = (x, z) => Math.hypot(x - POOL.x, z - POOL.z) - POOL.r;
const onPlank = (x, z) => Math.abs(x) < PLANK.hw && z > PLANK.z0 && z < PLANK.z1;
const waters = [{
  box: { minX: POOL.x - POOL.r - 2, maxX: POOL.x + POOL.r + 2, minZ: POOL.z - POOL.r - 2, maxZ: POOL.z + POOL.r + 2 }, level: POOL.level,
  dist: (x, z) => poolDist(x, z) + (-POOL.level / POOL.depth) * POOL.bank,
}];
const molehills = [[146.5, 60, 1.5], [152, 42, 1.4], [127, 5, 1.1]].map(([x, z, h]) => ({ x, z, h, r: 4.6 }));
const SAND = { x0: 158, x1: 170, z0: 66, z1: 96 };

// Raised ground: each piece has its own slope and falls away in a grassy bank outside its edges.
const raised = [
  [DECK, () => DECK.h],
  [RAMP, (x, z) => DECK.h * smoothstep(RAMP.z1 + 4, RAMP.z0 - 4, z)],
  [STEPS, (x, z) => DECK.h * ((z - STEPS.z0) / (STEPS.z1 - STEPS.z0))],
  [SLIDE, (x) => { const t = (x - SLIDE.x0) / (SLIDE.x1 - SLIDE.x0); return DECK.h * (1 - t) * (1 - 0.35 * t); }],
];
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
function heightAt(x, z) {
  if (onPlank(x, z)) return PLANK.lift * smoothstep(PLANK.z0, PLANK.z0 + 12, z) * (1 - smoothstep(PLANK.z1 - 12, PLANK.z1, z));
  const pd = poolDist(x, z);
  if (pd < 0) return -POOL.depth * Math.min(1, -pd / POOL.bank);
  let y = 0;
  for (const [r, h] of raised) y = Math.max(y, h(cl(x, r.x0, r.x1), cl(z, r.z0, r.z1)) - 1.1 * Math.max(0, rectDist(x, z, r.x0, r.x1, r.z0, r.z1) - 1.6));
  for (const m of molehills) { const k = Math.max(0, 1 - ((x - m.x) ** 2 + (z - m.z) ** 2) / (m.r * m.r)); y += m.h * k * k * (3 - 2 * k); }
  const out = laneDist(x, z);
  if (out > 0) y += (fbm(x / 26, z / 26, 77) * 2.4 + 0.8) * smoothstep(3, 16, out);
  return y + cupDish(hole, x, z, 0.5, 13);
}
function surfaceAt(x, z) {
  if (onPlank(x, z)) return SURF.BRIDGE;
  if (poolDist(x, z) < 0) return SURF.ROCK;
  if (molehills.some((m) => Math.hypot(x - m.x, z - m.z) < m.r)) return SURF.PATH;
  if (Math.hypot(x - BLANKET.x, z - BLANKET.z) < BLANKET.r) return SURF.GREEN;
  if (rectDist(x, z, SAND.x0, SAND.x1, SAND.z0, SAND.z1) < 0) return SURF.SAND;
  if (rectDist(x, z, DECK.x0, DECK.x1, DECK.z0, DECK.z1) < 0) return SURF.BRIDGE;
  if (rectDist(x, z, SLIDE.x0, SLIDE.x1, SLIDE.z0, SLIDE.z1) < 0) return SURF.ICE;
  if (rectDist(x, z, VEG.x0, VEG.x1, VEG.z0, VEG.z1) < 0) return SURF.PATH;
  if (rectDist(x, z, STEPS.x0, STEPS.x1, STEPS.z0, STEPS.z1) < 0) return SURF.SNOW; // pale paving, a touch quicker than grass
  if (Math.abs(x) < 12 && z > -16 && z < 6) return SURF.TEE;
  return laneDist(x, z) < 1 ? SURF.FAIRWAY : SURF.ROUGH;
}
const maskAt = (x, z) => x > YARD.x0 && x < YARD.x1 && z > YARD.z0 && z < YARD.z1;

// ------------------------------------------------------------------ colliders
// The fence.
kit.box(YARD.x0 - 3, YARD.x0, -4, 40, YARD.z0 - 3, YARD.z1 + 3, 'room');
kit.box(YARD.x1, YARD.x1 + 3, -4, 40, YARD.z0 - 3, YARD.z1 + 3, 'room');
kit.box(YARD.x0 - 3, YARD.x1 + 3, -4, 40, YARD.z0 - 3, YARD.z0, 'room');
kit.box(YARD.x0 - 3, YARD.x1 + 3, -4, 40, YARD.z1, YARD.z1 + 3, 'room');

// The garden hose round the lawn, sleepers up the rockery, rails on the decking, planks round the vegetables.
const GATES = [[13, 24], [-13, 160], [30, 175], [58, 30], [144, 80]];
const near = (r, x, z, p = 1) => rectDist(x, z, r.x0, r.x1, r.z0, r.z1) < p;
kit.rails(lanes, {
  heightAt, open: (x, z) => GATES.some(([gx, gz]) => Math.hypot(x - gx, z - gz) < 1.4),
  style: (x, z, e) => {
    const ix = x - e.nx * 0.5, iz = z - e.nz * 0.5;
    if (near(SLIDE, ix, iz, 0) && x > SLIDE.x0) return { kind: 'slide', h: 2.6, t: 0.9 };
    if (near(DECK, ix, iz, 0)) return { kind: 'deckrail', h: 2.8, t: 1 };
    if (near(STEPS, ix, iz, 0) || (near(RAMP, ix, iz, 0))) return { kind: 'sleeper', h: 2.4, t: 1.6 };
    if (near(VEG, ix, iz, 0)) return { kind: 'plank', h: 2.4, t: 1 };
    return { kind: 'hose', h: 2.4, t: 2 };
  },
});

// 1. The sprinkler: two jets turning at a steady rate. The angle is a pure function of the tick, like course.movers,
// so the server, the predicting clients and the drawn water agree.
const SPRINKLER = { x: 0, z: 40, r: 22, spin: 0.75, jets: 2, half: 0.2 };
const sprinklerAngle = (tick) => SPRINKLER.spin * tick * DT;
kit.cyl(SPRINKLER.x, SPRINKLER.z, 1.3, 3.2);

// 2. The pool. Gnomes stand round the lawn and a tortoise plods round it for ever.
const gnomes = [[200, 24.5], [165, 36.5], [235, 36.5], [-20, 24.5], [15, 36.5], [-55, 36.5], [60, 24.5]].map(([deg, r], v) => ({ x: RING.x + Math.cos((deg * Math.PI) / 180) * r, z: RING.z + Math.sin((deg * Math.PI) / 180) * r, v: v % 4, y: 0, r: 1.9 }));
for (const g of gnomes) kit.cyl(g.x, g.z, g.r, 5.5, { bounce: 0.95 });
const TORTOISE = { r: 30.5 };

// 3. The mower, then a corner board into the mole field.
kit.bank(-13.7, 179.3, 8, 201.7, { kind: 'plankbank' });
// 4. A turf wall with three mole holes. Each hole is a teleporter: `to` is where its tunnel comes up.
const MOLES = { x0: 39, x1: 50, h: 6.5, r: 3.1 };
const holes = [
  { z: 180, to: { x: 92, z: 126, y: DECK.h, yaw: Math.PI }, sign: 'up' },
  { z: 188, to: { x: 52.5, z: 188, y: 0, yaw: Math.PI / 2 }, sign: 'on' },
  { z: 196, to: { x: 0, z: 149, y: 0, yaw: 0 }, sign: 'back' },
];
const portals = holes.map((h) => ({ x: MOLES.x0 + 1.4, z: h.z, y: 0, yaw: Math.PI / 2, r: MOLES.r, to: h.to }));
{
  let z = 175;
  for (const h of holes) { kit.box(MOLES.x0, MOLES.x1, 0, MOLES.h, z, h.z - MOLES.r - 0.3, 'mound', { slick: true, bounce: 0.6 }); z = h.z + MOLES.r + 0.3; }
  kit.box(MOLES.x0, MOLES.x1, 0, MOLES.h, z, 201, 'mound', { slick: true, bounce: 0.6 });
  kit.box(MOLES.x0 + 4, MOLES.x1, 0, MOLES.h, 175, 201, 'mound');
}
const potInPlay = { x: 30, z: 182.5, r: 3, h: 5.4 };
kit.cyl(potInPlay.x, potInPlay.z, potInPlay.r, potInPlay.h, { bounce: 0.6 });
kit.bank(77, 201.7, 98.7, 180, { kind: 'plankbank' });

// 5. The rockery climb: boulders in the way up.
const boulders = [[79, 164, 2.6], [91, 154, 2.8], [80, 145, 2.4]].map(([x, z, r]) => ({ x, z, r, y: heightAt(x, z) }));
for (const b of boulders) kit.ball(b.x, b.y + b.r * 0.55, b.z, b.r, { bounce: 0.6 });

// 6. The decking. A planter hides the top of the slide and the barbecue stands over the steps.
const planter = { x: 97, z: 111, r: 3.2 }, bbq = { x: 85, z: 99, r: 3.4 }, chair = { x: 67, z: 98, r: 4 };
kit.cyl(planter.x, planter.z, planter.r, 5, { y: DECK.h, bounce: 0.6 });
kit.cyl(bbq.x, bbq.z, bbq.r, 10, { y: DECK.h, bounce: 0.6 });
kit.cyl(chair.x, chair.z, chair.r, 5, { y: DECK.h, bounce: 0.5 });

// 7a. Below the slide: a plank turns the ball past the sandpit.
kit.bank(148, 126.7, 170.7, 104, { kind: 'plankbank' });
const castle = { x: 163, z: 80, r: 3.6 };
kit.cyl(castle.x, castle.z, castle.r, 6, { bounce: 0.2 });
// 7b. The vegetable patch: two rows to weave through, with a plank in every corner so one good shot can do it all.
const rows = [{ x0: VEG.x0, x1: 97, z: 43.5, crop: 'carrot' }, { x0: 75, x1: VEG.x1, z: 26, crop: 'cabbage' }];
for (const r of rows) kit.box(r.x0, r.x1, 0, 4.5, r.z - 1.3, r.z + 1.3, 'row', { slick: true, bounce: 0.6 });
kit.bank(74, 56, 86, 44, { kind: 'plankbank' });
kit.bank(100, 60.7, 114.7, 46, { kind: 'plankbank' });
kit.bank(100, 27, 114.7, 41.7, { kind: 'plankbank' });
kit.bank(57.3, 27.3, 71, 41, { kind: 'plankbank' });
kit.bank(57.3, 14, 72, -0.7, { kind: 'plankbank' });

// 8. The picnic.
const picnic = { basket: { x: 164, z: 4, yaw: 0.6, hx: 5, hy: 3.4, hz: 3.4 }, glass: { x: 143, z: 3, r: 2.2, h: 7 }, cake: { x: 168, z: 26, r: 3.2, h: 3.4 } };
kit.decks.push({ x: picnic.basket.x, y: picnic.basket.hy, z: picnic.basket.z, yaw: picnic.basket.yaw, pitch: 0, hx: picnic.basket.hx, hy: picnic.basket.hy, hz: picnic.basket.hz, kind: 'basket', slick: true, bounce: 0.6 });
kit.cyl(picnic.glass.x, picnic.glass.z, picnic.glass.r, picnic.glass.h, { bounce: 0.7 });
kit.cyl(picnic.cake.x, picnic.cake.z, picnic.cake.r, picnic.cake.h, { bounce: 0.3 });

// ------------------------------------------------------------------ moving parts
const movers = [
  { id: 'tortoise', x: RING.x, y: 0, z: RING.z, axis: { x: 0, y: 1, z: 0 }, spin: -0.2, phase: 0.6, boxes: [{ x: TORTOISE.r, y: 1.9, z: 0, hx: 2.6, hy: 1.9, hz: 3.4 }] },
  { id: 'mower', x: -8, y: 0, z: 165, slide: { x: 16, y: 0, z: 0 }, period: 6, offset: 0.45, boxes: [{ x: 0, y: 1.9, z: 0, hx: 4.2, hy: 1.7, hz: 4.6 }] },
  // Ants in single file, carrying off the picnic.
  { id: 'ants', x: 124, y: 0, z: 5, slide: { x: 0, y: 0, z: 17 }, period: 7, offset: 0, boxes: [-4.4, 0, 4.4].map((z) => ({ x: 0, y: 1.3, z, hx: 1.1, hy: 1.2, hz: 1.7 })) },
];

const runs = [
  { x0: SLIDE.x0 - 1, x1: SLIDE.x1, z0: SLIDE.z0, z1: SLIDE.z1, x: 1, z: 0, a: 26, max: 24, kind: 'slide' },
];
const push = strips(runs);
function ballPush(x, z, tick = 0) {
  const dx = x - SPRINKLER.x, dz = z - SPRINKLER.z, r = Math.hypot(dx, dz);
  if (r > SPRINKLER.r || r < 1.5 || laneDist(x, z) > 0) return push(x, z);
  const step = (Math.PI * 2) / SPRINKLER.jets;
  let d = (Math.atan2(dz, dx) - sprinklerAngle(tick)) % step;
  if (d < 0) d += step;
  if (d > step / 2) d -= step;
  if (Math.abs(d) > SPRINKLER.half) return null;
  // Out along the jet, and a little round with it.
  const ux = dx / r, uz = dz / r;
  return { x: ux * 0.9 - uz * 0.44, z: uz * 0.9 + ux * 0.44, a: 75, max: 20 };
}

// ------------------------------------------------------------------ garden dressing
const pots = [[-24, 30, 4.4], [-30, 176, 5], [40, 150, 4.6], [34, 60, 4.2], [120, 150, 5], [128, 60, 4.4]].map(([x, z, r]) => ({ x, z, r, y: heightAt(x, z) }));
for (const p of pots) kit.cyl(p.x, p.z, p.r, p.r * 1.7, { y: p.y - 0.5 });
const ladybird = { x: 26, z: 14, r: 3, y: heightAt(26, 14) };
kit.ball(ladybird.x, ladybird.y + 1, ladybird.z, ladybird.r);
const shed = { x: 158, z: 190, hx: 22, hz: 16, h: 40 };
kit.box(shed.x - shed.hx, shed.x + shed.hx, -4, shed.h, shed.z - shed.hz, shed.z + shed.hz);
const can = { x: 34, z: 34, r: 6 };
kit.cyl(can.x, can.z, can.r, 12, { y: heightAt(can.x, can.z) - 0.5 });
const rng = mulberry32(909), props = [];
function scatter(kind, n, s0, s1, min, pad) {
  let placed = 0;
  for (let i = 0; i < n * 40 && placed < n; i++) {
    const x = YARD.x0 + 4 + rng() * (YARD.x1 - YARD.x0 - 8), z = YARD.z0 + 4 + rng() * (YARD.z1 - YARD.z0 - 8);
    if (laneDist(x, z) < min || props.some((p) => Math.hypot(p.x - x, p.z - z) < pad) || rectDist(x, z, shed.x - shed.hx, shed.x + shed.hx, shed.z - shed.hz, shed.z + shed.hz) < 4) continue;
    if ([...pots, ladybird, can].some((p) => Math.hypot(p.x - x, p.z - z) < p.r + 3)) continue;
    props.push({ kind, x, z, y: heightAt(x, z) - 0.1, s: s0 + rng() * (s1 - s0), rot: rng() * 6.28, v: Math.floor(rng() * 1000) });
    placed++;
  }
}
scatter('bush', 24, 3, 5, 13, 9);
scatter('rock', 26, 1.4, 2.8, 4.5, 6);
scatter('flowers', 76, 3, 5, 4, 4);
scatter('plant', 44, 2.6, 4.4, 4, 4);
scatter('grass', 210, 2, 4, 2.8, 2);

const path = [[0, 0], [0, 76], [-22, 88], [-30, 110], [-22, 132], [0, 146], [0, 180], [10, 188], [80, 188], [87, 176], [87, 112], [92, 98], [88, 90], [88, 54], [106, 50], [106, 34], [66, 34], [66, 14], [80, 9], [130, 13], [152, 18]];
const cartPath = [[0, 0], [0, 24], [-7, 32], [-7, 48], [0, 60], [0, 76], [-14, 84], [-29, 102], [-29, 118], [-14, 137], [0, 144], [0, 178], [10, 187], [36, 188], [56, 188], [78, 188], [87, 180], [85, 160], [86, 140], [90, 124], [90, 106], [92, 98], [92, 90], [90, 62], [96, 53], [106, 48], [105, 38], [94, 34], [74, 34], [66, 28], [66, 16], [80, 9], [112, 11], [130, 14], [146, 17]];

export default {
  id: 'backyard', name: 'Backyard', par: 7, theme: 'household', music: 'green', decor: 'backyard', loft: 0.25, aimNear: 40, aimAhead: 34,
  describe: 'Ant-sized golf right round the garden. Dodge the sprinkler, tortoise and mower, trust the right mole hole, then slide or weave down to the picnic.',
  look: {
    sky: ['#4a8fe0', '#ffd9a0', '#fff0c8'], fog: ['#ffe2b4', 280, 1000], sun: '#ffd48a', sunDir: [-0.6, 0.5, 0.35], hemi: ['#fff0d0', '#6f9a45', 1.05], sunI: 2.3,
    cliff: '#7d6a4a', clouds: { n: 12, y: [80, 130], color: '#fff1dc' }, sea: true, flag: '#ff4b3e',
    surf: { [SURF.ROUGH]: '#5a9a3c', [SURF.FAIRWAY]: '#86c94e', [SURF.TEE]: '#9adb5c', [SURF.GREEN]: '#e8433a', [SURF.PATH]: '#8a6238', [SURF.ROCK]: '#5cc4ea', [SURF.SAND]: '#f0d79a', [SURF.BRIDGE]: '#c08a54', [SURF.ICE]: '#ffc42e', [SURF.SNOW]: '#cfc7b6' },
    // The picnic blanket's checks, the pool's printed floor, deck boards, paving and dug earth.
    tint(x, z, s) {
      if (s === SURF.GREEN) { const a = Math.floor(x / 4) & 1, b = Math.floor(z / 4) & 1; return a && b ? '#e23b34' : a || b ? '#f59a90' : '#fff6ee'; }
      if (s === SURF.ROCK) return (Math.floor(x / 4) + Math.floor(z / 4)) % 2 ? '#7fd6f2' : '#58bfe6';
      if (s === SURF.BRIDGE) return Math.abs(x) < 10 ? '#d9a062' : ['#c08a54', '#b17c48', '#cb965f'][((Math.floor(z / 2) % 3) + 3) % 3];
      if (s === SURF.SNOW) return (Math.floor(x / 6) + Math.floor(z / 4)) % 2 ? '#d6cfbf' : '#bfb6a4';
      if (s === SURF.PATH) return Math.floor(z / 2) & 1 ? '#7d5733' : '#8f673c';
      if (s === SURF.ICE) return '#ffc42e';
      return null;
    },
    swatch: 'linear-gradient(#ffd9a0 42%, #b98a55 42% 55%, #86c94e 55% 82%, #e8433a 82%)',
  },
  length: Math.round(polyLen(path)), bounds: { minX: YARD.x0 - 2, maxX: YARD.x1 + 2, minZ: YARD.z0 - 2, maxZ: YARD.z1 + 2 }, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, killY: -30, path, cartPath,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, outOfPlay: (x, z) => laneDist(x, z) > 2, ...pools(waters), props, decks: kit.decks, solids: kit.solids, movers, portals, ballPush,
  // For the decor module.
  yard: YARD, ring: RING, pool: POOL, plank: PLANK, gnomes, tortoise: TORTOISE, sprinkler: SPRINKLER, sprinklerAngle, moles: { ...MOLES, holes }, potInPlay, boulders, deck: DECK, steps: STEPS, slide: SLIDE, planter, bbq, chair,
  sand: SAND, castle, veg: VEG, rows, blanket: BLANKET, picnic, pots, ladybird, shed, can, molehills, laneDist,
};
