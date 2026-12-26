// Dragon's Hoard scenery: the ruined castle on its crag, the sleeping dragon and her tail, the young one that breathes
// fire down the hall, the chest and its mimic, and a great deal of gold. Colliders live in shared/courses/dragonhoard.js.
import * as THREE from 'three';
import { Bag, blocks, byKind, solidsOf, skirt, drawMovers, flames, masonry, onDeck, onWall, patch, hash, tint, box, cyl, cone, rbox, orb, ringGeo, lathe, tube, cutout } from '../adventure-decor-kit.js';
import { banks, banner, merlons, roundTower, shield, torch, DRAGON } from '../castle-props.js';
import { crowd } from '../crowd.js';
import { mat4, paint, merge, vcolMat } from '../toon.js';
import { portalExit } from '../../../shared/portals.js';
import { phaseAt } from '../../../shared/courses/stronghold.js';

const STONE = ['#8f8088', '#85767f', '#998b92', '#7b6d77'], DARK = '#6a5d68', CAP = '#b3a5a8', GOLD = '#ffd23f', DEEP = '#e8a81c', RED = '#a8332f', WOOD = '#7a5230', IRON = '#3b3640', CREAM = '#f4e6c8', VINE = '#5f7a3c';
const SCALE = '#b8322f', SCALE2 = '#8f2430', BELLY = '#f0b060', HORN = '#f4e6c8', YOUNG = '#e2622c', YOUNG2 = '#b8441f';
const GEMS = ['#e8344f', '#2f9be8', '#38c172', '#a35be0'];

