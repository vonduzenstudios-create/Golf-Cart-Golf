// Kid's Bedroom scenery: bed, storybook ramp, brick walls, the toy railway and its train, teddy and the night-light.
// Colliders and the train's movement live in shared/courses/bedroom.js; this only draws.
import * as THREE from 'three';
import { mat4 } from '../toon.js';
import { moverAngle } from '../../../shared/sim.js';
import { Kit, deckMat, roomWall, label, words, glow, windowPane, dish } from '../household-kit.js';

const BRICKS = ['#e0453a', '#3a7ad0', '#ffc42e', '#3f9d5b', '#f07a2a'];

function starShape(r) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, q = i % 2 ? r * 0.48 : r; if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q); else s.moveTo(Math.cos(a) * q, Math.sin(a) * q); }
  return new THREE.ShapeGeometry(s);
}

function room(course, group) {
  const R = course.room, k = new Kit(), H = 90;
  const paper = (u) => (u & 1 ? '#5a62ae' : '#525aa4');
  roomWall(k, '+x', R.x0, R.z0, R.z1, 0, H, 10, paper);
  roomWall(k, '-x', R.x1, R.z0, R.z1, 0, H, 10, paper);
  roomWall(k, '+z', R.z0, R.x0, R.x1, 0, H, 10, paper);
  roomWall(k, '-z', R.z1, R.x0, R.x1, 0, H, 10, paper);
  const xm = (R.x0 + R.x1) / 2, zm = (R.z0 + R.z1) / 2, W = R.x1 - R.x0, L = R.z1 - R.z0;
  for (const [x, z, w, d] of [[R.x0 + 0.4, zm, 0.8, L], [R.x1 - 0.4, zm, 0.8, L], [xm, R.z0 + 0.4, W, 0.8], [xm, R.z1 - 0.4, W, 0.8]]) k.box(x, 3, z, w, 6, d, '#e9e2f2');
  windowPane(k, group, R.x0 + 0.3, 48, 118, 50, 40, Math.PI / 2, '#131a45');
  // Bookshelf on the far-left wall.
  k.box(R.x1 - 7, 34, 110, 14, 2, 60, '#a8744a');
  for (let i = 0; i < 13; i++) k.box(R.x1 - 6, 35 + 7 + (i % 3) * 1.2, 84 + i * 3.9, 10, 14 + (i % 3) * 2.4, 3.2, BRICKS[(i * 3) % 5], i === 12 ? 0.25 : 0);
  group.add(k.mesh({ outline: 0, shadow: false }));
  const moon = new THREE.Mesh(new THREE.CircleGeometry(7, 28), glow('#fff3c4', { fog: false }));
  moon.position.set(R.x0 + 0.8, 56, 126); moon.rotation.y = Math.PI / 2; group.add(moon);
  // Glow-in-the-dark stars stuck to the walls.
  const stars = new THREE.InstancedMesh(starShape(1.7), glow('#d8ff9a', { side: THREE.DoubleSide }), 46), m = new THREE.Matrix4();
  for (let i = 0; i < 46; i++) {
    const u = ((i * 61) % 97) / 97, y = 34 + ((i * 37) % 53), s = 0.6 + ((i * 7) % 5) * 0.22;
    const p = i % 3 === 0 ? mat4(R.x0 + 6 + u * (W - 12), y, R.z1 - 0.4, 0, Math.PI, i, s) : i % 3 === 1 ? mat4(R.x1 - 0.4, y + 18, R.z0 + 6 + u * (L - 12), 0, -Math.PI / 2, i, s) : mat4(R.x0 + 0.4, y, R.z0 + 6 + u * 120, 0, Math.PI / 2, i, s);
    stars.setMatrixAt(i, m.copy(p));
  }
  group.add(stars);
}

/** A run of building bricks along a wall collider, one layer per 2.4 m of height, with studs on top. */
function brickWall(k, d, n0) {
  const layers = Math.round((d.hy * 2) / 2.4), L = d.hz * 2, n = Math.max(1, Math.round(L / 5)), len = L / n;
  k.within(deckMat(d), (q) => {
    for (let y = 0; y < layers; y++) for (let i = 0; i < n; i++) {
      const c = BRICKS[(n0 + i * 2 + y * 3) % 5], z = -L / 2 + (i + 0.5) * len, top = -d.hy + (y + 1) * 2.4;
      q.box(0, top - 1.2, z, d.hx * 2, 2.36, len - 0.1, c);
      if (y === layers - 1) for (const e of len > 3 ? [-0.25, 0.25] : [0]) q.cyl(0, top + 0.15, z + e * len, 0.5, 0.5, 0.4, c, 8);
    }
  });
}

