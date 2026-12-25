// Robot Factory: mini golf along a whole production line. A sorting robot guards three pipes at the end of the tee lane,
// and the pipes overhead show where each one leads. Then come two conveyor belts, a giant gear and a vat of molten
// steel, a pair of sliding blast doors, a peg board that drops the ball into one of three slots, and a goalkeeper.
// Walls have narrow doors that a cart fits through and a ball does not.
// In game you look down +z, so +x is on your left.
import { SURF, DT } from '../constants.js';
import { boxKit, polyLen, funnel } from './boxkit.js';
import { RECT, DISC, inside, ground, outline, slope, windowGate, aimer, boundsOf, PLAIN, CART_GAP } from './track.js';

const tee = { x: 0, z: 0 };
const hole = { x: 128, z: 97 };
const TOP = 4; // height of the upper floor
const GREEN = DISC(128, 103, 23, { surf: SURF.GREEN, y: (x, z) => funnel(hole, x, z, 0.6, 10) });
const areas = [
  GREEN,
  RECT(-13, 13, -19, 71, { surf: SURF.FAIRWAY }),
  RECT(-13, 71, 71, 97, { surf: SURF.FAIRWAY }),
  RECT(45, 71, 97, 191, { surf: SURF.BRIDGE, y: slope('z', 99, 121, 0, TOP) }),
  RECT(45, 141, 191, 217, { surf: SURF.BRIDGE, y: TOP }),
  RECT(115, 141, 113, 191, { surf: SURF.PATH, y: slope('z', 133, 183, 0, TOP) }),
];
const vat = RECT(45, 57, 163, 175);
const { at, heightAt, maskAt } = ground(areas, [vat]);
const surfaceAt = (x, z) => (Math.abs(x) < 10 && z < 8 ? SURF.TEE : at(x, z)?.surf ?? SURF.ROCK);

