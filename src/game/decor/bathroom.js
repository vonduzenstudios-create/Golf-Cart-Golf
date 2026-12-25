// Bathroom scenery: wash basin and towels, flannel walls, toothbrush, shampoo pumps, plumbing, bath, soap and shower.
// Colliders, pipes and the whirlpool live in shared/courses/bathroom.js; this only draws.
import * as THREE from 'three';
import { mat4 } from '../toon.js';
import { drawMovers } from '../adventure-decor-kit.js';
import { Kit, deckMat, roomWall, puddle, sticker, words, puffs, glow, windowPane, dish, byKind } from '../household-kit.js';

const CHROME = '#c8d3da', CHINA = '#fdffff', TEAL = '#3fb0b8', INK = '#22242c', PASTEL = ['#ffb35a', '#8fd3a8', '#ff9eb0', '#a9a4ec'];

/** A rubber duck facing +z, about 6 m long at scale 1, resting on y = 0. */
function duck(k, m, color = '#ffd23f', dark = '#ffc21e') {
  k.within(m, (q) => {
    q.ball(0, 2.3, 0, 3.1, color, 0.8, 1.16).add(new THREE.ConeGeometry(1.5, 3, 16), color, mat4(0, 3.6, -3.2, -0.9)).cyl(0, 4.2, 1.1, 1.3, 1.9, 1.4, color).ball(0, 5.7, 1.4, 2.05, color);
    q.ball(0, 5.45, 3.4, 1, '#ff8a2a', 0.28, 1.1, 1.25).ball(0, 5.05, 3.3, 0.85, '#f0701e', 0.28, 1, 1.1).tube([[0, 7.6, 1.2], [0.1, 8.5, 0.8], [0.7, 8.6, 0.2]], 0.3, color, 8, 6);
    for (const s of [-1, 1]) q.ball(s * 0.95, 6.35, 2.95, 0.5, '#ffffff').ball(s * 1.02, 6.4, 3.25, 0.28, INK).within(mat4(s * 2.75, 2.9, -0.3, 0.25, s * 0.18, s * 0.12), (w) => w.ball(0, 0, 0, 1.6, dark, 0.72, 1.3, 0.34));
  });
}

// ------------------------------------------------------------------ the room
function room(course, theme, group) {
  const R = course.room, k = new Kit(), H = 100;
  const tiles = (u, v) => (v > 5 ? '#eaf7f8' : v === 5 ? '#4fb0b8' : v === 4 ? '#f7fdff' : (u + v) & 1 ? '#cfeaf0' : '#bfe0e8');
  roomWall(k, '+x', R.x0, R.z0, R.z1, 0, H, 8, tiles);
  roomWall(k, '-x', R.x1, R.z0, R.z1, 0, H, 8, tiles);
  roomWall(k, '+z', R.z0, R.x0, R.x1, 0, H, 8, tiles);
  roomWall(k, '-z', R.z1, R.x0, R.x1, 0, H, 8, tiles);
  windowPane(k, group, -46, 70, R.z1 - 0.3, 52, 34, Math.PI, theme.night ? '#22306a' : '#dff6ff');
  // On the sill: a fern and a jar of cotton wool.
  k.lathe(-60, 51.4, R.z1 - 4, [[0, 0], [3, 0], [3.8, 6], [0, 6]], '#ff9eb0');
  for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 5 + (i % 3) * 2; k.tube([[-60, 57, R.z1 - 4], [-60 + Math.cos(a) * r * 0.5, 63 + (i % 4), R.z1 - 5 - Math.abs(Math.sin(a)) * r * 0.4], [-60 + Math.cos(a) * r, 58 + (i % 5), R.z1 - 5 - Math.abs(Math.sin(a)) * r * 0.8]], 0.6, i % 2 ? '#5fae5a' : '#4c9a50', 10, 6); }
  k.cyl(-32, 54.5, R.z1 - 4, 3, 3, 6, '#d8f0f4').cyl(-32, 58.2, R.z1 - 4, 3.2, 3.2, 1.4, CHROME); for (let i = 0; i < 7; i++) k.ball(-32 + Math.cos(i * 2.4) * 1.8, 53.5 + (i % 3) * 1.6, R.z1 - 5.6 + Math.sin(i * 2.4) * 1.3, 1.5, '#ffffff');
  // A heated rail of towels above the bath.
  for (const z of [10, 62]) k.cyl(R.x0 + 3, 50, z, 0.9, 0.9, 58, CHROME);
  for (let i = 0; i < 8; i++) k.cyl(R.x0 + 3, 25 + i * 7, 36, 0.7, 0.7, 52, CHROME, 12, Math.PI / 2);
  k.round(R.x0 + 4.4, 58, 26, 3.4, 34, 24, 1.2, '#ffb35a').round(R.x0 + 4.6, 44, 26, 3.4, 3, 24.2, 0.6, '#fff3e0').round(R.x0 + 4.4, 50, 50, 3.4, 28, 16, 1.2, '#8fd3a8').round(R.x0 + 4.6, 39, 50, 3.4, 2, 16.2, 0.6, '#ffffff');
  // The mirror cabinet over the basin.
  k.round(0, 58, R.z0 + 3, 64, 44, 6, 1.6, '#ffffff').box(0, 58, R.z0 + 6.2, 58, 38, 0.4, '#cfeef6').box(-15, 58, R.z0 + 6.5, 6, 44, 0.2, '#e8f9fd', 0, 0, -0.5).box(-6, 58, R.z0 + 6.5, 2.4, 44, 0.2, '#e8f9fd', 0, 0, -0.5);
  for (const s of [-1, 1]) k.lathe(s * 41, 54, R.z0 + 5, [[1.4, 0], [1.8, 3], [4.4, 5], [4.8, 10], [3.6, 14], [0, 15.4]], '#fff3c9').round(s * 41, 53, R.z0 + 2.4, 5, 4, 4.4, 0.8, CHROME);
  group.add(k.mesh({ outline: 0.05, shadow: false }));
}

