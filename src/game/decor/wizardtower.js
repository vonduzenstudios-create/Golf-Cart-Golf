// Wizard's Tower scenery: the floating school with its bookshelves, gliding books, potions, brooms, the rune gate and
// the orrery, under a big moon. Colliders live in shared/courses/wizardtower.js.
import * as THREE from 'three';
import { Bag, solidsOf, skirt, drawMovers, flames, masonry, onWall, hash, tint, box, cyl, cone, rbox, orb, pill, ringGeo, lathe, tube, cutout } from '../adventure-decor-kit.js';
import { banks, merlons, mouth, roundTower } from '../castle-props.js';
import { mat4, paint, merge, vcolMat } from '../toon.js';
import { portalExit } from '../../../shared/portals.js';

const STONE = ['#8a82b8', '#7f77ae', '#958dc2', '#756da4'], DARK = '#5f5792', CAP = '#c3bce6', ROOF = '#3a3f9a', ROOF2 = '#7a3f9a', GOLD = '#ffd97a', BRASS = '#d9a441', WOOD = '#7a4f30', OAK = '#5a3a24', PAGE = '#f6ecd2', WARM = '#ffcf6a', INK = '#1c1636';
const BREW = ['#6df08a', '#ff6fb5', '#59c7ff', '#ffb347'], SPINES = ['#c8394b', '#2f6fb8', '#3f9d5b', '#d9a441', '#7a4bb0', '#e07a3f', '#2f8f8a'];
const STAR = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.42 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; });
const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, side: THREE.DoubleSide });

