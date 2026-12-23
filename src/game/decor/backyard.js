// Backyard scenery: fence, hose, sprinkler, paddling pool, gnomes and picnic things. Colliders and the sprinkler's
// push live in shared/courses/backyard.js; this only draws.
import * as THREE from 'three';
import { mat4 } from '../toon.js';
import { Kit, deckMat, glow, dish } from '../household-kit.js';

function fence(course, group) {
  const Y = course.yard, k = new Kit(), H = 30;
  const plank = (x, z, ry, i) => k.within(mat4(x, 0, z, 0, ry, 0), (q) => {
    const c = ['#c08a54', '#b47e4a', '#c9945e'][i % 3];
    q.box(0, H / 2 - 4, 0, 7.4, H, 1.2, c).add(new THREE.CylinderGeometry(0, 5.2, 4, 4), c, mat4(0, H - 2, 0, 0, Math.PI / 4, 0, 1, 1, 0.16));
  });
  let i = 0;
  for (let x = Y.x0 + 4; x < Y.x1; x += 8) { plank(x, Y.z0 - 0.6, 0, i++); plank(x, Y.z1 + 0.6, 0, i++); }
  for (let z = Y.z0 + 4; z < Y.z1; z += 8) { plank(Y.x0 - 0.6, z, Math.PI / 2, i++); plank(Y.x1 + 0.6, z, Math.PI / 2, i++); }
  group.add(k.mesh({ outline: 0.08 }));

  // Over the fence: the house behind the tee, the shed past the green and the neighbours' trees.
  const h = new Kit(), xm = (Y.x0 + Y.x1) / 2;
  h.cyl(xm, -8, 70, 700, 700, 8, '#6fa648', 24);
  h.box(xm, 50, -150, 210, 130, 60, '#f2dcc0').add(new THREE.CylinderGeometry(0, 150, 60, 4), '#a8503c', mat4(xm, 145, -150, 0, Math.PI / 4, 0, 1, 1, 0.5));
  for (const x of [-46, 28, 102]) h.box(x, 76, -119.5, 34, 40, 2, '#ffffff').box(x, 76, -118.6, 29, 35, 1, '#ffe08a');
  h.box(xm, 20, -119.5, 40, 74, 2, '#4a8a84');
  h.box(74, 26, 236, 70, 66, 50, '#8f5a3a').add(new THREE.CylinderGeometry(0, 58, 28, 4), '#5d6670', mat4(74, 73, 236, 0, Math.PI / 4, 0, 1, 1, 0.8)).box(74, 20, 210.6, 24, 50, 1, '#6f4329');
  for (const [x, z, s] of [[-130, 20, 1.2], [-150, 120, 1.5], [-90, 230, 1.3], [0, 260, 1.1], [150, 240, 1.4], [190, 140, 1.5], [185, 30, 1.2]]) {
    h.cyl(x, 20 * s, z, 6 * s, 8 * s, 60 * s, '#7a5230', 8);
    for (const [dx, dy, dz, r] of [[0, 70, 0, 30], [18, 58, 8, 22], [-18, 60, -6, 23]]) h.add(new THREE.IcosahedronGeometry(r * s, 1), '#6aa03c', mat4(x + dx * s, dy * s, z + dz * s));
  }
  group.add(h.mesh({ outline: 0, shadow: false }));
}

function hose(course, group) {
  const k = new Kit();
  for (const run of course.hoseRuns) {
    if (run.length < 2) continue;
    k.tube(run.map(([x, z]) => [x, 1.1, z]), course.hoseR, '#3fb873', run.length * 2, 10);
    // Brass couplings at the ends.
    for (const [a, b] of [[run[0], run[1]], [run.at(-1), run.at(-2)]]) k.cyl(a[0], 1.1, a[1], 1.5, 1.5, 3, '#e8b84a', 10, Math.PI / 2, 0, Math.PI - Math.atan2(b[0] - a[0], b[1] - a[1]));
  }
  // The pool's inflated ring.
  course.decks.filter((d) => d.kind === 'ring').forEach((d, i) => k.within(deckMat(d), (q) => q.cyl(0, 0, 0, 1.4, 1.4, d.hz * 2, Math.floor(i / 2) % 2 ? '#ffffff' : '#ff7a5a', 10, Math.PI / 2)));
  group.add(k.mesh());
}

