// Moon Base scenery: a glass tunnel through the habitat, inflatable domes, the mass driver, the gravity well, geysers,
// the radar dish, a rover, astronauts, a rocket on its pad and the Earth in a black sky. Colliders live in
// shared/courses/moonbase.js; this only draws them.
import * as THREE from 'three';
import { vcolMat, paint, merge, mat4, addOutline } from '../toon.js';
import { ofKind, solid, poseMover, beltMesh, hash, glow } from '../decor-kit.js';
import { rbox, orb, rod, ringOf, lathe, pipe, soft, dressAll, spread, canvasTex, floorSheet, sign, label, glassMat, copies } from '../scifi-kit.js';

const WHITE = '#eef1f7', GREY = '#8c92a4', DARK = '#2c3244', ORANGE = '#f08a3c', CYAN = '#6af0ff', GOLD = '#e8b84a', RED = '#ff4b3e', SOLAR = '#2f5fc4';

function earth() {
  const g = new THREE.Group();
  const col = (x, y, z) => { const l = Math.hypot(x, y, z), n = Math.sin(x / l * 4.1 + 1) + Math.sin(y / l * 5.3 + z / l * 3) + Math.sin(z / l * 6.1 + x / l * 2); return Math.abs(y / l) > 0.88 ? '#ffffff' : n > 0.7 ? '#58b368' : '#2f7fe0'; };
  const globe = new THREE.Mesh(paint(new THREE.IcosahedronGeometry(70, 5), col), vcolMat({ fog: false }));
  const clouds = new THREE.Mesh(paint(new THREE.IcosahedronGeometry(71.5, 5), '#ffffff'), vcolMat({ fog: false, transparent: true, opacity: 0.9 }));
  // Only some of the cloud shell's faces are kept, which leaves stylised streaks.
  const p = clouds.geometry.attributes.position, keep = [];
  for (let i = 0; i < p.count; i += 3) { const x = p.getX(i) / 70, y = p.getY(i) / 70, z = p.getZ(i) / 70; if (Math.sin(y * 11 + Math.sin(x * 4) * 1.6) + Math.sin(x * 5 + z * 6) > 1.0) keep.push(i, i + 1, i + 2); }
  clouds.geometry.setIndex(keep);
  const halo = new THREE.Mesh(new THREE.IcosahedronGeometry(76, 4), glow('#4aa3ff', 0.22, { side: THREE.BackSide }));
  g.add(globe, clouds, halo);
  return g;
}


/** An astronaut standing at the origin, facing +z. */
function astronaut(trim) {
  const p = [rbox(0, 2.5, 0, 1.7, 1.9, 1.2, WHITE, 0.45), rbox(0, 2.7, -0.95, 1.5, 2, 0.8, '#d3d9e6', 0.25), orb(0, 4.15, 0, 0.92, WHITE), orb(0, 4.15, 0.28, 0.74, GOLD, 0.85), rbox(0, 2.6, 0.62, 0.8, 0.55, 0.14, DARK, 0.06), rbox(0, 1.6, 0, 1.72, 0.25, 1.24, trim, 0.1), ringOf(0, 3.45, 0, 0.55, 0.12, trim, Math.PI / 2)];
  for (const s of [-1, 1]) p.push(rod(s * 0.45, 1, 0, 0.4, 0.4, 1.4, WHITE), rbox(s * 0.45, 0.25, 0.12, 0.72, 0.5, 1.1, GREY, 0.18), ringOf(s * 0.45, 1.05, 0, 0.4, 0.09, trim, Math.PI / 2), orb(s * 0.95, 3.1, 0, 0.42, WHITE));
  return p;
}
const spaceArm = (trim) => solid([rod(0, -0.7, 0, 0.32, 0.3, 1.3, WHITE), ringOf(0, -0.8, 0, 0.32, 0.08, trim, Math.PI / 2), orb(0, -1.5, 0, 0.36, GREY)]);

