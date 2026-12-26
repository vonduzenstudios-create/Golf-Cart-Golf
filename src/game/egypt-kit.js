// Models shared by the Egypt holes built on puzzle.js (Nile Crossing, The Unfinished Pyramid, Temple of the Sun, The
// Pharaoh's Board Game). Each one is drawn with a Kit at the origin, standing on y = 0 and facing +z unless it says
// otherwise; place it with kit.within(mat4(...), () => model(kit)).
import * as THREE from 'three';
import { Kit, mat4, merge, slab, hash, sheet, build, instances, glowMat } from './puzzle-kit.js';

export const STONE = ['#e2bf86', '#d6b077', '#ecca94', '#cba269'];
export const C = { gold: '#ffc933', amber: '#e09a14', blue: '#1f56c4', teal: '#1f9e95', red: '#c9452f', ink: '#2b2420', cream: '#f6ecd2', wood: '#8a5a2c', plank: '#b07a42', rope: '#c9a868', reed: '#a9b04a', skin: '#b97a4a', white: '#fbf5e6' };
const BAND = [C.blue, C.gold, C.red, C.teal];

/** A unit wall (see walls() in puzzle-kit): a course of stone, a painted frieze with glyphs, and a coping. */
export function friezeWall({ body = STONE[0], foot = STONE[3], cap = STONE[2], band = C.blue, dots = [C.gold, C.cream, C.red], top = 0.86 } = {}) {
  const k = new Kit();
  [-0.62, 0, 0.62].forEach((z, i) => k.box(0, 0.4, z, 2.3, 0.2, 0.26, dots[i % dots.length]));
  return merge([slab(-1, 1, 1, body), slab(-1, -0.3, 1.14, foot), slab(0.24, 0.56, 1.08, band), slab(0.56, 0.62, 1.18, C.gold), slab(0.18, 0.24, 1.18, C.gold), slab(top, 1.06, 1.35, cap), ...k.parts]);
}

export function obelisk(k, h = 14, r = 1.5, { body = STONE[1], tip = C.gold } = {}) {
  k.box(0, 0.4, 0, r * 2.5, 0.8, r * 2.5, STONE[3]).box(0, 1, 0, r * 2.1, 0.5, r * 2.1, STONE[2]);
  k.cyl(0, 1.2 + h / 2, 0, r * 0.72, r * 1.25, h, body, 4, 0, Math.PI / 4).cyl(0, 1.2 + h + r * 0.55, 0, 0.02, r * 0.74, r * 1.1, tip, 4, 0, Math.PI / 4);
  for (let s = 0; s < 4; s++) k.within(mat4(0, 0, 0, 0, (s * Math.PI) / 2, 0), () => {
    for (let i = 0; i < Math.floor(h / 1.5); i++) { const y = 2.4 + i * 1.45, w = r * (0.88 - (0.37 * (y - 1.2)) / h); k.box(0, y, w, [0.9, 0.3, 0.7][i % 3] * r * 0.6, [0.2, 0.75, 0.42][i % 3], 0.12, BAND[i % 4]); }
  });
}

/** A temple column h high with a painted shaft and an open flower on top. */
export function lotusColumn(k, h = 11, r = 1.5, { shaft = STONE[2], flower = C.teal, tip = C.gold } = {}) {
  k.cyl(0, 0.3, 0, r * 1.25, r * 1.35, 0.6, STONE[3], 18).lathe(0, 0.6, 0, [[r * 1.02, 0], [r * 1.05, 0.8], [r * 0.95, h * 0.45], [r * 0.82, h * 0.78]], shaft, 18);
  for (const [y, c] of [[0.12, C.red], [0.16, C.gold], [0.42, C.blue], [0.46, C.gold], [0.5, C.red], [0.74, C.blue], [0.77, C.gold]]) k.cyl(0, 0.6 + h * y, 0, r * 1.02, r * 1.05, h * 0.028, c, 18);
  k.lathe(0, h * 0.78, 0, [[r * 0.8, 0], [r * 0.9, h * 0.05], [r * 1.65, h * 0.15], [r * 1.5, h * 0.165], [0, h * 0.165]], flower, 18);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; k.within(mat4(Math.sin(a) * r * 1.14, h * 0.855, Math.cos(a) * r * 1.14, 0.55, a, 0), () => k.ball(0, 0, 0, r * 0.3, i % 2 ? tip : C.cream, 1.9, 0.3)); }
  k.box(0, h * 0.965, 0, r * 2.1, h * 0.07, r * 2.1, STONE[2]);
}

