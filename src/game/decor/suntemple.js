// Temple of the Sun scenery: the avenue of rams and the pylon gate, the sunbeam and its mirrors, the sundial door, the
// painted column halls, the sacred lake, the sun barge and the shrine. Colliders live in shared/courses/suntemple.js.
import * as THREE from 'three';
import { build, banks, pipes, walls, mat4, drawMovers, hash, many, flames, liquid, specks, glowMat } from '../puzzle-kit.js';
import { C, friezeWall, obelisk, lotusColumn, ramSphinx, colossus, falcon, jar, brazier, horizon } from '../egypt-kit.js';
import { DT } from '../../../shared/constants.js';
import { moverAngle } from '../../../shared/sim.js';
import { crowd } from '../crowd.js';

const LIME = ['#f3e6c8', '#e9d8b2', '#fbf1d8', '#ddc899'], GLOW = '#ffe680';

/** A winged sun, w wide, facing -z. */
const wingedSun = (k, w) => {
  k.cyl(0, 0, 0, w * 0.1, w * 0.1, 0.3, C.red, 22, Math.PI / 2).torus(0, 0, 0, w * 0.1, w * 0.015, C.gold, 0);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.round(s * w * (0.3 - i * 0.025), w * (0.045 - i * 0.045), 0, w * (0.4 - i * 0.05), w * 0.04, 0.2, 0.08, [C.blue, C.gold, C.teal, C.red][i]);
};

function gate(course, fires) {
  const P = course.pylon, group = new THREE.Group();
  group.add(build((k) => {
    for (const s of [-1, 1]) {
      const x0 = P.gap, x1 = 21, h = P.h;
      k.slab([[x0, 0], [x1, 0], [x1 - 1.6, h], [x0 + 0.5, h]].map(([a, b]) => [a * s, b]), 4, LIME[0], mat4(0, 0, P.z), { bevel: 0.1 });
      k.box(s * (x0 + x1) / 2 - s * 0.5, h + 0.5, P.z, x1 - x0 - 0.6, 1.2, 5, LIME[2]).box(s * (x0 + x1) / 2 - s * 0.5, h - 0.35, P.z, x1 - x0 - 1.4, 0.45, 4.5, C.blue).box(s * (x0 + x1) / 2, 0.6, P.z, x1 - x0 + 0.3, 1.2, 4.5, LIME[3]);
      // A king striding on each tower, and rows of glyphs.
      k.within(mat4(s * 12.6, 2, P.z - 2.2), () => {
        k.box(s * 0.3, 1.4, 0, 0.8, 2.8, 0.25, '#b97a4a', 0, 0, s * -0.16).box(s * -0.8, 1.4, 0, 0.8, 2.8, 0.25, '#b97a4a', 0, 0, s * 0.22).box(s * -0.2, 3.5, -0.05, 2.1, 1.8, 0.3, C.white).box(s * -0.2, 5.5, 0, 1.7, 2.6, 0.25, '#b97a4a').box(s * -0.2, 4.45, -0.08, 2, 0.35, 0.34, C.gold);
        k.cyl(0, 7.8, 0, 0.75, 0.75, 0.3, '#b97a4a', 16, Math.PI / 2).box(s * 0.2, 8.7, -0.02, 1.7, 1.3, 0.3, C.blue).box(s * -1.6, 6.2, 0, 2.4, 0.5, 0.25, '#b97a4a', 0, 0, s * 0.35).box(s * -2.6, 5.5, -0.05, 0.22, 6.4, 0.3, C.gold).box(s * 1.3, 5.5, 0, 0.45, 2.4, 0.25, '#b97a4a', 0, 0, s * 0.3);
      });
      for (let r = 0; r < 5; r++) for (const e of [6.2, 18.2]) k.box(s * e, 3 + r * 2.1, P.z - 2.12, [1, 0.4, 0.8][r % 3], [0.3, 1.1, 0.7][(r + (e > 9)) % 3], 0.2, [C.red, C.blue, C.teal][r % 3]);
      k.within(mat4(s * 7.2, 0, P.z - 3.6), () => { k.cyl(0, 11, 0, 0.16, 0.24, 22, C.wood, 8); for (let i = 0; i < 2; i++) k.box(s * 1.2, 20.6 - i * 1.3, 0, 2.4 - i * 0.6, 0.9, 0.08, i ? C.gold : C.red); });
    }
    // The lintel sits high, so the sun shines in underneath it.
    k.box(0, 11.5, P.z, P.gap * 2 + 1.4, 1.8, 3.8, LIME[1]).box(0, 12.6, P.z, P.gap * 2 + 1.8, 0.5, 4.4, C.gold); k.within(mat4(0, 11.5, P.z - 2.1), () => wingedSun(k, 8));
    for (const s of [-1, 1]) { k.within(mat4(s * 15.5, 0.4, 30), () => obelisk(k, 16, 1.5, { body: LIME[1] })); k.within(mat4(s * 17.5, 0.4, 50, 0, Math.PI, 0), () => colossus(k, { body: LIME[1] })); for (const z of [2, 40]) { k.within(mat4(s * 13.6, 0.5, z), () => brazier(k)); fires.push([s * 13.6, 2.9, z, 1]); } }
  }));
  group.add(many(course.rams.map(([x, z]) => [x, 0, z, Math.PI]), (k) => ramSphinx(k)));
  return group;
}

