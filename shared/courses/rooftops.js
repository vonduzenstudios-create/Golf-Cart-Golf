// Rooftop City: seven rooftops stepping down through a city at dusk, with nothing but the street between them. Hop the
// first gap off the kicker, beat the defenders on the basketball court, thread the cars on the parking deck, pick a toll
// lane, wait for the train, zigzag through the night market and dodge the wrecking ball on to the helipad. A roof fan in
// the corner of the court blows a ball straight to the station.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { smoothstep } from '../math.js';
import { boxKit, polyLen, funnel } from './boxkit.js';
import { RECT, DISC, inside, ground, outline, slope, aimer, boundsOf, PLAIN, CART_GAP } from './track.js';

const tee = { x: 0, z: 0 };
const hole = { x: 64, z: 190 };
const Y = { court: -4, deck: -8, station: -16, pad: -18.4 };
const kicker = (x, z) => 1.9 * smoothstep(49, 60.5, z) * (1 - smoothstep(1.5, 4.4, x));
const HELI = { x: 60, z: 190, r: 23, y: Y.pad };
const roofs = [
  RECT(-15, 15, -21, 61, { name: 'tee', surf: SURF.FAIRWAY, y: kicker }),
  RECT(-51, 15, 73, 113, { name: 'court', surf: SURF.TEE, y: Y.court }),
  RECT(-125, -63, 73, 113, { name: 'deck', surf: SURF.PATH, y: Y.deck }),
  RECT(-125, -75, 171, 209, { name: 'station', surf: SURF.PATH, y: Y.station }),
  RECT(-61, 27, 171, 209, { name: 'market', surf: SURF.FAIRWAY, y: Y.station }),
];
const pad = DISC(HELI.x, HELI.z, HELI.r, { name: 'pad', surf: SURF.GREEN, y: (x, z) => Y.pad + funnel(hole, x, z, 0.6, 11) });
const TRACK = RECT(-75, -61, 171, 209, { name: 'track', surf: SURF.ROCK, y: Y.station, edge: null });
const RAMP = RECT(-125, -99, 113, 171, { name: 'ramp', surf: SURF.BRIDGE, y: slope('z', 115, 169, Y.deck, Y.station) });
const bridges = [
  RECT(5, 13, 61, 73, { axis: 'z', a: 61, b: 73, y0: 0, y1: Y.court }),
  RECT(-63, -51, 77, 87, { axis: 'x', a: -51, b: -63, y0: Y.court, y1: Y.deck }),
  RECT(-63, -51, 97, 103, { axis: 'x', a: -51, b: -63, y0: Y.court, y1: Y.deck, girder: true }),
  RECT(27, 39, 185, 195, { axis: 'x', a: 27, b: 38, y0: Y.station, y1: Y.pad }),
].map((b) => ({ ...b, surf: SURF.BRIDGE, edge: null, y: slope(b.axis, b.a, b.b, b.y0, b.y1) }));
const areas = [pad, ...roofs, TRACK, RAMP, ...bridges];
const { at, heightAt, maskAt } = ground(areas);
const surfaceAt = (x, z) => (Math.abs(x) < 10 && z < 8 ? SURF.TEE : at(x, z)?.surf ?? SURF.ROCK);

