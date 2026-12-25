// Wild West Mine scenery: the frontier street and its stagecoach, the roundhouse with its turning table, the timbered
// gallery and ore carts, the flume and water wheel, the powder ramp, the trestle and the gold pan on the far mesa.
// Colliders live in shared/courses/mine.js; this only draws.
import * as THREE from 'three';
import { Bag, byKind, solidsOf, hullGeo, skirt, sheet, drawMovers, flames, onDeck, onWall, chevrons, sign, tint, hash, box, cyl, cone, ball, rbox, orb, pill, ringGeo, lathe, tube, cutout, tunnelMouth } from '../adventure-decor-kit.js';
import { crowd } from '../crowd.js';
import { moverPos } from '../../../shared/sim.js';

const WOOD = '#a9743f', DARKWOOD = '#6b4526', PALE = '#c99a5e', IRON = '#3f424c', GOLD = '#ffc933', CREAM = '#f6e8c8', RED = '#c0392b';
const PAINT = ['#e0cb9c', '#cf5a4a', '#7fa9b8', '#dfa945', '#8fa062', '#b98ac0', '#d08f5c', '#5f9a8c', '#c96f8a', '#8a7ac0'];
const plank = (k) => tint(WOOD, 0.86 + hash(k, 3) * 0.26);

/** A spoked wheel facing z, radius r. */
function wheel(b, x, y, z, r, rim = GOLD, spoke = WOOD) {
  b.soft(ringGeo(r - 0.1, 0.13, Math.PI * 2, 18), rim, x, y, z).soft(orb(0.24, 8), IRON, x, y, z);
  for (let k = 0; k < 4; k++) b.add(box(0.13, r * 1.85, 0.13), spoke, x, y, z, 0, 0, (k * Math.PI) / 4);
}
/** A pony facing +x, feet at y = 0, about 2.8 long. */
function pony(b, coat, mane) {
  b.soft(pill(0.55, 1.1, 10), coat, 0, 1.65, 0, 0, 0, Math.PI / 2).soft(tube([[0.7, 1.8, 0], [1.05, 2.4, 0], [1.2, 2.9, 0]], 0.32, 8), coat).soft(pill(0.25, 0.55, 8), coat, 1.45, 2.85, 0, 0, 0, 1.15).soft(orb(0.24, 8), CREAM, 1.72, 2.72, 0);
  for (const s of [-1, 1]) {
    b.soft(cone(0.1, 0.32, 6), coat, 1.15, 3.25, s * 0.15).soft(orb(0.06, 6), '#1d1512', 1.45, 3, s * 0.22);
    for (const k of [-0.65, 0.6]) b.soft(tube([[k, 1.4, s * 0.28], [k + 0.08, 0.8, s * 0.28], [k, 0.15, s * 0.28]], 0.15, 6), coat).soft(cyl(0.17, 0.2, 0.24, 8), '#2a1d18', k, 0.12, s * 0.28);
  }
  for (let k = 0; k < 5; k++) b.soft(orb(0.2, 7), mane, 0.75 + k * 0.11, 2.15 + k * 0.24, 0);
  b.soft(tube([[-1, 1.9, 0], [-1.35, 1.6, 0], [-1.4, 0.8, 0]], 0.15, 6), mane).soft(ringGeo(0.57, 0.08, Math.PI * 2, 14), DARKWOOD, 0.45, 1.65, 0, 0, Math.PI / 2);
}

