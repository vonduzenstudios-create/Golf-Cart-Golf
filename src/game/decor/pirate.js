// Pirate Cove scenery: the wreck the lane runs through, the creek and its bridges, the cannon battery, Skull Cave, the big
// cannon, the kraken and Treasure Island. Colliders live in shared/courses/pirate.js; this only draws.
import * as THREE from 'three';
import { Kit, build, many, banks, pipes, walls, slab, merge, mat4, of, solidsOf, sheet, limb, loft, drawMovers, flames, hash, liquid, glowMat, vcolMat, deckMat } from '../puzzle-kit.js';

const PLANK = ['#9c6b3f', '#8a5a34', '#a97848', '#7f5230'], DARK = '#5b3a22', BONE = '#efe6cf', ROPE = '#d9c18a', IRON = '#34363f';
const barrel = (k, c = 0) => {
  k.lathe(0, 0, 0, [[0, 0], [1.05, 0], [1.3, 0.8], [1.35, 1.45], [1.3, 2.1], [1.05, 2.9], [0.95, 2.9], [0.95, 2.75], [0, 2.75]], (x, y, z) => PLANK[(Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 16) + c) % 4], 16);
  for (const [y, r] of [[0.45, 1.23], [1.45, 1.38], [2.45, 1.23]]) k.torus(0, y, 0, r, 0.09, IRON);
};
const cannon = (k) => {
  // Muzzle towards +z.
  k.within(mat4(0, 1.9, 0, Math.PI / 2 - 0.06), () => k.lathe(0, -2.6, 0, [[0, 0], [0.5, 0.1], [1.15, 0.5], [1.2, 1.4], [1.05, 1.6], [1, 3.4], [1.08, 3.5], [0.9, 5.2], [1.15, 5.5], [1.1, 5.9], [0.7, 5.9], [0.7, 5.2], [0, 5.2]], IRON, 18));
  k.ball(0, 1.95, -3, 0.38, IRON);
  for (const s of [-1, 1]) {
    k.box(s * 1.35, 1.1, -0.6, 0.35, 1.5, 3.8, '#8a5a34').box(s * 1.35, 1.9, 0.5, 0.35, 0.6, 1.4, '#8a5a34');
    for (const z of [0.9, -1.9]) k.cyl(s * 1.75, 0.65, z, 0.7, 0.7, 0.4, DARK, 14, 0, 0, Math.PI / 2).cyl(s * 1.98, 0.65, z, 0.22, 0.22, 0.12, '#d9a520', 10, 0, 0, Math.PI / 2);
  }
  k.box(0, 0.65, 0.9, 3.4, 0.3, 0.3, IRON).box(0, 0.65, -1.9, 3.4, 0.3, 0.3, IRON);
};
const skullFace = (k, s = 1) => k.within(mat4(0, 0, 0, 0, 0, 0, s), () => {
  k.ball(0, 0.35, 0, 1, BONE, 0.95, 0.5).round(0, -0.6, 0.02, 1.1, 0.6, 0.8, 0.15, BONE);
  for (const e of [-1, 1]) k.ball(e * 0.4, 0.35, 0.36, 0.28, '#1b1726', 1, 0.6);
  k.add(new THREE.ConeGeometry(0.13, 0.25, 3), '#1b1726', mat4(0, -0.05, 0.5));
  for (let i = -2; i <= 2; i++) k.box(i * 0.19, -0.75, 0.42, 0.05, 0.3, 0.05, '#1b1726');
});

