// The Unfinished Pyramid scenery: stepped stone courses round every floor of the spiral, the yard with its sledges, the
// shaft, planks and cranes, the stones that punch out of the wall, the grand gallery and the gold summit.
// Colliders live in shared/courses/pyramid.js; this only draws.
import * as THREE from 'three';
import { Kit, build, banks, pipes, walls, slab, merge, mat4, drawMovers, hash, many, instances, vcolMat, paint, flames, chevrons } from '../puzzle-kit.js';
import { C, friezeWall, jar, crate, mudHouse, brazier, colossus, horizon } from '../egypt-kit.js';
import { moverPos } from '../../../shared/sim.js';
import { crowd } from '../crowd.js';

const LIME = ['#eccb9a', '#e2bd88', '#f3d7ab', '#d6ae78'], COPPER = '#c8743a';

/** The pyramid itself: blocks piled up wherever its face steps down between the lanes and to the desert. */
function courses(course) {
  const B = course.bounds, S = 3, H = 1.5, spots = [];
  for (let x = B.minX + 1; x < B.maxX; x += S) for (let z = B.minZ + 1; z < B.maxZ; z += S) {
    const d = course.out(x, z);
    if (d < 1.5 || !course.maskAt(x, z)) continue;
    let top = 0;
    for (const l of course.floors) { const y = course.laneY(l, x, z); if (y > 0) top = Math.max(top, y - Math.max(0, course.laneD(l, x, z) - 3.4) * 1.5); }
    if (top < 0.4) continue;
    // Only what can be seen: from the lowest neighbour up. The next floor down may be a lane.
    let low = top;
    for (const [a, b] of [[S, 0], [-S, 0], [0, S], [0, -S]]) low = Math.min(low, course.out(x + a, z + b) < 1 ? course.heightAt(x + a, z + b) - 0.5 : course.heightAt(x + a, z + b));
    const n = Math.ceil(top / H);
    // Keep under the wall tops of the lanes beside it.
    for (let i = n; i > 0 && i * H > low - H; i--) spots.push([x, (i - 0.5) * H - 0.1, z, i]);
  }
  const geo = LIME.map((c) => merge([paint(new THREE.BoxGeometry(S - 0.06, H - 0.05, S - 0.06), c), paint(new THREE.BoxGeometry(S - 0.5, 0.06, S - 0.5), '#f6dcae', mat4(0, H / 2, 0))]));
  const group = new THREE.Group();
  geo.forEach((g, k) => group.add(instances(spots.filter((s) => Math.floor(hash(s[0] + s[3] * 7, s[2]) * 4) === k), g, vcolMat(), ([x, y, z]) => ({ x, y, z }))));
  return group;
}

/** An A-frame crane that a mover's rope hangs from, straddling along x. */
const crane = (k, x, y, z, top, half) => {
  for (const s of [-1, 1]) for (const e of [-1, 1]) k.rod([x + s * half, y, z + e * 2.2], [x + s * (half - 1.6), top + 0.3, z], 0.3, C.wood);
  k.rod([x - half + 1, top + 0.2, z], [x + half - 1, top + 0.2, z], 0.34, C.wood).cyl(x, top, z, 0.75, 0.75, 0.5, COPPER, 14, Math.PI / 2);
  for (const s of [-1, 1]) k.torus(x + s * (half - 1.6), top, z, 0.42, 0.13, C.rope, 0, Math.PI / 2);
};

