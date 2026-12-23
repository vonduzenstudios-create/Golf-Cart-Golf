// Mad Science Lab: steel platforms over a vat of glowing acid. The tee lane ends in a choice of three ways on. The
// left teleporter, guarded by a swinging electrode, comes out right beside the cup. The right one comes out past the
// centrifuge in the big petri dish. The bridge in the middle is safe, but leads straight into the centrifuge.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { smoothstep, qYaw } from '../math.js';
import { boxKit, polyLen, funnel } from './boxkit.js';

const tee = { x: 0, z: 0 };
const hole = { x: 0, z: 164 };
const DECK = { hw: 13, z0: -18, z1: 57 };
const DISH = { x: 0, z: 98, r: 27 };
const PAD = { x: 0, z: 160, r: 19.5 };
const bridges = [{ hw: 4.6, z0: 56, z1: 74 }, { hw: 5, z0: 122, z1: 143 }];
const ACID_Y = -4.5;

const dDish = (x, z) => Math.hypot(x - DISH.x, z - DISH.z), dPad = (x, z) => Math.hypot(x - PAD.x, z - PAD.z);
const onDeck = (x, z) => Math.abs(x) < DECK.hw && z > DECK.z0 && z < DECK.z1;
const onBridge = (x, z) => bridges.some((b) => Math.abs(x) < b.hw && z > b.z0 && z < b.z1);
const maskAt = (x, z) => onDeck(x, z) || dDish(x, z) < DISH.r || dPad(x, z) < PAD.r || onBridge(x, z);

function heightAt(x, z) {
  if (dPad(x, z) < PAD.r + 2) return funnel(hole, x, z);
  // The petri dish is gently hollow, so balls drift in towards the centrifuge.
  return -1.2 * (1 - smoothstep(7, 23, dDish(x, z)));
}

// ------------------------------------------------------------------ teleporters
const gate = (x, z, yaw) => ({ x, y: 0, z, yaw });
const portals = [
  { ...gate(8.6, 53, 0), r: 2.9, color: '#c04bff', to: gate(11.5, 148, Math.atan2(hole.x - 11.5, hole.z - 148)) },
  { ...gate(-8.6, 53, 0), r: 2.9, color: '#35e0ff', to: gate(-18, 106, Math.atan2(18, 126 - 106)) },
];

function surfaceAt(x, z) {
  if (!maskAt(x, z)) return SURF.ROCK;
  if (dPad(x, z) < PAD.r) return SURF.GREEN;
  if (dDish(x, z) < DISH.r) return SURF.FAIRWAY;
  if (onBridge(x, z) && !onDeck(x, z)) return SURF.BRIDGE;
  if (Math.abs(x) < 10 && z < 8) return SURF.TEE;
  return SURF.FAIRWAY;
}

// ------------------------------------------------------------------ walls and flasks
const { decks, wall, ring, post } = boxKit();
wall(-12.5, -17.5, 12.5, -17.5);
for (const s of [-1, 1]) {
  wall(s * 12.5, -17.5, s * 12.5, 56.5);
  wall(s * 12.5, 56.5, s * 4.6, 56.5);
  // Splash guards: tall glass over the walls beside the flasks, where a ball can ricochet sideways.
  wall(s * 12.5, 12, s * 12.5, 56.5, { kind: 'glass', h: 7, t: 0.4 });
  wall(s * 4.4, 56.5, s * 4.4, 72, { kind: 'rail', h: 1.3, t: 0.4 });
  wall(s * 4.8, 124, s * 4.8, 141.5, { kind: 'rail', h: 1.3, t: 0.4 });
}
for (const d of decks) if (d.kind === 'rail') d.kind = 'piperail';
const near = (a, b, w) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < w;
ring(DISH.x, DISH.z, 26.4, { n: 60, h: 2.6, kind: 'glass', skip: (a) => near(a, Math.PI / 2, 0.17) || near(a, -Math.PI / 2, 0.17) });
ring(PAD.x, PAD.z, 18.9, { n: 44, kind: 'glass', h: 2.4, skip: (a) => near(a, -Math.PI / 2, 0.25) });
// Bubbling flasks stand about the tee lane as bumpers.
const flasks = [[0, 22, 2.3, '#7dff4a'], [-7.6, 33, 1.9, '#ff5ad1'], [6.6, 32, 1.9, '#ffb52e'], [-1, 44, 1.7, '#49c8ff']].map(([x, z, r, color]) => ({ x, z, r, color }));
for (const f of flasks) post(f.x, f.z, f.r, 3.4, 'flask');

