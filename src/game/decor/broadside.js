// Broadside scenery: two galleons in a storm with their masts, sails, cabins and guns, the ropes and plank between them,
// the stretched sail, loose cannons, the capstan, and a heaving sea that leans with the decks' roll. Colliders live in
// shared/courses/broadside.js; this only draws.
import * as THREE from 'three';
import { build, walls, mat4, of, solidsOf, drawMovers, hash, specks } from '../puzzle-kit.js';
import { rollAt } from '../../../shared/courses/broadside.js';
import { PLANK, DARK, ROPE, IRON, barrel, cannon, skullFace, lantern, crate, chest, hoard, hull, sail, sloop, railGeo } from '../pirate-kit.js';
import { crowd } from '../crowd.js';

const GOLD = '#d9a520', BLACK = ['#3a3440', '#2f2935', '#453d4c', '#332d3a'];
const LOOK = [
  { planks: PLANK, stripe: '#2f6f9a', sails: ['#f3e9cc', '#e4d6ae'], paint: '#2f6f9a', trim: GOLD },
  { planks: BLACK, stripe: '#a3262a', sails: ['#4a3f55', '#a3262a'], paint: '#a3262a', trim: '#b9a27a' },
];

/** One galleon: hull below the decks, gun ports, stern gallery, bowsprit and rigging. */
function galleon(course, n) {
  const X = course.ships[n].x, L = LOOK[n], HW = course.hw, z0 = course.stern, z1 = course.bow + HW, group = new THREE.Group(), y = (z) => course.floor(X, z);
  group.add(build((k) => k.within(mat4(X, 0, 0), () => {
    const span = z1 + 7 - z0, bowU = (course.bow - z0) / span;
    // The deck's own outline, a little proud of the bulwarks.
    const half = (u) => (u < bowU ? HW + 1.7 : (HW + 1.7) * Math.sqrt(Math.max(0, 1 - ((u - bowU) / (1 - bowU)) ** 2)) + 0.05);
    k.within(mat4(0, course.seaY, 0), () => hull(k, { z0, z1: z1 + 7, half, top: (u) => y(z0 + u * span) - course.seaY - 0.15, keel: -3, rows: 9, seg: 34, planks: L.planks, stripe: L.stripe, stripeRow: 6, trim: L.trim }));
    // Gun ports with their guns run out.
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const z = 44 + i * 8.6; k.box(s * (HW + 1.5), -4.6, z, 0.8, 2.8, 2.8, '#1b1420').box(s * (HW + 2.5), -2.7, z, 2, 0.24, 2.8, L.stripe, 0, 0, s * 0.35).cyl(s * (HW + 2.7), -4.7, z, 0.5, 0.62, 3.2, IRON, 12, 0, 0, Math.PI / 2).torus(s * (HW + 4.2), -4.7, z, 0.5, 0.13, IRON, 0, Math.PI / 2); }
    // Stern gallery.
    const T = y(z0);
    k.box(0, T - 6, z0 - 1.6, HW * 2 + 1, 13, 1.4, L.planks[0]);
    for (const h of [0.6, -4.4, -9.4]) k.box(0, T + h, z0 - 2.4, HW * 2 + 3, 0.7, 1.2, L.trim);
    for (const h of [-2, -7]) for (let i = -4; i <= 4; i++) k.round(i * 3.5, T + h, z0 - 2.5, 2.2, 2.8, 0.3, 0.14, '#ffd97a').box(i * 3.5, T + h, z0 - 2.7, 0.16, 2.8, 0.14, DARK).box(i * 3.5, T + h, z0 - 2.7, 2.2, 0.16, 0.14, DARK);
    k.within(mat4(0, T + 4.4, z0 - 1.4, 0, Math.PI, 0), () => { if (n) skullFace(k, 2.2); else { k.torus(0, 0, 0, 1.9, 0.4, GOLD, 0).ball(0, 0, 0, 1.2, GOLD, 1, 0.5); for (let i = 0; i < 10; i++) k.add(new THREE.ConeGeometry(0.4, 1.3, 5), GOLD, mat4(Math.sin(i * 0.628) * 2.7, Math.cos(i * 0.628) * 2.7, 0, 0, 0, -i * 0.628)); } });
    for (const s of [-1, 1]) { k.cyl(s * (HW + 0.6), T + 3.6, z0 - 1, 0.24, 0.3, 4.6, L.trim, 8); lantern(k, s * (HW + 0.6), T + 9, z0 - 1, 1.6); }
    // Bowsprit and figurehead.
    k.cyl(0, course.fore + 5.4, z1 + 12, 0.35, 0.75, 27, DARK, 12, 1.22);
    k.within(mat4(0, course.fore - 1.4, z1 + 6.4, 0.2, 0, 0), () => { if (n) skullFace(k, 2.4); else k.ball(0, 1.6, 0.6, 1.1, '#ffe0b8').ball(0, 2.1, 0.1, 1.25, '#e9b23c').lathe(0, -4, 0, [[0.3, 0], [1.5, 1.6], [1.1, 3.2], [1.5, 4.2], [0.6, 5]], '#3fa3b8', 12); });
  }), { side: THREE.DoubleSide, outline: 0.07 }));

  // Masts: the colliders stand 9 m high, the rest is overhead.
  const masts = solidsOf(course, 'mast').filter((p) => Math.abs(p.x - X) < 5);
  group.add(build((k) => masts.forEach((p, i) => {
    const b = p.y - p.hh, H = p.top;
    k.cyl(p.x, b + H / 2, p.z, 0.62, 1.55, H, DARK, 16);
    for (const h of [0.6, 3.4, 8, 14]) k.torus(p.x, b + h, p.z, 1.62 - h * 0.02, 0.2, h === 3.4 ? L.trim : IRON);
    k.within(mat4(p.x, b, p.z), () => {
      k.lathe(0, H * 0.62, 0, [[0.9, 0], [2.6, 0.5], [2.9, 2], [2.6, 2], [2.4, 0.8]], L.planks[1], 16);
      for (const [h, w, t] of [[H - 3, 17, 8.4], [H * 0.62 - 1.5, 25, 10.5]]) { k.cyl(0, h, 1.3, 0.3, 0.3, w + 3, DARK, 10, 0, 0, Math.PI / 2); sail(k, h - 0.2, 1.4, w, t, { colors: L.sails, torn: n ? 0.24 : 0.06, seed: i * 7 + n * 31, belly: 3, cols: 10, rows: 6 }); }
      // Shrouds with their ladder rungs.
      for (const s of [-1, 1]) { for (const dz of [-4, -1.4, 1.4, 4]) k.tube([[s * 0.8, H * 0.6, 0], [s * (HW + 0.9), 2.6, dz]], 0.09, DARK, 2, 5); for (let r = 1; r < 9; r++) { const u = r / 9, x = s * (0.8 + (HW + 0.1) * u), h = H * 0.6 + (2.6 - H * 0.6) * u; k.box(x, h, 0, 0.09, 0.09, 8 * u, ROPE); } }
    });
  }), { side: THREE.DoubleSide, outline: 0.06 }));
  const flags = masts.map((p) => { const m = build((k) => { k.box(3.2, 0, 0, 6.4, 4, 0.14, n ? '#1d1d22' : '#2f6f9a'); if (n) for (const s of [-1, 1]) k.within(mat4(3.1, 0.3, s * 0.1, 0, s < 0 ? Math.PI : 0), () => skullFace(k, 1.15)); else k.box(3.2, 0, 0, 6.5, 0.9, 0.2, '#fff6e4').box(2.2, 0, 0, 0.9, 4.1, 0.2, '#fff6e4'); }, { outline: 0 }); m.position.set(p.x, p.y - p.hh + p.top - 1.4, p.z); group.add(m); return m; });
  return { group, update(t) { flags.forEach((m, i) => { m.rotation.y = -0.5 + Math.sin(t * 3 + i + n) * 0.26; }); } };
}