function works(course, fires) {
  const group = new THREE.Group(), S = course.shaft, G = course.gallery, T = course.summit.y;
  group.add(walls(course, ['lanewall'], merge([slab(-1, 1, 1, LIME[0]), slab(-1, -0.35, 1.14, LIME[3]), slab(0.86, 1.06, 1.3, LIME[2]), ...[-0.5, 0.5].map((z) => new Kit().box(0, 0.25, z, 2.12, 0.7, 0.86, z < 0 ? LIME[1] : LIME[2]).parts[0])])));
  group.add(banks(course, { body: COPPER, stripe: C.gold }));
  group.add(walls(course, ['parapet', 'balustrade'], friezeWall({ body: LIME[1], foot: LIME[3], cap: C.gold, band: C.blue })));
  group.add(walls(course, ['zigzag'], merge([slab(-1, 1, 1, C.blue), slab(0.75, 1.05, 1.25, C.gold), slab(-1, -0.75, 1.25, C.gold), slab(-0.1, 0.1, 1.12, C.gold)])));
  group.add(build((k) => {
    // The cliff at the end of the alley, with the shaft's doorway.
    k.box(-7.6, 2, 56.6, 8, 4.1, 1.6, LIME[1]);
    for (const s of [-1, 1]) k.round(S.x + s * 3.35, 2.6, S.z - 0.2, 0.75, 5.6, 1.6, 0.12, LIME[3]);
    k.round(S.x, 5.6, S.z - 0.2, 8, 1.1, 1.9, 0.15, LIME[2]).box(S.x, 6.3, S.z - 0.2, 8.2, 0.3, 2.1, C.gold);
    // A cartouche over the door: a sun and wings.
    k.within(mat4(S.x, 5.6, S.z - 1.2), () => { k.cyl(0, 0, 0, 0.42, 0.42, 0.14, C.red, 16, Math.PI / 2); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.box(s * (1.5 - i * 0.18), 0.22 - i * 0.24, 0, 1.9 - i * 0.4, 0.18, 0.12, [C.blue, C.gold, C.teal][i]); });
    // Planks over the gap.
    for (const [z0, z1] of [[89.6, 94.4], [99.6, 105.2]]) { const w = (z1 - z0) / 4; for (let i = 0; i < 4; i++) k.box(-31, 3.98, z0 + w * (i + 0.5), 16.5 + hash(i, z0) * 0.8, 0.24, w - 0.1, i % 2 ? C.plank : '#a56c38'); for (const x of [-37, -31, -25]) k.box(x, 3.72, (z0 + z1) / 2, 0.6, 0.4, z1 - z0 + 0.8, C.wood); }
    for (let i = 0; i < 7; i++) for (const s of [0, 1]) for (let j = 0; j < 4; j++) k.box(s ? -23.4 : -38.6, 3 - j * 1.5, 88.4 + i * 2.7, 1.2, 1.44, 2.64, LIME[(i + j * 3) % 4]);
    crane(k, -31, 3.8, 101.5, 18, 8.6);
    crane(k, -60, T - 0.2, 45.5, 32, 10.6);
    // The holes the stones punch out of, and scaffolding poles over them.
    for (const m of course.movers.filter((q) => q.id === 'punch')) { k.box(-77.7, 11.7, m.z, 1.4, 4.2, 5, C.ink); for (const s of [-1, 1]) k.box(-77.9, 11.7, m.z + s * 2.6, 2, 4.6, 0.6, C.gold); k.box(-77.9, 14, m.z, 2, 0.6, 5.8, C.gold); }
    // Marker poles with rags along the open edge.
    for (let z = course.edge.z0 + 1; z < course.edge.z1; z += 5.4) k.cyl(-97.9, 10.9, z, 0.09, 0.12, 2.2, C.wood, 6).box(-97.9, 11.7, z + 0.45, 0.06, 0.6, 0.9, C.red);
    // The gallery's ramp ribs.
    for (let i = 0; i < 9; i++) { const z = G.z0 + 1.6 + i * 2.8, y = course.laneY(course.floors[4], -33, z); k.box(-33.4, y + 0.02, z, 6.6, 0.14, 0.5, COPPER, -0.227); }
    k.box(-24, 13, 45.8, 9.6, 6.2, 1, LIME[1]).box(-24, 16.2, 45.6, 10, 0.4, 1.5, C.gold);
    // Statues either side of the summit's way in, and fire bowls at its corners.
    for (const s of [-1, 1]) k.within(mat4(-60 + s * 16.5, T - 4.6, 40, 0, Math.PI, 0, 0.72), () => colossus(k, { body: LIME[1] }));
    for (const [x, y, z] of [[-13, 0.1, 30], [13, 0.1, 30], [-13, 0.1, 6], [13, 0.1, 6]]) { k.within(mat4(x, y, z), () => brazier(k)); fires.push([x, y + 2.3, z, 1]); }
  }));
  // The capstones on the summit: small gold pyramids on red blocks.
  group.add(many(course.caps.map(([x, z]) => [x, T, z]), (k) => k.box(0, 0.8, 0, 2.6, 1.6, 2.6, C.red).box(0, 1.65, 0, 2.9, 0.25, 2.9, C.gold).cyl(0, 2.9, 0, 0.05, 1.85, 2.4, C.gold, 4, 0, Math.PI / 4)));
  return group;
}