function bed(course, group) {
  const B = course.bed, K = course.book, k = new Kit(), xm = (B.x0 + B.x1) / 2, W = B.x1 - B.x0, D = B.z1 - B.z0, wood = '#b98352';
  // Frame, mattress side and hanging quilt. They stand just proud of the raised ground.
  for (const [a, b] of [[B.x0 - 1, -K.hw - 1], [K.hw + 1, B.x1 + 1]]) k.box((a + b) / 2, 2, B.z0 - 1.2, b - a, 4, 2, wood).box((a + b) / 2, 6.6, B.z0 - 0.9, b - a, 5.2, 1.6, '#c9d6f4');
  for (const x of [B.x0 - 1.2, B.x1 + 1.2]) k.box(x, 2, B.z0 + D / 2, 2, 4, D, wood).box(x, 6.6, B.z0 + D / 2, 1.8, 5.2, D, '#c9d6f4').cyl(x, 8, B.z0 - 1, 1.8, 1.8, 16, wood).ball(x, 17, B.z0 - 1, 2.4, '#ffc42e');
  k.round(xm, 22, B.z1 - 1.6, W + 6, 40, 3, 1.4, wood);
  for (let i = 0; i < 6; i++) k.box(xm - W / 2 + 7 + i * ((W - 14) / 5), 28, B.z1 - 3.3, 3, 20, 0.8, '#d3a06c');
  for (const p of course.pillows) k.add(new THREE.SphereGeometry(1, 18, 12), '#f6f3ff', mat4(p.x, B.h + p.h * 0.46, p.z, 0, 0, 0, p.w * 1.06, p.h * 0.62, p.d * 1.15));
  for (const d of course.decks.filter((e) => e.kind === 'blanket')) k.within(deckMat(d), (q) => q.cyl(0, 0, 0, 1.15, 1.15, d.hz * 2, '#c96f86', 10, Math.PI / 2));
  // The storybook: covers either side of the page, and a spine at the bottom.
  for (const d of course.decks.filter((e) => e.kind === 'cover')) k.within(deckMat(d), (q) => q.box(0, 0, 0, 1, d.hy * 2, d.hz * 2, '#3a7ad0'));
  const slope = Math.atan2(B.h, K.z1 - K.z0);
  k.within(mat4(0, B.h / 2 - 1.2, (K.z0 + K.z1) / 2, -slope), (q) => q.box(0, 0, 0, K.hw * 2 + 1, 1.9, (K.z1 - K.z0) / Math.cos(slope) - 1, '#2c5ea8'));
  // The toy rabbit on the quilt.
  const r = course.bunny;
  k.within(mat4(r.x, B.h, r.z, 0, 2.6, 0), (q) => {
    q.ball(0, 3, 0, 3.2, '#e9dff2', 1.05).ball(0, 7.4, 0.4, 2.4, '#e9dff2').ball(0, 7, 2.5, 0.5, '#ff9ab0');
    for (const s of [-1, 1]) q.ball(s * 1.1, 11.6, 0, 0.9, '#e9dff2', 3.2).ball(s * 0.9, 7.9, 2.4, 0.32, '#22242c').ball(s * 1.9, 0.9, 2, 1.2, '#e9dff2', 0.7, 1.6);
  });
  group.add(k.mesh());

  // Glow stars up the page, lighting in a running sweep.
  const S = course.stars, list = [], geo = starShape(1.7);
  for (let i = 0; i < 6; i++) {
    const z = S.z0 + 4 + i * 5.2, m = new THREE.Mesh(geo, glow('#ffe36b', { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    m.position.set(0, course.heightAt(0, z) + 0.12, z); m.rotation.x = -Math.PI / 2 - (z > K.z0 ? slope : 0); group.add(m); list.push(m);
  }
  for (const [x, flip] of [[-6.6, 0], [6.6, 1]]) {
    const page = label(5, 26, (c, w, h) => { c.fillStyle = '#f7efd8'; c.fillRect(0, 0, w, h); c.fillStyle = '#b9a98a'; for (let i = 0; i < 26; i++) if (i % 7 !== 6) c.fillRect(w * 0.12, 20 + i * (h / 26.6), w * (0.5 + ((i * 5 + flip * 3) % 7) * 0.04), h * 0.012); });
    const z = (K.z0 + K.z1) / 2; page.position.set(x, course.heightAt(0, z) + 0.08, z); page.rotation.set(-Math.PI / 2 - slope, 0, Math.PI); group.add(page);
  }
  return list;
}

function railway(course, group) {
  const T = course.rail, k = new Kit(), n = 56;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; k.box(T.x + Math.sin(a) * T.r, 0.08, T.z + Math.cos(a) * T.r, 4.6, 0.16, 1, '#a8744a', 0, a, 0); }
  for (const s of [-1.3, 1.3]) k.add(new THREE.TorusGeometry(T.r + s, 0.16, 5, 96), '#d8dde8', mat4(T.x, 0.24, T.z, Math.PI / 2));
  group.add(k.mesh({ outline: 0, shadow: false }));

  group.add(dish(T.x, T.z, 0.01, course.rugR, () => -0.04, (r) => (r > 27.9 || (r > 12.4 && r < 17) ? '#f2d58a' : r < 12.4 ? '#4f86c0' : '#c85f72'), 20));

  const g = new THREE.Group(); g.position.set(T.x, 0, T.z);
  const t = new Kit(), wheels = (q, c) => { for (const x of [-1.6, 1.6]) for (const z of [-0.55, 0.55]) q.cyl(x, 0.95, z * c.hz, 0.85, 0.85, 0.5, '#2b2f3a', 12, 0, 0, Math.PI / 2); };
  course.train.cars.forEach((c, i) => {
    // +z is forwards for each vehicle, along the track.
    t.within(mat4(Math.sin(c.a) * T.r, 0, Math.cos(c.a) * T.r, 0, c.a + Math.PI / 2, 0), (q) => {
      wheels(q, c);
      if (c.kind === 'engine') {
        q.box(0, 1.5, 0, 3.6, 0.9, 6.4, '#2b2f3a').cyl(0, 3.2, 1, 1.35, 1.35, 4, '#e0453a', 14, Math.PI / 2).cyl(0, 3.2, 3.05, 1.42, 1.42, 0.4, '#ffc42e', 14, Math.PI / 2);
        q.box(0, 3.7, -1.9, 3.5, 3.8, 2.6, '#3a7ad0').box(0, 5.8, -1.9, 4, 0.5, 3.2, '#ffc42e').box(0, 4.3, -1.9, 3.6, 1.2, 1.4, '#cfe8ff').cyl(0, 5.2, 2, 0.75, 0.45, 1.6, '#2b2f3a', 10).ball(0, 4.7, 0.4, 0.6, '#ffc42e');
        q.box(0, 1.1, 3.3, 3.6, 1, 0.5, '#ffc42e');
      } else {
        const col = ['#ffc42e', '#3f9d5b', '#f07a2a'][i - 1];
        q.box(0, 1.5, 0, 3.4, 0.6, 5.2, '#2b2f3a').box(0, 2.6, 0, 3.7, 1.9, 5, col).box(0, 3.55, 0, 3, 0.1, 4.3, '#2b2f3a');
        for (let j = 0; j < 4; j++) q.ball((j % 2 ? 0.7 : -0.7), 3.7, -1.5 + j, 0.75, BRICKS[(i + j) % 5]);
        q.box(0, 1.4, 3, 0.4, 0.3, 1.4, '#8a8f98');
      }
    });
  });
  g.add(t.mesh());
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), glow('#fff3b0'));
  const e = course.train.cars[0]; lamp.position.set(Math.sin(e.a + 0.17) * T.r, 3.2, Math.cos(e.a + 0.17) * T.r); g.add(lamp);
  const beam = new THREE.PointLight(0xfff0b0, 60, 22, 1.6); beam.position.set(Math.sin(e.a + 0.32) * T.r, 3, Math.cos(e.a + 0.32) * T.r); g.add(beam);
  group.add(g);
  return g;
}