// ------------------------------------------------------------------ basin and towels
function towel(k, d, color, trim) {
  k.within(deckMat(d), (q) => q.rod([0, d.hy - 1.05, -d.hz], [0, d.hy - 1.05, d.hz], 1.05, color).box(0, -0.4, 0, 1.9, d.hy * 2 - 1.2, d.hz * 2, color).box(0, d.hy + 0.02, 0, 0.5, 0.06, d.hz * 2, trim));
}
function basin(course, group) {
  const B = course.basin, k = new Kit(), D = B.z1 - B.z0, zm = (B.z0 + B.z1) / 2, unit = '#7fc4cc';
  // The unit it is set in, with a cupboard front under the towel's sides.
  for (const s of [-1, 1]) {
    k.round(s * (B.hw + 1), B.h / 2 - 1, zm - 1, 2.4, B.h - 0.6, D + 2, 0.4, unit);
    for (let i = 0; i < 3; i++) k.round(s * (B.hw + 2.3), 5, B.z0 + 6.5 + i * 12.5, 0.5, 7.6, 11, 0.2, '#93d2d9').ball(s * (B.hw + 2.9), 7.4, B.z0 + 10.6 + i * 12.5, 0.55, '#f2c14e');
    k.round(s * (B.hw - 2), B.h / 2 - 1, B.z1 + 0.9, 5.4, B.h - 0.6, 1.8, 0.4, unit);
  }
  k.round(0, B.h / 2 - 1, B.z0 - 8, B.hw * 2 + 14, B.h - 0.6, 14, 0.6, unit).round(0, B.h - 1, B.z0 - 8.6, B.hw * 2 + 16, 1.6, 15, 0.7, '#f7fdff');
  for (const d of byKind(course, 'lip')) k.within(deckMat(d), (q) => q.round(0, -0.3, 0, d.hx * 2 + 0.6, d.hy * 2 - 0.4, d.hz * 2 + 0.4, 0.8, CHINA));
  for (const d of byKind(course, 'fold')) towel(k, d, d.x < -60 ? '#7fcf9e' : '#ff86a0', '#ffffff');
  // Plughole and overflow.
  k.cyl(0, B.h + 0.06, -19.5, 2.2, 2.2, 0.12, CHROME, 28); for (let i = 0; i < 5; i++) { const a = i * 1.257; k.cyl(Math.cos(a) * 1.2, B.h + 0.13, -19.5 + Math.sin(a) * 1.2, 0.42, 0.42, 0.06, INK, 12); }
  // Tap, a tumbler of toothbrushes and a soap pump behind the tee, clear of the chase camera.
  const tz = B.z0 - 7;
  k.lathe(-7, B.h, tz, [[3.4, 0], [3.2, 0.8], [2.2, 1.8], [1.9, 8], [2.2, 10], [0, 11]], CHROME).tube([[-7, B.h + 9, tz], [-9, B.h + 14, tz + 0.4], [-14, B.h + 14.4, tz + 1.4], [-15.4, B.h + 9.6, tz + 2]], 1.3, CHROME, 22).rod([-7, B.h + 11, tz], [-3.6, B.h + 14.6, tz - 0.6], 0.6, CHROME, 0.9);
  k.lathe(17, B.h, tz, [[0, 0], [3.6, 0], [4.4, 9.6], [4.7, 10], [4.1, 10], [3.6, 2]], TEAL);
  for (const [dx, dz, c, r] of [[-1.6, 0.6, '#ff7a5a', 0.2], [1.8, -0.4, '#8a78e0', -0.22], [0, -1.4, '#f2c14e', 0.05]]) k.within(mat4(17 + dx, B.h + 1.4, tz + dz, -0.08, 0, r), (q) => { q.rod([0, 0, 0], [0, 16, 0], 0.55, c).round(0, 18.6, 0, 1.3, 4.6, 0.9, 0.4, c); for (let i = 0; i < 4; i++) q.round(0, 17.2 + i, 0.9, 1.1, 0.8, 1.2, 0.15, i % 2 ? '#ffffff' : '#a8e4ec'); });
  k.lathe(8, B.h, tz - 1, [[0, 0], [3, 0], [3.2, 1], [3.2, 6], [1.2, 7.4], [1.2, 8.6], [0, 8.6]], '#ffb35a').cyl(8, B.h + 9.8, tz - 1, 0.4, 0.4, 2.6, '#ffffff').round(8.6, B.h + 11.4, tz - 1, 3.6, 1, 1.4, 0.4, '#ffffff');
  // Fringes where the towels reach the floor.
  const T = course.towel, M = course.mat;
  for (let x = -T.hw + 0.8; x < T.hw; x += 1.5) k.rod([x, 0.16, T.z1], [x + ((x * 7) % 1) * 0.3, 0.14, T.z1 + 1.9], 0.22, '#ff86a0');
  for (let z = M.z0 + 0.8; z < M.z1; z += 1.5) k.rod([M.x1, 0.16, z], [M.x1 + 1.9, 0.14, z + ((z * 7) % 1) * 0.3], 0.22, '#7fcf9e');
  group.add(k.mesh());
}

