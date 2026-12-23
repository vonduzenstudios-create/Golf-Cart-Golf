// Kitchen Counter scenery: cupboards, splashback, sink and tap, the toaster and the breakfast things. Colliders live
// in shared/courses/kitchen.js; this only draws.
import * as THREE from 'three';
import { mat4 } from '../toon.js';
import { Kit, deckMat, roomWall, puddle, label, words, puffs, glow, windowPane, dish } from '../household-kit.js';

const FLOOR = -60;

function room(course, theme, group) {
  const T = course.top, k = new Kit();
  // The rest of the kitchen, a long way down and across.
  k.add(new THREE.PlaneGeometry(520, 560, 26, 28), (x, y, z) => ((Math.floor(x / 20) + Math.floor(z / 20)) & 1 ? '#f0e6d4' : '#c98f6a'), mat4(-210, FLOOR, 92, -Math.PI / 2));
  roomWall(k, '-x', T.x1 + 0.01, -190, 380, 36, 170, 30, '#ffe3b0');
  roomWall(k, '-x', T.x1, T.z0, T.z1, 0, 36, 6, (u, v) => ((u + v) & 1 ? '#a9d3d8' : '#d6ecec'));
  roomWall(k, '+x', -330, -190, 380, FLOOR, 170, 40, '#ffd9a0');
  roomWall(k, '-z', 380, -330, 34, FLOOR, 170, 40, '#f7cf98');
  roomWall(k, '+z', -190, -330, 34, FLOOR, 170, 40, '#f7cf98');
  for (const z of [30, 190]) windowPane(k, group, -329, 50, z, 90, 80, Math.PI / 2, theme.night ? '#1c2a5c' : '#aee3ff');
  // A table and chairs in the distance.
  k.box(-190, -14, 110, 90, 5, 130, '#b87a44');
  for (const x of [-228, -152]) for (const z of [54, 166]) k.cyl(x, -38, z, 3, 3, 46, '#8f5a30');
  for (const z of [70, 145]) k.box(-128, -28, z, 34, 4, 36, '#5fa8a0').box(-111, 4, z, 4, 62, 36, '#5fa8a0');
  k.lathe(-190, -11.5, 110, [[0, 0], [12, 0], [20, 12], [18, 12], [0, 3]], '#e76f51').ball(-194, 1, 108, 8, '#8fc14e').ball(-184, 1, 114, 8, '#f2a33c');
  group.add(k.mesh({ outline: 0, shadow: false }));

  // The counter's edge and the cupboards under it.
  const f = new Kit(), L = T.z1 - T.z0, zm = (T.z0 + T.z1) / 2;
  f.box(T.x0 + 0.3, -1.6, zm, 1.4, 3, L, '#d8ccb8').box(T.x0 + 1.5, -31.5, zm, 1, 57, L, '#5e9c94');
  for (let i = 0; i < 5; i++) {
    const z = T.z0 + (i + 0.5) * (L / 5);
    f.box(T.x0 + 0.8, -11, z, 1.2, 13, L / 5 - 3, '#6fb0a7').box(T.x0 + 0.8, -38, z, 1.2, 36, L / 5 - 3, '#6fb0a7');
    f.ball(T.x0 - 0.4, -11, z, 1.6, '#f2c14e').ball(T.x0 - 0.4, -28, z + 14, 1.6, '#f2c14e');
  }
  // Cooker at the start, fridge at the end, wall cupboards above with a warm strip light.
  f.box(1, -24, T.z0 - 22, 66, 76, 44, '#39424e').box(1, 14.6, T.z0 - 22, 68, 1.4, 45, '#232a33');
  for (let i = 0; i < 4; i++) f.cyl(-18 + i * 12, 9, T.z0 + 0.4, 2, 2, 1.4, '#f4efe4', 14, Math.PI / 2);
  f.lathe(8, 15, T.z0 - 22, [[0, 0], [13, 0], [14, 14], [12.6, 14], [12, 2], [0, 2]], '#e4572e');
  f.box(3, 30, T.z1 + 24, 78, 180, 48, '#eaf3f5').box(3, 34, T.z1 - 0.1, 76, 1.2, 0.6, '#a9bcc4');
  f.round(-22, 15, T.z1 - 1.4, 2.4, 26, 2.4, 1, '#93a7b0').round(-22, 54, T.z1 - 1.4, 2.4, 26, 2.4, 1, '#93a7b0');
  for (const [x, y, c] of [[8, 20, '#ff6b5a'], [20, 24, '#ffd23f'], [14, 12, '#5fc36a']]) f.cyl(x, y, T.z1 - 0.4, 1.7, 1.7, 0.8, c, 10, Math.PI / 2);
  f.box(24, 56, zm - 8, 18, 40, L - 20, '#6fb0a7');
  for (let i = 0; i < 4; i++) f.box(14.7, 56, T.z0 + 27 + i * 53, 1, 36, 46, '#7fc0b6').ball(13.6, 42, T.z0 + 44 + i * 53, 1.5, '#f2c14e');
  group.add(f.mesh());
  const strip = new THREE.Mesh(new THREE.BoxGeometry(2, 0.8, L - 40), glow('#fff0b8'));
  strip.position.set(22, 35.8, zm - 8);
  group.add(strip);
  const note = label(15, 15, (c, w, h) => {
    c.fillStyle = '#fff6c9'; c.fillRect(0, 0, w, h);
    words(c, 'BUY', w / 2, h * 0.24, 54, '#3a6ea8'); words(c, 'more golf', w / 2, h * 0.5, 42, '#3a4150'); words(c, 'balls!', w / 2, h * 0.74, 42, '#3a4150');
  });
  note.position.set(7, 12, T.z1 - 0.15); note.rotation.y = Math.PI; note.rotation.z = 0.05;
  group.add(note);
}