/** A polished bronze mirror standing `h` high from y, 2 * hl long along x, silvered on both faces. */
function mirrorModel(k, lit, hl, h) {
  k.round(0, h + 0.15, 0, hl * 2 + 0.7, 0.5, 1, 0.15, C.gold).round(0, 0.2, 0, hl * 2 + 0.7, 0.5, 1.1, 0.15, C.gold);
  for (const s of [-1, 1]) { k.cyl(s * (hl + 0.1), h / 2, 0, 0.34, 0.34, h + 0.6, C.gold, 12).ball(s * (hl + 0.1), h + 0.7, 0, 0.45, C.red); k.within(mat4(0, 0, 0, 0, s > 0 ? 0 : Math.PI, 0), () => { for (let i = -1; i <= 1; i++) k.box((i * hl) / 1.7, h * 0.5, 0.42, 0.14, h * 0.75, 0.05, '#ffffff', 0, 0, -0.5); }); }
  k.cyl(0, h + 1.05, 0, 0.7, 0.7, 0.3, C.red, 18, Math.PI / 2).torus(0, h + 1.05, 0, 0.72, 0.12, C.gold, 0);
  lit.box(0, h / 2, 0, hl * 2, h - 0.5, 0.75, '#bfeaf2');
}

/** Sunlight along the floor, from corner to corner, and a faint sheet of light above it. */
function beam(points, y) {
  const g = new THREE.Group(), top = { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 };
  const floor = new THREE.MeshBasicMaterial({ color: GLOW, transparent: true, opacity: 0.8, depthWrite: false, ...top }), air = new THREE.MeshBasicMaterial({ color: '#fff0a8', transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1], [bx, bz] = points[i], L = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az), ya = y(ax, az), yb = y(bx, bz), n = Math.max(1, Math.round(L / 4));
    for (let j = 0; j < n; j++) {
      const u = (j + 0.5) / n, x = ax + (bx - ax) * u, z = az + (bz - az) * u, h0 = y(ax + ((bx - ax) * j) / n, az + ((bz - az) * j) / n), h1 = y(ax + ((bx - ax) * (j + 1)) / n, az + ((bz - az) * (j + 1)) / n);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, L / n + 0.02).rotateX(-Math.PI / 2), floor);
      m.position.set(x, (h0 + h1) / 2 + 0.1, z); m.rotation.set(-Math.atan2(h1 - h0, L / n), yaw, 0, 'YXZ'); g.add(m);
    }
    const s = new THREE.Mesh(new THREE.PlaneGeometry(L, 1.6), air); s.position.set((ax + bx) / 2, (ya + yb) / 2 + 2.6, (az + bz) / 2); s.rotation.y = yaw + Math.PI / 2; g.add(s);
  }
  return g;
}

