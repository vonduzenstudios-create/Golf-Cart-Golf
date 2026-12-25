// Pharaoh's Tomb scenery: painted sandstone passages, the three doors and the mural that gives them away, boulders,
// swinging axes, the altar pyramid, statues and the dig up on the sand. Colliders live in shared/courses/tomb.js.
import * as THREE from 'three';
import { Bag, blocks, byKind, solidsOf, hullGeo, drawMovers, flames, masonry, onDeck, onWall, patch, tunnelMouth, hash, box, cyl, cone, rbox, orb, pill, ringGeo, lathe, tube, cutout } from '../adventure-decor-kit.js';
import { crowd } from '../crowd.js';
import { moverPos } from '../../../shared/sim.js';

const SAND = ['#d8b27a', '#cfa76e', '#dfbb86', '#c79f67'], GOLD = '#ffc933', BLUE = '#1f56c4', TEAL = '#1f9e95', RED = '#c9452f', INK = '#2b2420', CREAM = '#f6ecd2', WOOD = '#8a5a2c';

/** Door signs, facing -z, about 2.4 across. */
const SIGNS = {
  scarab(b, c = TEAL) {
    b.soft(orb(0.62, 14), c, 0, -0.1, 0, 0, 0, 0, 1, 1.25, 0.45).soft(orb(0.4, 12), c, 0, 0.72, 0, 0, 0, 0, 1, 0.75, 0.5).add(box(0.05, 1.3, 0.1), GOLD, 0, -0.2, -0.27).soft(orb(0.3, 12), RED, 0, 1.25, 0, 0, 0, 0, 1, 1, 0.4);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) b.soft(pill(0.13, 1.05 - k * 0.12, 6), [BLUE, GOLD, RED][k], s * (0.95 - k * 0.08), 0.35 - k * 0.36, 0, 0, 0, s * (-1.15 - k * 0.22));
      b.soft(tube([[s * 0.4, 0.8, 0], [s * 0.8, 1.05, 0], [s * 0.55, 1.35, 0]], 0.08, 5), c).soft(tube([[s * 0.4, -0.7, 0], [s * 0.85, -0.9, 0], [s * 0.75, -1.2, 0]], 0.08, 5), c);
    }
  },
  eye(b) {
    b.add(cutout([[-1.2, 0], [-0.6, 0.45], [0, 0.58], [0.6, 0.45], [1.25, 0.02], [0.6, -0.36], [0, -0.45], [-0.6, -0.36]], 0.14), INK).add(cutout([[-0.9, 0.02], [-0.45, 0.31], [0, 0.39], [0.45, 0.31], [0.9, 0.02], [0.45, -0.22], [0, -0.28], [-0.45, -0.22]], 0.2), CREAM)
      .soft(orb(0.34, 12), BLUE, 0, 0.05, -0.12, 0, 0, 0, 1, 1, 0.4).soft(tube([[-1.15, 0.55, 0], [0, 0.95, 0], [1.2, 0.5, 0]], 0.11, 6), INK).soft(tube([[0.1, -0.45, 0], [0.05, -1.1, 0]], 0.1, 6), INK).soft(tube([[-0.3, -0.4, 0], [-0.75, -1, 0], [-1.2, -0.85, 0], [-1.05, -0.65, 0]], 0.09, 6), INK);
  },
  cobra(b) {
    b.soft(tube([[-0.9, -1.1, 0], [0.1, -1.15, 0], [0.9, -0.95, 0], [0.4, -0.65, 0], [-0.25, -0.5, 0], [0, 0.2, 0]], 0.2, 8), '#3f9d4b').soft(orb(0.7, 14), '#3f9d4b', 0, 0.45, 0, 0, 0, 0, 1, 1.15, 0.28).soft(orb(0.3, 12), '#57b368', 0, 1.2, -0.15, 0, 0, 0, 1, 0.8, 1.3);
    for (let k = 0; k < 4; k++) b.add(box(0.75 - Math.abs(k - 1.5) * 0.14, 0.12, 0.1), GOLD, 0, 0 + k * 0.28, -0.2);
    for (const s of [-1, 1]) b.soft(orb(0.07, 6), RED, s * 0.17, 1.28, -0.45);
  },
};

