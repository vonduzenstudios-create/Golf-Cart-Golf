// Code-built props scattered round the Haunted Manor hole: gravestones and jack-o'-lanterns.
import * as THREE from 'three';
import { paint, merge, mat4 } from './toon.js';

const cyl = (rt, rb, h, seg = 6) => new THREE.CylinderGeometry(rt, rb, h, seg);
const cone = (r, h, seg = 7) => new THREE.ConeGeometry(r, h, seg);
const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const STONE = ['#8f8ca3', '#a09cb0', '#7d7a92'];
const MOSS = '#5e7a4a';
const GLOW = '#ffcf4a';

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

export const HAUNTED_BUILDERS = { grave, pumpkin };
export const HAUNTED_VARIANTS = { grave: 3, pumpkin: 3 };
