// Robot Factory scenery: raised steel lanes over a busy factory hall. The painted pipes that carry balls, assembly robots
// welding beside the belts, the great gear, blast doors, a ladle pouring into the vat, rollers, rubber pegs and the
// goalkeeper. Colliders live in shared/courses/factory.js; this only draws them.
import * as THREE from 'three';
import { vcolMat, merge, mat4, addOutline } from '../toon.js';
import { ofKind, box, solid, poseMover, beltMesh, hash, glow } from '../decor-kit.js';
import { rbox, orb, rod, ringOf, lathe, extrude, shapeOf, gear, pipe, dressAll, spread, skirt, canvasTex, floorSheet, sign, label, copies } from '../scifi-kit.js';

const YEL = '#ffc531', INK = '#262b3a', ORANGE = '#ff7a2e', STEEL = '#9aa6ba', DARK = '#414b61', WHITE = '#eef2f8', RED = '#e5483a', CYAN = '#7ff6ff', GROUND = -10;
const stripes = (w = 1.1) => (x, y, z) => (Math.floor((x + z + y) / w + 1000) % 2 ? YEL : INK);

/** A friendly rounded robot, feet at the origin, facing +z. Arms are separate so they can wave. */
function robot(color, face = CYAN) {
  const p = [];
  for (const s of [-1, 1]) {
    p.push(rbox(s * 0.95, 0.38, 0.3, 1.3, 0.76, 2.1, INK, 0.3), rod(s * 0.95, 1.5, 0, 0.36, 0.42, 1.6, STEEL), ringOf(s * 0.95, 1.2, 0, 0.42, 0.1, INK, Math.PI / 2), ringOf(s * 0.95, 1.6, 0, 0.42, 0.1, INK, Math.PI / 2));
    p.push(rod(s * 1.62, 7.35, 0, 0.42, 0.42, 0.5, STEEL, 0, Math.PI / 2), rod(s * 1.9, 7.35, 0, 0.2, 0.2, 0.3, RED, 0, Math.PI / 2), orb(s * 1.95, 5.1, 0, 0.62, STEEL));
  }
  p.push(rbox(0, 2.6, 0, 2.6, 0.9, 1.9, STEEL, 0.3), rbox(0, 4.4, 0, 3.7, 3, 2.6, color, 0.55), rbox(0, 4.55, 1.28, 2.4, 1.7, 0.16, WHITE, 0.1), rbox(0, 4.95, 1.38, 1.9, 0.6, 0.12, INK, 0.05));
  ['#ff4b3e', YEL, '#5bf08a'].forEach((c, i) => p.push(orb(-0.62 + i * 0.62, 4.1, 1.38, 0.18, c)));
  p.push(rod(0, 6.1, 0, 0.45, 0.55, 0.6, STEEL), rbox(0, 7.35, 0, 3, 2.1, 2.3, color, 0.6), rbox(0, 7.4, 1.12, 2.4, 1.25, 0.2, INK, 0.1));
  for (const s of [-1, 1]) p.push(orb(s * 0.56, 7.5, 1.22, 0.34, face, 1, 0.4), orb(s * 0.56 + 0.1, 7.6, 1.36, 0.1, '#ffffff'));
  p.push(rbox(0, 6.98, 1.24, 0.9, 0.14, 0.06, face, 0.03), rod(0, 8.8, 0, 0.07, 0.1, 0.9, STEEL), orb(0, 9.35, 0, 0.26, RED));
  return p;
}
const robotArm = (color) => solid([orb(0, 0, 0, 0.55, STEEL), rbox(0, -1.2, 0, 0.75, 1.7, 0.75, color, 0.25), orb(0, -2.25, 0, 0.44, STEEL), rbox(0, -3, 0, 0.6, 1.2, 0.6, WHITE, 0.2), rbox(-0.25, -3.9, 0, 0.2, 0.8, 0.5, INK, 0.08), rbox(0.25, -3.9, 0, 0.2, 0.8, 0.5, INK, 0.08)]);

/** An articulated assembly arm. Returns the group and its joints. */
function assembler(color) {
  const g = new THREE.Group(), turn = new THREE.Group(), upper = new THREE.Group(), fore = new THREE.Group(), wrist = new THREE.Group();
  g.add(solid([lathe([[2.4, 0], [2.4, 0.6], [1.9, 0.9], [1.7, 2], [1.5, 2.2], [0, 2.2]], DARK), ringOf(0, 0.7, 0, 2.25, 0.12, YEL, Math.PI / 2)]));
  turn.add(solid([rod(0, 2.6, 0, 1.4, 1.5, 0.8, color), rbox(0, 3.7, 0, 1.5, 2, 1.7, color, 0.3), rod(0, 4.3, 0, 0.9, 0.9, 2.2, STEEL, 0, Math.PI / 2)]));
  upper.position.y = 4.3; upper.add(solid([rbox(0, 2.5, 0, 1.1, 5.2, 1.3, color, 0.35), rbox(0.62, 2.5, 0, 0.16, 3.6, 0.7, INK, 0.05), rod(0.9, 2.2, 0.5, 0.12, 0.12, 4, INK), rod(0, 5.2, 0, 0.75, 0.75, 1.8, STEEL, 0, Math.PI / 2)]));
  fore.position.y = 5.2; fore.add(solid([rbox(0, 0.2, 1.9, 0.95, 1.1, 4, color, 0.3), rod(0, 0.2, 4.2, 0.42, 0.5, 1, STEEL, Math.PI / 2)]));
  wrist.position.set(0, 0.2, 4.7); wrist.add(solid([orb(0, 0, 0, 0.5, STEEL), rod(0, -0.9, 0, 0.16, 0.3, 1.4, INK), rod(0, -1.7, 0, 0.06, 0.16, 0.5, ORANGE)]));
  const spark = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), glow('#bff8ff', 0.8)); spark.position.y = -2.1; wrist.add(spark);
  g.add(turn); turn.add(upper); upper.add(fore); fore.add(wrist);
  return { g, turn, upper, fore, wrist, spark };
}