function passages(course, spots) {
  const bag = new Bag(), trim = new Bag();
  masonry(bag, course.walls, { colors: SAND, cap: '#e6c893', bw: 3, bh: 1.25, relief: 0.08 });
  for (const w of course.walls) {
    const L = w.b - w.a, mid = (w.a + w.b) / 2;
    // A painted frieze, a skirting band, and pilasters with lotus capitals.
    trim.add(box(L, 0.14, 0.16), GOLD, onWall(w, mid, w.y1 - 0.35, -0.04)).add(box(L, 0.14, 0.16), GOLD, onWall(w, mid, w.y1 - 1.15, -0.04)).add(box(L, 0.45, 0.14), '#a9713f', onWall(w, mid, w.y0 + 2.75, -0.04));
    const n = Math.max(1, Math.round(L / 1.5));
    for (let i = 0; i < n; i++) trim.add(i % 4 === 3 ? cyl(0.24, 0.24, 0.1, 10).rotateX(Math.PI / 2) : box(L / n - 0.4, 0.42, 0.1), [BLUE, TEAL, RED, CREAM][i % 4], onWall(w, w.a + (i + 0.5) * (L / n), w.y1 - 0.75, -0.05));
    const m = w.L > 12 ? Math.round(w.L / 13) : 0;
    for (let i = 0; i <= m && m; i++) {
      const a = Math.min(w.L - 0.8, Math.max(0.8, (i / m) * w.L));
      trim.within([onWall(w, a, w.y0 + 2.5, -0.05)], (b) => { b.soft(cyl(0.45, 0.55, 3.3, 10), SAND[2], 0, 1.65, 0).soft(lathe([[0.42, 0], [0.55, 0.25], [0.85, 0.75], [0.7, 0.8]], 12), TEAL, 0, 3.2, 0).soft(ringGeo(0.5, 0.08, Math.PI * 2, 12), GOLD, 0, 3.15, 0, Math.PI / 2); });
      if (i < m) { const k = a + w.L / m / 2; spots.push([w.x0 + w.dx * k + w.nx * 0.9, w.y1 + 1.6, w.z0 + w.dz * k + w.nz * 0.9, 1]); }
    }
  }
  for (const [x, y, z] of spots) trim.soft(lathe([[0.15, -1.2], [0.2, -0.6], [0.45, -0.4], [0.75, 0], [0.62, 0], [0.4, -0.2]], 12), WOOD, x, y, z);
  // Bank corners: solid gold wedges with a sun disc.
  for (const s of solidsOf(course, 'bank')) {
    const { x, z, ix, iz, cut, h } = s.bank, face = Math.atan2(ix, iz);
    bag.add(hullGeo(s), (px, py) => (py > h - 0.3 ? '#ffd95e' : GOLD));
    trim.within([x + (ix * cut) / 2, h / 2 + 0.1, z + (iz * cut) / 2, 0, face, 0], (b) => {
      b.soft(cyl(1.05, 1.05, 0.24, 22), RED, 0, 0, 0.02, Math.PI / 2);
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; b.add(cone(0.2, 0.75, 4), '#e09a14', Math.cos(a) * 1.6, Math.sin(a) * 1.6, 0.05, 0, 0, a - Math.PI / 2); }
      for (const k of [-1, 1]) for (const y of [1.55, -1.75]) b.add(box(5.6, 0.22, 0.2), BLUE, k * 5, y, 0);
      for (const k of [-6.5, -4.5, 4.5, 6.5]) b.soft(orb(0.5, 10), k > 0 ? TEAL : RED, k, -0.1, 0, 0, 0, 0, 1, 1.2, 0.35);
    });
  }
  for (const s of solidsOf(course, 'obelisk')) {
    bag.add(cyl(0.95, 1.75, 9, 4), (x, y) => (Math.floor(y / 1.5) % 2 ? SAND[2] : SAND[0]), s.x, 4.7, s.z, 0, Math.PI / 4).add(cone(1.38, 1.9, 4), GOLD, s.x, 10.1, s.z, 0, Math.PI / 4);
    trim.soft(cyl(1.75, 1.95, 0.5, 20), '#a9713f', s.x, 0.25, s.z);
    for (const a of [0, 1, 2, 3]) for (const y of [1.8, 3.4, 5, 6.6]) { const r = (1.75 - (y / 9.2) * 0.8) * 0.72; trim.add(y % 3.2 < 1 ? box(0.6, 0.18, 0.1) : box(0.2, 0.7, 0.1), y > 4 ? BLUE : INK, s.x + Math.sin(a * 1.571) * r, y, s.z + Math.cos(a * 1.571) * r, 0, a * 1.571, 0); }
  }
  // The golden wall in the Hall of Doors, painted with a winged sun.
  for (const d of byKind(course, 'sunwall')) {
    trim.soft(rbox(d.hx * 2, d.hy * 2, d.hz * 2, 0.25), GOLD, onDeck(d)).soft(rbox(d.hx * 2 + 0.4, 0.5, d.hz * 2 + 0.4, 0.15), BLUE, onDeck(d, 0, d.hy, 0)).soft(rbox(d.hx * 2 + 0.3, 0.5, d.hz * 2 + 0.3, 0.15), '#a9713f', onDeck(d, 0, 0.25 - d.hy, 0));
    for (const s of [-1, 1]) {
      trim.soft(cyl(0.85, 0.85, 0.24, 20), RED, onDeck(d, s * d.hx, 0.2, 0, 0, 0, Math.PI / 2));
      for (const k of [-1, 1]) for (let i = 0; i < 4; i++) trim.soft(pill(0.17, 3.4 - i * 0.65, 6), [BLUE, TEAL, RED, '#e09a14'][i], onDeck(d, s * (d.hx + 0.02), 0.65 - i * 0.42, k * (2.9 - i * 0.35), Math.PI / 2 + k * 0.12));
    }
  }
  const group = new THREE.Group();
  group.add(bag.mesh(), trim.mesh(0.035));
  return group;
}