// ------------------------------------------------------------------ parapets and rooftop clutter
const { decks, wall, box, post } = boxKit();
// Low walls everywhere except where the ball is meant to leave the first roof, land on the second, and cross the tracks.
outline(areas, heightAt, decks, { kind: 'parapet', h: 2.2, slick: true, bounce: 0.75, open: [{ x: -5, z: 61, r: 10.1 }, { x: -5, z: 73, r: 10.1 }] });
for (const b of bridges) for (const s of [0, 1]) {
  if (b.girder) continue; // the girder is a tightrope
  const y0 = b.y0, y1 = b.y1, o = { kind: 'handrail', h: 1.4, t: 0.3, y0, y1, slick: true };
  if (b.axis === 'z') { const x = s ? b.x1 - 0.2 : b.x0 + 0.2; wall(x, b.a, x, b.b, o); } else { const z = s ? b.z1 - 0.2 : b.z0 + 0.2; wall(b.a, z, b.b, z, o); }
}
const BANK = { kind: 'bank', h: 2.8, slick: true, bounce: 0.95 };
wall(-3, 112.6, 14.6, 95, { ...BANK, y0: Y.court });
wall(-124.6, 91, -107, 73.4, { ...BANK, y0: Y.deck });
wall(-124.6, 191, -107, 208.6, { ...BANK, y0: Y.station });
const acs = [[-6, 22, 0, 0.2], [6, 15, 0, -0.1], [4, 38, 0, 0.35], [-41.5, 110.4, Y.court, 0], [-20, 77.5, Y.court, 0]].map(([x, z, y, yaw]) => ({ x, z, y, yaw }));
for (const a of acs) box(a.x, a.y + 1.4, a.z, 1.8, 1.4, 1.5, 'ac', a.yaw, { bounce: 0.6 });
const TOWER = { x: -39, z: 91, y: Y.court, r: 2.6 };
post(TOWER.x, TOWER.z, TOWER.r, 9, 'tower', TOWER.y);
// Parked cars line the deck.
const parked = [[-68, 109, 0], [-84, 109, 0], [-97, 109, 0], [-84, 77, Math.PI], [-97, 77, Math.PI]].map(([x, z, yaw], i) => ({ x, z, y: Y.deck, yaw, i }));
for (const c of parked) box(c.x, c.y + 1.3, c.z, 2.1, 1.3, 4, 'parked', c.yaw);
// The toll booth in the middle of the ramp splits it into two lanes.
const TOLL = { x: -112, z: 142, y: heightAt(-112, 142) };
wall(TOLL.x, 124, TOLL.x, 160, { kind: 'median', h: 2.2, t: 1.2, y0: heightAt(TOLL.x, 124), y1: heightAt(TOLL.x, 160), slick: true });
box(TOLL.x, TOLL.y + 2.6, TOLL.z, 1.7, 2.8, 2.4, 'booth');
// Night market: rows of stalls with an opening at alternate ends (and a cart door in the middle).
const STALL_GAP = CART_GAP + 0.4;
const rows = [{ x: -38, z0: 171, z1: 196 }, { x: -12, z0: 184, z1: 209 }];
for (const r of rows) wall(r.x, r.z0, r.x, r.z1, { kind: 'stall', h: 2.6, t: 3, y0: Y.station, slick: true, gaps: [[12.5 - STALL_GAP / 2, 12.5 + STALL_GAP / 2]] });
wall(15, 171.4, 26.6, 182, { ...BANK, y0: Y.station, kind: 'neon' });
// The buildings themselves: a ball that falls short bounces off the wall on its way down.
const DEPTH = 45;
for (const r of [...roofs, RAMP]) { const top = Math.min(heightAt((r.x0 + r.x1) / 2, r.z0 + 1), heightAt((r.x0 + r.x1) / 2, r.z1 - 1)) - (r.name === 'tee' ? 0 : 0); box((r.x0 + r.x1) / 2, Math.min(top, r.name === 'tee' ? 0 : top) - DEPTH / 2 - 0.6, (r.z0 + r.z1) / 2, (r.x1 - r.x0) / 2, DEPTH / 2, (r.z1 - r.z0) / 2, 'tower-block'); }
post(HELI.x, HELI.z, HELI.r - 0.3, DEPTH, 'tower-block', Y.pad - DEPTH - 0.9);

