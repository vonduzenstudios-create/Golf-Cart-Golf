// Kitchen Counter scenery: a U-shaped kitchen at toy scale, with the breakfast things standing on it. Colliders and
// moving parts live in shared/courses/kitchen.js; this only draws.
import * as THREE from 'three';
import { mat4 } from '../toon.js';
import { drawMovers } from '../adventure-decor-kit.js';
import { Kit, deckMat, roomWall, puddle, sticker, words, puffs, glow, windowPane, dish, byKind, arrows } from '../household-kit.js';

const FLOOR = -62, STEEL = '#dfe7ec', DARK = '#39424e', GREEN = '#6fb0a7', DEEP = '#5e9c94', BRASS = '#f2c14e', WOOD = '#d9a062';

// ------------------------------------------------------------------ the room
function room(course, theme, group) {
  const T = course.top, k = new Kit(), wall = '#ffe0a8', tile = (u, v) => ((u + v) & 1 ? '#a9d3d8' : '#d6ecec');
  k.add(new THREE.PlaneGeometry(700, 640, 35, 32), (x, y, z) => ((Math.floor(x / 20) + Math.floor(z / 20)) & 1 ? '#f0e6d4' : '#c98f6a'), mat4(-93, FLOOR, -60, -Math.PI / 2));
  // Papered walls with a band of tiles along the back of each worktop.
  roomWall(k, '-x', T.x1 + 0.01, -380, T.z1, 36, 170, 40, wall);
  roomWall(k, '-x', T.x1, T.z0, T.z1, 0, 36, 6, tile);
  roomWall(k, '-z', T.z1 + 0.01, T.x0, T.x1, 16, 170, 40, wall);
  roomWall(k, '-z', T.z1, T.x0, T.x1, 0, 16, 5.33, tile);
  roomWall(k, '+x', T.x0 - 0.01, -380, T.z1, 36, 170, 40, wall);
  roomWall(k, '+x', T.x0, T.endZ, T.z1, 0, 36, 6, tile);
  roomWall(k, '+z', -380, T.x0, T.x1, FLOOR, 170, 40, '#f7cf98');
  roomWall(k, '-x', T.x1 + 0.02, -380, T.z0, FLOOR, 36, 40, wall);
  roomWall(k, '+x', T.x0 - 0.02, -380, T.endZ, FLOOR, 36, 40, wall);
  group.add(k.mesh({ outline: 0, shadow: false }));

  // The big window over the hob side, with curtains and pots of herbs on the sill.
  const f = new Kit(), W = { x: -116, y: 48, w: 116, h: 54 };
  windowPane(f, group, W.x, W.y, T.z1 - 0.2, W.w, W.h, Math.PI, theme.night ? '#1c2a5c' : '#aee3ff');
  f.rod([W.x - 76, 80, T.z1 - 4], [W.x + 76, 80, T.z1 - 4], 1, BRASS);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) f.cyl(W.x + s * (58 + i * 2.8), 49, T.z1 - 3.4 + (i % 2) * 1.2, 1.7, 2.3, 61, i % 2 ? '#e8574a' : '#f2756a', 10);
  [-50, -28, 24, 48].forEach((dx, i) => {
    f.lathe(W.x + dx, 20.4, T.z1 - 6, [[0, 0], [2.6, 0], [3.4, 5], [3.9, 5], [3.9, 6.2], [0, 6.2]], '#c8693f');
    for (let j = 0; j < 9; j++) f.ball(W.x + dx + Math.cos(j * 2.4) * 2.6, 28 + (j % 4) * 1.5, T.z1 - 6 + Math.sin(j * 2.4) * 2, 1.7, ['#5fae4c', '#4f9a45', '#78c25a'][(i + j) % 3], 0.8);
  });

  // Worktop edges and the cupboards below. Each run is built along its own x axis, facing -z.
  const run = (m, L) => f.within(m, (q) => {
    q.round(0, -1.7, 0.4, L, 3.2, 2.4, 0.9, '#e0d5c2').box(0, -33, 2.6, L, 59, 1, DEEP).box(0, FLOOR + 3, 3.4, L, 6, 1, '#33433f');
    const n = Math.round(L / 34), w = L / n;
    for (let i = 0; i < n; i++) {
      const x = -L / 2 + (i + 0.5) * w;
      q.round(x, -10.5, 1.8, w - 2.4, 11, 1.8, 0.7, GREEN).round(x, -36, 1.8, w - 2.4, 36, 1.8, 0.7, GREEN).round(x, -36, 1, w - 9, 28, 1, 0.5, '#7fc0b6').round(x, -10.5, 1, w - 9, 5.4, 1, 0.5, '#7fc0b6');
      q.rod([x - 4, -10.5, -0.4], [x + 4, -10.5, -0.4], 0.7, BRASS).ball(x + (i % 2 ? -1 : 1) * (w / 2 - 4), -22, 0.2, 1.4, BRASS);
    }
  });
  const inZ = T.inZ - 2;
  run(mat4(T.inX - 2, 0, (T.z0 + inZ) / 2, 0, Math.PI / 2, 0), inZ - T.z0);
  run(mat4((T.inX + T.inX2) / 2, 0, inZ, 0, 0, 0), T.inX - T.inX2);
  run(mat4(T.inX2 + 2, 0, (T.endZ + inZ) / 2, 0, -Math.PI / 2, 0), inZ - T.endZ);

  // Wall cupboards over the sink side, with a strip light beneath.
  const L = 176, zm = 62;
  f.round(20, 60, zm, 18, 44, L, 1, DEEP);
  for (let i = 0; i < 4; i++) { const z = zm - L / 2 + (i + 0.5) * (L / 4); f.round(10.6, 60, z, 1.6, 40, L / 4 - 2.5, 0.7, GREEN).round(9.8, 60, z, 1, 30, L / 4 - 13, 0.5, '#7fc0b6').ball(9.2, 45, z + (i % 2 ? -17 : 17), 1.5, BRASS); }
  f.box(20, 82.6, zm, 21, 2, L + 4, '#7fc0b6');
  const strip = new THREE.Mesh(new THREE.BoxGeometry(2, 0.8, L - 20), glow('#fff0b8'));
  strip.position.set(20, 37.4, zm); group.add(strip);
  // The fridge stands at the tee end, covered in magnets.
  f.round(0, 28, T.z0 - 25, 60, 180, 48, 4, '#eef5f7').box(0, 32, T.z0 - 0.9, 58, 1, 0.8, '#9fb2ba');
  f.rod([-22, 6, T.z0 + 1.4], [-22, 26, T.z0 + 1.4], 1.1, '#93a7b0').rod([-22, 40, T.z0 + 1.4], [-22, 66, T.z0 + 1.4], 1.1, '#93a7b0');
  for (const [x, y, c] of [[6, 24, '#ff6b5a'], [19, 25, '#ffd23f'], [22, 12, '#5fc36a'], [-6, 10, '#5fa8d8']]) f.cyl(x, y, T.z0 - 0.5, 1.6, 1.6, 1, c, 18, Math.PI / 2);
  // Cookbooks and a bread bin at the plate end.
  const books = ['#e0453a', '#3a7ad0', '#ffc42e', '#3f9d5b', '#f07a2a', '#8a5fc0', '#e8dcc0', '#2f8f9a'];
  let x = T.x0 + 2;
  for (let i = 0; x < T.inX2 - 22; i++) { const w = 3 + (i * 7) % 4, h = 21 + ((i * 5) % 7) * 1.4; f.round(x + w / 2, h / 2, T.endZ - 7, w - 0.3, h, 11, 0.5, books[i % 8]).box(x + w / 2, h * 0.78, T.endZ - 1.3, w - 0.6, 1.4, 0.2, '#fff4d8'); x += w; }
  f.round(T.inX2 - 11, 9, T.endZ - 7, 19, 18, 12, 4, '#e7d3a8').round(T.inX2 - 11, 9, T.endZ - 1.2, 15, 12, 1, 0.5, '#d3b981').rod([T.inX2 - 14, 11, T.endZ - 0.2], [T.inX2 - 8, 11, T.endZ - 0.2], 0.6, DARK);
  f.box((T.x0 + T.inX2) / 2, FLOOR / 2 - 1, T.endZ - 8, T.inX2 - T.x0 + 2, -FLOOR, 13, DEEP).box((T.x0 + T.inX2) / 2, -0.6, T.endZ - 8, T.inX2 - T.x0 + 4, 1.4, 13, '#e0d5c2');
  // The kitchen table in the middle of the floor, a long way below.
  f.round(-93, -26, 40, 86, 4, 74, 1.6, '#b87a44');
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) f.cyl(-93 + a * 36, -45, 40 + b * 30, 2.4, 1.7, 34, '#8f5a30');
  for (const [sx, sz] of [[-66, 0], [66, 4]]) { const cx = -93 + sx * 0.86, cz = 40 + sz; f.round(cx, -39, cz, 26, 3, 26, 1.4, '#e8574a'); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) f.rod([cx + a * 10, -40, cz + b * 10], [cx + a * 11, FLOOR, cz + b * 11], 1, '#8f5a30'); }
  f.lathe(-93, -24, 40, [[0, 0.4], [8, 0.4], [9, 1.4], [17, 9], [18, 9.4], [17, 8.6], [8, 2], [0, 1.6]], '#5fa8d8', 40);
  [['#d83a34', -4, 3], ['#f58a24', 4, 4], ['#8fc14e', 0, -4], ['#ffd23f', 6, -3], ['#d83a34', -6, -4]].forEach(([c, a, b], i) => f.ball(-93 + a, -17 + (i % 2) * 2, 40 + b, 4, c, 0.94));
  group.add(f.mesh());
  sticker(group, 15, 15, mat4(-6, 19, T.z0 - 0.85, 0, 0, 0.05), (c, w, h) => {
    c.fillStyle = '#fff6c9'; c.fillRect(0, 0, w, h);
    words(c, 'BUY', w / 2, h * 0.24, 54, '#3a6ea8'); words(c, 'more golf', w / 2, h * 0.5, 42, '#3a4150'); words(c, 'balls!', w / 2, h * 0.74, 42, '#3a4150');
  });
}