function doors(course) {
  const bag = new Bag();
  for (const p of course.portals) {
    tunnelMouth(bag, p, { stone: [SAND[1], SAND[3], SAND[0]], key: GOLD, n: 9 });
    // Each door has a gilded porch with its sign over it, taller than the wall so it can be seen from the way in.
    bag.within([p.x, 0, p.z + 1.7], (b) => {
      b.soft(rbox(6.4, 4, 0.8, 0.2), SAND[3], 0, 6.9, 0.3).soft(rbox(7, 0.6, 1.1, 0.15), GOLD, 0, 9, 0.2).soft(rbox(7, 0.4, 1.1, 0.12), BLUE, 0, 4.9, 0.2);
      for (const s of [-1, 1]) b.soft(cyl(0.38, 0.46, 9, 12), RED, s * 3.75, 4.5, 0).soft(lathe([[0.36, 0], [0.5, 0.3], [0.8, 0.8], [0.6, 0.85]], 12), TEAL, s * 3.75, 8.9, 0);
      b.within([0, 6.85, -0.25, 0, 0, 0, 1.25], SIGNS[p.sign]);
    });
  }
  // The stelae either side of the tee: a figure bowing to the sign of the right door.
  const right = course.portals.find((p) => p.to.z > 150).sign, T = course.top;
  for (const s of [-1, 1]) bag.within([s * 16.5, T, 20, 0, s * 0.62, 0], (b) => {
    b.soft(rbox(8, 1, 2.4, 0.2), '#a9713f', 0, 0.4, 0).soft(rbox(7, 7.4, 1, 0.25), SAND[2], 0, 4.4, 0).add(new THREE.CylinderGeometry(3.5, 3.5, 1, 24, 1, false, 0, Math.PI).rotateX(-Math.PI / 2).rotateZ(Math.PI / 2 * 0), SAND[2], 0, 8.05, 0);
    for (const k of [-1, 1]) b.soft(rbox(0.4, 7.4, 1.2, 0.1), GOLD, k * 3.4, 4.4, 0);
    b.soft(ringGeo(3.4, 0.22, Math.PI, 20), GOLD, 0, 8.1, -0.4).add(box(6.4, 0.25, 1.15), BLUE, 0, 2.6, 0);
    b.within([0, 6.6, -0.62, 0, 0, 0, 1.75], SIGNS[right]);
    // Two worshippers and a row of glyphs underneath.
    for (const k of [-1, 1]) b.within([k * 2.3, 3.4, -0.55, 0, 0, 0, 0.9], (q) => q.soft(orb(0.3, 8), INK, 0, 1.15, 0, 0, 0, 0, 1, 1, 0.4).add(cutout([[-0.4, -0.7], [0.4, -0.7], [0.22, 0.85], [-0.22, 0.85]], 0.1), RED).soft(tube([[0, 0.6, 0], [-k * 0.6, 0.8, 0], [-k * 0.75, 1.3, 0]], 0.09, 5), INK));
    for (let k = 0; k < 7; k++) b.add(k % 2 ? box(0.2, 0.7, 0.1) : box(0.55, 0.22, 0.1), [BLUE, RED, INK][k % 3], -2.4 + k * 0.8, 1.7, -0.55);
  });
  return bag.mesh(0.04);
}