/** A ram-headed sphinx lying on a plinth, 5.2 long. */
export function ramSphinx(k) {
  const c = '#e9d3a6', d = '#d8bd88';
  k.box(0, 0.35, 0, 3, 0.7, 5.2, STONE[3]).box(0, 0.75, 0, 2.8, 0.16, 5, C.gold);
  k.ball(0, 1.75, -0.5, 1.05, c, 0.95, 1.75).ball(0, 2, 0.9, 1, c, 1.05, 0.95);
  for (const s of [-1, 1]) {
    k.round(s * 0.72, 1.15, 1.6, 0.62, 0.6, 1.9, 0.25, d).ball(s * 0.72, 1.15, 2.5, 0.38, d).ball(s * 0.95, 1.5, -1.5, 0.75, c, 1, 1.3).round(s * 1.05, 1.1, -1.1, 0.5, 0.45, 1.6, 0.2, d);
    // Curling horns.
    k.tube([[s * 0.35, 3.65, 1], [s * 0.95, 3.7, 0.6], [s * 1.2, 3.1, 0.75], [s * 1, 2.65, 1.25], [s * 0.78, 2.9, 1.5]], 0.2, C.amber, 14, 7).ball(s * 0.38, 3.3, 1.72, 0.12, C.ink);
  }
  k.lathe(0, 2.2, 0.75, [[0.95, 0], [0.75, 0.6], [0.6, 1]], C.blue, 14).ball(0, 3.3, 1.15, 0.62, c, 1, 1.05).round(0, 3, 1.8, 0.62, 0.55, 0.9, 0.22, d).box(0, 2.93, 2.28, 0.3, 0.1, 0.06, C.ink);
  k.tube([[0, 1.7, -2.1], [0.9, 1.3, -2.3], [1.3, 1.1, -1.6]], 0.13, d, 8, 6).cyl(0, 4.2, 0.9, 0.55, 0.55, 0.14, C.gold, 18, Math.PI / 2);
}

/** A seated king about 12 high. */
export function colossus(k, { body = STONE[1], cloth = C.cream } = {}) {
  k.box(0, 0.6, 0, 6, 1.2, 7.4, STONE[3]).round(0, 3, -1.3, 4.8, 3.8, 3.8, 0.2, STONE[0]).round(0, 5.6, -3, 4.8, 3.6, 0.8, 0.2, STONE[0]).box(0, 1.35, 0, 6.1, 0.25, 7.5, C.gold);
  for (const s of [-1, 1]) {
    k.round(s * 1, 2.6, 2, 1.2, 3.2, 1.2, 0.4, body).round(s * 1, 1.5, 2.6, 1.25, 0.6, 2.2, 0.25, body).round(s * 1, 4.5, 0.6, 1.5, 1.3, 4, 0.5, cloth);
    k.round(s * 2.05, 6.9, -1.4, 1, 2.9, 1.2, 0.45, body).round(s * 1.75, 5.4, 0.3, 0.9, 0.8, 3, 0.35, body).ball(s * 1.4, 5.4, 1.8, 0.5, body).torus(s * 2.05, 6.3, -1.4, 0.62, 0.14, C.gold);
  }
  k.lathe(0, 4.8, -1.4, [[1.5, 0], [1.35, 1.3], [1.9, 3.2], [0.8, 3.7]], body, 16).lathe(0, 7.6, -1.4, [[1.9, 0], [1.75, 0.5], [0.8, 0.95]], C.blue, 18).torus(0, 7.7, -1.4, 1.75, 0.13, C.gold);
  // Head with the striped headcloth.
  k.ball(0, 9.6, -1.1, 1.05, body, 1.18).round(0, 8.6, -0.05, 0.28, 0.95, 0.28, 0.1, C.blue);
  for (let i = 0; i < 7; i++) k.round(0, 10.6 - i * 0.4, -1.75, 2.3 + i * 0.2, 0.41, 1.5, 0.12, i % 2 ? C.gold : C.blue);
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) k.round(s * 1.35, 8.2 - i * 0.36, -0.7, 0.66, 0.37, 0.55, 0.1, i % 2 ? C.gold : C.blue); k.ball(s * 0.4, 9.75, -0.18, 0.17, C.white, 0.6).ball(s * 0.4, 9.75, -0.05, 0.09, C.ink).box(s * 0.42, 10.02, -0.12, 0.5, 0.08, 0.1, C.ink); }
  k.ball(0, 10.7, -1.25, 1.12, C.gold, 0.55).ball(0, 9.45, 0, 0.16, body, 1.4).box(0, 9.12, -0.12, 0.42, 0.09, 0.12, '#8a4a34').tube([[0, 10.6, -0.25], [0, 11.2, 0.15], [0, 11.6, -0.05]], 0.13, C.teal, 8, 6);
}