function camp(course) {
  const at = (x, z) => Math.max(-0.7, course.heightAt(x, z)), group = new THREE.Group();
  group.add(build((k) => {
    const on = (x, z, yaw, s, fn, y = -0.2) => k.within(mat4(x, at(x, z) + y, z, 0, yaw, 0, s), fn);
    // Rows of cut stone, waiting, with a tool or two leaning on them.
    for (let i = 0; i < 26; i++) { const side = i % 2 ? 1 : -1, x = side * (17 + (i % 3) * 3.4), z = -14 + Math.floor(i / 6) * 9 + (i % 6 > 2 ? 3 : 0); if (course.out(x, z) < 4) continue; on(x, z, hash(i) * 0.2, 1, () => { k.box(0, 0.9, 0, 2.8, 1.8, 2.2, LIME[i % 4]); if (i % 4 === 0) k.box(0.2, 2.6, 0.1, 2.5, 1.6, 2, LIME[(i + 1) % 4], 0, 0.15); if (i % 5 === 0) k.rod([1.6, 0, 0.6], [1.45, 2.9, 0.4], 0.08, C.wood); }); }
    [[34, 6, -1.2], [36, 20, -1.7], [34, 34, -1.4], [30, 60, -1.6], [32, 76, -1.9]].forEach(([x, z, r], i) => on(x, z, r, 1, () => mudHouse(k, 6.5, 6, 4, i)));
    for (const [x, z, s] of [[19, 44, 1.6], [21, 45, 1.3], [19.6, 46.6, 1.1], [18, 70, 1.5]]) on(x, z, x, 1, () => crate(k, s));
    for (const [x, z] of [[20, 52], [21.4, 53.2], [19, 54], [24, 27], [25, 28.5]]) on(x, z, 0, 0.6, () => jar(k, { band: C.teal }));
    // A sledge being loaded, and rollers.
    on(24, 14, 0.5, 1, () => { for (const s of [-1, 1]) k.round(s * 1.1, 0.35, 0, 0.35, 0.5, 5.6, 0.12, C.wood); k.box(0, 1.7, 0, 2.7, 2.1, 3.6, LIME[2]); for (const z of [-1, 1]) k.box(0, 1.7, z, 2.8, 2.2, 0.16, C.rope); for (let i = 0; i < 5; i++) k.cyl(0, 0.2, 5 + i * 1.3, 0.3, 0.3, 4, C.plank, 8, 0, 0, Math.PI / 2); });
  }));
  group.add(horizon(-0.9, '#f0cb92', [[260, 330, 105, 132], [390, 210, 84, 104], [150, 430, 48, 58], [-380, 260, 40, 44], [-330, -240, 60, 66]], ['#d0a070', '#efc48e']));
  return group;
}

