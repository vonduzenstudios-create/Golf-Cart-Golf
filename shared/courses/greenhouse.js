// Greenhouse: hot, damp and hungry. Pinball through the cacti, bank round past the lunging flytraps, then either time the
// irrigation valve, whose pipe leads somewhere different every three seconds, or find the one straight line through the
// seed beds. Up on the staging the pots roll about and a fan tries to blow the ball off the open edge, before a chute
// runs down to the prize pumpkins.
import { SURF, DT } from '../constants.js';
import { clamp01, polyLen, rectDist, solidsKit, DRY, rect, disc, lanesDist, strips, cupDish } from './household.js';
import { fence } from './yard.js';

const tee = { x: 0, z: 0 }, hole = { x: 56, z: 23 };
const ROOM = { x0: -32, x1: 162, z0: -40, z1: 196 };
const kit = solidsKit();

const ALLEY = { x0: -13, x1: 75, z0: 75, z1: 101 }; // flytrap corridor
const BEDS = { x0: 49, x1: 101, z0: 99, z1: 179 };
const STAGE = { x0: 119, x1: 145, z0: 19, z1: 109, h: 9 };
const RAMP = { x0: 119, x1: 145, z0: 109, z1: 155 };
const CHUTE = { x0: 83, x1: 119, z0: 19, z1: 41 };
const SHOW = { x: 62, z: 30, r: 24 };
const lanes = [
  rect(-13, 13, -20, 101), rect(ALLEY.x0, ALLEY.x1, ALLEY.z0, ALLEY.z1), rect(BEDS.x0, 77, BEDS.z0, 118), rect(BEDS.x0, BEDS.x1, 115, BEDS.z1), rect(99, 145, 153, 179),
  rect(RAMP.x0, RAMP.x1, 107, 155), rect(STAGE.x0, STAGE.x1, STAGE.z0, STAGE.z1), rect(CHUTE.x0 - 2, CHUTE.x1 + 1, CHUTE.z0, CHUTE.z1), disc(SHOW.x, SHOW.z, SHOW.r),
];
const laneDist = lanesDist(lanes);
const inR = (r, x, z, p = 0) => rectDist(x, z, r.x0, r.x1, r.z0, r.z1) <= p;

function heightAt(x, z) {
  if (inR(STAGE, x, z, 1.2)) return x < STAGE.x0 && z < CHUTE.z1 && z > CHUTE.z0 ? STAGE.h * clamp01((x - CHUTE.x0) / (CHUTE.x1 - CHUTE.x0)) : STAGE.h;
  if (inR(RAMP, x, z, 1.2)) return STAGE.h * clamp01((RAMP.z1 - 2 - z) / (RAMP.z1 - 2 - RAMP.z0));
  if (inR(CHUTE, x, z, 1.2)) { const t = clamp01((CHUTE.x1 - x) / (CHUTE.x1 - CHUTE.x0)); return STAGE.h * (1 - t) * (1 - 0.3 * t); }
  return cupDish(hole, x, z, 0.5, 13);
}
function surfaceAt(x, z) {
  if (inR(CHUTE, x, z, 0.2)) return SURF.ICE;
  if (inR(STAGE, x, z, 1.2) || inR(RAMP, x, z, 1.2)) return SURF.BRIDGE;
  if (Math.hypot(x - SHOW.x, z - SHOW.z) < SHOW.r + 0.5) return SURF.GREEN;
  if (inR(BEDS, x, z) || (z > 153 && inR({ x0: 99, x1: 145, z0: 153, z1: 179 }, x, z))) return SURF.FAIRWAY;
  if (Math.abs(x) < 12 && z > -16 && z < 6) return SURF.TEE;
  return laneDist(x, z) < 1 ? SURF.PATH : SURF.SNOW;
}
const maskAt = (x, z) => x > ROOM.x0 && x < ROOM.x1 && z > ROOM.z0 && z < ROOM.z1;