function anubis(bag, x, y, z, ry, s = 1) {
  bag.within([x, y, z, 0, ry, 0, s], (b) => {
    b.soft(rbox(4.4, 1.2, 4.4, 0.2), SAND[0], 0, 0.6, 0).soft(rbox(3.8, 0.4, 3.8, 0.1), GOLD, 0, 1.35, 0);
    for (const k of [-0.7, 0.7]) b.soft(cyl(0.55, 0.42, 3.4, 10), INK, k, 3.1, k * 0.35).soft(rbox(0.8, 0.45, 1.5, 0.15), INK, k, 1.75, 0.35 + k * 0.35);
    b.soft(lathe([[1.35, 0], [1.15, 1.1], [0.95, 1.7]], 14), CREAM, 0, 3.7, 0, 0, 0, 0, 1, 1, 0.75).soft(rbox(0.8, 1.7, 0.2, 0.06), BLUE, 0, 4.4, 0.95).soft(ringGeo(0.98, 0.16, Math.PI * 2, 16), GOLD, 0, 5.35, 0, Math.PI / 2, 0, 0, 1, 0.8, 1);
    b.soft(lathe([[0.85, 0], [1.1, 1], [1.45, 1.9], [0.7, 2.4]], 14), INK, 0, 5.3, 0, 0, 0, 0, 1, 1, 0.65).soft(lathe([[1.6, 0], [1.3, 0.5], [0.55, 0.75]], 16), GOLD, 0, 7, 0, 0, 0, 0, 1, 1, 0.75).soft(lathe([[1.35, 0], [1.05, 0.45], [0.5, 0.6]], 16), BLUE, 0, 7.2, 0, 0, 0, 0, 1, 1, 0.75);
    for (const k of [-1, 1]) b.soft(pill(0.34, 1.6), INK, k * 1.6, 6.2, 0.1, 0, 0, k * 0.12).soft(pill(0.29, 1.4), INK, k * 1.75, 4.8, k > 0 ? 0.6 : 0.2, k > 0 ? -0.7 : -0.1).soft(cyl(0.36, 0.36, 0.35, 10), GOLD, k * 1.62, 5.7, 0.12);
    b.soft(orb(0.72, 14), INK, 0, 8.5, 0, 0, 0, 0, 1, 1, 1.1).soft(cyl(0.2, 0.45, 1.5, 10), INK, 0, 8.35, 1.05, Math.PI / 2).soft(orb(0.2, 8), '#111', 0, 8.45, 1.8);
    for (const k of [-1, 1]) b.soft(cone(0.34, 1.7, 8), INK, k * 0.42, 9.7, -0.1, 0, 0, k * -0.08).add(cone(0.16, 1.1, 4), GOLD, k * 0.42, 9.6, 0.16).soft(orb(0.12, 8), GOLD, k * 0.36, 8.7, 0.62).soft(rbox(0.35, 1.7, 0.7, 0.1), BLUE, k * 0.72, 7.9, 0.05);
    b.soft(cyl(0.12, 0.12, 9.4, 8), GOLD, 1.95, 6, 1.35).soft(ringGeo(0.45, 0.12, Math.PI * 2, 12), GOLD, 1.95, 11.1, 1.35);
  });
}