function ruins(course, fires) {
  const bag = new Bag(), trim = new Bag();
  masonry(bag, course.walls, { colors: STONE, cap: CAP, relief: 0.14 });
  course.walls.forEach((w, i) => {
    merlons(bag, w, STONE, { keep: 0.55, step: 2.8, h: 1.9 });
    // Ivy creeping down from the coping.
    for (let k = 0; k < w.L / 7; k++) { const a = hash(k, i) * w.L, n = 3 + Math.floor(hash(k, i + 4) * 5); for (let j = 0; j < n; j++) bag.soft(orb(0.42 - j * 0.03, 6), tint(VINE, 0.85 + hash(j, k) * 0.35), onWall(w, a + Math.sin(j * 1.7 + k) * 0.5, w.y1 - 0.2 - j * 0.55, -0.05)); }
    if (w.L < 16) return;
    const n = Math.max(1, Math.round(w.L / 22)), floor = w.y1 - w.h;
    for (let k = 0; k < n; k++) {
      const a = ((k + 0.5) / n) * w.L;
      const x = w.x0 + w.dx * a, z = w.z0 + w.dz * a;
      if (!course.portals.some((p) => Math.hypot(p.x - x, p.z - z) < 7)) torch(trim, fires, x, floor + 2.7, z, w.nx, w.nz);
      if (w.h > 5 && k < n - 1) banner(trim, k % 2 ? '#4a3a6a' : RED, GOLD, [onWall(w, a + w.L / n / 2, w.y1 - 0.6)], 3.4);
    }
  });
  banks(bag, course, '#a8332f', '#c9463a', (b, k) => { b.within([0, 0.1, 0, 0, Math.PI, 0, k.cut / 9], (q) => { q.add(cutout(DRAGON, 0.3), GOLD, 0, 0, 0.1, 0, 0, 0, 1.7); }); for (const s of [-1, 1]) b.add(box(4, 0.3, 0.2), GOLD, s * k.cut * 0.42, 1.5, 0.05).add(box(4, 0.3, 0.2), GOLD, s * k.cut * 0.42, -1.5, 0.05); });
  // Broken columns: drums slightly out of line, with a snapped top.
  for (const s of [...solidsOf(course, 'column'), ...solidsOf(course, 'pillar')]) {
    const tall = s.hh * 2, n = Math.round(tall / 1.5);
    bag.soft(rbox(s.r * 2.5, 0.7, s.r * 2.5, 0.15), DARK, s.x, 0.3, s.z);
    for (let k = 0; k < n; k++) bag.soft(cyl(s.r, s.r * 1.03, tall / n - 0.06, 16), STONE[k % 4], s.x + (hash(k, s.z) - 0.5) * 0.16, 0.6 + (k + 0.5) * (tall / n) * 0.95, s.z + (hash(s.z, k) - 0.5) * 0.16);
    bag.add(cyl(0.3, s.r, 0.9, 7), STONE[1], s.x + 0.3, tall + 0.7, s.z, 0.18, 0, 0.12);
  }
  for (const d of byKind(course, 'rubble')) { blocks(bag, d, STONE, 1.6, 1.3); for (let k = 0; k < 9; k++) bag.add(rbox(1.6, 1.3, 1.4, 0.12), STONE[k % 4], onDeck(d, (hash(k, 2) - 0.5) * 2.4, d.hy + hash(k, 3) * 0.6, (hash(k, 5) - 0.5) * d.hz * 1.8, hash(k, 6), hash(k, 7), 0)); }
  // The causeway: snapped timbers and stones hanging over the gaps.
  for (const p of course.pits) {
    const wallSide = p.x0 < -5 ? -13 : 13, edge = wallSide < 0 ? p.x1 : p.x0;
    for (let k = 0; k < 5; k++) { const x = wallSide + (edge - wallSide) * ((k + 0.4) / 5); for (const [z, s] of [[p.z0, 1], [p.z1, -1]]) bag.add(rbox(2.2, 1, 1.6, 0.1), STONE[(k + 1) % 4], x, -0.62 - hash(k, z) * 0.3, z + s * hash(k, z + 1) * 0.5, s * 0.12, hash(k, 9) * 0.3, 0); }
    for (const k of [0.3, 0.7]) bag.soft(rbox(0.7, 0.6, 3.6, 0.1), WOOD, wallSide + (edge - wallSide) * k, -1.3, p.z0 + 1, 0.5).soft(rbox(0.7, 0.6, 2.6, 0.1), WOOD, wallSide + (edge - wallSide) * k, -1.3, p.z1 - 0.8, -0.6);
  }
  // Towers: whole at the gate, broken further in; and the old keep split open between the den and the nest.
  const st = { stone: STONE, dark: DARK, windows: '#ff9d3c' };
  for (const s of [-1, 1]) roundTower(bag, s * 17.5, -1, 108, 4.2, 15, { ...st, roof: '#5a4a72' });
  roundTower(bag, 66, -1, 108, 4, 17, { ...st, roof: '#5a4a72' }); roundTower(bag, -40, -1, 174, 3.6, 10, { ...st, roof: null });
  bag.within([4, 0, 209], (b) => {
    for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2, h = 26 * (0.45 + 0.55 * Math.abs(Math.sin(a / 2 + 0.5))); blocks(b, { x: Math.sin(a) * 13, y: h / 2 - 2, z: Math.cos(a) * 13, yaw: a, hx: 3.1, hy: h / 2 + 2, hz: 1.3 }, STONE, 2.2, 1.5); if (k % 3 === 0) b.add(box(1.4, 3, 2.9), '#ff9d3c', Math.sin(a) * 13, 6, Math.cos(a) * 13, 0, a, 0); }
    for (let k = 0; k < 12; k++) b.add(rbox(2.4, 1.8, 2, 0.12), STONE[k % 4], (hash(k, 1) - 0.5) * 34, 0.3, (hash(k, 2) - 0.5) * 34, hash(k, 3), hash(k, 4), 0);
  });
  // The dragon's arms over the way in.
  bag.soft(rbox(27, 2.2, 1.6, 0.2), DARK, 0, 12.6, 109.5);
  shield(trim, '#2b2230', DRAGON, GOLD, [0, 12.8, 108.4], 1.8);
  const g = new THREE.Group();
  g.add(bag.mesh(), trim.mesh(0.04));
  return g;
}