// ------------------------------------------------------------------ colliders
fence(kit, ROOM, 60);
const FAN = { x: 145, z: 62, half: 10, period: 6, on: 0.55 }; // blows across the staging towards its open edge
const GATES = [[-13, 30], [49, 140], [101, 128], [70, 179], [49, 47]];
kit.rails(lanes, {
  heightAt, open: (x, z) => GATES.some(([gx, gz]) => Math.hypot(x - gx, z - gz) < 1.4) || (Math.abs(x - STAGE.x0) < 1 && Math.abs(z - FAN.z) < FAN.half),
  style: (x, z, e) => {
    const ix = x - e.nx * 0.5, iz = z - e.nz * 0.5;
    if (inR(CHUTE, ix, iz)) return { kind: 'chute', h: 2.4, t: 0.9 };
    if (inR(STAGE, ix, iz)) return { kind: 'slat', h: 2.4, t: 1 };
    if (inR(RAMP, ix, iz)) return { kind: 'slat', h: 2.4, t: 1 };
    if (e.arc) return { kind: 'terracotta', h: 2.4, t: 1.6 };
    return { kind: 'brick', h: 2.4, t: 1.8 };
  },
});
// Posts where the open edge begins and ends, so a gap in the rail is easy to spot.
for (const s of [-1, 1]) kit.cyl(STAGE.x0 - 0.2, FAN.z + s * FAN.half, 0.9, 4, { y: STAGE.h });

kit.bank(-13.7, 74.3, 13.7, 101.7, { kind: 'trellis' });
kit.bank(120.3, 18.3, 145.7, 43.7, { kind: 'trellis', y: STAGE.h });
// 1. Cacti throw a ball straight back off their spines.
const cacti = [[-6, 21, 0], [6.5, 29, 1], [-7, 41, 2], [4, 47, 0], [-2, 60, 1], [9, 62, 2]].map(([x, z, v]) => ({ x, z, y: 0, r: 1.7, h: 7, kick: 13, v }));
// 2. The irrigation valve at the end of the corridor. Balls only; carts go through the seed beds.
const VALVE = { x: 75, z: 88, r: 3.2, period: 3 };
const outlets = [
  { x: 132, z: 104, y: STAGE.h, yaw: Math.PI, sign: 'up' }, { x: 130, z: 172, y: 0, yaw: Math.PI, sign: 'on' }, { x: 0, z: 8, y: 0, yaw: 0, sign: 'back' },
];
const portals = [{ x: VALVE.x - 1.2, z: VALVE.z, y: 0, yaw: Math.PI / 2, r: VALVE.r, only: 'ball', to: outlets[0], cycle: { period: VALVE.period, to: outlets } }];
for (const s of [-1, 1]) kit.box(72, 77, 0, 7.5, s < 0 ? 75 : VALVE.z + VALVE.r + 0.3, s < 0 ? VALVE.z - VALVE.r - 0.3 : 99, 'tank', { slick: true, bounce: 0.6 });
kit.box(75.8, 79, 0, 7.5, 75, 101, 'tank');
// 3. The seed beds. Their gaps sit on one slanting line that carries on round and up the ramp.
const GAP = 8.6;
const beds = [[116, 60, 'tomato'], [134, 73, 'pepper'], [152, 86, 'aubergine']].map(([z, gap, crop]) => ({ z, gap, crop, runs: [[BEDS.x0, gap - GAP / 2], [gap + GAP / 2, BEDS.x1]] }));
for (const b of beds) for (const [a, c] of b.runs) kit.box(a, b.z < 118 ? Math.min(c, 77) : c, 0, 4, b.z - 1.4, b.z + 1.4, 'bed', { slick: true, bounce: 0.75, crop: b.crop });
// 4. On the show bench: prize pumpkins round the cup.
const pumpkins = [[70, 14, 4.2], [44, 38, 3.4], [66, 36, 2.8]].map(([x, z, r], v) => ({ x, z, r, v }));
for (const p of pumpkins) kit.ball(p.x, p.r * 0.72, p.z, p.r, { bounce: 0.6 });
const barrel = { x: -23, z: 60, r: 7 }, monstera = { x: 28, z: 44, r: 5 }, palm = { x: 98, z: 72, r: 5 }, citrus = { x: 28, z: 130, r: 5.5 };
for (const p of [barrel, monstera, palm, citrus]) kit.cyl(p.x, p.z, p.r, 9);

