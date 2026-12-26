// Treehouse: a whole hole up in the old oak. Time the tyre swing on the rope bridge, bank off the crates and out of the
// den's swinging door, get past the squirrels that burst out of the trunk, then choose: the bare bough is straight but has
// no sides, the plank walk is safe but crooked. Bounce through the nest and take the gutters down to the lookout. The
// acorn catapult on the far side of the trunk flings a ball right over the lot.
import { SURF } from '../constants.js';
import { smoothstep } from '../math.js';
import { polyLen, cupDish } from './household.js';
import { boxKit } from './boxkit.js';
import { RECT, DISC, inside, ground, outline, slope, boundsOf, PLAIN } from './track.js';

const tee = { x: 0, z: 0 }, hole = { x: 142, z: 95 };
const Y = { den: 1, trunk: 0, nest: -7, turn: -12, look: -17 };
const TRUNK = { x: 74, z: 108, r: 26, core: 8.5 };
const NEST = { x: 74, z: -10, r: 23 };
const LOOK = { x: 150, z: 88, r: 23 };
const BOUGH = { x0: 51, x1: 65, z0: -5, z1: 90 };
const WALK = { x0: 77, x1: 97, z0: -7, z1: 90 };
const sag = (a, b, y0, y1, d) => (v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return y0 + (y1 - y0) * t - d * 4 * t * (1 - t); };
const sag1 = sag(45, 81, 0, Y.den, 2), sag2 = sag(27, 51, Y.den, Y.trunk, 1);
// The bough is a shallow trough of bark with knots in it, falling towards the nest.
const knots = [[55, 66, 0.7], [61, 48, 0.8], [55, 30, 0.7]].map(([x, z, h]) => ({ x, z, h, r: 3.4 }));
const fall = slope('z', 84, 14, Y.trunk, Y.nest);
const boughY = (x, z) => {
  let y = fall(x, z) + (0.022 * (x - 58) ** 2 - 0.35) * smoothstep(0, 14, z) * (1 - smoothstep(76, 86, z)); // level where it joins the platforms
  for (const k of knots) { const u = Math.max(0, 1 - ((x - k.x) ** 2 + (z - k.z) ** 2) / k.r ** 2); y += k.h * u * u; }
  return y;
};
const areas = [
  RECT(-13, 13, -21, 45, { name: 'tee', surf: SURF.BRIDGE, y: 0 }),
  RECT(-13, 27, 81, 121, { name: 'den', surf: SURF.PATH, y: Y.den, edge: { kind: 'cabin', h: 5 } }),
  DISC(TRUNK.x, TRUNK.z, TRUNK.r, { name: 'trunk', surf: SURF.BRIDGE, y: Y.trunk }),
  DISC(NEST.x, NEST.z, NEST.r, { name: 'nest', surf: SURF.FAIRWAY, y: Y.nest, edge: { kind: 'twigs' } }),
  DISC(LOOK.x, LOOK.z, LOOK.r, { name: 'look', surf: SURF.GREEN, y: (x, z) => Y.look + cupDish(hole, x, z, 0.5, 12) }),
  RECT(137, 163, -23, 3, { name: 'turn', surf: SURF.BRIDGE, y: Y.turn }),
  RECT(-5, 5, 45, 81, { name: 'rope1', surf: SURF.BRIDGE, y: (x, z) => sag1(z), edge: { kind: 'rope', h: 1.7, t: 0.5 } }),
  RECT(27, 51, 101, 113, { name: 'rope2', surf: SURF.BRIDGE, y: (x) => sag2(x), edge: { kind: 'rope', h: 1.7, t: 0.5 } }),
  RECT(BOUGH.x0, BOUGH.x1, BOUGH.z0, BOUGH.z1, { name: 'bough', surf: SURF.ROCK, y: boughY, edge: null }),
  RECT(WALK.x0, WALK.x1, WALK.z0, WALK.z1, { name: 'walk', surf: SURF.BRIDGE, y: fall }),
  RECT(95, 137, -17, -3, { name: 'gutter1', surf: SURF.ICE, y: slope('x', 97, 135, Y.nest, Y.turn), edge: { kind: 'gutter', h: 2.4, t: 0.8 } }),
  RECT(143, 157, 3, 67, { name: 'gutter2', surf: SURF.ICE, y: slope('z', 5, 63, Y.turn, Y.look), edge: { kind: 'gutter', h: 2.4, t: 0.8 } }),
];
const area = Object.fromEntries(areas.map((a) => [a.name, a]));
const { at, heightAt, maskAt } = ground(areas);
const surfaceAt = (x, z) => (Math.abs(x) < 10 && z > -16 && z < 6 ? SURF.TEE : at(x, z)?.surf ?? SURF.ROCK);

