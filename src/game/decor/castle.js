// Castle Siege scenery: the castle and its lanes, the drawbridge, the quintain, the dungeon tunnels, the walking chess
// pieces, the siege camp and the lake. Colliders live in shared/courses/castle.js; this only draws.
import * as THREE from 'three';
import { Bag, blocks, byKind, skirt, sheet, drawMovers, flames, onDeck, onWall, masonry, patch, tunnelMouth, tint, hash, box, cyl, cone, rbox, orb, pill, ringGeo, lathe, tube, cutout } from '../adventure-decor-kit.js';
import { crowd } from '../crowd.js';
import { mat4, paint, merge, vcolMat } from '../toon.js';

const STONE = ['#a9adb8', '#a0a4b0', '#b3b6bf', '#989ca9'], DARK = ['#8d919e', '#858997', '#979ba7'], COPING = '#c3c6ce';
const WOOD = '#8a5f38', OAK = '#6b4a2c', IRON = '#3b3f4b', RED = '#c8313a', BLUE = '#2f6fb8', GOLD = '#ffd23f', CREAM = '#f4ead2', SLATE = '#3f5d94';

// Heraldic shapes, about 2 units across.
const SHIELD = [[-1, 1.1], [1, 1.1], [1, 0.1], [0.72, -0.62], [0, -1.25], [-0.72, -0.62], [-1, 0.1]];
const CROWN = [[-0.7, -0.45], [0.7, -0.45], [0.8, 0.5], [0.4, 0.05], [0, 0.65], [-0.4, 0.05], [-0.8, 0.5]];
const SWORD = [[-0.1, 1], [0.1, 1], [0.12, -0.15], [0.45, -0.15], [0.45, -0.33], [0.1, -0.33], [0.1, -0.7], [-0.1, -0.7], [-0.1, -0.33], [-0.45, -0.33], [-0.45, -0.15], [-0.12, -0.15]];
const DRAGON = [[-0.75, -0.1], [-0.35, 0.05], [-0.3, 0.35], [-0.62, 0.78], [-0.1, 0.55], [0.1, 0.85], [0.3, 0.5], [0.72, 0.7], [0.55, 0.2], [0.75, -0.2], [0.45, -0.55], [0.1, -0.7], [0.3, -0.35], [0.1, -0.2], [-0.2, -0.3]];

/** A shield with an emblem, facing -z before the matrix is applied. */
function shield(bag, field, emblem, color, at, s = 1) {
  bag.within(at, (b) => b.within([0, 0, 0, 0, Math.PI, 0, s], (k) => {
    k.add(cutout(SHIELD.map(([x, y]) => [x * 1.14, y * 1.12]), 0.16), GOLD);
    k.add(cutout(SHIELD, 0.2), field, 0, 0, 0.06);
    if (emblem) k.add(cutout(emblem, 0.14, 0.03), color, 0, 0, 0.22);
  }));
}
function torch(bag, spots, x, y, z, nx, nz) {
  bag.soft(cyl(0.1, 0.14, 1.3, 8), OAK, x - nx * 0.45, y, z - nz * 0.45, nz * -0.35, 0, nx * 0.35).soft(cyl(0.36, 0.22, 0.4, 10), IRON, x - nx * 0.68, y + 0.68, z - nz * 0.68);
  spots.push([x - nx * 0.68, y + 0.95, z - nz * 0.68, 0.75]);
}