// Conveyor belts. The near one runs on down the line, the far one runs back towards the corner. The peg board is a bed
// of rollers that shakes from side to side, so a ball always works its way down it.
const belts = [
  { x0: 5, x1: 47, z0: 71.8, z1: 83.4, dir: [1, 0], speed: 7, a: 20, max: 9 },
  { x0: 11, x1: 45, z0: 84.6, z1: 96.2, dir: [-1, 0], speed: 6, a: 13, max: 7 },
];
const beltAt = (x, z) => belts.find((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1);
const belt = (x, z) => { const b = beltAt(x, z); return b ? { x: b.dir[0] * b.speed, z: b.dir[1] * b.speed } : null; };
const ROLLERS = RECT(115, 141, 134, 188);
const ballPush = (x, z, tick = 0) => { if (inside(ROLLERS, x, z)) return { x: Math.sin(tick * DT * 9) * 0.7, z: -1, a: 14, max: 9 }; const b = beltAt(x, z); return b ? { x: b.dir[0], z: b.dir[1], a: b.a, max: b.max } : null; };

// ------------------------------------------------------------------ walls
const { decks, wall, box, post } = boxKit();
outline(areas, heightAt, decks, { slick: true, bounce: 0.75 });
const BANK = { kind: 'bank', h: 2.8, slick: true, bounce: 0.95 };
wall(55, 71.4, 70.6, 87, BANK);
wall(45.4, 199, 63, 216.6, { ...BANK, y0: TOP });
wall(123, 216.6, 140.6, 199, { ...BANK, y0: TOP });
wall(15, 84, 44, 84, { kind: 'divider', h: 1.6, t: 0.8, slick: true });
// The sorting wall: three pipe mouths with a cart door between each pair.
const SORT = { z: 71, mouths: [8.5, 0, -8.5], h: 5 };
wall(-13, SORT.z, 13, SORT.z, { kind: 'sorter', h: SORT.h, gaps: [-4.25, 4.25].map((x) => [13 + x - CART_GAP / 2, 13 + x + CART_GAP / 2]) });
// Barrels in front of the gold pipe make it a bank shot off the side wall.
const drums = [[-7.6, 55, 1.5], [-4.2, 57.5, 1.3], [7.5, 17, 1.6]].map(([x, z, r]) => ({ x, z, r }));
for (const d of drums) post(d.x, d.z, d.r, 3, 'drum');
// Kerbs round the vat: high enough to stop a trickle, low enough to hop at speed.
wall(45.6, 162.6, 57.3, 162.6, { kind: 'kerb', h: 0.7, t: 0.7, y0: TOP, slick: true });
wall(57.3, 162.6, 57.3, 175.4, { kind: 'kerb', h: 0.7, t: 0.7, y0: TOP, slick: true });

// The peg board: rows of posts on the slope, then three slots.
const pegs = [];
for (let r = 0; r < 4; r++) for (let i = 0; i < (r % 2 ? 2 : 3); i++) { const z = 178 - r * 10; pegs.push({ x: 128 + (i - (r % 2 ? 0.5 : 1)) * 12, z, r: 1.05, y: heightAt(128, z) }); }
for (const p of pegs) post(p.x, p.z, p.r, 3, 'peg', p.y - 0.3);
// Slick and springy, with a corner facing uphill, so a ball slides off a peg instead of coming to rest against it.
for (const d of decks) if (d.kind === 'peg') { d.slick = true; d.bounce = 1.1; d.yaw += Math.PI / 8; }
const SLOTS = [123.4, 132.6];
for (const x of SLOTS) wall(x, 127, x, 141, { kind: 'slot', h: 2.4, t: 0.7, y0: 0, y1: heightAt(x, 141), slick: true });
for (const [a, b] of [[115, SLOTS[0]], [SLOTS[1], 141]]) wall(a, 126.6, b, 126.6, { kind: 'slotend', h: 4.4, t: 0.8, gaps: a === 115 ? [[0.8, 3.6]] : [[4.8, 7.6]] });

// ------------------------------------------------------------------ pipes: a ball that goes in one end comes out of the other
const mouth = (x, z, yaw, y = 0) => ({ x, y, z, yaw });
const pipe = (color, from, r, to, over) => ({ ...from, r, only: 'ball', color, to, over });
const E = Math.PI / 2;
const portals = [
  pipe('#e5483a', mouth(SORT.mouths[0], 69.2, 0), 2.6, { ...mouth(45, 90.4, -E), y: 1.4, speed: 9 }, 13),
  pipe('#3f8fe8', mouth(SORT.mouths[1], 69.2, 0), 2.6, { ...mouth(-6, 77.6, E), y: 1.4, speed: 10 }, 9),
  pipe('#ffc531', mouth(SORT.mouths[2], 69.2, 0), 2.6, { ...mouth(58, 147.5, 0, TOP), y: TOP + 1.4, speed: 12 }, 17),
  // The outer slots of the peg board send the ball back up for another go.
  pipe('#a5d84a', mouth(119, 128.6, Math.PI), 3.6, { ...mouth(121, 189, Math.PI, TOP), y: TOP + 1.2, speed: 6 }, 9),
  pipe('#a5d84a', mouth(137, 128.6, Math.PI), 3.6, { ...mouth(135, 189, Math.PI, TOP), y: TOP + 1.2, speed: 6 }, 9),
];

// ------------------------------------------------------------------ machines
const movers = [];
// Pistons shoot out of housings on alternate sides and reach just past the middle of the lane.
[[27, 1, 0], [39, -1, 0.5]].forEach(([z, side, offset], i) => {
  movers.push({ id: 'piston' + i, part: 'piston', side, x: side * 18.8, y: 1.7, z, slide: { x: -side * 12.6, y: 0, z: 0 }, period: 3.6, offset, piston: true, boxes: [{ x: 0, y: 0, z: 0, hx: 5.6, hy: 1.4, hz: 1.9 }] });
  box(side * 19.6, 2.6, z, 6, 2.6, 3, 'housing');
});
movers.push({ id: 'sorter', part: 'sorter', x: -8.5, y: 2.3, z: 65, slide: { x: 17, y: 0, z: 0 }, period: 8, boxes: [{ x: 0, y: 0, z: 0, hx: 2.3, hy: 2, hz: 0.8 }] });
// A gear with eight teeth fills the middle of the ramp's landing. It turns with you on one side and against you on the other.
const GEAR = { x: 58, z: 135, r: 6.2, teeth: 8, tooth: 1.7 };
const teeth = [];
for (let k = 0; k < GEAR.teeth; k++) { const a = (k / GEAR.teeth) * Math.PI * 2, c = GEAR.r + GEAR.tooth / 2 - 0.2; teeth.push({ x: Math.sin(a) * c, y: 0, z: Math.cos(a) * c, hx: 1.05, hy: 1.1, hz: GEAR.tooth / 2 + 0.2, q: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) } }); }
for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI; teeth.push({ x: 0, y: 0, z: 0, hx: GEAR.r * 0.96, hy: 1.1, hz: GEAR.r * 0.4, q: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) } }); }
movers.push({ id: 'gear', part: 'gear', x: GEAR.x, y: TOP + 1.25, z: GEAR.z, axis: { x: 0, y: 1, z: 0 }, spin: 0.7, boxes: teeth });
movers.push(windowGate('door0', { axis: 'z', a: 191, b: 217, c: 83, y: TOP, gap: 8, travel: 7, period: 7, part: 'door' }));
movers.push(windowGate('door1', { axis: 'z', a: 191, b: 217, c: 103, y: TOP, gap: 8, travel: 7, period: 5.6, offset: 0.4, part: 'door' }));
// The goalkeeper robot slides from side to side in front of the cup.
movers.push({ id: 'keeper', part: 'keeper', x: 121, y: 2.2, z: 111, slide: { x: 14, y: 0, z: 0 }, period: 5, boxes: [{ x: 0, y: 0, z: 0, hx: 2, hy: 2.1, hz: 0.9 }] });

