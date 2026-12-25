// Carnival Midway scenery: the painted lanes, midway stalls, ducks, carousel, Hall of Mirrors, Tunnel of Love, moles,
// the Clown Wall, the bottle alley, the big top with its crowd, a Ferris wheel and a roller coaster that runs right round
// the fairground. Colliders live in shared/courses/carnival.js; this only draws.
import * as THREE from 'three';
import {
  Model, box, cyl, cone, ball, rbox, lathe, torus, capsule, tube, curve, slab, boxMat, glow, chaser, follow, sign,
  groundPaint, band, diamonds, kerb, tunnelMouth, crowd, paint, mat4,
} from '../fun-kit.js';

const RED = '#e23b4e', CREAM = '#fff4dc', GOLD = '#ffc93c', TEAL = '#23b5b0', BLUE = '#3d6fe0', PURPLE = '#8a4fd8', PINK = '#ff8ac0', DARK = '#2a1a30';
const STALL = [[RED, CREAM, 'DUCKS'], [BLUE, CREAM, 'POPCORN'], [PURPLE, '#ffe28a', 'PRIZES'], [TEAL, CREAM, 'HOOPLA'], ['#ff8a2a', CREAM, 'DONUTS']];
const TOYS = [PINK, '#ffd23f', '#7be36b', '#6fd3ea', '#c79a62'];
const ofKind = (course, k) => course.posts.filter((p) => p.kind === k);

// ------------------------------------------------------------------ ground and walls
function ground(course) {
  const { out } = course, P = course.plaza, T = course.tent, C = course.lanes;
  const sun = (x, z) => { const dx = x - P.x, dz = z - P.z, r = Math.hypot(dx, dz); return Math.max(r - P.r + 1.8, -Math.sin(Math.atan2(dz, dx) * 8) * r * 0.12); };
  const ring = (cx, cz, r0, r1) => (x, z) => { const r = Math.hypot(x - cx, z - cz); return Math.max(r0 - r, r - r1); };
  const lane = (x, z) => Math.max(out(x, z), 0.2 - C.plaza(x, z), 0.2 - C.tent(x, z));
  const zones = [
    { in: (x, z) => out(x, z) - 0.6, color: '#d2354c' },
    { in: diamonds(lane, 5, 8, 2.6), color: '#b92a45' },
    { in: band(lane, 1, 1.7), color: GOLD, fine: 2 },
    { in: C.plaza, color: '#ffe0a6' },
    { in: sun, color: '#ff9d3c' },
    { in: ring(P.x, P.z, P.r - 1.8, P.r - 1.1), color: RED, fine: 2 },
    { in: ring(P.x, P.z, 0, 6.5), color: RED },
    { in: C.tent, color: '#c98f55' },
    { in: ring(T.x, T.z, 0, 19), color: '#3fae6d' },
    { in: (x, z) => { const r = Math.hypot(x - course.hole.x, z - course.hole.z); return Math.max(r - 12.5, -Math.sin(Math.atan2(z - course.hole.z, x - course.hole.x) * 6) * r * 0.12); }, color: '#4cc37e' },
    { in: ring(course.hole.x, course.hole.z, 12.5, 13.2), color: CREAM, fine: 2 },
    { in: ring(T.x, T.z, 19, 19.9), color: CREAM, fine: 2 },
  ];
  // A dark burrow under each mole, and arrows up the ramp.
  for (const m of course.movers.filter((k) => k.id === 'mole')) zones.push({ in: ring(m.x, m.z, 0, 2.6), color: '#8a5a34', pad: 6 }, { in: ring(m.x, m.z, 0, 2.05), color: '#2c1a14', pad: 6, fine: 2 });
  const R = course.ramp;
  zones.push({ in: (x, z) => { const u = ((((x - R.x0 - Math.abs(z - R.z) * -0.6) / 6) % 1) + 1) % 1; return Math.max(Math.abs(z - R.z) - 5, R.x0 - 2 - x, x - R.x1 + 1, (Math.abs(u - 0.5) - 0.17) * 6); }, color: GOLD });
  return groundPaint(course, zones);
}

function walls(course) {
  const g = new THREE.Group(), of = (k) => course.decks.filter((d) => d.kind === k);
  g.add(kerb(of('wall'), { colors: [RED, CREAM], cap: GOLD, post: BLUE, knob: GOLD, posts: 8 }));
  g.add(kerb(of('ring'), { colors: [BLUE, CREAM], cap: GOLD, post: RED, knob: GOLD, posts: 5 }));
  const nets = of('netwall');
  g.add(kerb(nets, { colors: [TEAL, CREAM], cap: GOLD, post: PURPLE, knob: GOLD, posts: 6 }));
  // Rope netting over the mole lane's walls.
  const rope = new Model();
  nets.forEach((d, i) => rope.at(boxMat(d, 0, -d.hy + 0.3, 0), (m) => {
    for (const y of [3.1, 3.9, 4.7, 5.5]) m.f(box(0.07, 0.07, d.hz * 2), CREAM, 0, y, 0);
    for (const z of [-0.66, 0.33]) m.f(box(0.06, 3.4, 0.06), CREAM, 0, 4, z);
    if (i % 3 === 0) m.s(cyl(0.16, 0.2, 6, 8), PURPLE, 0, 3, 0).s(ball(0.3, 10), GOLD, 0, 6.1, 0);
  }));
  g.add(rope.mesh({ shadow: false }));
  return g;
}