// ------------------------------------------------------------------ what lies along the tiles
function flannels(course, group) {
  const k = new Kit(), spiral = (q, z, s, c) => { for (const [r, col] of [[1.02, c], [0.8, '#ffffff'], [0.58, c], [0.32, '#ffffff']]) q.cyl(0, 0.2, z + s * (0.14 - r * 0.06), r, r, 0.12, col, 14, Math.PI / 2); };
  let n = 0;
  for (const d of byKind(course, 'flannel')) {
    const L = d.hz * 2, m = Math.max(1, Math.round(L / 9)), l = L / m;
    k.within(deckMat(d), (q) => { for (let i = 0; i < m; i++) { const z = -L / 2 + (i + 0.5) * l, c = PASTEL[n++ % 4]; q.cyl(0, 0.1, z, 1.25, 1.25, l - 0.3, c, 16, Math.PI / 2).cyl(0, 0.1, z, 1.3, 1.3, Math.min(1.6, l * 0.3), '#ffffff', 16, Math.PI / 2); for (const s of [-1, 1]) spiral(q, z + s * (l / 2 - 0.1), s, c); } });
  }
  for (const d of byKind(course, 'kerb')) k.within(deckMat(d), (q) => q.round(0, 0, 0, d.hx * 2, d.hy * 2, d.hz * 2, 0.35, CHINA).round(0, d.hy - 0.1, 0, d.hx * 1.1, 0.3, d.hz * 2, 0.1, '#dcebf0'));
  // The comb across the corner: a back and a row of teeth.
  for (const d of byKind(course, 'comb')) k.within(deckMat(d), (q) => {
    const L = d.hz * 2, N = Math.floor(L / 0.95);
    q.round(0, d.hy - 0.7, 0, 1.7, 1.5, L, 0.6, '#8a78e0').round(0, 0, -d.hz + 0.8, 1.5, d.hy * 2, 1.6, 0.4, '#8a78e0').round(0, 0, d.hz - 0.8, 1.5, d.hy * 2, 1.6, 0.4, '#8a78e0');
    for (let i = 2; i < N - 1; i++) q.box(0, -0.5, -d.hz + i * 0.95, 1, d.hy * 2 - 1, 0.5, '#a596f0');
  });
  // The soap: one fat wedge with its name pressed in.
  const W = course.wedge, D = W.d;
  k.slab([[0, 0], [-D, D], [D, D]], 3.4, '#ff9ed0', mat4(W.x, 1.7, W.z - 0.2, -Math.PI / 2, 0, 0), { bevel: 0.6 });
  group.add(k.mesh());
  sticker(group, 17, 6, mat4(W.x, 3.46, W.z - 14.6, -Math.PI / 2, 0, Math.PI), (c, w, h) => { c.fillStyle = '#ff9ed0'; c.fillRect(0, 0, w, h); words(c, 'SOAP', w / 2, h * 0.54, h * 0.8, '#f27fbc'); });
  for (const b of course.suds) {
    group.add(puddle(b, '#ffffff', 0.05, { transparent: true, opacity: 0.8 }));
    const f = new Kit();
    // Foam round the rim only, small enough to drive over.
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, r = b.r * (0.86 + (i % 3) * 0.05); f.ball(b.x + Math.cos(a) * r, 0.1, b.z + Math.sin(a) * r, 0.4 + (i % 4) * 0.14, '#ffffff'); }
    group.add(f.mesh({ outline: 0 }));
  }
}