function town(course, group) {
  const bag = new Bag(), y = course.levels.town;
  solidsOf(course, 'building').forEach((s, i) => {
    const b = course.buildings[i], col = PAINT[i % PAINT.length], w = b.z1 - b.z0;
    bag.add(hullGeo(s), '#7d5a44');
    // Work in the front's own space: x along the street, y up, -z out over the boardwalk.
    bag.within([b.s * b.x0, b.y, (b.z0 + b.z1) / 2, 0, b.s * Math.PI / 2, 0], (q) => {
      for (let k = 0; k < 9; k++) q.add(box(w - 0.3, b.h / 9 - 0.05, 0.4), tint(col, k % 2 ? 1.02 : 0.92), 0, (k + 0.5) * (b.h / 9), 0);
      for (const e of [-1, 1]) q.soft(rbox(0.55, b.h, 0.7, 0.1), CREAM, e * (w / 2 - 0.35), b.h / 2, -0.1);
      // Three kinds of false front: stepped, arched and gabled.
      const kind = i % 3, fw = w * 0.36;
      const pts = kind === 0 ? [[-w / 2 + 0.2, 0], [-w / 2 + 0.2, 1.1], [-fw, 1.1], [-fw, 3], [fw, 3], [fw, 1.1], [w / 2 - 0.2, 1.1], [w / 2 - 0.2, 0]]
        : kind === 1 ? [[-w / 2 + 0.2, 0], [-w / 2 + 0.2, 0.9], [-fw, 0.9], ...Array.from({ length: 11 }, (_, k) => [-fw + (k / 10) * fw * 2, 1.5 + Math.sin((k / 10) * Math.PI) * 2.1]), [fw, 0.9], [w / 2 - 0.2, 0.9], [w / 2 - 0.2, 0]]
          : [[-w / 2 + 0.2, 0], [-w / 2 + 0.2, 0.8], [0, 3.9], [w / 2 - 0.2, 0.8], [w / 2 - 0.2, 0]];
      q.add(cutout(pts.map(([a, c]) => [a * 1.03, c + 0.3]), 0.3, 0.04), CREAM, 0, b.h, 0.18).add(cutout(pts, 0.5, 0.04), tint(col, 1.06), 0, b.h, 0);
      q.soft(rbox(w, 0.5, 1, 0.15), CREAM, 0, b.h, -0.15);
      for (let k = 0; k < w / 1.2 - 1; k++) q.add(box(0.28, 0.45, 0.35), tint(CREAM, 0.85), -w / 2 + 1 + k * 1.2, b.h - 0.45, -0.35);
      // Upstairs windows with shutters, and the shop door and panes under the porch.
      const n = w > 15 ? 4 : w > 12 ? 3 : 2;
      for (let k = 0; k < n; k++) {
        const x = (k - (n - 1) / 2) * (w / (n + 0.4));
        q.soft(rbox(1.7, 1.7, 0.3, 0.08), CREAM, x, b.h - 1.65, -0.2).add(box(1.3, 1.3, 0.34), i % 2 ? '#ffd98a' : '#58788a', x, b.h - 1.65, -0.24).add(box(0.1, 1.3, 0.4), CREAM, x, b.h - 1.65, -0.24);
        for (const e of [-1, 1]) q.add(box(0.5, 1.7, 0.2), tint(col, 0.6), x + e * 1.2, b.h - 1.65, -0.25);
      }
      // Porch roof over the boardwalk, on turned posts.
      q.add(box(w - 0.4, 0.2, 2.1), tint(col, 0.55), 0, 6.8, -0.85, -0.14).add(box(w - 0.3, 0.35, 0.16), CREAM, 0, 6.62, -1.8);
    });
    const board = sign(b.sign, Math.min(w * 0.62, 9.5), 1.35, { bg: tint(col, 0.42), fg: '#ffe9b8' });
    board.position.set(b.s * (b.x0 - 0.36), b.y + b.h + 0.95, (b.z0 + b.z1) / 2);
    board.rotation.y = -b.s * Math.PI / 2;
    group.add(board);
  });
  // The welcome arch where the street drops into the gulch, and bunting along the way.
  for (const s of [-1, 1]) bag.soft(rbox(1, 10, 1, 0.15), DARKWOOD, s * 13.7, y + 4.6, 69).add(box(0.5, 5, 0.5), WOOD, s * 11.8, y + 8, 69, 0, 0, s * 0.85);
  bag.soft(rbox(29.5, 0.9, 0.9, 0.15), DARKWOOD, 0, y + 9.6, 69);
  const gate = sign('LUCKY STRIKE MINE', 14, 2.3); gate.position.set(0, y + 11.3, 68.6); gate.rotation.y = Math.PI; group.add(gate);
  bag.soft(rbox(14.6, 2.9, 0.4, 0.1), PALE, 0, y + 11.3, 68.9);
  for (const s of [-1, 1]) bag.within([s * 8.4, y + 11.2, 68.7, 0, 0, s * 0.8], (q) => { q.soft(cyl(0.12, 0.12, 4, 7), PALE).soft(tube([[-1.3, 1.5, 0], [0, 2.1, 0], [1.3, 1.5, 0]], 0.2, 6), IRON); });
  for (const z of [10, 38, 54]) {
    bag.soft(tube([[-14, y + 11.6, z], [0, y + 9.9, z], [14, y + 11.6, z]], 0.05, 4, 14), DARKWOOD);
    for (let k = 0; k < 15; k++) { const x = -13 + k * 1.86; bag.add(cutout([[-0.55, 0], [0.55, 0], [0, -1.1]], 0.05, 0), [RED, CREAM, '#2f66b0'][k % 3], x, y + 9.85 + 1.7 * (x / 14) ** 2, z); }
  }
  for (const d of byKind(course, 'trough')) bag.within([d.x, y, d.z], (q) => {
    const w = d.hx * 2, D = d.hz * 2;
    for (const e of [-1, 1]) { for (let k = 0; k < 2; k++) q.soft(rbox(w, 0.72, 0.3, 0.08), plank(k + e + d.x), 0, 0.5 + k * 0.76, e * (D / 2 - 0.15)); q.soft(rbox(0.35, 1.7, D, 0.08), DARKWOOD, e * (w / 2 - 0.17), 0.85, 0); }
    q.add(box(w - 0.6, 0.1, D - 0.5), '#4fb3da', 0, 1.35, 0);
    for (const e of [-0.3, 0.3]) q.add(box(0.25, 1.75, D + 0.1), IRON, e * w, 0.87, 0);
    q.soft(tube([[-d.hx * 0.2, 1.4, 0], [-d.hx * 0.2, 2.8, 0], [0.4, 2.9, 0], [0.4, 2.4, 0]], 0.14, 7), IRON);
  });
  for (const d of byKind(course, 'haywagon')) bag.within([d.x, y, d.z], (q) => {
    for (const x of [-2.9, 2.9]) for (const e of [-1, 1]) wheel(q, x, 1.05, e * 1.75, 1.05, IRON, DARKWOOD);
    q.soft(rbox(8.6, 0.4, 3.3, 0.1), WOOD, 0, 1.45, 0);
    for (const e of [-1, 1]) { q.add(box(8.6, 0.25, 0.15), PALE, 0, 2.3, e * 1.7); for (let k = 0; k < 6; k++) q.add(box(0.2, 1.4, 0.2), DARKWOOD, -4 + k * 1.6, 2, e * 1.7); }
    for (let k = 0; k < 34; k++) q.soft(orb(0.75 + hash(k, 1) * 0.35, 7), tint('#efc957', 0.88 + hash(k, 2) * 0.2), (hash(k, 3) - 0.5) * 7, 2.1 + hash(k, 4) * 0.8 * (1 - Math.abs(hash(k, 3) - 0.5)), (hash(k, 5) - 0.5) * 2.2);
    q.soft(cyl(0.07, 0.07, 2.6, 6), PALE, 1.6, 3.4, 0, 0, 0, -0.4);
  });
  return bag.mesh(0.045);
}