// ------------------------------------------------------------------ the roof fan and everything that moves
const pads = [{ x: -46.6, z: 108.6, r: 2.6, y: Y.court, to: { x: -98, z: 186, y: Y.station }, T: 3.2 }];
const CRANE = { x: 33, y: 5.5, z: 190, len: 21.4, r: 2.1 };
const movers = [];
[[-18, 82, 20, 5, 0], [-30, 84, 20, 6.2, 0.5]].forEach(([x, z, d, period, offset], i) => movers.push({ id: 'defender' + i, part: 'defender', x, y: Y.court + 2, z, slide: { x: 0, y: 0, z: d }, period, offset, boxes: [{ x: 0, y: 0, z: 0, hx: 0.8, hy: 1.9, hz: 2 }] }));
[[-76, 82, 22, 6, 0], [-90.5, 83, 20, 7, 0.4], [-104, 83, 24, 5.4, 0.7]].forEach(([x, z, d, period, offset], i) => movers.push({ id: 'car' + i, part: 'car', x, y: Y.deck + 1.5, z, slide: { x: 0, y: 0, z: d }, period, offset, boxes: [{ x: 0, y: 0, z: 0, hx: 2, hy: 1.35, hz: 3.8 }] }));
// Toll bars swing open down the ramp and shut again, one lane open while the other is closed.
const BAR = 10.2;
for (const s of [-1, 1]) movers.push({ id: 'bar' + s, part: 'bar', side: s, len: BAR, x: TOLL.x + s * 1.2, y: TOLL.y + 1.5, z: TOLL.z, axis: { x: 0, y: 1, z: 0 }, phase: -s * 0.68, swing: 0.68, hold: 1.6, period: 7, boxes: [{ x: s * (BAR / 2), y: 0, z: 0, hx: BAR / 2, hy: 0.45, hz: 0.35 }] });
// The train rattles through between the two platforms, there and back.
const TRAIN = { x: -68, z: 190, half: 22, run: 150 };
movers.push({ id: 'train', part: 'train', x: TRAIN.x, y: Y.station + 3.3, z: TRAIN.z - TRAIN.run, slide: { x: 0, y: 0, z: TRAIN.run * 2 }, period: 16, half: TRAIN.half, boxes: [{ x: 0, y: 0, z: 0, hx: 3.6, hy: 2.9, hz: TRAIN.half }] });
movers.push({ id: 'wrecker', part: 'wrecker', x: CRANE.x, y: CRANE.y, z: CRANE.z, axis: { x: 1, y: 0, z: 0 }, swing: 0.5, period: 5.2, len: CRANE.len, r: CRANE.r, boxes: [{ x: 0, y: -CRANE.len, z: 0, hx: CRANE.r * 0.95, hy: CRANE.r * 0.95, hz: CRANE.r * 0.95 }] });

const path = [[0, -10], [0, 90], [-112, 90], [-112, 190], [-64, 190], [-38, 202], [-12, 178], [20, 190], [64, 190]];
const cartPath = [[0, 10], [0.5, 27], [9, 36], [9, 48], [9, 62], [9, 76], [-4, 84], [-28, 82], [-50, 82], [-66, 82], [-88, 93], [-108, 95], [-118, 108], [-118, 128], [-118, 165], [-112, 182], [-96, 190], [-76, 190], [-58, 184], [-48, 183.5], [-31, 183.5], [-21, 196.5], [-3, 196.5], [6, 193], [28, 190], [40, 190], [56, 190]];
const look = {
  sky: ['#6f68c4', '#f7a8b8', '#ffd9a0'], fog: ['#b0698f', 200, 820], sun: '#ffd0a0', sunDir: [-0.5, 0.62, 0.45], hemi: ['#ffe0ee', '#5a4a86', 1.15], sunI: 1.9,
  cliff: '#7a5a70', clouds: { n: 16, y: [60, 120], color: '#ffb3b8' }, sea: true,
  surf: { [SURF.ROCK]: '#6a6780', [SURF.PATH]: '#c9785a', [SURF.FAIRWAY]: '#5bb87a', [SURF.GREEN]: '#4a5670', [SURF.TEE]: '#ff8a5a', [SURF.BRIDGE]: '#a59bab' },
  flag: '#ffd23f', swatch: 'linear-gradient(#e0719a 35%, #ffc27a 35% 45%, #3a3560 45% 70%, #5bb87a 70%)',
};
const aimAt = aimer([
  [RECT(-15, 15, -30, 61), [-5, 66]], [RECT(-51, 15, 61, 113), [-52, 82]], [RECT(-100, -51, 73, 113), [-112, 92]], [RECT(-125, -99, 73, 171), [-118, 172]],
  [RECT(-125, -61, 171, 209), [-50, 203]], [RECT(-61, -36.5, 171, 209), [-34, 202.5]], [RECT(-36.5, -11, 171, 209), [-9, 177.5]], [RECT(-11, 36, 171, 209), [38, 190]],
], hole);

export default {
  ...PLAIN,
  id: 'rooftops', name: 'Rooftop City', par: 7, theme: 'city', music: 'sky', look, decor: 'rooftops', loft: 0.2,
  describe: 'Hop from roof to roof across a whole city block: basketball, a busy parking deck, toll lanes, a train, a night market and a wrecking ball. It is a long way down.',
  length: Math.round(polyLen(path) - 10), bounds: boundsOf(areas),
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, killY: -58, path, cartPath, aimAt,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt,
  decks, movers, pads, lowG: 1, areas, roofs, ramp: RAMP, helipad: HELI, bridges, waterTower: TOWER, acs, parked, toll: TOLL, rows, train: TRAIN, crane: CRANE, levels: Y,
  inPit: (x, z) => inside(TRACK, x, z),
};