// ------------------------------------------------------------------ machines
const ROTOR = { arms: 3, len: 13.5 };
const rotorBoxes = [];
for (let k = 0; k < ROTOR.arms; k++) {
  const a = (k / ROTOR.arms) * Math.PI * 2, c = ROTOR.len / 2 + 0.6;
  rotorBoxes.push({ x: Math.sin(a) * c, y: 0, z: Math.cos(a) * c, hx: 0.7, hy: 1.25, hz: ROTOR.len / 2 - 0.6, q: qYaw(a) });
}
rotorBoxes.push({ x: 0, y: 0.4, z: 0, hx: 1.6, hy: 1.7, hz: 1.6 });
const PEND = { len: 10.4, r: 1.5 };
const movers = [
  { id: 'rotor', part: 'rotor', x: DISH.x, y: 0.45, z: DISH.z, axis: { x: 0, y: 1, z: 0 }, spin: 0.75, ...ROTOR, boxes: rotorBoxes },
  { id: 'electrode', part: 'electrode', x: 8.2, y: 12.4, z: 44, axis: { x: 0, y: 0, z: 1 }, swing: 0.62, period: 3.4, ...PEND, boxes: [{ x: 0, y: -PEND.len, z: 0, hx: PEND.r, hy: PEND.r, hz: PEND.r * 0.8 }, { x: 0, y: -PEND.len / 2, z: 0, hx: 0.2, hy: PEND.len / 2 - 1, hz: 0.2 }] },
];

const path = [[0, -10], [0, 98], [0, 164]];
const cartPath = [[0, 8], [5.4, 20], [0, 33], [3.6, 44], [0, 54], [0, 74], [-10, 80], [-20, 92], [-20, 104], [-11, 118], [0, 126], [0, 141], [0, 154]];
const look = {
  sky: ['#070b12', '#12303a', '#1f6b4a'], fog: ['#143a36', 120, 520], sun: '#d6ffe8', sunDir: [0.35, 0.85, -0.4], hemi: ['#b8ffe0', '#3a2a66', 1.2], sunI: 1.5,
  cliff: '#39424f', clouds: { n: 0 }, night: true, sea: true, aurora: false,
  surf: { [SURF.ROCK]: '#39424f', [SURF.PATH]: '#7fb8c4', [SURF.FAIRWAY]: '#5a6b8c', [SURF.GREEN]: '#48c79a', [SURF.TEE]: '#8f6bd6', [SURF.BRIDGE]: '#8a94a6' },
  flag: '#9dff3a', swatch: 'linear-gradient(#12303a 40%, #c04bff 40% 48%, #5a6b8c 48% 78%, #7dff4a 78%)',
};

export default {
  id: 'lab', name: 'Mad Science Lab', par: 3, theme: 'lab', music: 'haunted', look, decor: 'lab',
  describe: 'Teleporters, a swinging electrode and a giant centrifuge over a vat of acid. Thread the purple portal for a shot at a hole in one.',
  length: Math.round(polyLen(path) - 10), bounds: { minX: -30, maxX: 30, minZ: -20, maxZ: 182 }, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) },
  killY: ACID_Y - 2.5, acidY: ACID_Y, waterY: null, waters: [], ponds: [], lakes: [], path, cartPath,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, inWater: () => false,
  props: [], decks, movers, portals, flasks, dish: DISH, pad: PAD, deck: DECK, bridges,
};
