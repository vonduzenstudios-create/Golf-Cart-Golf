// Rooftop City scenery: brick rooftops over a lit-up city at dusk. A basketball court, a parking deck full of cars, toll
// lanes, an elevated railway with its train, a night market under paper lanterns, the roof fan, a crane with a wrecking
// ball and a helicopter. Colliders live in shared/courses/rooftops.js; this only draws them.
import * as THREE from 'three';
import { vcolMat, paint, merge, mat4, addOutline, toonGradient } from '../toon.js';
import { ofKind, box, solid, poseMover, hash, glow } from '../decor-kit.js';
import { rbox, orb, rod, ringOf, lathe, pipe, soft, dressAll, spread, skirt, canvasTex, floorSheet, sign, label } from '../scifi-kit.js';

const STREET = -62, STEEL = '#8a90a2', DARK = '#2b2d42', YEL = '#ffc531', WHITE = '#f4f1ea', RED = '#ff5a4f', BRICK = '#b8604e', TEAL = '#35c2b0', PINK = '#ff4f9a';

function windowTexture() {
  const c = document.createElement('canvas'), n = 8, s = 32;
  c.width = c.height = n * s;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const h = hash(i, j + 3);
    x.fillStyle = h > 0.45 ? ['#ffd98a', '#ffe9b8', '#ffc06a', '#a8e6ff'][Math.floor(hash(i, j + 40) * 4)] : '#252a48';
    x.fillRect(i * s + 7, j * s + 6, 18, 20);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
/** A tower's four walls, with uvs in metres so windows are the same size on every building. */
function towerWalls(w, d, y0, y1, x, z, color, round = 0) {
  const geo = round ? new THREE.CylinderGeometry(round, round, y1 - y0, 24, 1, true) : new THREE.BoxGeometry(w, y1 - y0, d);
  const g = geo.toNonIndexed(), p = g.attributes.position, nrm = g.attributes.normal, uv = g.attributes.uv, TILE = 28;
  const col = new Float32Array(p.count * 3), c = new THREE.Color(color);
  for (let i = 0; i < p.count; i++) {
    const u = round ? uv.getX(i) * 4 : (Math.abs(nrm.getX(i)) > 0.5 ? p.getZ(i) + d / 2 : p.getX(i) + w / 2) / TILE;
    if (Math.abs(nrm.getY(i)) > 0.5) uv.setXY(i, 0, 0); else uv.setXY(i, u, (p.getY(i) - (y1 - y0) / 2) / TILE);
    c.toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.translate(x, (y0 + y1) / 2, z);
  return g;
}


/** A rounded little car, nose along +z, wheels on the ground at y 0. */
function car(color, taxi = false) {
  const p = [rbox(0, 1.15, 0, 3.9, 1.3, 7.6, color, 0.45), rbox(0, 2.25, -0.4, 3.3, 1.3, 4.2, color, 0.5), rbox(0, 2.3, -0.4, 3.42, 0.85, 3.2, '#2a3350', 0.1), rbox(0, 2.3, -0.4, 2.8, 0.85, 4.36, '#2a3350', 0.1), rbox(0, 0.75, 3.7, 3.8, 0.5, 0.5, '#d8dbe6', 0.15), rbox(0, 0.75, -3.7, 3.8, 0.5, 0.5, '#d8dbe6', 0.15), rbox(0, 1.2, 3.8, 1.6, 0.5, 0.1, DARK, 0.05)];
  for (const s of [-1, 1]) {
    p.push(orb(s * 1.35, 1.35, 3.68, 0.36, '#fff6c8'), rbox(s * 1.35, 1.4, -3.75, 0.7, 0.35, 0.2, '#ff3b30', 0.08), rbox(s * 2, 1.85, 1.2, 0.4, 0.35, 0.5, color, 0.1));
    for (const z of [-2.3, 2.3]) p.push(rod(s * 1.75, 0.72, z, 0.74, 0.74, 0.6, '#1c1e2b', 0, Math.PI / 2, 16), rod(s * 2.02, 0.72, z, 0.36, 0.36, 0.12, '#d8dbe6', 0, Math.PI / 2, 10));
  }
  if (taxi) p.push(rbox(0, 3.1, -0.4, 1.7, 0.5, 0.6, '#fff6c8', 0.1), rbox(0, 1.3, 0, 3.96, 0.3, 5, DARK, 0.05));
  return p;
}
function helicopter() {
  const g = new THREE.Group();
  const body = solid([orb(0, 0, 0, 2.3, RED, 0.95, 1.25), orb(0, 0.25, 1.2, 1.85, '#9fe8ff', 0.95, 1), rod(0, 0.4, -4.4, 0.32, 0.7, 5.4, RED, -Math.PI / 2), rbox(0, 1.3, -6.9, 0.3, 2.4, 1.3, WHITE, 0.12), rbox(0, 0.4, -6.4, 2.6, 0.2, 0.9, WHITE, 0.08), rbox(0, 2.2, -0.2, 1.3, 0.8, 2.4, WHITE, 0.3), rod(0, 2.9, 0, 0.18, 0.25, 0.9, DARK),
    ...[-1, 1].flatMap((s) => [rod(s * 1.5, -2.5, 0, 0.13, 0.13, 5.2, DARK, Math.PI / 2), rod(s * 1.3, -1.9, 1, 0.1, 0.1, 1.3, DARK, 0, s * 0.25), rod(s * 1.3, -1.9, -1, 0.1, 0.1, 1.3, DARK, 0, s * 0.25)])]);
  addOutline(body, 0.05);
  const rotor = solid([rbox(0, 0, 0, 13, 0.1, 0.55, DARK, 0.04), rbox(0, 0, 0, 0.55, 0.1, 13, DARK, 0.04), rod(0, 0, 0, 0.4, 0.4, 0.4, STEEL)]); rotor.position.y = 3.3;
  const tail = solid([rbox(0, 0, 0, 0.1, 2.6, 0.3, DARK, 0.04), rbox(0, 0, 0, 0.1, 0.3, 2.6, DARK, 0.04)]); tail.position.set(0.35, 1.4, -6.9);
  g.add(body, rotor, tail); g.userData = { rotor, tail };
  return g;
}

export default function build(course, theme) {
  const group = new THREE.Group(), add = (...o) => group.add(...o), mat = vcolMat(), Y = course.levels, parts = [], lit = [];
  const [R0, R1, R2, R3, R4] = course.roofs, H = course.helipad, RAMP = course.ramp;

  // ---------------------------------------------------------------- the city
  const tex = windowTexture(), towers = [], cols = ['#5a4f86', '#6b5a92', '#4a5488', '#7a5a86', '#545c94'];
  course.roofs.forEach((r, i) => towers.push(towerWalls(r.x1 - r.x0 - 0.6, r.z1 - r.z0 - 0.6, STREET, r.name === 'tee' ? -1.4 : r.y - 1.4, (r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, cols[i % 5])));
  towers.push(towerWalls(0, 0, STREET, H.y - 1.4, H.x, H.z, '#4a6a94', H.r - 0.4));
  const inCourse = (x, z, w, d) => course.areas.some((a) => (a.r ? Math.hypot(Math.max(0, Math.abs(x - a.cx) - w / 2), Math.max(0, Math.abs(z - a.cz) - d / 2)) < a.r + 9 : x + w / 2 > a.x0 - 9 && x - w / 2 < a.x1 + 9 && z + d / 2 > a.z0 - 9 && z - d / 2 < a.z1 + 9));
  let n = 0;
  for (let gx = -9; gx <= 9; gx++) for (let gz = -7; gz <= 9; gz++) {
    const x = -22 + gx * 44, z = 50 + gz * 44, w = 24 + hash(gx, gz) * 9, d = 24 + hash(gx, gz + 50) * 9;
    if (inCourse(x, z, w, d) || Math.abs(x + 68) < w / 2 + 9) continue;
    const far = Math.hypot(x + 22, z - 100), top = STREET + 24 + hash(gx, gz + 90) * 34 + Math.min(80, Math.max(0, far - 60) * 0.3) * (0.3 + hash(gx, gz + 70)), col = cols[n++ % 5];
    towers.push(towerWalls(w, d, STREET, top, x, z, col)); parts.push(box(x, top + 0.5, z, w + 0.8, 1, d + 0.8, '#8c7a9e'), box(x, top + 1.2, z, w - 1.4, 0.4, d - 1.4, '#6a5f82'));
    if (far > 230) continue;
    const k = hash(gx, gz + 12);
    if (k > 0.62) parts.push(rbox(x + w * 0.2, top + 2.8, z, 6, 3.2, 5, STEEL, 0.3), rod(x + w * 0.2, top + 4.5, z, 1.6, 1.6, 0.4, DARK));
    else if (k > 0.3) parts.push(rod(x, top + 4.6, z, 3, 3, 5, '#a8683c'), lathe([[3.6, 0], [0, 3]], '#d4463a', x, top + 7, z, 16), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => rod(x + a * 2, top + 1.6, z + b * 2, 0.25, 0.25, 2.4, DARK))));
    else parts.push(rod(x, top + 9, z, 0.2, 0.6, 16, DARK), orb(x, top + 17.4, z, 0.9, RED));
  }
  const city = new THREE.Mesh(merge(towers), new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient(), emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: theme.night ? 1.0 : 0.75 }));
  city.receiveShadow = true; add(city);
  parts.push(box(-22, STREET - 0.5, 100, 1500, 1, 1500, '#3b3552'));

  // ---------------------------------------------------------------- rooftop floors
  const lawn = canvasTex(128, 128, (x) => { x.fillStyle = '#58b878'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#62c684'; x.fillRect(0, 0, 64, 128); x.fillStyle = 'rgba(20,70,50,0.18)'; for (let i = 0; i < 90; i++) x.fillRect(hash(i, 1) * 128, hash(i, 2) * 128, 2, 5); });
  add(floorSheet(course, { x0: R0.x0 + 0.8, x1: R0.x1 - 0.8, z0: 8, z1: 60.8 }, lawn, { tile: 8 }));
  const W = 768, HH = Math.round((768 * 40) / 66);
  add(floorSheet(course, { x0: R1.x0, x1: R1.x1, z0: R1.z0, z1: R1.z1 }, canvasTex(W, HH, (x) => {
    x.fillStyle = '#c9785a'; x.fillRect(0, 0, W, HH); x.fillStyle = '#3f78b8'; x.fillRect(W * 0.09, HH * 0.14, W * 0.82, HH * 0.72);
    x.strokeStyle = '#fff4e0'; x.lineWidth = 6; x.strokeRect(W * 0.09, HH * 0.14, W * 0.82, HH * 0.72); x.beginPath(); x.moveTo(W / 2, HH * 0.14); x.lineTo(W / 2, HH * 0.86); x.stroke();
    x.fillStyle = '#e8a04a'; x.beginPath(); x.arc(W / 2, HH / 2, HH * 0.13, 0, 7); x.fill(); x.stroke();
    for (const s of [0, 1]) { const e = s ? W * 0.91 : W * 0.09, d = s ? -1 : 1; x.fillStyle = '#e8a04a'; x.fillRect(Math.min(e, e + d * W * 0.15), HH * 0.36, W * 0.15, HH * 0.28); x.strokeRect(Math.min(e, e + d * W * 0.15), HH * 0.36, W * 0.15, HH * 0.28); x.beginPath(); x.arc(e + d * W * 0.15, HH / 2, HH * 0.13, 0, 7); x.stroke(); x.beginPath(); x.arc(e + d * W * 0.03, HH / 2, HH * 0.33, s ? Math.PI / 2 : -Math.PI / 2, s ? Math.PI * 1.5 : Math.PI / 2); x.stroke(); }
  }, false), { fit: true, tile: 1 }));
  const DW = 1024, DH = Math.round((1024 * 40) / 62);
  add(floorSheet(course, R2, canvasTex(DW, DH, (x) => {
    x.fillStyle = '#5a586e'; x.fillRect(0, 0, DW, DH); for (let i = 0; i < 260; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)'; x.fillRect(hash(i, 1) * DW, hash(i, 2) * DH, 14, 6); }
    x.fillStyle = '#f4f1ea'; for (let i = 0; i <= 8; i++) for (const y of [0, DH - 130]) x.fillRect(30 + i * 118, y, 7, 130);
    x.fillStyle = YEL; for (let i = 0; i < 16; i++) x.fillRect(20 + i * 64, DH / 2 - 4, 36, 8);
  }, false), { fit: true }));
  const chev = canvasTex(128, 128, (x) => { x.fillStyle = '#63617a'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#f0c84a'; x.lineWidth = 12; for (const o of [-128, 0, 128]) { x.beginPath(); x.moveTo(24, 86 + o); x.lineTo(64, 46 + o); x.lineTo(104, 86 + o); x.stroke(); } });
  add(floorSheet(course, { x0: RAMP.x0 + 0.8, x1: RAMP.x1 - 0.8, z0: RAMP.z0, z1: RAMP.z1 }, chev, { tile: 12 }));
  const plat = canvasTex(256, 256, (x) => { x.fillStyle = '#a79aa8'; x.fillRect(0, 0, 256, 256); x.strokeStyle = 'rgba(60,40,70,0.3)'; x.lineWidth = 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#b4a8b4' : '#a294a6'; x.fillRect(i * 64, j * 64, 64, 64); x.strokeRect(i * 64, j * 64, 64, 64); } });
  add(floorSheet(course, R3, plat, { tile: 8 }));
  const cobble = canvasTex(256, 256, (x) => { x.fillStyle = '#7a4f6a'; x.fillRect(0, 0, 256, 256); for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { x.fillStyle = ['#a56a7e', '#b0748a', '#99607a', '#ba8090'][Math.floor(hash(i, j) * 4)]; x.fillRect(i * 64 + (j % 2) * 32 + 3, j * 32 + 3, 58, 26); } });
  add(floorSheet(course, R4, cobble, { tile: 9 }));
  const tact = canvasTex(64, 64, (x) => { x.fillStyle = YEL; x.fillRect(0, 0, 64, 64); x.fillStyle = '#c99420'; for (const a of [16, 48]) for (const b of [16, 48]) { x.beginPath(); x.arc(a, b, 8, 0, 7); x.fill(); } });
  for (const [a, b] of [[-77, -75], [-61, -59]]) add(floorSheet(course, { x0: a, x1: b, z0: 171.6, z1: 208.4 }, tact, { tile: 1, lift: 0.06 }));
  add(skirt(course, '#8c6a80', 1.5, WHITE));

  // ---------------------------------------------------------------- parapets, rails, banks
  parts.push(...dressAll(ofKind(course, 'parapet'), (L, h, T) => [rbox(0, h * 0.45, 0, T * 0.8, h * 0.9, L, BRICK, 0.06), rbox(0, h - 0.1, 0, T * 1.25, 0.36, L + 0.1, '#f4dcc8', 0.12), rbox(0, 0.5, 0, T * 0.96, 0.4, L, '#9c4d40', 0.08), ...spread(L, 7, 0.6).map((z) => rbox(0, h * 0.5, z, T * 1.1, h * 1.02, 1, '#cf7a62', 0.1))]));
  parts.push(...dressAll(ofKind(course, 'handrail'), (L, h) => [rod(0, h, 0, 0.14, 0.14, L, YEL, Math.PI / 2), rod(0, h * 0.5, 0, 0.1, 0.1, L, YEL, Math.PI / 2), ...spread(L, 2, 0.2).map((z) => rod(0, h * 0.5, z, 0.1, 0.1, h, STEEL))]));
  for (const [kind, a, b] of [['bank', '#3f6fd0', '#fff4d8'], ['neon', '#2b2450', '#3a3070']]) parts.push(...dressAll(ofKind(course, kind), (L, h, T) => { const k = Math.max(2, Math.round(L / 2.2)); return [...Array.from({ length: k }, (_, i) => rbox(0, h * 0.5, -L / 2 + ((i + 0.5) * L) / k, T, h, L / k + 0.02, i % 2 ? a : b, 0.08)), rod(0, h + 0.1, 0, 0.32, 0.32, L, kind === 'neon' ? DARK : YEL, Math.PI / 2)]; }));
  lit.push(...dressAll(ofKind(course, 'neon'), (L, h, T) => [-1, 1].flatMap((s) => [rod(s * (T / 2 + 0.1), h * 0.75, 0, 0.13, 0.13, L * 0.9, PINK, Math.PI / 2), rod(s * (T / 2 + 0.1), h * 0.35, 0, 0.13, 0.13, L * 0.9, '#4af0ff', Math.PI / 2)])));
  // Bridges: planks on yellow scaffolding, and one bare girder.
  for (const b of course.bridges) {
    const alongZ = b.axis === 'z', L = Math.abs(b.b - b.a), w = alongZ ? b.x1 - b.x0 : b.z1 - b.z0, len = Math.hypot(L, b.y1 - b.y0), mid = (b.y0 + b.y1) / 2, X = (b.x0 + b.x1) / 2, Z = (b.z0 + b.z1) / 2, c = (b.a + b.b) / 2;
    const m = mat4(alongZ ? X : c, mid, alongZ ? c : Z).multiply(new THREE.Matrix4().makeRotationY(Math.atan2(alongZ ? 0 : b.b - b.a, alongZ ? b.b - b.a : 0))).multiply(new THREE.Matrix4().makeRotationX(-Math.atan2(b.y1 - b.y0, L)));
    const put = (g) => parts.push(g.applyMatrix4(m));
    if (b.girder) { for (const s of [-1, 1]) put(rbox(s * (w / 2 - 0.3), 0.05, 0, 0.6, 0.3, len, RED, 0.06)); put(rbox(0, -0.9, 0, 0.8, 1.6, len, RED, 0.06)); put(rbox(0, -1.7, 0, w * 0.8, 0.3, len, RED, 0.06)); for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) put(orb(s * (w / 2 - 0.3), 0.24, i * len * 0.2, 0.16, WHITE)); continue; }
    for (let i = 0; i < Math.round(len / 1.2); i++) put(rbox(0, -0.12, -len / 2 + (i + 0.5) * (len / Math.round(len / 1.2)), w, 0.34, 1.08, i % 2 ? '#c08a4e' : '#a8743c', 0.05));
    for (const s of [-1, 1]) { put(rbox(s * (w / 2 - 0.4), -0.7, 0, 0.5, 0.9, len, '#7a5230', 0.08)); for (let i = 0; i < 5; i++) put(rod(s * (w / 2 - 0.4), -2, (i - 2) * (len / 4.4), 0.12, 0.12, 3.4, YEL, i % 2 ? 0.8 : -0.8)); put(rod(s * (w / 2 - 0.4), -3.2, 0, 0.14, 0.14, len, YEL, Math.PI / 2)); }
  }

  // ---------------------------------------------------------------- rooftop clutter
  const fans = [];
  const fan = (x, y, z, r) => { const f = solid([0, 1, 2].map((i) => rbox(0, 0, 0, r * 1.9, 0.08, 0.42, DARK, 0.03, (i / 3) * Math.PI)), { shadow: false }); f.position.set(x, y, z); add(f); fans.push(f); };
  for (const a of course.acs) {
    const at = mat4(a.x, a.y, a.z, 0, a.yaw), put = (g) => parts.push(g.applyMatrix4(at));
    put(rbox(0, 1.45, 0, 3.6, 2.5, 3, '#d3d8e2', 0.22)); put(rbox(0, 0.15, 0, 3.2, 0.3, 2.6, DARK, 0.1)); put(rod(0, 2.8, 0, 1.28, 1.28, 0.3, '#59607a')); put(ringOf(0, 2.96, 0, 1.28, 0.1, WHITE, Math.PI / 2)); put(rbox(1, 1.5, -1.52, 0.9, 1.2, 0.1, '#ff9f5a', 0.04));
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) put(rbox(-0.3, 0.6 + i * 0.4, s * 1.52, 1.5, 0.16, 0.1, '#6a7084', 0.04));
    fan(a.x, a.y + 2.98, a.z, 1.15);
  }
  const T = course.waterTower;
  parts.push(rod(T.x, T.y + 1.9, T.z, 2.5, 2.75, 3.8, '#6a7084'), lathe([[3.3, 4.2], [3.5, 4.6], [3.5, 10], [3.3, 10.2], [4, 10.2], [0, 13.4]], (x, y, z) => (y > T.y + 10.4 ? '#d4463a' : Math.floor(Math.atan2(z - T.z, x - T.x) * 5.1) % 2 ? '#a8683c' : '#965a32'), T.x, T.y, T.z, 32), ...[5.4, 7.2, 9].map((y) => ringOf(T.x, T.y + y, T.z, 3.52, 0.12, DARK, Math.PI / 2)), orb(T.x, T.y + 13.6, T.z, 0.4, YEL));
  // The basketball court: hoops, floodlights, a scoreboard and a cage fence behind.
  for (const [x, s] of [[R1.x0 + 2.4, 1], [R1.x1 - 2.4, -1]]) { const y = Y.court, z = s > 0 ? 92.5 : 86; parts.push(rod(x - s * 1.2, y + 4, z, 0.35, 0.45, 8, DARK), rod(x, y + 7.6, z, 0.25, 0.25, 3, DARK, 0, Math.PI / 2), rbox(x + s * 1.2, y + 8.4, z, 0.3, 4, 6, WHITE, 0.1), rbox(x + s * 1.38, y + 7.8, z, 0.1, 1.6, 2.2, RED, 0.03), rbox(x + s * 1.42, y + 7.8, z, 0.1, 1.2, 1.8, WHITE, 0.03), ringOf(x + s * 2.9, y + 7, z, 1.3, 0.12, '#ff7a2e', Math.PI / 2)); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.28; parts.push(rod(x + s * 2.9 + Math.cos(a) * 1.1, y + 6.1, z + Math.sin(a) * 1.1, 0.04, 0.04, 1.8, WHITE, Math.sin(a) * -0.2, Math.cos(a) * 0.2)); } }
  const cage = canvasTex(64, 64, (x) => { x.clearRect(0, 0, 64, 64); x.strokeStyle = '#cfd6e6'; x.lineWidth = 3; for (const o of [-64, 0, 64]) { x.beginPath(); x.moveTo(o, 0); x.lineTo(o + 64, 64); x.moveTo(o + 64, 0); x.lineTo(o, 64); x.stroke(); } });
  const fence = (x1, z1, x2, z2, y, h) => { const L = Math.hypot(x2 - x1, z2 - z1), g = new THREE.PlaneGeometry(L, h), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * L, uv.getY(i) * h); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: cage, transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.position.set((x1 + x2) / 2, y + h / 2, (z1 + z2) / 2); m.rotation.y = -Math.atan2(z2 - z1, x2 - x1); add(m); for (let i = 0; i <= Math.round(L / 6); i++) { const k = i / Math.round(L / 6); parts.push(rod(x1 + (x2 - x1) * k, y + h / 2, z1 + (z2 - z1) * k, 0.13, 0.13, h, STEEL)); } parts.push(rod((x1 + x2) / 2, y + h, (z1 + z2) / 2, 0.12, 0.12, L, STEEL, x1 === x2 ? Math.PI / 2 : 0, x1 === x2 ? 0 : Math.PI / 2)); };
  fence(R1.x0, 112.6, R1.x1, 112.6, Y.court + 2, 7); fence(14.6, 73.4, 14.6, 112.6, Y.court + 2, 7);
  for (const [x, z] of [[-48, 114], [12, 114]]) { parts.push(rod(x, Y.court + 7, z, 0.3, 0.45, 18, DARK), rbox(x, Y.court + 16.4, z - 0.4, 5.4, 2.8, 0.8, DARK, 0.2)); for (let i = 0; i < 6; i++) lit.push(orb(x - 1.7 + (i % 3) * 1.7, Y.court + 15.7 + Math.floor(i / 3) * 1.4, z - 0.9, 0.55, '#fff6d8')); }
  const board = sign(14, 5, (x, w, h) => { x.fillStyle = '#16182a'; x.fillRect(0, 0, w, h); x.strokeStyle = YEL; x.lineWidth = 8; x.strokeRect(4, 4, w - 8, h - 8); x.textAlign = 'center'; x.fillStyle = '#ffffff'; x.font = `900 ${h * 0.2}px "Trebuchet MS", sans-serif`; x.fillText('CARTS', w * 0.25, h * 0.3); x.fillText('BALLS', w * 0.75, h * 0.3); x.fillStyle = '#ff7a4a'; x.font = `900 ${h * 0.44}px "Courier New", monospace`; x.fillText('21', w * 0.25, h * 0.76); x.fillText('18', w * 0.75, h * 0.76); });
  board.position.set(-18, Y.court + 11.6, 113.4); board.rotation.y = Math.PI; add(board); parts.push(rbox(-18, Y.court + 11.6, 113.9, 15, 6, 0.8, DARK, 0.2));

  // The parking deck: parked cars, lamp posts and a big P.
  const paintJobs = ['#4fb6e8', '#e8e2d4', '#59b06a', '#8a6fd0', '#ff8a5a'];
  course.parked.forEach((c) => parts.push(...car(paintJobs[c.i % 5]).map((g) => g.applyMatrix4(mat4(c.x, c.y, c.z, 0, c.yaw)))));
  for (const x of [-68, -90, -118]) { parts.push(rod(x, Y.deck + 5, 114.2, 0.25, 0.4, 11, DARK), rod(x, Y.deck + 10.4, 112.6, 0.18, 0.18, 3.6, DARK, Math.PI / 2)); lit.push(rbox(x, Y.deck + 10.2, 111, 1.4, 0.4, 2, '#fff2c0', 0.1)); }
  const pSign = sign(6, 6, (x, w, h) => { x.fillStyle = '#2f6fe0'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffffff'; x.font = `900 ${h * 0.85}px "Trebuchet MS", sans-serif`; x.textAlign = 'center'; x.fillText('P', w / 2, h * 0.8); }); pSign.position.set(-127, Y.deck + 9, 98); pSign.rotation.y = Math.PI / 2; add(pSign); parts.push(rbox(-127.5, Y.deck + 9, 98, 0.8, 7, 7, WHITE, 0.2), rod(-127.5, Y.deck + 2, 98, 0.5, 0.5, 9, DARK));

  // Toll lanes.
  const TL = course.toll;
  parts.push(...dressAll(ofKind(course, 'median'), (L, h, t) => [rbox(0, h * 0.4, 0, t, h * 0.8, L, WHITE, 0.25), ...spread(L, 3, 1).map((z) => rbox(0, h * 0.5, z, t * 1.06, h * 0.5, 1.3, RED, 0.1)), rod(0, h * 0.85, 0, 0.25, 0.25, L, YEL, Math.PI / 2)]));
  parts.push(rbox(TL.x, TL.y + 2.6, TL.z, 3.4, 5.6, 4.8, TEAL, 0.4), rbox(TL.x, TL.y + 3.6, TL.z, 3.55, 1.7, 3.8, '#2a3350', 0.15), rbox(TL.x, TL.y + 5.7, TL.z, 4.4, 0.6, 6, WHITE, 0.2), rbox(TL.x, TL.y + 9, TL.z + 1, 27, 1, 7, YEL, 0.35), rbox(TL.x, TL.y + 8.3, TL.z + 1, 26, 0.5, 6, DARK, 0.2), ...[-1, 1].map((s) => rod(TL.x + s * 13.6, TL.y - 2, TL.z + 1, 0.5, 0.6, 21, DARK)), rod(TL.x, TL.y + 7, TL.z, 0.4, 0.4, 3, DARK));
  for (const s of [-1, 1]) { const g = sign(8, 1.7, (x, w, h) => label(x, w, h, s > 0 ? 'EXACT CHANGE' : 'GOLF PASS', { bg: '#1b2a4a', fg: '#9dff9a', size: 0.62, edge: '#9dff9a' })); g.position.set(TL.x + s * 7, TL.y + 10.4, TL.z - 2.6); g.rotation.y = Math.PI; add(g); }

  // The railway: rails and sleepers across the gap, a viaduct either side, and the platform's canopy.
  const TR = course.train, ty = Y.station;
  for (let z = -40; z < 420; z += 2.4) { if (z > 72 && z < 114) continue; const on = z > 170.5 && z < 209.5; parts.push(rbox(TR.x, ty - (on ? 0.02 : 0.1), z, 8, 0.22, 0.9, '#6b4a3a', 0.05)); }
  for (const s of [-1, 1]) parts.push(rbox(TR.x + s * 2.4, ty + 0.12, 190, 0.35, 0.24, 460, '#c9ced9', 0.05), rbox(TR.x + s * 6.6, ty - 0.2, 40, 0.8, 1.6, 262, '#5a4f86', 0.1), rbox(TR.x + s * 6.6, ty - 0.2, 320, 0.8, 1.6, 220, '#5a4f86', 0.1));
  parts.push(rbox(TR.x, ty - 1, 40, 13.6, 1.5, 262, '#7a6a9a', 0.1), rbox(TR.x, ty - 1, 320, 13.6, 1.5, 220, '#7a6a9a', 0.1), rbox(TR.x, ty - 1.4, 190, 13.6, 1.4, 38, '#7a6a9a', 0.1));
  for (let z = -60; z < 420; z += 30) if (z < 60 || z > 125) parts.push(rbox(TR.x, (STREET + ty) / 2 - 1, z, 7, ty - STREET, 4, '#6b5a92', 0.4), rbox(TR.x, ty - 3, z, 13, 2.4, 5, '#7a6a9a', 0.6));
  for (const z of [72.4, 113.6]) { const g = new THREE.Mesh(new THREE.PlaneGeometry(11, 8.4), new THREE.MeshBasicMaterial({ color: '#0d0b18', side: THREE.DoubleSide })); g.position.set(TR.x, ty + 3.4, z + (z > 90 ? 0.3 : -0.3)); add(g); parts.push(rbox(TR.x, ty + 7.9, z, 13, 1.2, 1.4, WHITE, 0.2), rbox(TR.x - 6, ty + 3.4, z, 1.2, 9.4, 1.4, WHITE, 0.2), rbox(TR.x + 6, ty + 3.4, z, 1.2, 9.4, 1.4, WHITE, 0.2)); }
  for (const [x, w] of [[-86, 14], [-54, 8]]) for (const z of [177, 203]) parts.push(rod(x, ty + 4, z, 0.3, 0.35, 8, TEAL), rbox(x, ty + 8.2, z, w, 0.5, 8, TEAL, 0.2), rbox(x, ty + 8.6, z, w - 1, 0.4, 7, WHITE, 0.15));
  for (const z of [177, 203]) { const g = sign(6, 1.5, (c, w, h) => label(c, w, h, 'MIND THE BALL', { bg: '#1b2a4a', fg: '#ffffff', edge: YEL })); g.position.set(-85.5, ty + 7, z); g.rotation.y = -Math.PI / 2; add(g); }
  const lamps = []; for (const z of [172.6, 207.4]) for (const x of [-76, -60]) { parts.push(rod(x, ty + 2.5, z, 0.16, 0.2, 5, DARK), rbox(x, ty + 5.6, z, 1.4, 2.4, 0.8, DARK, 0.2)); const l = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshBasicMaterial({ color: RED })); l.position.set(x + (x < -70 ? -0.75 : 0.75), ty + 5.8, z); add(l); lamps.push(l); }

  // ---------------------------------------------------------------- the night market
  parts.push(...dressAll(ofKind(course, 'stall'), (L, h, t, d) => {
    const out = [rbox(0, 0.9, 0, t * 0.96, 1.8, L, '#9a6238', 0.12), rbox(0, 1.95, 0, t * 1.04, 0.3, L, '#d9a566', 0.1)], k = Math.max(1, Math.round(L / 6));
    for (let i = 0; i < k; i++) {
      const z = -L / 2 + ((i + 0.5) * L) / k, w = L / k - 0.4, c = [RED, TEAL, YEL, PINK, '#5b8cff'][(i + Math.round(Math.abs(d.x + d.z))) % 5];
      for (const a of [-1, 1]) for (const b of [-1, 1]) out.push(rod(a * t * 0.46, 3.2, z + b * w * 0.46, 0.11, 0.11, 5, WHITE));
      const s = Math.max(4, Math.round(w / 0.9)); for (let j = 0; j < s; j++) for (const a of [-1, 1]) { const zz = z - w / 2 + ((j + 0.5) * w) / s; out.push(rbox(a * 1.15, 6, zz, 2.6, 0.14, w / s, j % 2 ? WHITE : c, 0.04, 0, 0, -a * 0.38), rbox(a * 2.36, 5.35, zz, 0.12, 0.6, w / s, j % 2 ? WHITE : c, 0.05)); }
      const goods = ['#ff6a3a', '#7ad05a', '#ffd23f', '#e85ab8', '#b48cff']; for (const a of [-1, 1]) for (let j = 0; j < 9; j++) out.push(orb(a * (0.5 + (j % 3) * 0.32), 2.3 + (j > 5 ? 0.3 : 0), z - w * 0.36 + (j % 3) * 0.55 + Math.floor(j / 3) * w * 0.26, 0.3, goods[(i + Math.floor(j / 3) + (a > 0 ? 2 : 0)) % 5]));
    }
    return out;
  }));
  // Strings of paper lanterns over the lane.
  const lantern = (c) => merge([lathe([[0.3, -0.75], [0.75, -0.4], [0.85, 0], [0.75, 0.4], [0.3, 0.75]], c, 0, 0, 0, 12), rod(0, 0.85, 0, 0.32, 0.32, 0.2, DARK), rod(0, -0.85, 0, 0.32, 0.32, 0.2, DARK), rod(0, -1.2, 0, 0.05, 0.05, 0.6, YEL)]);
  const spots = [[], [], []];
  for (let r = 0; r < 7; r++) { const x = -55 + r * 12.5, z0 = 170.6, z1 = 209.4, y = ty + 13; parts.push(rod(x, ty + 6, z0, 0.2, 0.26, 14, DARK), rod(x, ty + 6, z1, 0.2, 0.26, 14, DARK)); const sag = (k) => y - Math.sin(k * Math.PI) * 2.6, pts = Array.from({ length: 13 }, (_, i) => new THREE.Vector3(x, sag(i / 12), z0 + ((z1 - z0) * i) / 12)); parts.push(soft(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.05, 4), DARK)); for (let i = 1; i < 8; i++) spots[(i + r) % 3].push([x, sag(i / 8) - 1, z0 + ((z1 - z0) * i) / 8]); }
  spots.forEach((list, i) => { const m = new THREE.InstancedMesh(lantern([RED, '#ffb83f', '#ff7ab8'][i]), new THREE.MeshBasicMaterial({ vertexColors: true }), list.length); list.forEach((p, k) => m.setMatrixAt(k, mat4(...p))); m.frustumCulled = false; add(m); });
  const neon = (text, c, w, x, y, z, ry) => { const g = sign(w, 3.4, (q, W2, H2) => { q.fillStyle = '#1b1740'; q.fillRect(0, 0, W2, H2); q.font = `900 ${H2 * 0.62}px "Trebuchet MS", sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.shadowColor = c; q.shadowBlur = 24; q.lineWidth = 7; q.strokeStyle = c; q.strokeText(text, W2 / 2, H2 * 0.54, W2 * 0.88); q.fillStyle = '#fff8e8'; q.fillText(text, W2 / 2, H2 * 0.54, W2 * 0.88); }); g.position.set(x, y, z); g.rotation.y = ry; add(g); parts.push(rbox(x - Math.sin(ry) * 0.45, y, z - Math.cos(ry) * 0.45, Math.abs(Math.cos(ry)) * (w + 0.8) + 0.5, 4.2, Math.abs(Math.sin(ry)) * (w + 0.8) + 0.5, DARK, 0.15)); for (const s of [-1, 1]) parts.push(rod(x + Math.cos(ry) * s * w * 0.38 - Math.sin(ry) * 0.5, y - 5, z - Math.sin(ry) * s * w * 0.38 - Math.cos(ry) * 0.5, 0.25, 0.3, 8, STEEL)); };
  neon('NIGHT MARKET', PINK, 19, -48, ty + 8, 210.6, Math.PI); neon('NOODLES', '#ffb83f', 12, -24, ty + 7, 210.6, Math.PI); neon('BOBA', '#4af0ff', 8, 6, ty + 7, 210.6, Math.PI); neon('GOLF CITY', '#ff3d8b', 24, 2, 9, 116, Math.PI); neon('RAMEN', RED, 10, -26, ty + 7, 169.4, 0); neon('ARCADE', '#9dff5a', 11, 8, ty + 7, 169.4, 0);
  // Two loudspeakers and a food cart fill the dead corner by the exit.
  parts.push(rbox(22, ty + 1.4, 205, 5, 2.4, 3, TEAL, 0.4), rod(20.4, ty + 0.7, 203.4, 0.7, 0.7, 0.3, DARK, Math.PI / 2), rod(23.6, ty + 0.7, 203.4, 0.7, 0.7, 0.3, DARK, Math.PI / 2), rod(22, ty + 4.4, 205, 0.1, 0.1, 4, WHITE), lathe([[3, 5.6], [0, 7.2]], (x, y, z) => (Math.floor(Math.atan2(z - 205, x - 22) * 2.6 + 20) % 2 ? RED : WHITE), 22, ty, 205, 16));

  // ---------------------------------------------------------------- the helipad
  const padTex = canvasTex(1024, 1024, (x) => {
    x.beginPath(); x.arc(512, 512, 505, 0, 7); x.clip(); x.fillStyle = '#4a5a78'; x.fillRect(0, 0, 1024, 1024); x.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) if ((i + j) % 2) x.fillRect(i * 64, j * 64, 64, 64);
    x.lineWidth = 26; x.strokeStyle = '#fff4d8'; x.beginPath(); x.arc(512, 512, 418, 0, 7); x.stroke(); x.lineWidth = 14; x.strokeStyle = YEL; x.beginPath(); x.arc(512, 512, 462, 0, 7); x.stroke();
    x.fillStyle = '#fff4d8'; for (const s of [-1, 1]) x.fillRect(512 + s * 150 - 32, 300, 64, 424); x.fillRect(400, 480, 224, 64);
  }, false);
  add(floorSheet(course, { x0: H.x - 23, x1: H.x + 23, z0: H.z - 23, z1: H.z + 23 }, padTex, { fit: true, cut: true }));
  const lights = []; for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, l = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), new THREE.MeshBasicMaterial({ color: RED })); l.position.set(H.x + Math.cos(a) * (H.r - 0.4), H.y + 2.5, H.z + Math.sin(a) * (H.r - 0.4)); add(l); lights.push(l); }
  parts.push(rod(84, H.y + 6, 206, 0.2, 0.3, 14, DARK));
  const sock = solid([lathe([[0.9, 0], [0.75, 1.4]], RED), lathe([[0.75, 1.4], [0.6, 2.8]], WHITE), lathe([[0.6, 2.8], [0.45, 4.2]], RED)], { mat: new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide }) }); sock.position.set(84, H.y + 12.6, 206); add(sock);

  // ---------------------------------------------------------------- the roof fan (a jump pad)
  const fanPads = course.pads.map((p) => {
    const g = new THREE.Group(); g.position.set(p.x, p.y, p.z);
    const turbine = solid(Array.from({ length: 6 }, (_, i) => rbox(p.r * 0.5, 0, 0, p.r * 0.9, 0.08, 0.95, i % 2 ? WHITE : '#ff8a3c', 0.03).applyMatrix4(mat4(0, 0, 0, 0.3, (i / 6) * Math.PI * 2))), { shadow: false }); turbine.position.y = 0.2;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(p.r, 32), new THREE.MeshBasicMaterial({ color: '#20243c' })); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.06;
    const wind = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 4), glow('#ffffff', 0.5), 22); wind.frustumCulled = false;
    const arrow = new THREE.Mesh(merge([paint(new THREE.ConeGeometry(1.1, 1.8, 4), '#ffffff', mat4(0, 0, 2, Math.PI / 2)), paint(new THREE.BoxGeometry(0.7, 0.3, 2.4), '#ffffff')]), new THREE.MeshBasicMaterial({ color: YEL })); arrow.rotation.y = Math.atan2(p.to.x - p.x, p.to.z - p.z);
    g.add(disc, turbine, solid([ringOf(0, 0.15, 0, p.r + 0.1, 0.24, YEL, Math.PI / 2), rod(0, 0.3, 0, 0.5, 0.5, 0.3, DARK), ...[0, 1, 2, 3].map((i) => rbox(0, 0.42, 0, p.r * 2, 0.08, 0.12, STEEL, 0.03, (i / 4) * Math.PI))]), wind, arrow); add(g);
    return { turbine, wind, arrow, p };
  });

  // ---------------------------------------------------------------- the crane over the last gap
  const C = course.crane, my = C.y + 1.6, mz = 224;
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) parts.push(rbox(C.x + dx * 1.3, (STREET + my + 8) / 2, mz + dz * 1.3, 0.4, my + 8 - STREET, 0.4, YEL, 0.06));
  for (let y = STREET; y < my + 6; y += 3) for (const s of [-1, 1]) parts.push(rod(C.x + s * 1.3, y + 1.5, mz, 0.1, 0.1, 4, YEL, (y / 3) % 2 ? 0.72 : -0.72), rod(C.x, y + 1.5, mz + s * 1.3, 0.1, 0.1, 4, YEL, 0, (y / 3) % 2 ? 0.72 : -0.72));
  const jz0 = C.z - 12, jz1 = mz + 18, jl = jz1 - jz0, jm = (jz0 + jz1) / 2;
  for (const s of [-1, 1]) parts.push(rbox(C.x + s * 0.9, my, jm, 0.35, 0.35, jl, YEL, 0.05)); parts.push(rbox(C.x, my + 2, jm, 0.35, 0.35, jl, YEL, 0.05));
  for (let z = jz0; z < jz1; z += 2.4) for (const s of [-1, 1]) parts.push(rod(C.x + s * 0.45, my + 1, z + 1.2, 0.09, 0.09, 2.7, YEL, Math.round(z / 2.4) % 2 ? 0.7 : -0.7, s * 0.4));
  parts.push(rbox(C.x, my - 1.4, jz1 - 3, 4, 3.6, 5, STEEL, 0.4), rbox(C.x + 2.6, my - 2, mz - 1, 3, 3.4, 3.4, '#ff8a3c', 0.5), rbox(C.x + 2.8, my - 1.7, mz - 2.3, 2.4, 1.8, 1, '#9fe8ff', 0.2), rbox(C.x, my - 0.4, C.z, 2.6, 0.8, 2.6, DARK, 0.2), rod(C.x, my + 7, mz, 0.2, 1, 6, YEL), pipe([[C.x, my + 9.6, mz], [C.x, my + 2, jz0 + 4]], 0.08, DARK)[0], pipe([[C.x, my + 9.6, mz], [C.x, my + 2, jz1 - 4]], 0.08, DARK)[0]);

  // ---------------------------------------------------------------- everything that moves
  const posed = course.movers.map((m, idx) => {
    const g = new THREE.Group(), p = [];
    if (m.part === 'defender') {
      const c = idx ? '#5b8cff' : RED, skin = ['#8a5a3c', '#e0a878'][idx % 2];
      p.push(rbox(0, -1.85, 0, 1.5, 0.3, 4, DARK, 0.1), rbox(0, 0.3, 0, 1.2, 1.9, 2.1, c, 0.4), rbox(0, -0.85, 0, 1.25, 0.8, 2, WHITE, 0.25), orb(0, 2.1, 0, 0.78, skin), soft(new THREE.TorusGeometry(0.76, 0.13, 6, 16), c, mat4(0, 2.35, 0, Math.PI / 2)), orb(0.55, 2.2, 0.28, 0.12, DARK), orb(0.55, 2.2, -0.28, 0.12, DARK), orb(-0.55, 2.2, 0.28, 0.12, DARK), orb(-0.55, 2.2, -0.28, 0.12, DARK));
      for (const s of [-1, 1]) p.push(rod(0, 1.6, s * 1.5, 0.24, 0.28, 2, skin, s * 0.55), orb(0, 2.5, s * 2.02, 0.38, skin), rod(0, -1.4, s * 0.55, 0.28, 0.24, 0.9, skin), rbox(0.1, -1.6, s * 0.55, 0.95, 0.4, 0.6, WHITE, 0.15));
      parts.push(rbox(m.x, m.y - 1.94, m.z + m.slide.z / 2, 0.5, 0.12, m.slide.z + 4, DARK, 0.04));
    } else if (m.part === 'car') p.push(...car([YEL, RED, '#35c2b0'][idx % 3], idx % 3 === 2).map((q) => q.applyMatrix4(mat4(0, -1.5, 0))));
    else if (m.part === 'bar') {
      for (let i = 0; i < 8; i++) p.push(rbox(m.side * (i + 0.5) * (m.len / 8), 0, 0, m.len / 8 + 0.02, 0.8, 0.5, i % 2 ? WHITE : RED, 0.08));
      p.push(rod(0, 0, 0, 0.7, 0.8, 2, DARK), orb(m.side * m.len, 0, 0, 0.5, YEL));
    } else if (m.part === 'train') {
      const N = 3, L = (m.half * 2) / N;
      for (let i = 0; i < N; i++) {
        const z = -m.half + (i + 0.5) * L, c = '#e8ecf4';
        p.push(rbox(0, 0.2, z, 7.2, 5.4, L - 0.7, c, 0.9), rbox(0, -1.3, z, 7.35, 0.8, L - 0.7, RED, 0.2), rbox(0, 1.2, z, 7.32, 1.9, L - 2.4, '#2a3350', 0.2), rbox(0, 3, z, 5.4, 0.6, L - 3, STEEL, 0.25), rbox(0, -2.8, z, 5, 0.8, L - 2, DARK, 0.2));
        for (let k = -1; k <= 1; k++) p.push(rbox(0, 0.1, z + k * L * 0.3, 7.44, 4, 1.7, '#c9d0de', 0.15), rbox(0, 1, z + k * L * 0.3, 7.5, 1.8, 1.1, '#ffe9a8', 0.1));
        for (const k of [-1, 1]) for (const s of [-1, 1]) p.push(rod(s * 2.4, -2.75, z + k * L * 0.32, 0.6, 0.6, 0.4, STEEL, 0, Math.PI / 2));
      }
      for (const s of [-1, 1]) { p.push(rbox(0, 1.2, s * (m.half - 0.25), 5.4, 2, 0.4, '#2a3350', 0.15), orb(-2, -1.6, s * (m.half - 0.2), 0.5, '#fff6c8'), orb(2, -1.6, s * (m.half - 0.2), 0.5, '#fff6c8')); const d = sign(3.4, 0.9, (x, w, h) => label(x, w, h, 'G GOLF', { bg: '#101525', fg: '#ffb83f' })); d.position.set(0, 2.55, s * (m.half - 0.02)); d.rotation.y = s > 0 ? 0 : Math.PI; g.add(d); }
    } else p.push(orb(0, -m.len, 0, m.r, '#3a3d52'), rod(0, -m.len + m.r, 0, 0.6, 0.8, 0.8, STEEL), ringOf(0, -m.len, 0, m.r + 0.02, 0.16, YEL, Math.PI / 2), rod(0, -m.len / 2, 0, 0.14, 0.14, m.len - m.r, DARK));
    const b = solid(p); addOutline(b, 0.05); g.add(b); add(g);
    return { g, m };
  });
  add(solid(parts), solid(lit, { shadow: false, mat: new THREE.MeshBasicMaterial({ vertexColors: true }) }));

  // Traffic: head and tail lights streaming along the streets of the grid.
  const NC = 180, cars = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 1.2, 3.8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), NC), cc = new THREE.Color();
  for (let i = 0; i < NC; i++) cars.setColorAt(i, cc.set(i % 2 ? '#fff2c0' : '#ff5a4a'));
  cars.frustumCulled = false; add(cars);
  const heli = helicopter(); add(heli);
  const train = course.movers.find((m) => m.part === 'train');
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
  return {
    group,
    update(time, tick) {
      for (const { g, m } of posed) poseMover(g, m, tick ?? time * 60);
      const tz = posed.find((k) => k.m === train).g.position.z, near = Math.abs(tz - train.z - train.slide.z / 2) < 95;
      lamps.forEach((l, i) => l.material.color.set(near && (Math.floor(time * 4) + i) % 2 ? '#ff3b30' : near ? '#5a2030' : '#4aff8a'));
      for (const f of fans) f.rotation.y = time * 7;
      for (const f of fanPads) {
        f.turbine.rotation.y = time * 14; f.arrow.position.y = 5.2 + Math.sin(time * 4) * 0.4;
        for (let i = 0; i < 22; i++) { const k = (hash(i) + time * 1.3) % 1, a = hash(i, 2) * 6.28, r = hash(i, 3) * f.p.r * 0.9; f.wind.setMatrixAt(i, M.makeTranslation(Math.cos(a) * r, 1 + k * 10, Math.sin(a) * r)); }
        f.wind.instanceMatrix.needsUpdate = true;
      }
      sock.rotation.set(0, Math.sin(time * 0.6) * 0.4, -1.3 + Math.sin(time * 3) * 0.08);
      for (let i = 0; i < NC; i++) {
        const dir = i % 2 ? 1 : -1, along = ((hash(i, 1) + dir * time * (0.018 + hash(i, 2) * 0.014)) % 1 + 1) % 1 * 740 - 370, lane = (Math.floor(hash(i, 3) * 16) - 8 + 0.5) * 44 + dir * 2.6, alongX = i % 4 < 2;
        v.set(-22 + (alongX ? along : lane), STREET + 1, 50 + (alongX ? lane : along));
        cars.setMatrixAt(i, M.compose(v, q.setFromAxisAngle(up, alongX ? Math.PI / 2 : 0), one));
      }
      cars.instanceMatrix.needsUpdate = true;
      const a = time * 0.22;
      heli.position.set(H.x + 26 + Math.cos(a) * 40, H.y + 34 + Math.sin(time * 0.9) * 1.5, H.z + Math.sin(a) * 34); heli.rotation.set(0.12, -a, 0);
      heli.userData.rotor.rotation.y = time * 22; heli.userData.tail.rotation.x = time * 25;
      lights.forEach((l, i) => l.material.color.set((Math.floor(time * 6) + i) % 4 ? '#7a2a34' : '#ff6a5a'));
    },
  };
}
