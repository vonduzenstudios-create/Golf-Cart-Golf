// Rumrunner's Port: a long putt-putt hole through a pirate town at sundown. Climb the street while rum barrels roll across it,
// go round the fountain in the market square and time the batwing doors of the Salty Parrot. Inside, find the cellar for a
// short cut under the canal (the other door gets you thrown out), or run down the hill to the drawbridge. Then slip past the
// harbour crane and round the great anchor to the cup.
import { SURF } from '../constants.js';
import { clamp, fbm, lerp, mulberry32, smoothstep } from '../math.js';
import { scatter } from './wild.js';
import { obstacles, pipe, puzzleHole, R } from './puzzle.js';

const HIGH = 6, SEA_Y = -2.6;
const o = obstacles();
const hill = (z) => HIGH * clamp((z - 26) / 36, 0, 1); // the street up from the quay
const slope = (z) => HIGH * clamp((z - 36) / 28, 0, 1); // the street back down
const floor = (x, z) => lerp(hill(z), slope(z), smoothstep(34, 78, x));

// 1. Barrel Street: barrels roll out of one cellar door, across the street and in at another lower down.
const chute = (x0, z0, x1, z1, offset) => {
  const L = Math.hypot(x1 - x0, z1 - z0), ax = -(z1 - z0) / L, az = (x1 - x0) / L; // across the way it rolls
  return { id: 'rum', x: x0, y: hill(z0) + 1.4, z: z0, slide: { x: x1 - x0, y: hill(z1) - hill(z0), z: z1 - z0 }, period: 5.6, offset, loop: true, roll: Math.atan2(x1 - x0, z1 - z0), boxes: [-1.1, 0, 1.1].map((k) => ({ x: ax * k, y: 0, z: az * k, r: 1.35 })) };
};
const CHUTES = [[15.5, 58, -15.5, 44], [-15.5, 47, 15.5, 33]];
const rum = CHUTES.flatMap((c, i) => [chute(...c, i * 0.25), chute(...c, i * 0.25 + 0.5)]);

// 2. The market square: a fountain in the middle and two market carts.
const SQUARE = R(25, 67, 77, 119), FOUNTAIN = { x: 46, z: 98, r: 5 };
o.post(FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r, HIGH, 2.4, 'fountain', { bounce: 0.8 });
const carts = [{ x: 58, z: 85, yaw: 0.75 }, { x: 35, z: 112, yaw: 0.75 }];
for (const c of carts) o.decks.push({ x: c.x, y: HIGH + 1.4, z: c.z, yaw: c.yaw, pitch: 0, hx: 1.6, hy: 1.4, hz: 3.4, kind: 'marketcart', slick: true, bounce: 0.75 });

// 3. The Salty Parrot, a tavern right across the street.
const TAVERN = { x0: 75, x1: 97, z0: 87, z1: 109, h: 8, door: 3.7, out: 4.6 };
for (const s of [-1, 1]) {
  const z = (a, b) => [98 + Math.min(s * a, s * b), 98 + Math.max(s * a, s * b)];
  o.box(TAVERN.x0 - 0.6, TAVERN.x0 + 0.6, HIGH, HIGH + TAVERN.h, ...z(TAVERN.door, 11), 'tavernwall');
  o.box(TAVERN.x1 - 0.6, TAVERN.x1 + 0.6, HIGH, HIGH + TAVERN.h, ...z(TAVERN.out, 11), 'tavernwall');
}
const tables = [[83, 103.6, 1.7], [83, 92.6, 1.7], [89.6, 98, 1.9]];
for (const [x, z, r] of tables) o.post(x, z, r, HIGH, 2.4, 'table', { bounce: 0.85 });
const wing = (s) => ({ id: 'batwing', side: s, x: TAVERN.x0, y: HIGH + 2, z: 98 + s * TAVERN.door, axis: { x: 0, y: 1, z: 0 }, phase: -s * 0.7, swing: -s * 0.7, hold: 1.8, bias: 0.6, period: 5, offset: 0, boxes: [{ x: 0, y: 0, z: -s * 1.75, hx: 0.22, hy: 1.5, hz: 1.7 }] });