function castle(course, fires) {
  const bag = new Bag(), trim = new Bag(), G = course.gate;
  masonry(bag, course.walls, { colors: STONE, cap: COPING, relief: 0.1 });
  for (const w of course.walls) {
    const L = w.b - w.a;
    // Merlons on the outer half of the coping.
    if (w.kind === 'castle') for (let a = w.a + 1; a < w.b; a += 2.6) bag.add(rbox(1.5, 1.7, 1, 0.08), STONE[Math.floor(hash(a, w.x0) * 4)], onWall(w, a, w.y1 + w.cap * 0.75 + 0.5, w.t * 0.72));
    // A string course, wall torches, and tall windows or banners in between.
    if (w.kind !== 'castle' || w.L < 14) continue;
    bag.add(box(L, 0.3, 0.25), COPING, onWall(w, (w.a + w.b) / 2, w.y1 - 0.7, -0.05));
    const n = Math.max(1, Math.round(w.L / 17));
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * w.L, floor = course.heightAt(w.x0 + w.dx * a - w.nx * 0.5, w.z0 + w.dz * a - w.nz * 0.5), at = (k, y) => [w.x0 + w.dx * k, floor + y, w.z0 + w.dz * k];
      if (w.nz === 1 && w.z0 < 150) continue; // the tunnels' wall
      torch(trim, fires, ...at(a + w.L / n / 2 > w.L ? a + 3 : a + w.L / n / 2, 3.6), w.nx, w.nz);
      const top = w.y1 - floor - 1;
      if (i % 2) {
        trim.within([onWall(w, a, floor + 2.6)], (b) => { b.add(box(1.7, 2.6, 0.12), '#2f3a63', 0, 0.6, -0.03).add(new THREE.CircleGeometry(0.85, 14, 0, Math.PI), '#2f3a63', 0, 1.9, -0.1, 0, Math.PI, 0); for (const [x, y, c] of [[-0.4, 1.4, '#e4574c'], [0.4, 1.4, '#5fb0e8'], [-0.4, 0.4, GOLD], [0.4, 0.4, '#57b368'], [-0.4, -0.3, '#5fb0e8'], [0.4, -0.3, '#e4574c']]) b.add(box(0.66, 0.8, 0.1), c, x, y, -0.08); });
      } else {
        const c = [RED, BLUE][(i + (w.nx > 0 ? 1 : 0)) % 2];
        trim.within([onWall(w, a, floor + top)], (b) => { b.soft(cyl(0.09, 0.09, 2.5, 6), GOLD, 0, 0.05, -0.18, 0, 0, Math.PI / 2).add(cutout([[-0.95, 0], [0.95, 0], [0.95, -3], [0, -3.8], [-0.95, -3]], 0.08, 0), c, 0, 0, -0.16).add(box(0.36, 3, 0.1), GOLD, 0, -1.5, -0.2); });
      }
    }
  }
  for (const d of byKind(course, 'gatetower')) blocks(bag, d, DARK, 2.4, 1.4);
  // The gatehouse: battlements, a pointed arch of cut stones, the raised portcullis, and the royal arms.
  for (const s of [-1, 1]) {
    bag.add(box(8.2, 0.7, 9.8), COPING, s * 8.75, 17.2, G.z0 + 3);
    for (const x of [5.6, 8.75, 11.9]) for (const z of [G.z0 - 1.2, G.z0 + 7.2]) bag.add(rbox(1.6, 1.8, 1, 0.08), STONE[2], s * x, 18.4, z);
    bag.soft(lathe([[4.4, 0], [3.4, 1.8], [1.3, 6], [0.1, 9]], 12), SLATE, s * 8.75, 17.6, G.z0 + 3).soft(orb(0.4), GOLD, s * 8.75, 26.7, G.z0 + 3);
    shield(trim, RED, CROWN, GOLD, [s * 8.75, 11.5, G.z0 - 1.65], 1.9);
    for (const y of [5.5, 15]) bag.add(box(0.5, 2, 0.2), '#22242c', s * 8.75, y, G.z0 - 1.55);
  }
  for (const x of [-3.6, -1.2, 1.2, 3.6]) bag.add(rbox(1.4, 1.5, 1, 0.08), STONE[2], x, 14.7, G.z0);
  for (let i = 0; i < 9; i++) { const a = ((i + 0.5) / 9) * Math.PI; bag.soft(rbox(1, 1.75, 1.2, 0.12), i === 4 ? GOLD : COPING, Math.cos(a) * 5, 5.4 + Math.sin(a) * 3.6, G.z0 - 0.7, 0, 0, a); }
  for (let x = -4.4; x <= 4.4; x += 1.1) trim.soft(cyl(0.14, 0.14, 2.2, 6), IRON, x, 7.9, G.z0 + 2).add(cone(0.2, 0.5, 6), IRON, x, 6.6, G.z0 + 2, Math.PI);
  for (const y of [7.4, 8.3]) trim.add(box(9.6, 0.22, 0.22), IRON, 0, y, G.z0 + 2);
  // Round towers with corbelled tops, slate roofs and pennants.
  course.towers.forEach(([x, z, r], i) => {
    bag.add(cyl(r, r + 0.5, 23, 18, 12), (px, y, pz) => STONE[Math.floor(hash(Math.floor(Math.atan2(pz - z, px - x) * 2.86 + (Math.floor(y / 1.6) % 2) * 0.5), Math.floor(y / 1.6) + x) * 4)], x, 6.5, z);
    bag.soft(lathe([[r, 0], [r + 0.9, 1.1], [r + 0.9, 2.6], [r + 0.5, 2.6]], 18), DARK[0], x, 16.6, z);
    for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; bag.add(rbox(1.5, 1.4, 0.8, 0.08), STONE[k % 4], x + Math.sin(a) * (r + 0.5), 19.8, z + Math.cos(a) * (r + 0.5), 0, a, 0); }
    bag.soft(lathe([[r + 0.6, 0], [r - 0.6, 1.4], [r * 0.45, 5.6], [0.08, 10]], 18), i % 2 ? SLATE : '#8f3b45', x, 19.6, z).soft(cyl(0.09, 0.09, 4, 6), OAK, x, 31, z).soft(orb(0.3, 8), GOLD, x, 33.1, z);
    for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.6; bag.add(box(0.55, 2.1, 0.3), '#22242c', x + Math.sin(a) * (r + 0.12), 9 + (k % 2) * 3.4, z + Math.cos(a) * (r + 0.12), 0, a, 0); }
  });
  // The great keep behind the gallery.
  for (const d of byKind(course, 'donjon')) {
    blocks(bag, d, STONE, 3, 1.7);
    const front = d.z - d.hz, top = d.y + d.hy;
    bag.add(box(d.hx * 2 + 1.4, 1, d.hz * 2 + 1.4), COPING, d.x, top + 0.3, d.z);
    for (let x = -d.hx; x <= d.hx; x += 2.83) for (const z of [front - 0.3, d.z + d.hz + 0.3]) bag.add(rbox(1.7, 2, 1, 0.08), STONE[2], x, top + 1.7, z);
    for (const s of [-1, 1]) { bag.soft(cyl(3.3, 3.5, top + 12, 16), DARK[1], s * d.hx, (top + 2) / 2, front + 1); bag.soft(lathe([[4.3, 0], [3.2, 1.4], [1.4, 6], [0.1, 10.5]], 16), SLATE, s * d.hx, top + 6.8, front + 1); }
    bag.soft(lathe([[7.5, 0], [6.4, 1.6], [2.6, 8], [0.1, 13]], 4), '#8f3b45', d.x, top + 0.8, d.z, 0, Math.PI / 4);
    for (const x of [-9, -3, 3, 9]) { trim.add(box(2.1, 4.4, 0.3), GOLD, x, 18.6, front - 0.12).add(box(1.6, 3.9, 0.36), '#3b2f55', x, 18.6, front - 0.14).add(box(0.16, 3.9, 0.4), GOLD, x, 18.6, front - 0.16); }
    shield(trim, BLUE, CROWN, GOLD, [0, 23.6, front - 0.2], 2.1);
  }
  // Battlement stones round the cup.
  for (const d of byKind(course, 'battlement')) {
    blocks(bag, d, STONE, 1.6, 1.1);
    for (let z = -d.hz + 0.75; z < d.hz; z += 2) bag.add(rbox(1.3, 0.9, 1.05, 0.1), COPING, onDeck(d, 0, d.hy + 0.35, z));
  }
  const group = new THREE.Group();
  group.add(bag.mesh(), trim.mesh(0.04));
  return group;
}