function ship(course) {
  const S = course.ship, group = new THREE.Group(), z0 = S.z0, L = S.z1 - S.z0;
  // Hull sides: strakes over curved frames, highest at the stern, torn open towards the bow.
  const prof = (u) => ({ w: 11.9 + Math.sin(Math.min(1, u * 1.1) * Math.PI) * 1.6, h: 11.5 - 5 * Math.sin(u * Math.PI * 0.72) + (u > 0.82 ? (u - 0.82) * 9 : 0) });
  const N = 22, R = 9;
  group.add(build((k) => {
    for (const s of [-1, 1]) for (let r = 0; r < R; r++) for (let i = 0; i < N; i++) {
      // Holes in the planking.
      if ((r > 3 && hash(i, r + s * 5) < 0.12) || (r >= 6 && hash(i * 3, r) < 0.3) || (i > 13 && i < 17 && r > 2 && r < 6 && s > 0)) continue;
      const p = (iu, ir) => { const u = iu / N, q = prof(u), v = ir / R; return [s * (q.w - 1.2 + Math.sin(v * 2.1) * 1.7), v * q.h - 0.4, z0 + u * L]; };
      k.parts.push(loft([[p(i, r), p(i, r + 0.94)], [p(i + 1, r), p(i + 1, r + 0.94)]], r === 6 ? '#c0392b' : PLANK[(r * 2 + Math.floor(i / 5) + (s > 0 ? 1 : 0)) % 4]));
    }
    // Frames, and deck beams across the top with most of the deck gone.
    for (let i = 0; i <= 9; i++) {
      const u = i / 9, q = prof(u), z = z0 + u * L;
      for (const s of [-1, 1]) k.tube([[s * (q.w - 1.4), -0.3, z], [s * (q.w + 0.05), q.h * 0.45, z], [s * (q.w + 0.05), q.h + 0.5, z]], 0.42, DARK, 8, 6);
      if (i > 0 && i < 9 && i !== 5) k.box(0, q.h - 0.6 + Math.min(4, 2), z, q.w * 2, 0.55, 0.7, DARK, 0, 0, (hash(i, 3) - 0.5) * 0.05);
    }
    // Rails.
    for (const s of [-1, 1]) k.tube(Array.from({ length: 9 }, (_, i) => { const u = i / 8, q = prof(u); return [s * (q.w + 0.1), q.h + 0.7, z0 + u * L]; }), 0.3, '#d9a520', 16, 6);
    // Stern gallery over the way in: a carved arch, lit windows and lanterns.
    k.box(0, 9.6, z0 - 0.4, 24, 3.2, 1.2, '#7a4c24').box(0, 11.4, z0 - 0.5, 25, 0.5, 1.6, '#d9a520').box(0, 8.1, z0 - 0.5, 24.6, 0.4, 1.5, '#d9a520');
    for (let i = -3; i <= 3; i++) k.round(i * 3.2, 9.75, z0 - 1.05, 2, 1.9, 0.3, 0.12, '#ffd97a').box(i * 3.2, 9.75, z0 - 1.25, 0.15, 1.9, 0.12, DARK).box(i * 3.2, 9.75, z0 - 1.25, 2, 0.15, 0.12, DARK);
    for (const s of [-1, 1]) k.round(s * 12.2, 5, z0 - 0.2, 1.8, 11, 2, 0.3, '#7a4c24').ball(s * 12.2, 13.2, z0 - 0.4, 0.8, '#ffd97a').cyl(s * 12.2, 12.2, z0 - 0.4, 0.5, 0.7, 0.8, '#d9a520', 8).add(new THREE.ConeGeometry(0.9, 0.9, 8), '#d9a520', mat4(s * 12.2, 14.2, z0 - 0.4));
    k.within(mat4(0, 13.6, z0 - 0.5, 0, Math.PI, 0), () => skullFace(k, 1.7));
    for (const s of [-1, 1]) k.box(0, 13.2, z0 + 0.2, 6.5, 0.6, 0.6, BONE, 0, 0, s * 0.45);
    // Bowsprit and figurehead beside the way out.
    const e = prof(1);
    k.cyl(0, e.h + 6, S.z1 + 4, 0.25, 0.55, 17, DARK, 8, 1.15).tube([[-e.w, e.h, S.z1], [0, e.h + 3, S.z1 + 3], [e.w, e.h, S.z1]], 0.5, DARK, 12, 6);
  }, { side: THREE.DoubleSide }));
  // Masts, yards, torn sails and the Jolly Roger, high over the lane.
  const sail = (k, y, z, w, h, seed) => {
    const rows = 5, cols = 8, at = (i, j) => { const u = i / cols - 0.5, v = j / rows; return [u * w * (1 - v * 0.08), y - v * h, z + Math.sin(v * Math.PI) * 1.7 + 0.25 - Math.abs(u) * 0.8]; };
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if (!(j > 2 && hash(i + seed, j) < 0.42)) k.parts.push(loft([[at(i, j), at(i + 1, j)], [at(i, j + 1), at(i + 1, j + 1)]], (i + seed) % 2 ? '#f3e9cc' : '#d8433a'));
  };
  group.add(build((k) => {
    for (const [z, top, tilt] of [[57, 30, 0.06], [70, 24, -0.05]]) k.within(mat4(0, 0, z, 0, 0, tilt), () => {
      k.cyl(0, 3.4 + (top - 3.4) / 2, 0, 0.42, 0.75, top - 3.4, DARK, 12);
      for (const [y, w] of [[top - 5, 13], [top - 12.5, 17]]) { if (y < 13) continue; k.cyl(0, y, 0.6, 0.22, 0.22, w, DARK, 8, 0, 0, Math.PI / 2); sail(k, y, 0.6, w - 1.5, 6, z); }
      k.lathe(0, top - 3.4, 0, [[0.6, 0], [1.5, 0.3], [1.7, 1.5], [1.5, 1.5], [1.4, 0.4]], PLANK[1], 12);
      for (const s of [-1, 1]) k.tube([[0, top - 4, 0], [s * 11.6, 8.6, -3]], 0.07, ROPE, 2, 5).tube([[0, top - 4, 0], [s * 11.6, 8, 3]], 0.07, ROPE, 2, 5);
    });
  }, { side: THREE.DoubleSide, outline: 0.05 }));
  const flag = build((k) => { k.box(2.3, 0, 0, 4.6, 2.9, 0.1, '#1d1d22'); for (const s of [-1, 1]) k.within(mat4(2.2, 0.2, s * 0.08, 0, s < 0 ? Math.PI : 0), () => skullFace(k, 0.85)); }, { outline: 0 });
  flag.position.set(-1.6, 31, 57); group.add(flag);
  // Cargo down the middle of the hold, the bulkhead and its hatch, and the mast across the way out.
  group.add(build((k) => {
    for (let i = 0; i < 8; i++) {
      const z = 51.4 + i * 2.75;
      if (i % 3 === 1) { k.within(mat4(0, 0, z), () => barrel(k, i)); continue; }
      k.box(0, 1.35, z, 2.7, 2.7, 2.6, PLANK[i % 4]);
      for (const y of [0.25, 1.35, 2.5]) k.box(0, y, z, 2.85, 0.26, 2.7, DARK);
      if (i % 3 === 0) k.ball(0, 2.9, z, 0.9, '#ffd23f', 0.45).ball(0.4, 3.2, z + 0.3, 0.25, '#ff4b6e').ball(-0.4, 3.2, z - 0.2, 0.22, '#3fd0ff');
    }
    for (const d of of(course, 'bulkhead')) { for (let i = 0; i < 8; i++) k.box(-10.4 + i * 1.36, 2.5, d.z, 1.26, 5, 1, PLANK[i % 4]); k.box(d.x, 4.9, d.z, 11, 0.4, 1.3, DARK).box(d.x, 0.4, d.z, 11, 0.4, 1.2, DARK); }
    for (const d of of(course, 'mast')) k.within(mat4(d.x, 1.05, d.z, 0, d.yaw, 0), () => { k.cyl(0, 0, 0, 0.95, 1.15, d.hz * 2 + 1.5, DARK, 14, Math.PI / 2); for (const z of [-2.2, 0.6, 2.6]) k.torus(0, 0, z, 1.14, 0.17, ROPE, 0); });
  }));
  return { group, update(t) { flag.rotation.y = -0.4 + Math.sin(t * 2.4) * 0.22; } };
}