// 4. The canal, with a drawbridge down the middle and a narrow footbridge at the side.
const FOOT = R(117, 121, 11, 29), CANAL = R(99, 125, 14, 26, { keep: [FOOT] });
const BRIDGE = { x: 112, z: 26.8, hw: 4.2, len: 14 };

// 5. The harbour crane, and an anchor curled round the cup.
const CRANE = { x: 84, z: -10, top: 13 };
for (const z of [-19, -1]) o.box(CRANE.x - 1.6, CRANE.x + 1.6, 0, 3, z - 2, z + 2, 'crates');
const GREEN = { x: 47, z: -10, r: 21 }, hole = { x: 42, z: -10 };
const ANCHOR = { r: 8.5, a: 1.0, n: 6 };
const arc = (k) => { const a = -ANCHOR.a + (k / ANCHOR.n) * ANCHOR.a * 2; return [hole.x + Math.cos(a) * ANCHOR.r, hole.z + Math.sin(a) * ANCHOR.r]; };
for (let k = 0; k < ANCHOR.n; k++) o.wall(...arc(k), ...arc(k + 1), 'anchor', { t: 1.3, h: 2.2 });
o.wall(hole.x + ANCHOR.r, -10, hole.x + ANCHOR.r + 7, -10, 'shank', { t: 1.2, h: 2 });
for (const z of [-2.5, -17.5]) o.post(68, z, 1.2, 0, 2.6, 'bollard', { bounce: 0.9 });

const movers = [
  ...rum, wing(1), wing(-1),
  { id: 'drawbridge', x: BRIDGE.x, y: -0.22, z: BRIDGE.z, axis: { x: 1, y: 0, z: 0 }, phase: 0.5, swing: 0.5, hold: 2.2, period: 9, offset: 0.55, boxes: [{ x: 0, y: 0, z: -BRIDGE.len / 2, hx: BRIDGE.hw, hy: 0.25, hz: BRIDGE.len / 2 }] },
  { id: 'cargo', x: CRANE.x, y: CRANE.top, z: CRANE.z, axis: { x: 1, y: 0, z: 0 }, swing: 0.5, period: 4.6, offset: 0.2, boxes: [{ x: 0, y: -10.9, z: 0, hx: 1.7, hy: 1.6, hz: 1.7 }] },
];

const seed = 733, HARBOUR = { x: 56, z: 42, rx: 37, rz: 28 };
function land(x, z, d) {
  const wet = Math.hypot((x - HARBOUR.x) / HARBOUR.rx, (z - HARBOUR.z) / HARBOUR.rz);
  // The town stands on level ground beside the streets; the harbour lies in the middle and the sea south of the quay.
  const back = smoothstep(12, 40, d), y = floor(x, z) + 0.1 + back * (3 + fbm(x / 24, z / 24, seed) * 9) * smoothstep(20, 70, z + Math.max(0, 40 - Math.abs(x - 56)) * 0);
  const sea = Math.max((1 - smoothstep(0.86, 1, wet)) * smoothstep(2.5, 6, d), smoothstep(3, 8, d) * (1 - smoothstep(-26, -20, z + Math.min(0, 0))), smoothstep(30, 42, d));
  return lerp(y, -8, sea);
}
const landSurf = (x, z, d) => { const y = land(x, z, d); return y < -0.6 ? SURF.SAND : d < 13 && y < floor(x, z) + 1.6 ? SURF.PATH : SURF.ROUGH; };