function halls(course, fires) {
  const group = new THREE.Group(), D = course.dial;
  group.add(walls(course, ['lanewall'], friezeWall({ body: LIME[0], foot: LIME[3], cap: LIME[2], band: C.blue, dots: [C.gold, C.red, C.gold] })));
  group.add(banks(course, { body: C.gold, stripe: C.red }));
  group.add(walls(course, ['screen'], friezeWall({ body: C.teal, foot: LIME[3], cap: C.gold, band: C.red, dots: [C.gold, C.cream, C.gold] })));
  group.add(many(course.columns.map(([x, z], i) => [x, 0, z, i]), (k) => lotusColumn(k, 12.5, 1.6, { shaft: LIME[2] })));
  group.add(build((k) => {
    // Roof beams over the column hall, left open in the middle where the light goes.
    for (const z of [129.5, 139, 164]) for (const [a, b] of [[-59, -46.5], [-33.5, -21]]) { k.box((a + b) / 2, 13.4, z, b - a, 1.5, 2.6, LIME[1]).box((a + b) / 2, 14.4, z, b - a + 0.6, 0.5, 3.1, C.gold); for (let x = a + 1; x < b; x += 1.8) for (const s of [-1, 1]) k.box(x, 13.4, z + s * 1.32, 0.9, 0.8, 0.1, [C.blue, C.red, C.teal][Math.abs(Math.round(x)) % 3]); }
    // The sundial over its door: a ring of three pictures (the lake, the gate, the columns).
    k.within(mat4(D.x, 0, D.z + 2.2), () => {
      k.box(0, 3.6, 0.6, 9, 7.6, 1.6, LIME[1]).box(0, 7.6, 0.6, 9.6, 0.5, 2.2, C.gold).cyl(0, 11.2, 0.6, 4, 4, 0.9, LIME[2], 32, Math.PI / 2).torus(0, 11.2, 0.15, 4, 0.3, C.gold, 0).cyl(0, 11.2, 0.05, 0.5, 0.5, 0.5, C.red, 16, Math.PI / 2);
      for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.28; k.within(mat4(Math.sin(a) * 3.45, 11.2 + Math.cos(a) * 3.45, 0.1, 0, 0, -a), () => k.box(0, 0, 0, 0.12, i % 8 ? 0.3 : 0.7, 0.12, C.ink)); }
      const pic = (i, fn) => { const a = (i / 3) * Math.PI * 2; k.within(mat4(-Math.sin(a) * 2.2, 11.2 + Math.cos(a) * 2.2, 0.06), fn); };
      pic(0, () => { for (const y of [-0.4, 0, 0.4]) for (let j = -2; j <= 2; j++) k.box(j * 0.32, y, 0, 0.36, 0.14, 0.12, C.blue, 0, 0, j % 2 ? 0.6 : -0.6); });
      pic(1, () => { for (const s of [-1, 1]) k.box(s * 0.55, 0, 0, 0.6, 1.3, 0.12, C.red); k.box(0, 0.4, 0, 0.7, 0.3, 0.12, C.red); });
      pic(2, () => { for (const s of [-1, 0, 1]) k.box(s * 0.5, -0.1, 0, 0.26, 1, 0.12, C.teal).box(s * 0.5, 0.5, 0, 0.42, 0.2, 0.12, C.teal); });
    });
    // Stone rims for the sacred lake, and lotus pads.
    for (const p of course.pools) for (const b of p.keep) for (const z of [b.z0 + 0.8, b.z1 - 0.8]) if (z > 146 && z < 162) for (let x = p.x0 + 1; x < p.x1; x += 2) k.round(x, -0.55, z, 1.9, 1.05, 0.9, 0.15, LIME[Math.floor(hash(x, z) * 4)]);
    for (const [x, z] of [[-3, 148], [3, 150], [0, 152.6], [6, 147], [29, 156], [34, 159], [32, 162], [30, 160.4]]) k.cyl(x, -0.92, z, 0.95, 0.95, 0.1, '#4aa35a', 14).lathe(x + 0.2, -0.85, z, [[0.1, 0], [0.5, 0.35], [0.42, 0.6], [0, 0.3]], '#f29ac0', 9);
    // Column hall and mirror hall outer dressing: statues on the walls' outside looking in.
    for (const [x, z, r] of [[-58, 84, 1.57], [-58, 102, 1.57], [38, 76, -1.57], [38, 98, -1.57], [-68, 145, 1.57]]) k.within(mat4(x, 0.4, z, 0, r, 0, 0.9), () => colossus(k, { body: LIME[1], cloth: C.white }));
    for (const [x, z] of [[-20, 58], [28, 58], [-52, 120], [-10, 141], [44, 142], [72, 146], [46, 100], [70, 100]]) { const y = Math.max(0.3, course.heightAt(x, z)); k.within(mat4(x, y, z), () => brazier(k)); fires.push([x, y + 2.3, z, 1]); }
    for (const [x, z] of [[16, 64.5], [-50, 64.5], [-60, 126], [-20, 126]]) k.within(mat4(x, 0, z, 0, 0, 0, 0.55), () => jar(k, { band: C.teal }));
  }));
  return group;
}