// ------------------------------------------------------------------ midway
function teddy(m, x, y, z, c, s = 1) {
  m.at(mat4(x, y, z, 0, 0, 0, s), (k) => {
    k.s(ball(0.5, 8), c, 0, 0.5, 0, 0, 0, 0, 1, 1.05, 0.85).s(ball(0.27, 6), CREAM, 0, 0.5, 0.25, 0, 0, 0, 1, 1.1, 0.8).s(ball(0.4, 8), c, 0, 1.2, 0.02);
    for (const sx of [-1, 1]) k.s(ball(0.16, 5), c, sx * 0.3, 1.5, 0).s(ball(0.18, 5), c, sx * 0.47, 0.65, 0.2, 0, 0, 0, 1, 1.4, 1).s(ball(0.22, 5), c, sx * 0.28, 0.12, 0.35).f(box(0.09, 0.09, 0.05), DARK, sx * 0.14, 1.28, 0.38);
    k.s(ball(0.16, 6), CREAM, 0, 1.1, 0.33).f(box(0.12, 0.08, 0.05), DARK, 0, 1.15, 0.48);
  });
}
function stall(m, toys, d) {
  const [a, b] = STALL[d.v % STALL.length];
  m.at(boxMat(d, 0, -2.5, 0), (k) => {
    k.f(rbox(9.4, 0.35, 6.4, 0.12), '#8a5a3a', 0, 0.17, 0).f(box(9, 5, 0.3), b, 0, 2.6, -2.85);
    for (const s of [-1, 1]) {
      k.f(box(0.25, 5, 5.8), a, s * 4.4, 2.6, 0);
      k.s(cyl(0.2, 0.2, 5.6, 10), GOLD, s * 4.45, 2.8, 2.95).s(ball(0.34, 10), GOLD, s * 4.45, 5.75, 2.95);
    }
    for (let i = 0; i < 6; i++) k.f(rbox(1.42, 1.5, 0.35, 0.08), i % 2 ? b : a, -3.6 + i * 1.44, 0.95, 2.75);
    k.f(rbox(9.3, 0.28, 1.5, 0.12), GOLD, 0, 1.8, 2.6);
    // A striped awning with a scalloped edge.
    for (let i = 0; i < 9; i++) {
      const x = -4.24 + i * 1.06, c = i % 2 ? b : a;
      k.f(box(1.06, 0.16, 7.2), c, x, 5.9, 0.4, 0.2).s(cyl(0.53, 0.53, 0.12, 14), c, x, 5.0, 3.95, Math.PI / 2).f(box(1.06, 0.55, 0.12), c, x, 5.25, 3.95);
    }
    k.f(rbox(8.4, 0.2, 1.2, 0.08), '#8a5a3a', 0, 2.5, -2.2).f(rbox(8.4, 0.2, 0.9, 0.08), '#8a5a3a', 0, 4, -2.4);
  });
  toys.at(boxMat(d, 0, -2.5, 0), (k) => {
    for (let i = 0; i < 5; i++) teddy(k, -3.4 + i * 1.7, 2.6, -2.1, TOYS[(i + d.v) % 5]);
    for (let i = 0; i < 7; i++) k.s(lathe([[0, 0], [0.16, 0.05], [0.2, 0.3], [0.09, 0.62], [0.1, 0.75], [0, 0.78]], 7), i % 2 ? CREAM : TOYS[(i * 2 + d.v) % 5], -3.3 + i * 1.1, 1.94, 2.55);
  });
}
function stallSign(d, group) {
  const s = sign(STALL[d.v % STALL.length][2], 6, 1.4, { bg: STALL[d.v % STALL.length][0], fg: '#fff4dc' });
  s.applyMatrix4(boxMat(d, 0, 4.7, 2.9));
  group.add(s);
}

function duck(dir) {
  const Y = '#ffd23f', O = '#ff8a2a', m = new Model();
  m.at(mat4(0, 0, 0, 0, dir < 0 ? Math.PI : 0, 0), (k) => {
    k.s(ball(1.45, 18), Y, -0.15, -0.45, 0, 0, 0, 0, 1.2, 0.82, 0.62).s(ball(0.88, 16), Y, 0.75, 0.95, 0, 0, 0, 0, 1, 1, 0.85);
    k.s(cone(0.62, 1.4, 12), Y, -1.75, 0.15, 0, 0, 0, 0.95, 1, 1, 0.7).s(ball(0.42, 12), O, 1.6, 0.8, 0, 0, 0, 0, 1.25, 0.42, 0.85).s(ball(0.3, 10), '#e0701a', 1.55, 0.65, 0, 0, 0, 0, 1.1, 0.35, 0.7);
    for (const z of [-1, 1]) {
      k.s(ball(0.2, 10), '#ffffff', 1.12, 1.28, z * 0.58).s(ball(0.12, 8), '#1c1c26', 1.24, 1.3, z * 0.68);
      k.s(ball(0.75, 12), '#ffb92e', -0.45, -0.25, z * 0.72, 0, 0, 0.25, 1.2, 0.7, 0.35);
      [[0.72, '#ffffff'], [0.5, RED], [0.26, '#ffffff']].forEach(([r, c], i) => k.s(cyl(r, r, 0.1, 22), c, 0.35, -0.62, z * (0.93 + i * 0.05), Math.PI / 2));
    }
    k.f(rbox(0.5, 1.2, 0.4, 0.1), '#8b8f98', 0, -1.45, 0);
  });
  return m.mesh({ outline: 0.04 });
}

