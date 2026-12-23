// Bathroom scenery: wash basin, towel, flannel walls, the spinning toothbrush, ducks, bath and shower. Colliders and
// the whirlpool live in shared/courses/bathroom.js; this only draws.
import * as THREE from 'three';
import { mat4 } from '../toon.js';
import { moverAngle } from '../../../shared/sim.js';
import { Kit, deckMat, roomWall, puddle, label, words, puffs, glow, windowPane, dish } from '../household-kit.js';

function duck(k, d) {
  k.within(mat4(d.x, 0, d.z, 0, d.rot, 0, d.s), (q) => {
    q.ball(0, 2.2, 0, 3.1, '#ffd23f', 0.78, 1.15).add(new THREE.ConeGeometry(1.4, 2.6, 8), '#ffd23f', mat4(0, 3.4, -3.3, -0.9)).ball(0, 5.4, 1.4, 2, '#ffd23f');
    q.ball(0, 5.1, 3.5, 0.95, '#ff8a2a', 0.45, 1.1, 1.2);
    for (const s of [-1, 1]) q.ball(s * 1, 6, 2.9, 0.38, '#22242c').ball(s * 2.7, 2.6, -0.2, 1.5, '#ffc21e', 0.7, 1.3, 0.4);
  });
}

function room(course, theme, group) {
  const R = course.room, k = new Kit(), H = 100;
  const tiles = (u, v) => (v > 4 ? '#eaf7f8' : v === 4 ? '#4fb0b8' : (u + v) & 1 ? '#cfeaf0' : '#bfe0e8');
  roomWall(k, '+x', R.x0, R.z0, R.z1, 0, H, 10, tiles);
  roomWall(k, '-x', R.x1, R.z0, R.z1, 0, H, 10, tiles);
  roomWall(k, '+z', R.z0, R.x0, R.x1, 0, H, 10, tiles);
  roomWall(k, '-z', R.z1, R.x0, R.x1, 0, H, 10, tiles);
  windowPane(k, group, 14, 66, R.z1 - 0.3, 44, 34, Math.PI, theme.night ? '#22306a' : '#dff6ff');
  // Towel rail on the right-hand wall.
  k.cyl(R.x0 + 4, 56, 40, 0.9, 0.9, 50, '#c8d3da', 10, Math.PI / 2).box(R.x0 + 4, 42, 40, 2.6, 30, 34, '#ffb35a').box(R.x0 + 4, 31, 40, 2.8, 3, 34, '#fff3e0');
  group.add(k.mesh({ outline: 0, shadow: false }));
}

function basin(course, group) {
  const B = course.basin, k = new Kit(), zm = (B.z0 + B.z1) / 2, D = B.z1 - B.z0, china = '#ffffff';
  for (const s of [-1, 1]) k.box(s * (B.hw + 0.2), B.h / 2 - 0.2, zm, 1.4, B.h, D + 1, china);
  k.box(0, B.h / 2 - 0.2, B.z0 - 0.2, B.hw * 2 + 1.4, B.h, 1.4, china);
  for (const s of [-1, 1]) k.box(s * (B.hw - 2.5), B.h / 2 - 0.2, B.z1 + 0.3, 5.4, B.h, 1.4, china);
  for (const d of course.decks.filter((e) => e.kind === 'lip')) k.within(deckMat(d), (q) => q.round(0, 0, 0, d.hx * 2, d.hy * 2, d.hz * 2, 0.6, '#f2fafc'));
  for (const d of course.decks.filter((e) => e.kind === 'fold')) k.within(deckMat(d), (q) => q.box(0, 0, 0, d.hx * 2, d.hy * 2, d.hz * 2, '#ff86a0'));
  // Tap and a tumbler of toothbrushes behind the tee, clear of the chase camera.
  k.cyl(0, B.h + 3, B.z0 - 5, 2, 2.6, 10, '#c8d3da').tube([[0, B.h + 8, B.z0 - 5], [-1, B.h + 13, B.z0 - 5], [-6, B.h + 14, B.z0 - 5], [-9, B.h + 10, B.z0 - 5]], 1.4, '#c8d3da', 18, 10);
  k.box(0, B.h / 2 - 1, B.z0 - 8, B.hw * 2 + 14, B.h + 1, 15, '#e8f3f6');
  k.cyl(18, B.h + 4.5, B.z0 - 8, 4.4, 3.8, 10, '#4fb0b8', 14);
  for (const [dx, c, r] of [[-1.6, '#ff7a5a', 0.2], [1.8, '#8a78e0', -0.22]]) k.cyl(18 + dx, B.h + 13, B.z0 - 8, 0.6, 0.6, 17, c, 8, 0, 0, r).box(18 + dx - r * 9, B.h + 22, B.z0 - 8, 1.6, 4, 1.8, '#ffffff', 0, 0, r);
  // The towel's fringe at the bottom.
  const T = course.towel;
  for (let x = -T.hw + 1; x < T.hw; x += 1.6) k.box(x, 0.12, T.z1 + 0.8, 0.8, 0.24, 2.2, '#ff86a0');
  group.add(k.mesh());
}

