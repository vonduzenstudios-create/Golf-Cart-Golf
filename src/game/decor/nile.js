// Nile Crossing scenery: the river and its canals, the ferry, hippos, crocodiles, the water wheel, the fields and village on
// the banks and the kiosk on the island. Colliders live in shared/courses/nile.js; this only draws.
import * as THREE from 'three';
import { build, banks, pipes, walls, slab, merge, mat4, drawMovers, hash, liquid, many, chevrons } from '../puzzle-kit.js';
import { C, STONE, friezeWall, lotusColumn, jar, papyrus, felucca, crocodile, hippo, ibis, mudHouse, colossus, obelisk, crate, horizon } from '../egypt-kit.js';
import { crowd } from '../crowd.js';

const MUD = ['#c58f56', '#b88149', '#d09c63'], WATER = '#2f9fc9', FLECK = '#c9f1f5';

function river(course) {
  const group = new THREE.Group(), R = course.river, I = course.island, moving = [];
  const add = (r, y, o) => { const l = liquid(r, y, o); group.add(l.group); moving.push(l); };
  // The river runs from horizon to horizon; the flecks only drift where they can be seen.
  const far = new THREE.Mesh(new THREE.PlaneGeometry(1800, R.z1 - R.z0 + 5), new THREE.MeshToonMaterial({ color: WATER }));
  far.rotation.x = -Math.PI / 2; far.position.set(40, R.y - 0.03, (R.z0 + R.z1) / 2); far.receiveShadow = true;
  const lagoon = new THREE.Mesh(new THREE.CircleGeometry(I.r + 17, 48), new THREE.MeshToonMaterial({ color: WATER }));
  lagoon.rotation.x = -Math.PI / 2; lagoon.position.set(I.x, R.y - 0.05, I.z); lagoon.receiveShadow = true;
  group.add(far, lagoon);
  add({ x0: -70, x1: 200, z0: R.z0 - 1, z1: R.z1 + 1 }, R.y, { color: WATER, fleck: FLECK, flow: [-7, 0], n: 90 });
  // The canals, the hippo pool and the ford are a skin of water over the lane.
  const thin = { color: '#4db7da', fleck: '#e9fbff', opacity: 0.6 }, k = course.canal;
  add({ x0: -11, x1: -4.2, z0: k.z0, z1: k.z1 }, 0.1, { ...thin, flow: [0, 13], n: 26 });
  add({ x0: -3.2, x1: 3.2, z0: k.z0, z1: k.z1 }, 0.1, { ...thin, flow: [0, -4], n: 16 });
  add({ x0: 4.2, x1: 11, z0: k.z0, z1: k.z1 }, 0.1, { ...thin, flow: [0, 0.4], n: 8 });
  add(course.pool, 0.1, { ...thin, color: '#58b6b0', flow: [-0.6, 0.4], n: 26 });
  add({ x0: course.ford.x0, x1: course.ford.x1, z0: course.ford.z0 - 1, z1: course.ford.z1 + 1 }, -0.3, { ...thin, flow: [-9, 0], n: 34 });
  return { group, update: (t) => moving.forEach((m) => m.update(t)) };
}

