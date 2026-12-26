// Witch's Hollow: a putt-putt hole through a glowing swamp. Bounce between the toadstools to the clearing where the great
// cauldron bubbles: its brew changes colour every few seconds and the colour decides where a ball comes out. The long way
// goes over the bog by log bridge or springy toadstool, under the stamping feet of the witch's hut, past the cat's tail
// and her sweeping broom, to a cup inside a ring of standing stones.
import { SURF } from '../constants.js';
import { fbm, mulberry32, smoothstep } from '../math.js';
import { scatter } from './wild.js';
import { obstacles, pipe, puzzleHole, R } from './puzzle.js';

const seed = 131;
const o = obstacles();
const Y = { x: 0, y: 1, z: 0 };

// 1. Springy toadstools.
const stools = [[-5.5, 24], [5.5, 28], [0, 41], [-8, 53], [8, 53]];
const posts = stools.map(([x, z], i) => ({ x, y: 0, z, r: 1.8, h: 3, kick: 12, v: i }));

// 2. The clearing and the cauldron. Green is the long jump, purple the best of all, red goes back to the start.
const POT = { x: 0, z: 88, r: 5.5, h: 6, period: 4 };
o.post(POT.x, POT.z, POT.r, 0, POT.h, 'cauldron', { bounce: 0.7 });
const brews = [
  { color: '#7dff4a', x: 92, z: 108, yaw: 0 },
  { color: '#ff4a5e', x: 0, z: 10, yaw: 0 },
  { color: '#c25bff', x: 30, z: 200, yaw: -Math.PI / 2 },
];

// 3. The bog, with a log bridge along its far side.
const BOG = R(40, 64, 76, 100, { keep: [R(38, 66, 90, 102)] });

// 4. The hut on hen's feet, then fallen logs.
const HUT = { x: 92, z: 134, foot: 5.6, up: 6.4 };
o.wall(81, 163, 92.5, 160, 'log', { t: 2, h: 2.2 }); o.wall(103, 181, 91.5, 178, 'log', { t: 2, h: 2.2 });

// 5. The standing stones.
const hole = { x: -6, z: 200 };
const STONES = { r: 10.5, n: 8 };
const stones = Array.from({ length: STONES.n }, (_, k) => { const a = ((k + 0.5) / STONES.n) * Math.PI * 2; return { x: hole.x + Math.cos(a) * STONES.r, z: hole.z + Math.sin(a) * STONES.r, a }; });
for (const s of stones) o.decks.push({ x: s.x, y: 2.2, z: s.z, yaw: -s.a, pitch: 0, hx: 0.7, hy: 2.4, hz: 1.2, kind: 'menhir', slick: true, bounce: 0.75 });

const CAT = { x: 64, z: 212 }, BROOM = { x: 42, z: 188 };
const foot = (side, offset) => ({ id: 'foot', side, x: HUT.x + side * HUT.foot, y: HUT.up, z: HUT.z, slide: { x: 0, y: -HUT.up, z: 0 }, piston: true, period: 4, offset, boxes: [{ x: 0, y: 0.9, z: 0, hx: 3.5, hy: 0.9, hz: 2.4 }] });
const movers = [
  // The witch flies round her cauldron.
  { id: 'witch', x: POT.x, y: 1.7, z: POT.z, axis: Y, spin: 0.75, phase: 0, boxes: [{ x: 14.5, y: 0, z: 0, hx: 1.1, hy: 1, hz: 2.6 }] },
  foot(-1, 0), foot(1, 0.5),
  { id: 'tail', x: CAT.x, y: 1.2, z: CAT.z, axis: Y, swing: 0.75, period: 4.2, offset: 0, boxes: [{ x: 0, y: 0, z: -7.5, hx: 0.75, hy: 0.9, hz: 7 }] },
  { id: 'broom', x: BROOM.x, y: 1.2, z: BROOM.z, axis: Y, swing: 0.75, period: 3.6, offset: 0.4, boxes: [{ x: 0, y: 0, z: 6, hx: 0.3, hy: 0.4, hz: 6 }, { x: 0, y: 0, z: 13, hx: 1.3, hy: 1.1, hz: 2 }] },
];

const land = (x, z, d) => 0.7 + fbm(x / 11, z / 11, seed) * 2.6 * smoothstep(3, 9, d) - smoothstep(6, 14, d) * 1.2 + smoothstep(18, 38, d) * 7 + Math.max(0, d - 30) ** 2 * 0.1;

