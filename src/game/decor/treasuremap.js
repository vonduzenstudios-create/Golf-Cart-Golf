// The Captain's Map scenery: the painted map, the desk it lies on and the cabin round it, the daggers, the bony hand, the
// logbook, the compass rose, candles, spyglass, dividers and doubloons. Colliders live in shared/courses/treasuremap.js;
// this only draws.
import * as THREE from 'three';
import { Kit, build, pipes, walls, slab, merge, mat4, of, drawMovers, flames, hash, loft } from '../puzzle-kit.js';
import { carpet, ink2d } from '../wild-kit.js';
import { DARK, BONE, IRON, sloop, skullFace, chest, lantern } from '../pirate-kit.js';

const PAPER = '#ecd6a4', EDGE = '#c79a58', INKY = '#5a3a22', BRASS = '#d9a520', RED = '#c0392b', DESK = ['#7a4526', '#6e3d20', '#854d2b'];
const MAP = { x0: -158, x1: 38, z0: -30, z1: 126 }; // the sheet, in course metres

/** The torn outline of the sheet. */
function torn() {
  const pts = [], run = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 3); for (let i = 0; i < n; i++) { const o = (hash(i, ax + bz) - 0.5) * 2.2; pts.push([ax + ((bx - ax) * i) / n + (az === bz ? 0 : o), az + ((bz - az) * i) / n + (az === bz ? o : 0)]); } };
  run(MAP.x0, MAP.z0, MAP.x1, MAP.z0); run(MAP.x1, MAP.z0, MAP.x1, MAP.z1); run(MAP.x1, MAP.z1, MAP.x0, MAP.z1); run(MAP.x0, MAP.z1, MAP.x0, MAP.z0);
  return pts;
}