export default function pyramid(course) {
  const group = new THREE.Group(), fires = [];
  group.add(courses(course), works(course, fires), camp(course));
  const pipe = pipes(course, { lip: C.gold }), fire = flames(fires);
  const g = course.gallery, down = chevrons(course, { x0: g.x1 + 1.4, x1: -19.6, z0: g.z0 + 2, z1: g.gutter - 2 }, { z: -1 }, ['#c98a4e', '#ffe39a'], 4);
  group.add(pipe.group, fire.mesh, down.group);
  const y = (x, z) => Math.max(-0.7, course.heightAt(x, z));
  const people = crowd([{ id: 'explorer', x: 16.4, y: y(16.4, 24), z: 24, ry: -1.9 }, { id: 'explorer-f', x: -15.6, y: y(-15.6, 20), z: 20, ry: 1.7, hop: 0.4 }, { id: 'explorer', x: 15.5, y: y(15.5, 58), z: 58, ry: -2.4 }]);
  group.add(people.group);
  const block = (k, w, h, d, c = LIME[2]) => k.round(0, 0, 0, w, h, d, 0.15, c).box(0, 0, 0, w + 0.06, h * 0.12, d + 0.06, LIME[3]);
  const rollers = [];
  const pose = drawMovers(course, group, {
    sledge(m) {
      const b = m.boxes[0], o = build((k) => {
        k.within(mat4(0, 0.45, 0), () => block(k, b.hx * 2 - 0.5, 2.4, b.hz * 2 - 0.3));
        for (const s of [-1, 1]) { k.round(0, -0.95, s * 1.35, b.hx * 2 + 0.6, 0.45, 0.4, 0.12, C.wood).tube([[s * 2.7, -0.95, -1.35], [s * 3.2, -0.6, -1.35], [s * 3.1, -0.1, -1.35]], 0.18, C.wood, 6, 6).box(s * 1.2, 0.45, 0, 0.22, 2.6, b.hz * 2 - 0.1, C.rope); }
      });
      const g = new THREE.Group(); g.add(o);
      for (let i = 0; i < 4; i++) { const r = build((k) => k.cyl(0, 0, 0, 0.27, 0.27, 4, C.plank, 9, Math.PI / 2).box(0.2, 0, 1.95, 0.16, 0.16, 0.16, C.red).box(-0.2, 0, -1.95, 0.16, 0.16, 0.16, C.red), { outline: 0 }); r.position.set(-2 + i * 1.33, 0.3 - m.y, 0); g.add(r); rollers.push({ r, m }); }
      return g;
    },
    slab: (m) => build((k) => { const b = m.boxes[0]; block(k, b.hx * 2, b.hy * 2, b.hz * 2, '#c79a5e'); k.torus(0, 0, -0.5, 1.1, 0.16, C.gold, 0).box(0, -0.2, -0.5, 0.3, 2.6, 0.2, C.gold).box(0, 0, -0.5, 1.8, 0.3, 0.2, C.gold); }),
    crane: (m) => build((k) => { const b = m.boxes[0]; for (const s of [-0.5, 0.5]) k.cyl(s, b.y / 2 + 0.6, 0, 0.09, 0.09, -b.y - 1.4, C.rope, 6); k.within(mat4(0, b.y, 0), () => { block(k, 3, 3, 3.8); k.box(0, 0, 0, 3.1, 3.1, 0.3, C.rope).box(0, 0, 0, 0.3, 3.1, 3.9, C.rope).torus(0, 1.8, 0, 0.35, 0.1, COPPER, 0); }); }),
    punch: (m) => build((k) => { const b = m.boxes[0]; block(k, b.hx * 2, b.hy * 2, b.hz * 2, LIME[1]); k.within(mat4(-b.hx - 0.02, 0, 0, 0, -Math.PI / 2, 0), () => { k.box(0, 0, 0, 3.1, 2.5, 0.16, C.red).torus(0, 0, 0.12, 0.8, 0.16, C.gold, 0).ball(0, 0, 0.1, 0.38, C.gold, 1, 0.5); }); k.box(b.hx + 1.4, 0, 0, 3, 1, 1, C.wood); }),
    capstan: (m) => build((k) => {
      k.cyl(0, 0.3, 0, 1.15, 1.3, 3.2, C.wood, 14).cyl(0, 2, 0, 1.6, 1.6, 0.4, C.gold, 16); for (const y0 of [-0.4, 0, 0.8, 1.1]) k.torus(0, y0, 0, 1.24, 0.16, C.rope);
      for (let i = 0; i < 2; i++) k.within(mat4(0, 0, 0, 0, (i * Math.PI) / 2, 0), () => { k.round(0, 0, 0, m.boxes[0].hx * 2, 1.3, 0.8, 0.2, C.plank); for (const s of [-1, 1]) k.round(s * 6.1, 0, 0, 1.1, 1.45, 0.95, 0.2, C.red); });
    }),
    capstone: (m) => build((k) => { const b = m.boxes[0]; k.cyl(0, b.y / 2 + 1.1, 0, 0.12, 0.12, -b.y - 2.2, C.rope, 6); k.within(mat4(0, b.y, 0), () => { k.cyl(0, 0.35, 0, 0.05, 2.5, 3.2, C.gold, 4, 0, Math.PI / 4).box(0, -1.25, 0, 3.6, 0.35, 3.6, C.blue); for (const r of [0, 1, 2, 3]) k.within(mat4(0, 0, 0, 0, (r * Math.PI) / 2, 0), () => k.box(0, 0, 1.02, 0.9, 0.16, 0.2, C.blue, -0.5).cyl(0, -0.55, 1.35, 0.3, 0.3, 0.2, C.red, 12, Math.PI / 2 - 0.5)); }); }),
  });
  return {
    group,
    update(time, tick) {
      pose(time, tick); pipe.update(time); fire.update(time); people.update(time); down.update(time);
      for (const { r, m } of rollers) r.rotation.z = -(moverPos(m, tick ?? time * 60).x - m.x) / 0.27;
    },
  };
}