export default function build(course) {
  const group = new THREE.Group(), add = (...o) => group.add(...o), mat = vcolMat(), Y = (x, z) => course.heightAt(x, z), parts = [], lit = [];

  // ---------------------------------------------------------------- domes: panelled shells with a lit collar, a hatch and an airlock tunnel
  for (const d of course.domes) {
    const face = Math.atan2((d.x > -56 ? 0 : -112) - d.x, 0.01), at = (g, l = parts) => { l.push(g.applyMatrix4(mat4(d.x, d.y - 0.4, d.z, 0, face))); }, r = d.r;
    at(lathe([[r * 1.12, -1], [r * 1.12, 0.6], [r * 1.02, 1], [r * 1.02, 2.6], [r * 1.08, 2.8], [r * 1.08, 3.2], [r * 0.96, 3.4]], (x, y) => (y > 2.7 ? ORANGE : GREY), 0, 0, 0, 28));
    at(soft(new THREE.SphereGeometry(r * 0.97, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), WHITE, mat4(0, 3.2, 0)));
    for (let i = 0; i < 8; i++) at(soft(new THREE.TorusGeometry(r * 0.985, 0.12, 5, 16, Math.PI / 2), '#b9c1d2', mat4(0, 3.2, 0, 0, (i / 8) * Math.PI * 2, 0)));
    at(ringOf(0, 3.2 + r * 0.62, 0, r * 0.76, 0.13, '#b9c1d2', Math.PI / 2)); at(lathe([[r * 0.34, 0], [r * 0.34, 0.5], [r * 0.2, 0.9], [0, 0.9]], ORANGE, 0, 3.2 + r * 0.9, 0, 18)); at(rod(0, r + 6.4, 0, 0.09, 0.14, 5, GREY)); at(orb(0, r + 9, 0, 0.32, RED));
    at(rod(0, 2.2, r + 1.4, 2.3, 2.3, 3.6, WHITE, Math.PI / 2)); at(ringOf(0, 2.2, r + 3.2, 2.25, 0.28, ORANGE)); at(rod(0, 2.2, r + 3.1, 1.9, 1.9, 0.3, DARK, Math.PI / 2)); at(rbox(0, 2.2, r + 3.3, 0.2, 3.4, 0.1, GREY, 0.04)); at(ringOf(0, 2.2, r + 3.35, 0.5, 0.1, ORANGE));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.13; if (Math.abs(Math.sin(a) - 1) < 0.08) continue; at(rbox(Math.cos(a) * r * 1.03, 1.8, Math.sin(a) * r * 1.03, 0.3, 0.9, 1.9, '#ffe28a', 0.1, -a), lit); }
  }
  // Boulders with chipped corners, pebbles, and stones round each crater's lip.
  const rock = (seed) => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.82 + hash(Math.round(p.getX(i) * 9) + Math.round(p.getY(i) * 9) * 7, Math.round(p.getZ(i) * 9) + seed) * 0.36; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.85, p.getZ(i) * k); } return paint(g, seed % 2 ? '#8b8e9b' : '#7c7f8d'); };
  for (const s of [0, 1, 2]) add(copies(rock(s), course.boulders.filter((_, i) => i % 3 === s).map((b) => ({ x: b.x, y: b.y + b.s * 0.45, z: b.z, yaw: b.rot, s: b.s * 1.18 })), mat));
  const pebbles = []; for (let i = 0; i < 700; i++) { const x = -146 + hash(i, 1) * 176, z = -30 + hash(i, 2) * 222; if (course.valley(x, z) > 1.1 || Math.abs(z - course.canyon.z) < 13 || (Math.abs(x) < 11 && z < 80) || Math.hypot(x - course.hole.x, z - course.hole.z) < 14 || Math.hypot(x - course.well.x, z - course.well.z) < 27 || (x > -92 && x < -34 && z > 135 && z < 184)) continue; const s = 0.14 + hash(i, 3) * 0.34; pebbles.push({ x, y: Y(x, z) + s * 0.3, z, yaw: i, s }); }
  for (const c of course.craters) for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.28 + hash(i, c.x), r = c.r * (1.02 + hash(i, c.z) * 0.25), x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r, s = 0.2 + hash(i, c.r) * 0.45; pebbles.push({ x, y: Y(x, z) + s * 0.25, z, yaw: a, s }); }
  add(copies(rock(4), pebbles, mat, false));

  // ---------------------------------------------------------------- tee: a landing-pad mat with lights
  const mat1 = canvasTex(512, 512, (x) => { x.fillStyle = ORANGE; x.fillRect(0, 0, 512, 512); x.fillStyle = '#f7a55c'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) x.fillRect(i * 64, j * 64, 64, 64); x.strokeStyle = WHITE; x.lineWidth = 14; x.strokeRect(16, 16, 480, 480); x.font = '900 120px "Trebuchet MS", sans-serif'; x.fillStyle = WHITE; x.textAlign = 'center'; x.fillText('LUNA', 256, 190); x.fillText('LINKS', 256, 310); }, false);
  add(floorSheet(course, { x0: -10, x1: 10, z0: -16, z1: 8 }, mat1, { fit: true, lift: 0.05 }));
  for (const x of [-10.4, 10.4]) for (let z = -15; z <= 7; z += 5.5) { parts.push(rod(x, 0.3, z, 0.35, 0.45, 0.6, GREY)); lit.push(orb(x, 0.72, z, 0.3, CYAN)); }
  const hello = sign(15, 3.4, (x, w, h) => label(x, w, h, 'MOON BASE GOLF CLUB', { bg: '#101a30', fg: '#dff9ff', edge: ORANGE, size: 0.5 })); hello.position.set(0, 15.6, 53.4); hello.rotation.y = Math.PI; add(hello);

  // ---------------------------------------------------------------- the mass driver
  const S = course.strip;
  parts.push(...dressAll(ofKind(course, 'coil'), (L, h, T) => [rbox(0, h * 0.45, 0, T, h * 0.9, L, DARK, 0.12), rbox(0, h, 0, T * 1.3, 0.3, L, WHITE, 0.12), ...spread(L, 2.6, 0.5).map((z) => rbox(0, h * 0.5, z, T * 1.5, h * 0.8, 1.1, '#d9824a', 0.18))]));
  const strip = beltMesh(course, { ...S, z1: S.z1 - 0.3, dir: [0, 1] }, '#1d2438', CYAN, 16); add(strip.mesh);
  const hoops = [54, 61, 68, 75].map((z) => {
    const y = Y(0, Math.min(z, S.z1 - 0.5));
    parts.push(soft(new THREE.TorusGeometry(7.3, 0.62, 10, 30, Math.PI), WHITE, mat4(0, y, z)), ...[-1, 1].map((s) => rbox(s * 7.3, y - 0.6, z, 2, 3, 2.2, GREY, 0.3)), ...[0.5, 1.05, 1.57, 2.1, 2.64].map((a) => rbox(Math.cos(a) * 7.3, y + Math.sin(a) * 7.3, z, 1.7, 1.2, 1.7, '#d9824a', 0.2, 0, 0, a + Math.PI / 2)));
    const h = new THREE.Mesh(new THREE.TorusGeometry(6.6, 0.18, 6, 28, Math.PI), new THREE.MeshBasicMaterial({ color: CYAN, fog: false })); h.position.set(0, y, z); add(h);
    return h;
  });
  parts.push(rbox(0, 0.9, S.z1 + 0.5, S.x1 - S.x0, 3.6, 0.8, DARK, 0.1), rbox(0, 14.6, 54, 16, 4.6, 0.8, DARK, 0.3), ...[-1, 1].map((s) => rod(s * 5.6, 10, 54, 0.25, 0.25, 6, GREY)));

  // ---------------------------------------------------------------- canyon bridges
  for (const R of course.bridges) {
    const L = R.z1 - R.z0, mz = (R.z0 + R.z1) / 2, plank = canvasTex(64, 64, (x) => { x.fillStyle = '#c3c9d6'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#9aa2b4'; x.fillRect(0, 0, 64, 5); x.fillStyle = '#aab1c1'; for (let i = 0; i < 4; i++) x.fillRect(6 + i * 15, 20, 8, 24); });
    add(floorSheet(course, { x0: R.x0 + 0.4, x1: R.x1 - 0.4, z0: R.z0, z1: R.z1 }, plank, { tile: 3 })); parts.push(rbox(R.x, -0.4, mz, R.hw * 2, 0.8, L, GREY, 0.1));
    for (const s of [-1, 1]) { const x = R.x + s * (R.hw - 0.3); parts.push(rod(x, -4, mz, 0.24, 0.24, L, ORANGE, Math.PI / 2)); for (let i = 0; i <= 8; i++) { const z = R.z0 + (i * L) / 8; parts.push(rod(x, -2.1, z, 0.17, 0.17, 3.8, ORANGE)); if (i < 8) parts.push(rod(x, -2.1, z + L / 16, 0.13, 0.13, 5.4, ORANGE, i % 2 ? 0.82 : -0.82)); } }
  }
  parts.push(...dressAll(ofKind(course, 'guard'), (L, h) => [rod(0, h, 0, 0.17, 0.17, L, ORANGE, Math.PI / 2), rod(0, h * 0.55, 0, 0.12, 0.12, L, WHITE, Math.PI / 2), ...spread(L, 2.6, 0.2).map((z) => rod(0, h * 0.5, z, 0.12, 0.15, h, WHITE))]));

  // ---------------------------------------------------------------- the gravity well: rings that sink to a glowing vent
  const Wl = course.well, vy = Y(Wl.x, Wl.z);
  const vortex = canvasTex(512, 512, (x) => { x.beginPath(); x.arc(256, 256, 250, 0, 7); x.clip(); x.fillStyle = '#4a4f78'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 9; i++) { const r = 242 - i * 25; x.fillStyle = i % 2 ? '#3a3f6c' : '#5a5fa0'; x.beginPath(); x.arc(256, 256, r, 0, 7); x.fill(); } x.strokeStyle = '#8f9aff'; x.lineWidth = 7; for (let k = 0; k < 6; k++) { x.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40, a = (k / 6) * 6.283 + u * 3.4, r = 244 - u * 205; x.lineTo(256 + Math.cos(a) * r, 256 + Math.sin(a) * r); } x.stroke(); } x.strokeStyle = '#c9d0ff'; x.lineWidth = 8; x.beginPath(); x.arc(256, 256, 244, 0, 7); x.stroke(); }, false);
  add(floorSheet(course, { x0: Wl.x - 24, x1: Wl.x + 24, z0: Wl.z - 24, z1: Wl.z + 24 }, vortex, { fit: true, cut: true, lift: 0.06 }));
  const sink = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.02, 6, 48), glow('#aab4ff', 0.7)); m.rotation.x = Math.PI / 2; add(m); return m; });
  parts.push(ringOf(Wl.x, vy + 0.1, Wl.z, 3.9, 0.35, WHITE, Math.PI / 2));
  const core = new THREE.Mesh(new THREE.CircleGeometry(3.7, 32), new THREE.MeshBasicMaterial({ color: '#dfe4ff', fog: false })); core.rotation.x = -Math.PI / 2; core.position.set(Wl.x, vy + 0.12, Wl.z); add(core);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, x = Wl.x + Math.cos(a) * 25.6, z = Wl.z + Math.sin(a) * 25.6; parts.push(rbox(x, Y(x, z) + 1, z, 0.9, 2, 0.9, GREY, 0.2, -a), rbox(x, Y(x, z) + 2.1, z, 1.2, 0.4, 1.2, ORANGE, 0.12, -a)); lit.push(orb(x, Y(x, z) + 2.6, z, 0.35, '#aab4ff')); }

  // ---------------------------------------------------------------- the habitat tunnel
  const Hb = course.habitat, hz = (Hb.z0 + Hb.z1) / 2, hw = (Hb.z1 - Hb.z0) / 2, hx = (Hb.x0 + Hb.x1) / 2, HL = Hb.x1 - Hb.x0;
  const deck = canvasTex(128, 128, (x) => { x.fillStyle = '#c4cbd9'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#98a1b5'; x.lineWidth = 5; x.strokeRect(0, 0, 128, 128); x.fillStyle = '#b3bbcc'; x.fillRect(16, 16, 96, 96); x.fillStyle = '#98a1b5'; for (const a of [24, 104]) for (const b of [24, 104]) { x.beginPath(); x.arc(a, b, 5, 0, 7); x.fill(); } });
  add(floorSheet(course, Hb, deck, { tile: 4, lift: 0.06 }));
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(hw, hw, HL, 28, 1, true, 0, Math.PI), glassMat('#a8e6ff', 0.2)); shell.rotation.z = Math.PI / 2; shell.scale.x = 0.55; shell.position.set(hx, 6.8, hz); add(shell);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(HL, 6.8), glassMat('#a8e6ff', 0.18)); w.position.set(hx, 3.4, hz + s * hw); add(w); parts.push(rbox(hx, 0.3, hz + s * hw, HL, 1, 1, WHITE, 0.2), rbox(hx, 6.8, hz + s * hw, HL, 0.6, 0.8, WHITE, 0.2)); }
  for (let i = 0; i <= 6; i++) { const x = Hb.x0 + (HL * i) / 6, end = i % 6 === 0; parts.push(soft(new THREE.TorusGeometry(hw, end ? 0.55 : 0.28, 8, 26, Math.PI), end ? ORANGE : WHITE, new THREE.Matrix4().makeTranslation(x, 6.8, hz).multiply(new THREE.Matrix4().makeScale(1, 0.55, 1)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2))), ...[-1, 1].map((s) => rbox(x, 3.4, hz + s * hw, end ? 1.1 : 0.55, 7, end ? 1.1 : 0.6, end ? ORANGE : WHITE, 0.15))); }
  const hab = sign(11, 2, (x, w, h) => label(x, w, h, 'HABITAT 1 · AIRLOCK', { bg: '#101a30', fg: '#9dffd0', edge: '#9dffd0', size: 0.5 })); hab.position.set(Hb.x1 + 0.8, 12.6, hz); hab.rotation.y = Math.PI / 2; add(hab); parts.push(rbox(Hb.x1 + 0.3, 12.6, hz, 0.7, 2.6, 11.8, DARK, 0.2));
  // Living modules either side of the tunnel, stacked over the wing walls.
  for (const d of ofKind(course, 'wing')) {
    const out = Math.sign(d.z - hz), z0 = hz + out * hw;
    for (let i = 0; i < 4; i++) { const z = z0 + out * (4 + i * 7.4); parts.push(rod(d.x, 2.8, z, 3.4, 3.4, 11, WHITE, 0, Math.PI / 2), ...[-1, 1].map((s) => ringOf(d.x + s * 5.4, 2.8, z, 3.3, 0.3, ORANGE, 0, Math.PI / 2)), ...[-2, 2].map((x) => ringOf(d.x + x, 2.8, z, 3.42, 0.14, '#b9c1d2', 0, Math.PI / 2)), rod(d.x, 9, z + out * 0.4, 3, 3, 9, i % 2 ? '#d9dee9' : WHITE, 0, Math.PI / 2), ...[-1, 1].map((s) => ringOf(d.x + s * 4.4, 9, z + out * 0.4, 2.9, 0.26, SOLAR, 0, Math.PI / 2))); for (const s of [-1, 1]) { lit.push(rod(d.x + s * 5.52, 2.8, z, 1.3, 1.3, 0.1, '#ffe28a', 0, Math.PI / 2), rod(d.x + s * 4.52, 9, z + out * 0.4, 1.1, 1.1, 0.1, '#ffe28a', 0, Math.PI / 2)); parts.push(ringOf(d.x + s * 5.6, 2.8, z, 1.35, 0.18, GREY, 0, Math.PI / 2), ringOf(d.x + s * 4.6, 9, z + out * 0.4, 1.15, 0.16, GREY, 0, Math.PI / 2)); } }
  }
  parts.push(...dressAll(ofKind(course, 'wingwall'), (L, h, T) => [rbox(0, h * 0.45, 0, T * 0.8, h * 0.9, L, WHITE, 0.15), rbox(0, h, 0, T * 1.3, 0.4, L, ORANGE, 0.15), ...spread(L, 4, 0.6).map((z) => rbox(0, h * 0.5, z, T * 1.2, h, 0.7, GREY, 0.12))]));
  parts.push(...dressAll(ofKind(course, 'bank'), (L, h, T) => { const n = Math.round(L / 2.6); return [...Array.from({ length: n }, (_, i) => rbox(0, h * 0.5, -L / 2 + ((i + 0.5) * L) / n, T, h, L / n + 0.02, i % 2 ? WHITE : ORANGE, 0.1)), rod(0, h + 0.1, 0, 0.32, 0.32, L, DARK, Math.PI / 2)]; }));

  // ---------------------------------------------------------------- geysers
  const NP = 30, vents = course.pads.filter((p) => p.kind === 'geyser').map((p, k) => {
    const cone = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, r = p.r + 0.5; cone.push({ x: p.x + Math.cos(a) * r, y: p.y + 0.1, z: p.z + Math.sin(a) * r, yaw: a * 3, s: 0.55 + hash(i, k) * 0.35 }); }
    add(copies(rock(k + 5), cone, mat));
    const d = new THREE.Mesh(new THREE.CircleGeometry(p.r, 28), new THREE.MeshBasicMaterial({ color: '#1c4a66' })); d.rotation.x = -Math.PI / 2; d.position.set(p.x, p.y + 0.12, p.z); add(d);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(p.r * 0.6, 24), new THREE.MeshBasicMaterial({ color: '#8ff0ff', fog: false })); inner.rotation.x = -Math.PI / 2; inner.position.set(p.x, p.y + 0.14, p.z); add(inner);
    const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#d8fbff', transparent: true, opacity: 0.55, depthWrite: false }), NP); m.frustumCulled = false; add(m);
    const L = Math.hypot(p.to.x - p.x, p.to.z - p.z);
    return { p, m, dx: (p.to.x - p.x) / L, dz: (p.to.z - p.z) / L };
  });
  { const g = sign(13, 3, (x, w, h) => { label(x, w, h * 0.62, 'GEYSER FIELD', { bg: '#101a30', fg: '#8ff0ff', size: 0.7 }); x.fillStyle = '#101a30'; x.fillRect(0, h * 0.62, w, h * 0.4); x.fillStyle = WHITE; x.font = `700 ${h * 0.2}px "Trebuchet MS", sans-serif`; x.textAlign = 'center'; x.fillText('watch which way they lean', w / 2, h * 0.84); }); g.position.set(-112, 6, 104.6); g.rotation.y = 0; add(g); parts.push(rbox(-112, 6, 104.2, 13.8, 3.8, 0.5, DARK, 0.2), ...[-1, 1].map((s) => rod(-112 + s * 5.4, 2.4, 104.1, 0.22, 0.28, 5.6, GREY))); }

  // ---------------------------------------------------------------- radar mast, rocket, solar farm, flag, astronauts
  const D = course.radar;
  parts.push(lathe([[3, 0], [3, 0.7], [1.9, 1.2], [1.2, 4], [1.5, 4.4], [0, 4.4]], (x, y) => (y < D.y + 0.9 ? ORANGE : GREY), D.x, D.y - 0.2, D.z, 20));
  const lx = -56, lz = 66, ly = Y(lx, lz), L = (g) => parts.push(g.applyMatrix4(mat4(lx, ly + 1.6, lz, 0, 0, 0, 1.5)));
  parts.push(lathe([[19, -22], [15, 0], [15, 1.2], [0, 1.2]], GREY, lx, ly, lz, 26), ringOf(lx, ly + 1.3, lz, 13, 0.3, ORANGE, Math.PI / 2));
  L(lathe([[1.9, 2.6], [2.9, 3.4], [3.3, 6], [3.3, 12], [3, 15.5], [2.1, 19], [0.9, 21.4], [0, 22]], (x, y) => (y > 15.5 ? RED : WHITE), 0, 0, 0, 24)); L(lathe([[2.4, 0.8], [1.5, 2], [1.4, 2.8]], DARK)); L(ringOf(0, 6, 0, 3.32, 0.2, RED, Math.PI / 2)); L(ringOf(0, 12, 0, 3.32, 0.16, GREY, Math.PI / 2)); L(rod(0, 13.6, -2.9, 0.9, 0.9, 0.5, CYAN, Math.PI / 2)); L(ringOf(0, 13.6, -3.1, 0.95, 0.2, GREY));
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.78, c = Math.cos(a), s = Math.sin(a); L(rbox(c * 4, 4.4, s * 4, 2.6, 5, 0.4, RED, 0.18, -a)); L(rbox(c * 5.1, 1.6, s * 5.1, 0.5, 3.4, 0.5, GREY, 0.15)); L(rod(c * 5.1, 0.1, s * 5.1, 0.9, 1, 0.3, DARK)); }
  parts.push(rbox(lx + 12, ly + 13, lz, 2.4, 26, 2.4, ORANGE, 0.2), ...[8, 16, 24].map((y) => rbox(lx + 8, ly + y, lz, 7, 0.6, 1.6, GREY, 0.15)));
  for (let i = 0; i < 12; i++) { const x = 40 + (i % 2) * 9, z = 60 + Math.floor(i / 2) * 11, y = Y(x, z); parts.push(rod(x, y + 1.2, z, 0.2, 0.26, 4, GREY), rbox(x, y + 3.6, z, 7.4, 0.3, 7.6, WHITE, 0.08, 0, 0, 0.5)); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) parts.push(rbox(0, 0, 0, 2.2, 0.12, 2.3, SOLAR, 0.03).applyMatrix4(mat4(x, y + 3.6, z, 0, 0, 0.5)).applyMatrix4(mat4(Math.cos(0.5) * a * 2.4 - Math.sin(0.5) * 0.18, Math.sin(0.5) * a * 2.4 + Math.cos(0.5) * 0.18, b * 2.5))); }
  { const x = -14, z = -4, y = Y(x, z); parts.push(rod(x, y + 3.5, z, 0.09, 0.09, 7.4, WHITE), rod(x + 1.7, y + 7, z, 0.05, 0.05, 3.4, WHITE, 0, Math.PI / 2)); const f = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 2.1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: canvasTex(256, 160, (c) => { c.fillStyle = '#2f6fe0'; c.fillRect(0, 0, 256, 160); c.fillStyle = WHITE; c.beginPath(); c.arc(128, 80, 48, 0, 7); c.fill(); c.fillStyle = '#c3cad8'; for (const [a, b] of [[110, 62], [140, 70], [122, 92], [150, 94], [100, 84]]) { c.beginPath(); c.arc(a, b, 6, 0, 7); c.fill(); } }, false) })); f.position.set(x + 1.7, y + 5.9, z); add(f); }
  const crew = [[-17, 0, 1.2, ORANGE], [15.5, 14, -1.7, SOLAR], [-27, 172, 2.4, '#59d08a'], [-92, 144, 0.6, ORANGE], [-129, 118, 1.8, RED], [-95, 12, -1.9, SOLAR], [-129, -6, 1.3, '#59d08a']].map(([x, z, yaw, c], i) => { const g = new THREE.Group(), b = solid(astronaut(c)); addOutline(b, 0.04); g.add(b); const arms = [-1, 1].map((s) => { const a = spaceArm(c); a.position.set(s * 1.15, 3.1, 0); g.add(a); return a; }); g.position.set(x, Y(x, z), z); g.rotation.y = yaw; add(g); return { g, arms, i, y: Y(x, z) }; });
  // Beacons round the cup's crater.
  const beacons = [], hx0 = course.hole.x, hz0 = course.hole.z;
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, x = hx0 + Math.cos(a) * 19, z = hz0 + Math.sin(a) * 19, y = Y(x, z); parts.push(rod(x, y + 0.7, z, 0.14, 0.3, 1.6, GREY), ringOf(x, y + 1.4, z, 0.3, 0.08, ORANGE, Math.PI / 2)); const b = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), new THREE.MeshBasicMaterial({ color: CYAN, fog: false })); b.position.set(x, y + 1.8, z); add(b); beacons.push(b); }
  const target = canvasTex(512, 512, (x) => { x.beginPath(); x.arc(256, 256, 254, 0, 7); x.clip(); for (const [r, c] of [[256, '#e4e8f2'], [205, '#f08a3c'], [165, '#e4e8f2'], [118, '#5a8be0'], [80, '#e4e8f2']]) { x.fillStyle = c; x.beginPath(); x.arc(256, 256, r, 0, 7); x.fill(); } }, false);
  add(floorSheet(course, { x0: hx0 - 13, x1: hx0 + 13, z0: hz0 - 13, z1: hz0 + 13 }, target, { fit: true, cut: true }));

  // ---------------------------------------------------------------- moving machines
  const posed = course.movers.map((m) => {
    const g = new THREE.Group(), p = [], wheels = [];
    if (m.part === 'radar') {
      p.push(rod(0, 0, 0, 0.32, 0.32, m.len * 2, GREY, 0, Math.PI / 2), rbox(0, 1, 0, 2, 2, 2, ORANGE, 0.4), lathe([[0.3, 2], [2.4, 2.9], [3.4, 4.1], [3.2, 4.1], [2.2, 3.1], [0, 2.4]], WHITE), rod(0, 4, 0, 0.09, 0.09, 3, GREY), orb(0, 5.6, 0, 0.35, RED));
      for (const s of [-1, 1]) { const x = s * (m.len - 3.5); p.push(rbox(x, 0, 0, 7, 7.4, 0.5, SOLAR, 0.1)); for (let i = -2; i <= 2; i++) p.push(rbox(x + i * 1.6, 0, 0, 0.16, 7.4, 0.62, WHITE, 0.05)); for (let i = -2; i <= 2; i++) p.push(rbox(x, i * 1.75, 0, 7.1, 0.16, 0.62, WHITE, 0.05)); }
    } else if (m.part === 'airlock') {
      for (const b of m.boxes) { const s = Math.sign(b.z), W = b.hz * 2; p.push(rbox(0, 0, b.z, 0.8, m.h, W, '#d3d9e6', 0.12), rbox(0, m.h * 0.3, b.z, 0.95, 0.4, W, GREY, 0.1), rbox(0, -m.h * 0.3, b.z, 0.95, 0.4, W, GREY, 0.1), rbox(0, 0, s * (m.gap / 2 + 0.4), 1.05, m.h, 0.8, ORANGE, 0.12)); for (let k = 0; k < 5; k++) p.push(rbox(0, -m.h / 2 + 0.8 + k * 1.2, s * (m.gap / 2 + 0.4), 1.1, 0.5, 0.84, DARK, 0.05)); p.push(rod(0, 0.6, b.z, 0.9, 0.9, 1, DARK, 0, Math.PI / 2), ringOf(0, 0.6, b.z, 1, 0.16, ORANGE, 0, Math.PI / 2)); }
    } else {
      p.push(rbox(0, -0.2, 0, 6, 1, 3.2, WHITE, 0.35), rbox(0, -0.75, 0, 5.4, 0.5, 3.5, ORANGE, 0.15), rbox(-1.8, 0.8, 0, 2.2, 1.3, 2.7, GOLD, 0.25), orb(1.5, 0.6, 0, 1.45, CYAN, 0.9), ringOf(1.5, 0.55, 0, 1.46, 0.12, WHITE, Math.PI / 2), rod(-2.4, 2.2, 0.8, 0.07, 0.07, 2.4, GREY), orb(-2.4, 3.5, 0.8, 0.25, RED), lathe([[0.1, 0], [0.9, 0.5], [0.8, 0.5], [0, 0.15]], WHITE, -1.4, 2, -0.7), rod(-1.4, 1.7, -0.7, 0.08, 0.08, 0.8, GREY));
      for (const s of [-1, 1]) p.push(orb(3, -0.1, s * 1, 0.28, '#fff6c8'), orb(-3, -0.1, s * 1, 0.22, RED), rbox(0, -0.35, s * 1.72, 5.6, 0.25, 0.7, GREY, 0.1));
      const wg = merge([rod(0, 0, 0, 0.95, 0.95, 0.75, DARK, Math.PI / 2), ...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 6.283; return rbox(Math.cos(a) * 0.93, Math.sin(a) * 0.93, 0, 0.16, 0.26, 0.8, GREY, 0.04, 0, 0, a); }), rod(0, 0, 0, 0.45, 0.45, 0.82, WHITE, Math.PI / 2)]);
      for (const x of [-2.1, 0, 2.1]) for (const s of [-1, 1]) { const w = new THREE.Mesh(wg, mat); w.position.set(x, -1.15, s * 1.75); w.castShadow = true; g.add(w); wheels.push(w); }
    }
    const mesh = solid(p); addOutline(mesh, 0.05); g.add(mesh); add(g);
    return { g, m, wheels };
  });
  add(solid(parts), solid(lit, { shadow: false, mat: new THREE.MeshBasicMaterial({ vertexColors: true }) }));

  const globe = earth(); globe.position.set(-170, 285, 640); globe.rotation.set(0.3, 0, 0.35); add(globe);
  const globe2 = new THREE.Mesh(paint(new THREE.IcosahedronGeometry(16, 3), (x, y) => (Math.sin(y * 0.8) > 0.2 ? '#f0b070' : '#d98a4a')), vcolMat({ fog: false })); globe2.position.set(420, 260, -520); add(globe2);
  for (const [x, z, c, i] of [[0, 64, CYAN, 60], [Wl.x, Wl.z, '#aab4ff', 70], [hx, hz, '#fff0c8', 60], [-112, 114, '#8ff0ff', 50], [hx0, hz0, CYAN, 22]]) { const l = new THREE.PointLight(c, i, 40, 1.6); l.position.set(x, 6, z); add(l); }

  const on = new THREE.Color(WHITE), off = new THREE.Color('#1f8fa8'), M = new THREE.Matrix4();
  return {
    group,
    update(time, tick) {
      for (const { g, m, wheels } of posed) { poseMover(g, m, tick ?? time * 60); for (const w of wheels) w.rotation.z = -g.position.x / 0.95; }
      strip.update(time);
      hoops.forEach((h, i) => h.material.color.copy(Math.floor(time * 9) % 6 === i ? on : off));
      beacons.forEach((b, i) => b.material.color.copy(Math.floor(time * 5) % 14 === i ? on : off));
      sink.forEach((m, i) => { const k = (i / 5 + time * 0.22) % 1, r = 24 - k * k * 20.5; m.scale.set(r, r, 4); m.position.set(Wl.x, Y(Wl.x + r, Wl.z) + 0.25, Wl.z); });
      core.material.color.set(Math.sin(time * 6) > 0 ? '#eef1ff' : '#c4ccff');
      for (const { p, m, dx, dz } of vents) { for (let i = 0; i < NP; i++) { const k = (hash(i, 3) + time * 0.55) % 1, h = k * 15, s = 0.35 + k * 1.7, lean = k * k * 11; m.setMatrixAt(i, M.makeScale(s, s, s).setPosition(p.x + dx * lean + (hash(i, 1) - 0.5) * (1 + k * 3), p.y + h, p.z + dz * lean + (hash(i, 2) - 0.5) * (1 + k * 3))); } m.instanceMatrix.needsUpdate = true; }
      for (const { g, arms, i, y } of crew) { const hop = Math.max(0, Math.sin(time * 1.5 + i * 2)); g.position.y = y + (i % 2 ? hop * hop * 1.6 : 0); arms[0].rotation.set(0, 0, -0.35); arms[1].rotation.set(0, 0, i % 3 === 2 ? 0.35 : 2.5 + Math.sin(time * 4 + i) * 0.35); }
      globe.rotation.y = time * 0.01;
    },
  };
}