function sink(course, group) {
  const k = new Kit(), steel = '#dfe7ec';
  for (const s of course.sinks) {
    const xm = (s.x0 + s.x1) / 2, zm = (s.z0 + s.z1) / 2, w = s.x1 - s.x0, d = s.z1 - s.z0;
    for (const e of [-1, 1]) k.box(xm + (e * w) / 2, 0.1, zm, 0.9, 0.35, d + 0.9, steel).box(xm, 0.1, zm + (e * d) / 2, w + 0.9, 0.35, 0.9, steel);
  }
  // The tap arches out over the left basin.
  k.cyl(29, 1, 98, 1.8, 2.4, 2, steel).tube([[29, 1, 98], [29, 16, 98], [27, 21, 98], [22, 22, 98], [18, 19.5, 98], [17.5, 16, 98]], 1.1, steel, 26, 10);
  for (const [z, c] of [[91, '#e8574a'], [105, '#4a90e2']]) k.cyl(29, 2.5, z, 1.2, 1.5, 5, steel).ball(29, 5.4, z, 1.9, c, 0.6);
  group.add(k.mesh());
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.4, 17, 8), glow('#bfeaff', { transparent: true, opacity: 0.75 }));
  jet.position.set(17.5, 7.2, 98);
  group.add(jet);

  // The chopping board: a slab under the ramp the physics uses, with a handle over the high end.
  const B = course.board, L = B.z1 - B.z0, a = Math.atan2(B.lift, L), b = new Kit();
  b.within(mat4(0, B.lift / 2, (B.z0 + B.z1) / 2, -a), (q) => {
    q.box(0, -0.75, 0, B.x1 - B.x0 + 1, 1.4, L + 0.4, (x) => ['#c98d4e', '#b87a3e', '#d49a58'][Math.floor((x + 7) / 4.6) % 3]);
    for (const s of [-1, 1]) q.box(s * (B.x1 + 0.3), -0.1, 0, 0.5, 0.5, L, '#a86c34');
  });
  group.add(b.mesh());
  return jet;
}