const course = puzzleHole({
  id: 'witch', name: "Witch's Hollow", par: 7, theme: 'haunted', music: 'haunted', decor: 'witch',
  describe: "The cauldron's brew keeps changing colour: green skips the bog, purple lands by the cup and red sends you back to the start. Or go the long way, under the hut on hen's feet.",
  tee: { x: 0, z: 0 }, hole, o, movers, posts, pits: [BOG], land,
  landSurf: (x, z, d) => (d < 3 + fbm(x / 6, z / 6, 5) * 2 ? SURF.PATH : SURF.ROUGH),
  lanes: [R(-11, 11, -21, 75), { x: POT.x, z: POT.z, r: 21 }, R(0, 103, 77, 99), R(81, 103, 77, 211), R(0, 103, 189, 211), { x: hole.x, z: hole.z, r: 21 }],
  corners: [{ x: 92, z: 88, nx: 1, nz: -1 }, { x: 92, z: 200, nx: 1, nz: 1 }],
  greens: [{ x: hole.x, z: hole.z, r: 21 }],
  pipes: [pipe(POT.x, POT.z - POT.r - 1.5, 0, brews[0], brews[0].color, { cycle: { period: POT.period, to: brews.map((b) => ({ ...b, y: 0 })) } })],
  pads: [{ x: 33, z: 83, r: 3.6, to: { x: 72, z: 84 }, T: 1.9 }], lowG: 0.55,
  surf: (x, z, d) => (d < 1 && x > 38 && x < 66 && z > 89 && z < 101 ? SURF.BRIDGE : null),
  path: [[0, 0], [0, 28], [-5, 41], [0, 56], [8, 70], [15, 80], [24, 93], [38, 95], [66, 95], [90, 92], [92, 134], [97, 162], [87, 180], [92, 200], [30, 200], [hole.x, hole.z]],
  cartPath: [[0, 10], [0, 30], [-5, 38], [-5, 46], [0, 56], [6, 68], [15, 78], [20, 88], [28, 95], [70, 95], [86, 94], [92, 104], [92, 150], [98, 160], [97, 168], [87, 174], [86, 182], [90, 194], [80, 200], [20, 200], [6, 200]],
  aimNear: 20, killY: -3.5, pot: POT, brews, bog: BOG, hut: HUT, stones, cat: CAT, broom: BROOM, stools,
  look: {
    sky: ['#0b2433', '#1f5a5c', '#6fb283'], fog: ['#1f5148', 60, 340], sun: '#dcffc4', sunDir: [-0.45, 0.7, 0.45], hemi: ['#a6e0b8', '#2c4a44', 1.25], sunI: 1.3,
    cliff: '#3f5a4a', clouds: { n: 12, y: [50, 90], color: '#2d6a5c' }, night: true, aurora: false,
    surf: { [SURF.ROUGH]: '#335552', [SURF.FAIRWAY]: '#4c8f5a', [SURF.GREEN]: '#8bc45a', [SURF.TEE]: '#5fa56a', [SURF.PATH]: '#3c4a38', [SURF.BRIDGE]: '#80603e', [SURF.ROCK]: '#4a5246' },
    flag: '#c25bff', swatch: 'linear-gradient(#12463e 45%, #c25bff 45% 55%, #4c8f5a 55%)',
  },
});

const rng = mulberry32(seed * 977);
const clear = (x, z) => Math.hypot(x - CAT.x, z - CAT.z - 9) > 10 && Math.hypot(x - 122, z - 134) > 9;
const ok = (min, max) => (x, z) => { const d = course.out(x, z); return d > min && d < max && course.maskAt(x, z) && clear(x, z); };
const put = (kind, count, pad, s0, s1, min, max) => scatter(course.props, rng, course.bounds, course.heightAt, { kind, count, pad, s0, s1, ok: ok(min, max) });
put('willow', 34, 13, 0.8, 1.5, 9, 38); put('deadtree', 26, 8, 0.9, 1.6, 7, 40); put('glowcap', 90, 3.2, 0.5, 1.7, 3.4, 26); put('fern', 130, 2.4, 0.7, 1.5, 3, 26); put('rock', 14, 8, 0.7, 1.4, 6, 34);
export default course;