function creek(course) {
  const group = new THREE.Group(), B = course.bridge, F = course.ford;
  group.add(build((k) => {
    // Rope bridge: planks slung between posts, with rope rails.
    for (let i = 0; i < 12; i++) k.box(-6, 0.04, 89.8 + i * 1.12, 6, 0.2, 0.94, PLANK[i % 4], 0, (hash(i) - 0.5) * 0.05);
    for (const x of [B.x0, B.x1]) {
      for (const z of [89.6, 102.4]) k.cyl(x, 1.2, z, 0.3, 0.36, 3, DARK, 8).ball(x, 2.8, z, 0.36, BONE).torus(x, 2.2, z, 0.36, 0.1, ROPE);
      for (const [a, b] of [[2.3, 1.5], [1.2, 0.55]]) k.tube([[x, a, 89.6], [x, b, 96], [x, a, 102.4]], 0.09, ROPE, 12, 6);
      for (let i = 1; i < 8; i++) { const u = i / 8, d = Math.sin(u * Math.PI); k.cyl(x, 1.15 - d * 0.72, 89.6 + u * 12.8, 0.05, 0.05, 2.1 - d * 0.2, ROPE, 5); }
    }
    // Stone ford: rounded slabs with a kerb of boulders, and rocks along the creek's banks.
    for (let i = 0; i < 12; i++) k.round(3.1 + (i % 2) * 3.9, -0.05, 90.4 + Math.floor(i / 2) * 2.2, 3.7, 0.3, 2, 0.14, ['#a7a29a', '#b8b3a8', '#969189'][i % 3], (hash(i) - 0.5) * 0.12);
    for (let i = 0; i < 26; i++) { const e = i % 2 ? 88.8 : 103.2, x = -12 + (i >> 1) * 2; if ((x > B.x0 - 1 && x < B.x1 + 1) || (x > F.x0 - 1 && x < F.x1 + 1)) continue; k.add(new THREE.DodecahedronGeometry(0.7 + hash(i) * 0.4), ['#8d8f98', '#9a9aa2', '#7f838c'][i % 3], mat4(x, -0.3, i % 2 ? 89.9 : 102.1, i, i * 2, 0, 1, 0.7, 1)); }
    // The frame the log swings from.
    for (const z of [94.2, 97.8]) { for (const s of [-1, 1]) k.cyl(5 + s * 5.5, 5.6, z, 0.4, 0.5, 13.4, DARK, 10, 0, 0, s * 0.17); }
    for (const s of [-1, 1]) k.cyl(5 + s * 4.6, 11.4, 96, 0.35, 0.35, 5, DARK, 8, Math.PI / 2);
    k.cyl(5, 12, 96, 0.55, 0.55, 12, PLANK[0], 12, 0, 0, Math.PI / 2).torus(5, 12, 95, 0.6, 0.14, ROPE, 0, Math.PI / 2).torus(5, 12, 97, 0.6, 0.14, ROPE, 0, Math.PI / 2);
  }));
  const water = liquid({ x0: -13, x1: 13, z0: 90, z1: 102 }, -1.5, { color: '#35b8d8', fleck: '#d9f7ff', flow: [2.4, 0] });
  group.add(water.group);
  return { group, update: water.update };
}