function yard(course, group, lamps) {
  const bag = new Bag(), y = course.levels.yard, T = course.table;
  // Every kerb is squared timber with iron straps; in town it carries the boardwalk's planks.
  for (const w of course.walls) {
    const L = w.b - w.a, mid = (w.a + w.b) / 2, H = w.y1 - w.y0, rows = 3, h = 2.6, n = Math.max(1, Math.round(L / 5));
    for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) bag.add(box(L / n - 0.06, h / rows - 0.05, w.t + (r % 2) * 0.12), plank(i * 7 + r * 3 + w.x0 + w.z0), onWall(w, w.a + ((i + 0.5) * L) / n, w.y1 - h + (r + 0.5) * (h / rows), w.t / 2));
    if (H > h + 0.1) bag.add(box(L, H - h, w.t), DARKWOOD, onWall(w, mid, w.y0 + (H - h) / 2, w.t / 2 + 0.05));
    bag.add(cutout([[0, -0.1], [w.t + 0.12, -0.1], [w.t + 0.12, w.cap], [-0.14, 0.05]], L + 0.02, 0).rotateY(-Math.PI / 2), PALE, onWall(w, mid, w.y1, 0));
    for (let a = w.a + 2.5; a < w.b - 1; a += 5) bag.add(box(0.35, h, 0.12), IRON, onWall(w, a, w.y1 - h / 2, -0.06));
  }
  for (const s of solidsOf(course, 'timberbank')) {
    const { x, z, ix, iz, cut, h, y: by } = s.bank;
    bag.add(hullGeo(s), (px, py) => (py > (by ?? y) + h - 0.25 ? PALE : WOOD));
    bag.within([x + (ix * cut) / 2, (by ?? y) + h / 2, z + (iz * cut) / 2, 0, Math.atan2(ix, iz), 0], (q) => { for (let k = -2; k <= 2; k++) q.add(cutout([[-0.6, -0.9], [0.6, 0], [-0.6, 0.9], [-0.1, 0]], 0.12, 0.02), k % 2 ? CREAM : RED, k * cut * 0.2, 0, 0.05); });
  }
  // Engine sheds let into the rock, each with a locomotive looking out over the kerb at the turntable.
  const engine = (x, z, ry, col) => bag.within([x, y, z, 0, ry, 0], (q) => {
    q.soft(rbox(12, 11, 1.4, 0.2), '#a8523c', 0, 5.5, 1.6).add(cutout([[-6.6, 0], [0, 3.6], [6.6, 0]], 1.7, 0.05), '#7a3b2c', 0, 10.8, 1.6).add(box(8, 8.6, 0.2), '#1c1518', 0, 4.3, 0.85);
    for (const e of [-1, 1]) q.soft(rbox(0.8, 9, 0.8, 0.12), CREAM, e * 4.4, 4.5, 0.7).add(box(3.6, 8.2, 0.25), DARKWOOD, e * 6.3, 4.2, -0.1, 0, e * 0.5);
    q.soft(rbox(9.8, 0.9, 0.9, 0.12), CREAM, 0, 9, 0.7);
    q.soft(cyl(2.1, 2.1, 3, 20), col, 0, 5.1, 0.6, Math.PI / 2).soft(cyl(2.2, 2.2, 0.3, 20), IRON, 0, 5.1, -0.95, Math.PI / 2).soft(cyl(1.5, 1.6, 0.35, 20), col, 0, 5.1, -1.15, Math.PI / 2).soft(orb(0.4, 10), GOLD, 0, 5.1, -1.35);
    q.soft(lathe([[0.55, 0], [0.5, 1.4], [1.2, 2.5], [1.25, 2.8], [0.8, 3.2]], 16), IRON, 0, 6.9, 0).soft(rbox(1.3, 1.4, 1.1, 0.15), RED, 0, 7.7, -1).soft(cyl(0.48, 0.48, 0.2, 14), '#fff2b8', 0, 7.7, -1.6, Math.PI / 2);
    q.soft(rbox(4.8, 0.9, 1.2, 0.15), RED, 0, 3, -0.9);
    for (const e of [-1, 1]) q.soft(cyl(0.42, 0.42, 0.5, 12), IRON, e * 1.6, 3, -1.6, Math.PI / 2).soft(ringGeo(0.9, 0.09, Math.PI * 2, 14), GOLD, e * 0, 5.1, -1.2 + e * 0.01);
  });
  engine(-14.4, T.z, -Math.PI / 2, '#2f7a58');
  for (const [z, w] of [[106, 1], [134, 0]]) {
    for (const s of [-1, 1]) bag.soft(rbox(1, 9.6, 1, 0.12), DARKWOOD, s * 6.4, y + 4.8, z).add(box(0.5, 3.6, 0.5), WOOD, s * 5.2, y + 8.2, z, 0, 0, s * 0.8);
    bag.soft(rbox(15, 1, 1.1, 0.12), WOOD, 0, y + 9.6, z);
    const b = sign(w ? 'ROUNDHOUSE' : 'ORE CHUTE', 9, 1.7); b.position.set(0, y + 11, z - 0.3); b.rotation.y = Math.PI; group.add(b);
    bag.soft(rbox(9.6, 2.2, 0.3, 0.08), PALE, 0, y + 11, z);
    for (const s of [-1, 1]) lamps.push([s * 4.2, y + 7.6, z]);
  }
  // Rails run from the table to each way out of the roundhouse.
  const rail = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0);
    for (let k = 0; k < len; k += 1.5) { const u = k / len, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u; bag.add(box(3.4, 0.08, 0.55), DARKWOOD, x, course.heightAt(x, z) + 0.05, z, 0, ry); }
    const n = Math.ceil(len / 6);
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
      const u = (i + 0.5) / n, x = x0 + (x1 - x0) * u + Math.cos(ry) * s * 1.2, z = z0 + (z1 - z0) * u - Math.sin(ry) * s * 1.2;
      bag.add(box(0.2, 0.14, len / n), IRON, x, course.heightAt(x, z) + 0.12, z, 0, ry);
    }
  };
  rail(0, 94, 0, T.z - T.half - 0.6); rail(0, T.z + T.half + 0.6, 0, 146); rail(T.half + 0.6, T.z, 33, T.z); rail(-13, T.z, -T.half - 0.6, T.z);
  for (const a of course.alcoves) rail((a.x0 + a.x1) / 2, a.z0, (a.x0 + a.x1) / 2, a.z1);
  bag.soft(ringGeo(T.half + 0.45, 0.12, Math.PI * 2, 40), IRON, 0, y + 0.02, T.z, Math.PI / 2);
  // The ore chute's mouth, and its other end pouring out above the powder ramp.
  const P = course.portals[0], stone = [WOOD, PALE, DARKWOOD];
  tunnelMouth(bag, P, { stone, key: GOLD, n: 9 });
  tunnelMouth(bag, { x: P.to.x, y: P.to.y, z: 189.2 - 1.9, yaw: Math.PI }, { stone, key: GOLD, n: 9 });
  bag.soft(rbox(9.5, 0.7, 2.4, 0.1), DARKWOOD, P.to.x, 5.9, 189, 0.2);

  // Timber sets over the gallery and the sluice, hung with lanterns, with canvas over the cart tracks.
  const set = (x, z, ry, half, fy) => bag.within([x, fy, z, 0, ry, 0], (q) => {
    for (const s of [-1, 1]) q.soft(rbox(1, 10, 1, 0.12), DARKWOOD, 0, 4.5, s * (half + 1.6)).add(box(0.6, 5, 0.6), WOOD, 0, 7.7, s * (half - 0.2), s * 0.8);
    q.soft(rbox(0.9, 1, half * 2 + 5, 0.12), WOOD, 0, 9.5, 0);
    for (const s of [-1, 1]) q.add(cyl(0.04, 0.04, 1.4, 5), IRON, 0, 8.3, s * half * 0.45).soft(rbox(0.8, 0.12, 0.8, 0.04), IRON, 0, 7.6, s * half * 0.45);
  });
  for (const x of [38, 46, 62, 71, 88]) { const fy = course.heightAt(x, 120); set(x, 120, 0, 11, fy); for (const s of [-1, 1]) lamps.push([x, fy + 6.7, 120 + s * 5, 0.55]); }
  for (const z of [140, 182]) { const fy = course.heightAt(100, z); set(100, z, Math.PI / 2, 11, fy); for (const s of [-1, 1]) lamps.push([100 + s * 5, fy + 6.7, z, 0.55]); }
  for (const d of byKind(course, 'flap')) {
    for (let k = 0; k < 5; k++) bag.add(box(1.12, d.hy * 2, 0.12), k % 2 ? CREAM : RED, onDeck(d, (k - 2) * 1.2, 0, (k % 2) * 0.12));
    for (const s of [-1, 1]) bag.soft(rbox(0.8, 6.4, 0.8, 0.1), DARKWOOD, onDeck(d, s * 3.4, 1.8, 0));
    bag.soft(rbox(8, 0.8, 0.9, 0.1), WOOD, onDeck(d, 0, 5, 0));
    const b = sign('ORE CARTS', 5, 1.1, { bg: '#ffcf3a', fg: '#2b2420' }), out = d.z < 120 ? 1 : -1;
    b.position.set(d.x, d.y + 5.1, d.z + out * 0.5); if (out < 0) b.rotation.y = Math.PI; group.add(b);
  }
  // Gold glitters in the rock above the gallery and the sluice.
  for (let i = 0; i < 46; i++) {
    const along = hash(i, 7), s = i % 2 ? 1 : -1, x = i < 26 ? 34 + along * 54 : 100 + s * 15, z = i < 26 ? 120 + s * 15 : 138 + along * 46;
    if (i < 26 && course.alcoves.some((a) => Math.abs((a.x0 + a.x1) / 2 - x) < 7)) continue;
    const gy = course.heightAt(x, z);
    bag.add(new THREE.OctahedronGeometry(0.5 + hash(i, 8) * 0.6), i % 3 ? GOLD : '#ffe38a', x, gy + 0.2, z, i, i, 0);
  }
  // The wheel's axle rests on trestles behind the kerbs.
  const W = course.wheel;
  bag.soft(cyl(0.42, 0.42, 27, 12), IRON, W.x, W.y, W.z, 0, 0, Math.PI / 2);
  for (const s of [-1, 1]) { for (const k of [-1, 1]) bag.soft(rbox(0.9, W.y + 2, 0.9, 0.1), DARKWOOD, W.x + s * 12.6, (W.y + 2) / 2 - 1, W.z + k * 2, k * -0.2); bag.soft(rbox(1.6, 1.1, 2.2, 0.12), WOOD, W.x + s * 12.6, W.y, W.z); }
  return bag.mesh(0.04);
}