// ------------------------------------------------------------------ carousel
function horse(k, coat, mane, saddle) {
  k.s(capsule(0.62, 1.5, 14), coat, 0, 0.15, 0, 0, 0, Math.PI / 2).s(ball(0.72, 14), coat, 0.85, 0.2, 0, 0, 0, 0, 1, 1.05, 0.85).s(ball(0.72, 14), coat, -0.95, 0.25, 0, 0, 0, 0, 0.95, 1, 0.9);
  k.rod([1.1, 0.4, 0], [1.85, 1.75, 0], 0.5, coat, 12, 0.32).s(ball(0.42, 12), coat, 1.95, 1.8, 0, 0, 0, -0.5, 1.15, 0.95, 0.8).s(capsule(0.26, 0.55, 10), coat, 2.35, 1.5, 0, 0, 0, 0.85);
  for (let i = 0; i < 6; i++) k.s(ball(0.24, 8), mane, 1.02 + i * 0.14, 0.95 + i * 0.24, 0, 0, 0, 0, 0.9, 1.2, 0.6);
  k.s(tube([[-1.55, 0.6, 0], [-2.1, 0.75, 0], [-2.35, 0.1, 0], [-2.2, -0.7, 0]], 0.2, 14), mane);
  for (const z of [-1, 1]) {
    k.s(cone(0.12, 0.35, 8), coat, 1.85, 2.3, z * 0.2).s(ball(0.09, 8), '#1c1c26', 2.15, 1.85, z * 0.3);
    k.rod([1.05, -0.1, z * 0.36], [1.75, -0.65, z * 0.36], 0.24, coat, 8, 0.17).rod([1.75, -0.65, z * 0.36], [1.35, -1.3, z * 0.36], 0.17, coat, 8, 0.13).s(cyl(0.17, 0.21, 0.22, 10), DARK, 1.32, -1.38, z * 0.36);
    k.rod([-1.1, -0.1, z * 0.36], [-1.55, -0.75, z * 0.36], 0.28, coat, 8, 0.18).rod([-1.55, -0.75, z * 0.36], [-2, -1.3, z * 0.36], 0.18, coat, 8, 0.13).s(cyl(0.17, 0.21, 0.22, 10), DARK, -2.03, -1.38, z * 0.36);
  }
  k.s(ball(0.72, 14), saddle, -0.05, 0.42, 0, 0, 0, 0, 0.9, 0.7, 1.02).s(torus(0.66, 0.08), GOLD, 0.95, 0.2, 0, 0, Math.PI / 2, 0).s(ball(0.3, 10), saddle, -0.6, 1, 0, 0, 0, 0, 0.7, 1, 1.4);
}
function carousel(course) {
  const mv = course.movers.find((k) => k.id === 'carousel'), H = course.hub, g = new THREE.Group(), m = new Model(), R = H.canopy;
  m.s(cyl(H.r * 0.86, H.r * 0.86, H.h, 24), '#ffb3c4', 0, H.h / 2, 0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    m.at(mat4(0, 0, 0, 0, a, 0), (k) => k.f(rbox(2.2, 5.6, 0.3, 0.15), GOLD, 0, 4.4, H.r * 0.9).f(rbox(1.7, 5, 0.3, 0.12), (x, y) => (y > 0 ? '#e6fbff' : '#a9dcf0'), 0, 4.4, H.r * 0.94).s(ball(0.24, 10), RED, 0, 7.4, H.r * 0.98));
  }
  m.s(lathe([[H.r, 0], [H.r + 0.35, 0.1], [H.r + 0.35, 0.8], [H.r, 1.1]], 28), GOLD).s(lathe([[H.r, H.h - 1.2], [H.r + 0.7, H.h - 0.3], [H.r, H.h]], 28), GOLD);
  const seg = 16;
  for (let i = 0; i < seg; i++) {
    const w = (Math.PI * 2) / seg, col = i % 2 ? RED : CREAM, a = (i + 0.5) * w;
    const roof = new THREE.LatheGeometry([[R, H.h + 1.1], [R * 0.72, H.h + 2.5], [R * 0.4, H.h + 4.4], [R * 0.16, H.h + 6.6], [0.3, H.h + 7.4]].map(([r, y]) => new THREE.Vector2(r, y)), 3, i * w, w);
    m.s(roof, col);
    m.s(new THREE.CylinderGeometry(R, R, 1.7, 3, 1, true, i * w, w), i % 2 ? CREAM : BLUE, 0, H.h + 0.3, 0);
    m.at(mat4(Math.sin(a) * R, H.h - 0.55, Math.cos(a) * R, 0, a, 0), (k) => k.s(cyl(1.45, 1.45, 0.16, 20, 1), i % 2 ? CREAM : BLUE, 0, 0, 0, Math.PI / 2, 0, 0, 1.9, 1, 0.6).s(ball(0.34, 10), GOLD, 0, -1, 0.05).f(rbox(1.5, 1.1, 0.2, 0.3), GOLD, 0, 0.9, 0.1).f(rbox(1.15, 0.78, 0.2, 0.25), '#dff6ff', 0, 0.9, 0.16));
  }
  m.s(torus(R, 0.24, Math.PI * 2, 48), GOLD, 0, H.h + 1.15, 0, Math.PI / 2).s(torus(R, 0.18, Math.PI * 2, 48), GOLD, 0, H.h - 0.55, 0, Math.PI / 2);
  m.s(lathe([[0, 0], [0.8, 0.2], [0.35, 0.8], [0.9, 1.5], [0.5, 2.2], [0.1, 3.2], [0, 3.3]], 16), GOLD, 0, H.h + 7.1, 0);
  const coats = [['#ffffff', '#ffb84d', RED], ['#5b4038', '#fff0d0', BLUE], ['#ffd9e6', PINK, TEAL], ['#cfd8e8', '#4b5a78', PURPLE]];
  mv.boxes.forEach((b, i) => m.at(boxMat(b), (k) => {
    // Brass pole with a barley twist. The ride turns towards +x at each horse, so that is the way it faces.
    k.s(cyl(0.15, 0.15, H.h, 10), (x, y, z) => (Math.sin(Math.atan2(z, x) * 2 + y * 3) > 0 ? '#ffe38a' : '#d99a1e'), 0, H.h / 2 - 1.7, 0);
    horse(k, ...coats[i % 4]);
  }));
  g.add(m.mesh({ outline: 0.035, mat: new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide }) }));
  const pts = [];
  for (let i = 0; i < 54; i++) { const a = (i / 54) * Math.PI * 2; pts.push([Math.cos(a) * (R + 0.2), H.h + 1.15, Math.sin(a) * (R + 0.2)]); }
  const lights = chaser(pts, 0.28);
  g.add(lights);
  return { ...follow(mv, g), lights };
}