function school(course, fires) {
  const bag = new Bag(), trim = new Bag(), F = course.floors;
  masonry(bag, course.walls, { colors: STONE, cap: CAP, relief: 0.08 });
  course.walls.forEach((w, i) => {
    merlons(bag, w, STONE, { step: 3.4, h: 1.5 });
    const inside = (a) => [w.x0 + w.dx * a - w.nx, w.z0 + w.dz * a - w.nz];
    // The library's walls are bookshelves from floor to coping.
    const library = Math.abs(w.x0) === 11 && w.x0 === w.x1 && w.z0 < 0;
    if (library) {
      const end = Math.min(w.L, 84);
      for (let a = 2; a < end - 6; a += 7) {
        const [x, z] = inside(a + 3), y = course.heightAt(x, z);
        if (Math.abs(course.heightAt(...inside(a)) - course.heightAt(...inside(a + 6.4))) > 0.4) continue;
        trim.within([onWall(w, a + 3.2, y, -0.1)], (b) => {
          for (const s of [-1, 1]) b.soft(rbox(0.35, 4.3, 0.6, 0.08), OAK, s * 3.2, 2.15, 0);
          for (let r = 0; r < 4; r++) b.add(box(6.4, 0.2, 0.6), WOOD, 0, 0.2 + r * 1.35, 0);
          for (let r = 0; r < 3; r++) for (let k = 0, u = -2.95; u < 2.8; k++) { const t = 0.26 + hash(k + r * 9, a) * 0.3, h = 0.75 + hash(k, a + r) * 0.4; if (hash(k * 3, a + r) > 0.1) b.add(box(t * 0.92, h, 0.42), SPINES[Math.floor(hash(k + 2, r + a) * 7)], u + t / 2, 0.3 + r * 1.35 + h / 2, -0.08); u += t; }
        });
      }
      return;
    }
    if (w.L < 14) return;
    // Arched windows glowing between star-topped pilasters, and lanterns.
    const n = Math.round(w.L / 12);
    for (let k = 0; k < n; k++) {
      const a = ((k + 0.5) / n) * w.L, [x, z] = inside(a), y = course.heightAt(x, z);
      if (w.y1 - y < 3.6 || y < 0) continue;
      if ((k + i) % 2) trim.within([onWall(w, a, y + 1.3)], (b) => { b.add(box(2, 1.7, 0.14), CAP, 0, 0.7, -0.03).soft(cyl(1, 1, 0.14, 18), CAP, 0, 1.5, -0.03, Math.PI / 2).add(box(1.5, 1.6, 0.16), WARM, 0, 0.75, -0.08).soft(cyl(0.75, 0.75, 0.16, 16), WARM, 0, 1.5, -0.08, Math.PI / 2).add(box(0.12, 2.3, 0.2), DARK, 0, 1, -0.1).add(box(1.5, 0.12, 0.2), DARK, 0, 0.9, -0.1); });
      else trim.within([onWall(w, a, y + 2.7)], (b) => { b.add(cutout(STAR, 0.2, 0.04), GOLD, 0, 0.3, -0.12, 0, 0, 0, 0.85).soft(ringGeo(1.15, 0.1, Math.PI * 2, 22), BRASS, 0, 0.3, -0.1); });
    }
  });
  banks(bag, course, '#4a3f9a', '#6a5fc0', (b, k) => { b.add(cutout(STAR, 0.26, 0.05), GOLD, 0, 0.1, 0.08, 0, 0, 0, 1.3); for (const s of [-1, 1]) { b.soft(ringGeo(0.85, 0.24, Math.PI * 1.2, 16), PAGE, s * k.cut * 0.33, 0, 0.1, 0, 0, s * 1.2); for (const [x, y] of [[0.2, 1.1], [0.48, -0.9], [0.52, 0.9]]) b.add(cutout(STAR, 0.2, 0.03), PAGE, s * k.cut * x, y, 0.08, 0, 0, 0, 0.32); } });
  // Turrets on the corners, with tall crooked roofs.
  const st = { stone: STONE, dark: DARK, windows: WARM, foot: 10 };
  [[-16, 116, F[1], 9, ROOF], [116, 116, F[2], 10, ROOF2], [116, -26, F[3], 10, ROOF], [-15, -25, 0, 9, ROOF2], [13, 3, F[3], 8, ROOF2], [87, 87, F[4], 8, ROOF]].forEach(([x, z, y, h, roof], i) => { const r = i > 3 ? 1.9 : 4.2; roundTower(bag, x, y, z, r, h, { ...st, roof, tall: i > 3 ? 0.8 : 1.7 }); });
  // A gilt gate over the way up to the orrery.
  trim.soft(tube([[17.4, F[3], 3], [17.4, F[3] + 6, 3], [21, F[3] + 9, 3], [26, F[3] + 10, 3], [31, F[3] + 9, 3], [34.6, F[3] + 6, 3], [34.6, F[3], 3]], 0.42, 9, 40), BRASS).add(cutout(STAR, 0.4, 0.06), GOLD, 26, F[3] + 11.4, 3, 0, 0, 0, 1.4);
  for (const [x, z, y] of [[-10, -18, 0], [10, -18, 0], [-10, 86, F[1]], [40, 110, F[1]], [110, 60, F[2]], [90, 20, F[3]]]) { trim.soft(lathe([[0.7, 0], [0.25, 0.3], [0.2, 2.6], [0.55, 3], [0.5, 3.2]], 10), BRASS, x, y, z); fires.push([x, y + 3.3, z, 0.8]); }
  const g = new THREE.Group();
  g.add(bag.mesh(), trim.mesh(0.03));
  return g;
}