function toaster(course, group) {
  const T = course.toaster, k = new Kit(), xm = (T.x0 + T.x1) / 2, zm = (T.z0 + T.z1) / 2;
  for (const d of course.decks.filter((e) => e.kind === 'toaster')) {
    k.add(new THREE.BoxGeometry(d.hx * 2, d.hy * 2, d.hz * 2), '#e4574a', deckMat(d));
  }
  k.box(xm, T.h, zm, T.x1 - T.x0 + 1, 1.6, T.z1 - T.z0 + 1, '#f7f2e8');
  for (const z of [T.z0 - 0.15, T.z1 + 0.15]) {
    k.box(xm, 13.5, z, T.x1 - T.x0 - 4, 1, 0.5, '#f7f2e8');
    // Chrome frames round the two tunnels.
    for (const x of T.tunnels) {
      for (const s of [-1, 1]) k.box(x + s * (T.hw + 0.5), T.tunnelH / 2, z, 1, T.tunnelH + 1, 0.9, '#dfe7ec');
      k.box(x, T.tunnelH + 0.4, z, T.hw * 2 + 2, 1, 0.9, '#dfe7ec');
    }
  }
  k.box(T.x0 - 0.6, 11, zm, 1.6, 9, 1.6, '#39424e').round(T.x0 - 1.6, 13, zm, 3, 1.6, 4, 0.5, '#39424e');
  group.add(k.mesh());
  const toast = T.tunnels.map((x, i) => {
    const t = new Kit();
    t.round(0, 0, 0, 9, 9, 2, 0.9, '#c98a45').round(0, 0, 0, 7.6, 7.6, 2.2, 0.8, '#efc27c');
    const m = t.mesh(); m.position.set(x, T.h + 2, zm); m.userData.i = i; group.add(m);
    return m;
  });
  const coils = [];
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.4, T.z1 - T.z0 - 1), glow('#ff7a2a'));
    c.position.set(T.tunnels[0] + s * (T.hw - 0.12), 1 + i * 1.2, zm); group.add(c); coils.push(c);
  }
  // Chevrons on the counter show which slot is hot.
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 0.8), glow('#ff7a2a'));
    c.position.set(T.tunnels[0] + s * 1.2, 0.06, T.z0 - 10 + i * 3); c.rotation.y = s * 0.6; group.add(c);
  }
  return { toast, coils };
}