// ------------------------------------------------------------------ hall of mirrors and tunnel of love
function mirrors(course, group) {
  const m = new Model(), glass = [];
  for (const d of course.decks.filter((k) => k.kind === 'mirror')) m.at(boxMat(d, 0, -d.hy, 0), (k) => {
    const L = d.hz * 2;
    k.f(rbox(1.3, 0.8, L + 0.8, 0.25), PURPLE, 0, 0.4, 0);
    for (const s of [-1, 1]) k.s(cyl(0.42, 0.42, 6.4, 14), GOLD, 0, 3.2, s * (L / 2 + 0.05)).s(ball(0.62, 14), GOLD, 0, 6.7, s * (L / 2 + 0.05)).s(torus(0.5, 0.16), PURPLE, 0, 5.8, s * (L / 2 + 0.05), Math.PI / 2).s(torus(0.5, 0.16), PURPLE, 0, 1.4, s * (L / 2 + 0.05), Math.PI / 2);
    k.s(tube([[0, 5.9, -L / 2], [0, 7.1, -L / 5], [0, 6.7, 0], [0, 7.1, L / 5], [0, 5.9, L / 2]], 0.34, 26), GOLD).s(ball(0.7, 14), RED, 0, 7.4, 0, 0, 0, 0, 0.6, 1, 1);
  });
  for (const d of course.decks.filter((k) => k.kind === 'mirror')) {
    // Wobbly funhouse glass: bands of sky and light, bulging in and out down the panel.
    const L = d.hz * 2;
    for (const s of [-1, 1]) for (let i = 0; i < 10; i++) for (let j = 0; j < 12; j++) {
      const w = L / 10, h = 5.4 / 12, bulge = Math.sin(j * 0.75) * 1.4, u = (i * w - j * 0.55 + bulge) * 0.9;
      const c = u % 4 < 0.9 && u > 0 ? '#ffffff' : ['#8fb8e8', '#a9d0f4', '#c4e2fb', '#e8c7da'][Math.min(3, Math.floor((j + (i % 2) * 0.5) / 3.2))];
      glass.push(paint(box(0.06, h, w), c, boxMat(d, s * 0.5, -d.hy + 0.85 + (j + 0.5) * h, -L / 2 + (i + 0.5) * w)));
    }
  }
  group.add(m.mesh({ outline: 0.04 }), glow(glass));
  const s = sign('HALL OF MIRRORS', 14, 2.4, { bg: '#5b2aa0', fg: '#ffe28a' }), arch = new Model();
  s.position.set(26, 11, course.plaza.z); s.rotation.y = -Math.PI / 2;
  arch.at(mat4(26.4, 0, course.plaza.z, 0, -Math.PI / 2, 0), (k) => {
    for (const sx of [-1, 1]) k.s(lathe([[1.3, 0], [1.3, 1], [0.7, 1.4], [0.6, 8.6], [1, 9], [1, 9.6]], 16), sx < 0 ? RED : TEAL, sx * 11, 0, 0).s(ball(1.1, 14), GOLD, sx * 11, 10.6, 0);
    k.s(tube([[-11, 9.6, 0], [-6, 12.6, 0], [0, 13.4, 0], [6, 12.6, 0], [11, 9.6, 0]], 0.4, 40), GOLD).f(rbox(14.8, 3, 0.4, 0.2), GOLD, 0, 11, -0.4);
  });
  group.add(arch.mesh({ outline: 0.04 }), s);
}
const heart = (w) => { const p = []; for (let i = 0; i <= 40; i++) { const t = (i / 40) * Math.PI * 2; p.push([w * 0.0625 * 16 * Math.sin(t) ** 3, w * 0.0625 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]); } return p; };
function swan(m, x, y, z, yaw, s) {
  m.at(mat4(x, y, z, 0, yaw, 0, s), (k) => {
    k.s(ball(1.4, 16), '#ffffff', 0, 0.8, 0, 0, 0, 0, 0.85, 0.62, 1.3).s(tube([[0, 1, 1.4], [0, 2.4, 2.1], [0, 3.5, 1.7], [0, 3.8, 2.3]], 0.28, 22), '#ffffff').s(ball(0.4, 12), '#ffffff', 0, 3.75, 2.4).s(cone(0.17, 0.6, 10), '#ff8a2a', 0, 3.65, 2.9, Math.PI / 2);
    for (const sx of [-1, 1]) k.s(ball(0.9, 12), '#ffe9f2', sx * 1, 1.3, -0.2, -0.35, 0, sx * 0.2, 0.3, 0.75, 1.5).s(ball(0.07, 6), DARK, sx * 0.3, 3.85, 2.55);
  });
}
function loveTunnel(course, group, spins) {
  const p = course.portals.find((k) => k.kind === 'love'), m = new Model(), H = heart(5.4);
  const face = new THREE.Shape(H.map(([x, y]) => new THREE.Vector2(x, y))), hole = new THREE.Path();
  hole.absarc(0, -1.6, 2.9, 0, Math.PI * 2, true);
  face.holes.push(hole);
  const plate = new THREE.ExtrudeGeometry(face, { depth: 0.9, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.25, bevelSegments: 2, curveSegments: 24 });
  // Seen from the plaza, so everything faces -z.
  m.at(mat4(p.x, 4.2, p.z + 1.7, 0, Math.PI, 0), (k) => {
    k.s(plate, '#ff6fa3', 0, 0, -0.9).s(torus(2.95, 0.42, Math.PI * 2, 32, 10), '#fff0f6', 0, -1.6, 0.25);
    k.s(tube(H.slice(0, -1).map(([x, y]) => [x * 1.02, y * 1.02, 0.1]), 0.34, 100, 8, true), RED);
    for (const s of [-1, 1]) k.s(slab(heart(0.9), 0.35, 0.08), s < 0 ? RED : '#ffffff', s * 2.9, 3.1, 0.4, 0, 0, s * -0.2);
  });
  swan(m, -8.5, 0, course.plaza.z + 28, 2.6, 1.5); swan(m, 8.5, 0, course.plaza.z + 28, -2.6, 1.5);
  group.add(m.mesh({ outline: 0.04 }));
  const t = tunnelMouth(3, ['#ff9cc4', '#8c1f55']);
  t.group.position.set(p.x, 2.6, p.z + 1.9); t.group.rotation.y = Math.PI;
  group.add(t.group); spins.push(t);
  const s = sign('TUNNEL OF LOVE', 10, 1.7, { bg: '#c2245e', fg: '#ffffff' });
  s.position.set(p.x, 10.6, p.z + 1.4); s.rotation.y = Math.PI;
  group.add(s);
}

