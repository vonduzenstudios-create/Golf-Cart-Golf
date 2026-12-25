// Water Park scenery: slide chutes with running water, the tiled splash pad with its jets, the Black Hole tube winding
// over the park, inflatables, a turnstile, sandcastles, giant beach toys and sunbathers. Colliders live in
// shared/courses/waterpark.js; this only draws.
import * as THREE from 'three';
import { pointAlong, pathDist, mulberry32 } from '../../../shared/math.js';
import { Model, box, cyl, ball, cone, rbox, lathe, torus, tube, capsule, slab, curve, follow, sign, groundPaint, kerb, tunnelMouth, crowd, mat4 } from '../fun-kit.js';

const RED = '#ff4f6d', SUN = '#ffd23f', SKY = '#29b6e8', LIME = '#7be36b', VIOLET = '#7d4cff', WHITE = '#ffffff', PINK = '#ff7fb6', SAND = '#f3d48c', WOOD = '#c98a4e', INK = '#22222c';
const COLORS = { speed: [RED, '#ffe45c'], twister: [VIOLET, LIME] };

const frameOn = (pts, len, d) => {
  const p = pointAlong(pts, d), a = pointAlong(pts, Math.max(0, d - 1)), b = pointAlong(pts, Math.min(len, d + 1));
  const l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  return { x: p.x, z: p.z, tx: (b.x - a.x) / l, tz: (b.z - a.z) / l };
};

/** Fat coloured tubes down both edges of a slide, with a joint ring every few metres. */
function rims(m, course, s) {
  const [a, b] = COLORS[s.id];
  for (const side of [-1, 1]) {
    const pts = [];
    for (let d = 2; d <= s.len - 1; d += 2) {
      const f = frameOn(s.pts, s.len, d), x = f.x + f.tz * side * s.hw, z = f.z - f.tx * side * s.hw;
      pts.push([x, course.heightAt(x, z) + 0.2, z]);
    }
    for (let i = 0, k = 0; i < pts.length - 1; i += 4, k++) {
      const piece = pts.slice(i, i + 5);
      if (piece.length > 1) m.s(tube(piece, 0.55, piece.length * 2, 9), k % 2 ? a : b);
      m.s(ball(0.72, 12), WHITE, ...pts[i]);
    }
    m.s(ball(0.72, 12), WHITE, ...pts.at(-1));
  }
}

/** Everything painted on the ground: chutes, sand, the pad's tiles and the island. */
function art(course) {
  const { pad, padDist, poolE, pool, channel, lagoon: L, tube: T } = course;
  const sand = (x, z) => Math.min((poolE(x, z) - (z > pool.z ? 1.42 : 1.16)) * pool.rz, x < pad.x1 - 6 ? 9 : channel(x, z) - 3.4);
  const inPad = (x, z) => Math.max(padDist(x, z), 138 - z);
  const zones = [
    { in: sand, color: '#f8e3a6' },
    { in: (x, z) => sand(x, z) + 1.5, color: '#efd38c' },
    { in: (x, z) => padDist(x, z) - 1.6 + Math.max(0, 137 - z), color: '#ffb86b' },
    { in: (x, z) => inPad(x, z) + 1.2, color: (x, z) => ((Math.floor(x / 4) + Math.floor(z / 4)) & 1 ? '#9fe6f5' : '#c9f4fb') },
  ];
  // Splash rings round every jet, and a black hole swirling into the tube.
  course.jets.forEach(([x0, z0], i) => {
    const c = [RED, SUN, VIOLET, LIME, PINK][i], r = (x, z) => Math.hypot(x - x0, z - z0);
    zones.push({ in: (x, z) => r(x, z) - 3.2, color: WHITE, fine: 2 }, { in: (x, z) => r(x, z) - 2.6, color: c, fine: 3 });
  });
  const hole = (r0) => (x, z) => Math.max(Math.hypot(x - T.x + 1.5, z - T.z) - r0, pad.x0 - x);
  zones.push({ in: hole(7.5), color: VIOLET, fine: 2 }, { in: hole(6), color: '#4b2a9e', fine: 2 }, { in: hole(4.6), color: '#1b1030', fine: 2 });
  // Arrows to the lazy river.
  for (const x0 of [13.4, 16.6]) zones.push({ in: (x, z) => Math.max(Math.abs(x - x0 + Math.abs(z - 164.5) * 0.8) - 0.9, Math.abs(z - 164.5) - 2.6), color: SKY, fine: 2 });
  for (const s of course.slides) {
    const [a] = COLORS[s.id], at = (x, z) => { const p = pathDist(x, z, s.pts); return p.along > 1 && p.along < s.len - 0.5 ? p.d : 9; };
    zones.push({ in: (x, z) => at(x, z) - s.hw - 0.3, color: a }, { in: (x, z) => at(x, z) - 3.7, color: '#3fc4f0' }, { in: (x, z) => at(x, z) - 1.5, color: '#74dbf7', fine: 2 });
  }
  const r = (x, z) => Math.hypot(x - L.x, z - L.z);
  zones.push({ in: (x, z) => r(x, z) - L.top - 0.9, color: '#5fc25a', fine: 2 }, { in: (x, z) => r(x, z) - L.top - 0.1, color: '#8fe36a', fine: 2 }, { in: (x, z) => r(x, z) - 4, color: '#a5f07f', fine: 2 });
  return groundPaint(course, zones);
}