function skullCave(course) {
  const S = course.skull, group = new THREE.Group();
  group.add(build((k) => k.within(mat4(S.x, 2, S.z), () => {
    // The face looks back down the lane (-z). A dome, brow, sockets, nose and cheeks round the mouth.
    k.ball(0, 15.5, 6, 12.5, BONE, 0.92, 0.85).ball(0, 11.5, 2.4, 11.2, BONE, 0.62, 0.55);
    for (const s of [-1, 1]) {
      k.round(s * 7.6, 4.2, 0.5, 8.2, 10.4, 5.8, 1.3, '#e4d9bd').ball(s * 9.6, 9.4, -1.4, 3.1, BONE, 0.8, 0.8);
      k.ball(s * 4.6, 14.2, -3.6, 3.2, '#241a2c', 1, 0.55).torus(s * 4.6, 14.2, -4.2, 3.2, 0.7, '#e4d9bd', 0, 0);
      k.box(s * 4.6, 18, -5, 6.6, 1.3, 2.2, BONE, 0, 0, s * 0.28);
    }
    k.add(new THREE.ConeGeometry(1.5, 3, 3), '#241a2c', mat4(0, 10.6, -4.3, 0.1, Math.PI, 0, 1, 1, 0.5));
    // Mouth: an arch and the upper teeth.
    k.round(0, 7.1, -1, 9.4, 1.9, 3.4, 0.6, '#e4d9bd');
    for (let i = -2; i <= 2; i++) k.round(i * 1.34, 5.75 - (i % 2 ? 0.25 : 0), -1.9, 1.16, 1.9, 0.9, 0.26, '#fffaf0');
    k.tube([[3, 21, -3.8], [4.2, 23, 0], [2.6, 25.5, 4]], 0.14, '#7a6f58', 6, 5).tube([[4.2, 23, 0], [6.2, 23.6, 1]], 0.11, '#7a6f58', 3, 5);
    // Rock heaped against its sides.
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, z = -2 + hash(i, 1) * 28, r = 1.8 + hash(i, 2) * 3.4; k.add(new THREE.DodecahedronGeometry(r), ['#8b8172', '#9a907f', '#7b7264'][i % 3], mat4(s * (13.4 + r * 0.6 + hash(i, 3) * 3), r * 0.35 - 1.4, z, i, i * 1.7, 0, 1, 0.8 + hash(i, 4) * 0.6, 1)); }
  })));
  const eyes = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 10), new THREE.MeshBasicMaterial({ color: '#ff7a2a' })); m.position.set(S.x + s * 4.6, 16, S.z - 4.4); group.add(m); return m; });
  group.add(many(solidsOf(course, 'stalagmite').map((p) => [p.x, 2, p.z, p.r * 3, p.r / 1.3]), (k) => {
    k.lathe(0, -0.2, 0, [[1.55, 0], [1.35, 0.5], [1.25, 1.4], [0.95, 2.6], [0.6, 3.8], [0, 5]], '#9a907f', 9);
    k.lathe(1, -0.2, 0.7, [[0.6, 0], [0.4, 1], [0, 2.1]], '#8b8172', 7).lathe(-0.9, -0.2, -0.7, [[0.55, 0], [0.35, 0.8], [0, 1.6]], '#8b8172', 7);
  }));
  const fire = flames([[S.x - 9.6, 5.2, S.z - 6.4, 1.6], [S.x + 9.6, 5.2, S.z - 6.4, 1.6], [CX(course), 0, -999, 0.01]]);
  group.add(build((k) => { for (const s of [-1, 1]) k.cyl(S.x + s * 9.6, 2.4, S.z - 6.4, 0.22, 0.3, 5, DARK, 8).lathe(S.x + s * 9.6, 4.4, S.z - 6.4, [[0.3, 0], [0.8, 0.5], [0.9, 0.9], [0, 0.9]], IRON, 10); }), fire.mesh);
  return { group, update(t) { fire.update(t); eyes.forEach((e) => e.scale.setScalar(1 + Math.sin(t * 3) * 0.14)); } };
}
const CX = (c) => c.skull.x;

