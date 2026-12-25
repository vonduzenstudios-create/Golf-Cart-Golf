// Mad Science Lab scenery: platforms over a vat of glowing acid. The recipe screen and teleporters, a rack of giant test
// tubes, the magnet bridge, the science-fair volcano, and a hall of oversized equipment: a microscope, a DNA helix, a
// burner under a boiling flask, Tesla coils and a brain in a jar. Colliders live in shared/courses/lab.js.
import * as THREE from 'three';
import { vcolMat, merge, mat4, addOutline, toonGradient } from '../toon.js';
import { ofKind, instanced, box, solid, poseMover, hash, glow, chevronTexture } from '../decor-kit.js';
import { rbox, orb, rod, ringOf, lathe, pipe, soft, dressAll, spread, skirt, canvasTex, floorSheet, sign, label, glassMat } from '../scifi-kit.js';
import { magnetPull } from '../../../shared/courses/lab.js';

const STEEL = '#9aa5ba', DARK = '#2c3344', COPPER = '#d9824a', WHITE = '#eef2f8', ACID = '#7dff4a', PINK = '#ff5ad1', BLUE = '#49c8ff', AMBER = '#ffb52e', RED = '#ff4b3e';
const flat = (extra = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, ...extra });

/** A round-bottomed cone flask with liquid, a lip and measuring marks. r is its foot radius, h its height. */
function flask(r, h, color) {
  const g = new THREE.Group();
  g.add(solid([lathe([[0, 0.1], [r * 0.93, 0.1], [r * 0.93, h * 0.12], [r * 0.52, h * 0.5], [0, h * 0.5]], color)], { mat: flat({ side: THREE.DoubleSide }), shadow: false }));
  const shell = new THREE.Mesh(new THREE.LatheGeometry([[r * 0.9, 0], [r, h * 0.05], [r, h * 0.13], [r * 0.3, h * 0.72], [r * 0.3, h * 0.94], [r * 0.4, h]].map(([a, b]) => new THREE.Vector2(a, b)), 28), glassMat('#dffbff', 0.34));
  const marks = [ringOf(0, h * 0.98, 0, r * 0.38, r * 0.05, WHITE, Math.PI / 2)];
  for (let i = 0; i < 5; i++) { const k = 0.2 + i * 0.08, rr = r * (1 - ((k - 0.13) / 0.59) * 0.7) + 0.02; marks.push(ringOf(0, h * k, 0, rr, 0.035 * Math.sqrt(r), WHITE, Math.PI / 2, 0, i % 2 ? 0.5 : 0.9)); }
  g.add(shell, solid(marks, { mat: flat(), shadow: false }));
  return g;
}
function portalView(list, p, r, color, exit) {
  const g = new THREE.Group(), n = 16, ring = [soft(new THREE.TorusGeometry(r + 0.25, 0.42, 10, 40), DARK)];
  g.position.set(p.x, p.y + r + 0.1, p.z); g.rotation.y = p.yaw;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; ring.push(rbox(Math.cos(a) * (r + 0.4), Math.sin(a) * (r + 0.4), 0, 0.9, 0.5, 1.1, i % 2 ? STEEL : COPPER, 0.1, 0, 0, a)); }
  const s = solid(ring); s.scale.setScalar(exit ? 0.86 : 1); g.add(s);
  const core = new THREE.Mesh(new THREE.TorusGeometry(r - 0.1, 0.18, 8, 40), glow(color)); core.scale.setScalar(exit ? 0.86 : 1); g.add(core);
  const swirl = new THREE.Mesh(new THREE.CircleGeometry(r * (exit ? 0.86 : 1), 44), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, c: { value: new THREE.Color(color) }, a: { value: exit ? 0.35 : 0.92 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 v; uniform float t, a; uniform vec3 c; void main(){ float r = length(v), k = sin(atan(v.y, v.x) * 3.0 + r * 9.0 - t * 5.0); float b = step(0.1, k) * 0.45 + step(0.75, k) * 0.4; gl_FragColor = vec4(mix(c * 0.45, vec3(1.0), b * (1.0 - r * 0.6)), a); }',
  }));
  g.add(swirl); list.push(swirl.material);
  return g;
}