/** A dragon's head about 5 long, facing +z from the origin at the back of its skull. */
function head(b, c, c2, { open = 0, asleep = false } = {}) {
  b.soft(orb(1.35, 14), c, 0, 0, 0, 0, 0, 0, 1, 0.9, 1.15).soft(rbox(1.9, 1.1, 2.9, 0.5), c, 0, -0.05, 2.1).soft(orb(0.95, 12), c, 0, 0.02, 3.4, 0, 0, 0, 1, 0.62, 0.8);
  b.within([0, -0.6, 0.4, open], (j) => { j.soft(rbox(1.7, 0.5, 3.4, 0.24), c2, 0, -0.1, 1.7); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) j.soft(cone(0.13, 0.45, 6), HORN, s * 0.68, 0.32, 1.2 + k * 0.6); });
  for (const s of [-1, 1]) {
    b.soft(tube([[s * 0.7, 0.8, -0.5], [s * 1.1, 1.7, -1.6], [s * 0.95, 2.1, -2.9]], 0.26, 7), HORN).soft(orb(0.18, 7), '#2b1a1a', s * 0.42, 0.42, 3.95).soft(rbox(0.5, 0.35, 1.3, 0.15), c2, s * 0.85, 0.85, 0.9);
    if (asleep) b.soft(tube([[s * 1.18, 0.35, 0.5], [s * 1.25, 0.2, 0.95], [s * 1.12, 0.35, 1.4]], 0.09, 6), '#2b1a1a');
    else b.soft(orb(0.42, 10), '#ffe66b', s * 0.98, 0.42, 1).soft(orb(0.2, 8), '#2b1a1a', s * 1.2, 0.42, 1.18, 0, 0, 0, 0.6, 1.5, 0.6);
    b.add(cutout([[0, 0], [1.6, 0.6], [1.1, 0], [1.5, -0.6]], 0.12, 0.03), c2, s * 1.1, 0, -0.4, 0, s > 0 ? 0.6 : Math.PI - 0.6, 0);
    for (let k = 0; k < 4; k++) b.soft(cone(0.13, 0.45, 6), HORN, s * 0.68, -0.6, 1.7 + k * 0.6, Math.PI);
  }
  for (let k = 0; k < 4; k++) b.soft(cone(0.24, 0.8, 6), HORN, 0, 1.25 - k * 0.18, -0.6 + k * 0.75, -0.3);
}
/** A folded or spread wing from a shoulder at the origin, reaching out along +x and up. */
function wing(b, span, c, skin) {
  const tips = [[span, span * 0.62], [span * 0.98, span * 0.1], [span * 0.7, -span * 0.16], [span * 0.36, -span * 0.2]], elbow = [span * 0.46, span * 0.58];
  const web = [[0, 0], elbow, tips[0]];
  for (let k = 1; k < tips.length; k++) { const [ax, ay] = tips[k - 1], [bx, by] = tips[k]; web.push([(ax + bx) / 2 * 0.86, (ay + by) / 2 * 0.86 + span * 0.05], tips[k]); }
  b.add(cutout(web, 0.12, 0), skin, 0, 0, 0);
  b.soft(tube([[0, 0, 0], [elbow[0], elbow[1], 0]], 0.36, 7, 4), c).soft(cone(0.24, 0.9, 6), HORN, elbow[0], elbow[1] + 0.5, 0);
  for (const [x, y] of tips) b.soft(tube([[...elbow, 0], [(elbow[0] + x) / 2 + span * 0.04, (elbow[1] + y) / 2 + span * 0.05, 0], [x, y, 0]], 0.17, 6, 6), c);
}