function bigCannon(course) {
  const C = course.cannon;
  return build((k) => k.within(mat4(C.x + 5, 2, C.z), () => {
    // A barrel big enough to drive into, propped up over the end of the lane and aimed at the island.
    k.within(mat4(-1.2, 2.2, 0, 0, 0, 0.92), () => {
      k.lathe(0, 0, 0, [[4.3, 0], [4.5, 0.5], [4.3, 1.1], [4, 1.3], [3.8, 7], [4, 7.3], [3.7, 13], [4.2, 13.5], [4.3, 14.6], [3.5, 14.6], [3.5, 0], [4.3, 0]], IRON, 26);
      for (const [y, r] of [[1.2, 4.35], [7.2, 4.05], [13.6, 4.3]]) k.torus(0, y, 0, r, 0.3, '#d9a520');
      k.within(mat4(0, 10.2, 3.86), () => skullFace(k, 1.5));
      k.within(mat4(0, 10.2, -3.86, 0, Math.PI, 0), () => skullFace(k, 1.5));
    });
    for (const s of [-1, 1]) {
      k.round(-6.8, 2.6, s * 5.1, 10, 2.4, 1, 0.3, '#8a5a34').box(-7.6, 4.8, s * 5.1, 4, 3, 0.9, '#8a5a34');
      for (const x of [-3.4, -10.4]) { k.cyl(x, 1, s * 6.1, 2.3, 2.3, 0.8, DARK, 22, Math.PI / 2).torus(x, 1, s * 6.1, 2.2, 0.28, IRON, 0).cyl(x, 1, s * 6.55, 0.6, 0.6, 0.4, '#d9a520', 12, Math.PI / 2); for (let i = 0; i < 8; i++) k.box(x + Math.cos(i * 0.785) * 1.2, 1 + Math.sin(i * 0.785) * 1.2, s * 6.55, 1.7, 0.26, 0.16, '#a97848', 0, 0, i * 0.785); }
    }
  }), { side: THREE.DoubleSide });
}