function ledge(course) {
  const bag = new Bag(), R = course.trestle, K = course.kicker, W = course.waterTower;
  for (const d of byKind(course, 'fence')) {
    const n = Math.max(1, Math.round((d.hz * 2) / 3.2)), H = d.hy * 2, rails = Math.max(2, Math.round(H / 0.95));
    for (let i = 0; i <= n; i++) bag.soft(cyl(0.3, 0.34, H + 0.5, 8), DARKWOOD, onDeck(d, 0, 0.25, -d.hz + (i * d.hz * 2) / n));
    for (let k = 0; k < rails; k++) bag.soft(rbox(0.28, 0.56, d.hz * 2, 0.08), plank(k + d.x + d.z), onDeck(d, 0, -d.hy + (k + 0.6) * (H / rails), 0));
  }
  for (const d of byKind(course, 'trestle')) for (let k = 0; k < 4; k++) bag.add(box(d.hx * 2, d.hy * 2, 0.82), plank(k + d.z * 3), onDeck(d, 0, 0, -d.hz + 0.5 + k * 0.93));
  for (const d of byKind(course, 'trestlerail')) bag.soft(rbox(0.34, 0.34, d.hz * 2, 0.08), PALE, onDeck(d, 0, 0.8, 0)).add(box(0.24, 0.24, d.hz * 2), WOOD, onDeck(d, 0, 0, 0)).soft(rbox(0.45, 2.3, 0.45, 0.08), DARKWOOD, onDeck(d));
  for (let z = R.z0 + 4; z < R.z1 - 1; z += 7) {
    for (const s of [-1, 1]) { bag.add(box(0.8, 34, 0.8), DARKWOOD, R.x + s * 5.8, -17.2, z, 0, 0, s * 0.1); for (const y of [-7, -20]) bag.add(box(0.45, 15, 0.45), WOOD, R.x, y, z + s * 0.3, 0, 0, s * 0.8); }
    for (const y of [-0.8, -13, -26]) bag.add(box(11 - y * 0.2, 0.7, 0.8), WOOD, R.x, y, z);
  }
  // Black powder stacked behind the ramp's fences.
  for (const s of [-1, 1]) for (const [dz, dy] of [[0, 0], [2.1, 0], [1.05, 1.75], [4.6, 0], [6.4, 0]]) {
    const x = (K.x0 + K.x1) / 2 + s * 6.6, z = K.z0 + 3.4 + dz;
    if (dz > 4) keg(bag, x, 0, z, 0.8, 1.9); else bag.soft(rbox(1.7, 1.7, 1.7, 0.1), PALE, x, 0.85 + dy, z).add(box(1.76, 0.6, 1.76), RED, x, 0.9 + dy, z);
  }
  // The water tower, its spout and its hoops.
  for (const s of solidsOf(course, 'towerleg')) bag.soft(rbox(0.85, 10.4, 0.85, 0.1), DARKWOOD, s.x, 5, s.z);
  for (const y of [1.8, 6.6]) for (const s of [-1, 1]) for (const e of [-1, 1]) bag.add(box(7.6, 0.35, 0.35), WOOD, W.x, y + 1.6, W.z + s * 3, 0, 0, e * 0.55).add(box(0.35, 0.35, 7.6), WOOD, W.x + s * 3, y + 1.6, W.z, e * 0.55);
  for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; bag.add(box(1.28, 7, 0.4), tint('#b0763f', 0.86 + hash(k, 5) * 0.26), W.x + Math.sin(a) * 4.8, 13.5, W.z + Math.cos(a) * 4.8, 0, a); }
  bag.soft(cyl(5.2, 5.2, 0.4, 24), DARKWOOD, W.x, 10, W.z).add(cone(5.9, 4.8, 12), '#8a3f2c', W.x, 19.4, W.z).soft(orb(0.5, 8), GOLD, W.x, 22, W.z);
  for (const y of [11.2, 13.5, 15.9]) bag.soft(ringGeo(5.03, 0.14, Math.PI * 2, 28), IRON, W.x, y, W.z, Math.PI / 2);
  bag.soft(tube([[W.x - 4.6, 11, W.z], [W.x - 6.6, 10.8, W.z], [W.x - 8, 8.6, W.z]], 0.4, 9), IRON);
  for (const [x, z, s] of course.cacti) bag.within([x, 0, z, 0, x, 0, s], (q) => {
    const g = '#4d9650', lit = '#66b05f';
    q.soft(pill(0.75, 4.9, 12), g, 0, 3, 0);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; q.soft(pill(0.09, 4.6, 5), lit, Math.cos(a) * 0.72, 3, Math.sin(a) * 0.72); }
    for (const [k, y] of [[-1, 2.6], [1, 3.6]]) q.soft(tube([[k * 0.4, y, 0], [k * 1.4, y + 0.1, 0], [k * 1.8, y + 0.8, 0], [k * 1.8, y + 1.9, 0]], 0.42, 9), g).soft(orb(0.42, 9), g, k * 1.8, y + 1.9, 0).soft(orb(0.26, 8), '#f0709a', k * 1.8, y + 2.35, 0);
    q.soft(orb(0.3, 8), '#f0709a', 0, 6.25, 0);
  });
  // The gold pan's rolled rim, and nuggets scattered on the mesa round it.
  const H = course.hole;
  bag.soft(ringGeo(course.pan.r + 0.2, 0.42, Math.PI * 2, 56), '#e9b53c', H.x, 0.02, H.z, Math.PI / 2, 0, 0, 1, 1, 0.5);
  for (let i = 0; i < 26; i++) { const a = hash(i, 1) * 6.3, r = course.pan.r - 1 - hash(i, 2) * 3.5, x = H.x + Math.cos(a) * r, z = H.z + Math.sin(a) * r; bag.add(ball(0.16 + hash(i, 3) * 0.16, 0), GOLD, x, course.heightAt(x, z) + 0.08, z, i, i, 0); }
  return bag.mesh(0.045);
}
function keg(b, x, y, z, r = 1.5, h = 2.8) {
  b.soft(lathe([[0, 0], [r * 0.82, 0], [r, h * 0.5], [r * 0.82, h], [0, h]], 18), RED, x, y, z);
  for (const k of [0.16, 0.84]) b.soft(ringGeo(r * 0.9, r * 0.07, Math.PI * 2, 18), IRON, x, y + h * k, z, Math.PI / 2);
  b.soft(cyl(r * 1.01, r * 1.01, h * 0.36, 18), CREAM, x, y + h * 0.5, z);
}