function courtyard(course) {
  const bag = new Bag();
  // Dungeon tunnels: a crown leads on, a sword leads round, a dragon leads to the moat.
  const arms = { crown: ['#5a2d82', CROWN, GOLD], dragon: ['#1f6b3a', DRAGON, '#ff5a3c'], sword: [BLUE, SWORD, '#e8ecf4'] };
  for (const p of course.portals) {
    tunnelMouth(bag, p, { stone: ['#7d818f', '#8d919e', '#747887'], key: GOLD });
    const [field, emblem, color] = arms[p.sign];
    shield(bag, field, emblem, color, [p.x, 6.4, p.z + 1.5], 1.05);
    for (const s of [-1, 1]) bag.soft(cyl(0.12, 0.12, 2.2, 6), IRON, p.x + s * 3.9, 5.7, p.z + 1.6);
  }
  // The well, with a shingled roof and a bucket.
  const W = course.well;
  for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; for (let j = 0; j < 3; j++) bag.soft(rbox(1.1, 0.78, 0.7, 0.14), STONE[(k + j) % 4], W.x + Math.sin(a + j * 0.22) * (W.r - 0.35), 0.45 + j * 0.8, W.z + Math.cos(a + j * 0.22) * (W.r - 0.35), 0, a + j * 0.22, 0); }
  bag.add(new THREE.CircleGeometry(W.r - 0.5, 18), '#2b6f9c', W.x, 1.8, W.z, -Math.PI / 2);
  for (const s of [-1, 1]) { bag.soft(cyl(0.2, 0.24, 5, 8), OAK, W.x + s * 2, 4, W.z); bag.add(box(5.6, 0.22, 2.6), '#8f3b45', W.x, 6.75, W.z + s * 1.05, s * 0.7); }
  bag.soft(cyl(0.24, 0.24, 4, 8), WOOD, W.x, 4.6, W.z, 0, 0, Math.PI / 2).soft(cyl(0.05, 0.05, 1.4, 5), CREAM, W.x, 3.9, W.z).soft(lathe([[0, 0], [0.42, 0], [0.55, 0.8], [0.46, 0.8]], 10), WOOD, W.x, 2.6, W.z);
  // Tilt barrier in the lists: a painted board fence with a cloth over it.
  byKind(course, 'tilt').forEach((d) => {
    for (let z = -d.hz + 0.6; z <= d.hz; z += 2.4) bag.soft(cyl(0.2, 0.2, 2.9, 8), OAK, onDeck(d, 0, 0.3, Math.min(z, d.hz - 0.2))).soft(orb(0.32, 10), GOLD, onDeck(d, 0, 1.8, Math.min(z, d.hz - 0.2)));
    const n = Math.max(2, Math.round(d.hz * 2 / 2.4));
    for (let i = 0; i < n; i++) bag.add(rbox(0.75, 2, (d.hz * 2) / n - 0.03, 0.06), i % 2 ? RED : CREAM, onDeck(d, 0, 0, -d.hz + ((i + 0.5) * d.hz * 2) / n));
    bag.add(box(0.95, 0.22, d.hz * 2), GOLD, onDeck(d, 0, 1, 0));
  });
  // Barrels in the cellar.
  for (const [x, z] of course.barrels) {
    bag.soft(lathe([[0, 0], [1.3, 0], [1.62, 0.9], [1.72, 1.7], [1.62, 2.5], [1.3, 3.4], [1.12, 3.4], [1.12, 3.2], [0, 3.2]], 16), '#a06b3c', x, 0, z);
    for (const [y, r] of [[0.55, 1.54], [1.25, 1.7], [2.15, 1.7], [2.85, 1.54]]) bag.soft(ringGeo(r, 0.09), IRON, x, y, z, Math.PI / 2);
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; bag.add(box(0.05, 2.2, 0.05), '#6f4726', x + Math.sin(a) * 1.71, 1.7, z + Math.cos(a) * 1.71); }
    bag.soft(cyl(0.14, 0.14, 0.5, 8), '#d9b27a', x, 0.9, z - 1.8, Math.PI / 2);
  }
  // Gallows the flails hang from.
  for (const m of course.movers.filter((k) => k.id === 'flail')) {
    bag.soft(rbox(12.5, 0.8, 0.8, 0.12), OAK, 51.6, m.y + 0.2, m.z);
    for (const x of [46, 57.2]) bag.soft(rbox(0.8, 13, 0.8, 0.12), OAK, x, 6, m.z);
    for (const s of [-1, 1]) bag.soft(rbox(0.4, 3.4, 0.4, 0.08), WOOD, 51.6 + s * 4.6, 11, m.z, 0, 0, s * -0.8);
  }
  return bag.mesh(0.05);
}

