// Royal Garden scenery: hedges and topiary, croquet hoops, flower beds, the fountain pool with its swans, peacocks, the
// turning rose hedge and the summer palace beside the lawn. Colliders live in shared/courses/royalgarden.js.
import * as THREE from 'three';
import { Bag, byKind, solidsOf, skirt, sheet, drawMovers, chevrons, onDeck, onWall, hash, tint, box, cyl, cone, rbox, orb, pill, ringGeo, lathe, tube, cutout } from '../adventure-decor-kit.js';
import { roundTower, banks, banner, hedge, kerb, shield, CROWN } from '../castle-props.js';
import { crowd } from '../crowd.js';
import { mat4, paint, merge, vcolMat } from '../toon.js';

const ROSES = ['#ff4f7d', '#ff8fb3', '#fff2f5', '#e8344f'], WHITE = '#f8f3ea', STONE = '#e9dcc3', GOLD = '#ffd23f', PURPLE = '#8a4fc0', PINK = '#ff8fb3', WOOD = '#8a5f38', LEAF = '#37984d';
const PALACE = ['#f6ead6', '#efe0c8', '#fbf1e0', '#eadabf'];

function hedges(course) {
  const bag = new Bag(), trim = new Bag();
  course.walls.forEach((w, i) => {
    const L = w.b - w.a, top = w.y1 + 0.45, H = top - w.y0;
    hedge(bag, L, H, w.t, [onWall(w, (w.a + w.b) / 2, w.y0 + H / 2, w.t / 2 + 0.05)], { roses: w.z0 > 148 || (w.x0 > 40 && w.x0 < 46) ? ROSES : null, density: 0.1, seed: i });
    bag.add(box(L, 0.4, 0.2), STONE, onWall(w, (w.a + w.b) / 2, w.y1 - 3.3, -0.02));
    // Clipped shapes along the top: balls and cones by turns.
    const n = Math.max(1, Math.round(w.L / 9));
    for (let k = 0; k < n; k++) {
      const at = (y) => onWall(w, ((k + 0.5) / n) * w.L, top + y, w.t * 0.6);
      if ((k + i) % 2) bag.soft(orb(0.95, 9), LEAF, at(0.8)).soft(orb(0.5, 8), tint(LEAF, 1.15), at(1.95));
      else bag.soft(cone(0.95, 2.6, 9), tint(LEAF, 0.9), at(1.25)).soft(orb(0.24, 6), GOLD, at(2.6));
    }
  });
  byKind(course, 'mazehedge').forEach((d, i) => hedge(bag, d.hx * 2, d.hy * 2 + 0.3, d.hz * 2, [onDeck(d, 0, 0.1, 0)], { seed: i + 40 }));
  // Tubs of flowers at the free ends of the maze's hedges.
  banks(bag, course, '#2f8a45', '#46ad5c', (b, k) => {
    b.within([0, 0, 0, 0, 0, 0], (q) => { for (let i = 0; i < 26; i++) q.soft(orb(0.42, 7), ROSES[i % 4], (i / 25 - 0.5) * k.cut * 1.15, 0.1 + Math.sin(i * 0.75) * 0.8, 0.1); });
    b.soft(cutout(CROWN, 0.3), GOLD, 0, 0.15, 0.1, 0, 0, 0, 1.4);
  });
  const g = new THREE.Group();
  g.add(bag.mesh(), trim.parts.length ? trim.mesh(0.04) : new THREE.Group());
  return g;
}