function potions(course) {
  const bag = new Bag(), F = course.floors;
  course.bottles.forEach((p) => {
    const c = BREW[p.brew], y = p.y;
    if (p.brew % 2) bag.soft(lathe([[0, 0], [1.5, 0], [1.75, 0.6], [1.55, 1.6], [0.62, 3.4], [0.6, 4.4], [0.85, 4.55], [0.85, 4.8]], 22), c, p.x, y, p.z);
    else bag.soft(lathe([[0, 0], [1, 0], [1.7, 0.8], [1.78, 1.7], [1.4, 2.6], [0.62, 3.2], [0.6, 4.4], [0.85, 4.55], [0.85, 4.8]], 22), c, p.x, y, p.z);
    bag.soft(cyl(0.58, 0.5, 0.9, 12), '#c79a63', p.x, y + 5.05, p.z).soft(ringGeo(0.72, 0.12, Math.PI * 2, 16), BRASS, p.x, y + 3.6, p.z, Math.PI / 2).soft(ringGeo(1.7, 0.1), '#ffffff', p.x, y + 1.35, p.z, Math.PI / 2);
    for (const s of [-1, 1]) bag.add(rbox(1.4, 1, 0.12, 0.05), PAGE, p.x + s * 1.66, y + 1.6, p.z, 0, Math.PI / 2, 0).add(cutout(STAR, 0.14, 0), INK, p.x + s * 1.72, y + 1.6, p.z, 0, Math.PI / 2, 0, 0.32);
  });
  const C = course.cauldron;
  bag.soft(lathe([[0, 0.3], [1.5, 0.4], [2.35, 1.4], [2.3, 2.6], [1.9, 3.1], [2.25, 3.4], [2, 3.4], [1.7, 3]], 24), '#2f2b46', C.x, F[2], C.z).add(new THREE.CircleGeometry(1.9, 22), '#8dff6a', C.x, F[2] + 3.1, C.z, -Math.PI / 2);
  for (let k = 0; k < 3; k++) bag.soft(cone(0.3, 0.8, 7), '#2f2b46', C.x + Math.sin(k * 2.1) * 1.5, F[2] + 0.35, C.z + Math.cos(k * 2.1) * 1.5, Math.PI);
  bag.soft(cyl(0.14, 0.14, 4.2, 7), WOOD, C.x + 0.6, F[2] + 4, C.z, 0.2, 0, -0.35);
  // Crystals round the orrery.
  solidsOf(course, 'crystal').forEach((s, i) => { const c = ['#7af0e0', '#ff9de0', '#9db4ff', '#ffe08a'][i], y = s.y - s.hh + 0.5; for (const [dx, dz, h, r, t] of [[0, 0, 6.4, 1.05, 0], [0.9, 0.3, 3.8, 0.7, -0.28], [-0.8, 0.5, 4.2, 0.72, 0.26], [0.1, -0.95, 3, 0.6, 0.1]]) bag.add(lathe([[r * 0.8, 0], [r, h * 0.7], [0, h]], 6), tint(c, 0.82 + hash(i, h) * 0.25), s.x + dx, y - 0.2, s.z + dz, dz * -0.25, i, t); });
  const g = new THREE.Group(); g.add(bag.mesh(0.045));
  const n = 60, bubbles = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.22, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.8 }), n), col = new THREE.Color();
  const from = [...course.bottles.map((p) => [p.x, p.y + 5.4, p.z, BREW[p.brew]]), [C.x, F[2] + 3.2, C.z, '#b8ff9a']];
  for (let i = 0; i < n; i++) bubbles.setColorAt(i, col.set(from[i % 5][3]));
  bubbles.frustumCulled = false; g.add(bubbles);
  return { group: g, update(t) { for (let i = 0; i < n; i++) { const [x, y, z] = from[i % 5], u = (t * 0.35 + hash(i, 1)) % 1, r = (i % 5 === 4 ? 1.5 : 0.35) + u * 0.8; bubbles.setMatrixAt(i, mat4(x + Math.sin(i * 2.4 + u * 4) * r, y + u * 5, z + Math.cos(i * 2.4 + u * 3) * r, 0, 0, 0, (1.4 - u) * (0.6 + hash(i, 2)))); } bubbles.instanceMatrix.needsUpdate = true; } };
}