// ------------------------------------------------------------------ groceries
const PACKS = {
  cereal: { side: '#f2b632', draw(c, w, h) { c.fillStyle = '#e8432e'; c.fillRect(0, 0, w, h * 0.44); c.fillStyle = '#f7c842'; c.fillRect(0, h * 0.44, w, h); words(c, 'BIRDIE', w / 2, h * 0.14, w * 0.23, '#fff', '#8f1f14'); words(c, 'LOOPS', w / 2, h * 0.31, w * 0.25, '#ffe36b', '#8f1f14'); ['#e8574a', '#8fc14e', '#5fa8d8', '#f2a33c', '#e8574a'].forEach((col, i) => { c.strokeStyle = col; c.lineWidth = w * 0.065; c.beginPath(); c.arc(w * (0.22 + (i % 3) * 0.28), h * (0.58 + Math.floor(i / 3) * 0.2), w * 0.09, 0, 7); c.stroke(); }); words(c, 'par-fectly crunchy', w / 2, h * 0.93, w * 0.09, '#8f1f14'); } },
  flour: { side: '#f3ead6', draw(c, w, h) { c.fillStyle = '#f7f1e2'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a6ea8'; c.fillRect(0, h * 0.2, w, h * 0.3); words(c, 'FLOUR', w / 2, h * 0.35, w * 0.24, '#fff'); c.strokeStyle = '#c99a3c'; c.lineWidth = w * 0.03; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(w / 2 + s * w * 0.09, h * (0.6 + i * 0.07), w * 0.09, h * 0.022, s * -0.6, 0, 7); c.stroke(); } } },
  pasta: { side: '#2f6fb5', draw(c, w, h) { c.fillStyle = '#2f6fb5'; c.fillRect(0, 0, w, h); words(c, 'PUTT', w / 2, h * 0.13, w * 0.24, '#ffd23f'); words(c, 'PASTA', w / 2, h * 0.27, w * 0.22, '#fff'); c.fillStyle = '#8fd0f0'; c.beginPath(); c.arc(w / 2, h * 0.63, w * 0.36, 0, 7); c.fill(); c.strokeStyle = '#f2c65a'; c.lineWidth = w * 0.05; for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(w * (0.34 + (i % 3) * 0.16), h * (0.54 + (i % 4) * 0.06), w * 0.08, i, i + 3.4); c.stroke(); } } },
  oats: { side: '#c8693f', draw(c, w, h) { c.fillStyle = '#f0dcae'; c.fillRect(0, 0, w, h); c.fillStyle = '#c8693f'; c.fillRect(0, 0, w, h * 0.12); c.fillRect(0, h * 0.88, w, h * 0.12); words(c, 'ROUGH', w / 2, h * 0.25, w * 0.2, '#7c3a1c'); words(c, 'OATS', w / 2, h * 0.39, w * 0.27, '#7c3a1c'); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(w / 2, h * 0.7, w * 0.34, h * 0.09, 0, 0, 7); c.fill(); c.fillStyle = '#d9a95a'; c.beginPath(); c.ellipse(w / 2, h * 0.68, w * 0.27, h * 0.06, 0, 0, 7); c.fill(); } },
  tea: { side: '#3f8f5b', draw(c, w, h) { c.fillStyle = '#3f8f5b'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f2d98a'; c.lineWidth = w * 0.03; c.strokeRect(w * 0.07, h * 0.05, w * 0.86, h * 0.9); words(c, 'TEE', w / 2, h * 0.24, w * 0.34, '#f2d98a'); words(c, 'BAGS', w / 2, h * 0.41, w * 0.2, '#fff'); c.fillStyle = '#fff'; c.fillRect(w * 0.3, h * 0.55, w * 0.4, h * 0.24); c.strokeStyle = '#fff'; c.beginPath(); c.arc(w * 0.73, h * 0.66, w * 0.09, 0, 7); c.stroke(); } },
};
function groceries(course, group) {
  const k = new Kit();
  course.packs.forEach((p, row) => {
    const w = (p.x1 - p.x0) / p.items.length;
    p.items.forEach((name, i) => {
      const x = p.x0 + (i + 0.5) * w, H = 15 + ((i + row) % 3) * 2, P = PACKS[name];
      if (name === 'flour') {
        // A paper bag with a folded top.
        k.round(x, H * 0.42, p.z, w - 0.3, H * 0.84, p.d, 0.9, P.side).box(x, H * 0.9, p.z, w - 1.4, H * 0.16, p.d * 0.45, '#e6dac0').box(x, H * 0.99, p.z, w - 1.4, 0.6, p.d * 0.7, '#d8c9a8');
      } else {
        k.round(x, H / 2, p.z, w - 0.2, H, p.d, 0.18, P.side);
        k.box(x, H + 0.5, p.z - p.d * 0.3, w - 0.5, 0.18, p.d * 0.55, P.side, 0.7).box(x, H + 0.5, p.z + p.d * 0.3, w - 0.5, 0.18, p.d * 0.55, P.side, -0.7);
      }
      const h = name === 'flour' ? H * 0.76 : H - 1;
      for (const s of [-1, 1]) sticker(group, w - 1.1, h, mat4(x, h / 2 + 0.5, p.z + s * (p.d / 2 + 0.06), 0, s < 0 ? Math.PI : 0), P.draw);
    });
  });
  // Baguettes: golden, with pale slashes along the crust.
  for (const d of byKind(course, 'bank')) k.within(deckMat(d), (q) => {
    const L = d.hz * 2 - 1, n = 24, prof = Array.from({ length: n + 1 }, (_, i) => { const u = (i / n) * 2 - 1; return new THREE.Vector2(Math.max(0.01, 1.95 * Math.pow(1 - Math.abs(u) ** 5, 0.5)), (u * L) / 2); });
    q.add(new THREE.LatheGeometry(prof, 16), (x, y) => (y > 0.6 ? '#d8913f' : '#c57a30'), mat4(0, 0.2, 0, Math.PI / 2));
    const cuts = Math.round(L / 4.4);
    for (let i = 0; i < cuts; i++) q.ball(0, 1.75, -L / 2 + ((i + 0.5) / cuts) * L * 0.92 + L * 0.04, 1, '#f3d9a2', 0.5, 2.1, 0.62);
  });
  const loops = ['#f2a33c', '#e8574a', '#8fc14e', '#5fa8d8'];
  for (const h of course.hoops) {
    k.torus(h.x, 0.98, h.z, 1.75, 0.96, loops[h.v]);
    for (let i = 0; i < 12; i++) { const a = i * 2.4; k.ball(h.x + Math.cos(a) * (1.4 + (i % 3) * 0.35), 1.86, h.z + Math.sin(a) * (1.4 + (i % 3) * 0.35), 0.13, '#fff4dc'); }
  }
  // Loose loops and crumbs near the pack.
  for (const [x, z, v] of [[-24, 24, 1], [24, 33, 2], [16, 34, 0], [-10, 84, 3]]) k.torus(x, 0.4, z, 0.8, 0.42, loops[v]);
  // Jars of sugar and spice.
  const JAR = [['#f7f3ea', '#e8574a', 'SUGAR'], ['#7a4a2c', '#39424e', 'COFFEE'], ['#e6b45a', '#5fa8d8', 'HONEY'], ['#d9603a', '#3f8f5b', 'CHILLI']];
  for (const j of course.jars) {
    const [fill, lid, name] = JAR[j.v], r = j.r;
    k.lathe(j.x, 0, j.z, [[0, 0], [r * 0.94, 0], [r, 0.5], [r, j.h * 0.76], [r * 0.8, j.h * 0.88], [r * 0.8, j.h]], fill).lathe(j.x, j.h, j.z, [[r * 0.92, 0], [r * 0.95, 0.3], [r * 0.95, 1.6], [r * 0.8, 2], [0, 2.1]], lid);
    for (const s of [-1, 1]) sticker(group, r * 1.35, 2.4, mat4(j.x, j.h * 0.42, j.z + s * (r + 0.05), 0, s < 0 ? Math.PI : 0), (c, w, h) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, w, h); words(c, name, w / 2, h / 2, w * 0.21, '#39424e'); }, 192);
  }
  group.add(k.mesh());
}

// ------------------------------------------------------------------ sink, bowl
function sink(course, group) {
  const k = new Kit();
  for (const s of course.sinks) {
    const xm = (s.x0 + s.x1) / 2, zm = (s.z0 + s.z1) / 2, w = s.x1 - s.x0, d = s.z1 - s.z0;
    for (const e of [-1, 1]) k.round(xm + (e * (w + 1)) / 2, 0.12, zm, 2.2, 0.5, d + 3.2, 0.24, STEEL).round(xm, 0.12, zm + (e * (d + 1)) / 2, w + 3.2, 0.5, 2.2, 0.24, STEEL);
  }
  // The tap arches out over the left basin.
  k.lathe(27, 0.2, 116, [[0, 0], [3, 0], [2.6, 1.4], [1.7, 2.4], [1.7, 6]], STEEL).tube([[27, 4, 116], [27, 17, 116], [25.4, 22, 116], [21, 23.5, 116], [17.4, 21, 116], [16.8, 17, 116]], 1.25, STEEL, 40, 14).cyl(16.8, 16.6, 116, 1.5, 1.5, 1.4, '#b9c6ce');
  for (const [z, c] of [[109, '#e8574a'], [123, '#4a90e2']]) { k.cyl(27, 2.4, z, 1.1, 1.5, 4.8, STEEL); for (let i = 0; i < 2; i++) k.rod([27 + Math.cos(i * 1.57 + 0.5) * 2.4, 5, z + Math.sin(i * 1.57 + 0.5) * 2.4], [27 - Math.cos(i * 1.57 + 0.5) * 2.4, 5, z - Math.sin(i * 1.57 + 0.5) * 2.4], 0.7, c); }
  // A washing-up bottle and brush at the back.
  k.lathe(24, 0, 141, [[0, 0], [2.2, 0], [2.5, 1], [2.5, 7], [1.2, 9], [1.2, 10]], '#8fd14f').cyl(24, 11, 141, 0.8, 1.2, 2, '#ffffff');
  group.add(k.mesh());
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.45, 18, 12), glow('#c8f0ff', { transparent: true, opacity: 0.8 }));
  jet.position.set(16.8, 7.4, 116); group.add(jet);
  const rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40), glow('#ffffff', { transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(16.8, course.sinks[0] ? -1.2 : 0, 116); group.add(m); return m; });

  // The chopping board, hugging the hump the physics uses: strips of end grain with a juice groove, a handle and feet.
  const B = course.board, b = new Kit(), n = 26, w = B.x1 - B.x0;
  for (let i = 0; i < n; i++) {
    const z0 = B.z0 + ((B.z1 - B.z0) * i) / n, z1 = B.z0 + ((B.z1 - B.z0) * (i + 1)) / n, y0 = course.heightAt(0, z0 + 0.01), y1 = course.heightAt(0, z1 - 0.01), a = Math.atan2(y1 - y0, z1 - z0), L = Math.hypot(y1 - y0, z1 - z0);
    b.within(mat4(0, (y0 + y1) / 2, (z0 + z1) / 2, -a), (q) => {
      for (let s = 0; s < 5; s++) q.box(-w / 2 + (s + 0.5) * (w / 5), -0.42, 0, w / 5, 1.1, L + 0.04, ['#d9a062', '#c98d4e', '#e2b377', '#bf8142', '#d59a5a'][s]);
      for (const s of [-1, 1]) q.box(s * (w / 2 + 0.2), -0.3, 0, 0.5, 1.3, L + 0.04, '#a86c34').box(s * (w / 2 - 1), 0.15, 0, 0.35, 0.06, L + 0.04, '#a86c34');
    });
  }
  group.add(b.mesh());

  // The salad bowl's quarter turn, drawn as one smooth sheet with rings of grain, and its thick rolled rim.
  const O = course.bowl, g = new THREE.PlaneGeometry(1, 1, 40, 36), p = g.attributes.position, m = new Kit();
  for (let i = 0; i < p.count; i++) { const r = (p.getX(i) + 0.5) * (O.r1 + 1), a = (0.5 - p.getY(i)) * (Math.PI / 2), x = O.x + Math.cos(a) * r, z = O.z + Math.sin(a) * r; p.setXYZ(i, x, course.heightAt(x - 0.01, z + 0.01) + 0.13, z); }
  m.add(g, (x, y, z) => ['#c98d4e', '#d9a062', '#cf9656', '#bd8140'][Math.floor((Math.hypot(x - O.x, z - O.z) + Math.sin(Math.atan2(z - O.z, x - O.x) * 7) * 0.8) / 4.8) % 4]);
  group.add(m.mesh({ outline: 0, shadow: false, side: THREE.DoubleSide }));
  const rim = new Kit(), arc = (r, h) => new THREE.Vector2(r, h);
  rim.add(new THREE.LatheGeometry([arc(56.4, 0), arc(56, 3), arc(56, 9.6), arc(56.5, 10.6), arc(57.6, 10.9), arc(58.6, 10.2), arc(58.4, 8), arc(57.4, 0)], 48, 0, Math.PI / 2), (x, y) => (y > 9.4 ? '#e2b377' : '#c08243'), mat4(O.x, 0, O.z));
  // Fruit piled in the corner behind it, and salad servers over the edge.
  for (const [x, y, z, r, c] of [[19, 5, 197, 5, '#f58a24'], [24.5, 4, 189, 3.8, '#d83a34'], [12, 4, 200, 3.8, '#8fc14e'], [22, 11, 194, 4.2, '#d83a34']]) rim.ball(x, y, z, r, c, 0.94).cyl(x, y + r * 0.96, z, 0.2, 0.3, 1.2, '#6b4a2c', 6);
  for (let i = 0; i < 3; i++) rim.tube([[10 + i, 12, 200], [15, 15 + i * 1.2, 198 + i], [20, 15 + i, 198 + i], [24, 11, 199 + i]], 1.4, i % 2 ? '#ffd84a' : '#f7cb35', 20, 10);
  group.add(rim.mesh({ side: THREE.DoubleSide }));
  return (time) => {
    jet.scale.x = jet.scale.z = 1 + Math.sin(time * 22) * 0.08;
    rings.forEach((r, i) => { const u = (time * 0.7 + i / 3) % 1; r.scale.setScalar(1 + u * 6); r.material.opacity = (1 - u) * 0.7; });
  };
}