function island(course) {
  const I = course.island, group = new THREE.Group();
  group.add(build((k) => k.within(mat4(I.x - 25.5, 1.4, I.z + 4, 0, Math.PI / 2 - 0.2, 0), () => {
    // The hoard behind the green.
    k.lathe(0, -0.6, 0, [[5.4, 0], [4.2, 0.9], [2.4, 1.9], [0, 2.6]], '#ffd23f', 16);
    for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 1 + hash(i) * 4.4, y = 2 - r * 0.42; k.cyl(Math.cos(a) * r, y, Math.sin(a) * r, 0.42, 0.42, 0.12, i % 3 ? '#ffe680' : '#f2b81e', 10, hash(i, 1), 0, hash(i, 2)); }
    for (let i = 0; i < 9; i++) k.add(new THREE.OctahedronGeometry(0.42), ['#ff4b6e', '#3fd0ff', '#7be36b'][i % 3], mat4(Math.cos(i * 1.9) * 2.6, 1.5, Math.sin(i * 1.9) * 2.6, i, i, 0));
    k.within(mat4(0, 1.6, 0, 0, 0, 0, 1.5), () => {
      k.round(0, 0.8, 0, 3.4, 1.6, 2.2, 0.12, PLANK[0]);
      for (const x of [-1.25, 0, 1.25]) k.box(x, 0.8, 0, 0.3, 1.66, 2.28, '#d9a520');
      k.within(mat4(0, 1.6, -1.1, -1.05), () => { k.add(new THREE.CylinderGeometry(1.1, 1.1, 3.4, 14, 1, false, 0, Math.PI), PLANK[2], mat4(0, 0, 1.1, 0, 0, Math.PI / 2)); for (const x of [-1.25, 0, 1.25]) k.add(new THREE.CylinderGeometry(1.16, 1.16, 0.3, 14, 1, false, 0, Math.PI), '#d9a520', mat4(x, 0, 1.1, 0, 0, Math.PI / 2)); });
      k.ball(0, 1.6, 0, 1.45, '#ffd23f', 0.5, 0.7).round(0, 1.25, 1.18, 0.6, 0.7, 0.2, 0.08, '#d9a520');
    });
  })));
  // X marks the spot, and a wooden sign.
  group.add(build((k) => { for (const s of [-1, 1]) k.box(course.hole.x, 1.0 - 0.4 + 0.12, course.hole.z, 9, 0.06, 0.9, '#c0392b', 0, s * 0.785, 0); }, { outline: 0, shadow: false }));
  // The kraken itself, watching from the lagoon side.
  const beast = build((k) => {
    k.ball(0, 3, 0, 6, '#8e3b8c', 1.05, 0.95).ball(0, 8, -2.4, 4.4, '#9c479a', 1.35, 0.9);
    for (const s of [-1, 1]) k.ball(s * 2.6, 5, 4.6, 1.5, '#fff6cf').ball(s * 2.7, 5, 5.7, 0.75, '#1b1726', 1.3).box(s * 2.7, 6.6, 5, 3.2, 0.7, 1, '#7a2f78', 0, 0, -s * 0.35);
    for (let i = 0; i < 9; i++) k.ball(Math.cos(i * 2.2) * 4, 9 + (i % 3), Math.sin(i * 2.2) * 2 + 0.5, 0.5, '#b765b4');
  });
  beast.position.set(I.x + 2, -3.6, I.z - 37); beast.rotation.y = -0.05;
  group.add(beast);
  const arms = [[-12, -31, 0.4], [12, -34, 2.4], [20, -27, 3.4]].map(([x, z, a]) => { const m = tentacle(9); m.position.set(I.x + x, -4, I.z + z); m.rotation.y = a; group.add(m); return m; });
  return { group, update(t) { beast.position.y = -3.6 + Math.sin(t * 0.8) * 0.8; arms.forEach((m, i) => { m.rotation.z = Math.sin(t * 1.3 + i * 2) * 0.14; }); } };
}
function tentacle(h) {
  const pts = Array.from({ length: 9 }, (_, i) => { const u = i / 8; return [Math.sin(u * 2.6) * h * 0.2 + (u > 0.75 ? (u - 0.75) * h * 0.9 : 0), u * h * (1 - (u > 0.8 ? (u - 0.8) * 0.8 : 0)), 0, (1 - u * 0.86) * h * 0.17]; });
  const k = new Kit(); k.parts.push(limb(pts, '#9c479a', 12));
  pts.slice(0, 8).forEach(([x, y, , r]) => { for (const s of [-1, 1]) k.torus(x + r * 0.82, y, s * r * 0.42, r * 0.26, r * 0.12, '#ffc9ef', 0, Math.PI / 2); });
  return k.mesh({ outline: 0, side: THREE.DoubleSide });
}