function lawn(course) {
  const bag = new Bag();
  course.hoops.forEach((h, i) => {
    // A striped arch over each gap, with a crowned number plate.
    const arc = Array.from({ length: 13 }, (_, k) => { const a = (k / 12) * Math.PI; return [Math.cos(a) * 3.1, 5 + Math.sin(a) * 1.9]; });
    for (let k = 0; k < 12; k++) { const [x0, y0] = arc[k], [x1, y1] = arc[k + 1]; bag.soft(cyl(0.42, 0.42, Math.hypot(x1 - x0, y1 - y0) + 0.12, 10), k % 2 ? WHITE : '#e8344f', h.x + (x0 + x1) / 2, (y0 + y1) / 2, h.z, 0, 0, Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2); }
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) bag.soft(cyl(0.42, 0.42, 1, 10), k % 2 ? '#e8344f' : WHITE, h.x + s * 3.1, k + 0.5, h.z);
    shield(bag, [PURPLE, '#2f6fb8', '#e8344f'][i], CROWN, GOLD, [h.x, 7.9, h.z], 0.95);
  });
  // Flower beds: low drifts of blooms inside a stone edge.
  const bloom = merge([paint(cyl(0.05, 0.05, 0.6, 4), '#3f9d4b', mat4(0, 0.3, 0)), paint(new THREE.IcosahedronGeometry(0.26, 0), '#ffffff', mat4(0, 0.66, 0))]);
  const spots = [];
  for (const b of course.beds) {
    const w = b.x1 - b.x0;
    if (w < 1.5) continue;
    for (const z of [b.z0, b.z1]) bag.soft(rbox(w, 0.3, 0.4, 0.1), STONE, (b.x0 + b.x1) / 2, 0.08, z);
    for (let i = 0; i < w * 7; i++) spots.push([b.x0 + 0.5 + hash(i, b.z0) * (w - 1), b.z0 + 0.5 + hash(i, b.x0 + 3) * 7]);
  }
  const flowers = new THREE.InstancedMesh(bloom, vcolMat(), spots.length), c = new THREE.Color();
  spots.forEach(([x, z], i) => { flowers.setMatrixAt(i, mat4(x, 0, z, 0, i, 0, 0.8 + hash(i, 2) * 0.6)); flowers.setColorAt(i, c.set(['#ff4f7d', '#ffd23f', '#ffffff', '#b06be0', '#ff914d'][i % 5])); });
  flowers.frustumCulled = false;
  const g = new THREE.Group();
  g.add(bag.mesh(0.045), flowers);
  return g;
}

/** Topiary animals on their planters. */
const topiary = {
  swan(b) {
    b.soft(orb(1.5, 12), LEAF, 0, 1.2, 0.2, 0, 0, 0, 0.8, 0.75, 1.15).soft(tube([[0, 1.5, 1.4], [0, 2.8, 1.9], [0, 3.9, 1.3], [0, 4, 0.5 + 1.4]], 0.4, 8), tint(LEAF, 1.1)).soft(orb(0.5, 9), LEAF, 0, 4, 2).soft(cone(0.24, 0.8, 8), '#ff914d', 0, 3.9, 2.7, Math.PI / 2);
    for (const s of [-1, 1]) b.soft(orb(1.05, 9), tint(LEAF, 0.88), s * 0.85, 1.7, -0.3, 0.3, 0, s * 0.3, 0.4, 0.8, 1.3);
  },
  hare(b) {
    b.soft(orb(1.35, 12), LEAF, 0, 1.3, 0, 0, 0, 0, 0.95, 1.1, 1).soft(orb(0.85, 10), tint(LEAF, 1.1), 0, 2.9, 0.4);
    for (const s of [-1, 1]) b.soft(pill(0.24, 1.3, 8), LEAF, s * 0.4, 4.2, 0.2, -0.1, 0, s * -0.16).soft(orb(0.5, 8), tint(LEAF, 0.9), s * 0.75, 0.5, 0.8).soft(orb(0.13, 6), '#2b2420', s * 0.36, 3.05, 1.15);
    b.soft(orb(0.42, 8), WHITE, 0, 1, -1.3);
  },
};