// ------------------------------------------------------------------ moles and clowns
function mole(v) {
  const m = new Model(), F = '#8a5f45', hat = [RED, GOLD, BLUE, TEAL, PURPLE][v % 5];
  // Faces the tee end of the lane, where the players come from.
  m.s(lathe([[1.35, -1.75], [1.42, 0], [1.3, 0.8], [0.95, 1.35], [0.5, 1.62], [0, 1.72]], 22), F).s(ball(0.95, 14), '#d9b08c', 0, -0.1, 0.72, 0, 0, 0, 0.95, 1.1, 0.75);
  m.s(ball(0.48, 14), '#d9b08c', 0, 0.62, 1.2, 0, 0, 0, 1.2, 0.8, 0.9).s(ball(0.26, 12), '#ff7fa0', 0, 0.86, 1.58).f(rbox(0.42, 0.42, 0.14, 0.05), '#ffffff', 0, 0.18, 1.5);
  for (const s of [-1, 1]) m.s(ball(0.2, 10), '#ffffff', s * 0.44, 1.12, 1.0).s(ball(0.12, 8), '#1c1c26', s * 0.42, 1.12, 1.16).s(ball(0.36, 10), '#ff9fb4', s * 1.2, -0.35, 1.05, 0, 0, 0, 0.9, 0.7, 1).rod([s * 0.6, 0.55, 1.45], [s * 1.35, 0.7, 1.4], 0.035, DARK, 4);
  m.s(lathe([[1.28, 1.05], [1.4, 1.1], [1.22, 1.2], [1.05, 1.75], [0.6, 2.15], [0, 2.25]], 22), hat).f(rbox(0.3, 0.7, 2, 0.12), CREAM, 0, 1.95, 0);
  return m.mesh({ outline: 0.04 });
}
const CLOWNS = [['#3fd06b', BLUE, '#ffd9c2'], ['#ff7a1c', RED, '#fff1e4'], ['#ff5ab0', TEAL, '#ffe0c8']];
function clown(m, course, q) {
  const [hair, hat, skin] = CLOWNS[q.k + 1];
  // Faces -x, the way the ramp comes from. The mouth is the opening in the wall.
  m.at(mat4(q.x - 1, course.ramp.h, q.z, 0, -Math.PI / 2, 0), (k) => {
    k.s(ball(3.05, 24), skin, 0, 8.1, -0.1, 0, 0, 0, 1, 1, 0.55);
    k.s(torus(2.55, 0.42, Math.PI, 26, 10), '#e01f36', 0, 2.5, 0.1, 0, 0, 0, 1.03, 1.05, 1).rod([-2.63, 0.1, 0.1], [-2.63, 2.5, 0.1], 0.42, '#e01f36', 10).rod([2.63, 0.1, 0.1], [2.63, 2.5, 0.1], 0.42, '#e01f36', 10);
    k.s(ball(0.95, 18), '#ff2f3f', 0, 7.1, 1.75).s(ball(0.26, 8), '#ffb3ba', -0.3, 7.5, 2.5);
    for (const s of [-1, 1]) {
      k.s(ball(0.85, 16), '#ffffff', s * 1.15, 8.9, 1.25, 0, 0, 0, 0.85, 1.2, 0.5).s(ball(0.4, 12), '#2f6fe0', s * 1.05, 8.75, 1.62, 0, 0, 0, 1, 1.15, 0.5).s(ball(0.19, 8), '#12121a', s * 1.0, 8.75, 1.82);
      k.s(tube([[s * 0.5, 10.2, 1.2], [s * 1.2, 10.65, 1.1], [s * 1.9, 10.2, 0.95]], 0.15, 10), DARK).s(ball(0.6, 12), '#ff9fb0', s * 2.05, 7.2, 1.0, 0, 0, 0, 1, 0.9, 0.4);
      for (const [x, y, r] of [[2.9, 9.4, 0.95], [3.25, 8.3, 0.85], [3.05, 7.2, 0.75], [2.4, 10.3, 0.8]]) k.s(ball(r, 12), hair, s * x, y, -0.3);
    }
    k.s(lathe([[1.75, 0], [1.8, 0.2], [1.05, 0.35], [0.95, 1.9], [0, 2]], 20), hat, q.k * 0.4, 10.7, 0, 0.1, 0, q.k * -0.12).s(cyl(1.07, 1.1, 0.4, 20), GOLD, q.k * 0.45, 11.3, 0.05, 0.1, 0, q.k * -0.12);
    // Upper teeth on the clowns either side; the middle one's move.
    if (q.k) for (let i = -2; i <= 2; i++) k.f(rbox(0.72, 0.75, 0.3, 0.12), '#ffffff', i * 0.78, 4.55 - Math.abs(i) * 0.22, -0.15);
  });
}
function clownWall(course, group, spins) {
  const C = course.clown, m = new Model(), y = course.ramp.h;
  for (const d of course.decks) if (d.kind === 'clownpillar') for (let i = 0; i < 6; i++) m.f(box(2, 1, d.hz * 2), i % 2 ? RED : CREAM, d.x, d.y - 2.5 + i, d.z);
  m.f(rbox(2, 6.4, 20.4, 0.3), BLUE, C.x, y + 8, C.z);
  for (const z of [-10.4, 10.4]) m.s(cyl(0.7, 0.7, 13, 16), GOLD, C.x, y + 6, C.z + z).s(ball(1.1, 16), RED, C.x, y + 13.2, C.z + z);
  for (let i = 0; i < 13; i++) m.s(ball(0.42, 10), i % 2 ? '#fff3a8' : RED, C.x - 1.1, y + 11.2, C.z - 9 + i * 1.5);
  for (const q of course.mouths) {
    clown(m, course, q);
    const t = tunnelMouth(3.2, q.k ? ['#7a1230', '#c22a44'] : ['#ffd23f', '#e0701a']);
    t.group.position.set(q.x + 0.7, y + 2.5, q.z); t.group.rotation.y = -Math.PI / 2;
    group.add(t.group); spins.push(t);
  }
  group.add(m.mesh({ outline: 0.045 }));
  // The back of the wall, and where each mouth comes out.
  const outs = new Model();
  for (const p of course.portals) {
    const c = p.kind === 'love' ? PINK : GOLD;
    outs.at(mat4(p.to.x, p.to.y, p.to.z, 0, p.to.yaw, 0), (k) => {
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI; k.s(torus(3.6, 0.46, Math.PI / 10 + 0.02, 3, 10), i % 2 ? CREAM : c, 0, 0.2, 0, 0, 0, a); }
      for (const s of [-1, 1]) k.s(cyl(0.7, 0.85, 0.6, 14), RED, s * 3.6, 0.3, 0);
    });
  }
  group.add(outs.mesh({ outline: 0.04 }));
}
function teeth(mv) {
  const m = new Model(), b = mv.boxes[0];
  m.f(rbox(0.5, 0.7, b.hz * 2, 0.15), '#ff8a9a', 0, b.hy - 0.3, 0);
  for (let i = 0; i < 5; i++) m.f(rbox(0.6, b.hy * 2 - 0.5, 0.96, 0.2), '#ffffff', 0, -0.25, -2.08 + i * 1.04);
  return m.mesh({ outline: 0.04 });
}

