// Code-built props for the Haunted Manor mini golf hole: gravestones, a crypt, jack-o'-lanterns, ghosts,
// an iron fence and the manor itself. Sizes match the colliders in shared/courses/haunted.js.
import * as THREE from 'three';
import { paint, merge, mat4 } from './toon.js';

const cyl = (rt, rb, h, seg = 6) => new THREE.CylinderGeometry(rt, rb, h, seg);
const cone = (r, h, seg = 7) => new THREE.ConeGeometry(r, h, seg);
const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const STONE = ['#8f8ca3', '#a09cb0', '#7d7a92'];
const MOSS = '#5e7a4a';
const GLOW = '#ffcf4a';

/** A triangular gable, `w` wide at the base, `h` tall, `d` deep, base centred on the origin. */
function gable(w, h, d) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.lineTo(-w / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2);
  return g;
}

function grave(v) {
  const c = STONE[v % 3];
  if (v % 3 === 1) {
    // Celtic cross.
    return merge([
      paint(box(2.6, 0.6, 1.4), c, mat4(0, 0.1, 0)),
      paint(box(0.9, 4.4, 0.8), c, mat4(0, 2.4, 0)),
      paint(box(3.0, 0.8, 0.8), c, mat4(0, 3.3, 0)),
      paint(new THREE.TorusGeometry(0.8, 0.18, 4, 10), c, mat4(0, 3.3, 0)),
      paint(box(1.0, 0.3, 0.9), MOSS, mat4(0.1, 0.5, 0)),
    ]);
  }
  if (v % 3 === 2) {
    // Obelisk.
    return merge([
      paint(box(3.0, 0.9, 1.0), c, mat4(0, 0.25, 0)),
      paint(box(2.2, 0.6, 0.85), c, mat4(0, 0.9, 0)),
      paint(cyl(0.45, 0.85, 3.4, 4), c, mat4(0, 2.9, 0, 0, Math.PI / 4, 0, 1, 1, 0.7)),
      paint(cone(0.5, 0.7, 4), c, mat4(0, 4.95, 0, 0, Math.PI / 4, 0, 1, 1, 0.7)),
    ]);
  }
  // Rounded headstone with an engraved cross and moss.
  return merge([
    paint(box(3.2, 2.6, 0.8), c, mat4(0, 1.0, 0)),
    paint(cyl(1.6, 1.6, 0.8, 10), c, mat4(0, 2.3, 0, Math.PI / 2, 0, 0)),
    paint(box(0.25, 1.4, 0.1), '#55526a', mat4(0, 2.1, 0.42)),
    paint(box(0.9, 0.25, 0.1), '#55526a', mat4(0, 2.4, 0.42)),
    paint(box(3.4, 0.4, 1.2), MOSS, mat4(0, -0.1, 0)),
  ]);
}

function crypt() {
  const c = '#8a86a0', dark = '#3a3448';
  const parts = [
    paint(box(7.4, 0.6, 8.6), '#6f6b84', mat4(0, -0.1, 0)),
    paint(box(6.4, 5.0, 7.6), c, mat4(0, 2.5, 0)),
    paint(gable(7.6, 2.6, 8.4), '#5a5470', mat4(0, 5.0, 0)),
    paint(box(2.4, 3.4, 0.3), dark, mat4(0, 1.7, -3.85)),
    paint(box(0.5, 2.0, 0.5), c, mat4(0, 8.4, -3.2)), paint(box(1.4, 0.5, 0.5), c, mat4(0, 8.8, -3.2)),
  ];
  for (const sx of [-1, 1]) parts.push(paint(cyl(0.4, 0.45, 5, 8), '#b3afc4', mat4(sx * 2.6, 2.5, -4.1)));
  return merge(parts);
}

function pumpkin(v) {
  // A giant jack-o'-lantern: ribbed, squat, with a glowing face on its front (+z).
  const o = ['#f07c1e', '#e8691a', '#f58c2a'][v % 3];
  const parts = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    parts.push(paint(ico(1.55, 1), i % 2 ? o : '#d85f16', mat4(Math.cos(a) * 1.0, 1.9, Math.sin(a) * 1.0, 0, -a, 0, 1.0, 1.25, 0.8)));
  }
  parts.push(paint(cyl(0.22, 0.32, 1.0, 5), '#4d6b2a', mat4(0.1, 3.9, 0, 0.2, 0, 0.15)));
  parts.push(paint(cone(0.42, 0.55, 3), GLOW, mat4(-0.75, 2.4, 2.25, Math.PI / 2, 0, 0)));
  parts.push(paint(cone(0.42, 0.55, 3), GLOW, mat4(0.75, 2.4, 2.25, Math.PI / 2, 0, 0)));
  parts.push(paint(box(1.9, 0.38, 0.4), GLOW, mat4(0, 1.45, 2.3)));
  for (const sx of [-0.55, 0.15]) parts.push(paint(box(0.32, 0.25, 0.42), '#2a1a10', mat4(sx + 0.2, 1.62, 2.32)));
  return merge(parts);
}

function ghost(v) {
  const parts = [
    paint(ico(1.0, 1), '#eef1ff', mat4(0, 2.0, 0)),
    paint(cone(1.3, 2.4, 9, true), '#e3e7fb', mat4(0, 0.6, 0, Math.PI, v * 0.7, 0)),
    paint(ico(0.18), '#1b1726', mat4(-0.35, 2.1, 0.85)), paint(ico(0.18), '#1b1726', mat4(0.35, 2.1, 0.85)),
    paint(ico(0.22), '#1b1726', mat4(0, 1.6, 0.9, 0, 0, 0, 1, 1.4, 0.6)),
  ];
  for (const sx of [-1, 1]) parts.push(paint(cone(0.3, 1.2, 5), '#e3e7fb', mat4(sx * 1.05, 1.4, 0.2, 0, 0, sx * 1.9)));
  return merge(parts);
}