function pumps(course, group) {
  const colors = [['#8a78e0', '#6a58c4'], ['#ff8a6a', '#e0664a'], ['#4fc08a', '#349a6a'], ['#f2b632', '#d0921a']], tops = [];
  for (const p of course.posts) {
    const [c, dark] = colors[p.v], k = new Kit(), t = new Kit();
    k.lathe(0, 0, 0, [[0, 0], [2.3, 0], [2.5, 0.4], [2.5, 5], [2.3, 5.6], [1.2, 6.4], [1.2, 7], [0, 7]], c).cyl(0, 3, 0, 2.54, 2.54, 2.6, '#ffffff').cyl(0, 3, 0, 2.58, 2.58, 0.5, dark);
    // Springs round the foot say what happens when something runs into it.
    for (const y of [0.5, 1.1]) k.torus(0, y, 0, 2.5, 0.16, CHROME);
    t.cyl(0, 0.6, 0, 1.4, 1.4, 1.2, dark).cyl(0, 1.7, 0, 0.45, 0.45, 1.4, '#ffffff').round(0.5, 2.6, 0, 3.8, 0.9, 1.7, 0.4, '#ffffff').round(2.3, 2.2, 0, 0.7, 1, 0.9, 0.25, '#ffffff');
    const g = new THREE.Group(), top = t.mesh(); g.add(k.mesh(), top); top.position.y = 6.9;
    g.position.set(p.x, 0, p.z); g.rotation.y = p.v * 1.7 + p.x; group.add(g); tops.push(top);
  }
  const hits = tops.map(() => -9);
  let now = 0;
  return {
    bump(i) { if (i in hits) hits[i] = now; },
    update(time) { now = time; tops.forEach((t, i) => { const u = time - hits[i]; t.position.y = 6.9 - (u < 0.5 ? Math.sin((u / 0.5) * Math.PI) * 1 : 0) + Math.sin(time * 2 + i) * 0.05; }); },
  };
}