// ------------------------------------------------------------------ alley, tent and rides
function alley(course) {
  const m = new Model();
  for (const p of ofKind(course, 'bottle')) {
    m.s(lathe([[0, 0], [1.45, 0], [1.5, 0.2], [1.5, 2.6], [1.2, 3.5], [0.62, 4.3], [0.58, 5.1], [0.75, 5.2], [0.75, 5.5], [0, 5.5]], 26), (x, y) => (y > 5.05 ? RED : y > 1.0 && y < 2.4 ? '#c9e6f5' : '#ffffff'), p.x, 0, p.z);
    m.s(torus(1.52, 0.09, Math.PI * 2, 28), RED, p.x, 1.0, p.z, Math.PI / 2).s(torus(1.52, 0.09, Math.PI * 2, 28), RED, p.x, 2.4, p.z, Math.PI / 2);
  }
  // Hoops leaning about, and a strongman's high striker beside the ramp.
  const A = course.alley;
  for (const [z, c] of [[-6, TEAL], [10, PINK], [24, GOLD], [40, BLUE]]) m.s(torus(1.7, 0.2), c, A.x1 + 2.2, 1.7, z, 0, Math.PI / 2 - 0.2, 0);
  m.at(mat4(118, 0, 10.5, 0, Math.PI, 0), (k) => {
    k.f(rbox(5, 1.2, 4, 0.3), RED, 0, 0.6, 0).f(rbox(1.6, 20, 0.7, 0.2), CREAM, 0, 10.5, -1).s(cyl(1, 1.2, 0.6, 18), GOLD, 0, 1.4, 0.9);
    for (let i = 0; i < 9; i++) k.f(rbox(1.3, 1.5, 0.2, 0.08), ['#4cc37e', '#7be36b', '#c6e04a', '#ffd23f', '#ffb52e', '#ff8a2a', '#ff6a3a', RED, '#c2245e'][i], 0, 3 + i * 1.8, -0.6);
    k.s(lathe([[0, 0], [1.5, 0.2], [1.6, 1], [1, 1.9], [0.3, 2.2], [0, 2.3]], 20), GOLD, 0, 20.4, -1).s(ball(0.5, 12), RED, 0, 12.4, -0.35);
    k.rod([2.6, 1.2, 1.5], [3.6, 4.4, 1.5], 0.16, '#8a5a3a').s(cyl(0.65, 0.65, 1.7, 16), BLUE, 2.5, 1.4, 1.5, 0, 0, 1.3);
  });
  return m.mesh({ outline: 0.04 });
}
function seal(m, x, y, z, yaw) {
  m.at(mat4(x, y, z, 0, yaw, 0), (k) => {
    const G = '#5f6f8c';
    k.s(ball(0.8, 14), G, 0, 0.6, -0.4, 0.6, 0, 0, 0.9, 0.85, 1.6).s(capsule(0.5, 1.1, 12), G, 0, 1.6, 0.35, 0.2).s(ball(0.52, 14), G, 0, 2.6, 0.55).s(cone(0.3, 0.6, 12), G, 0, 2.95, 0.85, 0.7).s(ball(0.12, 8), DARK, 0, 3.2, 1.05);
    for (const s of [-1, 1]) k.s(ball(0.45, 10), G, s * 0.85, 0.7, 0.4, 0, 0, s * 0.6, 1.3, 0.28, 0.7).s(ball(0.09, 6), '#12121a', s * 0.26, 2.75, 0.95).s(ball(0.35, 10), G, s * 0.35, 0.35, -1.7, 0, s * 0.4, 0, 0.7, 0.25, 1.4);
    k.s(ball(0.85, 18), (px, py, pz) => [RED, '#ffffff', BLUE, '#ffffff', GOLD, '#ffffff'][Math.floor(((Math.atan2(pz, px) + Math.PI) / (Math.PI * 2)) * 5.99)], 0, 4.1, 1.15, 0.5);
  });
}
function bigTop(course, group) {
  const T = course.tent, seg = 24, R = T.r + 12, eave = 13, top = 31, roof = new Model(), m = new Model();
  for (let i = 0; i < seg; i++) {
    const w = (Math.PI * 2) / seg, a = i * w, c = i % 2 ? RED : CREAM, mid = a + w / 2;
    // The canvas sags between the king pole and the eave.
    roof.s(new THREE.LatheGeometry([[R, eave], [R * 0.78, eave + 2.2], [R * 0.5, eave + 6.4], [R * 0.25, eave + 11.4], [0.8, top]].map(([r, y]) => new THREE.Vector2(r, y)), 3, a, w), c, T.x, 0, T.z);
    roof.s(new THREE.CylinderGeometry(R, R, 1.5, 3, 1, true, a, w), i % 2 ? GOLD : BLUE, T.x, eave - 0.7, T.z);
    m.s(cyl(1.35, 1.35, 0.14, 16), i % 2 ? GOLD : BLUE, T.x + Math.sin(mid) * R, eave - 1.4, T.z + Math.cos(mid) * R, Math.PI / 2, 0, -mid, 1.5, 1, 0.8);
    if (i % 2 === 0) {
      const x = T.x + Math.sin(a) * (R - 0.4), z = T.z + Math.cos(a) * (R - 0.4);
      if (course.out(x, z) > 1.5) m.s(cyl(0.3, 0.36, eave, 10), GOLD, x, eave / 2, z).s(torus(0.42, 0.14), RED, x, 4, z, Math.PI / 2).rod([x, eave - 0.5, z], [T.x + Math.sin(a) * (R + 9), 0, T.z + Math.cos(a) * (R + 9)], 0.07, CREAM, 5);
    }
  }
  const pole = ofKind(course, 'pole')[0];
  m.s(cyl(0.5, 0.6, pole.h, 14), (x, y) => (Math.sin(y * 2.2) > 0 ? RED : CREAM), pole.x, pole.h / 2, pole.z);
  m.s(lathe([[0, 0], [1.4, 0.2], [0.7, 1], [0.25, 1.6], [0.2, 6], [0, 6]], 16), GOLD, T.x, top - 0.4, T.z).s(slab([[0, 0], [4.4, -1.1], [0, -2.2]], 0.14), RED, T.x + 0.1, top + 5.4, T.z);
  // Circus podiums, two of them with a seal on top.
  ofKind(course, 'drum').forEach((p, i) => {
    m.s(lathe([[p.r, 0.3], [p.r * 0.86, p.h - 0.35]], 24), i % 2 ? BLUE : RED, p.x, 0, p.z).s(lathe([[p.r + 0.12, 0], [p.r + 0.12, 0.35], [p.r - 0.1, 0.35]], 24), GOLD, p.x, 0, p.z);
    m.s(lathe([[p.r * 0.8, p.h - 0.4], [p.r + 0.1, p.h - 0.35], [p.r + 0.1, p.h], [0, p.h]], 24), GOLD, p.x, 0, p.z);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; m.s(ball(0.24, 8), CREAM, p.x + Math.cos(a) * (p.r * 0.93), p.h * 0.5, p.z + Math.sin(a) * (p.r * 0.93)); }
    if (p.r > 1.6) seal(m, p.x, p.h, p.z, i ? 2.2 : -2.2);
  });
  // The trapeze truss across the ring.
  const Z = course.trapeze;
  for (const s of [-1, 1]) m.s(cyl(0.3, 0.4, Z.y + 1, 10), PURPLE, Z.x + s * 21, (Z.y + 1) / 2, Z.z);
  for (const y of [0, 1.1]) m.rod([Z.x - 21, Z.y + y, Z.z], [Z.x + 21, Z.y + y, Z.z], 0.2, PURPLE);
  for (let i = 0; i < 20; i++) m.rod([Z.x - 21 + i * 2.1, Z.y + (i % 2) * 1.1, Z.z], [Z.x - 18.9 + i * 2.1, Z.y + ((i + 1) % 2) * 1.1, Z.z], 0.1, GOLD, 5);
  const canvas = roof.mesh({ mat: new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide }), shadow: false });
  // Bleachers round the ring, with a crowd.
  const spots = [];
  for (let row = 0; row < 3; row++) {
    const r = T.r + 2.6 + row * 2.5, y = 1.2 + row * 1.3, n = Math.floor((Math.PI * 2 * r) / 2.7);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, x = T.x + Math.sin(a) * r, z = T.z + Math.cos(a) * r;
      if ([-3, 3].some((o) => course.out(x + Math.cos(a) * o, z - Math.sin(a) * o) < 2.2)) continue;
      m.f(rbox(3, 0.35, 1.6, 0.1), [RED, BLUE, GOLD][row], x, y, z, 0, a, 0).f(box(0.3, y, 0.3), '#8a5a3a', x, y / 2, z);
      if ((i * 7 + row * 3) % 5 < 3) spots.push({ x, y: y + 0.18, z, yaw: a + Math.PI, s: 1.25 });
    }
  }
  group.add(canvas, m.mesh());
  const fans = crowd(spots, ['casual', 'casual2-f', 'cowboy', 'casual3', 'chef-f', 'suit', 'kimono-f', 'pug']);
  group.add(fans.group);
  return fans;
}
function trapeze(course) {
  const Z = course.trapeze, m = new Model();
  for (const s of [-1, 1]) m.rod([0, 0, s * 0.8], [0, -Z.len + 1.6, s * 0.8], 0.09, CREAM, 6);
  m.s(ball(Z.r, 26), (x, y, z) => [RED, '#ffffff', BLUE, '#ffffff', GOLD, '#ffffff'][Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 5.99)], 0, -Z.len, 0, Math.PI / 2).s(cyl(0.5, 0.5, 0.3, 14), GOLD, 0, -Z.len + Z.r, 0);
  return m.mesh({ outline: 0.05 });
}