function lanes(course) {
  const group = new THREE.Group();
  group.add(walls(course, ['lanewall'], friezeWall({ body: '#d9b07a', foot: MUD[1], cap: '#efdcb4', band: C.teal, dots: [C.cream, C.gold, C.cream] })));
  group.add(banks(course, { body: C.blue, stripe: C.gold }));
  group.add(walls(course, ['mudwall'], merge([slab(-1, 1, 1, MUD[0]), slab(-1, -0.5, 1.2, MUD[1]), slab(0.2, 0.34, 1.12, MUD[2]), slab(0.88, 1.05, 1.25, '#dcb27c')])));
  group.add(walls(course, ['plinth'], merge([slab(-1, 1, 1, STONE[2]), slab(0.8, 1.08, 1.3, C.gold), slab(-1, -0.7, 1.3, STONE[3])])));
  const g = course.gate, W = course.wheel, z = course.canal.z1;
  group.add(build((k) => {
    // The sluice gate's frame, with its winding wheel.
    for (const s of [-1, 1]) k.round(g.x + s * 3.95, 3.6, g.z, 0.9, 7.2, 1.3, 0.15, STONE[1]).round(g.x + s * 3.95, 7.3, g.z, 1.2, 0.4, 1.6, 0.1, C.gold);
    k.round(g.x, 8, g.z, 9.2, 0.9, 1.2, 0.2, C.wood).cyl(g.x, 8.9, g.z, 0.2, 0.2, 7, C.wood, 8, 0, 0, Math.PI / 2).torus(g.x + 2.6, 8.9, g.z, 1, 0.14, C.red, 0, Math.PI / 2);
    for (let i = 0; i < 4; i++) k.box(g.x + 2.6, 8.9, g.z, 0.16, 2.6, 0.16, C.red, (i * Math.PI) / 4);
    // The culvert's bank, and stone piers either side of its mouth.
    k.box(g.x, 2.2, z + 0.7, 8.4, 5, 2, STONE[1]).box(g.x, 4.9, z + 0.7, 8.8, 0.5, 2.4, C.gold);
    for (const [a, b] of [[14, 114]]) k.box(a - 3.4, 0.05, b, 0.5, 0.1, 6, C.gold);
    // Causeways: dressed blocks along each edge, over their footings.
    for (const c of [course.causeway, ...course.fords]) for (const s of [0, 1]) for (let i = 0; i < 7; i++) k.round((s ? c.x1 - 0.1 : c.x0 + 0.1), -0.75, course.river.z0 + 1 + i * 2, 1.3, 1.4, 1.85, 0.2, STONE[Math.floor(hash(i, c.x0 + s) * 4)]);
    // Mud banks where the crocodiles lie.
    for (const m of course.movers.filter((q) => q.id === 'croc')) k.ball(m.x + m.side * 1.2, -1.6, m.z, 4.6, '#b98f58', 0.34, 0.95);
    // Landing posts for the ferry.
    for (const x of [-11, -2.2]) for (const q of [course.river.z0 - 0.6, course.river.z1 + 0.6]) k.cyl(x, 0.6, q, 0.3, 0.36, 3, C.wood, 8).torus(x, 1.5, q, 0.36, 0.12, C.rope).ball(x, 2.2, q, 0.36, C.red, 0.7);
    // Towers that carry the wheel, and its trough.
    for (const s of [-1, 1]) { const x = s < 0 ? 77 : 87; k.box(x, 2.6, W.z, 0.8, 5.4, 2.6, MUD[0]).box(x, 5.4, W.z, 1.2, 0.5, 3, STONE[2]); }
    k.cyl(W.x, 4.9, W.z, 0.32, 0.32, 10.6, C.wood, 10, 0, 0, Math.PI / 2);
  }));
  group.add(many(course.jars.map(([x, y], i) => [x, 0, y, i]), (k) => jar(k, { h: 3, r: 1.35 })));
  group.add(many(course.reeds.map(([x, y], i) => [x, 0, y, i]), (k) => {
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; k.cyl(Math.cos(a) * 0.72, 1.5, Math.sin(a) * 0.72, 0.34, 0.34, 3, i % 2 ? C.reed : '#bcc25e', 7).ball(Math.cos(a) * 0.72, 3, Math.sin(a) * 0.72, 0.36, '#d6d982', 0.6); }
    for (const y of [0.6, 1.5, 2.4]) k.torus(0, y, 0, 1.06, 0.12, C.red);
  }));
  // The kiosk: a ring of columns under an open stone crown.
  group.add(many(course.columns.map(([x, y]) => [x, 0, y]), (k) => lotusColumn(k, 9.6, 0.95)));
  group.add(build((k) => {
    const n = course.columns.length;
    for (let i = 0; i < n; i++) {
      const a = ((i + 1) / n) * Math.PI * 2, L = 2 * 11 * Math.sin(Math.PI / n) + 1.4, x = course.hole.x + Math.cos(a) * 10.3, q = course.hole.z + Math.sin(a) * 10.3;
      if (i === 5) continue; // open towards the ford, so the flag shows
      k.within(mat4(x, 10, q, 0, -a + Math.PI / 2, 0), () => { k.box(0, 0, 0, L, 1.2, 1.7, STONE[2]).box(0, 0.85, 0, L + 0.3, 0.5, 2.1, C.gold); for (let j = -3; j <= 3; j++) for (const s of [-1, 1]) k.box(j * 1.1, 0, s * 0.88, 0.5, 0.7, 0.1, [C.blue, C.red, C.teal][(j + 3) % 3]); });
    }
  }));
  return group;
}