function camp(course) {
  const bag = new Bag();
  const stake = (m, h, i) => { bag.soft(cyl(0.44, 0.48, h, 8), tint(WOOD, 0.88 + hash(i, 3) * 0.28), m.clone().multiply(mat4(0, h / 2, 0))).soft(cone(0.44, 0.75, 8), '#d9b27a', m.clone().multiply(mat4(0, h + 0.37, 0))); };
  for (const d of byKind(course, 'palisade')) {
    const n = Math.max(1, Math.round((d.hz * 2) / 0.95));
    for (let i = 0; i < n; i++) stake(onDeck(d, 0, -d.hy - 0.3, -d.hz + (i + 0.5) * ((d.hz * 2) / n)), 2.6 + hash(i + d.z, 3) * 0.45, i + d.x);
    for (const y of [-0.3, 0.7]) bag.soft(cyl(0.11, 0.11, d.hz * 2, 6), '#c9a86c', onDeck(d, 0.46, y, 0, Math.PI / 2)).soft(cyl(0.11, 0.11, d.hz * 2, 6), '#c9a86c', onDeck(d, -0.46, y, 0, Math.PI / 2));
  }
  // Barricades: sharpened stakes crossed over a log, with shields leant along the front.
  byKind(course, 'barricade').forEach((d, j) => {
    bag.soft(cyl(0.42, 0.42, d.hz * 2, 10), OAK, onDeck(d, 0, 0, 0, Math.PI / 2));
    for (let z = -d.hz + 0.6, i = 0; z < d.hz; z += 1.3, i++) for (const s of [-1, 1]) {
      const m = onDeck(d, s * -0.75, -d.hy, z + s * 0.2, 0, 0, s * -0.42);
      bag.soft(cyl(0.2, 0.24, 3.2, 8), tint(WOOD, 0.9 + hash(i, s) * 0.25), m.clone().multiply(mat4(0, 1.5, 0))).soft(cone(0.2, 0.6, 8), '#d9b27a', m.clone().multiply(mat4(0, 3.4, 0)));
    }
    for (let z = -d.hz + 2, i = 0; z < d.hz - 1; z += 4.2, i++) shield(bag, [RED, BLUE, '#3f9d4b'][(i + j) % 3], null, null, [onDeck(d, 0.95, -0.2, z, 0, -Math.PI / 2, 0)], 0.95);
  });
  for (const d of byKind(course, 'mantlet')) {
    for (let i = 0; i < 6; i++) bag.soft(rbox(0.55, 3, 1.42, 0.1), tint('#9a7048', 0.9 + hash(i, 3) * 0.2), onDeck(d, 0, 0, -d.hz + 0.75 + i * 1.5));
    for (const y of [-0.9, 0.9]) bag.soft(rbox(0.85, 0.35, d.hz * 2, 0.08), OAK, onDeck(d, 0, y, 0));
    for (const z of [-3.4, 3.4]) bag.soft(ringGeo(0.75, 0.14), OAK, onDeck(d, 0.1, -0.8, z, 0, Math.PI / 2, 0));
  }
  // Pavilions with scalloped eaves, out in the meadow.
  const cloth = [[RED, CREAM], [BLUE, CREAM], [GOLD, RED], [CREAM, '#3f9d4b'], ['#7a4bb0', CREAM]];
  course.tents.forEach(([x, z], i) => {
    const [a, b] = cloth[i], y = course.heightAt(x, z), seg = 16;
    const stripe = (px, py, pz) => (Math.floor(((Math.atan2(pz - z, px - x) + Math.PI) / (Math.PI * 2)) * seg) % 2 ? a : b);
    bag.add(cyl(3.7, 4.2, 3.8, seg), stripe, x, y + 1.8, z).add(lathe([[5, 0], [3.4, 1.2], [1.5, 2.9], [0.15, 5]], seg), stripe, x, y + 3.6, z);
    for (let k = 0; k < seg; k++) { const t = ((k + 0.5) / seg) * Math.PI * 2; bag.soft(new THREE.CircleGeometry(0.95, 10, Math.PI, Math.PI), k % 2 ? a : b, x + Math.sin(t) * 4.95, y + 3.66, z + Math.cos(t) * 4.95, 0, t, 0); }
    bag.soft(cyl(0.09, 0.09, 2.6, 6), OAK, x, y + 9.6, z).add(cutout([[0, 0], [2.2, 0.5], [0, 1]], 0.06, 0), a, x, y + 9.8, z).soft(orb(0.24, 8), GOLD, x, y + 10.9, z);
    for (let k = 0; k < 6; k++) { const t = k * 1.05 + 0.3; bag.soft(tube([[Math.sin(t) * 4.9, 3.6, Math.cos(t) * 4.9], [Math.sin(t) * 6.6, 0, Math.cos(t) * 6.6]], 0.05, 5, 1), CREAM, x, y, z); }
    // A dark doorway towards the lane.
    const side = x > 0 ? -Math.PI / 2 : Math.PI / 2;
    bag.add(cutout([[-1, 0], [1, 0], [0.55, 3], [0, 3.4], [-0.55, 3]], 0.12, 0), '#2b2230', x + Math.sin(side) * 4, y + 0.1, z, -0.12 * Math.cos(side), side, 0);
  });
  // The trebuchet over its launch plate.
  const T = course.trebuchet;
  bag.soft(cyl(2.9, 3.1, 0.3, 28), OAK, T.x, 0.05, T.z).soft(cyl(2.3, 2.3, 0.34, 28), GOLD, T.x, 0.07, T.z).soft(cyl(1.4, 1.4, 0.38, 24), RED, T.x, 0.09, T.z).soft(cyl(0.6, 0.6, 0.42, 20), CREAM, T.x, 0.11, T.z);
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) bag.soft(rbox(0.5, 9.4, 0.5, 0.1), '#7a5230', T.x + s * 3.9, 4.2, T.z + k * 1.9, k * -0.42);
    bag.soft(rbox(0.55, 0.55, 7.4, 0.1), '#7a5230', T.x + s * 3.9, 0.3, T.z).soft(rbox(0.4, 0.4, 3.4, 0.08), WOOD, T.x + s * 3.9, 3.4, T.z);
    for (const k of [-3, 3]) bag.soft(cyl(0.85, 0.85, 0.35, 14), OAK, T.x + s * 4.3, 0.85, T.z + k, 0, 0, Math.PI / 2).soft(cyl(0.25, 0.25, 0.5, 8), IRON, T.x + s * 4.35, 0.85, T.z + k, 0, 0, Math.PI / 2);
  }
  bag.soft(cyl(0.3, 0.3, 8.8, 10), IRON, T.x, 7.9, T.z, 0, 0, Math.PI / 2).soft(rbox(0.65, 0.65, 13, 0.12), '#96683e', T.x, 9.6, T.z - 2.6, 0.55);
  for (let k = 0; k < 5; k++) bag.soft(ringGeo(0.45, 0.09, Math.PI * 2, 10), CREAM, T.x, 6.9 + k * 1.25, T.z + 1.8 - k * 2.05, 0.55);
  bag.soft(rbox(2.7, 2.5, 2.5, 0.25), '#6f7480', T.x, 4.9, T.z + 3.4).soft(rbox(2.9, 0.35, 2.7, 0.1), IRON, T.x, 5.6, T.z + 3.4);
  // A siege tower, a stack of stone shot and a cooking fire beside the lane.
  bag.within([-22, course.heightAt(-22, 58), 58, 0, 0.25, 0], (b) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.soft(rbox(0.6, 13.6, 0.6, 0.1), OAK, sx * 2.6, 7, sz * 2.8); b.soft(cyl(1.1, 1.1, 0.5, 14), '#4a3628', sx * 3.1, 1, sz * 1.8, 0, 0, Math.PI / 2); }
    for (let y = 0; y < 4; y++) for (let k = 0; k < 4; k++) b.soft(rbox(5, 2.8, 1.38, 0.08), tint(y % 2 ? '#a77b4d' : '#96683e', 0.92 + hash(k, y) * 0.16), 0, 1.9 + y * 3.1, -2.1 + k * 1.4);
    b.soft(rbox(5.9, 0.5, 6.9, 0.1), OAK, 0, 14, 0);
    for (const x of [-2.4, 0, 2.4]) b.add(rbox(1.3, 1.2, 0.4, 0.08), WOOD, x, 14.8, 3.1);
    shield(b, RED, SWORD, CREAM, [0, 9.5, -2.95], 1.4);
  });
  for (const [x, y, z] of [[0, 0, 0], [1.5, 0, 0.2], [0.7, 0, 1.4], [0.75, 1.15, 0.55]]) bag.soft(orb(0.8, 12), '#7f8492', 19 + x, course.heightAt(19, 64) + 0.7 + y, 63 + z);
  return bag.mesh(0.05);
}