// ------------------------------------------------------------------ the plumbing
function plumbing(course, group) {
  const k = new Kit(), W = course.pipeWall, S = course.shelf, face = W.x + 2.2, zm = (S.z0 + S.z1) / 2, y = W.r;
  k.round((face - 90) / 2, W.h - 0.4, zm, face + 91.4, 1.4, S.z1 - S.z0 + 1.6, 0.5, '#f7fdff');
  for (const d of byKind(course, 'panel')) if (d.hx > 3.5) k.round(d.x, d.y, d.z, d.hx * 2, d.hy * 2, d.hz * 2, 0.3, '#5cb0ba');
  const SIGN = { shower: (c, u) => { c.beginPath(); c.arc(0, -u * 0.5, u * 0.9, Math.PI, 0); c.fill(); for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * u * 0.6, -u * 0.1); c.lineTo(i * u * 0.75, u); c.stroke(); } },
    bath: (c, u) => { c.beginPath(); c.moveTo(-u * 1.3, -u * 0.1); c.lineTo(u * 1.3, -u * 0.1); c.arc(u * 0.6, u * 0.1, u * 0.7, 0, Math.PI / 2); c.arc(-u * 0.6, u * 0.1, u * 0.7, Math.PI / 2, Math.PI); c.fill(); for (const x of [-0.6, 0.2, 0.7]) { c.beginPath(); c.arc(x * u, -u * (0.6 + Math.abs(x) * 0.3), u * 0.28, 0, 7); c.fill(); } },
    back: (c, u) => { c.beginPath(); c.moveTo(u * 0.8, u); c.lineTo(u * 0.8, -u * 0.1); c.arc(0, -u * 0.1, u * 0.8, 0, Math.PI, true); c.lineTo(-u * 0.8, u * 0.3); c.stroke(); c.beginPath(); c.moveTo(-u * 1.5, u * 0.2); c.lineTo(-u * 0.1, u * 0.2); c.lineTo(-u * 0.8, u * 1.1); c.fill(); } };
  for (const p of course.pipes) {
    // A flanged mouth in the panel, dark inside.
    k.box(face - 1.6, W.h / 2, p.z, 0.3, W.h, W.r * 2 + 0.6, '#5cb0ba').cyl(face - 1.3, y, p.z, W.r - 0.1, W.r - 0.1, 0.3, '#12202a', 32, 0, 0, Math.PI / 2);
    k.torus(face - 0.2, y, p.z, W.r + 0.15, 0.75, p.color, 0, Math.PI / 2); k.torus(face - 1, y, p.z, W.r - 0.1, 0.5, p.color, 0, Math.PI / 2);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.52; k.ball(face + 0.5, y + Math.sin(a) * (W.r + 0.2), p.z + Math.cos(a) * (W.r + 0.2), 0.3, CHROME); }
    k.round(face + 0.1, W.h - 2.6, p.z, 0.5, 3.6, 5.4, 0.2, '#ffffff');
    sticker(group, 4.8, 3.1, mat4(face + 0.42, W.h - 2.6, p.z, 0, Math.PI / 2, 0), (c, w, h) => { c.fillStyle = p.color; c.fillRect(0, 0, w, h); c.fillStyle = c.strokeStyle = '#ffffff'; c.lineWidth = h * 0.1; c.lineCap = 'round'; c.translate(w / 2, h / 2); SIGN[p.sign](c, h * 0.3); });
    // The other end: a drain cover in the same colour.
    const e = p.to;
    k.torus(e.x, e.y + 0.1, e.z, 2.8, 0.42, p.color).cyl(e.x, e.y + 0.08, e.z, 2.7, 2.7, 0.1, '#12202a', 32);
    for (let i = -2; i <= 2; i++) k.box(e.x + i, e.y + 0.16, e.z, 0.3, 0.1, 2 * Math.sqrt(2.7 ** 2 - i * i), CHROME);
  }
  // The pipework behind: yellow and red dive through the floor, blue climbs over to fill the bath.
  const [a, b, c] = course.pipes, T = course.tub;
  for (const p of [a, c]) k.tube([[-89, y, p.z], [-93, y, p.z], [-95, y - 2, p.z], [-95, -4, p.z]], 2.4, p.color, 18, 18).torus(-95, 0.3, p.z, 2.5, 0.7, CHROME).torus(-90.6, y, p.z, 2.5, 0.5, CHROME, 0, Math.PI / 2);
  k.tube([[-89, y, b.z], [-94, y, b.z], [-97, y + 4, b.z], [-97, 20, b.z], [-100, 25, b.z], [-118, 25, b.z], [-125, 25, b.z - 2], [-125, 25, 104], [-125, 23, 98], [-125, 16, 96]], 2.4, b.color, 70, 18).torus(-125, 16, 96, 2.5, 0.6, CHROME).torus(-97, 14, b.z, 2.5, 0.6, CHROME).torus(-110, 25, b.z, 2.5, 0.6, CHROME, 0, Math.PI / 2);
  for (const s of [-1, 1]) k.within(mat4(-125 + s * 9, T.top + 1.4, T.z1 + 1.6), (q) => { q.lathe(0, 0, 0, [[1.8, 0], [1.4, 1], [1, 3.4], [0, 3.6]], CHROME).ball(0, 4.2, 0, 1, CHROME); for (let i = 0; i < 4; i++) { const r = i * Math.PI / 2 + 0.4; q.rod([0, 4.2, 0], [Math.cos(r) * 2.4, 4.2, Math.sin(r) * 2.4], 0.5, CHROME); } q.cyl(0, 5.1, 0, 0.7, 0.7, 0.3, s > 0 ? '#e05a4a' : '#4a9fd8', 16); });
  // A gauge on the panel's roof, twitching.
  k.cyl(-88, W.h + 3.4, zm + 5.2, 0.5, 0.5, 3, CHROME).cyl(-87.6, W.h + 6, zm + 5.2, 2.6, 2.6, 1, CHROME, 28, 0, 0, Math.PI / 2).cyl(-87, W.h + 6, zm + 5.2, 2.2, 2.2, 0.3, '#ffffff', 28, 0, 0, Math.PI / 2);
  group.add(k.mesh());
  const n = new Kit(); n.box(0, 0.8, 0, 0.12, 1.8, 0.3, '#e05a4a').ball(0, 0, 0, 0.35, INK);
  const needle = n.mesh({ outline: 0 }); needle.position.set(-86.7, W.h + 6, zm + 5.2); group.add(needle);
  // Water running into the bath.
  const pour = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.2, 16 - T.level, 16, 1, true), glow('#a8e4f8', { transparent: true, opacity: 0.6 }));
  pour.position.set(-125, (16 + T.level) / 2, 95.6); group.add(pour);
  return (time) => { needle.rotation.x = Math.sin(time * 1.7) * 0.5 + Math.sin(time * 9) * 0.06; pour.scale.set(1 + Math.sin(time * 13) * 0.05, 1, 1 + Math.cos(time * 11) * 0.05); };
}