function water(course) {
  const bag = new Bag(), F = course.fountain, I = course.pool.isle;
  kerb(bag, I.x, 0.05, I.z, I.r - 0.2, STONE, 40);
  // Three tiers, a gilt swan on top.
  bag.soft(lathe([[0, 0], [F.r, 0], [F.r + 0.1, 0.5], [F.r - 0.1, 1.5], [F.r - 0.4, 1.5], [F.r - 0.5, 1]], 26), STONE, F.x, 0, F.z).soft(lathe([[0.9, 0], [0.6, 1], [0.7, 2.4], [2, 3], [2, 3.3], [1.7, 3.1], [0, 3]], 22), WHITE, F.x, 0.8, F.z).soft(lathe([[0.45, 0], [0.35, 1.3], [1.15, 1.8], [1.15, 2.05], [0, 1.9]], 18), WHITE, F.x, 3.8, F.z);
  bag.within([F.x, 5.7, F.z, 0, 2.6, 0, 0.42], (b) => { b.soft(orb(1.5, 12), GOLD, 0, 1.2, 0.2, 0, 0, 0, 0.8, 0.75, 1.15).soft(tube([[0, 1.5, 1.4], [0, 2.9, 1.9], [0, 4, 1.2], [0, 3.9, 2]], 0.34, 8), GOLD); });
  for (const [y, r] of [[1.35, F.r - 0.4], [3.95, 1.75], [5.72, 1]]) bag.add(new THREE.CircleGeometry(r, 22), '#6fd0f0', F.x, y, F.z, -Math.PI / 2);
  const P = course.pool;
  for (let i = 0; i < 26; i++) {
    const x = P.x0 + 9 + hash(i, 1) * 28, z = 109 + hash(i, 2) * 46;
    if (Math.hypot(x - I.x, z - I.z) < I.r + 5 || (Math.abs(z - 136) < 9 && x < 78) || (Math.abs(z - 122) < 9 && x > 78)) continue;
    bag.soft(cyl(0.9, 0.9, 0.08, 14), '#4fae5a', x, P.level + 0.08, z);
    if (i % 2) for (let k = 0; k < 6; k++) bag.soft(cone(0.16, 0.6, 5), PINK, x + Math.sin(k) * 0.2, P.level + 0.32, z + Math.cos(k) * 0.2, Math.cos(k) * 0.7, 0, -Math.sin(k) * 0.7);
  }
  const g = new THREE.Group(); g.add(bag.mesh(0.04));
  // Drops arcing out of the upper bowls.
  const n = 90, drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.15, 0), new THREE.MeshBasicMaterial({ color: '#d8f6ff' }), n);
  drops.frustumCulled = false; g.add(drops);
  // Two swans gliding round the pool's open ends.
  const swan = () => { const b = new Bag(); b.soft(orb(1, 12), '#ffffff', 0, 0.35, 0, 0, 0, 0, 0.8, 0.6, 1.3).soft(tube([[0, 0.5, 1], [0, 1.5, 1.4], [0, 2.2, 1], [0, 2.1, 1.6]], 0.2, 7), '#ffffff').soft(cone(0.14, 0.5, 6), '#ff914d', 0, 2.05, 1.95, Math.PI / 2); for (const s of [-1, 1]) b.soft(orb(0.75, 9), '#eef2f7', s * 0.6, 0.65, -0.2, 0.25, 0, 0, 0.35, 0.7, 1.3); return b.mesh(0.04); };
  const swans = [[82, 150, 4.2, 2.6], [66, 113, 3.6, 2.4]].map(([x, z, rx, rz], i) => { const m = swan(); g.add(m); return { m, x, z, rx, rz, i }; });
  return {
    group: g,
    update(t) {
      for (let i = 0; i < n; i++) {
        const lower = i % 3, a = (i / n) * Math.PI * 2 * 7, u = (t * 0.9 + hash(i, 4)) % 1, r = (lower ? 1.7 : 1) + u * (lower ? 1.1 : 0.9), y0 = lower ? 4 : 5.8;
        drops.setMatrixAt(i, mat4(F.x + Math.sin(a) * r, y0 + u * 1.6 - u * u * (lower ? 4.1 : 3.4), F.z + Math.cos(a) * r));
      }
      drops.instanceMatrix.needsUpdate = true;
      for (const { m, x, z, rx, rz, i } of swans) { const a = t * 0.22 + i * 2; m.position.set(x + Math.sin(a) * rx, P.level, z + Math.cos(a) * rz); m.rotation.y = Math.atan2(Math.cos(a) * rx, -Math.sin(a) * rz); }
    },
  };
}