/** Chess pieces for the gallery: turned bases with their own heads, standing on y = 0. */
function chessPiece(id) {
  const bag = new Bag(), c = id === 'knight' ? '#39405a' : '#f1e8d2', c2 = GOLD;
  bag.soft(lathe([[0, 0], [2, 0], [2, 0.5], [1.7, 0.8], [1.75, 1.1], [1.15, 1.6], [0.85, 2.8], [0.95, 3.5], [1.4, 3.7], [1.4, 3.95], [0, 3.95]], 22), c).soft(ringGeo(1.8, 0.12), c2, 0, 0.85, 0, Math.PI / 2).soft(ringGeo(1.35, 0.1), c2, 0, 3.8, 0, Math.PI / 2);
  if (id === 'rook') {
    bag.soft(lathe([[1.05, 0], [1.45, 0.5], [1.45, 1.3], [1.05, 1.3], [1.05, 0.9], [0, 0.9]], 20), c, 0, 3.9, 0);
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; bag.soft(rbox(0.75, 0.6, 0.45, 0.08), c, Math.sin(a) * 1.22, 5.4, Math.cos(a) * 1.22, 0, a, 0); }
  } else if (id === 'bishop') {
    bag.soft(lathe([[0.7, 0], [1.05, 0.5], [0.95, 1.2], [0.35, 2], [0, 2.1]], 20), c, 0, 3.9, 0).soft(orb(0.26), c2, 0, 6.15, 0).add(box(0.16, 0.9, 1.4), c2, 0, 5.2, 0.4, 0.5);
  } else {
    bag.add(cutout([[-0.9, 0], [0.8, 0], [0.75, 0.8], [0.35, 1.3], [1.35, 1.2], [1.55, 1.6], [1.1, 2.2], [0.35, 2.6], [0.2, 3.1], [-0.05, 2.7], [-0.7, 2.2], [-1.05, 1.2]], 0.9, 0.16), c, 0, 3.8, 0, 0, -Math.PI / 2, 0);
    for (const s of [-1, 1]) bag.soft(orb(0.13, 8), c2, s * 0.56, 5.9, 0.55);
    for (let k = 0; k < 5; k++) bag.soft(rbox(0.36, 0.5, 0.34, 0.08), c2, 0, 6.2 - k * 0.42, -0.65 - Math.sin(k * 0.8) * 0.35);
  }
  return bag;
}