// ------------------------------------------------------------------ the bath
function bath(course, group) {
  const T = course.tub, M = course.mat, k = new Kit(), w = T.wall, y = T.top;
  const side = (x, z, a, b) => k.round(x, y / 2, z, a, y - 0.4, b, 0.5, CHINA);
  const x0 = T.x0 - w / 2, x1 = T.x1 + w / 2, z0 = T.z0 - w / 2, z1 = T.z1 + w / 2, xm = (T.x0 + T.x1) / 2, zm = (T.z0 + T.z1) / 2;
  side(x0, zm, w, T.z1 - T.z0 + w * 2); side(xm, z0, T.x1 - T.x0 + w, w); side(xm, z1, T.x1 - T.x0 + w, w);
  side(x1, (M.z1 + T.z1 + w) / 2, w, T.z1 + w - M.z1); side(x1, (T.z0 - w + M.z0) / 2, w, M.z0 - T.z0 + w);
  // A rolled rim all the way round, dipping under the towel.
  const rim = (...pts) => { for (let i = 1; i < pts.length; i++) k.rod(pts[i - 1], pts[i], 2, '#f4fbfd'); };
  rim([x1, y, M.z1 + 1.6], [x1, y, z1], [x0, y, z1], [x0, y, z0], [x1, y, z0], [x1, y, M.z0 - 1.6]);
  // A painted band and brass claw feet on the outside.
  for (const [x, z, a, b] of [[T.x1 + w + 0.05, (M.z1 + T.z1) / 2, 0.3, T.z1 - M.z1 - 4], [xm, T.z1 + w + 0.05, T.x1 - T.x0, 0.3]]) k.box(x, 6.4, z, a, 1.2, b, '#7fc4cc').box(x, 4.6, z, a, 0.4, b, '#7fc4cc');
  for (const [x, z] of [[T.x1 + w + 0.6, 4], [T.x1 + w + 0.6, 92], [T.x1 - 4, T.z1 + w + 0.6], [T.x0 + 4, T.z1 + w + 0.6]]) { k.ball(x, 1.2, z, 2, '#e8b84a', 0.75).ball(x, 3.6, z, 1.3, '#e8b84a', 1.4); }
  // A bath rack at the deep end with a sponge, a brush and a candle.
  k.round(xm, y + 2.4, 76, T.x1 - T.x0 + 10, 0.9, 1.4, 0.3, '#d9a062').round(xm, y + 2.4, 82, T.x1 - T.x0 + 10, 0.9, 1.4, 0.3, '#d9a062');
  for (let i = 0; i < 15; i++) k.round(T.x0 + 4 + i * 3, y + 2.9, 79, 1.6, 0.6, 8, 0.2, '#e8b478');
  k.round(-140, y + 5, 79, 9, 3.6, 6, 1.2, '#ffd86a', 0.2); for (let i = 0; i < 9; i++) k.ball(-143.4 + (i % 5) * 1.7, y + 6.85, 77.4 + (i % 3) * 1.6, 0.36, '#e0b040', 0.3);
  k.cyl(-112, y + 5.2, 79, 2, 2, 4, '#ff9eb0').cyl(-112, y + 7.8, 79, 0.12, 0.12, 1.2, INK).ball(-112, y + 9, 79, 0.5, '#ffb02a', 1.8);
  group.add(k.mesh());
  // Rafts of foam along the walls, bobbing.
  const rafts = [[-146, 88, 9], [-104, 86, 8], [-146, 48, 8], [-104, 62, 7], [-104, 20, 7], [-147, 8, 6]].map(([x, z, n], j) => {
    const f = new Kit(), s = x < -125 ? 1 : -1;
    for (let i = 0; i < n * 2; i++) f.ball(s * ((i * 5) % 4) * 0.9, 0.2, (i - n) * 0.95, 0.9 + ((i * 7 + j) % 4) * 0.3, '#ffffff', 0.8);
    const m = f.mesh({ outline: 0.04 }); m.position.set(x, T.level, z); group.add(m); return m;
  });
  const bubbles = puffs({ n: 16, x: xm, y: T.level, z: 50, spread: 34, rise: 40, size: 1, opacity: 0.55, speed: 0.07, grow: 0.3, drift: [14, 0] });
  group.add(bubbles.group);
  return (time) => { bubbles.update(time); rafts.forEach((m, i) => { m.position.y = T.level + Math.sin(time * 1.2 + i * 1.7) * 0.18; }); };
}