function sleeper(course) {
  // Curled nose to flank round the back of the den. Her body rises and falls as she breathes.
  const D = course.dragon, body = new Bag(), rest = new Bag();
  body.soft(orb(8, 22), SCALE, 0, 2.6, 0, 0, 0.3, 0, 1.1, 0.72, 0.92).soft(orb(5.2, 18), SCALE, 11.5, 1.8, 0.4, 0, 0, 0, 1.15, 0.75, 0.9);
  for (let k = 0; k < 13; k++) { const u = k / 12, x = -7 + u * 21; body.soft(cone(0.62 - Math.abs(u - 0.35) * 0.4, 2.1 - Math.abs(u - 0.35) * 1.4, 6), HORN, x, Math.max(5.4, 8.7 - Math.abs(x + 0.5) * 0.32) - (x > 9 ? 0.3 : 0), Math.sin(u * 3) * 0.5, 0, 0, -0.35); }
  for (let k = 0; k < 40; k++) { const a = hash(k, 1) * 6.28, e = 0.3 + hash(k, 2) * 0.8; body.soft(orb(0.62, 6), SCALE2, Math.cos(a) * Math.cos(e) * 8.75, 2.6 + Math.sin(e) * 5.75, Math.sin(a) * Math.cos(e) * 7.35, 0, a, 0, 1.2, 0.35, 1.2); }
  body.within([-1.5, 6.6, -4.4, -0.95, 0.25, -0.35], (b) => wing(b, 11, SCALE2, '#e07a4a'));
  // Neck, laid round the front, with the head resting on a heap of coins.
  rest.soft(tube([[-7, 3.4, -1.5], [-10.5, 3.2, -5], [-9, 2.3, -9.4], [-4.6, 1.8, -10.8]], 1.65, 12, 20), SCALE);
  for (let k = 0; k < 7; k++) { const u = k / 6, a = -0.4 - u * 2.1; rest.soft(cone(0.4, 1.2, 6), HORN, -7 - Math.sin(-a) * 3.4 + u * 2.4, 5 - u * 1.4, -1.5 - u * 9.2, 0, 0, 0.2); }
  rest.within([-3.8, 1.75, -10.9, 0.05, Math.PI / 2 + 0.12, 0, 1.15], (b) => head(b, SCALE, SCALE2, { asleep: true }));
  for (const [x, z, r] of [[-5.4, -7, 0.4], [6, -6.6, -0.3]]) { rest.soft(orb(2, 12), SCALE, x, 1.3, z, 0, r, 0, 0.9, 0.8, 1.3); for (let k = -1; k <= 1; k++) rest.soft(orb(0.62, 8), SCALE2, x + k * 0.9, 0.55, z - 2.1).soft(cone(0.26, 1, 6), HORN, x + k * 0.9, 0.5, z - 2.9, -Math.PI / 2); }
  const g = new THREE.Group(), m = body.mesh(0.07);
  g.add(m, rest.mesh(0.07));
  g.position.set(D.x, 0, D.z);
  // Little puffs of smoke from her nose.
  const puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshBasicMaterial({ color: '#d9c6c2', transparent: true, opacity: 0.55, depthWrite: false }), 8);
  puffs.frustumCulled = false; g.add(puffs);
  return {
    group: g,
    update(t) {
      const k = Math.sin(t * 1.3); m.scale.set(1 + k * 0.008, 1 + k * 0.025, 1 + k * 0.012);
      for (let i = 0; i < 8; i++) { const u = (t * 0.28 + i / 8) % 1; puffs.setMatrixAt(i, mat4(1.4 + u * 1.6 + Math.sin(i * 2 + u * 5) * 0.4, 2.3 + u * 6, -11.4 - u, 0, 0, 0, (0.4 + u * 1.5) * Math.min(1, (1 - u) * 3))); }
      puffs.instanceMatrix.needsUpdate = true;
    },
  };
}