function floorThings(course, group) {
  const k = new Kit(), pastel = ['#ffb35a', '#8fd3a8', '#ff9eb0', '#a9a4ec'];
  // Rolled flannels: each long wall is a row of rolls laid end to end.
  let n = 0;
  for (const d of course.decks.filter((e) => e.kind === 'flannel')) {
    const L = d.hz * 2, m = Math.max(1, Math.round(L / 9)), l = L / m;
    k.within(deckMat(d), (q) => { for (let i = 0; i < m; i++) { const z = -L / 2 + (i + 0.5) * l; q.cyl(0, 0, z, 1.2, 1.2, l - 0.25, pastel[n++ % 4], 12, Math.PI / 2); for (const s of [-1, 1]) q.cyl(0, 0, z + s * (l / 2 - 0.1), 0.6, 0.6, 0.12, '#ffffff', 10, Math.PI / 2); } });
  }
  for (const d of course.decks.filter((e) => e.kind === 'kerb')) k.within(deckMat(d), (q) => q.box(0, 0, 0, d.hx * 2, d.hy * 2, d.hz * 2, '#ffffff'));
  for (const d of course.ducks) duck(k, d);
  const G = course.things, b = G.bottle;
  k.cyl(b.x, 8, b.z, 5, 5, 16, '#8a78e0', 16).cyl(b.x, 17, b.z, 2.4, 5, 2.4, '#8a78e0', 16).cyl(b.x, 20, b.z, 2, 2, 4, '#ffffff', 12);
  k.round(G.soap.x, G.soap.hy, G.soap.z, G.soap.hx * 2, G.soap.hy * 2, G.soap.hz * 2, 1.6, '#ff9ed0');
  // The bath, brimming with foam, with the biggest duck of all.
  const t = G.bath, xm = (t.x0 + t.x1) / 2, zm = (t.z0 + t.z1) / 2, W = t.x1 - t.x0, D = t.z1 - t.z0;
  k.round(xm, t.h / 2 + 1, zm, W, t.h - 2, D, 5, '#fbfeff').round(xm, t.h - 0.5, zm, W + 1.5, 3, D + 2, 1.4, '#eef7fa');
  for (const z of [t.z0 + 9, t.z1 - 9]) k.ball(t.x0 + 4, 2, z, 3, '#e8b84a');
  for (let i = 0; i < 40; i++) k.add(new THREE.IcosahedronGeometry(2.4 + (i % 4), 1), '#ffffff', mat4(t.x0 + 5 + ((i * 17) % 23), t.h + 0.6 + ((i * 7) % 3), t.z0 + 6 + ((i * 29) % 71), i));
  k.within(mat4(xm - 3, t.h - 0.5, zm + 14), (q) => duck(q, { x: 0, z: 0, rot: -2, s: 2.6 }));
  k.cyl(t.x1 - 2, t.h + 8, zm - 26, 1.4, 1.4, 16, '#c8d3da', 10).cyl(t.x1 - 6, t.h + 15, zm - 26, 1.4, 1.4, 9, '#c8d3da', 10, 0, 0, Math.PI / 2);
  const o = G.toilet;
  k.lathe(o.x, 0, o.z, [[0, 0], [7, 0], [6, 7], [11, 16], [12, 18], [12, 20], [0, 20.4]], '#ffffff', 20).box(o.x + 13, 26, o.z, 11, 28, 26, '#ffffff').box(o.x + 13, 40.6, o.z, 12, 2, 28, '#eef7fa');
  group.add(k.mesh());

  // The cardboard tube, open at both ends.
  const u = course.tube, tube = new Kit();
  tube.within(mat4(u.x, u.r - 0.5, u.z, 0, u.yaw, 0), (q) => {
    q.add(new THREE.CylinderGeometry(u.r + 0.1, u.r + 0.1, u.len, 20, 1, true), '#c99a62', mat4(0, 0, 0, Math.PI / 2));
    for (const s of [-1, 1]) q.add(new THREE.TorusGeometry(u.r, 0.32, 6, 24), '#e8c594', mat4(0, 0, (s * u.len) / 2));
  });
  group.add(tube.mesh({ side: THREE.DoubleSide, outline: 0 }));
  const tag = label(7, 9, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); words(c, 'SUDSY', w / 2, h * 0.3, 62, '#8a78e0'); words(c, 'SHAMPOO', w / 2, h * 0.52, 44, '#ff86a0'); words(c, 'for clean shots', w / 2, h * 0.75, 28, '#4a5570'); });
  tag.position.set(b.x + 3.6, 8.5, b.z - 3.7); tag.rotation.y = Math.PI * 0.75; group.add(tag);
}