// ------------------------------------------------------------------ colliders
const { decks, wall, box, post } = boxKit();
outline(areas, heightAt, decks, { kind: 'log', h: 2.4, t: 1, slick: true, bounce: 0.8 });
const BANK = { h: 3, slick: true, bounce: 1.15 };
// The crates in the den turn a ball from the door at the bridge to the door at the trunk.
wall(-13, 94, 14, 121, { ...BANK, kind: 'crates', t: 1.6, y0: Y.den, y1: Y.den });
wall(136.6, -23, 163, 3.4, { ...BANK, kind: 'plankbank', t: 1.4, y0: Y.turn, y1: Y.turn });
post(TRUNK.x, TRUNK.z, TRUNK.core, 60, 'trunkcore', Y.trunk);
// The plank walk: three boards to weave round, open at alternate sides.
const gates = [{ z: 72, x0: WALK.x0, x1: 88.5 }, { z: 51, x0: 85.5, x1: WALK.x1 }, { z: 30, x0: WALK.x0, x1: 88.5 }];
for (const g of gates) wall(g.x0, g.z, g.x1, g.z, { kind: 'board', h: 2.6, t: 1, y0: fall(0, g.z), slick: true, bounce: 0.7 });
// A fork of the trunk stands between the bough and the walk.
wall(66, 88, 76, 88, { kind: 'board', h: 2.6, t: 1.2, y0: Y.trunk, slick: true, bounce: 0.8 });
const stool = { x: 20, z: 90, r: 2 };
post(stool.x, stool.z, stool.r, 3, 'stool', Y.den);
// The nest: speckled eggs that knock a ball about, with the mother bird off to one side.
const eggs = [[66, -14], [79, -3], [79, -18], [88, -6]].map(([x, z], v) => ({ x, z, y: Y.nest, r: 2.3, h: 5, kick: 14, v }));
// A bird bath stands square in the way of anything that comes straight down the gutter.
const telescope = { x: 161, z: 97, r: 1.7 }, birdbath = { x: 150, z: 82, r: 2.3 };
for (const p of [telescope, birdbath]) post(p.x, p.z, p.r, 6, 'post', Y.look);