function ferrisWheel(course) {
  const W = course.wheel, g = new THREE.Group(), base = new Model();
  g.position.set(W.x, 0, W.z);
  g.rotation.y = Math.PI / 4;
  base.f(rbox(22.4, 1.2, 8.6, 0.3), RED, 0, 0.6, 0).f(rbox(21.6, 1.9, 7.8, 0.3), BLUE, 0, 2, 0).f(rbox(22, 0.3, 8.2, 0.14), GOLD, 0, 3, 0);
  for (const z of [-2.9, 2.9]) for (const s of [-1, 1]) { base.rod([s * 9, 3, z], [0, W.y, z], 0.5, CREAM, 10, 0.4); base.rod([s * 5.3, 10.6, z], [0, 10.6, z], 0.22, GOLD); }
  base.s(cyl(1.4, 1.4, 7.2, 20), GOLD, 0, W.y, 0, Math.PI / 2);
  for (const s of [-1, 1]) base.s(lathe([[2.2, 0], [2.2, 0.3], [1, 0.9], [0, 1.1]], 20), RED, 0, W.y, s * 3.6, (s * Math.PI) / 2);
  g.add(base.mesh({ outline: 0.05 }));
  const wheel = new THREE.Group(), rim = new Model(), N = 16;
  wheel.position.y = W.y;
  for (const z of [-1.8, 1.8]) {
    rim.s(torus(W.r, 0.32, Math.PI * 2, 72, 8), RED, 0, 0, z).s(torus(W.r * 0.86, 0.16, Math.PI * 2, 60, 6), GOLD, 0, 0, z).s(torus(W.r * 0.45, 0.2, Math.PI * 2, 40, 6), GOLD, 0, 0, z);
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2, b = a + Math.PI / N, at = (r, t) => [Math.cos(t) * r, Math.sin(t) * r, z];
      rim.rod(at(1, a), at(W.r, a), 0.13, CREAM, 6).rod(at(W.r * 0.86, a), at(W.r, b), 0.09, GOLD, 5).rod(at(W.r, b), at(W.r * 0.86, a + (2 * Math.PI) / N), 0.09, GOLD, 5);
    }
  }
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; rim.rod([Math.cos(a) * W.r, Math.sin(a) * W.r, -1.8], [Math.cos(a) * W.r, Math.sin(a) * W.r, 1.8], 0.16, GOLD, 6); }
  wheel.add(rim.mesh());
  const pts = [];
  for (let i = 0; i < 80; i++) { const a = (i / 80) * Math.PI * 2; for (const z of [-2.15, 2.15]) pts.push([Math.cos(a) * W.r, Math.sin(a) * W.r, z]); }
  const lights = chaser(pts, 0.26, '#fff3a8', '#ff7a5a');
  wheel.add(lights);
  g.add(wheel);
  const cabs = [];
  for (let i = 0; i < N; i++) {
    const c = [RED, GOLD, TEAL, BLUE][i % 4], m = new Model();
    m.s(lathe([[0, -3.1], [0.9, -3], [1.4, -2.3], [1.5, -1.6], [1.35, -1.6], [1.25, -2.2], [0, -2.5]], 18), c).s(torus(1.45, 0.1, Math.PI * 2, 22), CREAM, 0, -1.6, 0, Math.PI / 2);
    m.s(lathe([[1.7, 0], [1.2, 0.45], [0.2, 0.9], [0, 0.95]], 18), CREAM, 0, -0.1, 0);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.78; m.rod([Math.cos(a) * 1.35, -1.6, Math.sin(a) * 1.35], [Math.cos(a) * 1.35, 0, Math.sin(a) * 1.35], 0.06, GOLD, 5); }
    const cab = m.mesh();
    g.add(cab); cabs.push(cab);
  }
  return {
    group: g, lights,
    update(time) {
      const r = time * 0.18;
      wheel.rotation.z = r;
      cabs.forEach((c, i) => { const a = r + (i / N) * Math.PI * 2; c.position.set(Math.cos(a) * W.r, W.y + Math.sin(a) * W.r, 0); c.rotation.z = Math.sin(time * 1.3 + i) * 0.08; });
    },
  };
}

/** A coaster round the edge of the fairground, with a train on it. */
function coaster(course) {
  const g = new THREE.Group(), m = new Model(), B = course.bounds, x0 = B.minX + 30, x1 = B.maxX - 28, z0 = B.minZ + 30, z1 = B.maxZ - 26, mx = (x0 + x1) / 2;
  const pts = [[x0, 8, z0 + 30], [x0, 30, 40], [x0, 34, 60], [x0 - 2, 12, 96], [x0 + 6, 9, z1 - 12], [x0 + 34, 20, z1], [mx - 40, 9, z1 + 2], [mx, 24, z1], [mx + 34, 10, z1 + 2], [x1 - 34, 26, z1 - 2], [x1 - 2, 13, z1 - 18], [x1, 32, 84], [x1, 10, 46], [x1 + 2, 24, 14], [x1 - 6, 14, z0 + 14], [x1 - 40, 9, z0], [mx + 30, 22, z0 - 2], [mx - 10, 9, z0], [mx - 50, 18, z0], [x0 + 20, 8, z0 + 4]];
  const path = curve(pts, true), n = 220, L = path.getLength(), up = new THREE.Vector3(0, 1, 0);
  const frame = (u) => { const p = path.getPointAt(((u % 1) + 1) % 1), t = path.getTangentAt(((u % 1) + 1) % 1), s = new THREE.Vector3().crossVectors(up, t).normalize(); return { p, t, s, n: new THREE.Vector3().crossVectors(t, s) }; };
  const railL = [], railR = [], spine = [];
  for (let i = 0; i < n; i++) {
    const { p, s, n: nn } = frame(i / n);
    railL.push(p.clone().addScaledVector(s, 0.8).toArray()); railR.push(p.clone().addScaledVector(s, -0.8).toArray()); spine.push(p.clone().addScaledVector(nn, -0.9).toArray());
    m.rod(railL[i], railR[i], 0.09, CREAM, 4).rod(p.clone().addScaledVector(nn, -0.9).toArray(), p.toArray(), 0.12, BLUE, 4);
    if (i % 6 === 0 && course.out(p.x, p.z) > 4) { const y = course.heightAt(p.x, p.z); m.rod([p.x, y, p.z], [p.x, p.y - 0.9, p.z], 0.34, CREAM, 8).s(cyl(0.8, 1, 0.6, 12), '#8b8f98', p.x, y + 0.2, p.z); }
  }
  for (const r of [railL, railR]) m.s(tube(r, 0.15, n * 2, 5, true), RED);
  m.s(tube(spine, 0.34, n * 2, 6, true), BLUE);
  g.add(m.mesh());
  const cars = [];
  for (let i = 0; i < 6; i++) {
    const c = new Model();
    c.s(ball(1.25, 16), i ? [GOLD, TEAL, PURPLE][i % 3] : RED, 0, 0.75, 0, 0, 0, 0, 0.85, 0.65, 1.35).f(rbox(1.7, 0.9, 1.7, 0.25), DARK, 0, 1.15, -0.1).f(rbox(1.7, 1.2, 0.4, 0.2), CREAM, 0, 1.6, -0.9);
    for (const sx of [-0.45, 0.45]) c.s(ball(0.34, 10), ['#ffd9c2', '#c98f6a', '#8a5a3f'][(i + (sx > 0)) % 3], sx, 2, -0.35).rod([sx, 1.5, -0.2], [sx * 1.5, 2.9, 0.1], 0.1, TOYS[(i * 2 + (sx > 0)) % 5]);
    if (!i) c.s(cone(0.5, 1, 14), GOLD, 0, 0.8, 1.9, Math.PI / 2);
    const mesh = c.mesh({ outline: 0.04 });
    g.add(mesh); cars.push(mesh);
  }
  const basis = new THREE.Matrix4();
  let u = 0, last = 0, v = 20;
  return {
    group: g,
    update(time) {
      const dt = Math.min(0.1, Math.max(0, time - last)); last = time;
      // Fast in the dips, slow over the tops.
      const y = path.getPointAt(u % 1).y;
      v += (Math.sqrt(Math.max(60, 2 * 14 * (42 - y))) * 0.8 - v) * Math.min(1, dt * 3);
      u = (u + (v * dt) / L) % 1;
      cars.forEach((c, i) => { const f = frame(u - (i * 3.4) / L); basis.makeBasis(f.s, f.n, f.t); c.quaternion.setFromRotationMatrix(basis); c.position.copy(f.p); });
    },
  };
}