function shower(course, group) {
  const T = course.tray, k = new Kit();
  k.cyl(T.x - 26, 32, T.z + 20, 1.1, 1.1, 64, '#c8d3da', 10).tube([[T.x - 26, 62, T.z + 20], [T.x - 20, 68, T.z + 15], [T.x - 6, 66, T.z + 4]], 1.1, '#c8d3da', 14).cyl(T.x - 3, 63, T.z + 2, 3, 8, 4, '#c8d3da', 18, 0.12, 0, -0.12);
  group.add(k.mesh());
  group.add(dish(T.x, T.z, 2.4, T.r, (r) => course.heightAt(T.x + r, T.z), (r) => (Math.floor(r / 3.6) & 1 ? '#d3e6ee' : '#edf6fa')));
  // Water falling from the shower head.
  const N = 70, rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 3, 0.16), glow('#d8f4ff', { transparent: true, opacity: 0.6 }), N);
  rain.frustumCulled = false; group.add(rain);
  // The whirlpool: three spiral arms of foam on running water.
  const W = course.whirl, arms = new THREE.Group(), pos = [];
  for (let a = 0; a < 3; a++) for (let i = 0; i < 26; i++) {
    const p = (j) => { const r = 3 + (j / 26) * (W.r - 3), t = (a / 3) * Math.PI * 2 + (1 - j / 26) * 3.4, w = 0.35 + (j / 26) * 0.75; return [r, t, w]; };
    const q = (j, s) => { const [r, t, w] = p(j), R = r + s * w; return [Math.cos(t) * R, course.heightAt(T.x + r, T.z) - course.hole.y + 0.2, Math.sin(t) * R]; };
    const A = q(i, -1), B = q(i, 1), C = q(i + 1, -1), D = q(i + 1, 1);
    pos.push(...A, ...C, ...B, ...B, ...C, ...D);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  arms.add(new THREE.Mesh(g, glow('#6cc8ea', { transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })));
  arms.position.set(T.x, course.hole.y, T.z); group.add(arms);
  const m = new THREE.Matrix4();
  return (time) => {
    arms.rotation.y = -time * 1.5;
    for (let i = 0; i < N; i++) {
      const u = (time * 1.1 + ((i * 37) % N) / N) % 1, a = i * 2.4, r = Math.sqrt((i + 0.5) / N) * 7;
      m.makeTranslation(T.x - 3 + Math.cos(a) * r * (1 + u * 0.5), 60 * (1 - u), T.z + 2 + Math.sin(a) * r * (1 + u * 0.5)); rain.setMatrixAt(i, m);
    }
    rain.instanceMatrix.needsUpdate = true;
  };
}

function toothbrush(course, group) {
  const B = course.brush, k = new Kit(), L = B.len;
  k.round(0, 1.5, -1, 1.8, 1.7, L * 2 - 2, 0.7, '#3fb8c4').round(0, 1.7, -L * 0.45, 2.4, 2.2, L * 0.9, 0.9, '#ffffff').box(0, 2.9, -L * 0.45, 1, 0.3, 2.4, '#3fb8c4');
  k.round(0, 1.5, L - 2.2, 2.4, 1.2, 4.8, 0.5, '#ffffff');
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.box(s * 0.6, 2.6, L - 4 + i * 1.15, 0.9, 1.4, 0.9, i % 2 ? '#3fb8c4' : '#ff86a0');
  const m = k.mesh(); m.position.set(B.x, 0, B.z); group.add(m);
  // A faint ring marks its sweep.
  const ring = new THREE.Mesh(new THREE.RingGeometry(L - 0.3, L + 0.2, 48), glow('#ffffff', { transparent: true, opacity: 0.6, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(B.x, 0.06, B.z); group.add(ring);
  return m;
}

export default function build(course, theme) {
  const group = new THREE.Group();
  room(course, theme, group);
  basin(course, group);
  floorThings(course, group);
  const pour = shower(course, group), brush = toothbrush(course, group);
  for (const b of course.suds) {
    group.add(puddle(b, '#ffffff', 0.05, { transparent: true, opacity: 0.8 }));
    const k = new Kit();
    // Foam round the rim only, small enough to drive over.
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, r = b.r * (0.86 + (i % 3) * 0.05); k.add(new THREE.IcosahedronGeometry(0.4 + (i % 4) * 0.14, 1), '#ffffff', mat4(b.x + Math.cos(a) * r, 0.1, b.z + Math.sin(a) * r)); }
    group.add(k.mesh({ outline: 0 }));
  }
  const t = course.things.bath;
  const bubbles = [puffs({ n: 14, x: (t.x0 + t.x1) / 2, y: t.h, z: (t.z0 + t.z1) / 2, spread: 34, rise: 40, size: 1.1, opacity: 0.55, speed: 0.07, grow: 0.3, drift: [-18, 0] }),
    puffs({ n: 8, x: 8, y: 0.5, z: 104, spread: 7, rise: 14, size: 0.5, opacity: 0.6, speed: 0.13, grow: 0.3 })];
  for (const b of bubbles) group.add(b.group);
  return {
    group,
    update(time, tick) {
      pour(time);
      for (const b of bubbles) b.update(time);
      brush.rotation.y = moverAngle(course.movers[0], tick ?? time * 60);
    },
  };
}