export default function build_(course) {
  const group = new THREE.Group();
  // Lane walls: driftwood logs laid end to end with rope lashings. The ship's hull is the wall alongside the wreck.
  const inShip = (d) => Math.abs(d.x) < 14 && d.z > course.ship.z0 && d.z < course.ship.z1;
  const log = merge([
    new Kit().cyl(0, -0.3, 0, 1, 1, 2.04, PLANK[1], 9, Math.PI / 2).parts[0], new Kit().cyl(0, 0.62, 0, 0.78, 0.78, 2.04, PLANK[2], 9, Math.PI / 2).parts[0],
    slab(-1, -0.3, 1, PLANK[3]), ...[-0.62, 0.62].map((z) => new Kit().box(0, 0.1, z, 2.2, 2.05, 0.1, ROPE).parts[0]),
  ]);
  const shown = { decks: course.decks.filter((d) => d.kind === 'lanewall' && !inShip(d)) };
  group.add(walls(shown, ['lanewall'], log));
  group.add(banks(course, { body: '#c0392b', stripe: '#ffd23f' }));
  const parts = [ship(course), creek(course), skullCave(course), island(course)];
  group.add(...parts.map((p) => p.group), bigCannon(course));
  group.add(many(solidsOf(course, 'barrel').map((p, i) => [p.x, 0, p.z, i]), (k) => barrel(k)));
  group.add(many(solidsOf(course, 'shotpile').map((p, i) => [p.x, 2, p.z, i]), (k) => {
    for (const [y, r, n] of [[0.55, 1, 6], [1.45, 0.55, 3], [2.25, 0, 1]]) for (let i = 0; i < n; i++) k.ball(Math.cos((i / n) * 6.283) * r, y, Math.sin((i / n) * 6.283) * r, 0.58, IRON);
    k.ball(0, 0.55, 0, 0.58, IRON).cyl(0, 0.1, 0, 1.7, 1.8, 0.24, PLANK[0], 16);
  }));
  // The battery: gun ports in both walls, a cannon behind each on one side.
  const guns = course.movers.filter((m) => m.id === 'cannonball');
  group.add(build((k) => {
    for (const m of guns) {
      for (const z of [110.4, 133.6]) { k.box(m.x, 3.3, z, 5, 0.7, 1.6, '#8a5a34'); for (const s of [-1, 1]) k.box(m.x + s * 2.2, 1.6, z, 0.7, 3.6, 1.6, '#8a5a34'); k.box(m.x, 1.5, z, 3.7, 3, 1.3, '#241a2c'); }
      k.within(mat4(m.x, 0.9, 104.6), () => cannon(k)); k.within(mat4(m.x + 4.6, 0.9, 105), () => barrel(k, 1));
      k.round(m.x, 0.7, 104.4, 8, 0.4, 7, 0.1, PLANK[2]);
    }
  }));
  const pose = drawMovers(course, group, {
    log: () => build((k) => { k.cyl(0, -9, 0, 1.55, 1.55, 6, '#a97848', 16, Math.PI / 2); for (const z of [-3.05, 3.05]) k.cyl(0, -9, z, 1.2, 1.2, 0.1, '#e2c08a', 16, Math.PI / 2).cyl(0, -9, z * 1.01, 0.6, 0.6, 0.12, '#c4965f', 14, Math.PI / 2); for (const z of [-1.6, 1.6]) k.torus(0, -9, z, 1.6, 0.16, ROPE, 0).cyl(0, -3.6, z * 0.8, 0.12, 0.12, 8.2, ROPE, 6, z > 0 ? -0.05 : 0.05); }),
    cannonball: () => build((k) => k.ball(0, 0, 0, 1.4, IRON).torus(0, 0, 0, 1.36, 0.1, '#565a66')),
    teeth: () => build((k) => { for (let i = -2; i <= 2; i++) k.round(i * 1.34, 0, 0, 1.18, 3.1, 1.2, 0.3, '#fffaf0'); k.round(0, -1.4, 0, 6.8, 1.2, 1.5, 0.2, '#d99a9a'); }),
    tentacle: (m) => { const g = new THREE.Group(), t = tentacle(6.4); t.rotation.y = -m.turn; g.add(t); return g; },
  });
  const tubes = pipes(course, { rim: false, mouth: (k) => { for (const s of [-1, 1]) k.box(s * 2.9, 2.4, 0.7, 0.5, 5, 0.7, '#d9a520'); k.box(0, 5, 0.7, 6.3, 0.5, 0.8, '#d9a520').within(mat4(0, 6.2, 0.4, 0, Math.PI, 0), () => skullFace(k, 0.8)); } });
  group.add(tubes.group);
  group.add(sheet(course.seaY, '#2fb4d6', 900, 0, 100));
  // Foam where the sea meets the sand, and a schooner at anchor in the lagoon.
  const L = course.lagoon, boat = build((k) => {
    k.lathe(0, -0.4, 0, [[0, 0], [2.4, 0.4], [3, 2], [2.8, 2], [2.4, 1.2], [0, 1.2]], PLANK[0], 4).cyl(0, 6, 0, 0.2, 0.26, 10, DARK, 8);
    k.add(new THREE.ConeGeometry(3.6, 7, 3), '#f3e9cc', mat4(0, 6.6, -1.4, 0, Math.PI / 2, 0, 0.12, 1, 1));
  });
  boat.scale.set(1, 1, 1.6); boat.position.set(L.x + 20, course.seaY, L.z - 4); group.add(boat);
  void glowMat; void vcolMat; void deckMat;
  return { group, update(time, tick) { const t = tick ?? time * 60; pose(time, t); tubes.update(time); for (const p of parts) p.update(time); boat.position.y = course.seaY + 0.2 + Math.sin(time) * 0.2; boat.rotation.z = Math.sin(time * 0.8) * 0.05; } };
}