function banksOfTheNile(course) {
  const group = new THREE.Group(), at = (x, z) => course.heightAt(x, z);
  const on = (k, x, z, yaw, s, fn, y = 0) => k.within(mat4(x, at(x, z) + y, z, 0, yaw, 0, s), () => fn(k));
  group.add(build((k) => {
    // The village inside the bend of the course, and the harbour office with its statues.
    [[26, 60, 0.2], [37, 52, -0.4], [48, 63, 0.6], [30, 40, 0.1], [44, 38, -0.2], [57, 48, 0.3], [112, 62, -0.3], [104, 50, 0.2], [115, 47, 0.5]].forEach(([x, z, r], i) => on(k, x, z, r, 1, () => mudHouse(k, 6.5 + (i % 3), 6, 3.8 + (i % 2) * 0.8, i), -0.4));
    for (const s of [-1, 1]) { on(k, s * 18, 8, -s * 2.4, 0.95, () => colossus(k), -0.4); on(k, 142 + s * 17, 80, 0, 0.8, () => obelisk(k, 13), -0.6); }
    [[20, 48, 1.4], [22, 50, 1.1], [40, 60, 1.5], [96, 36, 1.5], [99, 37.5, 1.2], [128, 38, 1.4]].forEach(([x, z, s]) => on(k, x, z, x, 1, () => crate(k, s)));
    [[33, 57, 0.6], [34.5, 58, 0.45], [52, 42, 0.6], [126, 40, 0.6], [108, 56, 0.5], [-16, 30, 0.6], [-17.5, 32, 0.45]].forEach(([x, z, s], i) => on(k, x, z, 0, s, () => jar(k, { band: i % 2 ? C.teal : C.blue })));
    // A shaduf at each end of the canals.
    for (const [x, z, r] of [[-17, 60, 1.6], [18, 34, -1.6]]) on(k, x, z, r, 1, () => {
      for (const s of [-1, 1]) k.rod([s * 0.8, 0, 0], [s * 0.35, 4, 0], 0.2, C.wood);
      k.rod([0, 2.4, -4], [0, 5.6, 5], 0.16, C.wood).ball(0, 2.2, -4.2, 0.85, MUD[1]).rod([0, 5.5, 4.9], [0, 1.6, 5], 0.05, C.rope).lathe(0, 0.9, 5, [[0.3, 0], [0.55, 0.8], [0.45, 0.8], [0, 0.2]], C.plank, 10);
    });
  }));
  // Rows of crops on the black soil by the water.
  const rows = [];
  for (const [x0, x1, z0, z1] of [[20, 62, 70, 80], [98, 124, 68, 79], [-50, -20, 68, 79], [-52, -20, 104, 122], [24, 60, 130, 146]]) {
    for (let x = x0; x < x1; x += 3) for (let z = z0; z < z1; z += 1.9) if (course.out(x, z) > 4) rows.push([x, at(x, z), z, x * z, 0.75 + hash(x, z) * 0.4]);
  }
  group.add(many(rows, (k) => { for (let i = 0; i < 3; i++) k.cyl(Math.cos(i * 2.1) * 0.2, 0.7, Math.sin(i * 2.1) * 0.2, 0.02, 0.16, 1.5, i ? '#8fbf3f' : '#d9c451', 4, Math.sin(i * 2) * 0.25, 0, Math.cos(i * 2) * 0.25); }, { shadow: false }));
  const reeds = [];
  for (let x = -54; x < 128; x += 3.4) for (const z of [course.river.z0, course.river.z1]) { const p = x + hash(x, z) * 2.4, q = z + (z < 90 ? -1 : 1) * (0.4 + hash(z, x) * 1.8); if (course.out(p, q) > 3 && hash(x * 3, z) > 0.25) reeds.push([p, Math.max(-1.6, at(p, q) - 0.2), q, x, 0.7 + hash(x, 7) * 0.5]); }
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.28, r = course.island.r + 3.6 + hash(i, 4) * 1.6, x = course.island.x + Math.cos(a) * r, z = course.island.z + Math.sin(a) * r; if (course.out(x, z) > 2.4) reeds.push([x, -1.6, z, i, 0.8 + hash(i, 5) * 0.4]); }
  group.add(many(reeds, (k) => papyrus(k)));
  group.add(many([[-14.5, 0, 74, 1, 1], [17, 0, 101, 2, 1], [66, 0, 80, 4, 1], [99, 0, 101, 5, 1.1], [127, 0, 105, 1, 1], [160, 0, 104, 3, 1], [156, 0, 137, 4, 1]].map(([x, , z, r, s]) => [x, Math.max(-1.4, at(x, z)), z, r, s]), (k) => ibis(k)));
  group.add(horizon(-2, '#ecd19a', [[-260, 330, 90, 118], [-120, 420, 62, 80], [-400, 250, 50, 62], [380, 300, 70, 88], [330, -260, 60, 70]]));
  return group;
}