function banners(course) {
  // Pennants on the towers and the great keep, waving.
  const group = new THREE.Group(), list = [];
  const spots = [...course.towers.map(([x, z]) => [x, 32, z]), [0, course.donjon.h + 15, course.donjon.z]];
  spots.forEach(([x, y, z], i) => {
    const m = new THREE.Mesh(merge([paint(cutout([[0, -0.9], [3.6, 0], [0, 0.9]], 0.06, 0), [RED, BLUE, GOLD][i % 3])]), vcolMat());
    m.position.set(x, y, z); group.add(m); list.push(m);
  });
  return { group, update(t) { list.forEach((m, i) => { m.rotation.y = Math.sin(t * 1.7 + i) * 0.35 + 0.4; }); } };
}

export default function build(course) {
  const group = new THREE.Group(), fires = [], G = course.gate, Q = course.quintain, B = course.bridge;
  group.add(skirt(course, ['#7f9a56', '#9a8d78', '#857a6b', '#6d655c'], 9), sheet(course.lakeY - 0.35, 0x3a9fd6));
  group.add(castle(course, fires), courtyard(course), camp(course));
  for (const r of course.traps) group.add(patch(r, 0, '#ead59a', 2.6, 0.6));
  const flags = banners(course);
  group.add(flags.group);
  for (const s of [-1, 1]) fires.push([s * 13.4, 7.5, G.z0 - 2, 1.1]);
  // Fires on the camp's edge.
  const pits = new Bag();
  for (const [x, z] of [[20, 10], [-20, 20]]) {
    const y = course.heightAt(x, z);
    for (let k = 0; k < 9; k++) pits.soft(orb(0.42, 8), STONE[k % 4], x + Math.sin(k * 0.7) * 1.4, y + 0.2, z + Math.cos(k * 0.7) * 1.4);
    for (let k = 0; k < 3; k++) pits.soft(cyl(0.2, 0.2, 2, 7), OAK, x, y + 0.4, z, 1.2, k * 2.1, 0);
    fires.push([x, y + 0.5, z, 1.5]);
  }
  group.add(pits.mesh(0.04));
  const fire = flames(fires);
  group.add(fire.mesh);

  const wallY = 8.5 + 1.8;
  const people = crowd([
    { id: 'knight', x: -10, y: 18, z: G.z0 - 0.2, ry: Math.PI },
    { id: 'knight-gold', x: 0, y: 14.1, z: G.z0 + 1.5, ry: Math.PI, hop: 0.5 },
    { id: 'knight-sword', x: 18, y: course.heightAt(18, 34), z: 34, ry: -1.2 }, { id: 'knight', x: -18, y: course.heightAt(-18, 10), z: 10, ry: 1.4 },
    { id: 'knight', x: 59.6, y: wallY, z: 140, ry: -Math.PI / 2 }, { id: 'knight-gold', x: 59.6, y: wallY, z: 160, ry: -Math.PI / 2, hop: 0.6 }, { id: 'knight', x: 59.6, y: wallY, z: 180, ry: -Math.PI / 2 },
    { id: 'knight-sword', x: -59.6, y: wallY, z: 182, ry: Math.PI / 2 },
  ]);
  group.add(people.group);

  let bridge = null;
  const builders = {
    drawbridge() {
      const bag = new Bag(), n = 16;
      for (let i = 0; i < n; i++) bag.soft(rbox(B.hw * 2, 0.55, B.len / n - 0.06, 0.08), tint('#a5763f', 0.9 + hash(i, 1) * 0.2), 0, 0.07, -(i + 0.5) * (B.len / n));
      for (const s of [-1, 1]) { bag.soft(rbox(0.55, 0.85, B.len, 0.1), '#5e4630', s * (B.hw - 0.3), 0, -B.len / 2); for (let k = 0; k < 8; k++) bag.soft(orb(0.16, 8), IRON, s * (B.hw - 0.3), 0.45, -1.5 - k * 3.1); }
      for (const z of [-6, -13, -20]) bag.add(box(B.hw * 2, 0.12, 0.6), IRON, 0, 0.38, z);
      return (bridge = bag.mesh(0.05));
    },
    quintain() {
      const bag = new Bag(), a = Q.arm;
      bag.soft(rbox(a * 2, 0.6, 0.6, 0.12), '#96683e').soft(cyl(1.45, 1.45, 1.5, 16), '#5e4630').soft(ringGeo(1.45, 0.1), IRON, 0, 0.5, 0, Math.PI / 2).soft(ringGeo(1.45, 0.1), IRON, 0, -0.5, 0, Math.PI / 2);
      for (let k = 0; k < 10; k++) bag.soft(rbox(0.5, 0.7, 0.7, 0.1), k % 2 ? CREAM : RED, -a + 2.2 + k * 1.96, 0, 0);
      shield(bag, RED, SWORD, CREAM, [a - 0.5, 0, 0, 0, Math.PI / 2, 0], 1.35);
      shield(bag, RED, SWORD, CREAM, [a - 0.7, 0, 0, 0, -Math.PI / 2, 0], 1.35);
      bag.soft(lathe([[0, -1.6], [1, -1.4], [1.5, -0.5], [1.4, 0.5], [0.6, 1.2], [0.3, 1.3], [0.55, 1.7], [0, 1.6]], 14), '#cdb07a', 0.6 - a, 0, 0).soft(ringGeo(0.42, 0.1, Math.PI * 2, 12), OAK, 0.6 - a, 1.25, 0, Math.PI / 2);
      return bag.mesh(0.05);
    },
    flail() {
      const bag = new Bag();
      for (let k = 0; k < 11; k++) bag.soft(ringGeo(0.32, 0.1, Math.PI * 2, 10), IRON, 0, -0.4 - k * 0.72, 0, 0, k % 2 ? Math.PI / 2 : 0, 0);
      bag.soft(orb(1.4, 18), '#5a6072', 0, -9.9, 0).soft(cyl(0.4, 0.6, 0.5, 10), IRON, 0, -8.5, 0);
      const v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
      for (let i = 0; i < 16; i++) {
        const y = 1 - (2 * (i + 0.5)) / 16, r = Math.sqrt(1 - y * y), a = i * 2.4;
        v.set(Math.cos(a) * r, y, Math.sin(a) * r); q.setFromUnitVectors(up, v);
        bag.soft(cone(0.3, 0.85, 8), '#c6cad6', new THREE.Matrix4().compose(v.clone().multiplyScalar(1.65).add(new THREE.Vector3(0, -9.9, 0)), q, new THREE.Vector3(1, 1, 1)));
      }
      return bag.mesh(0.05);
    },
  };
  for (const id of ['rook', 'knight', 'bishop']) builders[id] = (m) => { const g = new THREE.Group(), k = chessPiece(id).mesh(0.05); k.position.y = -m.boxes[0].hy; k.scale.setScalar(0.9); g.add(k); return g; };
  const pose = drawMovers(course, group, builders);
  // The quintain's post and its knight, and the drawbridge chains (redrawn each frame as the bridge moves).
  const post = new Bag();
  post.soft(lathe([[1.6, 0], [1.3, 0.5], [1, 1], [1, 5]], 14), OAK, Q.x, 0, Q.z).soft(lathe([[0, 0], [1.1, 0], [1.25, 1.1], [0.95, 1.9], [0.4, 2.1], [0, 2.1]], 16), '#aeb3c0', Q.x, 4.9, Q.z)
    .soft(orb(0.85, 16), '#c6cad6', Q.x, 7.7, Q.z).add(box(1.1, 0.2, 0.5), '#22242c', Q.x, 7.8, Q.z - 0.62).soft(tube([[0, 8.4, 0], [0, 9.3, 0.3], [0, 9.2, 1.2], [0, 8.4, 1.5]], 0.28, 8), RED, Q.x, 0, Q.z);
  for (const s of [-1, 1]) post.soft(orb(0.6, 12), '#8d919e', Q.x + s * 1.25, 6.5, Q.z).soft(pill(0.32, 1.1), '#aeb3c0', Q.x + s * 1.45, 5.7, Q.z);
  group.add(post.mesh(0.05));
  const chainGeo = paint(box(0.22, 0.22, 1), IRON);
  const chains = [-1, 1].map((s) => { const m = new THREE.Mesh(chainGeo, vcolMat()); group.add(m); return { m, s }; });
  const from = new THREE.Vector3(), to = new THREE.Vector3();
  return {
    group,
    update(time, tick) {
      pose(time, tick); fire.update(time); flags.update(time); people.update(time);
      for (const { m, s } of chains) {
        from.set(s * (B.hw - 0.4), 12, G.z0 - 1.6);
        to.set(s * (B.hw - 0.4), 0.4, -B.len * 0.72);
        to.applyQuaternion(bridge.quaternion).add(bridge.position);
        m.position.copy(from).lerp(to, 0.5); m.lookAt(to); m.scale.z = from.distanceTo(to);
      }
    },
  };
}