function breakfast(course, group) {
  const k = new Kit(), G = course.things;
  const loops = ['#f2a33c', '#e8574a', '#8fc14e', '#5fa8d8'];
  for (const h of course.hoops) k.torus(h.x, 0.95, h.z, 1.8, 0.95, loops[h.v]);
  for (const d of course.decks.filter((e) => e.kind === 'spoon')) {
    k.within(deckMat(d), (q) => {
      q.cyl(0, 0, 0.5, 0.85, 1.1, d.hz * 2 - 5, '#cf9a5c', 10, Math.PI / 2);
      q.ball(0, 0, -d.hz + 2.6, 1.6, '#dba968', 0.72, 2.1, 1.1);
    });
  }
  // The cereal box lies on its back.
  const C = course.cereal;
  k.within(mat4(C.x, C.hy, C.z, 0, C.yaw, 0), (q) => q.box(0, 0, 0, C.hx * 2, C.hy * 2, C.hz * 2, '#f2b632').box(0, 0, C.hz + 1, C.hx * 2, 0.4, 3, '#d99a20', -0.5));
  const M = G.mug;
  k.lathe(M.x, 0, M.z, [[0, 0.2], [M.r - 0.6, 0.2], [M.r, 1.4], [M.r, M.h], [M.r - 0.7, M.h], [M.r - 0.8, M.h - 2]], '#4a90e2').torus(M.x - M.r - 0.5, M.h / 2, M.z, 2.4, 0.7, '#4a90e2', 0, 0, 0);
  k.cyl(M.x, M.h - 1.6, M.z, M.r - 0.7, M.r - 0.7, 0.4, '#6b3f24');
  const K = G.kettle;
  k.lathe(K.x, 0, K.z, [[0, 0], [K.r, 0], [K.r, 2], [K.r * 0.72, K.h - 2], [K.r * 0.5, K.h], [0, K.h + 0.6]], '#58b0a6').ball(K.x, K.h + 1.4, K.z, 1.1, '#39424e');
  k.tube([[K.x - 3.4, K.h - 1, K.z], [K.x - 2.4, K.h + 5, K.z], [K.x + 2.4, K.h + 5, K.z], [K.x + 3.4, K.h - 1, K.z]], 0.6, '#39424e', 16).tube([[K.x, 5, K.z + 5], [K.x, 8, K.z + 8], [K.x, 12, K.z + 9]], 1.1, '#58b0a6', 10);
  for (const [g, c, cap] of [[G.salt, '#f7fbff', '#93a7b0'], [G.pepper, '#4a4048', '#d8dde2']]) k.cyl(g.x, 3, g.z, g.r * 0.8, g.r, 6, c, 10).ball(g.x, 6, g.z, g.r * 0.85, cap, 0.9);
  k.ball(G.apple.x, G.apple.r * 0.92, G.apple.z, G.apple.r, '#d83a34', 0.92).cyl(G.apple.x, G.apple.r * 1.95, G.apple.z, 0.25, 0.3, 2.4, '#6b4a2c', 6, 0.2).ball(G.apple.x + 1.4, G.apple.r * 2.1, G.apple.z, 1.4, '#6fb84a', 0.25, 0.6);
  k.ball(G.orange.x, G.orange.r * 0.92, G.orange.z, G.orange.r, '#f58a24').cyl(G.orange.x, G.orange.r * 1.9, G.orange.z, 0.6, 0.6, 0.3, '#5f9c3a', 5);
  k.lathe(G.egg.x, 0, G.egg.z, [[0, 0], [2.6, 0], [1.2, 1.2], [3.4, 4], [3, 4]], '#ffd23f').ball(G.egg.x, 4.6, G.egg.z, 2.9, '#f3d9bc', 1.3);
  // Knife and fork beside the plate.
  k.within(mat4(23.5, 0.25, 186), (q) => q.box(0, 0, -6, 1.6, 0.4, 10, '#3a6ea8').box(0.3, 0, 5, 2.2, 0.3, 13, '#e6edf1'));
  k.within(mat4(-23.5, 0.25, 184), (q) => { q.box(0, 0, -5, 1.6, 0.4, 12, '#3a6ea8').box(0, 0, 3.6, 4, 0.3, 5, '#e6edf1'); for (const x of [-1.6, -0.55, 0.55, 1.6]) q.box(x, 0, 8.6, 0.6, 0.3, 6, '#e6edf1'); });
  group.add(k.mesh());
  const front = label(C.hx * 1.9, C.hz * 1.9, (c, w, h) => {
    c.fillStyle = '#e8432e'; c.fillRect(0, 0, w, h * 0.42); c.fillStyle = '#f7c842'; c.fillRect(0, h * 0.42, w, h);
    words(c, 'BIRDIE', w / 2, h * 0.14, 62, '#fff', '#8f1f14'); words(c, 'LOOPS', w / 2, h * 0.3, 66, '#ffe36b', '#8f1f14');
    ['#e8574a', '#8fc14e', '#5fa8d8', '#f2a33c', '#e8574a'].forEach((col, i) => { c.strokeStyle = col; c.lineWidth = 17; c.beginPath(); c.arc(w * (0.22 + (i % 3) * 0.28), h * (0.58 + Math.floor(i / 3) * 0.2), 24, 0, 7); c.stroke(); });
    words(c, 'par-fectly crunchy', w / 2, h * 0.93, 25, '#8f1f14');
  });
  front.position.set(C.x, C.hy * 2 + 0.05, C.z); front.rotation.set(-Math.PI / 2, 0, Math.PI + C.yaw);
  group.add(front);
  const P = course.plate;
  group.add(dish(P.x, P.z, 2.4, P.r + 0.6, (r) => course.heightAt(P.x + Math.min(r, P.r + 0.5), P.z), (r) => (r > 14.5 && r < 17.5 ? '#3f86d0' : '#f2f7fb')));
  for (const b of course.spills) group.add(b.kind === 'milk' ? puddle(b, '#ffffff') : puddle(b, '#a8560f', 0.06, { transparent: true, opacity: 0.86 }));
}

export default function build(course, theme) {
  const group = new THREE.Group();
  room(course, theme, group);
  const jet = sink(course, group);
  const { toast, coils } = toaster(course, group);
  breakfast(course, group);
  const K = course.things.kettle;
  const steam = puffs({ n: 16, x: K.x, y: K.h, z: K.z + 9, spread: 4, rise: 26, size: 1.8, opacity: 0.3, drift: [-22, 26] });
  group.add(steam.group);
  return {
    group,
    update(time) {
      steam.update(time);
      jet.scale.x = jet.scale.z = 1 + Math.sin(time * 22) * 0.08;
      for (const c of coils) c.material.color.setHSL(0.055 + Math.sin(time * 3) * 0.012, 1, 0.56 + Math.sin(time * 5) * 0.06);
      // The toast pops up now and then.
      for (const t of toast) { const u = (time * 0.16 + t.userData.i * 0.45) % 1; t.position.y = course.toaster.h + (u < 0.12 ? 1 + Math.sin((u / 0.12) * Math.PI) * 7 : 1); }
    },
  };
}