// ------------------------------------------------------------------ all together
export default function build(course) {
  const group = new THREE.Group(), spins = [];
  group.add(ground(course), walls(course));
  const stands = new Model(), toys = new Model();
  for (const d of course.decks.filter((k) => k.kind === 'stall')) { stall(stands, toys, d); stallSign(d, group); }
  group.add(stands.mesh({ outline: 0.035 }), toys.mesh());
  mirrors(course, group);
  loveTunnel(course, group, spins);
  clownWall(course, group, spins);
  group.add(alley(course));
  const fans = bigTop(course, group), wheel = ferrisWheel(course), ride = carousel(course), track = coaster(course);
  group.add(wheel.group, ride.object, track.group);

  const make = { duck: (m) => duck(m.dir), mole: (m) => mole(m.v), teeth, trapeze: () => trapeze(course) };
  const moving = course.movers.filter((m) => make[m.id]).map((m) => follow(m, make[m.id](m)));
  for (const d of moving) group.add(d.object);

  // Duck rails with a painted wave board along each side of the lane.
  const rails = new Model();
  for (const r of course.duckRows) {
    rails.f(box(21, 0.08, 1.2), '#2a3a6a', 0, 0.06, r.z).f(box(21, 0.1, 0.3), GOLD, 0, 0.07, r.z);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) rails.s(cyl(0.9, 0.9, 0.3, 18), i % 2 ? '#7cc4f4' : BLUE, s * (11.6 + i * 1.3), 2.6, r.z, Math.PI / 2);
  }
  group.add(rails.mesh());

  // Garlands of bulbs along the midway and the mole lane.
  const poles = new Model(), strings = [];
  const garland = (a, b) => { for (let i = 0; i <= 14; i++) { const t = i / 14; strings.push([a[0] + (b[0] - a[0]) * t, 8.6 - Math.sin(t * Math.PI) * 1.4, a[1] + (b[1] - a[1]) * t]); } };
  const lines = [[-12, 11, 25, 39, 54].map((z) => [[-13, z], [13, z]]), [68, 54, 40, 20, 8].map((z) => [[76, z], [100, z]])];
  for (const rows of lines) rows.forEach((row, i) => {
    for (const [x, z] of row) poles.s(cyl(0.16, 0.24, 9, 10), CREAM, x, 4.5, z).s(ball(0.42, 12), GOLD, x, 9.1, z);
    garland(...row);
    if (rows[i + 1]) for (const k of [0, 1]) garland(row[k], rows[i + 1][k]);
  });
  group.add(poles.mesh());
  const bulbs = chaser(strings, 0.24);
  group.add(bulbs);

  for (const [text, x, y, z, yaw, bg, w] of [['BIG TOP', course.tent.x, 14.5, course.tent.z - course.tent.r - 12.5, Math.PI, '#c22a44', 13], ['WHACK A MOLE', 88, 11, 74, 0, '#1f7f7c', 13], ['PICK A CLOWN', 104, 9.5, course.ramp.z, -Math.PI / 2, '#5b2aa0', 13]]) {
    const s = sign(text, w, 2.4, { bg, fg: '#ffe28a' });
    s.position.set(x, y, z); s.rotation.y = yaw;
    group.add(s);
  }
  const frame = new Model();
  for (const z of [course.ramp.z - 11.5, course.ramp.z + 11.5]) frame.s(cyl(0.4, 0.5, 11, 12), PURPLE, 104.3, 5.5, z).s(ball(0.8, 14), GOLD, 104.3, 11.4, z);
  frame.f(rbox(0.4, 3, 23, 0.15), GOLD, 104.4, 9.5, course.ramp.z);
  for (const x of [76.5, 99.5]) frame.s(cyl(0.4, 0.5, 12, 12), TEAL, x, 6, 73.6).s(ball(0.8, 14), GOLD, x, 12.6, 73.6);
  frame.f(rbox(23, 3, 0.4, 0.15), GOLD, 88, 11, 73.7);
  group.add(frame.mesh({ outline: 0.04 }));

  const bunches = [[-30, 64], [32, 70], [66, 70], [-13.8, 24], [13.8, 24], [104, 60], [158, 16], [188, 30]].map(([x, z], n) => {
    const m = new Model();
    m.f(rbox(0.9, 0.9, 0.9, 0.15), BLUE, 0, 0.45, 0);
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4, r = i ? 1.4 : 0, h = 6 + (i % 3) * 0.95, c = [RED, GOLD, TEAL, BLUE, PINK][(i + n) % 5];
      m.s(lathe([[0, -1.05], [0.3, -0.85], [0.8, -0.1], [0.86, 0.35], [0.6, 0.85], [0, 1.05]], 14), c, Math.cos(a) * r, h, Math.sin(a) * r).rod([0, 0.9, 0], [Math.cos(a) * r, h - 1, Math.sin(a) * r], 0.025, CREAM, 3);
    }
    const b = m.mesh();
    b.position.set(x, course.heightAt(x, z), z);
    group.add(b);
    return b;
  });

  return {
    group,
    update(time, tick = time * 60) {
      ride.update(tick);
      for (const d of moving) d.update(tick);
      wheel.update(time); track.update(time); fans.update(time);
      for (const s of spins) s.update(time);
      ride.lights.userData.update(time); wheel.lights.userData.update(time); bulbs.userData.update(time);
      bunches.forEach((b, i) => { b.rotation.z = Math.sin(time * 1.1 + i) * 0.04; b.rotation.x = Math.cos(time * 0.9 + i * 2) * 0.04; });
    },
  };
}