function canyon(course) {
  // Banded mesas on the horizon.
  const bag = new Bag();
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + hash(i, 1) * 0.2, r = 300 + hash(i, 2) * 230, h = 50 + hash(i, 3) * 70, w = 28 + hash(i, 4) * 40;
    const x = 50 + Math.cos(a) * r, z = 130 + Math.sin(a) * r;
    for (let k = 0; k < 5; k++) bag.add(cyl(w * (1 - k * 0.05), w * (1.09 - k * 0.05), h / 5, 9), ['#cf7447', '#e39a66', '#c4633c', '#e0895a', '#d57a4c'][k], x, -34 + (k + 0.5) * (h / 5), z, 0, i);
  }
  const mesh = bag.mesh();
  mesh.castShadow = false;
  return mesh;
}

/** Water that follows the sluice floor, with foam racing down it. */
function flume(course, group) {
  const F = course.flume, n = 24, m = (F.x0 + F.x1) / 2, w = F.x1 - F.x0;
  const geo = new THREE.PlaneGeometry(w, F.z1 - F.z0, 1, n).rotateX(-Math.PI / 2).translate(m, 0, (F.z0 + F.z1) / 2), P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) P.setY(i, course.heightAt(P.getX(i), P.getZ(i)) + 0.09);
  geo.computeVertexNormals();
  const water = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ color: 0x45b4dc })); water.receiveShadow = true;
  const bag = new Bag(), len = (F.z1 - F.z0) / n;
  for (let i = 0; i < n; i++) for (const x of [F.x0, F.x1]) { const z = F.z0 + (i + 0.5) * len, a = course.heightAt(x, z - len / 2), b = course.heightAt(x, z + len / 2); bag.add(box(0.5, 0.2, len + 0.05), PALE, x, (a + b) / 2 + 0.08, z, Math.atan2(a - b, len)); }
  const foam = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.28, 2.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe9fbff }), 34), o = new THREE.Object3D();
  foam.frustumCulled = false;
  group.add(water, bag.mesh(), foam);
  return (time) => {
    for (let i = 0; i < 34; i++) {
      const z = F.z0 + 1.5 + ((hash(i, 1) + time * (0.22 + hash(i, 2) * 0.06)) % 1) * (F.z1 - F.z0 - 3), x = F.x0 + 0.7 + hash(i, 3) * (w - 1.4);
      o.position.set(x, course.heightAt(x, z) + 0.15, z); o.rotation.x = Math.atan2(course.heightAt(x, z - 1) - course.heightAt(x, z + 1), 2); o.updateMatrix(); foam.setMatrixAt(i, o.matrix);
    }
    foam.instanceMatrix.needsUpdate = true;
  };
}