const plate = () => canvasTex(256, 256, (x, w) => {
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, w);
  x.fillStyle = 'rgba(30,45,80,0.16)';
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.save(); x.translate(i * 32 + 16, j * 32 + 16); x.rotate((i + j) % 2 ? 0.78 : -0.78); x.fillRect(-10, -2.5, 20, 5); x.restore(); }
  x.strokeStyle = 'rgba(20,30,60,0.35)'; x.lineWidth = 4; x.strokeRect(0, 0, w, w);
  x.fillStyle = 'rgba(20,30,60,0.4)'; for (const a of [14, w - 14]) for (const b of [14, w - 14]) { x.beginPath(); x.arc(a, b, 5, 0, 7); x.fill(); }
});

export default function build(course) {
  const group = new THREE.Group(), mat = vcolMat(), Y = course.heightAt, parts = [], lit = [], A = course.areas;
  const add = (...o) => group.add(...o);
  // ---------------------------------------------------------------- floors
  const tread = plate();
  const lay = (r, color, tile = 8) => { const m = floorSheet(course, r, tread, { tile }); m.material.color.set(color); add(m); };
  lay({ x0: -12.2, x1: 12.2, z0: 8, z1: 70.6 }, '#48a9ba'); lay({ x0: -12.2, x1: 70.2, z0: 71.4, z1: 96.6 }, '#48a9ba');
  lay({ x0: 45.8, x1: 70.2, z0: 97, z1: 191 }, '#6a8fd0'); lay({ x0: 45.8, x1: 140.2, z0: 191, z1: 216.2 }, '#6a8fd0');
  // Hazard paint on the floor by the machines.
  const haz = canvasTex(64, 64, (x) => { x.fillStyle = YEL; x.fillRect(0, 0, 64, 64); x.fillStyle = INK; for (const o of [-64, 0, 64]) { x.beginPath(); x.moveTo(o, 64); x.lineTo(o + 32, 64); x.lineTo(o + 96, 0); x.lineTo(o + 64, 0); x.fill(); } });
  for (const r of [[-12, 12, 23.4, 24.2], [-12, 12, 42.4, 43.2], [-12, 12, 61.6, 62.4], [79.6, 80.4, 191.6, 216.4], [105.6, 106.4, 191.6, 216.4], [57, 58, 162.6, 175.4]]) add(floorSheet(course, { x0: r[0], x1: r[1], z0: r[2], z1: r[3] }, haz, { tile: 2, lift: 0.07, holes: false }));
  // Roller bed under the peg board.
  const R = course.rollers, roll = canvasTex(32, 128, (x) => { const g = x.createLinearGradient(0, 0, 0, 128); [['#6b4a26', 0], ['#e0a14e', 0.2], ['#f7c878', 0.42], ['#c9853a', 0.75], ['#5a3d20', 1]].forEach(([c, k]) => g.addColorStop(k, c)); x.fillStyle = g; x.fillRect(0, 0, 32, 128); });
  const rollers = floorSheet(course, { ...R, x0: 115.9, x1: 140.1 }, roll, { tile: 1.4 }); add(rollers);
  add(skirt(course, '#5d6a86', 2.2, YEL));

  // ---------------------------------------------------------------- walls
  parts.push(...dressAll(ofKind(course, 'wall'), (L, H, T) => [
    rbox(0, H * 0.45, 0, T * 0.72, H * 0.9, L, '#4a587a', 0.08), rbox(0, 0.55, 0, T, 0.5, L, DARK, 0.1), rbox(0, H - 0.12, 0, T * 1.2, 0.42, L + 0.1, YEL, 0.16),
    ...spread(L, 5, 0.6).map((z) => rbox(0, H * 0.48, z, T * 1.12, H * 0.92, 0.62, '#6d7ea6', 0.12)),
  ]));
  parts.push(...dressAll(ofKind(course, 'bank'), (L, H, T) => {
    const n = Math.max(2, Math.round(L / 2.2));
    return [...Array.from({ length: n }, (_, i) => rbox(0, H * 0.5, -L / 2 + ((i + 0.5) * L) / n, T, H, L / n + 0.02, i % 2 ? '#ffffff' : RED, 0.08)), rod(0, H + 0.1, 0, 0.34, 0.34, L, INK, Math.PI / 2), ...spread(L, 6, 0.4).map((z) => orb(0, H + 0.2, z, 0.5, YEL))];
  }));
  parts.push(...dressAll(ofKind(course, 'divider'), (L, H, T) => [rbox(0, H * 0.4, 0, T * 0.6, H * 0.8, L, DARK, 0.1), rod(0, H - 0.25, 0, 0.42, 0.42, L, ORANGE, Math.PI / 2), orb(0, H - 0.25, -L / 2, 0.42, ORANGE), orb(0, H - 0.25, L / 2, 0.42, ORANGE), ...spread(L, 4, 0.6).map((z) => rbox(0, H * 0.45, z, T, H * 0.9, 0.5, STEEL, 0.1))]));
  parts.push(...dressAll(ofKind(course, 'kerb'), (L, H, T) => [rbox(0, H * 0.5, 0, T, H, L, ORANGE, 0.2)]));
  parts.push(...dressAll([...ofKind(course, 'slot')], (L, H, T) => [rbox(0, H * 0.45, 0, T, H * 0.9, L, '#a5d84a', 0.2), rod(0, H - 0.1, 0, 0.42, 0.42, L, INK, Math.PI / 2)]));
  parts.push(...dressAll([...ofKind(course, 'slotend')], (L, H, T) => [rbox(0, H * 0.5, 0, T, H, L, '#5d7a3a', 0.15), rbox(0, H, 0, T * 1.3, 0.5, L, '#a5d84a', 0.2)]));

  // The sorting wall: a machine with three lit mouths, dials and warning lamps.
  const S = course.sorting;
  for (const d of ofKind(course, 'sorter')) parts.push(rbox(d.x, d.y + 0.2, d.z, d.hz * 2, d.hy * 2 + 0.4, 2, '#4a587a', 0.25));
  parts.push(rbox(0, 6.4, 71, 26.4, 2.4, 3, '#33405f', 0.4), rbox(0, 7.7, 71, 26.8, 0.4, 3.4, YEL, 0.15));
  for (const x of [-12, -5.75, -2.75, 2.75, 5.75, 12]) parts.push(rod(x, 7.9, 69.6, 0.3, 0.4, 0.6, DARK), orb(x, 8.4, 69.6, 0.4, RED));
  for (const x of [-4.25, 4.25]) for (const y of [5.4]) parts.push(rbox(x, y, 69.4, 3, 0.7, 0.3, INK, 0.1));
  const label1 = sign(7, 1.5, (x, w, h) => label(x, w, h, 'WHICH PIPE?', { edge: ORANGE })); label1.rotation.y = Math.PI; label1.position.set(0, 6.45, 69.44); add(label1);
  const swirl = [];
  course.portals.forEach((p, i) => {
    const y0 = p.y + p.r + 0.1, back = p.yaw ? -1 : 1, z = p.z + back * 1.0, hot = new THREE.Color(p.color);
    parts.push(ringOf(p.x, y0 - 0.4, z - back * 0.35, p.r > 3 ? 2.9 : p.r, 0.42, p.color), ringOf(p.x, y0 - 0.4, z - back * 0.1, (p.r > 3 ? 2.9 : p.r) + 0.35, 0.3, INK));
    const hole = new THREE.Mesh(new THREE.CircleGeometry(p.r > 3 ? 2.8 : p.r - 0.05, 32), new THREE.MeshBasicMaterial({ color: '#0b0e16', side: THREE.DoubleSide })); hole.position.set(p.x, y0 - 0.4, z - back * 0.28); add(hole);
    for (let k = 0; k < 3; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 28), glow(hot, 0.8)); r.position.set(p.x, y0 - 0.4, z - back * 0.42); add(r); swirl.push({ r, k: k / 3 + i * 0.2, R: p.r > 3 ? 2.7 : p.r - 0.2 }); }
    // The run of pipe, from the top of the wall to the nozzle, with rings so it reads from the tee.
    const o = p.over, t = p.to, f = [Math.sin(t.yaw), Math.cos(t.yaw)], sy = i < 3 ? 7.4 : 4.2, pr = 1.5;
    const top = i < 3 ? [[p.x, sy, 71], [p.x, o, 71], [p.x, o, i === 2 ? 118 : t.z], ...(i === 2 ? [[t.x, o, 118], [t.x, o, t.z - 3]] : [])] : [[p.x, sy, p.z - 2], [p.x, o, p.z - 2], [p.x + (p.x < 128 ? -5.5 : 5.5), o, p.z - 2], [p.x + (p.x < 128 ? -5.5 : 5.5), o + 4, t.z]];
    const ex = t.x - f[0] * 0.5, ez = t.z - f[1] * 0.5, ny = t.y + 2.2;
    const run = [...top, [ex - f[0] * 3.4, o + (i > 2 ? 4 : 0), ez - f[1] * 3.4 + (i === 2 ? 0 : 0)], [ex - f[0] * 3.4, ny, ez - f[1] * 3.4], [ex + f[0] * 0.8, ny, ez + f[1] * 0.8]].filter((q, n, l) => !n || Math.hypot(q[0] - l[n - 1][0], q[1] - l[n - 1][1], q[2] - l[n - 1][2]) > 0.5);
    parts.push(...pipe(run, pr, p.color, { bend: 3, flange: STEEL, n: 16 }));
    const nz = lathe([[pr, 0], [pr, 0.5], [2.3, 1.6], [2.45, 1.6], [2.45, 2.1], [2.1, 2.1], [1.9, 1.2]], p.color); nz.applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI / 2)).applyMatrix4(mat4(ex + f[0] * 0.4, ny, ez + f[1] * 0.4, 0, t.yaw)); parts.push(nz);
    const dark = new THREE.Mesh(new THREE.CircleGeometry(2.05, 28), new THREE.MeshBasicMaterial({ color: '#0b0e16' })); dark.position.set(ex + f[0] * 1.9, ny, ez + f[1] * 1.9); dark.rotation.y = t.yaw; add(dark);
  });
  // Stands for the long pipe runs.
  for (const [x, z, h] of [[-15.5, 84, 17], [-15.5, 112, 17], [20, 118, 17], [40, 118, 17], [8.5, 99, 13], [34, 99, 13]]) parts.push(rbox(x, (GROUND + h) / 2, z, 0.9, h - GROUND, 0.9, DARK, 0.15), rbox(x, h - 1.8, z, 4.4, 0.5, 1.4, YEL, 0.15));

  // Drums, pegs.
  const drumGeo = (r) => merge([rod(0, 1.5, 0, r, r, 3, RED, 0, 0, 22), ...[0.1, 1, 2, 2.9].map((y) => ringOf(0, y, 0, r, 0.11, '#b33227', Math.PI / 2)), rod(0, 3.02, 0, r * 0.85, r * 0.85, 0.1, '#7a211b'), rod(r * 0.4, 3.1, 0, 0.2, 0.2, 0.15, STEEL), ...[0, 2.1, 4.2].map((a) => rbox(Math.cos(a) * r, 1.5, Math.sin(a) * r, 0.12, 1.1, 1.1, YEL, 0.05, -a, 0.78))]);
  course.drums.forEach((d) => add(copies(drumGeo(d.r), [{ x: d.x, y: 0, z: d.z, yaw: d.x }], mat)));
  const r0 = course.pegs[0].r;
  add(copies(merge([lathe([[r0 * 1.15, 0], [r0 * 1.15, 0.3], [r0 * 0.75, 0.6], [r0 * 0.75, 1], [r0 * 1.05, 1.3], [r0 * 1.05, 2.3], [r0 * 0.7, 2.6], [0, 2.6]], (x, y) => (y > 1.25 && y < 2.32 ? RED : INK)), rod(0, 2.8, 0, r0 * 0.6, r0 * 0.7, 0.5, WHITE), orb(0, 3.1, 0, r0 * 0.45, YEL)]), course.pegs, mat));

  // Piston housings: riveted blue presses with a gauge and a flywheel.
  const wheels = [];
  for (const d of ofKind(course, 'housing')) {
    const s = Math.sign(d.x), f = -s;
    parts.push(rbox(d.x, d.y + 0.6, d.z, d.hx * 2, d.hy * 2 + 1.2, d.hz * 2, '#3f6fd0', 0.5), rbox(d.x + f * 5.4, 2.4, d.z, 1.6, 5, 6.6, '#2f55a5', 0.3), rbox(d.x, 6.6, d.z, 9, 0.8, 5, INK, 0.25), rbox(d.x, d.y - 6, d.z, 9, 10, 5, DARK, 0.3));
    for (const k of [-3, 0, 3]) parts.push(rod(d.x + k, 8, d.z - 1.2, 0.55, 0.6, 2.4, STEEL), orb(d.x + k, 9.2, d.z - 1.2, 0.55, STEEL));
    parts.push(rod(d.x - f * 1, 4, d.z - 3.05, 1, 1, 0.3, WHITE, Math.PI / 2), rbox(d.x - f * 1, 4.25, d.z - 3.25, 0.12, 0.7, 0.05, RED, 0.02, 0, 0, 0.6), ringOf(d.x - f * 1, 4, d.z - 3.2, 1, 0.13, INK));
    for (let k = 0; k < 5; k++) for (const y of [0.6, 5.4]) parts.push(orb(d.x + f * 6.25, y, d.z - 2.6 + k * 1.3, 0.16, STEEL));
    const w = new THREE.Mesh(gear(1.7, 0.45, 14, 0.7, YEL, 4), mat); w.position.set(d.x + s * 3.6, 3.4, d.z - 3.4); add(w); wheels.push({ w, v: s * 1.6 });
  }

  // ---------------------------------------------------------------- moving machines
  const posed = course.movers.map((m) => {
    const g = new THREE.Group(), p = [], extra = {};
    if (m.part === 'piston') {
      const f = -m.side;
      p.push(rod(0, 0, 0, 0.8, 0.8, 11, '#e6edf6', 0, Math.PI / 2, 24), rbox(f * 5, 0, 0, 1.2, 2.8, 3.8, RED, 0.25), rbox(f * 4.15, 0, 0, 0.7, 3, 4, INK, 0.2), rbox(f * 5.58, 0, 0, 0.12, 1.8, 2.8, '#ffb0a0', 0.05), rod(f * 3.4, 0, 0, 1.1, 1.1, 0.9, STEEL, 0, Math.PI / 2));
      for (const s of [-1, 1]) p.push(rod(-f * 0.5, 0.85 * s, 1.35 * s, 0.24, 0.24, 9, STEEL, 0, Math.PI / 2), rod(f * 3.8, 0.85 * s, 1.35 * s, 0.4, 0.4, 0.5, YEL, 0, Math.PI / 2));
    } else if (m.part === 'gear') {
      p.push(gear(6.2, 1.7, 8, 2.1, ORANGE, 6).applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI / 2)), rod(0, 1.15, 0, 2.6, 2.8, 0.6, DARK), rod(0, 1.7, 0, 1.6, 1.8, 0.9, STEEL), orb(0, 2.3, 0, 0.9, RED, 0.7), ringOf(0, 1.08, 0, 5.7, 0.16, YEL, Math.PI / 2));
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; p.push(rod(Math.cos(a) * 2.1, 1.55, Math.sin(a) * 2.1, 0.25, 0.25, 0.3, WHITE, 0, 0, 6), rbox(Math.cos(a) * 3.9, 1.08, Math.sin(a) * 3.9, 2, 0.1, 0.3, '#c95a1c', 0.04, -a)); }
    } else if (m.part === 'door') {
      for (const b of m.boxes) {
        const L = b.hz * 2, H = m.h, s = Math.sign(b.z);
        p.push(rbox(0, 0, b.z, 0.9, H, L, '#5a6884', 0.1), rbox(0, H * 0.38, b.z, 1.05, 0.5, L, STEEL, 0.1), rbox(0, -H * 0.4, b.z, 1.05, 0.5, L, STEEL, 0.1), rbox(0, 0, -s * -(m.gap / 2 + 0.5) * 1, 1.15, H + 0.1, 1, YEL, 0.1));
        for (let k = 0; k < 5; k++) p.push(box(0, -H / 2 + 0.45 + k * 0.88, s * (m.gap / 2 + 0.5), 1.18, 0.44, 1.02, INK));
        for (const z of spread(L, 4, 2.4)) p.push(rbox(0, 0.2, b.z + z, 1.1, 1.5, 0.3, DARK, 0.1));
      }
    } else if (m.part === 'sorter') {
      p.push(rbox(0, -1.7, 0, 4.4, 0.9, 2.4, INK, 0.4), rbox(0, -0.1, 0.1, 4.2, 2.6, 1.5, '#58c04a', 0.45), rbox(0, 1.75, 0, 2.6, 1.5, 1.7, WHITE, 0.4), rbox(0, 1.8, -0.86, 2, 0.8, 0.12, INK, 0.06), rod(0, 2.8, 0, 0.07, 0.07, 0.8, STEEL), orb(0, 3.3, 0, 0.25, RED));
      for (const s of [-1, 1]) p.push(orb(s * 0.5, 1.8, -0.9, 0.26, YEL, 1, 0.4), orb(s * 2.3, 0.6, 0, 0.45, STEEL), rbox(s * 2.75, -0.1, -0.35, 0.35, 2.4, 2, YEL, 0.15), rod(s * 1.4, -1.8, 0, 0.55, 0.55, 2.6, STEEL, Math.PI / 2));
      p.push(extrude(shapeOf([[-0.8, 0], [0, 0.7], [0.8, 0], [0.8, -0.5], [0, 0.2], [-0.8, -0.5]]), 0.2, WHITE, mat4(0, -0.1, -0.72)));
    } else {
      p.push(rbox(0, -1.75, 0, 4, 0.8, 2.2, INK, 0.35), rbox(0, -0.2, 0, 3.4, 2.3, 1.7, '#3f9ff0', 0.5), rbox(0, 1.5, 0, 2.5, 1.5, 1.7, WHITE, 0.45), rbox(0, 1.5, 0.86, 2, 0.8, 0.12, INK, 0.06), rbox(0, 2.25, 0, 2.7, 0.35, 1.9, RED, 0.15), rbox(0, 2.15, 1.2, 1.8, 0.16, 0.9, RED, 0.07));
      for (const s of [-1, 1]) p.push(orb(s * 0.5, 1.55, 0.9, 0.25, YEL, 1, 0.4), orb(s * 1.85, 0.4, 0, 0.42, STEEL), rbox(s * 2.4, 0.1, 0.5, 0.95, 1.5, 0.9, YEL, 0.35), rod(s * 1.3, -1.8, 0, 0.55, 0.55, 2.4, STEEL, Math.PI / 2));
      const num = sign(1.4, 1.2, (x, w, h) => label(x, w, h, '1', { bg: '#3f9ff0', fg: '#ffffff', size: 0.9 })); num.position.set(0, -0.2, 0.87); g.add(num);
    }
    const mesh = solid(p); addOutline(mesh, 0.05); g.add(mesh); add(g);
    return { g, m, ...extra };
  });
  // Door frames, with rails the doors run in and a lamp each side.
  for (const m of course.movers.filter((q) => q.part === 'door')) {
    const x = m.x, y = course.top;
    for (const z of [191, 217]) { const s = z < 200 ? -1 : 1; parts.push(rbox(x, y + 2.8, z + s * 0.9, 3, 7, 2, '#33405f', 0.3), rbox(x, y + 6.6, z + s * 0.9, 3.4, 0.8, 2.4, YEL, 0.2), orb(x, y + 7.4, z + s * 0.9, 0.7, RED), rbox(x, y - 0.4, z + s * 9, 2, 1, 16, DARK, 0.2), rbox(x, y + 4.6, z + s * 9, 1.6, 0.6, 16, DARK, 0.2)); }
    parts.push(rbox(x, y + 6.2, 204, 1.6, 1, 27, '#33405f', 0.3), rbox(x, y + 5.6, 204, 1.2, 0.3, 27, STEEL, 0.1));
  }
  const goal = [];
  for (const s of [-1, 1]) goal.push(rod(128 + s * 11, 2.6, 108.4, 0.3, 0.3, 5.2, WHITE));
  goal.push(rod(128, 5.2, 108.4, 0.3, 0.3, 22.4, WHITE, 0, Math.PI / 2)); parts.push(...goal);

  // The vat of molten steel, and the ladle that keeps it topped up.
  const V = course.vat, melt = new THREE.Mesh(new THREE.PlaneGeometry(V.x1 - V.x0, V.z1 - V.z0), new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 p; uniform float t; void main(){ float a = sin(p.x * 1.1 + t + sin(p.y * 0.9 - t * 0.6) * 1.6) + sin(p.y * 1.3 - t * 0.8 + sin(p.x * 0.8) * 1.5); vec3 c = mix(vec3(0.95, 0.3, 0.05), vec3(1.0, 0.6, 0.1), step(-0.3, a)); c = mix(c, vec3(1.0, 0.92, 0.55), step(1.15, a)); gl_FragColor = vec4(c, 1.0); }',
  }));
  melt.rotation.x = -Math.PI / 2; melt.position.set((V.x0 + V.x1) / 2, course.top - 2.2, (V.z0 + V.z1) / 2); add(melt);
  const heat = new THREE.PointLight('#ff8a2a', 90, 34, 1.5); heat.position.set(51, course.top + 3, 169); add(heat);
  const lx = 41, lz = 169, ly = course.top + 8;
  parts.push(...pipe([[lx - 1, ly - 2, lz], [lx + 3, ly - 2.2, lz], [lx + 8, ly - 4.4, lz]], 1.3, DARK, { bend: 2 }), lathe([[3, -5], [4.4, -4], [5, 3], [5.4, 3.2], [5.4, 4], [4.6, 4], [4.5, 2.4], [0, 2.2]], (x, y) => (y > 2 && y < 2.6 ? '#ffb52e' : y > 2.9 ? YEL : '#59657d'), lx - 5, ly + 0.5, lz, 28), rbox(lx - 5, ly - 12, lz, 7, 14, 7, DARK, 0.4));
  const pour = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.8, 5.4, 12), new THREE.MeshBasicMaterial({ color: '#ffb03a' })); pour.position.set(lx + 8, course.top + 0.6, lz); add(pour);

  // ---------------------------------------------------------------- belts and the robots that work them
  const belts = course.belts.map((b) => beltMesh(course, b, b.dir[0] > 0 ? '#2f3a4e' : '#4a2f38', b.dir[0] > 0 ? '#5bf08a' : '#ff6a4a', b.speed));
  belts.forEach((b, i) => { const c = course.belts[i]; b.mesh.position.y = 0.05; add(b.mesh); for (const x of [c.x0, c.x1]) parts.push(rod(x, 0.02, (c.z0 + c.z1) / 2, 0.22, 0.22, c.z1 - c.z0, STEEL, Math.PI / 2)); });
  const arms = [[20, 102.5, Math.PI, 0], [34, 102.5, Math.PI, 1], [24, 65.5, 0, 2], [40, 65.5, 0, 3], [40, 128, Math.PI / 2, 4], [76, 142, -Math.PI / 2, 5], [94, 184.5, 0, 6], [92, 223, Math.PI, 7]].map(([x, z, yaw, i]) => {
    const a = assembler([ORANGE, '#4fb6e8', YEL, '#e65aa0'][i % 4]), y = Y(x, z) - 0.4; a.g.position.set(x, y, z); a.g.rotation.y = yaw; add(a.g);
    parts.push(rbox(x, (GROUND + y) / 2, z, 6, y - GROUND, 6, DARK, 0.4), rbox(x, y - 0.2, z, 6.6, 0.5, 6.6, STEEL, 0.15));
    return { ...a, yaw, i };
  });
  // Robots under construction stand on the plinths beside the lanes and cheer.
  const wave = [];
  [[-22, 8, 0.9, 1.15], [22, 10, -1, 1.2], [84, 84, -1.5, 1.5], [30, 150, 1.5, 1.5], [98, 150, 2.0, 1.4], [158, 104, -1.7, 1.6], [128, 72, 0, 1.5], [150, 206, -1.8, 1.4]].forEach(([x, z, yaw, s], i) => {
    const color = [ORANGE, '#4fb6e8', '#a5d84a', '#e65aa0', YEL][i % 5], g = new THREE.Group(), y = Y(x, z) - 1.4, b = solid(robot(color)); addOutline(b, 0.05);
    g.add(b); g.position.set(x, y, z); g.rotation.y = yaw; g.scale.setScalar(s);
    for (const k of [-1, 1]) { const a = robotArm(color); a.position.set(k * 2.3, 5.1, 0); g.add(a); wave.push({ a, k, i }); }
    add(g); parts.push(rod(x, y - 0.4, z, 4.4 * s, 4.8 * s, 0.8, YEL), rod(x, (GROUND + y) / 2 - 0.4, z, 3.8 * s, 4.2 * s, y - GROUND, DARK));
  });

  // ---------------------------------------------------------------- the hall below and around
  const cx = 62, cz = 98, HX = 150, HZ = 170;
  const slab = canvasTex(256, 256, (x) => { x.fillStyle = '#59627a'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#626c86'; x.fillRect(0, 0, 128, 128); x.fillRect(128, 128, 128, 128); x.strokeStyle = '#4c556b'; x.lineWidth = 4; x.strokeRect(0, 0, 128, 128); x.strokeRect(128, 128, 128, 128); x.fillStyle = '#d9a72e'; x.fillRect(0, 124, 256, 8); });
  slab.repeat.set(12, 14);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2), new THREE.MeshToonMaterial({ map: slab })); floor.rotation.x = -Math.PI / 2; floor.position.set(cx, GROUND, cz); floor.receiveShadow = true; add(floor);
  // Legs and cross braces under every lane.
  for (const a of A) if (!a.r) for (let x = a.x0 + 3; x <= a.x1 - 2; x += 10) for (let z = a.z0 + 4; z <= a.z1 - 3; z += 14) { if (!course.maskAt(x, z)) continue; const y = Y(x, z); parts.push(rbox(x, (GROUND + y) / 2 - 0.6, z, 1.1, y - GROUND - 1, 1.1, '#5b6880', 0.15), rbox(x, GROUND + 0.4, z, 2.2, 0.8, 2.2, INK, 0.2)); }
  // Storage tanks, coil racks, crates and presses between the legs of the course.
  const tank = (x, z, r, h, c) => { const y = GROUND; parts.push(lathe([[r * 0.9, 0], [r, 1], [r, h * 0.62], [r, h * 0.74], [r, h - r * 0.5], [r * 0.7, h - r * 0.15], [0, h]], (a, b) => (b > y + h * 0.62 && b < y + h * 0.74 ? WHITE : c), x, y, z, 26), ringOf(x, y + h * 0.3, z, r, 0.25, DARK, Math.PI / 2), ringOf(x, y + h * 0.55, z, r, 0.25, DARK, Math.PI / 2), rod(x, y + h + 0.6, z, 0.6, 0.6, 1.6, STEEL)); for (let i = 0; i < h - 2; i += 1.2) parts.push(box(x + r + 0.4, y + 1 + i, z, 0.2, 0.14, 1.1, YEL)); };
  tank(28, 14, 7, 20, '#3a8fa8'); tank(28, 34, 7, 23, '#d95f43'); tank(42, 24, 6, 18, '#59b06a'); tank(-32, 60, 8, 22, '#3a8fa8'); tank(-32, 82, 8, 26, YEL); tank(92, 116, 8, 25, '#d95f43'); tank(92, 134, 7, 20, '#3a8fa8'); tank(160, 140, 9, 28, '#59b06a'); tank(160, 164, 8, 24, '#d95f43');
  const press = (x, z, w, d, h, c) => { const y = GROUND; parts.push(rbox(x, y + h * 0.28, z, w, h * 0.56, d, '#59657d', 0.6), rbox(x, y + h * 0.58, z, w + 0.5, 0.8, d + 0.5, YEL, 0.2), rbox(x, y + h * 0.8, z, w - 2.4, h * 0.42, d - 2.4, c, 0.8), rbox(x, y + h * 0.42, z - d / 2 - 0.1, w * 0.6, h * 0.16, 0.5, INK, 0.1)); for (let i = 0; i < 4; i++) lit.push(rbox(x - w * 0.22 + i * w * 0.15, y + h * 0.42, z - d / 2 - 0.4, 0.9, 0.9, 0.1, ['#5bf08a', YEL, '#ff6a4a', CYAN][i], 0.1)); for (const s of [-1, 1]) parts.push(rod(x + s * w * 0.25, y + h + 1.6, z, 1, 1.2, 4, STEEL), ringOf(x + s * w * 0.25, y + h + 3.4, z, 1, 0.2, INK, Math.PI / 2)); };
  press(20, 134, 22, 18, 22, '#d95f43'); press(20, 160, 22, 18, 27, '#3a8fa8'); press(-8, 140, 16, 22, 18, '#59b06a'); press(92, 60, 24, 22, 20, '#3a8fa8'); press(94, 166, 18, 20, 24, '#d98f2e'); press(48, 46, 20, 18, 19, '#8a6fd0');
  for (let i = 0; i < 46; i++) { const x = cx - 130 + hash(i, 1) * 260, z = cz - 150 + hash(i, 2) * 300, s = 2.5 + hash(i, 3) * 3; if (course.maskAt(x, z) || course.maskAt(x + 7, z) || course.maskAt(x - 7, z)) continue; parts.push(rbox(x, GROUND + s / 2, z, s, s, s, ['#b9854a', '#a8743c', '#4a76b8'][i % 3], 0.15, hash(i, 4) * 3), rbox(x, GROUND + s / 2, z, s * 1.04, s * 0.18, s * 1.04, '#7a5530', 0.08, hash(i, 4) * 3)); }
  // Hall walls: ribbed panels, tall windows and a gantry rail.
  for (const [x, z, L, ry, s] of [[cx, cz - HZ, HX * 2, 0, 1], [cx, cz + HZ, HX * 2, 0, -1], [cx - HX, cz, HZ * 2, Math.PI / 2, 1], [cx + HX, cz, HZ * 2, Math.PI / 2, -1]]) {
    const M = mat4(x, 0, z, 0, ry), put = (g, l = parts) => l.push(g.applyMatrix4(M));
    put(box(0, 7, 0, L, 34, 2, '#7a8398')); put(box(0, 24.6, 0, L, 1.4, 3, ORANGE)); put(box(0, GROUND + 2, s * 1.3, L, 4, 0.6, stripes(3)));
    for (let a = -L / 2 + 8; a < L / 2; a += 16) { put(box(a, 7, s * 1.3, 1.8, 34, 1.6, '#5b647a')); put(box(a + 8, 14, s * 1.1, 10.6, 11.6, 0.6, '#49526a')); put(box(a + 8, 14, s * 1.45, 9.6, 10.6, 0.2, '#ffe9a8'), lit); for (const k of [-1, 0, 1]) put(box(a + 8 + k * 2.6, 14, s * 1.6, 0.35, 10.6, 0.2, '#49526a')); put(box(a + 8, 14, s * 1.6, 9.6, 0.35, 0.2, '#49526a')); }
  }
  // Smokestacks beyond the walls.
  const stacks = [];
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + 0.3, x = cx + Math.cos(a) * 225, z = cz + Math.sin(a) * 240; parts.push(lathe([[7, -10], [5, 30], [4.6, 44], [4.4, 51], [4.2, 58], [4.8, 58.5], [4.8, 61], [3.6, 61]], (p, y) => (y > 44 && y < 51 ? WHITE : '#a8685a'), x, 0, z, 16)); stacks.push([x, 63, z]); }
  parts.push(box(cx, GROUND - 1.5, cz, 1600, 2, 1600, '#6d6a74'));

  // Spinning gears on stands in the hall.
  const gears = [[-26, 8, 116, 7, 1, 0], [-26, 8, 131.6, 5, -1.4, 0.2], [108, 10, 150, 7, 0.8, 0], [100, 9, 40, 9, 0.6, 0], [152, 12, 70, 8, -0.7, 0]].map(([x, y, z, r, v], i) => { const w = new THREE.Mesh(gear(r, r * 0.22, 12, 1.6, [YEL, ORANGE, '#4fb6e8'][i % 3]), mat), h = new THREE.Group(); h.position.set(x, y, z); h.rotation.y = x > 90 ? -Math.PI / 2 : Math.PI / 2; w.castShadow = true; h.add(w); add(h); parts.push(rbox(x, (GROUND + y) / 2, z, 1.4, y - GROUND, 2, DARK, 0.2), rod(x, y, z, 0.9, 0.9, 3, STEEL, 0, Math.PI / 2)); return { w, v }; });

  // An overhead line carries robot heads round the hall, well above any cart.
  const line = [[-40, 100], [-40, 232], [104, 232], [104, 100], [30, 100]].map(([x, z]) => [x, 30, z]);
  parts.push(...pipe(line, 0.4, INK, { bend: 9 }));
  for (const [x, , z] of line) parts.push(rbox(x, (GROUND + 34) / 2, z + (z > 200 ? 4 : 0), 1.6, 34 - GROUND, 1.6, YEL, 0.2));
  const track = new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.05), N = 26;
  const heads = new THREE.InstancedMesh(merge([rbox(0, 0, 0, 3, 2.1, 2.3, WHITE, 0.6), rbox(0, 0.05, 1.12, 2.4, 1.25, 0.2, INK, 0.1), orb(-0.56, 0.15, 1.22, 0.34, CYAN, 1, 0.4), orb(0.56, 0.15, 1.22, 0.34, CYAN, 1, 0.4), rod(0, 2.2, 0, 0.1, 0.1, 2.4, STEEL)]), mat, N);
  heads.frustumCulled = false; add(heads);
  const puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshBasicMaterial({ color: '#e3cfc2', transparent: true, opacity: 0.5, depthWrite: false }), stacks.length * 5);
  puffs.frustumCulled = false; add(puffs);
  add(solid(parts), solid(lit, { shadow: false, mat: new THREE.MeshBasicMaterial({ vertexColors: true }) }));

  const M = new THREE.Matrix4(), v = new THREE.Vector3();
  return {
    group,
    update(time, tick) {
      const t = tick ?? time * 60;
      for (const { g, m } of posed) poseMover(g, m, t);
      for (const b of belts) b.update(time);
      for (const { w, v: s } of wheels) w.rotation.z = time * s;
      for (const { w, v: s } of gears) w.rotation.z = time * s * 0.6;
      rollers.material.map.offset.y = time * 1.6;
      melt.material.uniforms.t.value = time;
      pour.scale.x = pour.scale.z = 1 + Math.sin(time * 9) * 0.08;
      for (const { r, k, R: rr } of swirl) { const u = (k + time * 0.45) % 1; r.scale.setScalar(rr * (1 - u) + 0.05); }
      for (const a of arms) { const q = time * 0.9 + a.i * 1.7, weld = Math.sin(q * 2) > 0.2; a.turn.rotation.y = Math.sin(q) * 0.7; a.upper.rotation.x = 0.35 + Math.sin(q * 1.3) * 0.22; a.fore.rotation.x = 0.25 + Math.sin(q * 1.3 + 1) * 0.25; a.wrist.rotation.x = -0.6; a.spark.visible = weld; a.spark.scale.setScalar(0.6 + Math.abs(Math.sin(time * 27 + a.i)) * 1.1); a.spark.rotation.y = time * 9; }
      for (const { a, k, i } of wave) a.rotation.set(i % 2 === (k > 0 ? 0 : 1) ? 0 : Math.sin(time * 1.6 + i) * 0.4, 0, i % 2 === (k > 0 ? 0 : 1) ? k * (2.5 + Math.sin(time * 5 + i) * 0.35) : k * 0.14);
      for (let i = 0; i < N; i++) { const u = (i / N + time * 0.006) % 1; track.getPointAt(u, v); heads.setMatrixAt(i, M.makeTranslation(v.x, v.y - 3.6 + Math.sin(time * 2 + i) * 0.1, v.z)); }
      heads.instanceMatrix.needsUpdate = true;
      stacks.forEach(([x, y, z], i) => { for (let j = 0; j < 5; j++) { const k = (j / 5 + time * 0.05 + i * 0.13) % 1, r = 4 + k * 11; puffs.setMatrixAt(i * 5 + j, M.makeScale(r, r, r).setPosition(x + k * 26, y + k * 40, z)); } });
      puffs.instanceMatrix.needsUpdate = true;
    },
  };
}