export function jar(k, { body = '#b8623c', band = C.blue, h = 3, r = 1.25 } = {}) {
  const H = h / 3, w = r / 1.25;
  k.lathe(0, 0, 0, [[0, 0], [0.55 * w, 0.02], [0.95 * w, 0.6 * H], [1.25 * w, 1.5 * H], [0.95 * w, 2.25 * H], [0.45 * w, 2.6 * H], [0.5 * w, 2.85 * H], [0.68 * w, 3 * H], [0.5 * w, 3 * H], [0.3 * w, 2.7 * H]], body, 18);
  k.lathe(0, 0, 0, [[1.255 * w, 1.38 * H], [1.27 * w, 1.5 * H], [1.2 * w, 1.72 * H]], band, 18).lathe(0, 0, 0, [[1.14 * w, 1.85 * H], [1.05 * w, 2.08 * H]], C.cream, 18);
}
export function crate(k, s = 1.4) { k.box(0, s / 2, 0, s, s, s, C.plank); for (const y of [0.1, 0.9]) k.box(0, s * y, 0, s * 1.06, s * 0.14, s * 1.06, C.wood); for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(x * s * 0.47, s / 2, z * s * 0.47, s * 0.13, s, s * 0.13, C.wood); }
/** Papyrus: a clump of stems with feathery heads. */
export function papyrus(k, n = 9, seed = 1) {
  for (let i = 0; i < n; i++) {
    const a = hash(i, seed) * 6.28, r = 0.2 + hash(i, seed + 1) * 0.9, h = 2.4 + hash(i, seed + 2) * 1.9, lean = 0.5 + hash(i, seed + 3) * 0.7, x = Math.cos(a), z = Math.sin(a);
    k.tube([[x * r, 0, z * r], [x * (r + lean * 0.3), h * 0.55, z * (r + lean * 0.3)], [x * (r + lean), h, z * (r + lean)]], 0.07, '#5f9a3a', 4, 4);
    k.lathe(x * (r + lean), h - 0.1, z * (r + lean), [[0.05, 0], [0.62, 0.5], [0.5, 0.62], [0, 0.4]], i % 3 ? '#9cc24a' : '#c9d05a', 7);
  }
}
export function brazier(k, h = 2.4) { for (let i = 0; i < 3; i++) { const a = (i / 3) * 6.28; k.rod([Math.cos(a) * 0.8, 0, Math.sin(a) * 0.8], [Math.cos(a) * 0.35, h - 0.3, Math.sin(a) * 0.35], 0.09, C.amber); } k.lathe(0, h - 0.5, 0, [[0.2, 0], [0.8, 0.35], [0.95, 0.75], [0.8, 0.75], [0, 0.5]], C.gold, 14); }

/** A river boat, 13 long along +z, with a lateen sail. */
export function felucca(k, sail = C.white, trim = C.red) {
  const hull = (y, w, l) => Array.from({ length: 17 }, (_, i) => { const t = (i / 16) * 2 - 1; return [Math.sqrt(Math.max(0, 1 - Math.abs(t) ** 2.6)) * w, y + t * t * t * t * 0.9, t * l]; });
  for (const s of [-1, 1]) for (const [a, b, c] of [[hull(-0.6, 0.7, 5.6), hull(0.2, 1.55, 6.3), C.wood], [hull(0.2, 1.55, 6.3), hull(0.85, 1.75, 6.6), C.cream]]) {
    const v = []; for (let i = 0; i < 16; i++) { const p = (q) => [q[0] * s, q[1], q[2]], A = p(a[i]), B = p(a[i + 1]), D = p(b[i]), E = p(b[i + 1]); v.push(...(s > 0 ? [...A, ...D, ...B, ...B, ...D, ...E] : [...A, ...B, ...D, ...B, ...E, ...D])); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(v.length), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((v.length / 3) * 2), 2)); k.add(g, c);
    k.tube(b.filter((_, i) => i % 2 === 0).map((p) => [p[0] * s, p[1], p[2]]), 0.13, trim, 16, 5);
  }
  k.box(0, 0.35, 0, 2.6, 0.12, 8.6, C.plank).box(0, 0.7, -2.6, 2.9, 0.16, 0.7, C.wood).cyl(0, 4.4, 1, 0.13, 0.18, 8.4, C.wood, 8).rod([0.1, 2.4, 5.4], [0.1, 13, -2.4], 0.11, C.wood);
  k.slab([[-5.3, 2.5], [2.3, 12.8], [4.4, 2.2]], 0.1, sail, mat4(0.25, 0, 0, 0, Math.PI / 2, 0), { bevel: 0 });
}

