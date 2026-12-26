// Dungeon Escape scenery: the cell block and its portcullises, the guard room's trapdoors, the stone rams, the sewer
// river, the stairs, and the castle yard at first light. Colliders live in shared/courses/dungeon.js.
import * as THREE from 'three';
import { Bag, byKind, solidsOf, skirt, sheet, drawMovers, flames, masonry, onDeck, onWall, sign, hash, tint, box, cyl, cone, rbox, orb, pill, ringGeo, lathe, tube, cutout } from '../adventure-decor-kit.js';
import { banks, banner, chainTo, merlons, roundTower, shield, torch, SWORD } from '../castle-props.js';
import { crowd } from '../crowd.js';
import { mat4 } from '../toon.js';

const STONE = ['#747a8c', '#6b7183', '#7d8395', '#636979'], PALE = ['#a7a294', '#9c9789', '#b2ad9e', '#918c7f'], DARK = '#4b5061', CAP = '#959bad', IRON = '#3a3e4a', RUST = '#8a5a3c', WOOD = '#8a5f38', OAK = '#6b4a2c', GOLD = '#ffd23f', RED = '#b0302f', BONE = '#efe6cf', MOSS = '#5f8f4a', SLIME = '#7fd46a', HAY = '#e0b84f', INK = '#15131d';

function skeleton(b, wave = false) {
  // Sitting against the back wall, more bored than frightening.
  b.soft(orb(0.52, 12), BONE, 0, 2.35, 0, 0, 0, 0, 1, 1.05, 0.95).soft(rbox(0.6, 0.34, 0.5, 0.1), BONE, 0, 1.92, -0.12);
  for (const s of [-1, 1]) b.soft(orb(0.15, 8), INK, s * 0.2, 2.4, -0.42).soft(tube([[s * 0.3, 0.3, 0], [s * 0.55, 0.8, -0.35], [s * 0.6, 0.1, -0.6]], 0.1, 6), BONE).soft(orb(0.2, 7), BONE, s * 0.6, 0.12, -0.75, 0, 0, 0, 0.8, 0.6, 1.4);
  b.soft(cyl(0.09, 0.09, 1.5, 6), BONE, 0, 1.1, 0.05);
  for (let k = 0; k < 4; k++) b.soft(ringGeo(0.46 - k * 0.05, 0.07, Math.PI * 1.7, 12), BONE, 0, 1.6 - k * 0.22, 0, Math.PI / 2, 0, 2.5);
  b.soft(tube([[0.45, 1.7, 0], [0.9, wave ? 2 : 1, -0.3], [wave ? 1.2 : 0.6, wave ? 2.9 : 0.6, -0.6]], 0.09, 6), BONE).soft(tube([[-0.45, 1.7, 0], [-0.9, 1.1, -0.2], [-0.6, 0.6, -0.8]], 0.09, 6), BONE);
}

