// Dinosaur Valley: mini golf in the jungle, 66 million years ago. Drive through a giant ribcage, then pick a way
// to the nest: up the tail of a grazing longneck, along its back and down its neck, or round the side past a tar
// pit and under the swinging tail of a T. rex. Falling off the longneck costs you the slow long grass at its feet.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, noise2, lerp, smoothstep, mulberry32 } from '../math.js';
import { rect, disc, alongPath, rounded, contourWalls, scatter, post, inGate } from './wild.js';

const seed = 66;
const tee = { x: 0, z: 0 };
const hole = { x: 0, z: 187 };
const NEST_R = 16;
const MEADOW = 16.5;
const TRAIL_W = 8.5;
const trail = rounded([[-6, 78], [-28, 90], [-41, 116], [-37, 146], [-10, 170]]);
const TAR = { x: -31, z: 107, rx: 5, rz: 6 };
const bounds = { minX: -104, maxX: 82, minZ: -64, maxZ: 258 };

// The longneck: a ridge you can drive along. Height of its spine and half width of its flat back, by z.
const BACK = { z0: 90, z1: 168, up: 113, down: 138, top: 6.2 };
const backTop = (z) => BACK.top * Math.min(smoothstep(BACK.z0 - 4, BACK.up, z), 1 - smoothstep(BACK.down, BACK.z1 + 4, z));
const backHalf = (z) => (z < 126 ? lerp(3.6, 5.6, smoothstep(BACK.z0, 116, z)) : lerp(5.6, 3.6, smoothstep(136, 156, z)));
const onBack = (x, z) => z > BACK.z0 && z < BACK.z1 && Math.abs(x) < backHalf(z) + 0.3;

function out(x, z) {
  return Math.min(
    rect(x, z, -12, 12, -20, 84), rect(x, z, -MEADOW, MEADOW, 84, 174),
    alongPath(x, z, trail).d - TRAIL_W, disc(x, z, hole.x, hole.z, NEST_R),
  );
}
const tarE = (x, z) => Math.hypot((x - TAR.x) / TAR.rx, (z - TAR.z) / TAR.rz) + noise2(x / 3, z / 3, seed) * 0.08;

function heightAt(x, z) {
  const o = out(x, z);
  let h = smoothstep(2, 12, o) * (fbm(x / 18, z / 18, seed) * 2.6 + 0.8) + Math.min(34, (Math.max(0, o - 20) / 8) ** 2 * 1.8);
  // Its back is slightly dished, so a straight shot stays on.
  const w = backHalf(z), top = backTop(z), ax = Math.abs(x);
  if (top > 0) h = Math.max(h, (top - 0.55 * (top / BACK.top) * (1 - Math.min(1, ax / w) ** 2)) * (1 - smoothstep(w, w + 2, ax)));
  h -= 0.5 * (1 - smoothstep(0.5, 1, tarE(x, z)));
  h -= 0.6 * (1 - smoothstep(3.6, 12, Math.hypot(x - hole.x, z - hole.z)));
  return h;
}
function surfaceAt(x, z) {
  if (tarE(x, z) < 0.92) return SURF.SAND;
  if (Math.hypot(x - hole.x, z - hole.z) < NEST_R) return SURF.GREEN;
  if (Math.abs(x) < 12.8 && z > -16 && z < 7) return SURF.TEE;
  if (onBack(x, z)) return SURF.BRIDGE;
  if (alongPath(x, z, trail).d < TRAIL_W + 0.8) return SURF.PATH;
  if (z > BACK.z0 + 4 && z < 168) return SURF.ROUGH;
  return out(x, z) < 0.8 ? SURF.FAIRWAY : SURF.ROUGH;
}
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ && out(x, z) < 58;

const gates = [{ x: 12, z: 16, r: 4 }, { x: -12, z: 16, r: 4 }, { x: 16.5, z: 126, r: 4 }, { x: -50, z: 104, r: 4 }];
const decks = contourWalls({ out, bounds, heightAt, skip: (x, z) => inGate(gates, x, z) });

// The ribcage over the tee lane. The ribs stand closer together than a ball is wide, so balls run along them.
const RIBS = { z0: 28, n: 8, gap: 3.2, hw: 6.6, h: 9.5 };
for (let i = 0; i < RIBS.n; i++) for (const side of [-1, 1]) decks.push({ kind: 'rib', x: side * RIBS.hw, y: 2.8, z: RIBS.z0 + i * RIBS.gap, yaw: 0, pitch: 0, hx: 0.4, hy: 3.2, hz: 0.5, friction: 0.2 });
decks.push({ kind: 'spine', x: 0, y: RIBS.h, z: RIBS.z0 + ((RIBS.n - 1) * RIBS.gap) / 2, yaw: 0, pitch: 0, hx: 0.7, hy: 0.6, hz: (RIBS.n * RIBS.gap) / 2 + 1 });
// Scales along both edges of the longneck's back.
for (let z = 98; z < 160; z += 2.4) {
  const y0 = heightAt(backHalf(z - 1.2) - 0.3, z - 1.2), y1 = heightAt(backHalf(z + 1.2) - 0.3, z + 1.2);
  for (const side of [-1, 1]) {
    const x0 = side * backHalf(z - 1.2), x1 = side * backHalf(z + 1.2);
    decks.push({ kind: 'scale', x: (x0 + x1) / 2, y: (y0 + y1) / 2 + 0.35, z, yaw: Math.atan2(x1 - x0, 2.4), pitch: -Math.atan2(y1 - y0, 2.4), hx: 0.25, hy: 0.6, hz: 1.3, friction: 0.1 });
  }
}