/** The youngster perched on the end wall. Its head rears back to breathe in, then comes down with the fire. */
function youngster(course) {
  const F = course.fire, g = new THREE.Group(), body = new Bag(), skull = new Bag();
  const at = new THREE.Vector3(F.x, 7, 274.5);
  body.soft(orb(3.1, 16), YOUNG, 0, 2.6, 1.6, 0.35, 0, 0, 1, 1.15, 1.25).soft(orb(2.4, 14), BELLY, 0, 2.3, 0.1, 0.3, 0, 0, 0.8, 1.05, 0.9);
  for (const s of [-1, 1]) { body.soft(orb(1.35, 10), YOUNG, s * 2.3, 1.2, 0.6, 0, 0, 0, 0.8, 1.1, 1.2); for (let k = -1; k <= 1; k++) body.soft(cone(0.24, 0.9, 6), HORN, s * 2.3 + k * 0.6, -0.3, -1.1, Math.PI * 0.75); body.within([s * 1.8, 4.2, 2, 0.15, s > 0 ? 0.3 : Math.PI - 0.3, 0], (b) => wing(b, 9.5, YOUNG2, '#ffb066')); }
  body.soft(tube([[0, 2, 4], [2.5, 0.6, 6.5], [6, 1.5, 6], [8, 3.4, 4.6]], 0.7, 8), YOUNG).soft(cone(0.9, 1.8, 4), YOUNG2, 8.6, 4.3, 4.2, 0, 0, -0.6);
  body.soft(tube([[0, 3.6, 0.6], [0, 5.8, -0.6], [0, 6.6, -2.4]], 1.15, 11, 12), YOUNG);
  for (let k = 0; k < 5; k++) body.soft(cone(0.34, 1, 6), HORN, 0, 5 + k * 0.42, 1.3 - k * 0.7, 0.7);
  head(skull, YOUNG, YOUNG2, { open: 0.55 });
  const h = new THREE.Group(), hm = skull.mesh(0.05); h.add(hm); h.position.set(0, 6.6, -2.2);
  g.add(body.mesh(0.06), h); g.position.copy(at);
  // Fire: a stream of tumbling flames from the jaws down to the floor and along the hall. A deep glow lies under it.
  const n = 150, fire = new THREE.InstancedMesh(merge([paint(new THREE.IcosahedronGeometry(1, 0), '#ff7a1f'), paint(new THREE.IcosahedronGeometry(0.66, 0), '#ffe27a', mat4(0, 0.35, -0.45))]), new THREE.MeshBasicMaterial({ vertexColors: true }), n);
  fire.frustumCulled = false;
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(F.half * 2, F.z1 - F.z0), new THREE.MeshBasicMaterial({ color: '#ff6a1f', transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  glow.rotation.x = -Math.PI / 2; glow.position.set(F.x, 0.09, (F.z0 + F.z1) / 2);
  const outer = new THREE.Group(); outer.add(g, fire, glow);
  const mouth = [F.x, 11.5, 266.5], land = 226;
  return {
    group: outer,
    update(t, tick) {
      const u = phaseAt(tick, F.period), on = u > F.from && u < F.to, ready = u > F.from - 0.16 && u <= F.from;
      // Rearing back is the warning.
      const rear = ready ? (u - F.from + 0.16) / 0.16 : 0;
      h.rotation.set(0.62 - rear * 0.95, Math.PI + (on || ready ? 0 : Math.sin(t * 0.8) * 0.35), 0);
      h.position.z = -2.2 + rear * 1.4;
      fire.visible = on; glow.visible = on || ready; glow.material.opacity = on ? 0.42 + Math.sin(t * 30) * 0.08 : 0.16;
      if (!on) return;
      const age = (u - F.from) * F.period;
      for (let i = 0; i < n; i++) {
        const k = (t * 1.25 + hash(i, 1)) % 1, total = mouth[2] - F.z0, d = k * total, z = mouth[2] - d, spread = Math.min(1, d / 40);
        const y = z > land ? mouth[1] + (1.4 - mouth[1]) * ((mouth[2] - z) / (mouth[2] - land)) : 1.2 + hash(i, 3) * 2;
        const s = d / total < age * 1.6 ? (0.5 + spread * 1.5) * (0.7 + hash(i, 4) * 0.6) * (1 - Math.max(0, k - 0.88) * 7) : 0;
        fire.setMatrixAt(i, mat4(F.x + (hash(i, 2) - 0.5) * 2 * (F.half - 1) * spread, y, z, t * 6 + i, i, t * 4, s));
      }
      fire.instanceMatrix.needsUpdate = true;
    },
  };
}

function chests(course) {
  const g = new THREE.Group(), bag = new Bag();
  const list = course.portals.map((p) => {
    // The whole front of each chest is the way in: you roll into it under the open lid.
    bag.within([p.x - 0.9, 0, p.z, 0, -Math.PI / 2, 0], (b) => {
      b.add(box(6.6, 4, 0.2), '#1d120c', 0, 2, 0.4);
      for (const s of [-1, 1]) b.soft(rbox(0.9, 4.2, 3.6, 0.15), WOOD, s * 3.5, 2, 1.2).soft(rbox(1.05, 4.3, 0.6, 0.12), GOLD, s * 3.5, 2.05, -0.5);
      for (let k = 0; k < 7; k++) { const a = (k / 6) * Math.PI; b.soft(rbox(7.9, 1.5, 0.45, 0.12), tint(WOOD, 0.9 + (k % 2) * 0.16), 0, 5.6 + Math.sin(a) * 1.9, 2 - Math.cos(a) * 1.9, a - Math.PI / 2 + Math.PI / 2, 0, 0); }
      for (const s of [-1, 0, 1]) b.soft(ringGeo(2.1, 0.26, Math.PI, 14), GOLD, s * 3.4, 5.5, 2, 0, Math.PI / 2, 0);
      b.soft(rbox(8, 0.6, 0.6, 0.12), GOLD, 0, 5.1, -0.1);
      for (let k = 0; k < 16; k++) b.soft(cyl(0.5, 0.5, 0.18, 10), k % 4 ? GOLD : DEEP, (k < 8 ? -1 : 1) * (4.6 + hash(k, 1) * 1.6), 0.15 + hash(k, 2) * 0.5, -0.6 + hash(k, 3) * 2.4, hash(k, 4), 0, hash(k, 5));
    });
    // Teeth, a tongue and two eyes: only out while this one is the mimic.
    const bite = new Bag();
    for (let k = 0; k < 7; k++) bite.soft(cone(0.4, 1.3, 6), HORN, -2.7 + k * 0.9, 4.45, -0.2, Math.PI).soft(cone(0.34, 0.9, 6), HORN, -2.7 + k * 0.9, 0.42, 0.1);
    for (const s of [-1, 1]) bite.soft(orb(0.95, 14), '#fff7d0', s * 1.7, 6.4, -0.3).soft(orb(0.45, 10), '#c81f1f', s * 1.6, 6.35, -1.06).soft(rbox(2, 0.45, 0.8, 0.15), '#5a3a22', s * 1.7, 7.15, -0.6, 0, 0, s * 0.35);
    bite.soft(tube([[0, 0.5, 0.4], [0.3, 0.6, -1.2], [-0.4, 0.2, -2.6]], 0.6, 9), '#e8506a');
    const mean = bite.mesh(0.05);
    mean.position.set(p.x - 0.9, 0, p.z); mean.rotation.y = -Math.PI / 2;
    // The honest one shines from inside.
    const shine = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.8), new THREE.MeshBasicMaterial({ color: '#ffcf4a', transparent: true, opacity: 0.85 }));
    shine.position.set(p.x - 1.05, 2, p.z); shine.rotation.y = Math.PI / 2;
    g.add(mean, shine);
    return { p, mean, shine };
  });
  g.add(bag.mesh(0.05));
  return { group: g, update(t, tick) { for (const { p, mean, shine } of list) { const bad = !!portalExit(p, tick).speed; mean.visible = bad; shine.visible = !bad; mean.position.y = Math.abs(Math.sin(t * 7)) * 0.18; shine.material.opacity = 0.7 + Math.sin(t * 5) * 0.2; } } };
}