// ------------------------------------------------------------------ the shower
function shower(course, group) {
  const T = course.tray, k = new Kit();
  // The riser stands behind the tray, with a hose, a hand shower and the big rose overhead.
  const bx = T.x + 8, bz = T.z + 28;
  k.cyl(bx, 33, bz, 1.1, 1.1, 66, CHROME).lathe(bx, 0, bz, [[3, 0], [3, 0.6], [1.6, 1.6], [1.1, 3]], CHROME).tube([[bx, 65, bz], [bx - 2, 70, bz - 7], [bx - 6, 70, bz - 18], [T.x + 1, 66, T.z + 4]], 1.1, CHROME, 22).lathe(T.x, 61, T.z + 3, [[0, 0], [8, 0], [8.2, 0.8], [3, 2.6], [1.3, 5]], CHROME);
  k.round(bx, 24, bz - 1.4, 9, 3, 3, 1, CHROME).tube([[bx + 3, 23, bz - 1.4], [bx + 7, 10, bz - 2], [bx + 11, 18, bz - 2], [bx + 6, 40, bz - 1.4]], 0.5, '#aab6be', 26, 8).rod([bx + 5, 40, bz - 1.4], [bx + 2, 47, bz - 4], 0.8, CHROME).cyl(bx + 1.6, 48, bz - 5, 2.6, 2.2, 1.4, CHROME, 24, 1);
  for (const [e, c] of [[-1, '#e05a4a'], [1, '#4a9fd8']]) k.cyl(bx + e * 5.4, 24, bz - 1.4, 1.4, 1.4, 1.8, CHROME, 18, 0, 0, Math.PI / 2).cyl(bx + e * 6.4, 24, bz - 1.4, 0.8, 0.8, 0.3, c, 14, 0, 0, Math.PI / 2);
  group.add(k.mesh());
  group.add(dish(T.x, T.z, 2.4, T.r + 0.4, (r) => course.heightAt(T.x + r, T.z), (r) => (Math.floor(r / 3.6) & 1 ? '#d3e6ee' : '#edf6fa'), 22));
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

// ------------------------------------------------------------------ on the floor beyond the lane
function floorThings(course, group) {
  const G = course.things, k = new Kit(), b = G.bottle, o = G.toilet, s = G.scales;
  k.lathe(b.x, 0, b.z, [[0, 0], [4.6, 0], [5, 0.6], [5, 14], [4.4, 16], [2.2, 17.6], [2.2, 18.4], [0, 18.4]], '#8a78e0').lathe(b.x, 18, b.z, [[2.6, 0], [2.6, 3.4], [2.2, 4], [0, 4]], '#ffffff');
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; k.box(b.x + Math.cos(a) * 2.6, 19.8, b.z + Math.sin(a) * 2.6, 0.2, 3, 0.4, '#dcebf0', 0, -a); }
  // The toilet, its cistern against the back wall.
  k.lathe(o.x, 0, o.z, [[0, 0], [7.4, 0], [7, 1.4], [5.6, 5], [6.4, 9], [10.6, 15], [11.6, 18], [11.6, 19]], CHINA).torus(o.x, 19.4, o.z, 9.6, 1.9, '#ffffff').cyl(o.x, 18.6, o.z, 8.6, 7, 0.6, '#bfe8f4');
  k.round(o.x, 28, o.z + 15.5, 27, 22, 9, 2, CHINA).round(o.x, 39.6, o.z + 15.5, 29, 2.4, 10.6, 1, '#f4fbfd').round(o.x, 30, o.z + 10, 21, 24, 2, 1, '#ffffff', 0, 0.12).cyl(o.x, 41.2, o.z + 15.5, 1.8, 1.8, 1, CHROME).round(o.x, 9, o.z + 12, 12, 18, 12, 2, CHINA);
  // Spare rolls stacked beside it, one unwinding.
  for (const [x, y, z] of [[54, 4, 148], [54, 12.2, 148.6], [52, 4, 134]]) { k.cyl(x, y, z, 5, 5, 8, '#ffffff', 34).cyl(x, y + 4.05, z, 1.7, 1.7, 0.1, '#c99a62', 20); for (const r of [2.8, 3.8]) k.torus(x, y + 4.02, z, r, 0.07, '#d3e6ee'); }
  // Bathroom scales, reading a cart or two.
  k.round(s.x, s.hy, s.z, s.hx * 2, s.hy * 2, s.hz * 2, 1.2, '#ff9eb0').round(s.x, 3.3, s.z - 2, 17, 0.3, 14, 0.1, '#ffd0da').cyl(s.x, 3.3, s.z + 7.6, 2.9, 2.9, 0.5, CHROME, 28).cyl(s.x, 3.6, s.z + 7.6, 2.5, 2.5, 0.2, '#ffffff', 28).box(s.x + 0.6, 3.75, s.z + 8.2, 0.25, 0.1, 2.2, '#e05a4a', 0, 0.5);
  duck(k, mat4(G.duck.x, 0, G.duck.z, 0, -2, 0, G.duck.s));
  // A pair of slippers.
  for (const [x, z, r] of G.slippers) k.within(mat4(x, 0, z, 0, r, 0), (q) => q.round(0, 0.7, 0, 6.4, 1.4, 16, 1, '#6a8ad0').ball(0, 1.6, 3.4, 3.4, '#8aa8e8', 0.95, 1.3).ball(0, 4.6, 5.4, 1, '#ffffff'));
  group.add(k.mesh());
  sticker(group, 7, 8, mat4(b.x + 3.62, 8, b.z + 3.62, 0, Math.PI / 4, 0), (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); words(c, 'SUDSY', w / 2, h * 0.3, 62, '#8a78e0'); words(c, 'SHAMPOO', w / 2, h * 0.54, 44, '#ff86a0'); words(c, 'for clean shots', w / 2, h * 0.78, 28, '#4a5570'); });
}