/** Paints desk and map in one sheet over the ground. */
function chart(course, theme) {
  const H = course.hole;
  return carpet(course, theme, (g, b) => {
    for (let x = Math.floor(b.x0 / 9); x < b.x1 / 9; x++) { g.fillStyle = DESK[((x % 3) + 3) % 3]; g.fillRect(x * 9, b.z0, 9.1, b.z1 - b.z0); g.strokeStyle = '#5a3018'; g.lineWidth = 0.25; for (let i = 0; i < 5; i++) { const o = x * 9 + 1 + hash(x, i) * 7; g.beginPath(); g.moveTo(o, b.z0); for (let z = b.z0; z < b.z1; z += 6) g.lineTo(o + Math.sin(z * 0.05 + i * 2 + x) * 0.8, z); g.globalAlpha = 0.35; g.stroke(); g.globalAlpha = 1; } }
    const edge = torn(), shape = () => { g.beginPath(); edge.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); };
    g.save(); g.translate(-1.2, 1.4); shape(); g.fillStyle = 'rgba(30,14,6,.45)'; g.fill(); g.restore();
    shape(); g.fillStyle = PAPER; g.fill(); g.save(); g.clip();
    // Sea washes, waves and age spots.
    for (let i = 0; i < 60; i++) { const x = MAP.x0 + hash(i, 1) * 200, z = MAP.z0 + hash(i, 2) * 160, r = 6 + hash(i, 3) * 16, q = g.createRadialGradient(x, z, 0, x, z, r); q.addColorStop(0, i % 3 ? 'rgba(202,158,92,.3)' : 'rgba(255,240,205,.4)'); q.addColorStop(1, 'rgba(202,158,92,0)'); g.fillStyle = q; g.fillRect(x - r, z - r, r * 2, r * 2); }
    // Islands with stepped shores, off and across the route.
    const isles = [[-40, 60, 24, 12], [-88, 62, 11, 13], [-10, 48, 15, 9], [24, 60, 9, 22], [-146, 96, 10, 15], [-60, 116, 17, 6], [-146, 40, 9, 20], [-90, 2, 22, 13], [H.x, H.z, 25, 23], [6, 104, 14, 9], [-116, 60, 13, 24], [18, 6, 12, 13]];
    const blob = (x, z, rx, rz, k, s) => { g.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, r = 1 + Math.sin(a * 3 + s) * 0.12 + Math.sin(a * 5 + s * 2) * 0.09 + Math.sin(a * 9 + s * 3) * 0.035; g.lineTo(x + Math.cos(a) * (rx * r + k), z + Math.sin(a) * (rz * r + k)); } g.closePath(); };
    isles.forEach(([x, z, rx, rz], i) => { for (const [k, w, a] of [[3.6, 0.2, 0.35], [2.3, 0.25, 0.5], [1.1, 0.3, 0.7]]) { blob(x, z, rx, rz, k, i); g.strokeStyle = `rgba(70,120,140,${a})`; g.lineWidth = w; g.stroke(); } blob(x, z, rx, rz, 0, i); g.fillStyle = ['#b9c98a', '#c9cf96', '#d6c78a'][i % 3]; g.fill(); g.strokeStyle = INKY; g.lineWidth = 0.5; g.stroke(); });
    g.lineCap = 'round';
    for (let i = 0; i < 170; i++) { const x = MAP.x0 + 6 + hash(i, 5) * 184, z = MAP.z0 + 6 + hash(i, 6) * 144; if (isles.some(([a, c, rx, rz]) => Math.hypot((x - a) / (rx + 6), (z - c) / (rz + 6)) < 1)) continue; g.strokeStyle = 'rgba(64,122,146,.6)'; g.lineWidth = 0.28; g.beginPath(); g.arc(x - 1.1, z, 1.1, Math.PI, 0); g.arc(x + 1.1, z, 1.1, Math.PI, 0); g.stroke(); }
    // Hills and trees on the islands.
    for (let i = 0; i < 90; i++) { const [a, c, rx, rz] = isles[i % isles.length], t = hash(i, 7) * 7, q = Math.sqrt(hash(i, 8)) * 0.72, x = a + Math.cos(t) * rx * q, z = c + Math.sin(t) * rz * q; if (Math.hypot(x - H.x, z - H.z) < 14) continue; g.strokeStyle = INKY; g.lineWidth = 0.32; if (i % 2) { g.fillStyle = '#a8895a'; g.beginPath(); g.moveTo(x - 1.6, z + 1.2); g.lineTo(x, z - 1.6); g.lineTo(x + 1.6, z + 1.2); g.fill(); g.stroke(); } else { ink2d.disc(g, x, z - 0.6, 0.9, '#7f9f56'); ink2d.disc(g, x, z - 0.6, 0.9, INKY, 0.25); g.beginPath(); g.moveTo(x, z + 0.3); g.lineTo(x, z + 1.4); g.stroke(); } }
    // Rhumb lines from the compass, a ruled border and folds.
    const C = course.rose; g.strokeStyle = 'rgba(120,70,36,.28)'; g.lineWidth = 0.22; for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8; g.beginPath(); g.moveTo(C.x, C.z); g.lineTo(C.x + Math.cos(a) * 260, C.z + Math.sin(a) * 260); g.stroke(); }
    for (const [o, w] of [[4.5, 0.9], [6, 0.3]]) { g.strokeStyle = INKY; g.lineWidth = w; g.strokeRect(MAP.x0 + o, MAP.z0 + o, MAP.x1 - MAP.x0 - o * 2, MAP.z1 - MAP.z0 - o * 2); }
    for (const x of [-93, -27]) { const q = g.createLinearGradient(x - 2.5, 0, x + 2.5, 0); q.addColorStop(0, 'rgba(120,70,30,0)'); q.addColorStop(0.48, 'rgba(120,70,30,.3)'); q.addColorStop(0.52, 'rgba(255,246,220,.55)'); q.addColorStop(1, 'rgba(255,246,220,0)'); g.fillStyle = q; g.fillRect(x - 2.5, MAP.z0, 5, 170); }
    // The logbook's pages.
    const K = course.book; g.fillStyle = '#fff8e6'; g.fillRect(K.x - K.hw, 80, K.hw * 2, 32); g.strokeStyle = 'rgba(70,90,140,.5)'; g.lineWidth = 0.18; for (let z = 82; z < 111; z += 1.7) { g.beginPath(); g.moveTo(K.x - K.hw, z); g.lineTo(K.x + K.hw, z); g.stroke(); }
    g.strokeStyle = '#4a3040'; g.lineWidth = 0.32; for (let r = 0; r < 16; r++) for (const s of [0, 1]) { g.beginPath(); for (let x = 1.4; x < 13 - hash(r, s) * 4; x += 0.35) { const X = K.x - K.hw + s * K.hw + x; if (hash(Math.floor(x / 2), r + s * 20) < 0.16) g.moveTo(X, 83.3 + r * 1.7); else g.lineTo(X, 83.3 + r * 1.7 + Math.sin(x * 9) * 0.35); } g.stroke(); }
    const crease = g.createLinearGradient(K.x - 3, 0, K.x + 3, 0); crease.addColorStop(0, 'rgba(120,80,40,0)'); crease.addColorStop(0.5, 'rgba(120,80,40,.5)'); crease.addColorStop(1, 'rgba(120,80,40,0)'); g.fillStyle = crease; g.fillRect(K.x - 3, 80, 6, 32);
    // The dashed route, and X.
    g.setLineDash([3, 2.6]); g.strokeStyle = RED; g.lineWidth = 1; g.lineJoin = 'round'; g.beginPath(); course.path.slice(0, -1).forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.lineTo(H.x - 9, H.z); g.stroke(); g.setLineDash([]);
    g.lineWidth = 2.1; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(H.x - 5.4, H.z - 5.4 * s); g.lineTo(H.x + 5.4, H.z + 5.4 * s); g.stroke(); }
    // Tee ring, wax and spilt ink.
    ink2d.disc(g, 0, 0, 5, RED, 0.7); ink2d.disc(g, 0, 0, 6.2, RED, 0.25);
    for (const [x, z, , w] of course.candles) { blob(x, z, w, w, 0, x); g.fillStyle = '#f7e8c6'; g.fill(); blob(x, z, w * 0.8, w * 0.8, 0, z); g.fillStyle = '#fffaea'; g.fill(); }
    const I = course.ink; blob(I.x, I.z, I.r, I.r * 0.96, 0, 2); g.fillStyle = '#1c1a2e'; g.fill(); for (let i = 0; i < 9; i++) ink2d.disc(g, I.x + Math.cos(i * 2.1) * (I.r + 1 + hash(i) * 3), I.z + Math.sin(i * 2.1) * (I.r + 0.6 + hash(i) * 2), 0.3 + hash(i, 4) * 0.6, '#1c1a2e');
    // Lettering.
    g.fillStyle = INKY; g.textAlign = 'center';
    const write = (s, x, z, px, a = 0) => { g.save(); g.translate(x, z); g.rotate(Math.PI + a); g.scale(-1, 1); g.scale(-1, 1); g.font = `italic bold ${px}px Georgia, serif`; g.fillText(s, 0, 0); g.restore(); };
    write('Dead Man\'s Isle', H.x, H.z + 13, 3.2); write('The Bony Straits', 24, 60, 2.6, 1.57); write('Here be krakens', -60, 66, 3); write('Compass Deep', -84, 118.5, 2.4); write('Waxen Shoals', -150, 62, 2.4, -1.57); write('Cap\'n Barnacle, his chart', -60, -18, 4.4);
    g.restore();
    shape(); g.strokeStyle = EDGE; g.lineWidth = 1.6; g.stroke(); g.strokeStyle = '#8a5a2c'; g.lineWidth = 0.5; g.stroke();
  }, { edge: 39 });
}