// ------------------------------------------------------------------ moving parts
// Flytraps wait at the side of the corridor, lunge across it and draw slowly back.
const traps = [[20, 103.5, -1, 5, 0], [33, 72.5, 1, 6, 0.4], [46, 103.5, -1, 5.4, 0.7]].map(([x, z, dir, period, offset]) => ({ x, z, dir, reach: 14, period, offset }));
const movers = [
  ...traps.map((t) => ({ id: 'trap', dir: t.dir, home: t.z, x: t.x, y: 0, z: t.z, slide: { x: 0, y: 0, z: t.dir * t.reach }, piston: true, period: t.period, offset: t.offset, boxes: [{ x: 0, y: 2.4, z: 0, r: 2.7 }] })),
  { id: 'pot', x: 122.5, y: STAGE.h, z: 90, slide: { x: 19, y: 0, z: 0 }, period: 5.5, boxes: [{ x: 0, y: 1.9, z: 0, hx: 1.9, hy: 1.8, hz: 2.6 }] },
  { id: 'pot', x: 141.5, y: STAGE.h, z: 79, slide: { x: -19, y: 0, z: 0 }, period: 6.5, offset: 0.3, boxes: [{ x: 0, y: 1.9, z: 0, hx: 1.9, hy: 1.8, hz: 2.6 }] },
];
const push = strips([{ x0: CHUTE.x0 - 1, x1: CHUTE.x1, z0: CHUTE.z0, z1: CHUTE.z1, x: -1, z: 0, a: 20, max: 15 }]);
const fanOn = (tick) => ((tick * DT) / FAN.period) % 1 < FAN.on;
const ballPush = (x, z, tick = 0) => (inR(STAGE, x, z) && Math.abs(z - FAN.z) < FAN.half - 1 ? (fanOn(tick) ? { x: -1, z: 0, a: 34, max: 16 } : null) : push(x, z));

const path = [[0, 0], [0, 88], [46, 88], [60, 116], [73, 134], [86, 152], [102, 168], [132, 160], [132, 30], [76, 30], [56, 23]];
const cartPath = [[0, 0], [0, 14], [1, 24], [0, 34], [-1, 46], [-8, 52], [-8, 66], [0, 82], [10, 88], [26, 84], [38, 92], [52, 92], [58, 104], [60, 116], [66, 125], [73, 134], [80, 143], [86, 152], [96, 164], [116, 168], [132, 160], [132, 110], [132, 52], [134, 40], [128, 30], [108, 30], [78, 30], [66, 27]];

export default {
  id: 'greenhouse', name: 'Greenhouse', par: 6, theme: 'yard', music: 'sky', sheltered: true, decor: 'greenhouse', loft: 0.22, roll: 0.75, aimNear: 36, aimAhead: 32,
  describe: 'It is hot, damp and hungry in here. Bounce through the cacti, slip past the flytraps, time the irrigation valve or thread the seed beds, and hold on when the fan starts.',
  look: {
    sky: ['#7ec4d8', '#dff4e4', '#f6fbe0'], fog: ['#dcf2dc', 240, 900], sun: '#fff6cf', sunDir: [-0.4, 0.8, 0.35], hemi: ['#f4ffe8', '#7f9a62', 1.15], sunI: 2,
    cliff: '#a8654a', clouds: { n: 12, y: [90, 140], color: '#ffffff' }, sea: true, flag: '#ff7a2e',
    surf: { [SURF.SNOW]: '#c9b49a', [SURF.PATH]: '#d08a5e', [SURF.TEE]: '#7ec46a', [SURF.FAIRWAY]: '#7a5236', [SURF.BRIDGE]: '#cfa873', [SURF.ICE]: '#8fb8c4', [SURF.GREEN]: '#8fd46a' },
    tint(x, z, s) {
      if (s === SURF.PATH) return ['#d28c60', '#c47d52', '#da9a6e'][(Math.floor(z / 2) + (Math.floor((x + (Math.floor(z / 2) % 2 ? 2 : 0)) / 4)) * 2 + 300) % 3];
      if (s === SURF.SNOW) return (Math.floor(x / 6) + Math.floor(z / 6)) % 2 ? '#cdbaa0' : '#c2ad92';
      if (s === SURF.FAIRWAY) return Math.floor(z / 2) & 1 ? '#7f5639' : '#724b30';
      if (s === SURF.BRIDGE) return Math.floor(z / 2) & 1 ? '#d2ac78' : '#c39a64';
      return null;
    },
    swatch: 'linear-gradient(#dff4e4 40%, #7ec46a 40% 60%, #ff7a2e 60% 72%, #d08a5e 72%)',
  },
  length: Math.round(polyLen(path)), bounds: { minX: ROOM.x0 - 2, maxX: ROOM.x1 + 2, minZ: ROOM.z0 - 2, maxZ: ROOM.z1 + 2 }, cell: 2, killY: -30,
  ...DRY, tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, path, cartPath, heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, outOfPlay: (x, z) => laneDist(x, z) > 2,
  props: [], decks: kit.decks, solids: kit.solids, posts: cacti, movers, portals, ballPush,
  // For the decor module.
  room: ROOM, alley: ALLEY, seedBeds: BEDS, beds, stage: STAGE, ramp: RAMP, chute: CHUTE, show: SHOW, fan: FAN, fanOn, valve: VALVE, outlets, cacti, traps, pumpkins, barrel, monstera, palm, citrus, laneDist,
};