function decks(course) {
  const group = new THREE.Group(), P = course.poop;
  group.add(build((k) => {
    // Cabins at the break of the quarterdecks: panelled, with doors, windows and a railed roof.
    for (const d of of(course, 'cabin')) {
      const L = LOOK[d.x < -20 ? 1 : 0], f = d.z + d.hz, h = d.hy * 2, w = d.hx * 2;
      k.box(d.x, d.y, d.z, w, h, d.hz * 2, L.planks[0]).box(d.x, h - 0.2, d.z, w + 0.7, 0.5, d.hz * 2 + 0.8, L.trim).box(d.x, P + 0.3, d.z, w + 0.3, 0.4, d.hz * 2 + 0.3, L.trim);
      for (const s of [-1, 1]) k.box(d.x + s * (w / 2 - 0.3), h / 2, f + 0.1, 0.7, h, 0.5, L.trim);
      k.round(d.x, 2.1, f + 0.12, 3.2, 4.2, 0.4, 0.16, DARK).ball(d.x + 1, 2, f + 0.45, 0.18, GOLD).within(mat4(d.x, 5.7, f + 0.2), () => skullFace(k, 0.8));
      if (w > 11) for (const s of [-1, 1]) k.round(d.x + s * 3.9, 3.2, f + 0.08, 2.1, 2.6, 0.3, 0.12, '#ffd97a').box(d.x + s * 3.9, 3.2, f + 0.3, 0.16, 2.6, 0.12, DARK).box(d.x + s * 3.9, 3.2, f + 0.3, 2.1, 0.16, 0.12, DARK);
      for (let i = 0; i < 3; i++) k.box(d.x, 0.9 + i * 2.5, d.z, w + 0.12, 0.12, d.hz * 2 + 0.12, DARK);
      for (const s of [-1, 1]) lantern(k, d.x + s * (w / 2 - 0.6), h - 0.4, f + 0.9, 1);
    }
    // Stair treads on every slope between decks.
    for (const { x } of course.ships) {
      const wide = x ? [[-6.4, 6.4]] : [[-16.8, -6.2], [6.2, 16.8]];
      for (let i = 0; i < 11; i++) { const z = 22.8 + i * 1.42; for (const [a, b] of wide) k.box(x + (a + b) / 2, course.floor(x, z) + 0.05, z, b - a, 0.16, 0.42, x ? '#2f2935' : '#d9b27a'); }
      for (let i = 0; i < 9; i++) { const z = 119 + i * 1.5; k.box(x, course.floor(x, z) + 0.05, z, course.hw * 2 - 0.4, 0.16, 0.42, x ? '#2f2935' : '#d9b27a'); }
    }
    // Open holds: coamings, and the cargo far below.
    for (const h of course.holds) {
      const cx = (h.x0 + h.x1) / 2, cz = (h.z0 + h.z1) / 2, w = h.x1 - h.x0, l = h.z1 - h.z0;
      for (const s of [-1, 1]) k.box(cx + s * (w / 2 + 0.5), 0.06, cz, 1.2, 0.3, l + 2.2, GOLD).box(cx, 0.06, cz + s * (l / 2 + 0.5), w + 2.2, 0.3, 1.2, GOLD);
      for (let i = 0; i < 6; i++) crate(k, cx - w / 3 + (i % 3) * (w / 3), -9.6, cz - 2.4 + Math.floor(i / 3) * 4.6, 2.8 + hash(i) * 0.6, hash(i, 2), i);
      k.box(cx, -9.8, cz, w + 6, 0.4, l + 6, '#2a1a14');
      for (const s of [-1, 1]) k.box(cx + s * (w / 2 + 0.3), -5, cz, 0.5, 9.8, l, '#3b2418').box(cx, -5, cz + s * (l / 2 + 0.3), w, 9.8, 0.5, '#3b2418');
    }
    // Cargo lashed down, in crates and barrels.
    for (const d of of(course, 'cargo')) {
      const along = d.hz > d.hx, n = Math.max(1, Math.round((along ? d.hz : d.hx) * 2 / 2.6)), t = Math.min(d.hx, d.hz) * 2;
      for (let i = 0; i < n; i++) { const o = ((i + 0.5) / n - 0.5) * (along ? d.hz : d.hx) * 2, L = (along ? d.hz : d.hx) * 2 / n; k.within(mat4(d.x + (along ? 0 : o), 0, d.z + (along ? o : 0), 0, 0, 0, along ? t : L, 3, along ? L : t), () => crate(k, 0, 0, 0, 1, 0, i)); }
      k.tube([[d.x - d.hx, 0.1, d.z - d.hz], [d.x, 3.25, d.z], [d.x + d.hx, 0.1, d.z + d.hz]], 0.12, ROPE, 10, 5);
    }
    // The fallen mast, its torn sail trailing over the side.
    for (const d of of(course, 'fallen')) k.within(mat4(d.x, 1.2, d.z, 0, d.yaw, 0), () => {
      k.cyl(0, 0, 0, 1.15, 1.45, d.hz * 2 + 1, '#4a2c1a', 16, Math.PI / 2); for (const z of [-7, -2, 4, 8]) k.torus(0, 0, z, 1.42, 0.22, z % 4 ? ROPE : IRON, 0);
      for (let i = 0; i < 7; i++) k.add(new THREE.ConeGeometry(0.34, 2 + hash(i) * 1.6, 5), '#c98f58', mat4(Math.cos(i) * 0.7, Math.sin(i) * 0.7, d.hz + 1.2, Math.PI / 2));
    });
    for (const d of of(course, 'grating')) { k.round(d.x, P + 1, d.z, 8.4, 2, 0.9, 0.2, '#a3262a').box(d.x, P + 1.9, d.z, 8.8, 0.3, 1.3, GOLD); for (let i = -1; i <= 1; i++) k.within(mat4(d.x + i * 2.6, P + 1, d.z + 0.5), () => skullFace(k, 0.6)); }
    for (const p of solidsOf(course, 'chest')) k.within(mat4(p.x, P, p.z, 0, p.x < -60 ? 1.2 : -1.2, 0, 0.92), () => chest(k));
    for (const p of solidsOf(course, 'heap')) k.within(mat4(p.x, P, p.z, 0, 0, 0, 1, 1.4, 1), () => hoard(k, 2.8, p.x));
    // Helm on the first ship's quarterdeck.
    for (const p of solidsOf(course, 'helm')) k.within(mat4(p.x, P, p.z, 0, 0.5, 0), () => { k.round(0, 1.2, 0.5, 1, 2.6, 1, 0.2, DARK).torus(0, 2.9, -0.2, 1.5, 0.16, PLANK[0], 0).cyl(0, 2.9, -0.1, 0.4, 0.4, 0.8, GOLD, 12, Math.PI / 2); for (let i = 0; i < 8; i++) k.within(mat4(0, 2.9, -0.2, 0, 0, i * 0.785), () => k.cyl(0, 1.1, 0, 0.09, 0.09, 2.2, PLANK[0], 6).cyl(0, 2.1, 0, 0.14, 0.1, 0.5, GOLD, 6)); });
    // The boarding plank, and grappling lines from rail to rail.
    const K = course.plank, cx = (K.x0 + K.x1) / 2;
    for (let i = 0; i < 5; i++) k.box(cx, course.fore - 0.04, K.z0 + 0.6 + i * 1.2, 27, 0.32, 1.12, PLANK[i % 4], 0, (hash(i) - 0.5) * 0.01);
    for (let i = 0; i < 7; i++) k.box(cx - 11 + i * 3.7, course.fore + 0.14, (K.z0 + K.z1) / 2, 0.36, 0.12, 5.8, DARK);
    for (const [z, a, b] of [[48, 3, 3], [74, 3, 4], [88, 4, 3], [128, 7, 5], [136, 7, 7]]) { k.tube([[-18, a, z], [cx, (a + b) / 2 - 3, z + 1], [-42, b, z + 2]], 0.15, ROPE, 14, 6); for (const s of [-1, 1]) k.torus(cx + s * 12, s > 0 ? a : b, z + 1 - s, 0.5, 0.14, IRON, 0); }
    // The stretched sail: a ring of rope and pegs round the canvas.
    const S = course.sail; k.torus(S.x, 0.35, S.z, S.r + 0.1, 0.22, ROPE);
    for (let i = 0; i < 10; i++) { const a = i * 0.628; k.cyl(S.x + Math.cos(a) * (S.r + 0.3), 0.4, S.z + Math.sin(a) * (S.r + 0.3), 0.14, 0.2, 0.9, DARK, 6); }
    // Shot, barrels and guns along the rails.
    for (const p of solidsOf(course, 'barrel')) k.within(mat4(p.x, 0, p.z, 0, 0, 0, 0.62), () => barrel(k, 1));
  }, { side: THREE.DoubleSide }));
  const S = course.sail, canvas = new THREE.Mesh(new THREE.CircleGeometry(S.r, 32), new THREE.MeshToonMaterial({ color: '#fff3d6', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  canvas.rotation.x = -Math.PI / 2; canvas.position.set(S.x, 0.16, S.z); group.add(canvas);
  group.add(build((k) => { for (let i = 0; i < 3; i++) for (const s of [-1, 1]) k.box(S.x - 1.8 + i * 1.8, 0.24, S.z + s * 0.75, 0.42, 0.05, 2.2, '#c0392b', 0, s * 0.75); }, { outline: 0, shadow: false })); // chevrons towards the other ship
  return { group };
}

/** A heavy sea that leans with the swell, so the horizon shows which way the decks are rolling. */
function sea(course) {
  const group = new THREE.Group(), g = new THREE.PlaneGeometry(1500, 1500, 90, 90).rotateX(-Math.PI / 2), p = g.attributes.position;
  const m = new THREE.Mesh(g, new THREE.MeshToonMaterial({ color: '#23566c' }));
  g.computeVertexNormals();
  const n = 220, foam = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#b9dbe4', side: THREE.DoubleSide }), n);
  foam.frustumCulled = false; group.add(m, foam); group.position.set(-30, course.seaY, 70);
  const wave = (x, z, t) => Math.sin(x * 0.05 + t * 0.9) * 1.1 + Math.sin(z * 0.037 - t * 0.7 + x * 0.013) * 1.3;
  return { group, update(t, tick) {
    for (let i = 0; i < p.count; i++) p.setY(i, wave(p.getX(i), p.getZ(i), t));
    p.needsUpdate = true;
    for (let i = 0; i < n; i++) { const x = (hash(i, 1) - 0.5) * 520, z = (hash(i, 2) - 0.5) * 520, s = Math.max(0.01, Math.sin(t * 0.8 + i * 1.7)) * (4 + hash(i, 3) * 6); foam.setMatrixAt(i, mat4(x, wave(x, z, t) + 0.5, z, 0, 0.3 + hash(i, 4) * 0.5, 0, s)); }
    foam.instanceMatrix.needsUpdate = true;
    // The decks lean towards +x when the roll is positive, so the sea seems to climb on that side.
    group.rotation.z = rollAt(tick) * 0.035;
  } };
}

export default function build_(course) {
  const group = new THREE.Group();
  const ofShip = (n) => ({ decks: course.decks.filter((d) => d.kind === 'bulwark' && (d.x < -30 ? 1 : 0) === n) });
  LOOK.forEach((L, n) => group.add(walls(ofShip(n), ['bulwark'], railGeo({ body: L.paint, cap: L.trim, post: L.planks[1], base: L.planks[0] }))));
  const parts = [galleon(course, 0), galleon(course, 1), decks(course)], water = sea(course);
  group.add(...parts.map((p) => p.group), water.group);
  // A third ship in the distance, trading shots; its guns flash.
  const far = build((k) => sloop(k, { sails: ['#4a3f55', '#3a3440'], stripe: '#a3262a' }), { side: THREE.DoubleSide, outline: 0 });
  far.position.set(120, course.seaY, 190); far.rotation.y = 0.5; far.scale.setScalar(3.4); group.add(far);
  const flash = new THREE.Mesh(new THREE.IcosahedronGeometry(3, 1), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true })); group.add(flash);
  const embers = specks({ n: 90, box: [-80, -36, 2, 40, 80, 150], color: '#ffb45a', size: 0.4, speed: 3, sway: 2, additive: true }); group.add(embers.pts);
  const rolling = [];
  const pose = drawMovers(course, group, {
    loose: (m) => {
      // Lying across the deck, muzzle along x, wheels turning as it goes.
      const g = new THREE.Group(), b = build((k) => k.within(mat4(0, -1.3, 0, 0, Math.PI / 2, 0, 0.86), () => cannon(k)));
      g.add(b); rolling.push([b, m]); return g;
    },
    bars: () => build((k) => {
      k.lathe(0, -1.6, 0, [[2.2, 0], [2.3, 0.3], [1.5, 0.7], [1.3, 2], [1.9, 2.4], [1.9, 3], [0, 3.2]], PLANK[1], 16).torus(0, 1.1, 0, 1.92, 0.16, GOLD);
      for (let i = 0; i < 3; i++) k.within(mat4(0, 0, 0, 0, (i * Math.PI * 2) / 3, 0), () => k.cyl(6.1, 0, 0, 0.42, 0.42, 9.6, PLANK[2], 10, 0, 0, Math.PI / 2).cyl(10.4, 0, 0, 0.55, 0.55, 1, IRON, 10, 0, 0, Math.PI / 2).torus(3.6, 0, 0, 0.45, 0.12, ROPE, 0, Math.PI / 2));
    }),
  });
  const roof = course.poop + 3, who = (id, x, y, z, ry, hop) => ({ id, x, y, z, ry, s: 1.25, hop });
  const people = crowd([
    who('pirate', -3, roof, 26, 0.2), who('pirate-cheer', 2.6, roof, 30, -0.4, true), who('explorer', 0, roof, 34.5, 0),
    who('pirate-sword', -70, roof - 0.4, 30, 0.6), who('pirate-cheer', -74, roof - 0.4, 26, 2.6, true), who('pirate-cheer', -49, roof - 0.4, 27, 3.4, true), who('pirate', -46, roof - 0.4, 33, -0.7),
  ]);
  group.add(people.group);
  return { group, update(time, tick) {
    const t = tick ?? time * 60;
    pose(time, t); water.update(time, t); embers.update(time); people.update(time);
    for (const p of parts) p.update?.(time);
    for (const [o] of rolling) o.rotation.z = Math.sin(t * 0.09) * 0.02;
    far.position.y = course.seaY + Math.sin(time * 0.7) * 1.2; far.rotation.z = Math.sin(time * 0.6) * 0.07;
    const u = (time * 0.45) % 1, k = Math.max(0, 1 - u * 5); flash.scale.setScalar(0.01 + k * 1.6); flash.position.set(108 + (Math.floor(time * 0.45) % 3) * 9, course.seaY + 9, 186 - (Math.floor(time * 0.45) % 3) * 6);
  } };
}