function block(course, fires) {
  const bag = new Bag(), trim = new Bag(), low = course.walls.filter((w) => w.z1 < 250 || w.z0 < 249), yard = course.walls.filter((w) => !low.includes(w));
  masonry(bag, low, { colors: STONE, cap: CAP, relief: 0.12 });
  masonry(bag, yard, { colors: PALE, cap: '#c9c4b4', relief: 0.1 });
  for (const w of yard) merlons(bag, w, PALE, { step: 2.8 });
  low.forEach((w, i) => {
    const inside = (a, k = 1) => [w.x0 + w.dx * a - w.nx * k, w.z0 + w.dz * a - w.nz * k], floor = (a) => course.heightAt(...inside(a, 1));
    const cells = Math.abs(w.x0) === 13 && w.x0 === w.x1;
    if (cells) {
      // Barred cells either side of the block, their doors long rusted shut.
      for (let a = 7; a < w.L - 6; a += 13) {
        if (course.gates.some((g) => Math.abs(w.z0 + w.dz * a - g) < 4.4)) continue;
        trim.within([onWall(w, a, 0, 0)], (b) => {
          b.add(box(6, 4.6, 0.1), INK, 0, 2.3, -0.02).soft(rbox(7, 0.7, 0.7, 0.1), STONE[2], 0, 4.9, -0.1);
          for (const s of [-1, 1]) b.soft(rbox(0.6, 4.8, 0.6, 0.1), STONE[2], s * 3.2, 2.4, -0.1);
          for (let k = -4; k <= 4; k++) b.soft(cyl(0.11, 0.11, 4.6, 6), IRON, k * 0.66, 2.3, -0.42);
          for (const y of [1.2, 3.4]) b.add(box(6, 0.26, 0.16), IRON, 0, y, -0.44);
          b.soft(rbox(0.8, 0.9, 0.3, 0.08), RUST, 1.3, 2.3, -0.55).add(box(0.12, 0.3, 0.1), INK, 1.3, 2.2, -0.72);
          if ((Math.round(a) + i) % 2) b.within([-0.8, 0, -0.12, 0, 0, 0, 1.05], (q) => skeleton(q, i % 2 === 0));
          else for (const s of [-1, 1]) b.soft(orb(0.28, 9), '#fff3a0', s * 0.45 - 0.6, 2.6, -0.1, 0, 0, 0, 1.2, 1, 0.3).soft(orb(0.12, 7), INK, s * 0.45 - 0.55, 2.6, -0.2);
        });
      }
    }
    const n = Math.max(0, Math.round(w.L / (cells ? 13 : 15)));
    for (let k = 0; k < n; k++) {
      // In the cell block they go halfway between the doors.
      const a = cells ? k * 13 + 13.5 : ((k + 0.5) / n) * w.L;
      if (a > w.L - 1.5 || (cells && course.gates.some((g) => Math.abs(w.z0 + w.dz * a - g) < 3))) continue;
      const y = floor(a);
      if (w.y1 - y < 3) continue;
      torch(trim, fires, w.x0 + w.dx * a, y + 3.7, w.z0 + w.dz * a, w.nx, w.nz);
      if (cells) continue;
      const m = a + w.L / n / 2;
      if (m > w.L - 3) continue;
      const [x, z] = inside(m), y2 = course.heightAt(x, z), sewer = z > 184 && z < 208 && x > -22 && x < 60;
      if (sewer) trim.within([onWall(w, m, Math.max(0, y2) + 3.2)], (b) => { b.soft(cyl(1.15, 1.15, 1, 18), RUST, 0, 0, -0.2, Math.PI / 2).soft(ringGeo(1.15, 0.2, Math.PI * 2, 18), IRON, 0, 0, -0.7).soft(cyl(0.95, 0.95, 0.1, 16), INK, 0, 0, -0.72, Math.PI / 2).soft(tube([[0, -0.6, -0.7], [0, -1.1, -1.1], [0, -3.2, -1.2]], 0.42, 8), SLIME); });
      else if (k % 2) { for (const s of [-1.1, 1.1]) { const [cx, cz] = [w.x0 + w.dx * (m + s) - w.nx * 0.2, w.z0 + w.dz * (m + s) - w.nz * 0.2]; chainTo(trim, [cx, y2 + 5.2, cz], [cx, y2 + 2.9, cz]); trim.soft(ringGeo(0.42, 0.13, Math.PI * 2, 12), RUST, cx, y2 + 2.5, cz, 0, Math.atan2(w.nx, w.nz), 0); } }
      else if (w.z0 > 78 && w.z1 < 130) shield(trim, [RED, '#2f6fb8'][k % 2], SWORD, BONE, [onWall(w, m, y2 + 3.8, -0.1)], 1.1);
    }
    // Moss along the foot of the walls, thicker in the sewer.
    for (let k = 0; k < w.L / 3; k++) { const a = hash(k, i) * w.L, [x, z] = inside(a, 0.1); bag.soft(orb(0.5 + hash(k, 3) * 0.4, 6), z > 184 && z < 208 ? '#4fa06a' : MOSS, x, course.heightAt(...inside(a)) + 0.05, z, 0, k, 0, 1.4, 0.4, 0.5); }
  });
  banks(bag, course, '#5c4a3a', '#75604b', (b, k) => { for (let j = -3; j <= 3; j++) b.soft(rbox(k.cut * 0.18, k.h * 0.86, 0.3, 0.08), tint(WOOD, 0.85 + hash(j, k.x) * 0.3), j * k.cut * 0.19, 0, 0.12); for (const y of [-0.28, 0.28]) b.add(box(k.cut * 1.34, 0.4, 0.2), IRON, 0, y * k.h, 0.34); for (let j = -3; j <= 3; j++) for (const y of [-0.28, 0.28]) b.soft(orb(0.17, 7), GOLD, j * k.cut * 0.19, y * k.h, 0.45); });
  const g = new THREE.Group(); g.add(bag.mesh(), trim.mesh(0.03));
  return g;
}