// The T. rex stands beside the trail with its back to it, swishing its tail to and fro across the lane. The tail
// swings above the wall and above a cart's roof, but a ball stands tall enough to be swatted.
const REX = { x: -59, z: 128, tail: 18 };
const movers = [{
  id: 'rextail', x: REX.x, y: 3.4, z: REX.z, axis: { x: 0, y: 1, z: 0 }, swing: 0.75, period: 5.5, phase: 0,
  boxes: [{ x: REX.tail / 2, y: 0, z: 0, hx: REX.tail / 2, hy: 0.85, hz: 0.8 }],
}];

const props = [];
for (const [x, z] of [[-10.2, 114], [10.2, 114], [-10.2, 137], [10.2, 137]]) props.push(post('dinofoot', x, z, heightAt(x, z), 1.9, { high: 5 }));
for (const [x, z, r] of [[8.5, 194, 2], [-9.5, 191, 1.8], [2, 199.5, 1.9]]) props.push(post('egg', x, z, heightAt(x, z), r, { v: props.length }));
const rng = mulberry32(seed * 101);
const clearOfRex = (x, z) => Math.hypot(x - REX.x + 6, z - REX.z) > 16;
const wildOk = (min, max) => (x, z) => { const o = out(x, z); return o > min && o < max && maskAt(x, z) && clearOfRex(x, z); };
scatter(props, rng, bounds, heightAt, { kind: ['palm', 'palm', 'tree'], count: 90, pad: 7, s0: 1.1, s1: 1.8, ok: wildOk(6, 52) });
scatter(props, rng, bounds, heightAt, { kind: 'fern', count: 90, pad: 3, s0: 0.8, s1: 1.8, ok: wildOk(2.5, 34) });
scatter(props, rng, bounds, heightAt, { kind: ['bush', 'plant'], count: 70, pad: 3, s0: 0.9, s1: 1.5, ok: wildOk(2.5, 40) });
scatter(props, rng, bounds, heightAt, { kind: 'rock', count: 24, pad: 6, s0: 0.8, s1: 1.8, ok: wildOk(4, 46) });
scatter(props, rng, bounds, heightAt, { kind: 'grass', count: 70, pad: 1.6, s0: 0.9, s1: 1.4, ok: (x, z) => z > 96 && z < 166 && Math.abs(x) > 8.6 && Math.abs(x) < 15.5 });

export default {
  id: 'dino', name: 'Dinosaur Valley', par: 4, theme: 'dino', music: 'green', decor: 'dino',
  describe: 'Thread the giant ribcage, then ride a longneck: up the tail, along its back and down its neck into the nest. Or sneak round past the tar pit and a T. rex’s swinging tail.',
  length: 187, bounds, cell: 1.5,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) },
  killY: -30, waterY: null, ponds: [], lakes: [], waters: [],
  path: [[0, 0], [0, 170], [hole.x, hole.z]],
  cartPath: [[0, 14], [0, 66], ...trail.filter((p, i) => i > 2 && i % 3 === 0), [-4, 174], [hole.x, hole.z - 4]],
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, inWater: () => false,
  props, decks, movers, ribs: RIBS, rex: REX, back: { ...BACK, topAt: backTop, halfAt: backHalf }, trail,
  look: {
    sky: ['#3f9ad8', '#c9ecd8', '#fff0c0'], fog: ['#cfe6c4', 130, 560], sun: '#fff0c4', sunDir: [0.5, 0.8, -0.3], hemi: ['#eefbe0', '#5f8a4a', 1.1], sunI: 2.1,
    cliff: '#8a6a48', clouds: { n: 14, y: [80, 130], color: '#fffdf0' },
    surf: { [SURF.ROUGH]: '#3f8a3c', [SURF.FAIRWAY]: '#8fc24a', [SURF.GREEN]: '#d9b56a', [SURF.TEE]: '#c9793f', [SURF.PATH]: '#c69a62', [SURF.BRIDGE]: '#5fa8a0', [SURF.SAND]: '#1f1a22', [SURF.ROCK]: '#8a7a68' },
    flag: '#ff5a2c',
    swatch: 'linear-gradient(#c9ecd8 40%, #5fa8a0 40% 58%, #8fc24a 58% 80%, #c69a62 80%)',
  },
};