function palace(course) {
  const bag = new Bag(), { x, z } = course.keep, st = { stone: PALACE, dark: '#e0cdae', roof: '#c46fa8', windows: '#5f7fc0', foot: 3 };
  // The summer palace: a long front with pink roofs between round towers, facing the lawn.
  bag.within([x, 0, z, 0, Math.PI / 2, 0], (b) => {
    b.add(box(30, 13, 11, 10, 6, 3), (a, y, c) => PALACE[Math.floor(hash(Math.floor(c / 3) + Math.floor(a / 3) * 7, Math.floor(y / 2.1)) * 4)], 0, 6, 0);
    b.add(box(31.4, 0.8, 12.4), '#e0cdae', 0, 12.8, 0).soft(lathe([[9.6, 0], [8.6, 1.2], [3, 6.4], [0.1, 7.4]], 4), '#c46fa8', 0, 13, 0, 0, Math.PI / 4, 0, 2.15, 1, 0.92);
    b.add(box(9, 17, 13), PALACE[2], 0, 8, 0).add(cutout([[-5.4, 0], [5.4, 0], [0, 5]], 13.6, 0), '#c46fa8', 0, 16.5, 0);
    for (const s of [-1, 1]) for (const k of [7, 10, 13]) for (const y of [4, 9]) { b.add(box(1.7, 2.8, 0.3), WHITE, s * k, y, 5.55).add(box(1.2, 2.3, 0.36), '#5f7fc0', s * k, y, 5.58).add(box(0.12, 2.3, 0.42), WHITE, s * k, y, 5.6); }
    b.add(box(3.4, 5, 0.3), '#8a4f2f', 0, 2.4, 6.6).soft(cyl(1.7, 1.7, 0.32, 20), '#8a4f2f', 0, 4.9, 6.6, Math.PI / 2).soft(cyl(1.7, 1.7, 0.4, 22), '#fff7e0', 0, 13.2, 6.55, Math.PI / 2).add(box(0.18, 1.3, 0.1), '#2b2420', 0, 13.7, 6.85).add(box(0.9, 0.18, 0.1), '#2b2420', 0.4, 13.2, 6.85);
    b.within([0, 8.8, 6.6, 0, Math.PI, 0], (q) => shield(q, PURPLE, CROWN, GOLD, [0, 0, 0], 1.3));
  });
  for (const s of [-1, 1]) roundTower(bag, x, 0, z + s * 17, 4, 18, st);
  roundTower(bag, x - 7, 0, z, 4.6, 27, st);
  // Statues and a bandstand further round the garden.
  const statue = (sx, sz, ry) => bag.within([sx, 0, sz, 0, ry, 0], (b) => {
    b.soft(rbox(2.4, 1.6, 2.4, 0.15), STONE, 0, 0.8, 0).soft(rbox(2.8, 0.4, 2.8, 0.12), WHITE, 0, 1.7, 0).soft(lathe([[1, 0], [0.75, 1.4], [0.62, 2.6], [0.8, 3.3], [0.3, 3.8]], 14), WHITE, 0, 1.9, 0).soft(orb(0.55, 12), WHITE, 0, 6.1, 0);
    b.soft(tube([[0.7, 5, 0], [1.3, 5.6, 0.3], [1.1, 6.8, 0.3]], 0.2, 7), WHITE).soft(tube([[-0.7, 5, 0], [-1.1, 4.2, 0.5], [-0.5, 3.9, 0.9]], 0.2, 7), WHITE).soft(ringGeo(0.45, 0.1, Math.PI * 2, 12), GOLD, 0, 6.6, 0, Math.PI / 2);
  });
  statue(19, 74, -1.8); statue(116, 100, -0.8); statue(116, 190, -2.4); statue(-19, 74, 1.6); statue(30, 192, Math.PI);
  bag.within([32, 0, 40], (b) => {
    b.soft(cyl(6.4, 6.8, 0.8, 8), STONE, 0, 0.3, 0).soft(lathe([[7.2, 0], [5.4, 1.6], [2.6, 3.4], [0.2, 6]], 8), PURPLE, 0, 6.6, 0).soft(orb(0.5, 10), GOLD, 0, 12.8, 0);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + 0.39; b.soft(cyl(0.28, 0.32, 6.2, 8), WHITE, Math.sin(a) * 5.8, 3.6, Math.cos(a) * 5.8).soft(new THREE.CircleGeometry(1.7, 10, Math.PI, Math.PI), k % 2 ? WHITE : PINK, Math.sin(a + 0.39) * 6.6, 6.7, Math.cos(a + 0.39) * 6.6, 0, a + 0.39, 0); }
  });
  return bag.mesh(0.05);
}