export default function build(course) {
  const group = new THREE.Group(), lamps = [];
  group.add(skirt(course, ['#cc6a3e', '#c25a34', '#d9834f', '#a94a2b'], 34, 0.04), sheet(-34, 0xd08a55), canyon(course));
  const river = new THREE.Mesh(new THREE.PlaneGeometry(900, 19), new THREE.MeshToonMaterial({ color: 0x3aa6d8 }));
  river.rotation.x = -Math.PI / 2; river.position.set(60, -33.6, 228);
  group.add(river, town(course, group), yard(course, group, lamps), ledge(course));
  const fire = flames(lamps), water = flume(course, group);
  const strip = chevrons(course, course.strip, { x: 0, z: 1 }, ['#ffd23f', '#ff4b3e'], 2.4);
  group.add(fire.mesh, strip.group);
  const y = course.levels.town + 2.85;
  const people = crowd([
    ['cowboy', 1, 2, 0.3], ['cowboy-f', 1, 17, 0.6], ['gunslinger', 1, 35, 0], ['cowboy', 1, 55, 0], ['cowboy-f', -1, -3, 0], ['gunslinger', -1, 8, 0], ['cowboy', -1, 21, 0.5], ['cowboy-f', -1, 40, 0.5],
  ].map(([id, s, z, hop]) => ({ id, x: s * 13.55, y, z, ry: -s * Math.PI / 2, hop })));
  group.add(people.group);
  // TNT that jumps when a ball touches it.
  const kegs = course.kegs.map(([x, z]) => {
    const bag = new Bag(); keg(bag, 0, 0, 0);
    bag.soft(tube([[0, 2.8, 0], [0.2, 3.3, 0], [0.6, 3.5, 0]], 0.07, 5), '#2b2420');
    const m = bag.mesh(0.05); m.position.set(x, 0, z);
    for (const a of [0, 1, 2]) { const l = sign('TNT', 1.7, 0.95, { bg: CREAM, fg: '#2b2420', font: 'Arial, sans-serif' }); l.position.set(Math.sin(a * 2.09) * 1.56, 1.4, Math.cos(a * 2.09) * 1.56); l.rotation.y = a * 2.09; m.add(l); }
    group.add(m);
    return { m, t: -9 };
  });
  const sparks = flames(course.kegs.map(([x, z]) => [x + 0.6, 3.4, z, 0.3])); group.add(sparks.mesh);
  const weedGeo = new THREE.WireframeGeometry(ball(0.9, 1)), weedMat = new THREE.LineBasicMaterial({ color: 0x9a7038 });
  const weeds = [0, 1, 2].map((i) => { const m = new THREE.LineSegments(weedGeo, weedMat); group.add(m); return { m, i }; });

  let coach = null;
  const pose = drawMovers(course, group, {
    // A coach and pair. It turns round at each side of the street.
    coach(m) {
      const bag = new Bag();
      bag.within([-1.35, -2, 0], (b) => {
        for (const e of [-1, 1]) { wheel(b, -1, 1, e * 1.45, 1); wheel(b, 1.2, 0.8, e * 1.45, 0.8); }
        b.add(cutout([[-1.6, 1.2], [1.4, 1.2], [1.8, 2.2], [1.7, 3.5], [-1.7, 3.5], [-1.9, 2.2]], 2.3, 0.08), RED).soft(rbox(3.9, 0.25, 2.8, 0.08), DARKWOOD, 0, 3.62, 0).add(box(3.4, 0.16, 2.6), GOLD, 0, 2.15, 0);
        for (const k of [-0.9, 0.85]) b.add(box(0.95, 0.85, 2.52), '#ffe2a0', k, 2.85, 0).add(box(0.1, 0.85, 2.58), RED, k, 2.85, 0);
        b.soft(rbox(1.3, 0.6, 1.5, 0.1), PALE, -0.8, 4, 0).soft(rbox(0.9, 0.5, 1, 0.1), '#5a3a22', 0.4, 3.95, 0).soft(rbox(0.7, 0.25, 2, 0.08), DARKWOOD, 1.9, 2.5, 0);
        for (const e of [-1, 1]) b.soft(orb(0.2, 8), '#ffd36a', 1.7, 2.7, e * 1.35);
      });
      for (const e of [-1, 1]) bag.within([1.95, -2, e * 0.72, 0, 0, 0, 0.92], (b) => pony(b, e > 0 ? '#8a5230' : '#e8d9c0', e > 0 ? '#2e1c14' : '#8d7358'));
      coach = { mesh: bag.mesh(0.045), m };
      return coach.mesh;
    },
    turntable() {
      const bag = new Bag(), { half, gap } = course.table;
      for (let k = 0; k < 12; k++) bag.add(box(gap * 2, 0.08, half / 6 - 0.06), plank(k + 40), 0, 0.05, -half + (k + 0.5) * (half / 6));
      for (const s of [-1, 1]) {
        bag.add(box(0.22, 0.16, half * 2), IRON, s * 1.2, 0.14, 0);
        bag.soft(rbox(0.8, 2.4, half * 2, 0.1), '#c8452f', s * gap, 1.2, 0).soft(rbox(1.1, 0.35, half * 2 + 0.2, 0.1), GOLD, s * gap, 2.35, 0).soft(rbox(1.1, 0.35, half * 2 + 0.2, 0.1), IRON, s * gap, 0.2, 0);
        for (let k = -3; k <= 3; k++) bag.add(box(1, 2.1, 0.25), '#8f2f22', s * gap, 1.25, k * 2);
        // The gantry overhead makes the way through easy to read from a distance.
        for (const e of [-1, 1]) bag.soft(rbox(0.5, 5.6, 0.5, 0.08), IRON, s * gap, 5, e * 3, e * -0.35);
      }
      bag.soft(rbox(gap * 2 + 0.8, 0.8, 1.6, 0.12), IRON, 0, 7.6, 0);
      bag.soft(ringGeo(1, 0.22, Math.PI * 2, 20), GOLD, 0, 9.2, 0).add(cutout([[-1, 0.5], [0, 1.9], [1, 0.5]], 0.3, 0.03), RED, 0, 8.7, 0);
      return bag.mesh(0.05);
    },
    orecart() {
      const bag = new Bag();
      const hull = (w0, w1, h, y, c) => bag.add(new THREE.CylinderGeometry(Math.SQRT1_2 * w1, Math.SQRT1_2 * w0, h, 4).rotateY(Math.PI / 4), c, 0, y, 0, 0, 0, 0, 1, 1, 1.42);
      hull(2.3, 3.3, 2, 0.1, '#77809a');
      bag.soft(rbox(3.5, 0.32, 4.8, 0.1), IRON, 0, 1.1, 0).soft(rbox(2.2, 0.4, 4.2, 0.1), IRON, 0, -0.95, 0);
      for (const s of [-1, 1]) for (const z of [-1.4, 0, 1.4]) bag.add(box(0.16, 2, 0.3), IRON, s * 1.45, 0.1, z, 0, 0, s * -0.24);
      for (const z of [-1, 1]) { bag.soft(rbox(1.2, 0.5, 0.4, 0.1), RED, 0, -0.6, z * 2.3); for (const s of [-1, 1]) bag.soft(cyl(0.6, 0.6, 0.3, 14), '#23252c', s * 1.2, -1.1, z * 1.3, 0, 0, Math.PI / 2).soft(cyl(0.2, 0.2, 0.36, 8), GOLD, s * 1.2, -1.1, z * 1.3, 0, 0, Math.PI / 2); }
      for (let i = 0; i < 20; i++) bag.add(ball(0.62, 0), i % 3 ? GOLD : '#9a6a44', (hash(i, 1) - 0.5) * 2.3, 1.15 + hash(i, 2) * 0.55, (hash(i, 3) - 0.5) * 3.5, i, i, 0);
      return bag.mesh(0.05);
    },
    waterwheel(m) {
      const bag = new Bag(), { r, hw, n } = course.wheel;
      m.boxes.forEach((b, i) => {
        const a = (i / n) * Math.PI * 2, at = new THREE.Matrix4().makeRotationX(a);
        bag.within([at], (q) => {
          q.soft(rbox(hw * 2, b.hy * 2, 0.36, 0.1), i % 2 ? PALE : WOOD, 0, -(r - 1.1), 0);
          for (const s of [-1, 1]) q.add(box(0.4, r - 1, 0.5), DARKWOOD, s * (hw - 0.5), -(r - 1) / 2, 0);
        });
      });
      for (const s of [-1, 1]) for (const k of [r - 2.1, r - 0.35]) bag.soft(ringGeo(k, 0.24, Math.PI * 2, 32), k > 6 ? RED : DARKWOOD, s * (hw - 0.4), 0, 0, 0, Math.PI / 2);
      bag.soft(cyl(1.1, 1.1, hw * 2, 14), DARKWOOD, 0, 0, 0, 0, 0, Math.PI / 2);
      return bag.mesh(0.05);
    },
  });
  let now = 0;
  return {
    group,
    onBump(i) { if (kegs[i]) kegs[i].t = now; },
    update(time, tick) {
      now = time;
      pose(time, tick); fire.update(time); sparks.update(time); strip.update(time); water(time); people.update(time);
      const t = tick ?? time * 60, v = moverPos(coach.m, t + 1).x - moverPos(coach.m, t).x;
      coach.mesh.rotation.y = (1 - Math.max(-1, Math.min(1, v * 25))) * Math.PI / 2;
      for (const k of kegs) { const a = time - k.t, s = a < 0.6 ? 1 + 0.35 * Math.exp(-a * 7) * Math.cos(a * 30) : 1; k.m.scale.set(s, 2 - s, s); }
      for (const { m, i } of weeds) {
        const u = (time * 0.09 + i * 0.37) % 1;
        m.position.set(-9 + i * 8 + Math.sin(time * 0.7 + i) * 2, course.heightAt(0, -20 + u * 88) + 0.9 + Math.abs(Math.sin(time * 3 + i)) * 0.9, -20 + u * 88);
        m.rotation.set(time * 3 + i, i, 0);
      }
    },
  };
}