/** A crocodile from nose (+z) to tail, about 7 long; the collider covers its head and shoulders. */
export function crocodile(k) {
  const g = '#6f9a45', d = '#557a36', b = '#d8d39a';
  k.ball(0, 0.15, -1, 1.15, g, 0.62, 1.9).ball(0, -0.15, -1, 1, b, 0.55, 1.8).round(0, 0.05, 1.1, 1.5, 0.75, 1.7, 0.3, g).round(0, 0.2, 2.5, 1.05, 0.4, 2, 0.18, g).round(0, -0.3, 2.35, 1, 0.26, 1.9, 0.12, d);
  for (const s of [-1, 1]) {
    k.ball(s * 0.5, 0.62, 1.25, 0.34, g).ball(s * 0.58, 0.68, 1.5, 0.2, '#ffd84a').ball(s * 0.6, 0.7, 1.68, 0.09, C.ink).ball(s * 0.28, 0.45, 3.35, 0.16, d);
    for (let i = 0; i < 6; i++) k.cyl(s * 0.48, -0.08, 1.8 + i * 0.29, 0.02, 0.1, 0.28, C.white, 5, Math.PI);
    for (const z of [0.2, -2.2]) k.rod([s * 0.8, 0, z], [s * 1.5, -0.6, z + 0.35], 0.27, d).ball(s * 1.6, -0.72, z + 0.6, 0.32, d, 0.5, 1.2);
  }
  k.within(mat4(0, 0, -2.4, -Math.PI / 2 - 0.06, 0, 0, 1, 1, 0.6), () => k.lathe(0, 0, 0, [[0.95, 0], [0.62, 1.3], [0.3, 2.6], [0.03, 3.8]], g, 9));
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) k.cyl(s * 0.32, 0.84 - Math.abs(i - 2.5) * 0.05, -2.6 + i * 0.6, 0.02, 0.2, 0.42, d, 4);
}

/** A hippo's head and shoulders rising out of the water, facing +z. */
export function hippo(k) {
  const g = '#9a7f94', p = '#c79aa8', d = '#7d6379';
  k.ball(0, -0.1, -0.7, 1.85, g, 0.8, 1.1).ball(0, 0.35, 0.5, 1.25, g, 0.85, 1).round(0, 0.05, 1.45, 2.5, 1.35, 1.35, 0.55, g).round(0, -0.35, 1.6, 2.3, 0.6, 1.2, 0.28, p);
  for (const s of [-1, 1]) k.ball(s * 0.62, 0.72, 1.9, 0.3, d, 0.7).ball(s * 0.62, 0.8, 2.1, 0.13, C.ink).ball(s * 0.72, 1.25, 0.55, 0.36, g).ball(s * 0.82, 1.32, 0.82, 0.18, C.white).ball(s * 0.85, 1.34, 0.96, 0.09, C.ink).ball(s * 0.95, 1.3, -0.15, 0.28, p, 1.3, 0.5).cyl(s * 0.75, -0.15, 2.25, 0.05, 0.14, 0.5, C.white, 6);
}

export function ibis(k) {
  for (const s of [-1, 1]) k.cyl(s * 0.18, 0.7, 0, 0.05, 0.05, 1.4, C.ink, 5);
  k.ball(0, 1.75, -0.1, 0.55, C.white, 0.85, 1.35).ball(0, 1.7, -0.85, 0.3, C.ink, 0.7, 1.4).tube([[0, 1.9, 0.45], [0, 2.4, 0.75], [0, 2.95, 0.65]], 0.13, C.ink, 7, 6).ball(0, 3.05, 0.72, 0.22, C.ink).tube([[0, 3.05, 0.85], [0, 2.95, 1.3], [0, 2.6, 1.6]], 0.06, C.ink, 7, 5);
}
export function mudHouse(k, w = 7, d = 6, h = 4, seed = 0) {
  const c = ['#d9a869', '#cf9b5c', '#e2b87c'][seed % 3];
  k.box(0, h / 2, 0, w, h, d, c).box(0, h + 0.2, 0, w + 0.5, 0.5, d + 0.5, STONE[2]).box(0, 1.35, d / 2, 1.5, 2.7, 0.2, '#5b3a26').box(0, 2.85, d / 2 + 0.05, 2, 0.3, 0.35, C.wood);
  for (const s of [-1, 1]) k.box(s * w * 0.32, h * 0.66, d / 2, 0.9, 0.9, 0.2, '#5b3a26').box(s * w * 0.32, h * 0.66 - 0.55, d / 2 + 0.05, 1.1, 0.16, 0.3, [C.blue, C.red, C.teal][seed % 3]);
  for (let i = -2; i <= 2; i++) k.cyl(i * w * 0.19, h - 0.35, d / 2 + 0.1, 0.12, 0.12, 0.8, C.wood, 6, Math.PI / 2);
  if (seed % 2) k.box(-w * 0.2, h + 1.2, -d * 0.15, w * 0.5, 2, d * 0.55, c).box(-w * 0.2, h + 2.3, -d * 0.15, w * 0.56, 0.3, d * 0.62, STONE[2]);
  else for (const s of [-1, 1]) k.box(0, h + 1.9, 0, w * 0.8, 0.12, d * 0.7, [C.red, C.teal, C.cream][seed % 3]).cyl(s * w * 0.36, h + 1.1, d * 0.3, 0.08, 0.08, 1.7, C.wood, 5).cyl(s * w * 0.36, h + 1.1, -d * 0.3, 0.08, 0.08, 1.7, C.wood, 5);
}