function sphinx(bag, x, y, z, ry) {
  bag.within([x, y, z, 0, ry, 0], (b) => {
    b.soft(rbox(9, 1.8, 21, 0.3), SAND[3], 0, 0.6, 0).soft(rbox(9.5, 0.5, 21.5, 0.15), SAND[1], 0, 1.6, 0);
    b.soft(pill(2.7, 9.5, 14), SAND[0], 0, 4.4, -2.6, Math.PI / 2).soft(orb(3, 14), SAND[0], 0, 4.5, 2.6).soft(orb(2.6, 12), SAND[0], 2, 3.6, -7).soft(orb(2.6, 12), SAND[0], -2, 3.6, -7);
    for (const k of [-1, 1]) {
      b.soft(rbox(1.6, 1.6, 8.5, 0.6), SAND[2], k * 2.2, 2.6, 6).soft(orb(1.05, 10), SAND[2], k * 2.2, 2.6, 10);
      for (const t of [-0.4, 0, 0.4]) b.add(box(0.08, 0.7, 0.9), SAND[3], k * 2.2 + t, 2.5, 10.7);
      b.soft(rbox(1.5, 1.4, 3.8, 0.5), SAND[2], k * 3.3, 2.5, -6);
    }
    b.soft(tube([[2.2, 3, -9], [4.2, 2.6, -8], [4.6, 2.7, -5]], 0.45, 8), SAND[0]);
    b.soft(lathe([[2.5, 0], [2.1, 2], [1.7, 4]], 14), SAND[2], 0, 5, 4).soft(orb(1.75, 16), '#e8c093', 0, 10, 4.5, 0, 0, 0, 0.95, 1.15, 1);
    // The striped headcloth.
    for (let k = 0; k < 8; k++) b.soft(rbox(3.5 + k * 0.34, 0.62, 2.8, 0.2), k % 2 ? BLUE : GOLD, 0, 11.4 - k * 0.6, 3.5);
    for (const k of [-1, 1]) for (let i = 0; i < 4; i++) b.soft(rbox(1, 0.6, 1.6, 0.2), i % 2 ? GOLD : BLUE, k * 2.2, 6.6 - i * 0.6, 4.5);
    b.soft(orb(1.95, 16), GOLD, 0, 11.1, 4, 0, 0, 0, 1, 0.6, 1);
    b.soft(tube([[0, 11.6, 5.6], [0, 12.3, 6.1], [0, 13, 5.7]], 0.2, 7), TEAL).soft(orb(0.35, 8), TEAL, 0, 13, 5.8);
    for (const k of [-1, 1]) b.soft(orb(0.34, 10), CREAM, k * 0.66, 10.3, 5.95, 0, 0, 0, 1.2, 0.65, 0.5).soft(orb(0.17, 8), INK, k * 0.66, 10.3, 6.1).add(box(0.9, 0.14, 0.16), INK, k * 0.7, 10.75, 6);
    b.soft(orb(0.28, 8), '#dcb082', 0, 9.8, 6.2, 0, 0, 0, 0.8, 1.2, 1).add(box(0.9, 0.12, 0.12), '#9a5a3a', 0, 9.1, 6.05).soft(cyl(0.2, 0.32, 1.6, 8), BLUE, 0, 7.8, 5.9);
  });
}