// ------------------------------------------------------------------ what moves
function movingParts(course, group) {
  const L = course.brush.len, G = course.glass, tones = [['#ffd23f', '#ffc21e'], ['#ff9ec8', '#f27fb0'], ['#8ad8f0', '#64c0e0']], boats = [];
  const pose = drawMovers(course, group, {
    brush() {
      const k = new Kit();
      k.lathe(0, 0, 0, [[0, -L], [0.9, -L], [1.35, -L + 0.5], [1.4, -L + 2], [1.25, -0.6], [1.05, 0.6], [0.6, 1.2], [0.5, L - 4.8], [0, L - 4.8]], '#ffffff');
      const g = new Kit(); g.within(mat4(0, 1.5, 0, Math.PI / 2), (q) => { q.parts = k.parts.map((p) => p.clone().applyMatrix4(q.base)); });
      g.round(0, 2.8, -L * 0.5, 1.2, 0.4, 3, 0.15, TEAL).cyl(0, 3.05, -L * 0.62, 0.42, 0.42, 0.2, '#ff86a0', 16).torus(0, 1.5, 0.4, 1.12, 0.16, TEAL, 0).ball(0, 1.5, -L + 0.2, 1, TEAL, 1, 0.5);
      g.round(0, 1.4, L - 2.4, 2.3, 1.1, 4.8, 0.5, '#ffffff');
      for (let i = 0; i < 5; i++) for (const s of [-1, 0, 1]) g.round(s * 0.68, 2.5, L - 4.2 + i * 0.92, 0.56, 1.3, 0.72, 0.15, (i + s) & 1 ? TEAL : '#ff86a0');
      return g.mesh();
    },
    duck(m) {
      const k = new Kit(), g = new THREE.Group(); duck(k, mat4(0, -2.7, 0, 0, 0, 0, 1.12), ...tones[m.i]);
      const o = k.mesh(); g.add(o); boats.push(o); return g;
    },
    door() {
      const g = new THREE.Group(), k = new Kit(), D = G.len, H = 12.2;
      k.rod([0, 0.4, 0], [0, H, 0], 0.45, CHROME).rod([0, 0.6, D], [0, H, D], 0.4, CHROME).rod([0, H, 0], [0, H, D], 0.4, CHROME).rod([0, 0.6, 0], [0, 0.6, D], 0.35, CHROME);
      for (const s of [-1, 1]) k.rod([s * 0.9, 4.6, D - 2], [s * 0.9, 8.4, D - 2], 0.35, '#f2b632');
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.3, H - 0.8, D - 0.6), glow('#c8f0fa', { transparent: true, opacity: 0.4, depthWrite: false }));
      pane.position.set(0, H / 2 + 0.2, D / 2);
      g.add(k.mesh(), pane);
      const shine = new THREE.Mesh(new THREE.PlaneGeometry(2, H - 2), glow('#ffffff', { transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }));
      shine.position.set(0, H / 2, D * 0.42); shine.rotation.set(0.35, Math.PI / 2, 0, 'YXZ'); g.add(shine);
      return g;
    },
  });
  // The door frame, and a faint ring round the toothbrush's sweep.
  const f = new Kit(), D = course.brush;
  for (const x of [G.x, -44.6]) f.cyl(x, 8, G.z, 0.8, 0.8, 16, CHROME).ball(x, 16.4, G.z, 1.1, '#f2b632');
  f.rod([G.x, 15, G.z], [-44.6, 15, G.z], 0.6, CHROME);
  group.add(f.mesh());
  const ring = new THREE.Mesh(new THREE.RingGeometry(L - 0.3, L + 0.2, 56), glow('#ffffff', { transparent: true, opacity: 0.6, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(D.x, 0.06, D.z); group.add(ring);
  return (time, tick) => { pose(time, tick); boats.forEach((o, i) => { o.rotation.z = Math.sin(time * 1.6 + i * 2) * 0.08; o.position.y = Math.sin(time * 1.9 + i) * 0.12; }); };
}

export default function build(course, theme) {
  const group = new THREE.Group();
  room(course, theme, group);
  basin(course, group);
  flannels(course, group);
  floorThings(course, group);
  const bottles = pumps(course, group), parts = [shower(course, group), plumbing(course, group), bath(course, group), movingParts(course, group)];
  const froth = puffs({ n: 8, x: -48, y: 0.5, z: 112, spread: 14, rise: 14, size: 0.5, opacity: 0.6, speed: 0.13, grow: 0.3 });
  group.add(froth.group);
  return {
    group,
    onBump: (i) => bottles.bump(i),
    update(time, tick) { for (const u of parts) u(time, tick); bottles.update(time); froth.update(time); },
  };
}