function rooms(course) {
  const bag = new Bag(), T = course.top;
  // Portcullis frames: grooves in the walls and a beam above, with chains up to a winch.
  for (const z of course.gates) {
    for (const s of [-1, 1]) { bag.soft(rbox(1.5, 12.6, 2.6, 0.15), STONE[3], s * 13.7, 6, z); for (const y of [2.6, 6, 9.4]) bag.soft(rbox(1.8, 0.5, 2.9, 0.1), CAP, s * 13.7, y, z); }
    bag.soft(rbox(29, 1.9, 2.4, 0.2), STONE[2], 0, 13, z).soft(cyl(0.7, 0.7, 5, 14), WOOD, 0, 14.8, z, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) bag.soft(cyl(1.3, 1.3, 0.5, 16), OAK, s * 2.7, 14.8, z, 0, 0, Math.PI / 2).soft(cone(0.28, 0.9, 6), GOLD, s * 13.7, 13, z - 1.3, -Math.PI / 2);
  }
  // Frames round the trapdoors, striped so they read as danger, and barrels and a table where the guards sit.
  for (const t of course.traps) {
    const w = t.x1 - t.x0, d = t.z1 - t.z0;
    for (let k = 0; k < Math.round(w / 1.5); k++) for (const z of [t.z0 - 0.35, t.z1 + 0.35]) bag.add(box(1.5, 0.14, 0.7), k % 2 ? GOLD : IRON, t.x0 + 0.75 + k * 1.5, 0.04, z);
    for (let k = 0; k < Math.round(d / 1.5); k++) for (const x of [t.x0 - 0.35, t.x1 + 0.35]) bag.add(box(0.7, 0.14, 1.5), k % 2 ? IRON : GOLD, x, 0.04, t.z0 + 0.75 + k * 1.5);
  }
  for (const s of solidsOf(course, 'barrel')) { bag.soft(lathe([[0, 0], [1.3, 0], [1.62, 0.9], [1.72, 1.7], [1.62, 2.5], [1.3, 3.4], [1.12, 3.4], [1.12, 3.2], [0, 3.2]], 16), '#a06b3c', s.x, 0, s.z); for (const [y, r] of [[0.55, 1.54], [1.25, 1.7], [2.15, 1.7], [2.85, 1.54]]) bag.soft(ringGeo(r, 0.09), IRON, s.x, y, s.z, Math.PI / 2); }
  // Valve wheels on their pipes.
  for (const s of solidsOf(course, 'valve')) { bag.soft(cyl(0.6, 0.75, 3.4, 14), RUST, s.x, 1.7, s.z).soft(ringGeo(0.72, 0.16, Math.PI * 2, 16), IRON, s.x, 1, s.z, Math.PI / 2).soft(ringGeo(1.05, 0.17, Math.PI * 2, 20), RED, s.x, 3.75, s.z, Math.PI / 2).soft(orb(0.34, 9), GOLD, s.x, 3.8, s.z); for (let k = 0; k < 3; k++) bag.soft(cyl(0.1, 0.1, 2, 6), RED, s.x, 3.75, s.z, Math.PI / 2, k * 1.05, 0); }
  // Kerbs along the river, a grating it wells up from, and an arch over its far end.
  const R = course.river;
  for (const z of [R.z0, R.z1]) for (let x = R.x0 + 8; x < R.x1; x += 2.6) bag.soft(rbox(2.4, 0.24, 0.8, 0.08), STONE[Math.floor(hash(x, z) * 4)], x, 0.02, z + (z === R.z0 ? -0.35 : 0.35));
  bag.add(box(0.3, 3, R.z1 - R.z0), IRON, R.x1 - 0.2, -1.6, (R.z0 + R.z1) / 2);
  // Rocks and dead stumps are props; on top of the rock stand the watchtowers and the way out.
  const st = { stone: PALE, dark: '#7f7a6e', windows: '#ffb84a', foot: 4 };
  for (const [x, z, h, roof] of [[-66, 246, 13, '#5a3f6e'], [-2, 246, 13, '#5a3f6e'], [-66, 308, 16, '#8a3f3a'], [-2, 308, 16, '#8a3f3a'], [-20, -28, 10, '#4a5a80'], [20, -28, 10, '#4a5a80'], [74, 100, 10, '#4a5a80'], [74, 214, 10, '#4a5a80']]) roundTower(bag, x, T, z, 4, h, { ...st, roof });
  bag.within([-34, T, 309], (b) => {
    // The gate to the open road, standing ajar behind the cup.
    for (const s of [-1, 1]) { b.add(box(8, 15, 7, 4, 9, 3), (x, y, z) => PALE[Math.floor(hash(Math.floor(x / 2), Math.floor(y / 1.6) + Math.floor(z / 2)) * 4)], s * 9, 7, 0); for (let k = -1; k <= 1; k++) b.add(rbox(1.7, 1.7, 1, 0.08), PALE[0], s * 9 + k * 2.8, 15.2, -3.2); banner(b, RED, GOLD, [s * 9, 12.6, -3.5], 6); }
    b.add(box(10, 5, 6), PALE[1], 0, 12, 0); for (let k = 0; k < 9; k++) { const a = ((k + 0.5) / 9) * Math.PI; b.soft(rbox(1, 1.9, 1.2, 0.12), k === 4 ? GOLD : '#c9c4b4', Math.cos(a) * 5, 5.6 + Math.sin(a) * 3.9, -3.2, 0, 0, a); }
    b.add(box(9.6, 9.4, 0.3), '#ffc98a', 0, 4.8, 1).soft(cyl(2, 2, 0.4, 24), '#fff0b8', 0, 3.8, 0.8, Math.PI / 2);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) b.soft(rbox(0.3, 8.6, 1.1, 0.06), tint(WOOD, 0.9 + hash(k, s) * 0.2), s * 4.8, 4.4, -3.8 - k * 1.15);
  });
  // Crates with rope and stencils, and the hay wagon you leave in.
  for (const d of byKind(course, 'crate')) {
    const w = d.hx * 2;
    bag.soft(rbox(w, w, w, 0.12), '#a5763f', d.x, T + w / 2, d.z).soft(rbox(w * 0.7, 2, w * 0.7, 0.1), '#b58a50', d.x + 0.2, T + w + 0.95, d.z, 0, 0.3, 0);
    for (const s of [-1, 1]) { for (const y of [0.3, w - 0.3]) bag.add(box(w + 0.2, 0.5, 0.16), OAK, d.x, T + y, d.z + s * (d.hz + 0.02)).add(box(0.16, 0.5, w + 0.2), OAK, d.x + s * (d.hx + 0.02), T + y, d.z); bag.add(box(0.5, w * 1.25, 0.14), OAK, d.x, T + w / 2, d.z + s * (d.hz + 0.02), 0, 0, 0.78); }
  }
  bag.within([course.wagon.x, T, course.wagon.z], (b) => {
    b.soft(rbox(10, 0.6, 4, 0.12), WOOD, 0, 1.7, 0);
    for (const s of [-1, 1]) { for (let k = 0; k < 6; k++) b.soft(rbox(0.3, 1.9, 0.3, 0.06), OAK, -4.6 + k * 1.84, 2.7, s * 1.9); b.soft(rbox(10, 0.35, 0.25, 0.06), WOOD, 0, 3.5, s * 1.95).soft(rbox(10, 0.35, 0.25, 0.06), WOOD, 0, 2.6, s * 1.95); for (const x of [-3, 3]) { b.soft(ringGeo(1.45, 0.2, Math.PI * 2, 22), OAK, x, 1.5, s * 2.3).soft(orb(0.35, 9), IRON, x, 1.5, s * 2.4); for (let k = 0; k < 4; k++) b.soft(cyl(0.09, 0.09, 2.8, 5), WOOD, x, 1.5, s * 2.3, 0, 0, k * 0.785); } }
    for (let k = 0; k < 46; k++) b.soft(orb(0.95, 7), tint(HAY, 0.85 + hash(k, 1) * 0.28), (hash(k, 2) - 0.5) * 8.6, 2.9 + hash(k, 3) * 1.7 * (1 - Math.abs(hash(k, 2) - 0.5)), (hash(k, 4) - 0.5) * 2.7, hash(k, 5), k, 0, 1.3, 0.6, 1);
    b.soft(tube([[5, 1.7, 0.9], [8.4, 1.9, 1]], 0.14, 6), OAK).soft(tube([[5, 1.7, -0.9], [8.4, 1.9, -1]], 0.14, 6), OAK);
    // The horse: patient, and facing the open gate.
    b.within([8.7, 0, 0, 0, Math.PI / 2, 0], (h) => {
      h.soft(pill(1, 2, 14), '#9a6a45', 0, 2.7, 0, Math.PI / 2).soft(tube([[0, 3.2, 1.3], [0, 4.4, 2.1], [0, 5, 2.4]], 0.55, 10), '#9a6a45').soft(rbox(0.75, 0.9, 1.7, 0.3), '#9a6a45', 0, 5, 3, 0.45).soft(rbox(0.7, 0.6, 0.5, 0.2), '#4a3226', 0, 4.65, 3.8, 0.45);
      for (const s of [-1, 1]) { for (const z of [-1.2, 1.2]) h.soft(cyl(0.26, 0.2, 2.2, 8), '#8a5c3b', s * 0.55, 1.2, z).soft(cyl(0.28, 0.32, 0.4, 8), INK, s * 0.55, 0.2, z); h.soft(cone(0.16, 0.5, 6), '#9a6a45', s * 0.24, 5.8, 2.3).soft(orb(0.11, 7), INK, s * 0.4, 5.15, 2.9); }
      for (let k = 0; k < 6; k++) h.soft(orb(0.34, 7), '#3d2a20', 0, 5.6 - k * 0.42, 2 - k * 0.24);
      h.soft(tube([[0, 3.2, -1.9], [0, 2.8, -2.6], [0, 1.4, -2.7]], 0.24, 7), '#3d2a20').soft(rbox(1.5, 0.2, 1.4, 0.08), RED, 0, 3.72, 0);
    });
  });
  // Stocks, a well-worn block and a notice board round the yard, outside the ball's way.
  bag.soft(rbox(27, 1.6, 1.6, 0.15), OAK, -34, T + 11.5, 249.6);
  for (const s of [-1, 1]) bag.soft(rbox(1.6, 12, 1.6, 0.15), OAK, -34 + s * 12.6, T + 5.8, 249.6);
  shield(bag, RED, SWORD, GOLD, [-34, T + 11.6, 248.6], 1.7);
  return bag.mesh(0.045);
}