function sprinkler(course, group) {
  const S = course.sprinkler, k = new Kit();
  k.cyl(0, 0.4, 0, 2.4, 2.8, 0.8, '#39424e').cyl(0, 1.7, 0, 0.8, 1.1, 2, '#f2a33c', 10);
  const base = k.mesh(); base.position.set(S.x, 0, S.z); group.add(base);
  const head = new THREE.Group(); head.position.set(S.x, 0, S.z);
  const a = new Kit(), spray = [];
  a.ball(0, 2.9, 0, 1.1, '#e4574a');
  for (let j = 0; j < S.jets; j++) a.within(mat4(0, 0, 0, 0, (-j * Math.PI * 2) / S.jets, 0), (q) => q.cyl(1.7, 3.2, 0, 0.35, 0.5, 2.6, '#e8b84a', 8, 0, 0, -Math.PI / 2 + 0.35));
  head.add(a.mesh());
  const drop = new THREE.IcosahedronGeometry(0.32, 0), wet = glow('#c8f0ff', { transparent: true, opacity: 0.85 });
  const N = 90, drops = new THREE.InstancedMesh(drop, wet, N * S.jets);
  drops.frustumCulled = false;
  head.add(drops);
  for (let j = 0; j < S.jets; j++) {
    // The patch of lawn being soaked, which is exactly where the water pushes a ball.
    const fan = new THREE.Mesh(new THREE.RingGeometry(2.6, S.r, 10, 1, (-j * Math.PI * 2) / S.jets - S.half, S.half * 2), glow('#bfeaff', { transparent: true, opacity: 0.34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    fan.rotation.x = -Math.PI / 2; fan.position.y = 0.08; head.add(fan); spray.push(fan);
  }
  group.add(head);
  const m = new THREE.Matrix4();
  return (time, tick) => {
    head.rotation.y = -course.sprinklerAngle(tick ?? time * 60); // atan2(z, x) turns the other way from rotation.y
    for (let j = 0; j < S.jets; j++) for (let i = 0; i < N; i++) {
      const u = (i / N + time * 1.3) % 1, w = (((i * 37) % 11) / 11 - 0.5) * 2, r = 2 + u * (S.r - 2) * (0.92 + ((i * 13) % 7) * 0.012);
      const b = (j * Math.PI * 2) / S.jets + w * S.half * u;
      const y = 3.6 + u * 11 - u * u * 14.4, s = 0.7 + ((i * 5) % 6) * 0.12;
      m.makeScale(s, s, s).setPosition(Math.cos(b) * r, Math.max(0.1, y), Math.sin(b) * r);
      drops.setMatrixAt(j * N + i, m);
    }
    drops.instanceMatrix.needsUpdate = true;
  };
}

function gnome(k, x, y, z, v) {
  const coat = ['#3a7ad0', '#c8453a', '#3f9d5b', '#8a5ac0'][v], hat = ['#e0453a', '#3f9d5b', '#e0a02a', '#3a7ad0'][v];
  k.within(mat4(x, y, z, 0, Math.PI + 0.3 * (v - 1.5), 0), (q) => {
    q.cyl(0, 0.3, 0, 1.9, 2, 0.6, '#8a8f98').round(-0.7, 0.9, 0.5, 1.2, 0.9, 2, 0.3, '#4a3426').round(0.7, 0.9, 0.5, 1.2, 0.9, 2, 0.3, '#4a3426');
    q.cyl(0, 2.3, 0, 1.1, 1.6, 2.6, coat, 12).torus(0, 1.8, 0, 1.5, 0.2, '#3a2a1c').ball(0, 4, 0, 1.15, '#f2bd94');
    q.add(new THREE.ConeGeometry(1.05, 2.3, 10), '#ffffff', mat4(0, 3, 0.55, Math.PI - 0.25)).ball(0, 4.05, 1.15, 0.36, '#e89070');
    q.add(new THREE.ConeGeometry(1.35, 3.6, 12), hat, mat4(0, 6.1, -0.1, -0.12));
    for (const s of [-1, 1]) q.ball(s * 0.42, 4.4, 1, 0.16, '#22242c').ball(s * 1.5, 2.7, 0.4, 0.5, coat, 1.6);
  });
}

export default function build(course) {
  const group = new THREE.Group(), k = new Kit();
  fence(course, group);
  hose(course, group);
  const spin = sprinkler(course, group);
  for (const g of course.gnomes) gnome(k, g.x, g.y, g.z, g.v);
  // Flowerpots, each with one enormous bloom.
  course.pots.forEach((p, i) => {
    const c = ['#ffd23f', '#ff7ab0', '#ff8a3d', '#ffffff', '#b07af0'][i % 5], r = p.r, H = r * 1.7, top = H + 15 + (i % 3) * 4;
    k.lathe(p.x, p.y - 0.4, p.z, [[0, 0], [r * 0.72, 0], [r * 0.95, H * 0.8], [r * 1.08, H * 0.8], [r * 1.08, H], [r * 0.9, H], [r * 0.85, H - 1]], '#c8693f', 14).cyl(p.x, p.y + H - 1.2, p.z, r * 0.88, r * 0.88, 0.5, '#5a3d28');
    k.tube([[p.x, p.y + H - 1, p.z], [p.x + 1, p.y + (H + top) / 2, p.z], [p.x, p.y + top, p.z]], 0.55, '#4f9a3c', 10, 6);
    for (const s of [-1, 1]) k.ball(p.x + s * 2.4, p.y + H + 4 + s, p.z, 2.4, '#5fb04a', 0.25, 0.55);
    k.within(mat4(p.x, p.y + top, p.z, -0.35, Math.atan2(20 - p.x, 60 - p.z), 0), (q) => {
      for (let j = 0; j < 10; j++) { const a = (j / 10) * Math.PI * 2; q.add(new THREE.SphereGeometry(1, 8, 6), c, mat4(Math.cos(a) * 3.6, Math.sin(a) * 3.6, 0, 0, 0, a, 2.3, 1.1, 0.4)); }
      q.ball(0, 0, 0.2, 2.2, i % 5 === 0 ? '#6b4423' : '#ffc42e', 1, 0.5);
    });
  });
  // A picnic basket and a sandwich beside the blanket.
  const B = course.basket;
  k.within(mat4(B.x, B.y, B.z), (q) => {
    q.box(0, 3.5, 0, 12, 7, 9, (x, y, z) => ((Math.floor(y * 1.2) + Math.floor((x + z) / 1.5)) & 1 ? '#c9954f' : '#b5803c')).box(0, 7.4, 0, 12.6, 0.9, 9.6, '#a8712f').torus(0, 7.4, 0, 5.2, 0.5, '#a8712f', 0, 0, 0, Math.PI);
    q.box(-3, 8, 1, 5, 0.3, 11, '#e23b34');
  });
  // Clean round edges for the pool and the blanket.
  const W = course.pool, H = course.hole;
  group.add(dish(W.x, W.z, W.r - 1.4, W.r + 1.5, (r) => (r < W.r ? course.heightAt(W.x + r, W.z) : 0), () => '#f4fbff', 3));
  group.add(dish(H.x, H.z, 15.6, 17.8, () => 0, () => '#fff1e0', 1));
  const L = course.ladybird;
  k.within(mat4(L.x, L.y, L.z, 0, 2.4, 0), (q) => {
    q.ball(0, 1, 0, 3, '#e0352b', 0.85).ball(0, 1, 2.3, 1.7, '#22242c').box(0, 3.45, -0.4, 0.2, 0.3, 4, '#22242c');
    for (const [x, y, z] of [[1.6, 2.8, 0.6], [-1.6, 2.8, 0.6], [1.7, 2.6, -1.4], [-1.7, 2.6, -1.4]]) q.ball(x, y, z, 0.6, '#22242c', 0.6);
    for (const s of [-1, 1]) q.ball(s * 0.7, 1.7, 3.6, 0.42, '#ffffff').tube([[s * 0.5, 2, 3], [s * 1, 3.4, 3.8], [s * 1.5, 3.8, 4.6]], 0.12, '#22242c', 6, 5);
  });
  group.add(k.mesh());

  // A paper boat on the pool and butterflies about the flowers.
  const P = course.pool, boat = new Kit();
  boat.add(new THREE.ConeGeometry(2.6, 3.4, 4), '#ffffff', mat4(0, 1.4, 0, 0, 0, 0, 0.5, 1, 1)).box(0, 0.1, 0, 2.2, 1.4, 7, '#f3f6fa');
  const ship = boat.mesh(); group.add(ship);
  const flies = [['#ff8a3d', 10, 100], ['#7ab8ff', 84, 90], ['#ffd23f', -22, 50]].map(([c, x, z], i) => {
    const g = new THREE.Group(), wings = [-1, 1].map((s) => {
      const w = new Kit(); w.ball(s * 1.5, 0, 0.5, 1.4, c, 0.08).ball(s * 1.2, 0, -1, 1, c, 0.08);
      const m = w.mesh({ outline: 0 }); g.add(m); return { m, s };
    });
    const b = new Kit(); b.cyl(0, 0, 0, 0.2, 0.3, 3, '#2b2f3a', 6, Math.PI / 2); g.add(b.mesh({ outline: 0 }));
    group.add(g);
    return { g, wings, x, z, i };
  });
  return {
    group,
    update(time, tick) {
      spin(time, tick);
      ship.position.set(P.x + 5 + Math.sin(time * 0.3) * 3, P.level + Math.sin(time * 1.3) * 0.12, P.z - 3 + Math.cos(time * 0.23) * 4);
      ship.rotation.set(Math.sin(time * 1.1) * 0.06, time * 0.12, 0);
      for (const f of flies) {
        const a = time * 0.35 + f.i * 2;
        f.g.position.set(f.x + Math.cos(a) * 12, 10 + Math.sin(time * 1.4 + f.i) * 2.5, f.z + Math.sin(a) * 12);
        f.g.rotation.y = -a;
        for (const { m, s } of f.wings) m.rotation.z = s * (0.5 + Math.sin(time * 14 + f.i) * 0.7);
      }
    },
  };
}
