// Garage: a workshop full of things left switched on. Get past the saw, let two big magnets bend your shot round the
// planks, then solve the sum on the wall to pick a paint tin: one leads straight up to the workbench, one takes the long
// way round past the broom, and one sends you back. On the bench, time the vice, hold your line across the fan's draught
// and find a gap in the turning cog round the cup.
import { SURF, DT } from '../constants.js';
import { polyLen, solidsKit, DRY, rect, disc, lanesDist, strips, blobDist, cupDish } from './household.js';

const tee = { x: 0, z: 0 }, hole = { x: -62, z: -46 };
const ROOM = { x0: -216, x1: 64, z0: -92, z1: 146 };
const BENCH = 12; // height of the workbench
const kit = solidsKit();

const START = { x0: -13, x1: 13, z0: -24, z1: 62 };
const YARD = { x0: -84, x1: 13, z0: 60, z1: 112 }; // where the magnets are
const BACK = { x0: -180, x1: -98, z0: 84, z1: 110 };
const RAMP = { x0: -180, x1: -154, z0: 40, z1: 84 };
const TOP1 = { x0: -180, x1: -154, z0: -60, z1: 40 };
const TOP2 = { x0: -156, x1: -76, z0: -60, z1: -32 };
const COG = { x: hole.x, z: hole.z, r: 14, t: 1.3, h: 4, gap: 0.68, spin: 0.42, floor: 23 };
const R = (r) => rect(r.x0, r.x1, r.z0, r.z1);
const lanes = [R(START), R(YARD), R(BACK), rect(RAMP.x0, RAMP.x1, RAMP.z0 - 2, RAMP.z1 + 2), R(TOP1), R(TOP2), disc(COG.x, COG.z, COG.floor)];
const laneDist = lanesDist(lanes);
const inR = (r, x, z, p = 0) => x > r.x0 - p && x < r.x1 + p && z > r.z0 - p && z < r.z1 + p;

const onBench = (x, z) => inR(TOP1, x, z, 1) || inR(TOP2, x, z, 1) || Math.hypot(x - COG.x, z - COG.z) < COG.floor + 1;
const spills = [
  { kind: 'dust', x: -124, z: 90, r: 6, seed: 1 }, { kind: 'dust', x: -146, z: 104, r: 5.5, seed: 3.4 }, { kind: 'dust', x: -101, z: -54, r: 5, seed: 5 },
  { kind: 'oil', x: 3, z: 52, r: 7, seed: 2 }, { kind: 'oil', x: -36, z: 102, r: 6.5, seed: 4.2 }, { kind: 'oil', x: -68, z: 74, r: 7, seed: 0.6 },
];
function heightAt(x, z) {
  if (z >= RAMP.z0 && z < RAMP.z1 && x > RAMP.x0 - 1 && x < RAMP.x1 + 1) return Math.min(1, (RAMP.z1 - z) / (RAMP.z1 - RAMP.z0 - 2)) * BENCH;
  if (onBench(x, z)) return BENCH + cupDish(hole, x, z, 0.6, 11);
  return 0;
}
function surfaceAt(x, z) {
  for (const b of spills) if (blobDist(b, x, z) < 0) return b.kind === 'oil' ? SURF.ICE : SURF.SAND;
  if (Math.hypot(x - COG.x, z - COG.z) < COG.floor) return SURF.GREEN;
  if (inR(RAMP, x, z, 1)) return SURF.FAIRWAY;
  if (onBench(x, z)) return SURF.BRIDGE;
  if (laneDist(x, z) < 1) return z < 8 ? SURF.TEE : SURF.PATH;
  return SURF.ROCK;
}
const maskAt = (x, z) => inR(ROOM, x, z);

// ------------------------------------------------------------------ colliders
for (const [x0, x1, z0, z1] of [[ROOM.x0 - 3, ROOM.x0, ROOM.z0, ROOM.z1], [ROOM.x1, ROOM.x1 + 3, ROOM.z0, ROOM.z1], [ROOM.x0, ROOM.x1, ROOM.z0 - 3, ROOM.z0], [ROOM.x0, ROOM.x1, ROOM.z1, ROOM.z1 + 3]]) kit.box(x0, x1, 0, 80, z0, z1, 'room');