function fence(v) {
  const c = '#2c2836';
  const parts = [paint(box(0.12, 0.12, 4.2), c, mat4(0, 0.6, 0)), paint(box(0.12, 0.12, 4.2), c, mat4(0, 2.0, 0))];
  for (let i = 0; i < 6; i++) {
    const z = -1.75 + i * 0.7, h = 2.3 + ((i + v) % 2) * 0.25;
    parts.push(paint(box(0.1, h, 0.1), c, mat4(0, h / 2, z, 0, 0, (((i * 7 + v) % 5) - 2) * 0.03)));
    parts.push(paint(cone(0.14, 0.4, 4), c, mat4(0, h + 0.2, z)));
  }
  parts.push(paint(box(0.3, 2.9, 0.3), '#3b3648', mat4(0, 1.45, -2.1)));
  return merge(parts);
}

// The manor, centred on its hall at floor level. Hall: 20 m wide (x), 44 m long (z), walls 9 m.
function manor() {
  const W = 10, L = 22, H = 9;
  const wall = '#5a4d6e', trim = '#3a3049', roof = '#2b2338', win = GLOW, wood = '#6b4f3e';
  const parts = [];
  // Foundation the house stands on, so the mound under it never shows through.
  parts.push(paint(box(2 * W + 12, 6, 2 * L + 4), '#4a4258', mat4(0, -3.2, 0)));
  for (const sx of [-1, 1]) {
    parts.push(paint(box(1, H + 2, 2 * L + 1), wall, mat4(sx * (W + 0.5), H / 2 - 1, 0)));
    // Windows along the outside of the hall, with shutters hanging off them.
    for (let i = -2; i <= 2; i++) {
      parts.push(paint(box(0.3, 2.6, 2.2), win, mat4(sx * (W + 1.05), 4.6, i * 8)));
      parts.push(paint(box(0.2, 2.9, 0.4), trim, mat4(sx * (W + 1.1), 4.6, i * 8 - 1.3)));
      parts.push(paint(box(0.2, 2.9, 0.4), trim, mat4(sx * (W + 1.1), 4.4, i * 8 + 1.4, 0.25, 0, 0)));
      parts.push(paint(box(0.3, 0.3, 2.6), trim, mat4(sx * (W + 1.1), 6.0, i * 8)));
    }
    for (const sz of [-1, 1]) {
      // Facade wings either side of each door, with an upstairs window.
      parts.push(paint(box(7, H + 4, 1), wall, mat4(sx * (W + 4.5), H / 2 - 2, sz * L)));
      parts.push(paint(box(2.0, 2.4, 0.3), win, mat4(sx * (W + 4.2), 5.2, sz * (L + 0.55))));
      parts.push(paint(box(0.6, 7.5, 0.6), wood, mat4(sx * (W - 0.2), 3.0, sz * (L + 0.7)))); // door posts
    }
  }
  for (const sz of [-1, 1]) {
    parts.push(paint(box(2 * W, 3, 1), trim, mat4(0, H - 1, sz * L)));
    parts.push(paint(gable(2 * W + 12, 7, 1), wall, mat4(0, H, sz * L)));
    parts.push(paint(ico(1.0, 1), win, mat4(0, H + 3, sz * (L + 0.4), 0, 0, 0, 1, 1, 0.3))); // round attic window
  }
  // Roof slabs (match the colliders) and a ridge beam.
  const span = W + 6, rise = 7, slope = Math.atan2(rise, span), w = Math.hypot(span, rise);
  for (const sx of [-1, 1]) parts.push(paint(box(w, 0.8, 2 * L + 6), roof, mat4(sx * span / 2, H + 1 + rise / 2, 0, 0, 0, -sx * slope)));
  parts.push(paint(box(0.8, 0.8, 2 * L + 7), trim, mat4(0, H + 1 + rise, 0)));
  // Chimney and a crooked tower on the front corner.
  parts.push(paint(box(2.2, 7, 2.2), '#6d5a5a', mat4(6, H + 7, 10)));
  parts.push(paint(cyl(4, 4.4, 22, 8), wall, mat4(-(W + 5), 7, -(L - 3))));
  parts.push(paint(cone(5.2, 9, 8), roof, mat4(-(W + 5), 22.5, -(L - 3), 0.08, 0, 0.06)));
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + 0.4;
    parts.push(paint(box(1.4, 2.2, 0.3), win, mat4(-(W + 5) + Math.cos(a) * 4.05, 13, -(L - 3) + Math.sin(a) * 4.05, 0, -a + Math.PI / 2, 0)));
  }
  // Inside: cobwebby beams across the hall and a few candles along the walls.
  for (let i = -2; i <= 2; i++) parts.push(paint(box(2 * W, 0.5, 0.5), wood, mat4(0, H - 1.4, i * 8 + 4)));
  for (const sx of [-1, 1]) for (let i = -2; i <= 2; i++) {
    parts.push(paint(cyl(0.12, 0.12, 0.6, 5), '#efe6cf', mat4(sx * (W - 0.2), 4.2, i * 8 + 4)));
    parts.push(paint(cone(0.1, 0.25, 4), GLOW, mat4(sx * (W - 0.2), 4.65, i * 8 + 4)));
  }
  return merge(parts);
}

export const HAUNTED_BUILDERS = { grave, crypt, pumpkin, ghost, fence, manor };
export const HAUNTED_VARIANTS = { grave: 3, crypt: 1, pumpkin: 3, ghost: 3, fence: 4, manor: 1 };