function shrine(course, fires) {
  const y = course.shrine.y, h = course.hole;
  return build((k) => {
    for (const s of [-1, 1]) {
      k.box(68, y + 3.4, 72 + s * 6.9, 2.4, 7.4, 4.6, LIME[0]).box(68, y + 7.3, 72 + s * 6.9, 2.8, 0.5, 5, C.gold).within(mat4(66.6, y, 72 + s * 5.4), () => lotusColumn(k, 7, 0.55));
      k.within(mat4(h.x + 5, course.heightAt(h.x + 5, 72 + s * 13), 72 + s * 13.5, 0, s > 0 ? Math.PI : 0, 0, 0.85), () => falcon(k));
      k.within(mat4(88.6, y, 72 + s * 7), () => brazier(k)); fires.push([88.6, y + 2.3, 72 + s * 7, 1]);
    }
    k.box(68, y + 8.6, 72, 2.6, 1.8, 18.4, LIME[1]).box(68, y + 9.7, 72, 3.2, 0.5, 19, C.gold); k.within(mat4(66.6, y + 8.6, 72, 0, Math.PI / 2, 0), () => wingedSun(k, 13));
    // Ra himself behind the cup, up on the wall, with the sun on his head.
    k.box(95, y + 1.6, 72, 5.6, 4, 7, LIME[1]); k.within(mat4(95, y + 3.6, 72, 0, -Math.PI / 2, 0, 1.35), () => falcon(k, { sun: true }));
  });
}