const path = [[0, -10], [0, 84], [58, 84], [58, 204], [128, 204], [128, 97]];
const cartPath = [[0, 18], [0, 48], [4.25, 62], [4.25, 77], [14, 78], [44, 78], [54, 88], [62, 100], [68, 122], [68.5, 140], [64, 160], [64, 180], [64, 196], [76, 205], [94, 204], [112, 204], [124, 196], [122, 180], [122, 177], [128, 168], [122, 158], [128, 148], [128, 124], [124, 106]];
const look = {
  sky: ['#7f9fcf', '#f0c49c', '#ffe8bd'], fog: ['#c79a78', 190, 760], sun: '#ffe2b8', sunDir: [-0.45, 0.8, -0.35], hemi: ['#ffeeda', '#59657a', 1.15], sunI: 2.0,
  cliff: '#4a5568', clouds: { n: 12, y: [90, 140], color: '#8d7f80' }, sea: true,
  surf: { [SURF.ROCK]: '#69748a', [SURF.PATH]: '#c98f4a', [SURF.FAIRWAY]: '#3f9fb0', [SURF.GREEN]: '#62d08c', [SURF.TEE]: '#e8b23a', [SURF.BRIDGE]: '#5a7fc0' },
  flag: '#ff5a2e', swatch: 'linear-gradient(#c98f62 40%, #ffc531 40% 50%, #3f9fb0 50% 80%, #566076 80%)',
};
const aimAt = aimer([
  [RECT(-13, 13, -30, 71), [0, 69]], [RECT(-13, 50, 71, 97), [60, 78]], [RECT(50, 71, 71, 128), [66, 134]], [RECT(45, 71, 128, 185), [63, 206]],
  [RECT(45, 71, 185, 217), [83, 204]], [RECT(71, 103, 191, 217), [103, 204]], [RECT(103, 141, 191, 217), [128, 186]], [RECT(115, 141, 127, 191), [128, 126]],
], hole);

export default {
  ...PLAIN,
  id: 'factory', name: 'Robot Factory', par: 7, theme: 'factory', music: 'green', look, decor: 'factory', loft: 0.2,
  describe: 'Follow the pipes to pick the right one, ride the belts, slip past the great gear, time the blast doors, drop through the peg board and beat the goalkeeper.',
  length: Math.round(polyLen(path) - 10), bounds: boundsOf(areas),
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, killY: -7, path, cartPath, aimAt,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt,
  decks, movers, belts, belt, ballPush, portals, areas, vat, gear: GEAR, drums, pegs, sorting: SORT, top: TOP, rollers: ROLLERS, slots: SLOTS,
  onLane: (x, z) => areas.some((a) => inside(a, x, z)),
};