function garden(course) {
  const bag = new Bag();
  // The rose arch in the dead end.
  const [p] = course.portals;
  bag.within([p.x + 1.6, 0, p.z, 0, p.yaw, 0], (b) => {
    b.add(new THREE.CircleGeometry(3, 24, 0, Math.PI), '#143d2c', 0, 1.6, -0.1, 0, Math.PI, 0).add(box(6, 1.8, 0.1), '#143d2c', 0, 0.8, -0.06);
    for (let i = 0; i < 40; i++) { const u = i / 39, a = u * Math.PI, side = u < 0.2 || u > 0.8; const x = side ? Math.sign(0.5 - u) * 3.3 : Math.cos((u - 0.2) / 0.6 * Math.PI) * 3.3, y = side ? Math.min(u, 1 - u) / 0.2 * 1.8 : 1.8 + Math.sin((u - 0.2) / 0.6 * Math.PI) * 3.1; b.soft(orb(0.62, 8), tint(LEAF, 0.85 + hash(i, a) * 0.3), x, y, -0.3 - hash(i, 3) * 0.3); if (i % 2) b.soft(orb(0.34, 7), ROSES[i % 4], x, y, -1); }
  });
  // Pergola: columns joined by beams, hung with wisteria.
  for (const s of solidsOf(course, 'pergola')) bag.soft(lathe([[1.1, 0], [1.1, 0.4], [0.75, 0.7], [0.68, 6], [1.05, 6.6], [1.05, 7]], 14), WHITE, s.x, course.heightAt(s.x, s.z), s.z);
  for (const x of [84, 18]) {
    const y = course.heightAt(x, 173) + 7.2;
    for (const k of [-0.7, 0.7]) bag.soft(rbox(0.4, 0.6, 21, 0.1), WOOD, x + k, y, 173);
    for (let i = 0; i < 11; i++) { bag.soft(rbox(3.6, 0.35, 0.35, 0.08), WOOD, x, y + 0.45, 164 + i * 1.8); for (const k of [-1, 1]) if ((i + k) % 2) for (let j = 0; j < 4; j++) bag.soft(orb(0.36 - j * 0.06, 6), j % 2 ? '#c79af0' : '#a56fe0', x + k * 1.1, y - 0.2 - j * 0.42, 164 + i * 1.8); }
  }
  // The turnstile's post, and standing topiary in tubs.
  const S = course.stile;
  bag.soft(lathe([[1, 0], [0.8, 0.5], [0.62, 1], [0.62, 5], [0.9, 5.3]], 14), WHITE, S.x, 0, S.z).soft(orb(0.8, 12), GOLD, S.x, 6, S.z);
  for (const [x, z, k, ry] of [[-17, 40, 'hare', 1.6], [17, 16, 'swan', -1.6], [17, 66, 'hare', -1.6], [-17, 6, 'swan', 1.6], [50, 101, 'swan', 0.4], [102, 101, 'hare', -0.4], [-50, 146, 'hare', 0.8]]) bag.within([x, 0, z, 0, ry, 0], (b) => { b.soft(rbox(3, 1.2, 3.6, 0.15), WHITE, 0, 0.6, 0); b.within([0, 1.1, 0], topiary[k]); });
  // Gilt posts where the hoops of the rotunda's garden path begin, and a low trellis on the terrace steps.
  const T = course.terrace;
  for (const x of [T.x0 - 1, T.x1 + 1]) for (const z of [162, 184]) bag.soft(lathe([[0.7, 0], [0.45, 0.6], [0.45, 2.6], [0.8, 3], [0.9, 3.8], [0.2, 4.3]], 12), WHITE, x, T.y - 0.4, z).soft(orb(0.7, 9), ROSES[0], x, T.y + 4.2, z);
  return bag.mesh(0.045);
}