function toys(course, group) {
  const k = new Kit(), t = course.teddy, fur = '#b5793f', pale = '#e6bd84', G = course.toys;
  k.within(mat4(t.x, 0, t.z, 0, Math.PI, 0), (q) => {
    q.ball(0, 5.2, 0, 5.2, fur, 1.05).ball(0, 5, 2.6, 3.5, pale, 1.1, 0.85).ball(0, 12.8, 0.3, 3.9, fur).ball(0, 11.9, 3.4, 1.7, pale, 0.85).ball(0, 12.5, 4.9, 0.6, '#2b2f3a', 0.8);
    for (const s of [-1, 1]) {
      q.ball(s * 3, 16, 0, 1.5, fur).ball(s * 3, 16, 0.8, 0.9, pale).ball(s * 1.5, 13.6, 3.6, 0.5, '#22242c');
      q.ball(s * 4.2, 1.9, 3.2, 1.9, fur, 0.95, 1.5).ball(s * 4.2, 2, 5.6, 1.3, pale, 1, 0.4).ball(s * 5, 7, 1.4, 1.6, fur, 1.8);
    }
    for (const s of [-1, 1]) q.add(new THREE.ConeGeometry(1.2, 2.4, 6), '#e0453a', mat4(s * 1.2, 9.4, 4, 0, 0, s * Math.PI / 2));
    q.ball(0, 9.4, 4.2, 0.7, '#c22f26');
  });
  let n = 0;
  for (const d of course.decks) if (d.kind === 'brick') brickWall(k, d, n++);
  const B = G.box;
  k.box(B.x, B.hy, B.z, B.hx * 2, B.hy * 2, B.hz * 2, '#d8934a').box(B.x, B.hy * 2 + 0.3, B.z, B.hx * 2 + 1.4, 1.4, B.hz * 2 + 1.4, '#3a7ad0').box(B.x + B.hx - 1, B.hy * 2 + 8, B.z, 1.6, 16, B.hz * 2 + 1.4, '#3a7ad0');
  k.ball(B.x - 4, B.hy * 2 + 2.6, B.z - 3, 3.4, '#e0453a').box(B.x + 3, B.hy * 2 + 3, B.z + 3, 5, 5, 5, '#ffc42e', 0.3, 0.5, 0.2).cyl(B.x - 3, B.hy * 2 + 4, B.z + 5, 0.8, 0.8, 9, '#3f9d5b', 8, 0.4, 0, 0.5);
  const b = G.ball;
  k.add(new THREE.SphereGeometry(b.r, 24, 14), (x, y, z) => ['#e0453a', '#ffffff', '#3a7ad0', '#ffffff', '#ffc42e', '#ffffff'][Math.floor(((Math.atan2(z - b.z, x - b.x) + Math.PI) / (Math.PI * 2)) * 5.999)], mat4(b.x, b.r, b.z));
  G.blocks.forEach(([x, z, h, y = 0], i) => k.round(x, y + h, z, h * 2, h * 2, h * 2, 0.7, ['#f2dfb8', '#f7e8c8', '#ecd3a4'][i]));
  const l = G.lamp;
  k.cyl(l.x, 1, l.z, 5, 6, 2, '#e9e2f2').cyl(l.x, 7, l.z, 1, 1, 12, '#e9e2f2', 8);
  group.add(k.mesh());
  G.blocks.forEach(([x, z, h, y = 0], i) => {
    for (const [dz, dx, ry] of [[-h - 0.05, 0, Math.PI], [0, h + 0.05, Math.PI / 2]]) {
      const f = label(h * 1.5, h * 1.5, (c, w) => { c.fillStyle = '#f7e8c8'; c.fillRect(0, 0, w, w); c.strokeStyle = BRICKS[i]; c.lineWidth = 16; c.strokeRect(10, 10, w - 20, w - 20); words(c, 'PAR'[i], w / 2, w * 0.54, 170, BRICKS[i]); });
      f.position.set(x + dx, y + h, z + dz); f.rotation.y = ry; group.add(f);
    }
  });
  // The night-light: a glowing globe by the bed, which lights the whole far end of the room.
  const globe = new THREE.Mesh(new THREE.SphereGeometry(7, 20, 14), glow('#ffe2a0')); globe.position.set(l.x, 19, l.z); group.add(globe);
  const light = new THREE.PointLight(0xffc070, 900, 130, 1.5); light.position.set(l.x - 9, 24, l.z - 6); group.add(light);
  return light;
}

export default function build(course) {
  const group = new THREE.Group();
  room(course, group);
  const stars = bed(course, group), train = railway(course, group), light = toys(course, group);
  // A soft second light over the play mat keeps the first shot readable.
  const near = new THREE.PointLight(0xffd9a8, 420, 90, 1.5); near.position.set(-30, 26, 12); group.add(near);
  return {
    group,
    update(time, tick) {
      train.rotation.y = moverAngle(course.movers[0], tick ?? time * 60);
      light.intensity = 900 + Math.sin(time * 1.7) * 40;
      stars.forEach((s, i) => { const on = (Math.floor(time * 7) - i) % stars.length === 0; s.material.color.set(on ? '#ffffff' : '#ffd84a'); s.scale.setScalar(on ? 1.18 : 1); });
    },
  };
}