/** The rune gate and the levitation rune: rings of signs that turn, and glow in the colour that matters. */
function runes(course) {
  const g = new THREE.Group(), [p] = course.portals, [pad] = course.pads;
  const arch = new Bag();
  mouth(arch, p, { stone: [STONE[0], STONE[1], STONE[2]], key: GOLD, dark: INK });
  g.add(arch.mesh(0.05));
  const signs = (r, n) => { const b = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; b.push(paint(i % 3 ? ringGeo(0.24, 0.07, i % 2 ? Math.PI : Math.PI * 2, 10) : cutout(STAR, 0.06, 0), '#ffffff', mat4(Math.cos(a) * r, Math.sin(a) * r, 0, 0, 0, a, i % 3 ? 1.3 : 0.42))); } b.push(paint(new THREE.TorusGeometry(r + 0.5, 0.09, 6, 40), '#ffffff'), paint(new THREE.TorusGeometry(r - 0.5, 0.07, 6, 36), '#ffffff')); return merge(b); };
  const disc = new THREE.Mesh(new THREE.CircleGeometry(2.7, 32), glow('#ffd23f', 0.62)), ring = new THREE.Mesh(signs(2.1, 12), glow('#ffffff'));
  const face = new THREE.Group(); face.add(disc, ring); face.position.set(p.x, p.y + 2.5, p.z + 1.2); face.rotation.y = Math.PI; g.add(face);
  // The three small lamps over the arch show what comes next.
  const lamps = [-1, 0, 1].map((s) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), glow('#ffffff')); m.position.set(p.x - s * 1.5, p.y + 6.4 - Math.abs(s) * 0.25, p.z + 1); g.add(m); return m; });
  const lift = new THREE.Group(), l1 = new THREE.Mesh(signs(2, 12), glow('#9df5ff')), l2 = new THREE.Mesh(new THREE.CircleGeometry(2.9, 32), glow('#2fb5e8', 0.5)); lift.add(l2, l1); lift.rotation.x = -Math.PI / 2; lift.position.set(pad.x, pad.y + 0.14, pad.z); g.add(lift);
  const n = 26, motes = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.16), glow('#c8f9ff'), n); motes.frustumCulled = false; g.add(motes);
  const E = course.runes;
  return {
    group: g,
    update(t, tick) {
      disc.material.color.set(portalExit(p, tick).color); ring.rotation.z = t * 0.8;
      lamps.forEach((m, i) => m.material.color.set(portalExit(p, tick + i * E.period * 60).color));
      l1.rotation.z = -t; l2.material.opacity = 0.4 + Math.sin(t * 3) * 0.15;
      for (let i = 0; i < n; i++) { const u = (t * 0.5 + hash(i, 1)) % 1, a = i * 2.4 + t; motes.setMatrixAt(i, mat4(pad.x + Math.sin(a) * 2.3, pad.y + u * 6, pad.z + Math.cos(a) * 2.3, a, 0, 0, 1.3 - u)); }
      motes.instanceMatrix.needsUpdate = true;
    },
  };
}

function sky(course) {
  const g = new THREE.Group(), bag = new Bag(), C = course.hole;
  // The skybridge's gap: its broken edges glow with the spell that holds the rest up.
  const P = course.gap, y = course.floors[3];
  for (const x of [P.x0, P.x1]) for (let k = 0; k < 6; k++) bag.add(rbox(1.7, 1.1, 2.4, 0.12), STONE[k % 4], x + (x === P.x0 ? 0.5 : -0.5), y - 0.75 - hash(k, x) * 0.5, P.z0 + 2.3 + k * 2.6, 0, hash(k, 2) * 0.3, 0);
  for (let k = 0; k < 9; k++) bag.add(rbox(1.4 + hash(k, 1), 0.9, 1.4, 0.12), STONE[k % 4], P.x0 + 3 + hash(k, 3) * 16, y - 3 - hash(k, 4) * 4, P.z0 + 3 + hash(k, 5) * 10, hash(k, 6), hash(k, 7), 0);
  // Floating islets with towers of their own.
  for (const [x, z, h, s, roof] of [[-70, 60, 6, 1, ROOF2], [170, 40, 16, 1.2, ROOF], [40, 190, 10, 1.4, ROOF2], [60, -90, 18, 1.1, ROOF], [-60, 170, 26, 0.9, ROOF]]) bag.within([x, h, z, 0, x, 0, s], (b) => {
    b.add(cone(13, 20, 9), (a, q) => (q > -3 ? '#4c6a7a' : '#5a4a7a'), 0, -10, 0, Math.PI).soft(cyl(13, 12.4, 1.4, 18), '#5f8a80', 0, 0.2, 0);
    roundTower(b, 0, 0.6, 0, 3.6, 15, { stone: STONE, dark: DARK, windows: WARM, roof, foot: 1, tall: 1.6 }); roundTower(b, 6, 0.6, 3, 2, 8, { stone: STONE, dark: DARK, windows: WARM, roof, foot: 1, tall: 0.9 });
    for (let k = 0; k < 5; k++) b.soft(cone(1.3, 4, 8), '#3f8f7a', Math.sin(k * 1.3 + 2) * 8.6, 2.6, Math.cos(k * 1.3 + 2) * 8.6);
  });
  g.add(bag.mesh());
  const moon = new THREE.Mesh(new THREE.SphereGeometry(48, 28, 20), new THREE.MeshBasicMaterial({ color: '#fff3cf', fog: false })), halo = new THREE.Mesh(new THREE.CircleGeometry(74, 40), new THREE.MeshBasicMaterial({ color: '#b9a4ff', transparent: true, opacity: 0.25, fog: false, depthWrite: false }));
  moon.position.set(120, 190, 620); halo.position.set(118, 189, 600); halo.lookAt(50, 20, 50); g.add(moon, halo);
  // Candles drifting over the lanes.
  const n = 70, candles = new THREE.InstancedMesh(merge([paint(cyl(0.16, 0.18, 1, 8), PAGE), paint(cone(0.14, 0.45, 6), '#ffb02e', mat4(0, 0.75, 0))]), new THREE.MeshBasicMaterial({ vertexColors: true }), n); candles.frustumCulled = false; g.add(candles);
  const spots = Array.from({ length: n }, (_, i) => { const lane = i % 3, u = hash(i, 1); return lane === 0 ? [(hash(i, 2) - 0.5) * 16, u * 84, 7] : lane === 1 ? [93 + hash(i, 2) * 14, u * 100 - 10, 18] : [18 + hash(i, 2) * 64, 10 + u * 72, 23]; });
  // Owls circling the top of the tower.
  const owl = () => { const b = new Bag(); b.soft(orb(0.7, 12), '#8a6a4a', 0, 0, 0, 0, 0, 0, 0.9, 0.9, 1.3).soft(orb(0.52, 10), '#a5855f', 0, 0.45, 0.8).soft(cone(0.12, 0.3, 6), WARM, 0, 0.38, 1.35, Math.PI / 2); for (const s of [-1, 1]) b.soft(orb(0.2, 8), WARM, s * 0.2, 0.55, 1.18).add(cutout([[0, 0], [2.3, 0.3], [2, -0.5], [0, -0.8]], 0.1, 0), '#7a5a3c', s * 0.4, 0.1, 0, Math.PI / 2, s > 0 ? 0 : Math.PI, 0); return b.mesh(0.04); };
  const owls = [0, 1, 2].map((i) => { const m = owl(); g.add(m); return { m, i }; });
  return {
    group: g,
    update(t) {
      spots.forEach(([x, z, h], i) => candles.setMatrixAt(i, mat4(x, h + Math.sin(t * 0.8 + i) * 0.45 + hash(i, 3) * 2, z)));
      candles.instanceMatrix.needsUpdate = true;
      for (const { m, i } of owls) { const a = t * 0.3 + i * 2.1, r = 26 + i * 6; m.position.set(C.x + Math.sin(a) * r, 28 + i * 3 + Math.sin(t * 2 + i), C.z + Math.cos(a) * r); m.rotation.set(0, a + Math.PI / 2, Math.sin(t * 6 + i) * 0.2); }
    },
  };
}