function monuments(course) {
  const bag = new Bag(), fine = new Bag(), P = course.pyramid, T = course.top;
  // The great pyramid: stepped courses, a doorway and a gold cap.
  const n = 18;
  for (let i = 0; i < n; i++) {
    const w = P.half * 2 * (1 - i / n), h = P.h / n;
    const geo = box(w - 0.4, h, w - 0.4, Math.max(1, Math.round(w / 4)), 1, Math.max(1, Math.round(w / 4)));
    bag.add(geo, i >= n - 2 ? GOLD : (x, y, z) => SAND[Math.floor(hash(Math.floor(x / 4) + i * 7, Math.floor(z / 4)) * 4)], P.x, P.y + (i + 0.5) * h - 0.5, P.z);
  }
  bag.add(hullGeo(solidsOf(course, 'pyramid')[0]), SAND[1]);
  for (const s of [-1, 1]) anubis(fine, 22, T, 164 + s * 15.5, -Math.PI / 2, 0.85);
  sphinx(fine, -31, T - 0.6, 12, 1.05);
  // Columns in the burial chamber.
  for (const [x, z] of course.columns) {
    fine.soft(cyl(2, 2.1, 0.7, 20), SAND[3], x, 0.35, z).soft(lathe([[1.75, 0], [1.65, 1.2], [1.5, 8]], 18), SAND[2], x, 0.6, z).soft(lathe([[1.5, 0], [1.6, 0.4], [2.6, 2], [2.4, 2.2], [1.6, 2.2]], 18), TEAL, x, 8.4, z).soft(rbox(3.6, 0.8, 3.6, 0.12), GOLD, x, 10.9, z);
    for (const [y, c] of [[1.3, RED], [2, GOLD], [4.8, BLUE], [5.5, GOLD], [7.9, RED], [8.4, GOLD]]) fine.soft(ringGeo(1.62, 0.17, Math.PI * 2, 20), c, x, y, z, Math.PI / 2);
  }
  // The sarcophagus: a carved gold figure lying on its lid.
  for (const d of byKind(course, 'sarcophagus')) fine.within([d.x, 0, d.z], (b) => {
    b.soft(rbox(4.5, 1.8, 12, 0.25), SAND[3], 0, 0.9, 0).soft(rbox(4.1, 0.4, 11.6, 0.12), BLUE, 0, 1.9, 0).soft(rbox(3.4, 0.9, 10.4, 0.4), GOLD, 0, 2.3, 0);
    b.soft(orb(1.05, 14), '#e8c093', 0, 3, 3.6).soft(pill(1.25, 4.6, 12), GOLD, 0, 2.6, -0.4, Math.PI / 2, 0, 0, 1, 1, 0.7);
    for (let k = 0; k < 6; k++) b.soft(rbox(2.7 - k * 0.12, 0.35, 0.42, 0.1), k % 2 ? BLUE : TEAL, 0, 3.25 - k * 0.05, 1 - k * 0.85);
    for (let k = 0; k < 5; k++) b.soft(ringGeo(1.2, 0.2, Math.PI, 14), k % 2 ? GOLD : BLUE, 0, 2.7, 3.1 + k * 0.38);
    for (const s of [-1, 1]) b.soft(tube([[s * 1.3, 2.9, 2], [s * 0.9, 3.7, 1.4], [-s * 0.5, 3.8, 1.8]], 0.25, 7), GOLD);
  });
  // Shaduf, crates, jars and a tent up on the sand: the dig is still going on.
  fine.within([26, T, 30, 0, -0.7, 0], (b) => {
    b.add(cutout([[-4.2, 0], [0, 4.6], [4.2, 0]], 7, 0), (x, y, z) => (Math.floor((z + 60) / 1.2) % 2 ? CREAM : '#c98d4f')).add(cutout([[-1.5, 0], [0, 3.2], [1.5, 0]], 7.2, 0), '#4a3626');
    b.soft(cyl(0.12, 0.12, 8, 6), WOOD, 0, 4.6, 0, Math.PI / 2);
    for (const [x, z, s] of [[6.5, 1, 1.6], [6.3, 3, 1.2], [8, 2, 1.4]]) b.soft(rbox(s, s, s, 0.08), '#b07a42', x, s / 2, z, 0, x, 0);
    for (const [x, z] of [[-6, 2], [-7.2, 3.2], [-5.6, 4]]) b.soft(lathe([[0, 0], [0.5, 0.1], [0.9, 0.9], [0.8, 1.5], [0.35, 1.9], [0.45, 2.2], [0.3, 2.2]], 14), '#b8623c', x, 0, z).soft(ringGeo(0.86, 0.07, Math.PI * 2, 14), BLUE, x, 1, z, Math.PI / 2);
  });
  // Gold heaped in the burial chamber's corners, up on the wall tops out of the way of the ball.
  for (const [x, z] of [[-48, 133], [-48, 191], [0, 192]]) { const y = course.heightAt(x, z); for (let k = 0; k < 22; k++) fine.soft(cyl(0.45, 0.45, 0.16, 10), k % 5 ? GOLD : '#e09a14', x + (hash(k, x) - 0.5) * 4, y + 0.2 + (1 - Math.abs(hash(k, x) - 0.5) * 2) * 1.3, z + (hash(k, z) - 0.5) * 3, hash(k, 3), 0, hash(k, 4)); fine.soft(lathe([[0, 0], [0.5, 0], [0.8, 1], [0.5, 1.8], [0.6, 2.1]], 12), TEAL, x + 2.4, y, z); }
  for (const [x, z, r, h] of [[-250, 300, 95, 90], [-110, 420, 70, 66], [260, 360, 110, 100], [340, -20, 60, 55]]) bag.add(cone(r, h, 4), '#dcae72', x, h / 2 - 8, z, 0, Math.PI / 4);
  const group = new THREE.Group();
  group.add(bag.mesh(), fine.mesh(0.045));
  return group;
}