// Timber battens line the floor, with gaps a cart can use. The bench has a steel lip, left open opposite the fan.
const FAN = { x: -122, z: -60, hw: 10, period: 6, on: 0.55 };
const GATES = [[13, -14], [13, 90], [-60, 112], [-98, 88], [-130, 110]];
kit.rails(lanes, {
  heightAt,
  open: (x, z) => GATES.some(([gx, gz]) => Math.hypot(x - gx, z - gz) < 1.4) || (Math.abs(z - TOP2.z1) < 0.5 && Math.abs(x - FAN.x) < FAN.hw + 3) || (Math.abs(x - YARD.x0) < 0.5 && z > YARD.z0 && z < YARD.z1),
  style: (x, z, e) => {
    const ix = x - e.nx, iz = z - e.nz;
    if (inR(RAMP, ix, iz)) return { kind: 'tape', h: 2.4, t: 1 };
    return onBench(ix, iz) ? { kind: 'lip', h: 2.4, t: 1.4 } : { kind: 'timber', h: 2.4, t: 1.8 };
  },
});

// 1. The table saw: a blade runs to and fro in a slot between two blocks.
const SAW = { x: -7, z: 34, dx: 14, r: 4.4 };
for (const s of [-1, 1]) kit.box(s > 0 ? 10 : -13, s > 0 ? 13 : -10, 0, 5, SAW.z - 3, SAW.z + 3, 'block', { slick: true, bounce: 0.6 });

// 2. Two planks make an S-bend, with a magnet on the end of each that pulls a passing ball round.
const MAG = { reach: 19, a: 44 };
const magnets = [{ x: -20, z: 90, z0: 60 }, { x: -52, z: 82, z0: 112 }].map((m) => ({ ...m, r: 3.4 }));
for (const m of magnets) {
  kit.wall(m.x, m.z0, m.x, m.z, { kind: 'plank', h: 5, t: 2, slick: true, bounce: 0.7 });
  kit.cyl(m.x, m.z, m.r, 6, { bounce: 0.3 });
}
kit.bank(13.7, 90, -9, 112.7, { kind: 'square' });

// 3. The paint tins. The sum on the wall says blue and yellow, so the green one is the way up.
const TINS = { x: YARD.x0, r: 3.6, h: 13, sum: ['#3a7ad0', '#ffc42e'] };
const tins = [
  { z: 72, color: '#f07a2a', to: { x: 0, z: 14, y: 0, yaw: 0 }, id: 'orange' },
  { z: 86, color: '#8a5fc0', to: { x: -103, z: 97, y: 0, yaw: -Math.PI / 2 }, id: 'purple' },
  { z: 101, color: '#4fae54', to: { x: -167, z: 3, y: BENCH, yaw: Math.PI }, id: 'green' },
];
const portals = tins.map((t) => ({ x: TINS.x + 1.2, z: t.z, y: 0, yaw: -Math.PI / 2, r: TINS.r, to: t.to }));
{
  let z = YARD.z0;
  for (const t of [...tins, null]) {
    const z1 = t ? t.z - TINS.r - 0.3 : YARD.z1;
    kit.box(TINS.x - 6, TINS.x + 2.2, 0, TINS.h, z, z1, 'shelf', { slick: true, bounce: 0.6 });
    if (t) z = t.z + TINS.r + 0.3;
  }
  kit.box(TINS.x - 6, TINS.x - 1.5, 0, TINS.h, YARD.z0, YARD.z1, 'shelf');
}

// 4. The long way round: a broom sweeping the floor, and wheel nuts.
const BROOM = { x: -116, z: 97, dx: -22, hz: 7.5 };
const nuts = [[-152, 91, 0, 3], [-157, 104, 0, 3], [-100, -40, BENCH, 2.6], [-90, -51, BENCH, 2.6]].map(([x, z, y, r]) => ({ x, z, y, r }));
for (const n of nuts) kit.cyl(n.x, n.z, n.r, 5, { y: n.y, bounce: 0.75 });
kit.bank(-180.7, 83.3, -153.3, 110.7, { kind: 'square' });