function hoard(course) {
  const bag = new Bag();
  const gem = (x, y, z, r, c) => bag.add(lathe([[0, -r], [r, 0], [r * 0.6, r * 0.55], [0, r * 0.55]], 7), c, x, y, z, 0.3, x, 0.2);
  // Drifts: low heaps that only slow a ball, so nothing on them stands above a hand's breadth.
  course.drifts.forEach((r, i) => { const w = r.x1 - r.x0, d = r.z1 - r.z0; for (let k = 0; k < w * d * 0.55; k++) bag.soft(cyl(0.5, 0.5, 0.14, 9), k % 5 ? GOLD : DEEP, r.x0 + 0.5 + hash(k, i) * (w - 1), 0.12 + hash(k, i + 3) * 0.16, r.z0 + 0.5 + hash(k, i + 6) * (d - 1), (hash(k, 7) - 0.5) * 0.7, 0, (hash(k, 8) - 0.5) * 0.7); });
  // Heaps outside play: on the crag, behind the walls and in the corners.
  for (const [x, z, r, h, s] of [[-62, 262, 5, 5, 11], [-33, 291, 8, 5, 12], [-3, 243, 4, 3, 13], [-60, 236, 4, 3.4, 14], [66, 250, 3, 3, 15], [20, 277, 5, 4, 16]]) { const y = course.heightAt(x, z); bag.soft(orb(r, 14), DEEP, x, y - 0.3, z, 0, 0, 0, 1, h / r, 1); for (let i = 0; i < 60; i++) { const a = hash(i, s) * 6.28, e = hash(i, s + 1) * 1.5; bag.soft(cyl(0.5, 0.5, 0.16, 9), GOLD, x + Math.cos(a) * Math.cos(e) * r, y - 0.2 + Math.sin(e) * h, z + Math.sin(a) * Math.cos(e) * r, hash(i, 3), a, hash(i, 4)); } for (let i = 0; i < 4; i++) gem(x + Math.sin(i * 2) * r * 0.7, y + h * 0.75, z - r * 0.55 + i * 0.3, 0.7, GEMS[(i + s) % 4]); }
  // Goblets that knock a ball away.
  course.goblets.forEach((p, i) => { bag.soft(lathe([[0, 0], [1.6, 0], [1.6, 0.3], [0.5, 0.8], [0.45, 1.7], [1.2, 2.3], [1.75, 3.3], [1.8, 5], [1.55, 5], [1.45, 3.6], [0, 2.7]], 22), GOLD, p.x, 0, p.z).soft(ringGeo(1.8, 0.14), DEEP, p.x, 4.9, p.z, Math.PI / 2); for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.28; bag.soft(orb(0.34, 8), GEMS[(k + i) % 4], p.x + Math.sin(a) * 1.75, 3.8, p.z + Math.cos(a) * 1.75); } });
  // The nest: woven branches round the ring of eggs. It lies flat under the gaps.
  const ny = course.nest.y;
  course.eggs.forEach((e, i) => {
    const c = ['#7fc8b0', '#e8b0c8', '#a9c0f0', '#f0d090', '#c5a0e8', '#9fd888', '#f0a088'][i];
    bag.soft(lathe([[0, 0], [0.9, 0.2], [1.5, 1.1], [1.55, 1.9], [1.1, 3.1], [0.5, 3.7], [0, 3.85]], 18), c, e.x, ny - 0.25, e.z);
    for (let k = 0; k < 9; k++) { const a = hash(k, i) * 6.28, y = 0.8 + hash(k, i + 2) * 2, r = 1.56 - Math.abs(y - 1.7) * 0.28; bag.soft(orb(0.26, 6), tint(c, 0.72), e.x + Math.sin(a) * r, ny - 0.25 + y, e.z + Math.cos(a) * r, 0, a, 0, 1, 1, 0.4); }
    for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.28 + i; bag.soft(cyl(0.13, 0.16, 2.6, 5), tint(WOOD, 0.8 + hash(k, i) * 0.5), e.x + Math.sin(a) * 1.4, ny + 0.05 + hash(k, 3) * 0.4, e.z + Math.cos(a) * 1.4, 0.2, a + Math.PI / 2, Math.PI / 2); }
  });
  // A few swords, shields and a crown stuck in the heaps.
  for (const [x, z, y, r] of [[-33, 290, 4.6, 0.2], [-61, 260, 4.4, -0.3], [21, 276, 3.4, 0.25]]) bag.within([x, y + course.heightAt(x, z), z, 0, 0.4, r], (b) => b.soft(rbox(0.5, 4.6, 0.16, 0.05), '#dfe4ee', 0, 1.2, 0).soft(rbox(2, 0.4, 0.5, 0.1), DEEP, 0, 3.5, 0).soft(cyl(0.2, 0.2, 1.2, 8), RED, 0, 4.2, 0).soft(orb(0.34, 8), GOLD, 0, 4.95, 0));
  return bag.mesh(0.035);
}