function sewer(course) {
  const R = course.river, g = new THREE.Group();
  // Streaks sliding along the water show the current.
  const n = 46, streaks = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.6, 0.16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#d6ffe0', transparent: true, opacity: 0.75, depthWrite: false }), n); streaks.frustumCulled = false; g.add(streaks);
  // Rats scurry along the ledges.
  const rat = () => { const b = new Bag(); b.soft(orb(0.55, 10), '#6b6470', 0, 0.45, 0, 0, 0, 0, 0.8, 0.8, 1.5).soft(cone(0.36, 0.8, 8), '#7b7480', 0, 0.45, 0.95, Math.PI / 2).soft(orb(0.1, 6), '#ff9db0', 0, 0.45, 1.36).soft(tube([[0, 0.4, -0.7], [0.3, 0.2, -1.4], [-0.1, 0.25, -2.1]], 0.08, 5), '#e8a0a8'); for (const s of [-1, 1]) b.soft(orb(0.2, 7), '#e8a0a8', s * 0.28, 0.85, 0.5).soft(orb(0.07, 5), INK, s * 0.2, 0.6, 0.98); return b.mesh(0.03); };
  const rats = [[187, 0, 0.09], [205.5, 1.7, 0.07], [188, 3.4, 0.08]].map(([z, p, v]) => { const m = rat(); g.add(m); return { m, z, p, v }; });
  return { group: g, update(t) {
    for (let i = 0; i < n; i++) { const u = (t * 0.22 + hash(i, 1)) % 1, x = R.x1 - 2 - u * (R.x1 - R.x0 - 10); streaks.setMatrixAt(i, mat4(x, R.level + 0.12, R.z0 + 1.6 + hash(i, 2) * (R.z1 - R.z0 - 3.2), 0, 0, 0, Math.min(1, u * 6, (1 - u) * 6))); }
    streaks.instanceMatrix.needsUpdate = true;
    for (const { m, z, p, v } of rats) { const a = t * v * 6.28 + p, x = 16 + Math.sin(a) * 26; m.position.set(x, course.heightAt(x, z) + Math.abs(Math.sin(t * 14 + p)) * 0.1, z + Math.sin(t * 3 + p) * 0.4); m.rotation.y = Math.cos(a) > 0 ? Math.PI / 2 : -Math.PI / 2; }
  } };
}