/** Flat desert to the horizon, with far-off pyramids [x, z, half width, height]. */
export function horizon(y, color, far, tones = ['#dfb478', '#e9c288']) {
  const g = new THREE.Group();
  g.add(sheet(y, color, 1100, 40, 60));
  g.add(build((k) => { for (const [x, z, w, h] of far) k.cyl(x, y + h / 2 - 1, z, 0, w * Math.SQRT2, h, (px, py, pz) => (Math.abs(px - x) > Math.abs(pz - z) ? tones[0] : tones[1]), 4, 0, Math.PI / 4); }, { outline: 0, shadow: false }));
  return g;
}
/** Low domes of sand scattered over the flat desert so it does not look like a plate. */
export const dunes = (list, color) => { const m = instances(list, new THREE.SphereGeometry(1, 20, 6, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed(), glowMat(color, 0.05), ([x, z, r, h, y = -2]) => ({ x, y, z, rot: x, s: [r, h, r * 0.6] }), { shadow: false }); return m; };

/** The falcon of Horus (or of Ra, with the sun on his head), about 8 high on its block. */
export function falcon(k, { sun = false } = {}) {
  k.box(0, 0.5, 0, 4.4, 1, 5, C.ink).box(0, 1.05, 0, 4.6, 0.2, 5.2, C.gold);
  k.ball(0, 3.6, -0.2, 1.65, C.blue, 1.45, 0.95).ball(0, 3.4, 0.35, 1.35, C.cream, 1.4, 0.95).ball(0, 6.2, 0.2, 1.1, C.blue, 1, 1.05);
  for (const s of [-1, 1]) {
    k.within(mat4(s * 1.35, 3.5, -0.55, 0.12, 0, s * 0.1), () => { for (let i = 0; i < 4; i++) k.round(0, 1.1 - i * 0.95, -i * 0.18, 0.55, 1.25, 2.1 - i * 0.25, 0.2, [C.gold, C.teal, C.red, C.blue][i]); });
    k.ball(s * 0.62, 6.35, 0.85, 0.32, C.white).ball(s * 0.68, 6.35, 1.08, 0.17, C.ink).tube([[s * 0.75, 6.05, 0.95], [s * 0.85, 5.55, 0.85], [s * 0.65, 5.2, 0.9]], 0.09, C.ink, 7, 5).box(s * 0.6, 6.75, 0.9, 0.7, 0.12, 0.3, C.ink);
    k.cyl(s * 0.6, 1.5, 0.7, 0.24, 0.3, 0.8, C.gold, 8); for (const t of [-0.25, 0, 0.25]) k.round(s * 0.6 + t, 1.25, 1.25, 0.2, 0.2, 0.9, 0.08, C.gold);
  }
  k.round(0, 2, -1.9, 1.5, 0.35, 2.2, 0.12, C.teal).cyl(0, 6.1, 1.45, 0.02, 0.35, 0.9, C.gold, 8, Math.PI / 2 + 0.5).torus(0, 5.2, 0.2, 1.05, 0.22, C.gold);
  if (sun) k.cyl(0, 8.4, 0.1, 1.35, 1.35, 0.35, C.red, 26, Math.PI / 2).torus(0, 8.4, 0.1, 1.38, 0.14, C.gold, 0);
  else k.cyl(0, 7.7, 0, 0.75, 1, 1.4, C.red, 14).cyl(0, 8.7, 0, 0.3, 0.6, 1.5, C.white, 12).ball(0, 9.5, 0, 0.38, C.white);
}