export default function build(course) {
  const group = new THREE.Group(), T = course.top, spots = [];
  group.add(passages(course, spots), doors(course), monuments(course));
  const fire = flames(spots);
  group.add(fire.mesh);
  for (const r of course.quicksand) group.add(patch(r, 0, '#efd08c', 3, 0.9), patch({ x0: r.x0 + 2.4, x1: r.x1 - 2.4, z0: r.z0 + 3, z1: r.z1 - 3 }, 0.03, '#e2bd72', 3, 0.9), patch({ x0: r.x0 + 4.8, x1: r.x1 - 4.8, z0: r.z0 + 6, z1: r.z1 - 6 }, 0.06, '#cfa65c', 2, 0.6));
  // Frames the axes hang from.
  const frames = new Bag();
  for (const m of course.movers.filter((k) => k.id === 'axe')) {
    for (const s of [-1, 1]) frames.soft(rbox(1.5, 10.6, 1.5, 0.2), SAND[3], m.x, T + 4.6, m.z + s * 12.4).soft(rbox(1.9, 0.6, 1.9, 0.12), GOLD, m.x, T + 8.2, m.z + s * 12.4);
    frames.soft(rbox(1.3, 1.1, 27, 0.2), WOOD, m.x, m.y + 0.5, m.z);
    for (let k = -5; k <= 5; k++) frames.soft(rbox(1.4, 1.2, 0.5, 0.1), k % 2 ? BLUE : GOLD, m.x, m.y + 0.5, m.z + k * 2.3);
  }
  group.add(frames.mesh(0.05));
  const people = crowd([
    { id: 'explorer', x: 16.6, y: T, z: 9, ry: -1.9 }, { id: 'explorer-f', x: -16.8, y: T, z: 31, ry: 1.9, hop: 0.5 },
    { id: 'explorer', x: 24, y: T, z: 74, ry: Math.PI }, { id: 'explorer-f', x: 70, y: T, z: 104.6, ry: Math.PI, hop: 0.5 },
  ]);
  group.add(people.group);

  const boulders = [];
  const pose = drawMovers(course, group, {
    boulder(m) {
      const r = course.boulder, geo = new THREE.IcosahedronGeometry(r, 3), p = geo.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 0.97 + 0.05 * Math.sin(v.x * 1.7 + v.y) * Math.cos(v.z * 1.9 - v.y * 1.3); p.setXYZ(i, v.x * k, v.y * k, v.z * k); }
      const mesh = new Bag().add(geo, (x, y, z) => ['#9b7f5c', '#8d7252', '#a88b66'][Math.floor(hash(Math.round(x), Math.round(y * 1.2 + z * 3)) * 3)]).mesh(0.07);
      boulders.push({ mesh, m });
      return mesh;
    },
    axe(m) {
      const bag = new Bag(), y = m.boxes[0].y;
      bag.soft(cyl(0.2, 0.2, 9.4, 10), WOOD, 0, -4.9, 0).soft(cyl(0.42, 0.42, 0.9, 12), GOLD, 0, -0.3, 0, 0, 0, Math.PI / 2);
      for (let k = 0; k < 5; k++) bag.soft(ringGeo(0.22, 0.07, Math.PI * 2, 10), GOLD, 0, -1.8 - k * 1.5, 0, Math.PI / 2);
      // A crescent blade either side of the shaft.
      const arc = (r, a0, a1, k) => Array.from({ length: 13 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 12; return [Math.cos(a) * r[0], Math.sin(a) * r[1] + k]; });
      const blade = [...arc([2.75, 2.4], Math.PI * 0.94, Math.PI * 2.06, 0.5), ...arc([1.7, 0.95], Math.PI * 2.02, Math.PI * 0.98, 0.95)];
      bag.add(cutout(blade, 0.32, 0.08).rotateY(Math.PI / 2), '#cdd3de', 0, y, 0).add(cutout(blade.map(([a, b]) => [a * 0.72, b * 0.72 + 0.25]), 0.46, 0.04).rotateY(Math.PI / 2), '#8f97a8', 0, y, 0);
      bag.soft(orb(0.62, 12), RED, 0, y + 1.5, 0, 0, 0, 0, 0.7, 1, 1).soft(ringGeo(0.65, 0.12, Math.PI * 2, 16), GOLD, 0, y + 1.5, 0, 0, Math.PI / 2);
      return bag.mesh(0.05);
    },
    block(m) {
      const b = m.boxes[0], bag = new Bag();
      blocks(bag, { x: 0, y: 0, z: 0, ...b }, ['#b88d57', '#c39964', '#ad824d'], 2.2, 1.5);
      for (const y of [b.hy, -b.hy + 0.3]) bag.soft(rbox(b.hx * 2 + 0.3, 0.5, b.hz * 2 + 0.3, 0.12), GOLD, 0, y, 0);
      for (const s of [-1, 1]) bag.within([s * (b.hx + 0.1), 0.05, 0, 0, s * -Math.PI / 2, 0, 1.5], SIGNS.eye);
      return bag.mesh(0.05);
    },
  });
  return {
    group,
    update(time, tick) {
      pose(time, tick); fire.update(time); people.update(time);
      // A boulder's roll follows how far it has travelled.
      for (const { mesh, m } of boulders) mesh.rotation.z = -(moverPos(m, tick ?? time * 60).x - m.x) / course.boulder;
    },
  };
}