function peacock(m, tail) {
  const bag = new Bag(), y0 = -1.9;
  // The bird stands at the hinge and its train lies along +x.
  bag.soft(orb(1.15, 14), '#1f56c4', 0, y0 + 1.9, 0, 0, 0, 0.35, 1.25, 1, 0.9).soft(tube([[-0.8, y0 + 2.3, 0], [-1.5, y0 + 3.4, 0], [-1.3, y0 + 4.5, 0]], 0.4, 9), '#2468dd').soft(orb(0.52, 11), '#2f7bf0', -1.35, y0 + 4.8, 0).soft(cone(0.2, 0.7, 7), GOLD, -2, y0 + 4.7, 0, 0, 0, Math.PI / 2);
  for (const s of [-1, 1]) bag.soft(orb(0.12, 6), '#ffffff', -1.6, y0 + 4.95, s * 0.42).soft(cyl(0.1, 0.1, 1.2, 6), '#c98d4f', 0, y0 + 0.6, s * 0.4);
  for (let k = -2; k <= 2; k++) bag.soft(cyl(0.04, 0.04, 0.8, 4), '#1f9e95', -1.25 + k * 0.12, y0 + 5.6, 0, 0, 0, -k * 0.3).soft(orb(0.14, 6), '#2f7bf0', -1.25 + k * 0.24, y0 + 6, 0);
  const n = 11;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), y = 0.15 + u * 3.6, len = tail * (0.72 + 0.28 * Math.sin(u * Math.PI));
    bag.add(cutout([[0.6, 0], [len - 0.8, 0.12 + u * 0.25], [len, 0.5 + u * 0.25], [len - 0.8, 0.75 + u * 0.25], [0.6, 0.5]], 0.14, 0.03), i % 2 ? '#1f9e6d' : '#27b586', 0, y0 + y * 0.85, (i % 2) * 0.12);
    for (const k of [0.45, 0.72, 0.93]) bag.soft(cyl(0.44, 0.44, 0.34, 12), GOLD, len * k, y0 + y * 0.85 + 0.45, (i % 2) * 0.12, Math.PI / 2).soft(cyl(0.28, 0.28, 0.4, 10), '#1f56c4', len * k, y0 + y * 0.85 + 0.45, (i % 2) * 0.12, Math.PI / 2).soft(cyl(0.13, 0.13, 0.46, 8), '#120d30', len * k, y0 + y * 0.85 + 0.45, (i % 2) * 0.12, Math.PI / 2);
  }
  return bag.mesh(0.04);
}