// ------------------------------------------------------------------ inflatables (they face +x)
function croc() {
  const G = '#3fbf5a', D = '#2f9e48', m = new Model();
  m.s(capsule(1.35, 2.6, 16), G, -0.4, 0, 0, 0, 0, Math.PI / 2, 0.75, 1, 1.05).s(tube([[-2, 0.1, 0], [-3.4, 0.2, 0.2], [-4.4, 0.7, 0.7]], 0.62, 12, 12), G).s(ball(0.62, 12), G, -4.4, 0.7, 0.7);
  m.s(capsule(0.85, 2.2, 14), G, 2.7, 0.55, 0, 0, 0, Math.PI / 2 + 0.2, 0.42, 1, 1).s(capsule(0.8, 2, 14), G, 2.7, -0.25, 0, 0, 0, Math.PI / 2, 0.42, 1, 1).f(rbox(2.4, 0.14, 1.3, 0.06), '#ff8a9a', 2.6, 0.12, 0, 0, 0, 0.1);
  for (let i = 0; i < 5; i++) for (const z of [-0.62, 0.62]) m.f(cone(0.16, 0.42, 6), WHITE, 1.9 + i * 0.45, 0.3 + i * 0.07, z, Math.PI).f(cone(0.15, 0.36, 6), WHITE, 2.1 + i * 0.45, 0.12, z * 0.95);
  for (const z of [-0.55, 0.55]) m.s(ball(0.55, 14), WHITE, 1.35, 1.35, z).s(ball(0.27, 10), INK, 1.78, 1.45, z).s(ball(0.18, 8), D, 3.9, 0.98, z * 0.6);
  for (let i = 0; i < 6; i++) m.s(cone(0.36, 0.85, 8), SUN, 0.6 - i * 0.72, 1.3 - Math.abs(i - 1.5) * 0.12, 0);
  for (const x of [-1.7, 0.9]) for (const z of [-1.35, 1.35]) m.s(ball(0.62, 12), D, x, -0.35, z, 0, 0, 0, 1.2, 0.7, 1.1);
  for (const x of [-1.9, -1, -0.1, 0.8]) m.s(ball(0.22, 8), D, x, 1.0, x % 2 ? 0.65 : -0.65);
  return m.mesh({ outline: 0.05 });
}
function rubberDuck() {
  const Y = SUN, m = new Model();
  m.s(ball(1.8, 22), Y, -0.2, 0, 0, 0, 0, 0, 1.15, 0.75, 0.95).s(ball(1.1, 18), Y, 0.9, 1.7, 0).s(cone(0.75, 1.5, 14), Y, -2.1, 0.8, 0, 0, 0, 0.85).s(ball(0.4, 10), Y, 0.55, 2.8, 0, 0, 0, 0.5, 0.5, 1, 0.5);
  m.s(ball(0.62, 14), '#ff8a2a', 1.95, 1.72, 0, 0, 0, 0.15, 1.1, 0.3, 1).s(ball(0.55, 14), '#ff7a1a', 1.85, 1.45, 0, 0, 0, -0.1, 1, 0.25, 0.9);
  for (const z of [-0.6, 0.6]) m.s(ball(0.26, 10), WHITE, 1.62, 2.1, z).s(ball(0.17, 8), INK, 1.82, 2.12, z * 1.03).s(ball(0.2, 8), PINK, 1.62, 1.55, z * 1.35, 0, 0, 0, 0.7, 0.7, 0.5);
  for (const z of [-1.6, 1.6]) m.s(ball(0.85, 14), '#ffbf2a', -0.5, 0.3, z, 0, 0, 0.25, 1.35, 0.75, 0.4);
  // Sunglasses pushed up on its head.
  for (const z of [-0.45, 0.45]) m.s(cyl(0.4, 0.4, 0.12, 14), INK, 1.5, 2.72, z, 0, 0, Math.PI / 2 - 0.55);
  m.f(box(0.12, 0.12, 0.5), INK, 1.5, 2.75, 0);
  return m.mesh({ outline: 0.05 });
}
function flamingo() {
  const m = new Model();
  m.s(torus(1.45, 0.62, Math.PI * 2, 30, 14), PINK, -0.2, 0, 0, Math.PI / 2).s(tube([[1.1, 0.2, 0], [1.9, 1.3, 0], [1.2, 2.6, 0], [1.3, 3.6, 0], [2, 3.9, 0]], 0.42, 24, 12), PINK).s(ball(0.62, 14), PINK, 2, 3.9, 0);
  m.s(tube([[2.4, 3.95, 0], [2.95, 3.8, 0], [3.1, 3.3, 0]], 0.24, 10, 10), WHITE).s(ball(0.27, 10), INK, 3.12, 3.25, 0);
  for (const z of [-0.48, 0.48]) m.s(ball(0.2, 8), WHITE, 2.3, 4.12, z).s(ball(0.12, 7), INK, 2.42, 4.15, z * 1.1);
  for (const z of [-1.7, 1.7]) m.s(ball(0.85, 14), '#ff5fa0', -0.5, 0.35, z, 0, 0, 0.3, 1.35, 0.75, 0.35);
  m.s(cone(0.6, 1.3, 12), '#ff5fa0', -2.1, 0.75, 0, 0, 0, 0.8);
  return m.mesh({ outline: 0.05 });
}
const FLOATS = { croc, duck: rubberDuck, flamingo };