// ------------------------------------------------------------------ moving parts, the catapult and the gutters
const SWING = { x: 0, y: 24, z: 63, len: 21.4 };
const DOOR = { x: 27.4, z: 100.8, len: 12.4 };
const SQUIRRELS = [-2.2, 1.9, 0.5].map((a, i) => ({ a, period: [4.6, 5.6, 5][i], offset: i * 0.35 }));
const movers = [
  { id: 'tyre', x: SWING.x, y: SWING.y, z: SWING.z, axis: { x: 0, y: 0, z: 1 }, swing: 0.62, period: 5, boxes: [{ x: 0, y: -SWING.len, z: 0, hx: 2.4, hy: 2.4, hz: 0.9 }] },
  { id: 'door', x: DOOR.x, y: Y.den, z: DOOR.z, axis: { x: 0, y: 1, z: 0 }, phase: 0.75, swing: 0.75, hold: 1.5, period: 6.5, boxes: [{ x: 0, y: 2.6, z: DOOR.len / 2, hx: 0.3, hy: 2.4, hz: DOOR.len / 2 - 0.2 }] },
  ...SQUIRRELS.map((s) => { const c = Math.cos(s.a), n = Math.sin(s.a); return { id: 'squirrel', a: s.a, x: TRUNK.x + c * 6, y: Y.trunk, z: TRUNK.z + n * 6, slide: { x: c * 13, y: 0, z: n * 13 }, piston: true, period: s.period, offset: s.offset, boxes: [{ x: 0, y: 1.8, z: 0, r: 2 }] }; }),
];
const pads = [{ x: 95, z: 115, r: 2.8, y: Y.trunk, to: { x: 150, z: -8, y: Y.turn }, T: 3.6 }];
const runs = [
  { ...area.gutter1, x: 1, z: 0, a: 22, max: 22 }, { ...area.gutter2, x: 0, z: 1, a: 20, max: 17 },
].map(({ x0, x1, z0, z1, x, z, a, max }) => ({ x0, x1, z0, z1, x, z, a, max }));
const ballPush = (x, z) => runs.find((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) || null;

const path = [[0, 0], [0, 107], [44, 107], [54, 98], [58, 84], [58, 14], [74, -10], [150, -10], [150, 70], [142, 95]];
const cartPath = [[0, 0], [0, 44], [0, 82], [4, 98], [16, 107], [30, 107], [50, 107], [56, 98], [59, 84], [58, 60], [58, 14], [66, -1], [73, -8], [88, -13], [98, -10], [130, -10], [146, -8], [150, 4], [150, 66], [145, 76], [143, 86]];
// The arrow follows whichever way down the ball is on.
const aims = [[area.rope1, [0, 106]], [area.den, [30, 107]], [area.rope2, [56, 104]], [area.bough, [60, 0]], [RECT(77, 97, 72, 91), [92, 70]], [RECT(77, 97, 51, 72), [81, 49]], [RECT(77, 97, 30, 51), [92, 28]], [RECT(77, 97, -7, 30), [82, 0]],
  [area.trunk, [58, 80]], [area.nest, [100, -10]], [area.gutter1, [150, -10]], [area.turn, [150, 10]], [area.tee, [0, 80]]];
const aimAt = (x, z) => { const hit = aims.find(([a]) => inside(a, x, z)); return hit ? { x: hit[1][0], z: hit[1][1] } : { x: hole.x, z: hole.z }; };

export default {
  ...PLAIN,
  id: 'treehouse', name: 'Treehouse', par: 6, theme: 'yard', music: 'green', decor: 'treehouse', loft: 0.2, roll: 0.8,
  describe: 'Golf in the top of the old oak. Beat the tyre swing, bank through the den, mind the squirrels, then pick the bare bough or the crooked planks.',
  look: {
    sky: ['#2f86e0', '#aee0ff', '#f2fbe0'], fog: ['#cdeaf2', 260, 950], sun: '#fff2cc', sunDir: [0.5, 0.75, -0.35], hemi: ['#eef9ff', '#7aa850', 1.1], sunI: 2.15,
    cliff: '#7a5433', clouds: { n: 18, y: [70, 120], color: '#ffffff' }, sea: true, flag: '#e8453a',
    surf: { [SURF.BRIDGE]: '#c89a62', [SURF.PATH]: '#b07a48', [SURF.TEE]: '#5fb85a', [SURF.FAIRWAY]: '#b99a5c', [SURF.GREEN]: '#7ed06a', [SURF.ROCK]: '#8a6242', [SURF.ICE]: '#8fa6b4' },
    tint(x, z, s) {
      if (s === SURF.GREEN && Math.hypot(x - LOOK.x, z - LOOK.z) > LOOK.r - 1.5) return '#8fa6b4'; // the gutter's end, under the rim
      const board = (v, list) => list[((Math.floor(v / 2) % list.length) + list.length) % list.length];
      if (s === SURF.BRIDGE) return board(z, ['#cfa066', '#c0915a', '#d6a970']);
      if (s === SURF.PATH) return inside(RECT(0, 20, 100, 114), x, z) ? (Math.floor(x / 4) & 1 ? '#d8574a' : '#f0c95a') : board(x, ['#a87444', '#b98352', '#9c6a3c']);
      if (s === SURF.ROCK) return board(x + Math.sin(z * 0.2) * 1.5, ['#7d5738', '#8d6543', '#74502f']);
      if (s === SURF.FAIRWAY) return board(Math.hypot(x - NEST.x, z - NEST.z), ['#b99a5c', '#a88a4e', '#c6a96c']);
      if (s === SURF.ICE) return '#93a9b6';
      return null;
    },
    swatch: 'linear-gradient(#aee0ff 40%, #5fae46 40% 66%, #c0915a 66%)',
  },
  length: Math.round(polyLen(path)), bounds: boundsOf(areas), tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, killY: -48, path, cartPath, aimAt,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, decks, posts: eggs, movers, pads, lowG: 1, ballPush,
  // For the decor module.
  areas, area, trunk: TRUNK, nest: NEST, lookout: LOOK, levels: Y, bough: { ...BOUGH, y: boughY }, knots, gates, eggs, telescope, birdbath, stool, swing: SWING, door: DOOR, sag1, sag2,
};