export default function build(course) {
  const group = new THREE.Group(), add = (...o) => group.add(...o), mat = vcolMat(), Y = course.acidY, parts = [], lit = [];
  const cx = 60, cz = 138, RX = 128, RZ = 196, H = course.hole, D = course.dish, R = course.rack;

  // ---------------------------------------------------------------- floors
  const tiles = canvasTex(256, 256, (x, w) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, w); x.strokeStyle = 'rgba(20,20,60,0.3)'; x.lineWidth = 5;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = `rgba(20,20,70,${hash(i, j) * 0.13})`; x.fillRect(i * 64, j * 64, 64, 64); x.strokeRect(i * 64, j * 64, 64, 64); }
  });
  const lay = (r, color, o = {}) => { const m = floorSheet(course, r, tiles, { tile: 8, ...o }); m.material.color.set(color); add(m); };
  lay({ x0: -12.4, x1: 12.4, z0: 8, z1: 61 }, '#6f82aa'); lay({ x0: -18.4, x1: 18.4, z0: 61, z1: 104 }, '#8e80c8'); lay({ x0: 28, x1: 134.2, z0: 133.8, z1: 160.2 }, '#6f82aa'); lay({ x0: 113, x1: 129, z0: 160.2, z1: 245 }, '#8790a8');
  const petri = canvasTex(512, 512, (x) => {
    x.beginPath(); x.arc(256, 256, 255, 0, 7); x.clip(); x.fillStyle = '#54709a'; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 70; i++) { x.fillStyle = ['#6fd6b4', '#7fe08a', '#8a7ae0', '#5fb4e0'][i % 4]; x.globalAlpha = 0.45; const a = hash(i, 1) * 7, r = Math.sqrt(hash(i, 2)) * 240, s = 6 + hash(i, 3) * 22; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(256 + Math.cos(a) * r + (hash(i, k + 5) - 0.5) * s * 1.6, 256 + Math.sin(a) * r + (hash(i, k + 9) - 0.5) * s * 1.6, s * 0.6, 0, 7); x.fill(); } }
    x.globalAlpha = 0.5; x.strokeStyle = '#dff6ff'; x.lineWidth = 3; for (const r of [90, 160, 225]) { x.beginPath(); x.arc(256, 256, r, 0, 7); x.stroke(); }
  });
  add(floorSheet(course, { x0: D.x - 26, x1: D.x + 26, z0: D.z - 26, z1: D.z + 26 }, petri, { fit: true, cut: true }));
  add(skirt(course, '#4a566e', 2, COPPER));

  // ---------------------------------------------------------------- walls
  parts.push(...dressAll(ofKind(course, 'wall'), (L, h, T) => [rbox(0, h * 0.45, 0, T * 0.75, h * 0.9, L, '#55617e', 0.08), rbox(0, 0.5, 0, T, 0.5, L, DARK, 0.1), rbox(0, h - 0.35, 0, T * 1.05, 0.3, L, WHITE, 0.1), ...spread(L, 6, 0.6).map((z) => rbox(0, h * 0.5, z, T * 1.15, h, 0.8, '#7d89a8', 0.12))]));
  lit.push(...dressAll(ofKind(course, 'wall'), (L, h) => [rod(0, h + 0.02, 0, 0.26, 0.26, L, ACID, Math.PI / 2, 0, 8)]));
  parts.push(...dressAll(ofKind(course, 'bank'), (L, h, T) => { const n = Math.round(L / 2.2); return [...Array.from({ length: n }, (_, i) => rbox(0, h * 0.5, -L / 2 + ((i + 0.5) * L) / n, T, h, L / n + 0.02, i % 2 ? '#c8ff5a' : '#7a3fd0', 0.08)), rod(0, h + 0.1, 0, 0.32, 0.32, L, WHITE, Math.PI / 2)]; }));
  parts.push(...dressAll(ofKind(course, 'piperail'), (L, h) => [rod(0, h - 0.2, 0, 0.26, 0.26, L, COPPER, Math.PI / 2), rod(0, h * 0.5, 0, 0.18, 0.18, L, COPPER, Math.PI / 2), ...spread(L, 3, 0.3).map((z) => rod(0, h * 0.45, z, 0.2, 0.26, h * 0.9, STEEL))]));
  const glassDecks = ofKind(course, 'glass'), rim = instanced(glassDecks, new THREE.BoxGeometry(1, 2, 2), glassMat('#8fefff', 0.34)), rimTop = instanced(glassDecks, new THREE.BoxGeometry(1.5, 0.16, 2.02).translate(0, 0.95, 0), glow('#d8ffff'));
  rim.castShadow = rimTop.castShadow = false; add(rim, rimTop);

  // ---------------------------------------------------------------- the mixing room: a wall of three teleporters under the recipe screen
  const swirls = [];
  for (const d of ofKind(course, 'backwall')) parts.push(rbox(d.x, d.y, d.z, d.hz * 2, d.hy * 2, 1.4, '#55617e', 0.2));
  parts.push(rbox(0, 7.2, 104.4, 39, 2.2, 2.6, DARK, 0.4), rbox(0, 13.6, 105, 27, 11.6, 1.4, DARK, 0.6), rbox(0, 13.6, 104.6, 26, 10.6, 1.2, '#7d89a8', 0.5));
  for (const s of [-1, 1]) parts.push(rbox(s * 16.4, 9, 104.8, 2, 16, 2.4, '#7d89a8', 0.4), orb(s * 16.4, 17.6, 104.8, 1.1, AMBER), ...pipe([[s * 19, 1, 103], [s * 21.5, 1, 103], [s * 21.5, 13, 104], [s * 13, 15, 105]], 0.5, COPPER, { bend: 2, flange: STEEL }));
  course.portals.forEach((p) => { add(portalView(swirls, p, p.r, p.color, false)); const l = new THREE.PointLight(p.color, 45, 20, 1.6); l.position.set(p.x, 4, p.z - 3); add(l); });
  for (const t of [course.portals[0].cycle.to[0], course.portals[0].cycle.to[1]]) add(portalView(swirls, t, 2.6, t.x > 10 ? '#ffffff' : '#8f9ab8', true));
  const cv = document.createElement('canvas'); cv.width = 768; cv.height = 288;
  const screenTex = new THREE.CanvasTexture(cv); screenTex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(25, 9.4), new THREE.MeshBasicMaterial({ map: screenTex, fog: false })); screen.position.set(0, 13.6, 103.94); screen.rotation.y = Math.PI; add(screen);
  const M = course.mix;
  function drawScreen(slot, left) {
    const x = cv.getContext('2d'), [a, b] = M.recipes[slot];
    x.fillStyle = '#0c1420'; x.fillRect(0, 0, 768, 288);
    x.strokeStyle = 'rgba(125,255,74,0.12)'; x.lineWidth = 2; for (let i = 0; i < 768; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 288); x.stroke(); } for (let i = 0; i < 288; i += 32) { x.beginPath(); x.moveTo(0, i); x.lineTo(768, i); x.stroke(); }
    const beaker = (cxx, color, q) => {
      x.save(); x.translate(cxx, 128);
      x.beginPath(); x.moveTo(-18, -92); x.lineTo(-18, -36); x.lineTo(-66, 62); x.quadraticCurveTo(-72, 82, -48, 82); x.lineTo(48, 82); x.quadraticCurveTo(72, 82, 66, 62); x.lineTo(18, -36); x.lineTo(18, -92); x.closePath();
      x.save(); x.clip(); if (color) { x.fillStyle = color; x.fillRect(-80, -8, 160, 100); x.fillStyle = 'rgba(255,255,255,0.35)'; for (const [u, v, r] of [[-20, 40, 9], [14, 18, 6], [30, 56, 8]]) { x.beginPath(); x.arc(u, v, r, 0, 7); x.fill(); } } x.restore();
      x.strokeStyle = '#e8fbff'; x.lineWidth = 7; x.stroke();
      if (q) { x.fillStyle = '#ffffff'; x.font = '900 96px "Trebuchet MS", sans-serif'; x.textAlign = 'center'; x.fillText('?', 0, 70); } x.restore();
    };
    beaker(130, a); beaker(384, b); beaker(638, null, true);
    x.fillStyle = '#ffffff'; x.font = '900 92px "Trebuchet MS", sans-serif'; x.textAlign = 'center'; x.fillText('+', 257, 170); x.fillText('=', 511, 170);
    x.fillStyle = '#26334a'; x.fillRect(40, 244, 688, 20); x.fillStyle = left < 0.25 ? '#ff5a4f' : '#7dff4a'; x.fillRect(40, 244, 688 * left, 20);
    screenTex.needsUpdate = true;
  }

  // ---------------------------------------------------------------- the rack of test tubes
  const flows = [], tw = (R.z1 - R.z0) / R.n, len = R.x1 - R.x0, mx = (R.x0 + R.x1) / 2, archTop = 2 + tw / 2 + 0.5;
  course.tubes.forEach((t) => {
    const mz = (t.z0 + t.z1) / 2, r = tw / 2 - 0.12, base = 2;
    const vault = new THREE.CylinderGeometry(r, r, len, 20, 1, true, 0, Math.PI); vault.rotateZ(Math.PI / 2);
    const m = new THREE.Mesh(vault, glassMat(t.color, 0.2)); m.position.set(mx, base, mz); add(m);
    for (const x of [R.x0, mx, R.x1]) parts.push(soft(new THREE.TorusGeometry(r + 0.05, x === mx ? 0.12 : 0.28, 8, 24, Math.PI), x === mx ? WHITE : t.color, mat4(x, base, mz, 0, Math.PI / 2, 0)), ...[-1, 1].map((s) => rod(x, base / 2, mz + s * (r + 0.05), 0.2, 0.26, base, x === mx ? WHITE : t.color)));
    const s = { x0: R.x0 + 0.2, x1: R.x1 - 0.2, z0: t.z0 + 0.25, z1: t.z1 - 0.25 };
    if (t.push) {
      const tex = chevronTexture(t.push > 0 ? '#2f8a2a' : '#1c5f8f', t.push > 0 ? '#c8ff9a' : '#a8e8ff'); const f = floorSheet(course, s, tex, { tile: 5, lift: 0.07 });
      // The chevrons point along +v, so turn the sheet's texture on to the tube.
      const uv = f.geometry.attributes.uv, pos = f.geometry.attributes.position; for (let k = 0; k < uv.count; k++) uv.setXY(k, ((pos.getZ(k) - s.z0) / (s.z1 - s.z0)), (pos.getX(k) * t.push) / 5);
      add(f); flows.push({ tex, v: t.push > 0 ? 3.2 : 1.4 });
    } else {
      const goo = canvasTex(256, 64, (x) => { x.fillStyle = t.id === 'goo' ? '#e85ab8' : '#b9c4d8'; x.fillRect(0, 0, 256, 64); x.fillStyle = t.id === 'goo' ? '#ff9ade' : '#ccd6e8'; for (let k = 0; k < 16; k++) { x.beginPath(); x.ellipse(hash(k, 1) * 256, hash(k, 2) * 64, 8 + hash(k, 3) * 16, 4 + hash(k, 4) * 5, 0, 0, 7); x.fill(); } });
      add(floorSheet(course, s, goo, { tile: 6, lift: 0.07 })); if (t.id === 'goo') flows.push({ tex: goo, v: 0.02 });
    }
    const tag = sign(4.6, 1.5, (x, w, h) => label(x, w, h, { fizz: '>>> FIZZ', back: '<<< BACK', goo: 'STICKY', plain: 'WATER' }[t.id], { bg: '#121a2a', fg: t.color, size: 0.62, edge: t.color })); tag.position.set(R.x0 - 0.4, base + r + 1.1, mz); tag.rotation.y = -Math.PI / 2; add(tag);
  });
  for (const x of [R.x0 + 6, R.x1 - 6]) parts.push(rbox(x, archTop, (R.z0 + R.z1) / 2, 1.4, 0.7, R.z1 - R.z0 + 3, '#b9854a', 0.2), ...[R.z0 - 1, R.z1 + 1].map((z) => rbox(x, 1.2, z, 1.4, 11.4, 1, '#b9854a', 0.2)));
  const NB = 60, fizz = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), glow('#eaffd8', 0.7), NB); fizz.frustumCulled = false; add(fizz);

  // ---------------------------------------------------------------- the magnet bridge
  const G = course.magnet, mags = [], fields = [], B = course.bridge;
  for (let i = 0; i < G.n; i++) {
    const z = G.z0 + (i + 0.5) * G.len;
    for (const s of [-1, 1]) {
      const g = new THREE.Group(), p = [], tip = [];
      p.push(soft(new THREE.TorusGeometry(3.4, 1.15, 12, 24, Math.PI), '#d8423a', mat4(0, 0, 0, 0, 0, Math.PI / 2)));
      for (const y of [-3.4, 3.4]) { p.push(rod(1.6, y, 0, 1.15, 1.15, 3.2, '#d8423a', 0, Math.PI / 2)); tip.push(rod(3.9, y, 0, 1.2, 1.2, 1.5, '#ffffff', 0, Math.PI / 2)); }
      p.push(rbox(-2.6, -5.6, 0, 2.6, 5, 2.6, DARK, 0.3), rbox(-3.6, 0, 0, 1.6, 3, 3, STEEL, 0.3)); for (let k = -2; k <= 2; k++) p.push(ringOf(-0.4, k * 1.1 + (k < 0 ? -1 : k > 0 ? 1 : 0), 0, 1.35, 0.16, COPPER, Math.PI / 2, 0));
      const body = solid(p), tips = solid(tip, { mat: new THREE.MeshBasicMaterial({ color: '#ffffff' }) }); addOutline(body, 0.05);
      g.add(body, tips); g.position.set(121 + s * 13.6, 4.4, z); g.rotation.y = s > 0 ? Math.PI : 0; add(g); mags.push({ tips, i, s });
      parts.push(rod(121 + s * 16.2, Y + 1, z, 1.6, 2.2, 6, DARK));
    }
    const tex = chevronTexture('#3a4258', '#ffffff'), f = floorSheet(course, { x0: B.x0 + 0.5, x1: B.x1 - 0.5, z0: z - G.len / 2 + 0.7, z1: z + G.len / 2 - 0.7 }, tex, { tile: 5, lift: 0.07 });
    const uv = f.geometry.attributes.uv, pos = f.geometry.attributes.position; for (let k = 0; k < uv.count; k++) uv.setXY(k, pos.getZ(k) / 5, pos.getX(k) / 5);
    add(f); fields.push({ f, tex, i, uv, pos, dir: 1, off: 0 });
  }
  for (const z of [173, 191, 209, 227]) for (const s of [-1, 1]) parts.push(rbox(121 + s * 7.8, 0.12, z, 0.3, 0.3, 17, AMBER, 0.1));

  // ---------------------------------------------------------------- the volcano
  const C = course.cone, N2 = 9;
  const cone = floorSheet(course, { x0: H.x - 16, x1: H.x + 16, z0: H.z - 16, z1: H.z + 16 }, canvasTex(512, 512, (x) => {
    x.beginPath(); for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2, r = 226 + hash(i, 40) * 26; x.lineTo(256 + Math.cos(a) * r, 256 + Math.sin(a) * r); } x.clip(); x.fillStyle = '#8a5a3c'; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 120; i++) { x.fillStyle = i % 2 ? '#7a4d32' : '#9c6a48'; const a = hash(i, 1) * 7, r = 100 + hash(i, 2) * 160; x.save(); x.translate(256 + Math.cos(a) * r, 256 + Math.sin(a) * r); x.rotate(a); x.fillRect(-16, -5, 32 + hash(i, 3) * 20, 10); x.restore(); }
    for (let i = 0; i < N2; i++) { const a = (i / N2) * Math.PI * 2 + hash(i) * 0.4, L = 170 + hash(i, 4) * 60; x.strokeStyle = '#ff6a2a'; x.lineCap = 'round'; x.lineWidth = 26; x.beginPath(); x.moveTo(256 + Math.cos(a) * 80, 256 + Math.sin(a) * 80); x.quadraticCurveTo(256 + Math.cos(a + 0.25) * 140, 256 + Math.sin(a + 0.25) * 140, 256 + Math.cos(a + 0.1) * L, 256 + Math.sin(a + 0.1) * L); x.stroke(); x.strokeStyle = '#ffd24a'; x.lineWidth = 10; x.stroke(); }
    x.fillStyle = '#ff8a3a'; x.beginPath(); x.arc(256, 256, 104, 0, 7); x.fill(); x.fillStyle = '#5fd07a'; x.beginPath(); x.arc(256, 256, 94, 0, 7); x.fill();
  }), { fit: true, cut: true }); add(cone);
  const NF = 40, foam = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshToonMaterial({ color: '#ffb06a', gradientMap: toonGradient() }), NF); foam.frustumCulled = false; add(foam);
  const board = sign(24, 9, (x, w, h) => { x.fillStyle = '#f4ead2'; x.fillRect(0, 0, w, h); x.fillStyle = '#d8423a'; x.fillRect(0, 0, w, h * 0.3); x.fillStyle = '#ffffff'; x.font = `900 ${h * 0.2}px "Trebuchet MS", sans-serif`; x.textAlign = 'center'; x.fillText('SCIENCE FAIR', w / 2, h * 0.22); x.fillStyle = '#8a5a3c'; x.beginPath(); x.moveTo(w * 0.32, h * 0.92); x.lineTo(w * 0.45, h * 0.45); x.lineTo(w * 0.55, h * 0.45); x.lineTo(w * 0.68, h * 0.92); x.fill(); x.fillStyle = '#ff6a2a'; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(w * (0.44 + i * 0.015), h * (0.42 - (i % 3) * 0.04), h * 0.04, 0, 7); x.fill(); } x.fillStyle = '#49608a'; for (const k of [0.08, 0.74]) for (let i = 0; i < 5; i++) x.fillRect(w * k, h * (0.4 + i * 0.1), w * (0.18 - (i % 2) * 0.05), h * 0.04); }, { px: 32 });
  board.position.set(121, 9, 300.4); board.rotation.y = Math.PI; add(board); parts.push(rbox(121, 9, 301, 25, 10, 0.8, '#b9854a', 0.2), rbox(112, 0, 301.6, 1, 12, 1, '#b9854a', 0.2), rbox(130, 0, 301.6, 1, 12, 1, '#b9854a', 0.2));

  // ---------------------------------------------------------------- the electrode's gantry
  const E = course.movers.find((m) => m.part === 'electrode');
  for (const s of [-1, 1]) parts.push(rbox(E.x + s * 16.6, 5, E.z, 1.8, 18, 1.8, '#7d89a8', 0.3), rod(E.x + s * 16.6, 15, E.z, 0.7, 1, 2, WHITE), orb(E.x + s * 16.6, 16.6, E.z, 1, COPPER), ...[2, 5, 8, 11].map((y) => ringOf(E.x + s * 16.6, y, E.z, 1.5, 0.22, COPPER, Math.PI / 2)));
  parts.push(rbox(E.x, 13.3, E.z, 34, 1.3, 1.5, '#7d89a8', 0.3), rbox(E.x, 12.6, E.z, 2.6, 1.8, 2.6, DARK, 0.4));

  // ---------------------------------------------------------------- legs, vat and hall
  for (const a of course.areas) if (!a.r) { for (let x = a.x0 + 3; x <= a.x1 - 2; x += Math.max(6, (a.x1 - a.x0 - 6) / Math.max(1, Math.round((a.x1 - a.x0) / 24)))) for (let z = a.z0 + 4; z < a.z1; z += 18) parts.push(rod(x, Y - 0.5, z, 1.1, 1.5, 7, STEEL), ringOf(x, Y + 0.4, z, 1.4, 0.3, DARK, Math.PI / 2)); } else for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2; parts.push(rod(a.cx + Math.cos(t) * a.r * 0.75, Y - 0.5, a.cz + Math.sin(t) * a.r * 0.75, 1.3, 1.8, 7, STEEL)); }
  const tile = canvasTex(256, 256, (x) => { x.fillStyle = '#2f394c'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = hash(i, j + 7) > 0.8 ? '#3f6a5a' : ['#3a465c', '#364156', '#3e4b62'][(i * 3 + j) % 3]; x.fillRect(i * 64 + 3, j * 64 + 3, 58, 58); } });
  for (const [x, z, L, ry] of [[cx, cz - RZ, RX * 2, 0], [cx, cz + RZ, RX * 2, Math.PI], [cx - RX, cz, RZ * 2, Math.PI / 2], [cx + RX, cz, RZ * 2, -Math.PI / 2]]) {
    const map = tile.clone(); map.repeat.set(L / 20, 3); map.needsUpdate = true; const w = new THREE.Mesh(new THREE.PlaneGeometry(L, 60), new THREE.MeshToonMaterial({ map, gradientMap: toonGradient() })); w.position.set(x, 24, z); w.rotation.y = ry; add(w);
    const T = mat4(x, 0, z, 0, ry), put = (g, l = parts) => l.push(g.applyMatrix4(T));
    put(rbox(0, Y + 2.4, 2, L, 5.4, 4, '#4b5468', 0.4)); put(box(0, Y + 5.4, 4.1, L, 0.6, 0.5, ACID), lit);
    // Shelves of glowing jars, and pipes along the wall.
    for (const y of [10, 23]) { put(rbox(0, y, 4.5, L * 0.86, 1, 8, '#7a5540', 0.2)); for (let a = -L * 0.4; a < L * 0.4; a += 9) { const k = Math.round(a * 7 + y), h = 5 + hash(k, 1) * 3.4, r = 1.8 + hash(k, 2) * 1.3, c = [ACID, PINK, BLUE, AMBER, '#b48cff'][Math.floor(hash(k, 3) * 5)]; if (hash(k, 4) > 0.82) continue; put(lathe([[r, 0], [r, h * 0.7], [r * 0.94, h * 0.7], [0, h * 0.7]], c, a, y + 0.5, 4.5, 14), hash(k, 5) > 0.5 ? lit : parts); put(lathe([[r * 1.04, h * 0.7], [r * 1.04, h * 0.9], [r * 0.7, h], [r * 0.7, h + 0.8], [0, h + 0.8]], (px, py) => (py > y + 0.5 + h ? DARK : '#c8eef4'), a, y + 0.5, 4.5, 14)); put(rbox(a, y + 0.5 + h * 0.36, 4.5 + r, 1.9, 1.5, 0.2, '#f4ead2', 0.05)); } }
    for (const [y, c] of [[36, COPPER], [39, '#5fb46a'], [42, STEEL]]) put(rod(0, y, 2, 1, 1, L, c, 0, Math.PI / 2, 10));
    for (let a = -L / 2 + 14; a < L / 2; a += 28) put(rbox(a, 39, 2, 1.6, 9, 3, DARK, 0.3));
  }
  // Tesla coils, in pairs either side of the lanes.
  const coils = [[-42, 40], [44, 40], [70, 200], [70, 260], [160, 200], [160, 260]].map(([x, z]) => {
    parts.push(rod(x, Y + 3, z, 4.4, 5.4, 8, DARK), ringOf(x, Y + 5.6, z, 4.8, 0.35, AMBER, Math.PI / 2)); for (let i = 0; i < 14; i++) parts.push(ringOf(x, 4.4 + i * 1.05, z, 1.8, 0.5, i % 2 ? COPPER : '#b8632f', Math.PI / 2));
    parts.push(rod(x, 20, z, 0.9, 1.4, 3, STEEL), soft(new THREE.TorusGeometry(3.5, 1.35, 12, 28), WHITE, mat4(x, 22.4, z, Math.PI / 2)), orb(x, 23.6, z, 1.2, COPPER));
    return new THREE.Vector3(x, 23, z);
  });
  // A giant microscope looks down at the mixing room.
  { const g = mat4(-46, Y, 86, 0, Math.PI / 2, 0, 1.5), p = [rbox(0, 1.6, 0, 16, 3, 20, '#33405f', 1), rbox(0, 14, -7, 4, 24, 4, WHITE, 1), rbox(0, 24, -1, 4.4, 4, 15, WHITE, 1.2), rod(0, 24, 5, 2.6, 2.6, 14, '#33405f', 0.35), rod(0, 33, 1.8, 2, 2, 6, DARK, 0.35), rod(0, 15.6, 7.6, 1.5, 1, 5, COPPER, 0.1), rbox(0, 10, 4, 12, 1, 13, DARK, 0.4), rod(2.9, 12, -7, 2, 2, 1.4, COPPER, 0, Math.PI / 2), rod(-2.9, 12, -7, 2, 2, 1.4, COPPER, 0, Math.PI / 2), rbox(0, 10.7, 6, 7, 0.25, 3, '#bfefff', 0.05)]; for (const q of p) parts.push(q.applyMatrix4(g)); }
  // A burner under a boiling flask.
  parts.push(lathe([[5, 0], [5, 1.4], [1.6, 2], [1.4, 9], [1.8, 9], [1.8, 11], [1.2, 11]], STEEL, 58, Y, 88), ...[0, 2.1, 4.2].map((a) => rod(58 + Math.cos(a) * 9, Y + 9, 88 + Math.sin(a) * 9, 0.5, 0.5, 20, DARK)), ringOf(58, Y + 18.6, 88, 9, 0.5, DARK, Math.PI / 2));
  const boil = flask(9, 26, PINK); boil.position.set(58, Y + 19, 88); add(boil);
  const flame = new THREE.Group(); [['#3f8fff', 2.2, 6.4], ['#9fe0ff', 1.2, 4.4]].forEach(([c, r, h]) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 14), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, fog: false })); m.position.y = h / 2; flame.add(m); }); flame.position.set(58, Y + 11, 88); add(flame);
  // Coiled glassware joins the burner to the wall.
  { const pts = []; for (let i = 0; i <= 60; i++) pts.push(new THREE.Vector3(76 + Math.cos(i * 0.5) * 4, Y + 38 - i * 0.55, 88 + Math.sin(i * 0.5) * 4)); parts.push(...pipe([[58, Y + 44, 88], [58, Y + 48, 88], [80, Y + 48, 88], [80, Y + 38, 88]], 0.8, '#bfeaf4', { bend: 2 })); const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.7, 8), glassMat(PINK, 0.75)); add(m); }
  // DNA helix.
  const dna = new THREE.Group(), dp = []; for (let i = 0; i < 26; i++) { const a = i * 0.42, y = i * 1.7, c = Math.cos(a) * 6, s = Math.sin(a) * 6; dp.push(orb(c, y, s, 1.45, PINK), orb(-c, y, -s, 1.45, BLUE), rod(0, 0, 0, 0.4, 0.4, 12, i % 2 ? AMBER : ACID, 0, Math.PI / 2).applyMatrix4(mat4(0, y, 0, 0, -a))); }
  dna.add(solid(dp)); dna.position.set(84, Y + 4, 112); add(dna); parts.push(lathe([[9, 0], [9, 2], [6, 3.4], [0, 3.4]], DARK, 84, Y, 112));
  // Flasks: the bumpers on the lane and giant ones in the vat.
  for (const f of course.flasks) { const v = flask(f.r * 1.08, 6.4, f.color); v.position.set(f.x, 0, f.z); add(v); parts.push(ringOf(f.x, 0.2, f.z, f.r * 1.05, 0.25, DARK, Math.PI / 2)); }
  [[-38, -10, 9, 26, AMBER], [40, -8, 10, 30, '#b48cff'], [-46, 170, 11, 32, PINK], [40, 196, 12, 36, BLUE], [90, 182, 9, 27, '#ff8a3c'], [152, 170, 9, 28, ACID], [160, 120, 11, 33, BLUE], [96, 296, 10, 30, PINK], [30, 250, 14, 40, '#b48cff']].forEach(([x, z, r, h, c]) => { const v = flask(r, h, c); v.position.set(x, Y, z); add(v); });
  // A brain in a jar watches the green.
  const jar = new THREE.Group(), lumps = []; for (let i = 0; i < 34; i++) { const a = hash(i, 1) * 6.28, u = hash(i, 2) * 2 - 0.8, s = Math.sqrt(Math.max(0, 1 - u * u * 0.6)); lumps.push(orb(Math.cos(a) * s * 3, u * 2.4, Math.sin(a) * s * 3.6, 1.6, i % 2 ? '#ff9ec2' : '#f283ae')); }
  for (const s of [-1, 1]) lumps.push(orb(s * 1.7, -0.6, -4.6, 1.2, WHITE), orb(s * 1.7, -0.6, -5.6, 0.55, DARK));
  const brain = solid(lumps); brain.position.y = 9; const tank = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 15, 28), glassMat('#9dffcf', 0.25)); tank.position.y = 9;
  jar.add(brain, tank, solid([lathe([[8.6, -1], [8.6, 0.4], [8, 1.6], [7, 1.8]], DARK), lathe([[7.6, 16], [7.8, 16.4], [7.8, 17.6], [3, 19], [0, 19]], STEEL), ringOf(0, 1.6, 0, 7.4, 0.3, AMBER, Math.PI / 2), ...pipe([[0, 19, 0], [0, 23, 0], [9, 23, 0], [9, -4, 0]], 0.6, COPPER, { bend: 2 })])); jar.position.set(163, Y + 1, 292); jar.rotation.y = 0.8; add(jar);

  // ---------------------------------------------------------------- moving parts
  const posed = course.movers.map((m) => {
    const g = new THREE.Group(), p = [];
    if (m.part === 'rotor') {
      p.push(lathe([[2.6, -1.2], [2.4, 0.6], [1.7, 1.6], [1.7, 2.2], [0, 2.4]], STEEL), orb(0, 2.7, 0, 1.1, RED, 0.7), ringOf(0, 0.4, 0, 2.5, 0.25, COPPER, Math.PI / 2));
      m.boxes.slice(0, m.arms).forEach((b, k) => { const at = mat4(0, 0, 0, 0, (k / m.arms) * Math.PI * 2), c = m.len / 2 + 0.6, col = [PINK, BLUE, AMBER][k % 3]; p.push(...[rbox(0, 0.1, c, 1.4, 1.9, m.len - 1.2, WHITE, 0.4), rbox(0, 1.1, c, 0.7, 0.3, m.len - 2, col, 0.1), ...[0.5, 0.74, 0.98].flatMap((t) => [rod(0, 1.7, t * m.len, 0.55, 0.45, 2.2, col), rod(0, 2.95, t * m.len, 0.62, 0.62, 0.4, DARK)])].map((q) => q.applyMatrix4(at))); });
    } else if (m.part === 'stirrer') {
      p.push(rod(0, 0, 0, 0.85, 0.85, m.len * 2 - 1.4, '#cfeef6', 0, Math.PI / 2), orb(-m.len + 0.7, 0, 0, 0.95, PINK), orb(m.len - 0.7, 0, 0, 0.95, BLUE), rod(0, 4, 0, 0.5, 0.5, 8, STEEL), rbox(0, 0, 0, 2.4, 2.2, 2.2, DARK, 0.4), ...[-5, -2.6, 2.6, 5].map((x) => soft(new THREE.TorusGeometry(0.95, 0.16, 6, 14), WHITE, mat4(x, 0, 0, 0, Math.PI / 2))));
    } else {
      p.push(rod(0, -m.len / 2, 0, 0.26, 0.26, m.len - 1, STEEL), lathe([[1.2, 1.5], [0.8, 2.6], [0.4, 3]], COPPER, 0, -m.len, 0), orb(0, -m.len, 0, m.r * 1.1, '#e8d4ff'), ringOf(0, -m.len, 0, m.r * 1.15, 0.2, COPPER, Math.PI / 2));
      const halo = new THREE.Mesh(new THREE.IcosahedronGeometry(m.r * 1.6, 2), glow('#c04bff', 0.3)); halo.position.y = -m.len; g.add(halo);
    }
    const mesh = solid(p); addOutline(mesh, 0.05); g.add(mesh); add(g);
    return { g, m };
  });
  parts.push(rbox(0, 9.6, 82, 44, 1.2, 1.4, '#7d89a8', 0.3), ...[-1, 1].map((s) => rbox(s * 21, 3, 82, 1.6, 14, 1.8, '#7d89a8', 0.3)), rbox(0, 9.6, 82, 4, 3, 4, DARK, 0.5));

  // The acid, a slow glowing slick with bubbles.
  const acid = new THREE.Mesh(new THREE.PlaneGeometry(RX * 2, RZ * 2), new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 p; uniform float t; void main(){ float a = sin(p.x * 0.16 + t * 0.5 + sin(p.y * 0.11 + t * 0.3) * 2.0) + sin(p.y * 0.19 - t * 0.4 + sin(p.x * 0.13) * 2.0); vec3 c = mix(vec3(0.11, 0.5, 0.1), vec3(0.22, 0.75, 0.13), step(0.0, a)); c = mix(c, vec3(0.6, 1.0, 0.3), step(1.35, a)); gl_FragColor = vec4(c, 1.0); }',
  }));
  acid.rotation.x = -Math.PI / 2; acid.position.set(cx, Y, cz); add(acid);
  const NA = 90, bubbles = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshToonMaterial({ color: '#b6ff7a', transparent: true, opacity: 0.75 }), NA); bubbles.frustumCulled = false; add(bubbles);
  for (const [x, z, c, i] of [[10, 147, ACID, 90], [121, 262, '#ffb06a', 70]]) { const l = new THREE.PointLight(c, i, 60, 1.4); l.position.set(x, 14, z); add(l); }
  add(solid(parts), solid(lit, { shadow: false, mat: flat() }));

  // Lightning jumps between coils, and from the last pair to the electrode's gantry.
  const targets = [[coils[0], coils[1]], [coils[2], coils[4]], [coils[3], new THREE.Vector3(E.x - 16.6, 17, E.z)], [coils[5], new THREE.Vector3(E.x + 16.6, 17, E.z)]], SEG = 18;
  const bolts = targets.map(() => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SEG * 6 * 3), 3)); const l = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#e6d4ff', side: THREE.DoubleSide, fog: false })); l.frustumCulled = false; add(l); return l; });
  let lastStep = -1, lastBar = -1;
  const T4 = new THREE.Matrix4(), a = new THREE.Vector3(), b = new THREE.Vector3(), north = new THREE.Color('#ff5a4f'), south = new THREE.Color('#4aa3ff'), idle = new THREE.Color('#8892a8');
  return {
    group,
    update(time, tick) {
      const tk = tick ?? time * 60;
      for (const { g, m } of posed) poseMover(g, m, tk);
      for (const s of swirls) s.uniforms.t.value = time;
      acid.material.uniforms.t.value = time;
      for (const f of flows) f.tex.offset[f.v < 0.1 ? 'x' : 'y'] = f.v < 0.1 ? Math.sin(time * 0.4) * 0.1 : -(time * f.v) % 1;
      // The recipe, with a bar that runs down to the next one.
      const u = tk / 60 / M.period, bar = Math.floor((1 - (u % 1)) * 60);
      if (bar !== lastBar) { lastBar = bar; drawScreen(Math.floor(u + 1e-6) % M.recipes.length, bar / 60); }
      for (const { tips, i, s } of mags) { const k = magnetPull(i, tk) * s; tips.material.color.lerpColors(idle, k > 0 ? south : north, Math.min(1, Math.abs(k) * 1.4)); }
      for (const f of fields) {
        const k = magnetPull(f.i, tk), dir = k < 0 ? -1 : 1;
        if (dir !== f.dir) { f.dir = dir; for (let j = 0; j < f.uv.count; j++) f.uv.setY(j, (f.pos.getX(j) * dir) / 5); f.uv.needsUpdate = true; }
        f.off = (f.off + Math.abs(k) * 0.02) % 1; f.tex.offset.y = -f.off; f.f.material.color.lerpColors(idle, dir > 0 ? south : north, Math.abs(k));
      }
      flame.scale.set(1 + Math.sin(time * 13) * 0.08, 1 + Math.sin(time * 17) * 0.12, 1); dna.rotation.y = time * 0.5;
      brain.position.y = 9 + Math.sin(time * 1.2) * 0.5; brain.rotation.y = Math.sin(time * 0.4) * 0.5;
      const tube = course.tubes[2], tz = (tube.z0 + tube.z1) / 2;
      for (let i = 0; i < NB; i++) { const k = (hash(i, 5) + time * 0.4) % 1, s = 0.08 + hash(i, 6) * 0.2; fizz.setMatrixAt(i, T4.makeScale(s, s, s).setPosition(R.x0 + ((hash(i, 7) + time * 0.12) % 1) * len, 0.2 + k * 4, tz + (hash(i, 8) - 0.5) * 4.4 * (1 - k * 0.5))); }
      fizz.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < NF; i++) { const k = (hash(i, 5) + time * 0.35) % 1, an = hash(i, 6) * 6.28, r = C.r0 - 0.8 + k * 7, s = (0.25 + hash(i, 8) * 0.4) * Math.sin(k * Math.PI); foam.setMatrixAt(i, T4.makeScale(s, s, s).setPosition(H.x + Math.cos(an) * r, course.heightAt(H.x + Math.cos(an) * r, H.z + Math.sin(an) * r) + Math.sin(Math.min(1, k * 2.4) * Math.PI) * 2.2 + 0.1, H.z + Math.sin(an) * r)); }
      foam.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < NA; i++) { const q = hash(i, 5) + time * (0.12 + hash(i, 6) * 0.2), k = q % 1, n = Math.floor(q), s = (0.5 + hash(i, 7) * 1.1) * Math.sin(Math.min(1, k * 1.15) * Math.PI), x = cx - 118 + hash(i, n + 11) * 236, z = cz - 180 + hash(i, n + 23) * 360; const hid = course.maskAt(x, z) ? 0.001 : s; bubbles.setMatrixAt(i, T4.makeScale(hid, hid, hid).setPosition(x, Y + k * 1.2, z)); }
      bubbles.instanceMatrix.needsUpdate = true;
      const step = Math.floor(time * 14);
      if (step === lastStep) return;
      lastStep = step;
      bolts.forEach((l, i) => {
        l.visible = hash(Math.floor(step / 5), i) > 0.55;
        if (!l.visible) return;
        const p = l.geometry.attributes.position, [from, to] = targets[i];
        const at = (k, out) => { const w = Math.sin((k / SEG) * Math.PI) * 5; return out.lerpVectors(from, to, k / SEG).add({ x: (hash(step, k + i * 40) - 0.5) * w * 0.5, y: (hash(step, k + 90 + i) - 0.5) * w + w * 0.3, z: (hash(step, k + 170 + i) - 0.5) * w }); };
        for (let k = 0; k < SEG; k++) { at(k, a); at(k + 1, b); [[a, -1], [b, -1], [b, 1], [a, -1], [b, 1], [a, 1]].forEach(([v, s], j) => p.setXYZ(k * 6 + j, v.x, v.y + s * 0.22, v.z)); }
        p.needsUpdate = true;
      });
    },
  };
}