export default function nile(course) {
  const group = new THREE.Group(), water = river(course);
  group.add(water.group, lanes(course), banksOfTheNile(course));
  const pipe = pipes(course, { lip: C.gold });
  const arrows = [chevrons(course, { x0: -10.4, x1: -4.8, z0: 28, z1: 64 }, { z: 1 }, ['#8fd6ea', '#ffffff'], 6), chevrons(course, { x0: -3, x1: 3, z0: 32, z1: 60 }, { z: -1 }, ['#8fd6ea', '#ffffff'], 7)];
  group.add(pipe.group, ...arrows.map((a) => a.group));
  const boats = [['#fbf5e6', C.red, 9, 0], ['#ffdf9a', C.blue, 6.5, 0.45], ['#f7e3d0', C.teal, 8, 0.75]].map(([sail, trim, v, p], i) => { const m = build((k) => felucca(k, sail, trim)); group.add(m); return { m, v, p, z: i === 1 ? 131 : 0 }; });
  // Boats keep to the open river either side of the course: downstream of it and beyond the lagoon.
  const people = crowd([{ id: 'explorer', x: 16.5, y: course.heightAt(16.5, 0), z: 0, ry: -1.6, hop: 0.4 }, { id: 'explorer-f', x: 15, y: course.heightAt(15, 80), z: 80, ry: -2 }, { id: 'explorer', x: 142, y: course.heightAt(142, 147), z: 147, ry: Math.PI, hop: 0.5 }]);
  group.add(people.group);
  const crocs = [];
  const pose = drawMovers(course, group, {
    gate: (m) => build((k) => { const b = m.boxes[0]; for (let i = -3; i <= 3; i++) k.box(i * 0.93, 0, 0, 0.88, b.hy * 2, 0.6, i % 2 ? C.plank : C.wood); for (const y of [-1, 1]) k.box(0, y * 0.9, -0.36, b.hx * 2, 0.35, 0.2, C.gold); k.box(0, 3.4, 0, 0.35, 4.2, 0.35, C.wood); }),
    ferry: (m) => build((k) => {
      const b = m.boxes[0];
      for (let i = 0; i < 9; i++) k.cyl(-b.hx + 0.42 + i * 0.87, -0.05, 0, 0.44, 0.44, b.hz * 2, i % 2 ? '#c9b45a' : '#b9a348', 8, Math.PI / 2);
      k.box(0, 0.33, 0, b.hx * 2 - 0.5, 0.14, b.hz * 2, '#dcc77a'); for (const z of [-4.8, -1.6, 1.6, 4.8]) k.box(0, 0.38, z, b.hx * 2 + 0.1, 0.1, 0.45, C.red);
      // Curled prows on the sides that face up and down the river, and the steering oar.
      for (const s of [-1, 1]) for (const z of [-4.4, 0, 4.4]) k.tube([[s * 3.6, 0, z], [s * 4.8, 0.2, z], [s * 5.4, 1.3, z], [s * 4.9, 2.1, z]], 0.42, '#c9b45a', 10, 7).torus(s * 5.35, 1.2, z, 0.46, 0.1, C.red, 0.5);
      k.rod([4.2, 1.4, 5.6], [5.6, -1.6, 6.6], 0.12, C.wood);
    }),
    hippo: (m) => { const g = new THREE.Group(), h = build((k) => k.within(mat4(0, 0.1, 0, 0, 0, 0, 1.05), () => hippo(k)), { outline: 0.05 }); h.rotation.y = -Math.PI / 2 + (hash(m.x) - 0.5); g.add(h); return g; },
    croc: (m) => { const g = new THREE.Group(), h = build((k) => crocodile(k), { outline: 0.05 }); h.rotation.y = (-m.side * Math.PI) / 2; h.position.x = m.side * 1; h.scale.setScalar(1.05); g.add(h); crocs.push(h); return g; },
    wheel: (m) => build((k) => {
      for (const s of [-1, 1]) { k.torus(s * 3.3, 0, 0, 4.3, 0.2, C.wood, 0, Math.PI / 2).torus(s * 3.3, 0, 0, 2.2, 0.14, C.wood, 0, Math.PI / 2); for (let i = 0; i < 4; i++) k.box(s * 3.3, 0, 0, 0.24, 8.6, 0.3, C.plank, (i * Math.PI) / 4); }
      m.boxes.forEach((b, i) => k.within(mat4(0, 0, 0, (i * Math.PI) / 2, 0, 0), () => { k.box(0, 3.5, 0, 7.2, 2.2, 0.5, i % 2 ? C.plank : '#c08a50').box(0, 4.4, 0, 7.3, 0.4, 0.62, C.red); for (const x of [-2, 0, 2]) k.within(mat4(x, 2.9, 0.3, Math.PI / 2, 0, 0, 0.42), () => jar(k)); }));
      k.cyl(0, 0, 0, 0.8, 0.8, 7.4, C.wood, 12, 0, 0, Math.PI / 2);
    }),
  });
  return {
    group,
    update(time, tick) {
      pose(time, tick); water.update(time); pipe.update(time); people.update(time); arrows.forEach((a) => a.update(time));
      crocs.forEach((c, i) => { c.rotation.z = Math.sin(time * 3 + i) * 0.04; });
      for (const { m, v, p, z } of boats) {
        // Downstream of the ferry (x < -26), or round the back of the lagoon.
        const span = 150, u = ((time * v) / span + p) % 1;
        if (z) m.position.set(176 - Math.sin(u * 6.28) * 2, -1.1, 118 + Math.cos(u * 6.28) * 16), (m.rotation.y = u < 0.5 ? Math.PI : 0); else { m.position.set(-34 - u * span, -1.1 + Math.sin(time + p * 9) * 0.08, 91 + (p - 0.4) * 6); m.rotation.y = -Math.PI / 2; }
        m.rotation.z = Math.sin(time * 0.9 + p * 7) * 0.04;
      }
    },
  };
}
