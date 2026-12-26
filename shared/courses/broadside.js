// Broadside: two galleons lashed together in a storm. The decks roll with the swell, so a ball on the move drifts from side
// to side and loose cannons slide across the way. Off the quarterdeck by either stair, past the open hold, then bounce
// across on the stretched sail or climb to the bow and roll over the boarding plank. On the enemy ship, time the
// capstan, get round the fallen mast and up the stair to the captain's cup.
import { DT, SURF } from '../constants.js';
import { clamp } from '../math.js';
import { obstacles, puzzleHole, R } from './puzzle.js';

const HW = 17, STERN = -23, BOW = 157; // both ships: half width, stern and where the bow starts to round
const A = { x: 0 }, B = { x: -60 };
const POOP = 5, FORE = 4, ROLL = { period: 7, a: 3.4 };
const floor = (x, z) => (z < 60 ? POOP * clamp((38 - z) / 16, 0, 1) : FORE * clamp((z - 118) / 14, 0, 1));
const o = obstacles();
const hole = { x: B.x, z: -5 };

// Ship one. The cabin at the break of the quarterdeck leaves a stair on either side.
o.box(-6, 6, 0, POOP + 3, 21, 38, 'cabin', { bounce: 1 });
o.post(0, 50, 1.7, 0, 9, 'mast', { bounce: 0.8, top: 46 });
const HOLDS = [R(-6, 6, 60, 70, { ship: 0 }), R(-68, -52, 56, 66, { ship: 1 })];
o.post(0, 106, 1.6, 0, 9, 'mast', { bounce: 0.8, top: 40 });
// The way to the sail: an alley along the rail, behind the cargo.
const SAIL = { x: -11.5, z: 110, r: 4.4, from: 0 };
o.box(-6.6, -5, 0, 3, 98, 117, 'cargo');
o.box(-17, -5, 0, 3, 116, 118, 'cargo');
o.box(10, 17, 0, 3, 98, 102, 'cargo');
// The bow, and the boarding plank between the ships.
const PLANK = R(-45, -15, 143, 149);

// Ship two. A fallen mast, the capstan, the open hold and a single stair up to the captain.
o.post(-60, 138, 1.6, FORE, 9, 'mast', { bounce: 0.8, top: 40 });
o.wall(-43, 98, -62, 109, 'fallen', { h: 2.6, t: 2 });
o.post(-60, 82, 2, 0, 3, 'capstan', { bounce: 0.7 });
o.post(-60, 46, 1.7, 0, 9, 'mast', { bounce: 0.8, top: 46 });
for (const s of [-1, 1]) o.box(B.x + Math.min(s * 6.5, s * HW), B.x + Math.max(s * 6.5, s * HW), 0, POOP + 2.6, 21, 38, 'cabin');
for (const x of [-70, -50]) o.post(x, -5, 1.3, POOP, 2.6, 'chest', { bounce: 0.8 });
o.wall(-64, 6, -56, 6, 'grating', { y: POOP, h: 2 });
// Stowed along the rails: the helm, barrels and the captain's gold.
o.post(-12.5, 14, 0.9, POOP, 3, 'helm', { bounce: 0.7 });
for (const [x, z] of [[-15.4, 44], [15.4, 58], [-44.6, 44], [-75.4, 72]]) o.post(x, z, 0.85, 0, 1.8, 'barrel', { bounce: 0.8 });
for (const x of [-74, -46]) o.post(x, -20, 2.4, POOP, 2, 'heap', { bounce: 0.5 });

const cannon = (x, z, w, offset = 0) => ({ id: 'loose', x, y: 1.3, z, slide: { x: w, y: 0, z: 0 }, period: ROLL.period, offset, boxes: [{ x: 0, y: 0, z: 0, hx: 2.7, hy: 1.3, hz: 1.4 }] });
const movers = [
  cannon(-14, 79, 16), cannon(-2, 90, 16), cannon(-73.6, 122, 14),
  { id: 'bars', x: -60, y: 1.6, z: 82, axis: { x: 0, y: 1, z: 0 }, spin: 0.7, phase: 0, boxes: [0, 1, 2].map((k) => { const a = (k * Math.PI * 2) / 3; return { x: Math.cos(a) * 6.4, y: 0, z: -Math.sin(a) * 6.4, hx: 4.4, hy: 0.7, hz: 0.45, q: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) } }; }) },
];
/** The ship's roll at a tick, -1..1: the way the decks lean, in step with the sliding cannons. */
export const rollAt = (tick) => Math.cos((tick * DT * Math.PI * 2) / ROLL.period);
const push = (x, z, tick, y, speed) => { const k = rollAt(tick); return speed > 5 && Math.abs(k) > 0.1 ? { x: Math.sign(k), z: 0, a: ROLL.a * Math.abs(k), max: 7 } : null; };