export default function build(course) {
  const group = new THREE.Group(), fires = [], T = course.top;
  group.add(skirt(course, ['#56664f', '#5b5f70', '#4d5162', '#3f4252'], 16), sheet(-9, 0x2b3a66));
  group.add(block(course, fires), rooms(course));
  const river = sewer(course); group.add(river.group);
  for (const [x, z] of [[-60, 270], [-8, 270]]) fires.push([x, T + 5.2, z, 1.2]);
  const fire = flames(fires); group.add(fire.mesh);
  const note = sign('MIND THE TRAPDOORS', 9, 2.2, { bg: '#4a3222', fg: '#ffd98a' }); note.position.set(0, 5.6, 74.7); note.rotation.y = Math.PI; group.add(note);
  const people = crowd([
    { id: 'knight', x: -16.5, y: T, z: 8, ry: 1.5 }, { id: 'knight', x: 16.5, y: T, z: 52, ry: -1.5 }, { id: 'knight-gold', x: -34, y: T + 12.3, z: 249.6, ry: Math.PI },
    { id: 'gunslinger', x: 48, y: course.heightAt(48, 212), z: 212, ry: Math.PI, hop: 0.6 }, { id: 'explorer-f', x: -30, y: course.heightAt(-30, 100), z: 100, ry: 1.6, hop: 0.5 },
  ]);
  group.add(people.group);
  const pose = drawMovers(course, group, {
    portcullis(m) {
      const b = new Bag(), k = m.boxes[0];
      for (let x = -12; x <= 12; x += 1.6) b.soft(rbox(0.42, k.hy * 2, 0.42, 0.08), IRON, x, 0, 0).soft(cone(0.34, 0.95, 6), '#5a6070', x, -k.hy - 0.35, 0, Math.PI);
      for (const y of [-1.7, 0, 1.7]) b.soft(rbox(25.4, 0.42, 0.6, 0.08), '#4a4f5e', 0, y, 0);
      for (let x = -12; x <= 12; x += 1.6) for (const y of [-1.7, 0, 1.7]) b.soft(orb(0.2, 6), GOLD, x, y, -0.36);
      for (const s of [-1, 1]) for (let y = 0; y < 8; y++) b.soft(ringGeo(0.26, 0.08, Math.PI * 2, 8), IRON, s * 2.7, k.hy + 0.3 + y * 0.6, 0, 0, y % 2 ? Math.PI / 2 : 0, 0);
      return b.mesh(0.04);
    },
    hatch(m) {
      const b = new Bag(), n = Math.round(m.w / 1.5);
      for (let k = 0; k < n; k++) b.soft(rbox(m.w / n - 0.07, 0.6, m.d, 0.06), tint(WOOD, 0.88 + hash(k, m.d) * 0.26), (k + 0.5) * (m.w / n), -0.3, 0);
      for (const z of [-0.36, 0, 0.36]) b.add(box(m.w * 0.96, 0.1, 0.8), IRON, m.w / 2, 0.03, z * m.d);
      for (const z of [-0.36, 0, 0.36]) for (let k = 1; k < 6; k++) b.soft(orb(0.15, 6), GOLD, (k / 6) * m.w, 0.08, z * m.d);
      b.soft(ringGeo(0.7, 0.13, Math.PI * 2, 16), RUST, m.w - 1.4, 0.12, 0, Math.PI / 2);
      return b.mesh(0.04);
    },
    ram(m) {
      const b = new Bag(), k = m.boxes[0], s = -m.side;
      b.soft(rbox(k.hx * 2, k.hy * 2, k.hz * 2, 0.2), STONE[1], 0, 0, 0);
      for (const x of [-0.6, 0, 0.6]) b.soft(rbox(0.7, k.hy * 2 + 0.2, k.hz * 2 + 0.2, 0.1), IRON, x * k.hx, 0, 0);
      // An iron face on the business end.
      b.within([s * k.hx, 0, 0, 0, s * Math.PI / 2, 0], (f) => {
        f.soft(rbox(k.hz * 2 + 0.1, k.hy * 2 + 0.1, 0.4, 0.12), '#5a6070', 0, 0, 0).soft(orb(1.7, 16), '#7a8194', 0, 0.2, 0.1, 0, 0, 0, 1, 1, 0.35).soft(rbox(1, 0.8, 0.8, 0.25), '#8b92a5', 0, -0.3, 0.6);
        for (const q of [-1, 1]) f.soft(orb(0.3, 9), '#ff8a3a', q * 0.65, 0.6, 0.62).soft(rbox(1, 0.26, 0.4, 0.08), IRON, q * 0.7, 1.05, 0.6, 0, 0, q * 0.35).soft(orb(0.55, 9), '#7a8194', q * 1.3, 1.5, 0.1).soft(orb(0.2, 7), GOLD, q * 2.5, 2.2, 0.2).soft(orb(0.2, 7), GOLD, q * 2.5, -2.2, 0.2);
        f.soft(ringGeo(0.75, 0.16, Math.PI * 2, 18), GOLD, 0, -1.2, 0.75);
      });
      return b.mesh(0.05);
    },
    guard() { return crowd([{ id: 'knight-sword', x: 0, y: -1.9, z: 0, ry: Math.PI, s: 1.15 }]).group; },
  });
  // The guards turn to face the way they are marching.
  const marching = course.movers.filter((m) => m.id === 'guard'), guards = group.children.slice(-marching.length), last = guards.map(() => null);
  return {
    group,
    update(time, tick) {
      pose(time, tick); fire.update(time); river.update(time); people.update(time);
      guards.forEach((o, i) => { const dx = last[i] === null ? 0 : o.position.x - last[i]; last[i] = o.position.x; if (Math.abs(dx) > 1e-4) o.rotation.y = -Math.sign(dx) * Math.PI / 2; o.position.y += Math.abs(Math.sin(time * 7 + i)) * 0.18; });
    },
  };
}