// 5. The vice opens and shuts across the bench.
const VICE = { x: -167, z: 14, jaw: 7, open: 6.5, shut: 0.6, y: BENCH + 3.4 };
kit.bank(-180.7, -33.3, -153.3, -60.7, { kind: 'square', y: BENCH });

// Big things on the floor, well outside the lanes.
const things = { racer: { x: -84, z: 14, hx: 33, hz: 13 }, chest: { x: 42, z: 44, hx: 15, hz: 22, h: 34 }, tyres: { x: 40, z: -30, r: 15, h: 26 }, boxes: [[40, 104, 14, 13], [36, 130, 11, 10]], drum: { x: -196, z: 122, r: 12, h: 32 } };
kit.box(things.racer.x - 33, things.racer.x + 33, 0, 16, things.racer.z - 13, things.racer.z + 13);
kit.box(things.chest.x - 15, things.chest.x + 15, 0, things.chest.h, things.chest.z - 22, things.chest.z + 22);
kit.cyl(things.tyres.x, things.tyres.z, things.tyres.r, things.tyres.h);
for (const [x, z, hx, hz] of things.boxes) kit.box(x - hx, x + hx, 0, hx * 1.7, z - hz, z + hz);
kit.cyl(things.drum.x, things.drum.z, things.drum.r, things.drum.h);

// ------------------------------------------------------------------ moving parts
const half = (a) => ({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) });
const cogBoxes = [];
for (const s of [0, 1]) {
  const n = 7, span = Math.PI - COG.gap, step = span / n;
  for (let i = 0; i < n; i++) { const a = s * Math.PI + COG.gap / 2 + (i + 0.5) * step; cogBoxes.push({ x: Math.sin(a) * COG.r, y: COG.h / 2, z: Math.cos(a) * COG.r, hx: (COG.r * step) / 2 + 0.2, hy: COG.h / 2, hz: COG.t, q: half(a) }); }
}
const movers = [
  { id: 'saw', x: SAW.x, y: 0, z: SAW.z, slide: { x: SAW.dx, y: 0, z: 0 }, period: 4.6, boxes: [{ x: 0, y: 2.2, z: 0, hx: 3.6, hy: 2.2, hz: 0.5 }] },
  { id: 'broom', x: BROOM.x, y: 0, z: BROOM.z, slide: { x: BROOM.dx, y: 0, z: 0 }, period: 9, offset: 0.1, boxes: [{ x: 0, y: 2, z: 0, hx: 1.3, hy: 2, hz: BROOM.hz }] },
  ...[-1, 1].map((s) => ({ id: 'jaw', s, x: VICE.x + s * (VICE.open + VICE.jaw), y: VICE.y, z: VICE.z, slide: { x: -s * (VICE.open - VICE.shut), y: 0, z: 0 }, period: 6, boxes: [{ x: 0, y: 0, z: 0, hx: VICE.jaw, hy: 3.4, hz: 1.7 }] })),
  { id: 'cog', x: COG.x, y: BENCH, z: COG.z, axis: { x: 0, y: 1, z: 0 }, spin: COG.spin, phase: 0, boxes: cogBoxes },
];

// The tape measure runs a ball up to the bench.
const TAPE = { x0: RAMP.x0 + 2, x1: RAMP.x1 - 2, z0: RAMP.z0, z1: RAMP.z1 + 3, x: 0, z: -1, a: 46, max: 18 };
const push = strips([TAPE]);
const fanOn = (tick) => ((tick * DT) / FAN.period) % 1 < FAN.on;
function ballPush(x, z, tick = 0) {
  for (const m of magnets) {
    const dx = m.x - x, dz = m.z - z, r = Math.hypot(dx, dz);
    if (r < MAG.reach && r > 1) return { x: dx / r, z: dz / r, a: MAG.a * (1 - r / (MAG.reach * 1.25)), max: 20 };
  }
  if (inR(TOP2, x, z) && Math.abs(x - FAN.x) < FAN.hw) return fanOn(tick) ? { x: 0, z: 1, a: 34, max: 17 } : null;
  return push(x, z);
}