export default function build(course) {
  const group = new THREE.Group(), fires = [], F = course.floors, H = course.hole;
  group.add(skirt(course, ['#6a6298', '#5a4f86', '#4a4074', '#3a3160'], 26, 0.2), school(course, fires));
  const brews = potions(course), magic = runes(course), up = sky(course);
  group.add(brews.group, magic.group, up.group);
  const fire = flames(fires); group.add(fire.mesh);
  // The orrery's sun and rings hang over the cup; its arms reach down to the planets that roll round it.
  const top = 15, sun = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 2), glow('#ffd24a')), rings = [];
  sun.position.set(H.x, F[4] + top + 3.4, H.z); group.add(sun);
  for (const [r, a] of [[5.2, 0.4], [6.4, -0.7], [7.6, 1.2]]) { const m = new Bag().soft(new THREE.TorusGeometry(r, 0.24, 8, 48), BRASS).soft(orb(0.6, 10), GOLD, r, 0, 0).mesh(0.04); m.position.copy(sun.position); m.rotation.x = a; group.add(m); rings.push(m); }
  // The planets' tracks, inlaid in the floor.
  for (const p of course.planets) { const r = Math.abs(p.list[0][0]), m = new THREE.Mesh(new THREE.RingGeometry(r - 0.3, r + 0.3, 72), new THREE.MeshToonMaterial({ color: GOLD, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.rotation.x = -Math.PI / 2; m.position.set(H.x, course.heightAt(H.x + r, H.z) + 0.07, H.z); group.add(m); }
  const pose = drawMovers(course, group, {
    book(m) {
      const b = new Bag(), k = m.boxes[0], c = SPINES[Math.round(m.z / 16) % 7];
      b.soft(rbox(k.hx * 2, k.hy * 2, 0.24, 0.08), c, 0, 0, -k.hz + 0.12).soft(rbox(k.hx * 2, k.hy * 2, 0.24, 0.08), c, 0, 0, k.hz - 0.12).soft(rbox(0.36, k.hy * 2, k.hz * 2, 0.12), tint(c, 0.8), -k.hx + 0.16, 0, 0).add(box(k.hx * 2 - 0.5, k.hy * 2 - 0.4, k.hz * 2 - 0.4), PAGE, 0.08, 0, 0);
      for (const s of [-1, 1]) { b.add(cutout(STAR, 0.1, 0.02), GOLD, 0.2, 0.2, s * (k.hz + 0.03), 0, 0, 0, 0.95).soft(ringGeo(1.25, 0.08, Math.PI * 2, 24), GOLD, 0.2, 0.2, s * (k.hz + 0.03)); for (const x of [-1, 1]) for (const y of [-1, 1]) b.soft(rbox(0.6, 0.6, 0.12, 0.05), BRASS, x * (k.hx - 0.35), y * (k.hy - 0.35), s * (k.hz + 0.02)); }
      for (let i = 0; i < 6; i++) b.add(cutout(STAR, 0.08, 0), '#fff3b0', (hash(i, m.z) - 0.5) * 5, -k.hy - 0.05 - hash(i, 2) * 0.1, (hash(i, 4) - 0.5) * 1.4, 0, i, 0, 0.18);
      return b.mesh(0.05);
    },
    broom() {
      const b = new Bag();
      b.soft(cyl(0.22, 0.26, 13.4, 9), WOOD, -1, 0, 0, 0, 0, Math.PI / 2).soft(orb(0.34, 9), GOLD, -7.6, 0, 0).soft(lathe([[0.35, 0], [0.75, 0.5], [1.15, 2], [1, 3.2], [0, 3.3]], 14), '#d9a55a', 4.8, 0, 0, 0, 0, -Math.PI / 2);
      for (let k = 0; k < 14; k++) { const a = (k / 14) * 6.28; b.soft(cyl(0.05, 0.08, 1.5, 4), '#b57f38', 7.7, Math.sin(a) * 0.8, Math.cos(a) * 0.8, 0, 0, Math.PI / 2 + Math.sin(a) * 0.14); }
      for (const x of [5.1, 5.6]) b.soft(ringGeo(0.78, 0.13, Math.PI * 2, 14), '#c8394b', x, 0, 0, 0, Math.PI / 2, 0);
      return b.mesh(0.05);
    },
    orbit(m) {
      const b = new Bag();
      for (const [x, r, c] of m.list) {
        const y = r + 0.15;
        b.soft(orb(r, 22), c, x, y, 0).soft(cyl(0.12, 0.12, top + 3 - y - r, 7), BRASS, x, (top + 3 + y + r) / 2, 0).soft(orb(0.4, 9), GOLD, x, top + 3, 0).soft(cyl(0.16, 0.16, Math.abs(x) - 2, 7), BRASS, x / 2 + Math.sign(x), top + 3, 0, 0, 0, Math.PI / 2);
        // Bands, craters or a ring, so each one reads as its own planet.
        if (r > 2) b.add(new THREE.TorusGeometry(r + 0.75, 0.5, 2, 36), '#e8c0ff', x, y, 0, Math.PI / 2 - 0.12);
        else if (r > 1.7) for (const k of [-0.5, 0.1, 0.6]) b.soft(ringGeo(Math.sqrt(r * r - k * k), 0.12, Math.PI * 2, 24), '#e6f7ff', x, y + k, 0, Math.PI / 2);
        else for (let i = 0; i < 7; i++) { const a = i * 2.4, e = (i / 7 - 0.5) * 2; b.soft(orb(0.34, 7), tint(c, 0.72), x + Math.cos(a) * Math.cos(e) * r * 0.9, y + Math.sin(e) * r * 0.9, Math.sin(a) * Math.cos(e) * r * 0.9); }
      }
      return b.mesh(0.05);
    },
  });
  return { group, update(time, tick) { const t = tick ?? time * 60; pose(time, tick); fire.update(time); brews.update(time); magic.update(time, t); up.update(time); rings.forEach((m, i) => { m.rotation.y = time * (0.3 + i * 0.12); }); sun.rotation.y = time * 0.3; } };
}