export default function build(course) {
  const group = new THREE.Group(), pool = water(course);
  group.add(skirt(course, ['#6fae52', '#a08a66', '#8a765a', '#74624c'], 12), sheet(-14, 0x7fcdf0));
  group.add(hedges(course), lawn(course), pool.group, palace(course), garden(course));
  const arrows = course.hoops.map((h) => chevrons(course, { x0: h.x - 2.6, x1: h.x + 2.6, z0: h.z + 0.5, z1: h.z + 9 }, { z: 1 }, ['#c98be8', '#fff3a8'], 2.4));
  for (const a of arrows) group.add(a.group);
  const people = crowd([
    { id: 'knight-gold', x: -44, y: 0, z: 54, ry: Math.PI / 2 }, { id: 'knight-gold', x: -44, y: 0, z: 66, ry: Math.PI / 2 },
    { id: 'kimono-f', x: 18, y: 0, z: 30, ry: -1.6, hop: 0.5 }, { id: 'kimono', x: 18.5, y: 0, z: 33, ry: -1.6 }, { id: 'explorer-f', x: -17, y: 0, z: 24, ry: 1.6, hop: 0.5 },
    { id: 'knight', x: 100, y: 0, z: 102, ry: 0 }, { id: 'kimono-f', x: 32, y: 0.7, z: 42, ry: Math.PI, hop: 0.4 }, { id: 'knight-gold', x: -22, y: 0, z: 203, ry: Math.PI, hop: 0.6 },
  ]);
  group.add(people.group);
  const flags = new Bag();
  for (const [x, z] of [[-13.6, -10], [13.6, -10]]) flags.soft(cyl(0.14, 0.14, 9, 8), GOLD, x * 1.2, 4.5, z).within([x * 1.2, 8.6, z, 0, x > 0 ? Math.PI / 2 : -Math.PI / 2, 0], (b) => banner(b, PURPLE, GOLD, [0, 0, 0], 4.4));
  group.add(flags.mesh(0.04));
  const pose = drawMovers(course, group, {
    stile() {
      const b = new Bag(), a = course.stile.arm;
      for (const y of [-1.2, 1.2]) b.soft(cyl(0.16, 0.16, a * 2, 8), GOLD, 0, y, 0, 0, 0, Math.PI / 2);
      for (let k = -5; k <= 5; k++) if (k) b.soft(cyl(0.12, 0.12, 2.6, 7), WHITE, (k / 5) * (a - 0.2), 0, 0).soft(orb(0.26, 7), k % 2 ? ROSES[0] : GOLD, (k / 5) * (a - 0.2), 1.45, 0);
      for (const s of [-1, 1]) for (const k of [0.32, 0.72]) b.soft(ringGeo(0.62, 0.12, Math.PI * 2, 16), GOLD, s * a * k, 0, 0).soft(orb(0.34, 8), ROSES[1], s * a * k, 0, 0);
      return b.mesh(0.04);
    },
    topiary() {
      const b = new Bag();
      b.soft(rbox(3.4, 1.1, 4, 0.2), PURPLE, 0, -1.7, 0).soft(rbox(3.6, 0.3, 4.2, 0.1), GOLD, 0, -1.2, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.soft(cyl(0.45, 0.45, 0.3, 12), GOLD, sx * 1.72, -1.95, sz * 1.3, 0, 0, Math.PI / 2);
      b.within([0, -1.1, -0.2, 0, -Math.PI / 2, 0, 1.05], topiary.hare);
      return b.mesh(0.05);
    },
    peacock: (m) => peacock(m, course.tail),
    rosering(m) {
      const b = new Bag();
      m.boxes.forEach((k, i) => {
        const a = Math.atan2(k.x, k.z);
        hedge(b, k.hx * 2, k.hy * 2 + 0.2, k.hz * 2, [k.x, 0, k.z, 0, a, 0], { roses: ROSES, density: 0.55, seed: i });
        b.soft(orb(0.5, 8), i % 2 ? LEAF : tint(LEAF, 1.15), k.x, k.hy + 0.5, k.z);
      });
      // Gilt gateposts at each side of the two gaps.
      const R = course.ring;
      for (const g of [0, 3, 9, 12]) { const a = (g / R.n) * Math.PI * 2; b.soft(lathe([[0.75, 0], [0.5, 0.5], [0.5, 3.6], [0.85, 4], [0.1, 4.8]], 12), GOLD, Math.sin(a) * R.r, -1.35, Math.cos(a) * R.r); }
      return b.mesh(0.04);
    },
  });
  return { group, update(time, tick) { pose(time, tick); pool.update(time); people.update(time); for (const a of arrows) a.update(time); } };
}