export default puzzleHole({
  id: 'broadside', name: 'Broadside', par: 7, theme: 'pirate', music: 'haunted', weather: 'rain', decor: 'broadside',
  describe: "Two galleons locked together in a storm. The decks roll, the cannons are loose, and the cup is on the enemy captain's quarterdeck.",
  tee: { x: 0, z: 0 }, hole, o, movers, push, floor,
  lanes: [R(-HW, HW, STERN, BOW), { x: A.x, z: BOW, r: HW }, R(B.x - HW, B.x + HW, STERN, BOW), { x: B.x, z: BOW, r: HW }, PLANK],
  pits: HOLDS, greens: [R(B.x - HW, B.x + HW, STERN, 21)],
  wallStyle: () => ({ kind: 'bulwark', h: 2.8 }),
  wallSkip: (x) => x < -18.2 && x > -41.8,
  pads: [{ ...SAIL, to: { x: -52, z: 118 }, T: 2.3 }], lowG: 0.55,
  landSurf: SURF.BRIDGE, surf: (x, z, d) => (d > 1 ? SURF.BRIDGE : z < 21 && x < -30 ? null : z < 6 && z > -14 && Math.abs(x) < 9 ? SURF.TEE : SURF.FAIRWAY),
  path: [[0, 0], [11, 20], [11, 40], [9, 52], [11, 66], [0, 84], [4, 104], [2, 122], [0, 146], [-15, 146], [-45, 146], [-54, 132], [-66, 112], [-70, 92], [-70, 60], [-62, 42], [-60, 22], [-54, 8], [hole.x, hole.z]],
  cartPath: [[7, 6], [11, 18], [11, 42], [11, 72], [8, 84], [4, 98], [4, 116], [2, 134], [-6, 146], [-48, 146], [-54, 136], [-66, 124], [-70, 108], [-73, 94], [-73, 72], [-72, 56], [-66, 45], [-61, 38], [-60, 14], [-52, 8], [-54, -2]],
  aimNear: 20, killY: -4, pitY: -12, seaY: -10,
  ships: [A, B], hw: HW, stern: STERN, bow: BOW, poop: POOP, fore: FORE, holds: HOLDS, sail: SAIL, plank: PLANK, swell: ROLL,
  look: {
    swatch: 'linear-gradient(#2b3550 38%, #e8945a 38% 46%, #1f4a5c 46% 62%, #9a6238 62%)',
    sky: ['#1b2440', '#5a6684', '#f0a468'], fog: ['#6a7288', 150, 620], sun: '#ffc896', sunDir: [-0.55, 0.6, 0.45], hemi: ['#c4d0ea', '#5a5650', 1.15], sunI: 1.8,
    cliff: '#6a4a30', clouds: { n: 34, y: [55, 95], color: '#525c78' }, sea: true, flag: '#c0392b',
    surf: { [SURF.ROUGH]: '#8a5a34', [SURF.FAIRWAY]: '#b27c4a', [SURF.GREEN]: '#b8473a', [SURF.TEE]: '#c0564a', [SURF.BRIDGE]: '#8a5a34', [SURF.ROCK]: '#5b3a22' },
    // Deck planks along the ship, and a red carpet with a gold edge round the captain's cup.
    tint: (x, z, s) => (s === SURF.FAIRWAY || s === SURF.BRIDGE ? ['#b27c4a', '#a9733f', '#bb8652', '#a26d3c'][((Math.floor(x / 2) * 7 + Math.floor((z + (Math.floor(x / 2) % 3) * 9) / 22)) % 4 + 4) % 4] : null),
  },
});