export default function build(course) {
  const group = new THREE.Group(), fires = [];
  group.add(skirt(course, ['#7a7050', '#75625e', '#5d4c50', '#453842'], 34, 0.16), ruins(course, fires));
  for (const r of course.drifts) group.add(patch(r, 0, DEEP, 2.6, 0.7));
  const mum = sleeper(course), kid = youngster(course), box2 = chests(course);
  group.add(mum.group, kid.group, box2.group, hoard(course));
  const fire = flames(fires); group.add(fire.mesh);
  // Braziers at the way in, a warning sign of old armour, and knights who thought better of it.
  const bits = new Bag();
  for (const s of [-1, 1]) bits.soft(lathe([[0.9, 0], [0.4, 0.4], [0.35, 2.4], [1.2, 3.1], [1.3, 3.7], [1, 3.6]], 14), IRON, s * 16.6, -0.2, 62);
  group.add(bits.mesh(0.04));
  const people = crowd([{ id: 'knight', x: 15.8, y: 4.8, z: 24, ry: -1.8 }, { id: 'knight-sword', x: -15.8, y: 4.8, z: 40, ry: 1.3 }, { id: 'explorer', x: 15.8, y: 4.8, z: 50, ry: -1.4, hop: 0.5 }]);
  group.add(people.group);
  // Another dragon wheeling far off against the sunset.
  const far = new Bag();
  far.soft(orb(2, 10), '#5a2f4a', 0, 0, 0, 0, 0, 0, 0.7, 0.7, 2).soft(tube([[0, 0.4, 3], [0, 1.4, 5], [0, 1.2, 7]], 0.6, 7), '#5a2f4a').soft(tube([[0, 0, -3], [0, -0.4, -7], [0, 0.6, -10]], 0.45, 6), '#5a2f4a');
  const flyer = new THREE.Group(), wings = [-1, 1].map((s) => { const w = new Bag(); w.within([0, 0, 0, Math.PI / 2, s > 0 ? 0 : Math.PI, 0], (b) => wing(b, 13, '#5a2f4a', '#7a3f58')); const m = w.mesh(); flyer.add(m); return { m, s }; });
  flyer.add(far.mesh()); group.add(flyer);
  const pose = drawMovers(course, group, {
    tail(m) {
      const b = new Bag(), L = course.dragon.tail.len, n = 15;
      for (let i = 0; i < n; i++) { const u = i / (n - 1), r = 1.9 - u * 1.15, x = Math.sin(u * 5) * 0.35; b.soft(orb(r * 1.12, 12), i % 2 ? SCALE : '#c43c36', x, r - m.y - 0.1, u * (L - 1.5), 0, 0, 0, 1, 1, 1.35); if (i < n - 1) b.soft(cone(0.36 - u * 0.12, 1.3 - u * 0.5, 6), HORN, x, r * 2.05 - m.y + 0.3, u * (L - 1.5), -0.35); }
      b.add(cutout([[0, -1.6], [2.2, -0.4], [0, 3], [-2.2, -0.4]], 0.7, 0.1), SCALE2, 0, 1 - m.y, L - 0.6, Math.PI / 2);
      return b.mesh(0.06);
    },
  });
  return {
    group,
    update(time, tick) {
      const t = tick ?? time * 60;
      pose(time, tick); fire.update(time); people.update(time); mum.update(time); kid.update(time, t); box2.update(time, t);
      const a = time * 0.12; flyer.position.set(20 + Math.sin(a) * 190, 62 + Math.sin(time * 0.4) * 6, 170 + Math.cos(a) * 190); flyer.rotation.set(0, a + Math.PI / 2, -0.25);
      for (const { m, s } of wings) m.rotation.z = s * (0.15 + Math.sin(time * 2.6) * 0.5);
    },
  };
}