function rose(course) {
  const C = course.rose, c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d'); g.translate(512, 512);
  const disc = (r, f) => { g.fillStyle = f; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); };
  disc(510, '#8a5a1c'); disc(494, BRASS); disc(470, '#fff3d6'); disc(330, '#f0dca8'); disc(322, '#fff3d6');
  for (let i = 0; i < 72; i++) { g.save(); g.rotate((i * Math.PI) / 36); g.fillStyle = INKY; g.fillRect(-2, -468, 4, i % 6 ? 22 : 44); g.restore(); }
  for (const [n, off, len, w, a, b] of [[8, 0.3927, 230, 34, '#d9a520', '#8a5a1c'], [4, 0.7854, 310, 60, '#4a8fa8', '#2a5a72'], [4, 0, 420, 74, RED, '#7a2018']]) for (let i = 0; i < n; i++) { g.save(); g.rotate((i / n) * Math.PI * 2 + off); for (const s of [-1, 1]) { g.fillStyle = s < 0 ? a : b; g.beginPath(); g.moveTo(0, 0); g.lineTo(s * w, -w); g.lineTo(0, -len); g.fill(); } g.restore(); }
  g.fillStyle = INKY; g.font = 'bold 74px Georgia, serif'; g.textAlign = 'center'; ['N', 'E', 'S', 'W'].forEach((s, i) => { g.save(); g.rotate((i * Math.PI) / 2 + 0.3); g.fillText(s, 0, -352); g.restore(); });
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.CircleGeometry(C.turn, 64), new THREE.MeshToonMaterial({ map, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  m.rotation.x = -Math.PI / 2; m.position.set(C.x, 0.12, C.z); m.receiveShadow = true;
  // The push goes from +x round to +z, which is a turn of -y.
  return { group: m, update(t) { m.rotation.z = -t * 0.45; } };
}

/** The skeleton's hand: fingers planted on the map, palm and wrist high over the lane, coming out of a braided cuff. */
function hand(course) {
  const palm = [1.5, 12.5, 73];
  return build((k) => {
    course.fingers.forEach(([x, z, r], i) => {
      const root = [palm[0] + (i - 1.5) * 3, palm[1] - 0.4, palm[2] - 3.2], knee = [x * 0.86, 10.4 + (i % 2) * 0.6, z - 1.2], mid = [x, 5.2, z - 1.5], tip = [x, 0.5, z];
      for (const [a, b, q] of [[root, knee, 0.86], [knee, mid, 0.74], [mid, tip, 0.66]]) k.rod(a, b, r * q * 0.82, BONE).ball(...a, r * q * 1.25, '#fff8e6');
      k.ball(x, 0.55, z, r * 0.8, '#fff8e6', 0.8);
    });
    for (let i = 0; i < 4; i++) k.rod([palm[0] + (i - 1.5) * 3, palm[1] - 0.4, palm[2] - 3.2], [palm[0] + (i - 1.5) * 1.4, palm[1] + 1.4, palm[2] + 6], 0.72, BONE);
    k.round(palm[0], palm[1] + 1.5, palm[2] + 6.4, 6.4, 2, 3.4, 0.8, BONE);
    for (const s of [-1, 1]) k.rod([s * 1.3 + palm[0], palm[1] + 1.8, palm[2] + 7.5], [s * 1.3 + 9, 17, 98], 0.8, BONE);
    k.within(mat4(11, 18.5, 103, -0.24, 0.42, 0), () => {
      k.cyl(0, 0, 0, 5, 4.6, 7, '#7a1f2b', 22, Math.PI / 2).cyl(0, 0, -3.6, 5.5, 5.5, 2.4, '#1f2f5a', 22, Math.PI / 2);
      for (const z of [-4.7, -2.5]) k.torus(0, 0, z, 5.5, 0.3, BRASS, 0); for (let i = 0; i < 6; i++) k.ball(Math.cos(i * 0.4 + 2.2) * 5.6, Math.sin(i * 0.4 + 2.2) * 5.6, -3.6, 0.6, BRASS);
      k.cyl(0, 0, 18, 5.6, 5, 30, '#7a1f2b', 20, Math.PI / 2);
      for (let i = 0; i < 16; i++) k.ball(Math.cos(i * 0.393) * 4.4, Math.sin(i * 0.393) * 4.4, -4.9, 1, '#fff6e4');
    });
  });
}

function logbook(course) {
  const B = course.book;
  return build((k) => {
    const y = (x) => B.h * Math.max(0, 1 - Math.abs(x) / B.hw);
    // Leather boards and the thickness of the pages, seen beyond the lane on both sides.
    for (const [z0, z1] of [[73, 84.4], [107.6, 119]]) {
      const xs = Array.from({ length: 13 }, (_, i) => -B.hw - 1.2 + (i / 12) * (B.hw * 2 + 2.4)), h = (x) => y(x) * 1 + 0.5 + Math.sin(Math.min(1, Math.abs(x) / B.hw) * Math.PI) * 1.1;
      k.parts.push(loft(xs.map((x) => [[B.x + x, h(x), z1], [B.x + x, h(x), z0]]), (a, b, c) => (Math.floor(c / 0.85) % 2 ? '#fff8e6' : '#f0e4c6')));
      const end = z0 < 90 ? z0 : z1;
      k.parts.push(loft(xs.map((x) => [[B.x + x, 0, end], [B.x + x, h(x) * 0.5, end], [B.x + x, h(x), end]]), (a, b) => (b < 1.2 ? '#e2d2aa' : '#f7ecd0')));
      k.round(B.x, 0.2, (z0 + z1) / 2 + (z0 < 90 ? -0.9 : 0.9), B.hw * 2 + 5, 0.5, z1 - z0, 0.2, '#7a1f2b');
      for (const s of [-1, 1]) k.box(B.x + s * (B.hw + 1.4), 0.5, end + (z0 < 90 ? -0.6 : 0.6), 2.2, 0.35, 2.2, BRASS);
    }
    k.box(B.x + 0.4, 2.4, 72.4, 1.4, 0.16, 7, RED, 0.5); // the ribbon
  }, { side: THREE.DoubleSide });
}

/** Everything else on the desk, and the cabin round it. */
function desk(course) {
  const group = new THREE.Group();
  const book = (k, x, y, z, w, h, d, color, ry = 0) => k.within(mat4(x, y + h / 2, z, 0, ry, 0), () => k.round(0, 0, 0, w, h, d, 0.3, color).box(0.5, 0, 0, w - 0.2, h - 0.9, d - 1, '#f4e8c8').box(-w * 0.3, 0, 0, 0.8, h + 0.12, d + 0.12, BRASS));
  group.add(build((k) => {
    // Globe.
    k.within(mat4(-42, 0, 64, 0, 0.5, 0), () => {
      k.lathe(0, 0, 0, [[5, 0], [5, 0.8], [2, 1.6], [1, 3.4], [0, 3.6]], DARK, 20).torus(0, 11, 0, 7.8, 0.42, BRASS, 0, 0, 0.4).ball(0, 11, 0, 6.8, '#4fa3b8');
      for (let i = 0; i < 15; i++) { const a = i * 2.4, e = Math.sin(i * 1.3) * 0.9; k.ball(Math.cos(a) * Math.cos(e) * 4.9, 11 + Math.sin(e) * 4.9, Math.sin(a) * Math.cos(e) * 4.9, 2 + hash(i) * 0.8, ['#c9b06a', '#9fb35e', '#d6c78a'][i % 3]); }
    });
    // Hourglass.
    k.within(mat4(-88, 0, 58), () => { for (const y of [0.6, 14.4]) k.cyl(0, y, 0, 4.6, 4.6, 1.2, DARK, 20).torus(0, y, 0, 4.6, 0.3, BRASS); for (let i = 0; i < 4; i++) k.cyl(Math.cos(i * 1.571) * 3.9, 7.5, Math.sin(i * 1.571) * 3.9, 0.35, 0.35, 13, BRASS, 8); k.lathe(0, 1.2, 0, [[3, 0], [3.1, 2.2], [0.5, 6.1], [0.5, 6.5], [3.1, 10.4], [3, 12.6]], '#cfeaf0', 18).lathe(0, 1.3, 0, [[3.2, 0], [3, 1.4], [0, 3]], '#f2c14e', 16); });
    // Inkwell and quill beside the spill; a goblet; books; a pistol; charts rolled up.
    k.within(mat4(-80, 0, 6, 0, 0.4, 0), () => { k.lathe(0, 0, 0, [[3.4, 0], [3.7, 1], [3.4, 3.4], [1.6, 4.4], [1.6, 5.6], [2, 5.8], [1.4, 5.8], [1.4, 5], [0, 5]], '#2d3a6a', 18).torus(0, 4.5, 0, 1.7, 0.2, BRASS); const q = Array.from({ length: 9 }, (_, i) => { const u = i / 8; return [u * 5 + u * u * 4, 4 + u * 17, -u * 3]; }); k.tube(q, 0.22, '#fff6e4', 16, 6); for (let i = 3; i < 9; i++) for (const s of [-1, 1]) k.slab([[0, 0], [s * 2.4, 1.6], [s * 2.2, 3.6], [0, 2.6]], 0.12, i % 2 ? '#e0403a' : '#f0605a', mat4(q[i][0], q[i][1] - 1, q[i][2], 0, 0.3, -0.5), { bevel: 0 }); });
    k.lathe(-26, 0, 52, [[2.6, 0], [2.4, 0.5], [0.6, 1.1], [0.6, 4], [2.6, 5.4], [3, 9], [2.6, 9], [2.3, 6.4], [0, 5.8]], BRASS, 18).torus(-26, 7.4, 52, 2.95, 0.2, RED);
    book(k, 28, 0, 88, 12, 3.4, 17, '#2f6f5a', 0.15); book(k, 28.5, 3.4, 88, 11, 2.8, 15, '#7a1f2b', -0.12); book(k, 28, 6.2, 87.5, 9, 2.4, 13, '#1f2f5a', 0.35);
    k.within(mat4(28, 8.7, 88, 0, -2.2, 0, 2), () => skullFace(k, 1.5));
    book(k, -148, 0, 116, 13, 4, 18, '#1f2f5a', 0.8); book(k, -148, 4, 116, 11, 3, 15, '#8a5a1c', 0.6);
    for (const [x, z, a, L] of [[26, 26, 0.12, 30], [31, 24, 0.2, 26], [-30, 120, 1.62, 34]]) k.within(mat4(x, 1.9, z, 0, a, 0), () => k.cyl(0, 0, 0, 1.9, 1.9, L, '#f0dfb4', 16, Math.PI / 2).cyl(0, 0, 0, 2, 2, 1.4, RED, 16, Math.PI / 2).cyl(0, 0, L / 2, 1.2, 1.2, 0.3, EDGE, 14, Math.PI / 2));
    k.within(mat4(-98, 0.9, -8, 0, 0.3, 0), () => { k.cyl(-5, 0.6, 0, 0.7, 0.8, 13, IRON, 12, 0, 0, Math.PI / 2).torus(-11.5, 0.6, 0, 0.8, 0.22, BRASS, 0, Math.PI / 2).tube([[0, 0.3, 0], [4, 0.2, 0.6], [7, 0, 3], [8, 0, 6]], 1.1, '#7a4526', 14, 9).ball(8, 0, 6.6, 1.4, BRASS).torus(3.4, 0.3, 2.4, 1.1, 0.2, BRASS).box(1.6, 1.7, 0, 2.4, 1.4, 0.8, IRON); });
    // Loose doubloons, a locket and a toy chest.
    for (let i = 0; i < 44; i++) { const x = -112 + hash(i, 1) * 96, z = 44 + hash(i, 2) * 34; if (course.out(x, z) < 4) continue; k.cyl(x, 0.22, z, 1.3, 1.3, 0.36, i % 3 ? '#ffd23f' : '#f2b81e', 14).cyl(x, 0.42, z, 0.8, 0.8, 0.1, '#ffe680', 12); }
    k.within(mat4(-66, 0, 60, 0, 0.5, 0, 3), () => chest(k));
  }, { outline: 0.08 }));
  // Little paper ships sailing over the map.
  const fleet = [[-30, 72, 0.6], [-62, 74, 2.4], [22, 44, -2.7], [-104, 72, 1.2]].map(([x, z, ry], i) => { const m = build((k) => sloop(k, { sails: i % 2 ? ['#fff8e6', '#f0dfb4'] : ['#c0392b', '#d8534a'], stripe: '#2f6f7a' }), { side: THREE.DoubleSide, outline: 0.05 }); m.position.set(x, 0.6, z); m.rotation.y = ry; m.scale.setScalar(0.62); group.add(m); return m; });
  // The cabin: panelled walls, stern windows on a moonlit sea, beams and lamps.
  const X0 = -250, X1 = 130, Z0 = -130, Z1 = 230, Y = -46;
  const room = new Kit();
  for (const [x, z, L, a] of [[X0, 50, 360, Math.PI / 2], [X1, 50, 360, -Math.PI / 2], [-60, Z0, 380, 0], [-60, Z1, 380, Math.PI]]) room.within(mat4(x, Y, z, 0, a, 0), () => {
    const n = 12;
    room.box(0, 88, -2, L, 190, 2, '#4a2c1a').box(0, 38, 0, L, 4, 3, '#7a4c2a').box(0, 150, 0, L, 6, 5, '#7a4c2a');
    for (let i = 0; i <= n; i++) room.box((i / n - 0.5) * L, 88, 0, 5, 190, 4, '#5f3a20');
    if (a === Math.PI || a === 0) for (let i = 0; i < n; i++) if (i > 1 && i < n - 2) { const wx = ((i + 0.5) / n - 0.5) * L; room.box(wx, 94, -0.6, 22, 86, 1, '#31548f').box(wx, 64, -0.1, 22, 26, 1, '#1d3a66').ball(wx + (i % 3) * 3 - 3, 118, -0.2, i === 6 ? 8 : 0.7, '#fff3c8', 1, 0.2); for (const q of [-0.25, 0.25]) room.box(wx + q * 22, 94, 1, 0.9, 86, 1, BRASS); for (let r = 0; r < 5; r++) room.box(wx, 55 + r * 19.5, 1, 22, 0.9, 1, BRASS); }
  });
  for (let i = 0; i < 7; i++) room.box(-60, 128, Z0 + 20 + i * 53, 380, 9, 10, '#4a2c1a');
  for (const [x, z] of [[-150, 20], [40, 30], [-60, 150]]) room.within(mat4(x, 122, z, 0, 0, 0, 14), () => lantern(room, 0, 0, 0));
  const walls3 = new THREE.Mesh(merge(room.parts), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); group.add(walls3);
  // The desk beyond the painted part, and its edge.
  group.add(build((k) => { for (let i = 0; i < 34; i++) k.box(-208 + i * 9, -2.1, 48, 9, 3, 260, DESK[i % 3]); }, { outline: 0, shadow: false }));
  return { group, update(t) { fleet.forEach((m, i) => { m.position.y = 0.6 + Math.sin(t * 1.4 + i * 2) * 0.25; m.rotation.z = Math.sin(t * 1.1 + i) * 0.07; }); } };
}

export default function build_(course, theme) {
  const group = new THREE.Group();
  // Lane walls are wooden rulers with brass edges; the corners are leather-bound books stood on end.
  const ruler = new Kit(); ruler.box(0, 0, 0, 1.5, 2, 2, '#e0a85c').box(0, 0.92, 0, 2, 0.2, 2, BRASS);
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) ruler.box(s * 0.78, i % 4 ? 0.52 : 0.34, -0.875 + i * 0.25, 0.08, i % 4 ? 0.44 : 0.84, 0.035, INKY);
  group.add(walls(course, ['lanewall'], merge(ruler.parts)));
  group.add(walls(course, ['bank'], merge([slab(-1, 1, 1, '#7a1f2b'), slab(0.7, 1.02, 1.2, BRASS), slab(-0.96, -0.7, 1.2, BRASS), slab(-0.5, 0.5, 1.12, '#fff3d6', 0.72)])));
  const turning = rose(course), rest = desk(course);
  group.add(chart(course, theme), turning.group, hand(course), logbook(course), rest.group);
  // Candles run with wax, and their light.
  group.add(build((k) => course.candles.forEach(([x, z, r], n) => {
    const h = [9, 7.4, 8.2][n];
    k.lathe(x, -0.1, z, [[r * 1.5, 0], [r * 1.25, 0.5], [r, 1.1], [r * 0.94, h - 0.5], [r * 1.02, h], [r * 0.7, h], [r * 0.5, h - 0.35], [0, h - 0.4]], '#fff3d8', 16);
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + n, d = 1.4 + hash(i, n) * 3.4; k.rod([x + Math.cos(a) * r * 0.95, h - 0.2, z + Math.sin(a) * r * 0.95], [x + Math.cos(a) * r, h - d, z + Math.sin(a) * r], 0.24, '#fffaea', 0.34); }
    k.cyl(x, h + 0.2, z, 0.1, 0.1, 1.2, '#2b1a14', 5);
  })));
  const fire = flames(course.candles.map(([x, z, r], n) => [x, [9, 7.4, 8.2][n] + 0.9, z, 1.1 + r * 0.45])); group.add(fire.mesh);
  const glow = course.candles.slice(0, 2).map(([x, z]) => { const l = new THREE.PointLight('#ffb45a', 70, 46, 1.5); l.position.set(x, 13, z); group.add(l); return l; });
  group.add(build((k) => course.stacks.forEach(([x, z, r, h], n) => { const c = Math.round(h / 0.42); for (let i = 0; i < c; i++) k.cyl(x + (hash(i, n) - 0.5) * 0.3, 0.2 + i * 0.42, z + (hash(n, i) - 0.5) * 0.3, r, r, 0.36, i % 3 ? '#ffd23f' : '#f2b81e', 18); k.within(mat4(x, 0.2 + c * 0.42 - 0.1, z, -Math.PI / 2), () => skullFace(k, 0.7)); })));
  group.add(build((k) => of(course, 'ring').forEach((d) => k.within(mat4(d.x, 0, d.z, 0, d.yaw, 0), () => {
    k.torus(0, 0.5, 0, 2.2, 0.42, BRASS).box(0, 0.4, 0, 3, 0.8, 3, BRASS).add(new THREE.CylinderGeometry(1.5, 2.25, 0.9, 4).rotateY(Math.PI / 4), '#e0304a', mat4(0, 2.1, 0)).add(new THREE.CylinderGeometry(2.25, 1.6, 1, 4).rotateY(Math.PI / 4), '#b81f3a', mat4(0, 1.2, 0)).box(0, 2.58, 0, 1.5, 0.06, 1.5, '#ff8a9a');
  }))));
  const pose = drawMovers(course, group, {
    dagger: () => build((k) => {
      // Point down, broad side across the lane.
      k.slab([[-2, 2.4], [2, 2.4], [1.9, 0], [0.9, -1.4], [0, -2.1], [-0.9, -1.4], [-1.9, 0]], 0.7, '#dfe6ee', mat4(), { bevel: 0.25 }).box(0, 0.6, 0, 0.5, 3.4, 0.86, '#aab6c4');
      k.round(0, 2.9, 0, 6.4, 0.9, 1.3, 0.3, BRASS).ball(-3.2, 2.9, 0, 0.75, BRASS).ball(3.2, 2.9, 0, 0.75, BRASS).cyl(0, 5.3, 0, 0.72, 0.62, 4, '#5a1f1a', 12);
      for (let i = 0; i < 5; i++) k.torus(0, 3.8 + i * 0.75, 0, 0.7, 0.12, BRASS); k.ball(0, 7.8, 0, 1, BRASS).ball(0, 7.8, 0.8, 0.45, '#e0304a');
    }),
    needle: () => build((k) => {
      for (const s of [-1, 1]) k.slab([[0, -1.5], [s * 10.6, 0], [0, 1.5]], 1.1, s > 0 ? RED : '#e8eef4', mat4(0, 0.1, 0, Math.PI / 2), { bevel: 0.15 });
      k.cyl(0, 0, 0, 1.6, 1.9, 2.6, BRASS, 20).ball(0, 1.4, 0, 1.1, BRASS, 0.6);
    }),
    dividers: () => build((k) => {
      for (const s of [-1, 1]) k.rod([s * 0.4, 12, 0], [s * 4.9, 1.6, 0], 0.66, BRASS, 0.8).add(new THREE.ConeGeometry(0.85, 3, 10), '#cfd8e2', mat4(s * 5.4, -0.5, 0, Math.PI, 0, -s * 0.2)).torus(s * 4.4, 2.7, 0, 0.95, 0.2, DARK, 1.571, s * 0.4);
      k.cyl(0, 12.2, 0, 1.5, 1.5, 1.4, BRASS, 18, Math.PI / 2).cyl(0, 12.2, 0, 0.6, 0.6, 1.7, IRON, 12, Math.PI / 2).torus(0, 7.6, 0, 2.2, 0.24, '#b98a1c', 0, 0, 0, Math.PI).cyl(0, 14.4, 0, 0.4, 0.5, 2.4, BRASS, 10);
    }),
  });
  // The spyglass lies along the outside of the map's corner: big lens where you go in, eyepiece where you come out.
  group.add(build((k) => {
    k.within(mat4(-138.4, 3.2, 50, Math.PI / 2, 0, 0), () => {
      for (const [y0, y1, r] of [[-21, -6, 2.5], [-6, 8, 3], [8, 22, 3.6]]) { k.cyl(0, (y0 + y1) / 2, 0, r, r, y1 - y0, r === 3 ? BRASS : '#7a1f2b', 24); for (const y of [y0 + 0.4, y1 - 0.4]) k.cyl(0, y, 0, r + 0.32, r + 0.32, 0.8, BRASS, 24); }
    });
    k.tube([[-138.4, 3.2, 70], [-138.2, 3, 72.4], [-136.6, 2.6, 71], [-133.4, 2.5, 69.2]], 2.9, BRASS, 16, 14);
  }));
  const tubes = pipes(course, { lip: BRASS, mouth: (k) => { k.torus(0, 2.35, -1.3, 3, 0.3, '#7a1f2b', 0); } });
  group.add(tubes.group);
  return { group, update(time, tick) { pose(time, tick ?? time * 60); turning.update((tick ?? time * 60) / 60); fire.update(time); tubes.update(time); rest.update(time); glow.forEach((l, i) => { l.intensity = 70 + Math.sin(time * 9 + i * 2) * 8; }); } };
}