const course = puzzleHole({
  id: 'pirateport', name: "Rumrunner's Port", par: 7, theme: 'pirate', music: 'sky', decor: 'pirateport',
  describe: 'Dodge the rum barrels, go in through the tavern doors, then take the drawbridge or find the secret cellar. The cup is behind the great anchor.',
  tee: { x: 0, z: 0 }, hole, o, movers, floor, land, landSurf,
  lanes: [R(-11, 11, -21, 109), R(-11, 123, 87, 109), SQUARE, R(101, 123, -21, 109), R(47, 123, -21, 1), GREEN],
  corners: [{ x: 0, z: 98, nx: -1, nz: 1 }, { x: 112, z: 98, nx: 1, nz: 1 }, { x: 112, z: -10, nx: 1, nz: -1 }],
  pits: [CANAL], greens: [GREEN],
  wallStyle: (x, z) => (x > TAVERN.x0 - 0.5 && x < TAVERN.x1 + 0.5 && z > 84 ? { kind: 'tavernside', h: TAVERN.h } : null),
  pipes: [
    pipe(92, 106.6, 0, { x: 28, z: 98, yaw: Math.PI / 2 }, '#e0563a', { thrown: true }),
    pipe(92, 89.4, Math.PI, { x: 112, z: 10, yaw: Math.PI }, '#ffc93f', { cellar: true }),
  ],
  surf: (x, z, d) => (d < 1 && x > TAVERN.x0 && x < TAVERN.x1 && z > 80 ? SURF.BRIDGE : d < 1 && Math.hypot(x - GREEN.x, z - GREEN.z) > GREEN.r && !(Math.abs(x) < 11 && z < 6) ? SURF.FAIRWAY : null),
  path: [[0, 0], [0, 98], [30, 98], [46, 109], [62, 101], [74, 98], [86, 104.5], [97, 98], [112, 98], [112, -10], [74, -10], [56, 1], [40, -3], [hole.x, hole.z]],
  cartPath: [[0, 14], [0, 84], [10, 97], [30, 98], [46, 109], [60, 101], [70, 98], [79, 98], [87, 104.5], [95, 99], [106, 96], [113, 86], [114, 50], [119, 34], [119, 8], [113, -4], [102, -10], [80, -10], [68, -10], [57, 1], [46, 3]],
  aimNear: 20, seaY: SEA_Y, killY: -4, pitY: -9, margin: 46, high: HIGH,
  square: SQUARE, fountain: FOUNTAIN, tavern: TAVERN, chutes: CHUTES, bridge: BRIDGE, crane: CRANE, anchor: ANCHOR, canal: CANAL, foot: FOOT, green: GREEN, harbour: HARBOUR,
  look: {
    swatch: 'linear-gradient(#ffb27a 42%, #2f9fc0 42% 55%, #c9764a 55% 70%, #d9b98a 70%)',
    sky: ['#4a62b8', '#ffc08a', '#ffe3b0'], fog: ['#f7c9a0', 190, 720], sun: '#ffd9a0', sunDir: [-0.5, 0.62, -0.42], hemi: ['#ffe8d0', '#8a7a68', 1.1], sunI: 2.1,
    cliff: '#a5805c', clouds: { n: 18, y: [75, 125], color: '#ffe0c4' }, sea: true, flag: '#1d1d22',
    surf: { [SURF.ROUGH]: '#6a9a4a', [SURF.FAIRWAY]: '#4bbf72', [SURF.GREEN]: '#63d98c', [SURF.TEE]: '#d0573f', [SURF.PATH]: '#cdb08a', [SURF.SAND]: '#efd6a0', [SURF.BRIDGE]: '#9a6238', [SURF.ROCK]: '#a89a88' },
  },
});
const rng = mulberry32(seed * 91);
const ok = (min, max, low) => (x, z) => { const d = course.out(x, z); return d > min && d < max && course.maskAt(x, z) && course.heightAt(x, z) > low; };
scatter(course.props, rng, course.bounds, course.heightAt, { kind: 'palm', count: 44, pad: 7, s0: 0.9, s1: 1.4, ok: ok(19, 38, 0.4) });
scatter(course.props, rng, course.bounds, course.heightAt, { kind: ['bush', 'plant', 'rock'], count: 60, pad: 4, s0: 0.8, s1: 1.3, ok: ok(18, 38, 0.4) });
export default course;