export default function suntemple(course) {
  const group = new THREE.Group(), fires = [];
  group.add(gate(course, fires), halls(course, fires), shrine(course, fires));
  // Mirrors: the frames are lit as usual, the silver gives off a little light of its own.
  const shiny = (fn) => { let lit; const solid = build((k) => { lit = build((l) => fn(k, l), { outline: 0, shadow: false }); }); lit.material.dispose(); lit.material = glowMat('#c9f2f7', 0.35); const g = new THREE.Group(); g.add(solid, lit); return g; };
  for (const m of course.mirrors) { const g = shiny((k, l) => mirrorModel(k, l, m.hl, course.mirrorSize.h)); g.position.set(m.x, m.y, m.z); g.rotation.y = -Math.atan2(m.k, 1); group.add(g); }
  // The beam. After the turning mirror it goes one way or the other.
  const y = (x, z) => (course.inPit(x, z) ? 0 : course.heightAt(x, z)), B = course.beam, D = course.dial;
  const first = beam(B.slice(0, 2), y), on = beam(B.slice(1), y), side = beam([B[1], [D.x, 90], [D.x, D.z - 1]], y);
  group.add(first, on, side);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 90, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#fff0a8', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  shaft.position.set(0, 41, -30); shaft.rotation.x = -0.38; group.add(shaft);
  const hand = build((k) => k.box(0, 1.5, 0, 0.35, 3, 0.2, C.red).cyl(0, 3, 0, 0.02, 0.6, 1, C.red, 3)); hand.position.set(D.x, 11.2, D.z + 1.9); group.add(hand);
  const water = course.pools.map((p) => liquid({ x0: p.x0, x1: p.x1, z0: 145, z1: 163 }, -1, { color: '#2aa6b8', fleck: '#c9f7f2', flow: [0.3, 0.8], n: 16 })), pipe = pipes(course, { lip: C.red }), fire = flames(fires);
  const dust = specks({ n: 70, box: [-46, 28, 0, 9, 62, 164], color: '#fff0b0', size: 0.4, speed: 0.35 });
  group.add(...water.map((w) => w.group), pipe.group, fire.mesh, dust.pts);
  group.add(horizon(-1.4, '#efd7a4', [[-230, 380, 80, 102], [-90, 470, 58, 74], [330, 240, 84, 106], [300, -160, 46, 56]]));
  const at = (x, z) => course.heightAt(x, z);
  const people = crowd([{ id: 'explorer', x: 15.4, y: at(15.4, 12), z: 12, ry: -1.8 }, { id: 'explorer-f', x: -15.2, y: at(-15.2, 18), z: 18, ry: 1.8, hop: 0.4 }, { id: 'explorer-f', x: 20, y: at(20, 140), z: 140, ry: 0.3, hop: 0.4 }]);
  group.add(people.group);
  const turner = course.movers.find((m) => m.id === 'turnmirror');
  const pose = drawMovers(course, group, {
    turnmirror: (m) => { const g = new THREE.Group(), i = shiny((k, l) => { mirrorModel(k, l, m.boxes[0].hx, course.mirrorSize.h); k.cyl(0, 0.08, 0, 2.2, 2.4, 0.16, C.gold, 28); }); i.position.y = -m.y; g.add(i); return g; },
    shutter: (m) => build((k) => { const b = m.boxes[0]; k.box(0, 0, 0, b.hx * 2, b.hy * 2, b.hz * 2, C.blue).box(0, b.hy - 0.2, 0, b.hx * 2 + 0.2, 0.45, b.hz * 2 + 0.2, C.gold); for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) k.within(mat4(i * 2.1, 0, s * (b.hz + 0.02), 0, 0, 0), () => k.cyl(0, 0.3, 0, 0.55, 0.55, 0.12, i % 2 ? C.red : C.gold, 16, Math.PI / 2).box(0, -0.75, 0, 0.18, 1.1, 0.12, C.cream)); }),
    barge: (m) => build((k) => {
      const b = m.boxes[0];
      k.round(0, -0.5, 0, b.hx * 2 - 1.2, 1.7, b.hz * 2, 0.5, C.gold).box(0, 0.4, 0, b.hx * 2 - 0.6, 0.25, b.hz * 2 + 0.15, C.blue).round(0, -1.45, 0, b.hx * 2 - 2, 0.5, b.hz * 2 - 0.5, 0.2, C.red);
      for (const s of [-1, 1]) k.tube([[s * 3.4, -0.6, 0], [s * 4.6, 0.6, 0], [s * 4.7, 2.6, 0], [s * 3.9, 3.8, 0]], 0.42, C.gold, 12, 8).lathe(s * 3.75, 3.8, 0, [[0.2, 0], [0.75, 0.5], [0.6, 0.7], [0, 0.4]], C.teal, 10).cyl(s * 1.9, 1.6, 0, 0.12, 0.12, 2.4, C.wood, 6);
      k.box(0, 2.9, 0, 4.6, 0.25, 2.6, C.red).cyl(0, 4.4, 0, 1.35, 1.35, 0.4, '#ffb400', 28, Math.PI / 2).torus(0, 4.4, 0, 1.38, 0.17, C.gold, 0);
      for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) k.rod([i * 1, 0.3, s * 1.6], [i * 1 - 0.7, -1.7, s * 2.5], 0.07, C.wood);
    }),
    door: (m) => build((k) => { const b = m.boxes[0]; k.box(0, 0, 0, b.hx * 2 - 0.2, b.hy * 2, b.hz * 2, '#b8762e').box(0, 0, m.side * -2.1, b.hx * 2, b.hy * 2, 0.25, C.gold); for (const s of [-1, 1]) for (const q of [-1.1, 1.1]) k.box(s * 0.42, q * 0.85, 0, 0.14, 1.5, 3.2, '#d99a3e').ball(s * 0.52, q * 0.85, 0, 0.3, C.gold); }),
  });
  return {
    group,
    update(time, tick) {
      const t = tick ?? time * 60, a = moverAngle(turner, t);
      pose(time, t); pipe.update(time); fire.update(time); people.update(time); dust.update(time); water.forEach((w) => w.update(time));
      on.visible = a > 0.7; side.visible = a < -0.7;
      hand.rotation.z = (Math.floor((t * DT) / D.period + 1e-6) % 3) * ((Math.PI * 2) / 3);
    },
  };
}