// ------------------------------------------------------------------ toaster and hob
function toaster(course, group) {
  const T = course.toaster, k = new Kit(), xm = (T.x0 + T.x1) / 2, D = T.x1 - T.x0, RED = '#e4483c', z0 = course.top.inZ, z1 = course.top.z1, hw = T.hw;
  const block = (a, b, y0 = 0, y1 = T.h) => k.round(xm, (y0 + y1) / 2, (a + b) / 2, D, y1 - y0, b - a, 1.6, RED);
  block(z0, T.hot - hw); block(T.hot + hw, T.cold - hw + 0.8); block(T.cold + hw - 0.8, z1); block(T.cold - hw - 1, T.cold + hw + 1, T.tunnelH, T.h);
  for (const [a, b] of [[z0, T.hot - hw], [T.hot + hw, z1]]) {
    k.round(xm, T.h + 0.2, (a + b) / 2, D - 2, 1.4, b - a - 1.4, 0.6, STEEL);
    for (const x of [T.x0 - 0.1, T.x1 + 0.1]) k.box(x, 14, (a + b) / 2, 0.5, 1.2, b - a - 1.5, '#fff4e4').box(x, 11.9, (a + b) / 2, 0.5, 0.5, b - a - 1.5, '#fff4e4');
  }
  // Chrome mouths. The cold one is a tunnel, the hot one is open to the sky.
  for (const x of [T.x0 - 0.2, T.x1 + 0.2]) {
    for (const [c, top] of [[T.cold, 1], [T.hot, 0]]) {
      for (const s of [-1, 1]) k.round(x, T.tunnelH / 2, c + s * (hw + 0.5), 1, T.tunnelH + 1, 1.2, 0.4, STEEL);
      if (top) k.round(x, T.tunnelH + 0.5, c, 1, 1.2, hw * 2 + 2.2, 0.4, STEEL);
    }
  }
  k.round(xm, 11, z0 + 0.2, 2.4, 9, 1, 0.4, DARK).round(xm, 13, z0 - 1.6, 4.4, 1.8, 3.6, 0.8, DARK);
  k.cyl(T.x1 + 0.6, 6, 176, 2, 2, 1.2, STEEL, 24, 0, 0, Math.PI / 2).box(T.x1 + 1.3, 6.8, 176, 0.3, 1.6, 0.5, RED);
  group.add(k.mesh());
  const sign = (z, text, bg, y) => sticker(group, 7.6, 2.6, mat4(T.x1 + 0.45, y, z, 0, Math.PI / 2, 0), (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); words(c, text, w / 2, h / 2, h * 0.62, '#ffffff'); });
  sign(T.cold, 'COOL', '#3f86d0', 16.6); sign(T.hot + 10, 'HOT!', '#f07a2a', 9.6);

  // Two slices sit in the top slots and pop now and then. A third lies on the spring in the hot slot.
  const slice = (g) => { const t = new Kit(), o = [[-4, -4.5], [4, -4.5], [4.2, 1.6], [4.9, 3.2], [3.6, 4.9], [0, 5.2], [-3.6, 4.9], [-4.9, 3.2], [-4.2, 1.6]]; t.slab(o, 1.5, '#b87430', mat4(), { bevel: 0.35 }).slab(o.map(([a, b]) => [a * 0.86, b * 0.86]), 1.8, '#efc27c', mat4(), { bevel: 0.2 }); const m = t.mesh(); g.add(m); return m; };
  const toast = [174, 197].map((z, i) => { const m = slice(group); m.position.set(xm, T.h + 2, z); m.userData.i = i; return m; });
  const pad = course.pads[0], spring = slice(group); spring.rotation.x = -Math.PI / 2; spring.rotation.z = Math.PI / 2; spring.position.set(pad.x, 0.5, pad.z); spring.scale.setScalar(0.86);
  const coils = [];
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, D - 1.4, 8), glow('#ff7a2a'));
    c.rotation.z = Math.PI / 2; c.position.set(xm, 1.2 + i * 1.8, T.hot + s * (hw - 0.05)); group.add(c); coils.push(c);
  }
  const lines = [arrows(course, { ...course.runs[0], x0: T.x1 + 3, x1: T.x1 + 21 }, '#ff7a2a', '#ffe36b', { step: 4.5 }), arrows(course, { ...course.runs[1], x0: T.x1 + 3, x1: T.x1 + 21 }, '#5fb4ea', '#ffffff', { step: 4.5 })];
  for (const l of lines) group.add(l.group);
  // Sugar cubes guard the hot slot.
  const c = new Kit();
  for (const d of course.cubes) c.round(d.x, d.r, d.z, d.r * 2, d.r * 2, d.r * 2, 0.45, '#fbfdff', d.yaw);
  for (let i = 0; i < 40; i++) c.box(-43 + Math.sin(i * 12.9) * 9, 0.12, 165 + Math.cos(i * 7.7) * 11, 0.35, 0.3, 0.35, '#ffffff', 0, i);
  group.add(c.mesh());
  return (time) => {
    for (const l of lines) l.update(time);
    for (const m of coils) m.material.color.setHSL(0.05 + Math.sin(time * 3) * 0.012, 1, 0.56 + Math.sin(time * 5) * 0.06);
    for (const t of toast) { const u = (time * 0.16 + t.userData.i * 0.45) % 1; t.position.y = T.h + (u < 0.12 ? 1.6 + Math.sin((u / 0.12) * Math.PI) * 7 : 1.6); }
    spring.position.y = 0.5 + Math.max(0, Math.sin(time * 5)) * 0.35;
  };
}