const path = [[0, 0], [0, 60], [-6, 92], [-20, 103], [-34, 92], [-42, 76], [-54, 69], [-66, 82], [-83, 98], [-103, 97], [-167, 97], [-167, -46], [-78, -46], [-62, -46]];
const cartPath = [[0, 0], [0, 58], [-6, 90], [-16, 104], [-28, 102], [-36, 84], [-42, 72], [-54, 68], [-64, 74], [-72, 84], [-82, 86], [-110, 98], [-114, 107], [-140, 108], [-149, 98], [-156, 97], [-167, 92], [-167, 80], [-167, 24], [-167, -20], [-162, -38], [-150, -47], [-108, -48], [-94, -42], [-82, -44], [-79, -46]];

export default {
  id: 'garage', name: 'Garage', par: 7, theme: 'household', sheltered: true, music: 'sky', decor: 'garage', loft: 0.25, aimNear: 40, aimAhead: 32, lowG: 1,
  describe: 'Everything has been left switched on. Dodge the saw, bend shots round the magnets, mix the right paint, then beat the vice, the fan and the cog.',
  look: {
    sea: true, sky: ['#cfd9dd', '#b4c4ca', '#93a8b0'], fog: ['#b4c4ca', 320, 1200], sun: '#fff1d2', sunDir: [0.4, 0.82, 0.35], hemi: ['#eef6fa', '#8a8478', 1.1], sunI: 1.9,
    cliff: '#8a5c36', clouds: { n: 0 }, flag: '#ff5a3c',
    surf: { [SURF.ROCK]: '#9aa0a3', [SURF.PATH]: '#3f7f86', [SURF.TEE]: '#2f4a5c', [SURF.FAIRWAY]: '#ffd23f', [SURF.BRIDGE]: '#c98f55', [SURF.GREEN]: '#5c86a0', [SURF.ICE]: '#2c2f3c', [SURF.SAND]: '#ecc98a' },
    // Concrete slabs, interlocking workshop mats down the lanes and planks along the bench.
    tint(x, z, s) {
      if (s === SURF.ROCK) return ((Math.floor(x / 28) + Math.floor(z / 28)) & 1) ? '#a3a8aa' : '#969c9f';
      const mat = () => (((Math.floor(x / 8) + Math.floor(z / 8)) & 1) ? '#47888f' : '#3b767d');
      const plank = () => ['#c98f55', '#bd8349', '#d49b62', '#c2894f'][((Math.floor((x < -154 ? x : z) / 4) % 4) + 4) % 4];
      // The decor draws the oil, the sawdust and the tape, so the ground under them keeps its own colour.
      if (s === SURF.ICE || s === SURF.SAND) return onBench(x, z) ? plank() : mat();
      if (s === SURF.FAIRWAY) return z > RAMP.z1 - 3 ? mat() : plank();
      if (s === SURF.PATH) return mat();
      if (s === SURF.TEE) return ((Math.floor(x / 4) + Math.floor(z / 4)) & 1) ? '#26323c' : '#e9eef0';
      if (s === SURF.BRIDGE) return plank();
      return null;
    },
    swatch: 'linear-gradient(#b4c4ca 40%, #c98f55 40% 58%, #ffd23f 58% 66%, #3b767d 66%)',
  },
  length: Math.round(polyLen(path)), bounds: { minX: ROOM.x0 - 2, maxX: ROOM.x1 + 2, minZ: ROOM.z0 - 2, maxZ: ROOM.z1 + 2 }, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, killY: -20, path, cartPath,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, outOfPlay: (x, z) => laneDist(x, z) > 1.8, ...DRY, props: [], decks: kit.decks, solids: kit.solids, movers, portals, ballPush,
  // For the decor module.
  room: ROOM, bench: BENCH, start: START, yard: YARD, back: BACK, ramp: RAMP, top1: TOP1, top2: TOP2, cog: COG, spills, fan: FAN, fanOn, saw: SAW, magnets, mag: MAG, tins, tinWall: TINS, broom: BROOM, nuts, vice: VICE, tape: TAPE, things,
};