// ------------------------------------------------------------------ props
/** A bucket-shaped sandcastle tower with battlements and a flag. */
function tower(k, h, r, flag) {
  k.s(lathe([[r * 1.2, -0.6], [r * 1.2, 0.15], [r, 0.3], [r * 0.88, h - 0.7], [r * 1.05, h - 0.55], [r * 1.05, h - 0.15], [0, h - 0.15]], 22), SAND);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.f(rbox(r * 0.42, 0.65, r * 0.3, 0.08), '#e9c470', Math.sin(a) * r * 0.9, h + 0.1, Math.cos(a) * r * 0.9, 0, a, 0); }
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.5; k.f(rbox(0.5, 0.9, 0.3, 0.2), '#a87a3c', Math.sin(a) * r * 0.9, h * 0.55, Math.cos(a) * r * 0.9, 0, a, 0); }
  k.s(cyl(0.08, 0.08, 2.6, 6), WHITE, 0, h + 1, 0).f(slab([[0, 0], [1.5, 0.45], [0, 0.9]], 0.08), flag, 0.05, h + 1.35, 0);
}
function umbrella(k, h, r, colors, pole = 0.12) {
  k.s(cyl(pole, pole, h, 10), WHITE, 0, h / 2, 0).s(ball(Math.min(0.45, pole * 2), 10), colors[0], 0, h + r * 0.42, 0);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    k.s(new THREE.SphereGeometry(r, 5, 6, a, Math.PI / 4, 0, Math.PI / 2), colors[i % colors.length], 0, h - r * 0.08, 0, 0, 0, 0, 1, 0.45, 1);
    k.f(slab([[-r * 0.36, 0.1], [r * 0.36, 0.1], [r * 0.2, -0.3], [-r * 0.2, -0.3]], 0.06), colors[i % colors.length], Math.sin(a + Math.PI / 8) * r * 0.95, h - r * 0.08, Math.cos(a + Math.PI / 8) * r * 0.95, 0, a + Math.PI / 8, 0);
  }
}
function lounger(k, c) {
  k.f(rbox(1.6, 0.25, 3.2, 0.1), c, 0, 0.75, 0.3).f(rbox(1.6, 0.25, 2, 0.1), c, 0, 1.35, -2.05, 0.75).f(rbox(1.2, 0.3, 0.6, 0.14), WHITE, 0, 1.85, -2.35, 0.75);
  for (const x of [-0.65, 0.65]) for (const z of [-1.1, 1.6]) k.s(cyl(0.09, 0.09, 0.75, 7), WHITE, x, 0.37, z);
}
function lifeguard(k) {
  for (const x of [-1.3, 1.3]) for (const z of [-1.2, 1.2]) k.rod([x * 1.35, 0, z * 1.35], [x, 6, z], 0.16, WHITE);
  k.f(rbox(3.6, 0.3, 3.4, 0.1), RED, 0, 6, 0).f(rbox(2.4, 0.3, 1.6, 0.1), WHITE, 0, 7, -0.4).f(rbox(2.4, 1.8, 0.3, 0.1), WHITE, 0, 7.9, -1.2);
  for (let i = 0; i < 6; i++) k.rod([-1.4, 0.9 * i + 0.8, 1.75 - i * 0.07], [1.4, 0.9 * i + 0.8, 1.75 - i * 0.07], 0.1, WHITE);
  k.s(torus(0.9, 0.28, Math.PI * 2, 24, 10), RED, 0, 4, 1.95).at(mat4(0, 6, -1), (u) => umbrella(u, 5, 2.8, [RED, WHITE]));
  for (let i = 0; i < 4; i++) k.f(rbox(0.6, 0.62, 0.62, 0.1), WHITE, Math.sin(i * 1.571) * 0.9, 4 + Math.cos(i * 1.571) * 0.9, 1.95, 0, 0, -i * 1.571);
}
function bucketAndSpade(k) {
  k.s(lathe([[0, 0], [3.2, 0], [4.3, 6.6], [4.7, 6.7], [4.7, 7.2], [4.1, 7.2], [3.8, 5.8], [0, 5.8]], 30), RED).s(lathe([[3.75, 5.6], [2.4, 6.6], [0, 7]], 24), SAND).s(tube([[-4.4, 6.8, 0], [-3.6, 10.4, 0], [0, 11.6, 0], [3.6, 10.4, 0], [4.4, 6.8, 0]], 0.26, 30), SUN);
  const star = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2, r = i % 2 ? 0.75 : 1.7; return [Math.sin(a) * r, Math.cos(a) * r]; });
  k.f(slab(star, 0.3, 0.05), SUN, 0, 3.6, 3.75, 0.16 - 0.32);
  k.at(mat4(8, 0, 1.5, 0.25, 0.4, -0.2), (s) => s.s(cyl(0.45, 0.45, 8, 14), SUN, 0, 6.5, 0).s(torus(1.1, 0.4, Math.PI * 2, 24, 10), SUN, 0, 11.4, 0).f(rbox(4, 5, 0.6, 0.28), SKY, 0, 1.2, 0));
}
const beachBall = (px, py, pz) => (x, y, z) => [WHITE, RED, WHITE, SKY, WHITE, SUN][Math.floor(((Math.atan2(z - pz, x - px) + Math.PI) / (Math.PI * 2)) * 6) % 6];