function hob(course, group) {
  const H = course.hob, k = new Kit(), xm = (H.x0 + H.x1) / 2, zm = (H.z0 + H.z1) / 2, W = H.x1 - H.x0, D = H.z1 - H.z0;
  for (const s of [-1, 1]) k.box(xm + (s * W) / 2, 0.1, zm, 0.8, 0.3, D + 0.8, STEEL).box(xm, 0.1, zm + (s * D) / 2, W + 0.8, 0.3, 0.8, STEEL);
  // Knobs along the front, off to the side.
  group.add(k.mesh({ outline: 0 }));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(W, D), glow('#2a313b', { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  glass.rotation.x = -Math.PI / 2; glass.position.set(xm, 0.06, zm); group.add(glass);
  const flame = new THREE.ConeGeometry(0.75, 2.6, 8).translate(0, 1.3, 0), core = new THREE.ConeGeometry(0.4, 1.4, 8).translate(0, 0.7, 0), N = 20;
  const list = course.burners.map((b) => {
    const rings = [2.6, 5.4, 8.6].map((r) => { const m = new THREE.Mesh(new THREE.RingGeometry(r - 0.55, r + 0.55, 56), glow('#555f6b', { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.rotation.x = -Math.PI / 2; m.position.set(b.x, 0.1, b.z); group.add(m); return m; });
    const outer = new THREE.InstancedMesh(flame, glow('#3f8cff', { transparent: true, opacity: 0.85 }), N), inner = new THREE.InstancedMesh(core, glow('#ffb03a'), N);
    outer.frustumCulled = inner.frustumCulled = false; group.add(outer, inner);
    return { b, rings, outer, inner, k: 0 };
  });
  return (time, tick) => {
    for (const f of list) {
      const lit = course.burnerLit(f.b, tick), soon = course.burnerLit(f.b, tick + 40);
      f.k += ((lit ? 1 : soon ? 0.3 : 0) - f.k) * 0.3;
      f.rings.forEach((r) => r.material.color.set(lit ? '#ff6a2a' : soon ? '#a8563a' : '#555f6b'));
      f.outer.visible = f.inner.visible = f.k > 0.03;
      if (!f.outer.visible) continue;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2, s = f.k * (0.85 + Math.sin(time * 19 + i * 2.7) * 0.22), m = mat4(f.b.x + Math.cos(a) * 6.8, 0.1, f.b.z + Math.sin(a) * 6.8, Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35, Math.min(1, f.k * 1.4), s, Math.min(1, f.k * 1.4));
        f.outer.setMatrixAt(i, m); f.inner.setMatrixAt(i, m);
      }
      f.outer.instanceMatrix.needsUpdate = f.inner.instanceMatrix.needsUpdate = true;
    }
  };
}

// ------------------------------------------------------------------ cutlery, crockery and the rest of breakfast
/** Something long lying along a deck's z axis, about 24 m each. */
function cutlery(k, d) {
  const n = Math.max(1, Math.round((d.hz * 2) / 24)), L = (d.hz * 2) / n;
  k.within(deckMat(d), (q) => {
    for (let i = 0; i < n; i++) q.within(mat4(0, -d.hy + 0.3, -d.hz + (i + 0.5) * L), (p) => {
      if (i % 3 === 0) p.rod([0, 1, -L / 2 + 5], [0, 1, L / 2 - 1.2], 0.75, WOOD, 0.95).ball(0, 1.1, -L / 2 + 3.3, 1.6, '#e0b074', 0.62, 2.1, 1.15).ball(0, 1.7, -L / 2 + 3.3, 1.2, '#b9834a', 0.45, 2.1, 1.05);
      else if (i % 3 === 1) p.round(0, 1.1, L * 0.22, 1.5, 1.9, L * 0.5, 0.7, '#3a6ea8').round(0, 1.1, -L * 0.24, 0.6, 2.1, L * 0.5, 0.28, '#e6edf1').cyl(0.78, 1.1, L * 0.3, 0.25, 0.25, 0.1, STEEL, 10, 0, 0, Math.PI / 2);
      else { p.rod([0, 1, -1], [0, 1, L / 2 - 1.4], 0.7, '#e8574a', 0.9).rod([0, 1, -1], [0, 1, -L * 0.2], 0.4, STEEL).round(0, 1.2, -L * 0.34, 0.9, 2.1, L * 0.28, 0.35, STEEL); }
    });
  });
}
function crockery(course, group) {
  const k = new Kit(), G = course.things, T = course.top;
  for (const d of byKind(course, 'spoon')) cutlery(k, d);
  // The plate rack: chrome rails with plates standing in them.
  const plate = [[0, 0.5], [3.2, 0.5], [3.6, 0.2], [5.7, 1.1], [5.9, 1.4], [5.6, 1.5], [3.6, 0.8], [0, 0.9]], bands = ['#3f86d0', '#e8574a', '#5fae4c', '#f2a33c'];
  for (const d of byKind(course, 'plates')) {
    const n = 6, step = (d.hz * 2 - 1) / n, v = Math.round(d.x);
    for (const y of [0.6, 5]) for (const s of [-1, 1]) k.rod([d.x + s * 0.8, y, d.z - d.hz], [d.x + s * 0.8, y, d.z + d.hz], 0.24, STEEL);
    for (let i = 0; i <= n; i++) k.rod([d.x, 0.2, d.z - d.hz + 0.4 + i * step], [d.x, 6.4, d.z - d.hz + 0.4 + i * step], 0.26, STEEL);
    for (let i = 0; i < n; i++) k.within(mat4(d.x - 0.7, 6.2, d.z - d.hz + 0.5 + (i + 0.5) * step, 0, 0, -Math.PI / 2, 0.94), (q) => q.add(new THREE.LatheGeometry(plate.map(([r, h]) => new THREE.Vector2(r, h)), 24), (x, y, z) => { const r = Math.hypot(y - 6.2, z - (d.z - d.hz + 0.5 + (i + 0.5) * step)); return r > 4.1 && r < 4.9 ? bands[Math.abs(v + i) % 4] : '#f7fbff'; }));
  }
  const S = course.sponge, sx = (S.x0 + S.x1) / 2, sz = (S.z0 + S.z1) / 2;
  k.round(sx, 1.7, sz, S.x1 - S.x0 - 0.3, 3.4, S.z1 - S.z0, 0.7, '#ffd84a').round(sx, 4, sz, S.x1 - S.x0 - 0.3, 1.2, S.z1 - S.z0, 0.4, '#4f9a45');
  for (let i = 0; i < 16; i++) k.ball(S.x0 + 1 + ((i * 5.3) % 11.5), 0.7 + ((i * 1.7) % 2.2), S.z1 - 0.05, 0.3, '#e0b32c', 1, 0.3);
  // Cartons either side of the whisk, with gabled tops.
  course.cartons.forEach((c) => c.items.forEach((name, i) => {
    const w = (c.x1 - c.x0) / 2, x = c.x0 + (i + 0.5) * w, H = 16, milk = name === 'milk', col = milk ? '#f7fbff' : '#f58a24', d = c.d;
    k.round(x, H / 2, c.z, w - 0.2, H, d, 0.2, col);
    k.add(new THREE.CylinderGeometry(0.01, 1, 3.6, 4, 1).rotateY(Math.PI / 4), milk ? '#3f86d0' : '#e06a14', mat4(x, H + 1.8, c.z, 0, 0, 0, (w - 0.2) * 0.7071, 1, d * 0.7071)).box(x, H + 3.4, c.z, w - 0.6, 2, 0.5, milk ? '#3f86d0' : '#e06a14');
    for (const s of [-1, 1]) sticker(group, w - 1, H - 1.4, mat4(x, H / 2, c.z + s * (d / 2 + 0.06), 0, s < 0 ? Math.PI : 0), (g, W, h) => {
      g.fillStyle = milk ? '#ffffff' : '#ffb14a'; g.fillRect(0, 0, W, h);
      g.fillStyle = milk ? '#3f86d0' : '#e8574a'; g.beginPath(); g.moveTo(0, h * 0.72); g.bezierCurveTo(W * 0.3, h * 0.6, W * 0.6, h * 0.86, W, h * 0.7); g.lineTo(W, h); g.lineTo(0, h); g.fill();
      words(g, milk ? 'MILK' : 'JUICE', W / 2, h * 0.2, W * 0.27, milk ? '#2a5f9e' : '#fff', milk ? undefined : '#b8480a');
      if (milk) { g.fillStyle = '#39424e'; for (const [a, b, r] of [[0.3, 0.42, 0.1], [0.66, 0.5, 0.13], [0.42, 0.58, 0.07]]) { g.beginPath(); g.ellipse(W * a, h * b, W * r, h * r * 0.5, a, 0, 7); g.fill(); } } else { g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(W / 2, h * 0.46, W * 0.24, 0, 7); g.fill(); g.strokeStyle = '#f58a24'; g.lineWidth = W * 0.03; for (let j = 0; j < 8; j++) { g.beginPath(); g.moveTo(W / 2, h * 0.46); g.lineTo(W / 2 + Math.cos(j * 0.785) * W * 0.22, h * 0.46 + Math.sin(j * 0.785) * W * 0.22); g.stroke(); } }
    });
  }));
  // The mixer that drives the whisk hangs between them.
  const K = course.whisk;
  k.rod([K.x - 12, 17.4, K.z], [K.x + 12, 17.4, K.z], 0.7, STEEL).round(K.x, 15.4, K.z, 9, 6, 15, 2.6, '#e8574a').round(K.x, 19.6, K.z, 2.6, 2, 10, 0.9, DARK).cyl(K.x, 9, K.z, 0.6, 0.6, 9, STEEL);

  // Mills, mug, kettle, fruit and an egg.
  const mill = (g, body, top) => k.lathe(g.x, 0, g.z, [[0, 0], [g.r, 0], [g.r, 1.4], [g.r * 0.72, g.h * 0.22], [g.r * 0.62, g.h * 0.4], [g.r * 0.9, g.h * 0.58], [g.r * 0.86, g.h * 0.66], [g.r * 0.5, g.h * 0.7]], body).cyl(g.x, g.h * 0.71, g.z, g.r * 0.6, g.r * 0.6, 0.5, STEEL).lathe(g.x, g.h * 0.72, g.z, [[g.r * 0.6, 0], [g.r * 0.86, g.h * 0.08], [g.r * 0.7, g.h * 0.2], [0, g.h * 0.25]], body).ball(g.x, g.h * 1.0, g.z, g.r * 0.28, top);
  mill(G.pepper, '#6b3f24', BRASS); mill(G.salt, '#e9d9bd', STEEL);
  const M = G.mug;
  k.lathe(M.x, 0, M.z, [[0, 0.3], [M.r * 0.8, 0.3], [M.r * 0.9, 0], [M.r, 0.8], [M.r, M.h - 0.3], [M.r - 0.35, M.h], [M.r - 0.7, M.h - 0.4], [M.r - 0.7, M.h - 2]], '#4a90e2').torus(M.x - M.r - 0.3, M.h * 0.5, M.z, 2, 0.6, '#4a90e2', 0).cyl(M.x, M.h - 1.4, M.z, M.r - 0.6, M.r - 0.6, 0.3, '#6b3f24', 30);
  const Q = G.kettle;
  k.lathe(Q.x, 0, Q.z, [[0, 0], [Q.r, 0], [Q.r * 1.02, 1.2], [Q.r * 0.96, 4], [Q.r * 0.7, Q.h - 2.4], [Q.r * 0.5, Q.h - 1]], '#58b0a6').lathe(Q.x, Q.h - 1, Q.z, [[Q.r * 0.52, 0], [Q.r * 0.5, 0.6], [0, 1.6]], '#4c9c93', 30).ball(Q.x, Q.h + 1.2, Q.z, 0.9, DARK);
  k.tube([[Q.x - 3.4, Q.h - 2, Q.z], [Q.x - 3, Q.h + 4, Q.z], [Q.x + 3, Q.h + 4, Q.z], [Q.x + 3.4, Q.h - 2, Q.z]], 0.7, DARK, 24).tube([[Q.x, 5, Q.z - 4.6], [Q.x, 7.6, Q.z - 7.4], [Q.x, 11, Q.z - 8.4]], 1.05, '#58b0a6', 14);
  const apple = [[0.02, 0.24], [0.4, 0.06], [0.8, 0.3], [1, 0.9], [0.94, 1.36], [0.66, 1.72], [0.3, 1.74], [0.02, 1.52]].map(([r, h]) => [r * G.apple.r, h * G.apple.r]);
  k.lathe(G.apple.x, 0, G.apple.z, apple, '#d83a34').tube([[G.apple.x, 7, G.apple.z], [G.apple.x + 0.2, 8.6, G.apple.z], [G.apple.x + 1, 9.8, G.apple.z]], 0.25, '#6b4a2c', 8).slab([[0, 0], [1.6, 0.9], [3.4, 0.4], [1.8, -0.7]], 0.25, '#6fb84a', mat4(G.apple.x + 0.4, 9, G.apple.z, 0, 0.6, 0.4), { bevel: 0.08, smooth: true });
  k.ball(G.orange.x, G.orange.r * 0.94, G.orange.z, G.orange.r, '#f58a24', 0.96).cyl(G.orange.x, G.orange.r * 1.9, G.orange.z, 0.7, 0.5, 0.35, '#5f9c3a', 5);
  const E = G.egg;
  k.lathe(E.x, 0, E.z, [[0, 0], [2.6, 0], [2.5, 0.5], [1, 1.3], [1, 1.9], [3, 3], [3.4, 4.8], [3, 4.8], [0, 3.4]], '#ffd23f').lathe(E.x, 2.4, E.z, [[0, 0], [2, 0.6], [2.8, 2.2], [2.5, 4], [1.3, 5.7], [0, 6.2]], '#f3d9bc');
  // Knife and fork beside the plate, and a folded napkin.
  const P = course.plate;
  k.within(mat4(P.x + 25.6, 0.35, P.z, 0, 0, 0), (q) => q.round(0, 0, -6, 1.7, 0.6, 11, 0.28, '#3a6ea8').round(0.3, 0, 6, 2.1, 0.3, 14, 0.14, '#e6edf1'));
  group.add(k.mesh());
  group.add(dish(P.x, P.z, 2.4, P.r + 0.6, (r) => course.heightAt(P.x + Math.min(r, P.r + 0.5), P.z), (r) => (r > P.r - 5 && r < P.r - 2.4 ? '#3f86d0' : r > P.r - 6.2 && r < P.r - 5.6 ? '#ffd23f' : '#f2f7fb'), 18));
  for (const b of course.spills) group.add(b.kind === 'milk' ? puddle(b, '#ffffff') : puddle(b, '#a8560f', 0.06, { transparent: true, opacity: 0.88 }));
  // Highlights make the syrup look wet, and a dropped waffle sits by it.
  const w = new Kit();
  for (const b of course.spills) if (b.kind === 'syrup') w.ball(b.x - b.r * 0.3, 0.08, b.z + b.r * 0.35, 1.2, '#e79a45', 0.05, 0.5, 1.6);
  group.add(w.mesh({ outline: 0, shadow: false }));
  void T;
}

function movingParts(course, group) {
  let pinRoll;
  const pose = drawMovers(course, group, {
    pin() {
      const g = new THREE.Group(), k = new Kit();
      k.lathe(0, -4.7, 0, [[0, 0], [1.7, 0], [1.9, 0.5], [1.9, 8.9], [1.7, 9.4], [0, 9.4]], WOOD, 26);
      for (const s of [-1, 1]) k.lathe(0, 0, 0, [[0.55, 4.7], [0.55, 5.2], [0.95, 5.5], [0.8, 6.2], [0.6, 6.5], [0, 6.6]].map(([r, h]) => [r, h * s]), '#e8574a', 18);
      for (let i = 0; i < 3; i++) k.box(1.86, -2 + i * 2, 0, 0.14, 1.2, 0.5, '#b9834a');
      pinRoll = new THREE.Group(); pinRoll.add(k.mesh({ side: THREE.DoubleSide })); pinRoll.rotation.z = Math.PI / 2; g.add(pinRoll); return g;
    },
    whisk() {
      const k = new Kit(), R = course.whisk.r;
      k.cyl(0, 2.4, 0, 1.1, 1.1, 4.6, DARK);
      for (const s of [-1, 1]) {
        k.rod([0, 1.9, 0], [0, 1.9, s * R * 0.36], 0.6, STEEL);
        for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4, pts = []; for (let j = 0; j <= 16; j++) { const u = (j / 16) * Math.PI * 2, r = Math.sin(u) * 1.65, z = R * 0.36 + (1 - Math.cos(u)) * R * 0.32; pts.push([Math.cos(a) * r, 1.9 + Math.sin(a) * r, s * z]); } k.tube(pts, 0.17, STEEL, 40, 6); }
      }
      return k.mesh({ outline: 0.04, side: THREE.DoubleSide });
    },
  });
  // It rolls as it goes: one radian per radius travelled.
  return (time, tick) => { pose(time, tick); const x = group.children.find((c) => c === pinRoll.parent).position.x; pinRoll.rotation.x = x / 1.9; };
}

export default function build(course, theme) {
  const group = new THREE.Group();
  room(course, theme, group);
  groceries(course, group);
  crockery(course, group);
  const parts = [sink(course, group), toaster(course, group), hob(course, group), movingParts(course, group)];
  const K = course.things.kettle, M = course.things.mug;
  const steam = [puffs({ n: 14, x: K.x, y: K.h, z: K.z - 9, spread: 3, rise: 26, size: 1.6, opacity: 0.3, drift: [6, -8] }), puffs({ n: 7, x: M.x, y: M.h, z: M.z, spread: 2, rise: 11, size: 0.8, opacity: 0.32 })];
  for (const s of steam) group.add(s.group);
  return { group, update(time, tick) { const t = tick ?? time * 60; for (const p of parts) p(time, t); for (const s of steam) s.update(time); } };
}