export default function build(course) {
  const group = new THREE.Group(), y = course.heightAt, P = course.pool, m = new Model();
  const at = (x, z, yaw = 0, s = 1) => mat4(x, y(x, z), z, 0, yaw, 0, s);
  group.add(art(course), kerb(course.decks.filter((d) => d.kind === 'padwall'), { colors: [SKY, WHITE], cap: SUN, post: RED, every: 2, posts: 6, h: 2 }));
  for (const s of course.slides) rims(m, course, s);

  // Fountains in the pool, shades on the pad, castles on the island.
  const drops = [], caps = [RED, SUN, VIOLET];
  course.posts.filter((p) => p.kind === 'mushroom').forEach((p, i) => {
    const top = p.y + p.h;
    m.s(lathe([[p.r * 1.3, 0], [p.r * 0.8, 1.6], [p.r * 0.72, p.h - 1.5], [p.r * 1.3, p.h - 0.5]], 18), WHITE, p.x, p.y, p.z);
    m.s(lathe([[0.4, -0.5], [3.6, -0.6], [4.1, -0.3], [4.1, 0], [3.7, 0.9], [2.7, 1.75], [1.4, 2.2], [0, 2.35]], 28), caps[i % 3], p.x, top - 0.4, p.z);
    for (let k = 0; k < 7; k++) { const a = k * 0.9; m.s(ball(0.62, 12), WHITE, p.x + Math.cos(a) * 2.9, top + 1.05, p.z + Math.sin(a) * 2.9, 0, 0, 0, 1, 0.5, 1); }
    m.s(ball(0.8, 12), WHITE, p.x, top + 1.85, p.z, 0, 0, 0, 1, 0.4, 1);
    for (let k = 0; k < 36; k++) drops.push({ x: p.x + Math.cos((k / 36) * Math.PI * 2) * 4.1, z: p.z + Math.sin((k / 36) * Math.PI * 2) * 4.1, top: top - 0.7, floor: P.level, off: (k * 0.618) % 1 });
  });
  course.posts.filter((p) => p.kind === 'umbrella').forEach((p, i) => {
    m.at(mat4(p.x, p.y, p.z), (k) => { umbrella(k, p.h, 4.6, i ? [VIOLET, SUN] : [RED, WHITE], p.r * 0.75); k.s(lathe([[p.r * 1.5, 0], [p.r * 1.5, 0.3], [p.r, 0.7], [p.r, 1.2]], 18), SUN); });
    for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; drops.push({ x: p.x + Math.cos(a) * 4.6, z: p.z + Math.sin(a) * 4.6, top: p.y + p.h - 0.5, floor: p.y, off: (k * 0.618) % 1 }); }
  });
  course.posts.filter((p) => p.kind === 'tower').forEach((p, i) => m.at(mat4(p.x, p.y, p.z, 0, i * 2, 0), (k) => tower(k, p.h, p.r, [RED, SKY, VIOLET][i])));

  // The Black Hole: its mouth on the pad, the tube winding high over the park, and the way out by the lagoon.
  const mouths = [], R = course.tube.r + 0.4, port = course.portals[0], out = port.to;
  const mouth = (x, my, z, yaw, dir) => {
    m.at(mat4(x, my, z, 0, yaw, 0), (k) => {
      k.s(torus(R + 0.1, 0.55, Math.PI * 2, 36, 12), VIOLET, 0, 0, 0);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; k.s(ball(0.3, 10), i % 2 ? SUN : LIME, Math.cos(a) * (R + 0.1), Math.sin(a) * (R + 0.1), -dir * 0.45); }
    });
    const t = tunnelMouth(R, [VIOLET, '#29d3ff']);
    t.group.position.set(x + Math.sin(yaw) * dir * 0.6, my, z + Math.cos(yaw) * dir * 0.6);
    t.group.rotation.y = yaw + (dir > 0 ? Math.PI : 0);
    group.add(t.group); mouths.push(t);
  };
  const y0 = port.y + R - 0.5, y1 = out.y + R - 0.5, ox = Math.sin(out.yaw), oz = Math.cos(out.yaw);
  mouth(port.x, y0, port.z, port.yaw, 1);
  mouth(out.x, y1, out.z, out.yaw, -1);
  const way = [[port.x, y0, port.z], [port.x - 6, y0 + 0.4, port.z], [port.x - 15, y0 + 5, port.z + 6], [port.x - 13, y0 + 11, port.z + 18], [4, y0 + 15, 196], [26, y0 + 14, 190], [48, y0 + 14, 194], [70, y0 + 11, 190], [out.x - ox * 16, y1 + 5, out.z - oz * 16], [out.x - ox * 6, y1 + 0.4, out.z - oz * 6], [out.x, y1, out.z]];
  const line = curve(way), n = 40;
  for (let i = 0; i < n; i++) {
    const piece = Array.from({ length: 5 }, (_, j) => line.getPointAt((i + j / 4) / n).toArray());
    m.s(tube(piece, R + 0.02, 4, 20), ['#2a1850', VIOLET, '#2a1850', '#29d3ff'][i % 4]);
    if (i % 5 === 3 && i > 5 && i < n - 5) {
      const p = piece[0], g = y(p[0], p[2]);
      if (course.waterAt(p[0], p[2]) === null) m.s(lathe([[0.9, 0], [0.9, 0.5], [0.45, 0.9], [0.45, p[1] - g - R]], 14), WHITE, p[0], g, p[2]).s(torus(R + 0.05, 0.3, Math.PI * 2, 30, 8), WHITE, ...p, 0, Math.atan2(piece[1][0] - p[0], piece[1][2] - p[2]), 0);
    }
  }

  // Beach life.
  const shades = [[RED, WHITE], [SUN, WHITE], [SKY, WHITE], [LIME, WHITE], [PINK, SUN]], guests = [];
  [[-28, 146, 0.4], [-34, 137, 0.9], [29, 146, -0.6], [-28, 158, 1.2], [-42, 104, 1.5], [-43, 122, 1.5], [40, 114, -1.6], [40, 124, -1.6], [47, 152, 2.6], [88, 130, 1.3], [90, 146, 1.6], [158, 124, -1.6], [158, 140, -1.6], [134, 168, 3.1], [116, 172, 3], [78, 116, 0.2], [84, 58, 0], [104, 66, 0]].forEach(([x, z, yaw], i) => {
    const c = Math.cos(yaw), s = Math.sin(yaw), side = (u, v = 0) => [x + c * u + s * v, z - s * u + c * v];
    m.at(at(x, z, yaw), (k) => umbrella(k, 5.4, 3, shades[i % 5]));
    for (const u of [-2, 2]) {
      const [lx, lz] = side(u);
      m.at(at(lx, lz, yaw), (k) => lounger(k, shades[(i + 1) % 5][0]));
      if ((i + (u > 0)) % 3) { const [gx, gz] = side(u, -0.8); guests.push({ x: gx, y: y(gx, gz) + 1.05, z: gz, yaw, s: 1.25 }); }
    }
  });
  [[-24, 151, 1.6], [26, 154, 1.3], [38, 142, 1.8], [96, 162, 1.7], [148, 158, 2]].forEach(([x, z, r]) => m.s(new THREE.SphereGeometry(r, 24, 14), beachBall(x, 0, z), x, y(x, z) + r * 0.95, z));
  m.at(at(-34, 96, 1.6), lifeguard).at(at(80, 104, -1.2), lifeguard).at(at(152, 108, -1.4), lifeguard);
  m.at(at(40, 100, -1.9, 1.3), bucketAndSpade);
  // A full-size sandcastle behind the green, seen all the way from the river.
  m.at(at(142, 176, Math.PI + 0.4, 1.9), (k) => {
    for (const [x, z, h, r, c] of [[-6, 0, 6, 2, RED], [6, 0, 6, 2, SKY], [0, -3, 9, 2.6, SUN], [-3, 3, 4.4, 1.5, LIME], [3, 3, 4.4, 1.5, PINK]]) k.at(mat4(x, 0, z), (t) => tower(t, h, r, c));
    k.f(rbox(12, 3.6, 1.4, 0.2), SAND, 0, 1.6, -0.6).f(rbox(6, 3, 1.2, 0.2), SAND, 0, 1.3, 3).f(rbox(1.8, 2.4, 0.3, 0.14), '#8a5f2c', 0, 1, 3.6);
    for (let i = 0; i < 7; i++) k.f(rbox(0.9, 0.7, 1.4, 0.1), '#e9c470', -4.8 + i * 1.6, 3.6, -0.6);
  });
  // Surfboards stuck in the sand, and an ice cream stand.
  [[-37, 148, RED], [-39, 146, SKY], [-41, 144, SUN], [34, 150, LIME], [150, 116, VIOLET], [151, 113, PINK]].forEach(([x, z, c], i) => m.at(at(x, z, i < 3 ? 0.9 : -0.8), (k) => k.s(ball(1, 20), c, 0, 3.6, 0, 0.12, 0, 0, 1.05, 4.2, 0.16).s(ball(1, 20), WHITE, 0, 3.6, 0, 0.12, 0, 0, 0.35, 4.1, 0.2)));
  m.at(at(44, 134, -1.9, 1.3), (k) => {
    k.f(rbox(7, 3, 4, 0.2), PINK, 0, 1.5, 0).f(rbox(7.6, 0.4, 4.8, 0.12), WHITE, 0, 3.1, 0).f(rbox(7, 0.3, 4, 0.1), WOOD, 0, 6.6, 0);
    for (const x of [-3.3, 3.3]) for (const z of [-1.8, 1.8]) k.s(cyl(0.14, 0.14, 4, 8), WHITE, x, 5, z);
    for (let i = 0; i < 7; i++) k.f(rbox(1.08, 0.25, 5.4, 0.1), i % 2 ? WHITE : RED, -3.24 + i * 1.08, 7, 0, 0.12);
    k.s(cone(1.3, 3.6, 20), '#e0a45a', 0, 9.2, 0, Math.PI).s(ball(1.5, 20), PINK, 0, 11.3, 0).s(ball(1.25, 20), '#fff3c8', 0, 13, 0).s(ball(0.4, 10), RED, 0, 14.4, 0);
  });

  // The start gate, with a sign over each slide.
  const deckY = y(0, 0);
  for (const x of [-16, 0, 17]) m.s(lathe([[0.95, 0], [0.95, 0.5], [0.5, 0.9], [0.45, 11]], 16), WHITE, x, deckY, 8).s(ball(0.85, 16), SUN, x, deckY + 11.6, 8);
  m.f(rbox(34, 0.8, 1, 0.3), SKY, 0.5, deckY + 11, 8);
  for (const [text, x, id] of [['SPEED SLIDE', 8.5, 'speed'], ['TWISTER', -8, 'twister']]) {
    m.f(rbox(13.8, 3.3, 0.4, 0.15), WHITE, x, deckY + 9, 7.9);
    const s = sign(text, 13, 2.6, { bg: COLORS[id][0], fg: WHITE, font: 'italic 900 140px sans-serif' });
    s.position.set(x, deckY + 9, 7.6); s.rotation.y = Math.PI;
    group.add(s);
  }
  // Signposts where the way splits.
  const post = (text, x, z, yaw, bg, w = 9) => {
    const M = at(x, z, yaw);
    m.at(M, (k) => { for (const e of [-1, 1]) k.s(cyl(0.25, 0.3, 5.6, 10), WOOD, e * (w / 2 - 0.7), 2.8, 0); k.f(rbox(w + 0.7, 2.7, 0.4, 0.2), WHITE, 0, 5, 0); });
    const s = sign(text, w, 2.1, { bg, fg: WHITE, font: 'italic 900 130px sans-serif' });
    s.applyMatrix4(M.clone().multiply(mat4(0, 5, 0.24)));
    group.add(s);
  };
  post('BLACK HOLE', course.pad.x0 - 5, 163, 2.2, VIOLET); post('LAZY RIVER', 25, 176, Math.PI + 0.3, SKY); post('WHIRLPOOL', 95, 121, -2.2, RED);

  // Nozzles under the jets, and the turnstile's post.
  for (const [x, z] of course.jets) m.s(lathe([[1.25, 0], [1.25, 0.1], [0.95, 0.14], [0.95, 0.02], [0, 0.02]], 24), '#c9d2de', x, 1.02, z);
  group.add(m.mesh({ outline: 0.04 }));

  // ---------------------------------------------------------------- moving parts
  const movers = [];
  for (const v of course.movers) {
    let obj;
    if (v.id === 'float') obj = FLOATS[v.kind]();
    else if (v.id === 'jet') {
      obj = new THREE.Group();
      const col = new THREE.Mesh(lathe([[0.55, -2.1], [0.62, 0.8], [0.95, 1.7], [1.05, 2.05], [0.7, 2.3], [0, 2.35]], 20), new THREE.MeshToonMaterial({ color: '#8fe4fb', transparent: true, opacity: 0.85 }));
      const foam = new Model();
      for (let i = 0; i < 7; i++) foam.s(ball(0.42, 10), WHITE, Math.sin(i * 0.9) * 0.85, 1.9 + (i % 2) * 0.25, Math.cos(i * 0.9) * 0.85);
      obj.add(col, foam.s(ball(0.6, 10), WHITE, 0, 2.3, 0).mesh());
    } else {
      const k = new Model().s(lathe([[1.1, -4], [1.1, 0.6], [0.8, 1.5], [0.8, 2.2], [0, 2.6]], 20), WHITE).s(torus(1.05, 0.2, Math.PI * 2, 24, 8), RED, 0, 1, 0, Math.PI / 2);
      v.boxes.forEach((b, i) => k.at(new THREE.Matrix4().compose(new THREE.Vector3(b.x, b.y, b.z), new THREE.Quaternion(b.q.x, b.q.y, b.q.z, b.q.w), new THREE.Vector3(1, 1, 1)), (a) => {
        const c = [RED, SUN, VIOLET][i];
        for (const h of [-0.55, 0.55]) a.s(capsule(0.3, b.hx * 2 - 0.8, 12), c, 0, h, 0, 0, 0, Math.PI / 2);
        for (let j = 0; j < 4; j++) a.s(cyl(0.16, 0.16, 1.1, 8), WHITE, -b.hx + 1.6 + j * 2, 0, 0);
        a.s(ball(0.62, 14), WHITE, b.hx - 0.2, 0, 0);
      }));
      obj = k.mesh({ outline: 0.04 });
    }
    const f = follow(v, obj);
    group.add(f.object); movers.push(f);
  }
  const fans = crowd(guests, ['casual-f', 'casual2', 'casual-bald', 'casual3-f', 'pug', 'pirate']);
  group.add(fans.group);

  // Running water: white streaks racing down the slides, along the river and round the whirlpool.
  const streaks = [], L = course.lagoon, rng = mulberry32(8);
  for (const s of course.slides) for (let i = 0; i < 40; i++) streaks.push({ pts: s.pts, len: s.len, off: ((i * 0.618) % 1) * s.len, side: (((i * 0.37) % 1) - 0.5) * 5.6, v: s.id === 'speed' ? 30 : 17 });
  for (let i = 0; i < 90; i++) streaks.push({ pts: course.river, len: course.riverW.len - 8, from: 6, off: rng() * course.riverW.len, side: (rng() - 0.5) * 9, v: 7 });
  for (let i = 0; i < 60; i++) streaks.push({ r: L.shore + 1.5 + rng() * (L.r - L.shore - 4), a: rng() * 6.28 });
  const water = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.05, 2.4), new THREE.MeshBasicMaterial({ color: '#e9fbff' }), streaks.length);
  const fall = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.9, 0.14), new THREE.MeshBasicMaterial({ color: '#d8f6ff' }), drops.length);
  water.frustumCulled = fall.frustumCulled = false;
  group.add(water, fall);

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), one = new THREE.Vector3(1, 1, 1), pos = new THREE.Vector3();
  return {
    group,
    update(time, tick = time * 60) {
      for (const f of movers) {
        f.update(tick);
        if (f.mover.id !== 'float') continue;
        f.object.position.y += Math.sin(time * 1.6 + f.mover.z) * 0.12 - 0.5;
        f.object.rotation.z = Math.sin(time * 1.3 + f.mover.z) * 0.05;
      }
      streaks.forEach((k, i) => {
        let x, z, yaw, pitch = 0;
        if (k.r) {
          const a = k.a - (time * 6) / k.r;
          x = L.x + Math.cos(a) * k.r; z = L.z + Math.sin(a) * k.r; yaw = Math.atan2(Math.sin(a), -Math.cos(a));
        } else {
          const f = frameOn(k.pts, k.len, (k.from || 0) + ((k.off + time * k.v) % (k.len - (k.from || 0))));
          x = f.x + f.tz * k.side; z = f.z - f.tx * k.side; yaw = Math.atan2(f.tx, f.tz);
          if (!k.from) pitch = -Math.atan2(y(x + f.tx, z + f.tz) - y(x, z), 1);
        }
        const h = k.from || k.r ? -9 : y(x, z);
        water.setMatrixAt(i, m4.compose(pos.set(x, Math.max(h, P.level) + 0.12, z), q.setFromEuler(e.set(pitch, yaw, 0)), one));
      });
      water.instanceMatrix.needsUpdate = true;
      drops.forEach((d, i) => {
        const t = (d.off + time * 1.1) % 1;
        fall.setMatrixAt(i, m4.makeTranslation(d.x, d.top - (d.top - d.floor) * t * t, d.z));
      });
      fall.instanceMatrix.needsUpdate = true;
      for (const t of mouths) t.update(time);
      fans.update(time);
    },
  };
}
