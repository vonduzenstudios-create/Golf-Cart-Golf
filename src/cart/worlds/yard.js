// Yard set: daisy wheels, butterflies, garden gnome, rose arbour, lawn mower.
import * as THREE from 'three';
import { MODEL as M } from '../model.js';
import { both, box, cone, cyl, extrudeSide, latheX, roundBox, sphere, strut, torus, tube } from '../geo.js';
import { merge, onRim, plate, posts, rimBarrel, tint } from './kit.js';

/** Five round petals and a yellow middle, facing +Z. */
function blossom(parts, material, [x, y, z], r) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    parts.add(material, sphere(r * 0.55, [x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, z], [1, 1, 0.55], 0));
  }
  parts.add('gold', sphere(r * 0.36, [x, y, z + r * 0.2], null, 0));
}

export default {
  rims(parts) {
    parts.add('leaf', rimBarrel());
    for (let i = 0; i < 10; i++) {
      const petal = sphere(0.05, [0.082, 0, 0], [1.05, 0.52, 0.28]);
      petal.rotateZ((i / 10) * Math.PI * 2);
      parts.add('rim', onRim(petal, 0.004 + (i % 2) * 0.012));
    }
    parts.add('gold', onRim(sphere(0.044, [0, 0, 0], [1, 1, 0.6]), 0.02));
  },

  accessory(parts) {
    const y = M.rackY;
    const z = M.rackZ - 0.02;
    // he faces backwards, waving at traffic
    parts.add('dark', both(sphere(0.07, [0.08, y + 0.04, z - 0.05], [1, 0.65, 1.4])));
    parts.add('aqua', cyl(0.11, 0.17, 0.27, 9, [0, y + 0.18, z]));
    parts.add('dark', cyl(0.158, 0.162, 0.045, 9, [0, y + 0.13, z]));
    parts.add('gold', box(0.06, 0.055, 0.02, [0, y + 0.13, z - 0.16]));
    parts.add('skin', sphere(0.11, [0, y + 0.38, z]), sphere(0.034, [0, y + 0.37, z - 0.12]));
    parts.add('white', cone(0.115, 0.26, 7, [0, y + 0.25, z - 0.075], [Math.PI - 0.12, 0, 0]), both(sphere(0.045, [0.045, y + 0.345, z - 0.1], [1.2, 0.6, 0.7])));
    parts.add('dark', both(sphere(0.014, [0.042, y + 0.41, z - 0.1], null, 0)));
    parts.add('red', cone(0.13, 0.36, 9, [0, y + 0.6, z], [0.08, 0, 0]));
    parts.add('aqua', strut([-0.1, y + 0.27, z], [-0.2, y + 0.17, z - 0.06], 0.036, 6), strut([0.1, y + 0.27, z], [0.23, y + 0.4, z - 0.03], 0.036, 6));
    parts.add('skin', sphere(0.04, [-0.21, y + 0.15, z - 0.07]), sphere(0.042, [0.25, y + 0.43, z - 0.035]));
  },

  roof(parts) {
    posts(parts, 'roof', M.roofY + 0.03, 0.034, 4);
    for (const s of [-1, 1]) parts.add('roof', box(0.06, 0.08, 2.06, [s * 0.56, 1.9, -0.09]));
    // slats with shaped ends
    const n = 8;
    for (let i = 0; i < n; i++) {
      const z = -1.03 + (i / (n - 1)) * 1.88;
      parts.add('roof', plate([[-0.78, 1.97], [-0.72, 1.935], [0.72, 1.935], [0.78, 1.97], [0.78, 2.015], [-0.78, 2.015]], 0.055, { z, bevel: 0.006 }));
    }
    // climbing roses over the top and down the back posts
    const vine = [[-0.56, 0.95, -0.95], [-0.6, 1.4, -0.9], [-0.54, 1.86, -0.94], [-0.5, 2.04, -0.7], [-0.2, 2.06, -0.3], [0.3, 2.05, 0.1], [0.55, 2.05, 0.5], [0.58, 1.9, 0.68], [0.56, 1.55, 0.62]];
    parts.add('leaf', tube(vine, 0.022, 5, 40), tube([[0.56, 1.1, -0.95], [0.6, 1.5, -0.88], [0.54, 1.95, -0.92], [0.4, 2.05, -0.6], [0.1, 2.05, -0.75], [-0.4, 2.05, -0.5]], 0.02, 5, 26));
    const leaves = [[-0.5, 2.05, -0.8, 0.14], [-0.25, 2.07, -0.45, 0.13], [0.05, 2.07, -0.15, 0.15], [0.35, 2.06, 0.15, 0.13], [0.55, 2.03, 0.5, 0.15], [0.5, 2.03, -0.75, 0.15], [0.2, 2.06, -0.7, 0.12], [-0.58, 1.62, -0.92, 0.1], [0.58, 1.55, -0.92, 0.1], [-0.55, 2.02, 0.55, 0.12], [-0.57, 1.25, -0.93, 0.08], [0.57, 1.7, 0.62, 0.09]];
    leaves.forEach(([x, y, z, r], i) => {
      parts.add('leaf', sphere(r, [x, y, z], [1.15, 0.6, 1.1], 0));
      const s = Math.sign(x) || 1;
      blossom(parts, i % 3 === 1 ? 'white' : 'pink', [x + (i % 2 ? 0.05 : -0.04), y + r * 0.3, z + r * 0.85], 0.062);
      parts.add('pink', sphere(0.052, [x + s * r * 0.8, y + r * 0.35, z - r * 0.3], null, 0));
    });
  },

  body(parts, assets) {
    // cutting deck slung under the nose with a striped reel
    const z = M.noseZ + 0.16;
    parts.add('paint', extrudeSide([[z - 0.26, 0.42], [z - 0.02, 0.46], [z + 0.15, 0.36], [z + 0.16, 0.24], [z + 0.1, 0.24], [z + 0.06, 0.32], [z - 0.26, 0.32]], 1.34, { bevel: 0.015, smooth: true }));
    parts.add('metal', cyl(0.085, 0.085, 1.2, 8, [0, 0.17, z - 0.02], [0, 0, Math.PI / 2]));
    for (let i = 0; i < 9; i++) parts.add('dark', box(0.022, 0.2, 0.2, [-0.56 + i * 0.14, 0.17, z - 0.02], [i * 0.5, 0, 0]));
    parts.add('dark', both(latheX([[-0.03, 0.02], [-0.03, 0.12], [0.03, 0.12], [0.03, 0.02]], 10).translate(0.68, 0.13, z - 0.02)));
    // engine block with a pull cord on the hood
    const hy = assets.surfaceY(0, 0.82, M.hoodY) - 0.02;
    parts.add('dark', roundBox(0.36, 0.14, 0.34, 0.03, [0, hy + 0.07, 0.8]));
    parts.add('metal', cyl(0.14, 0.15, 0.07, 12, [0, hy + 0.17, 0.8]));
    parts.add('gold', torus(0.045, 0.014, [0.16, hy + 0.2, 0.68], [0, 0.6, 0], 5, 10));
    parts.add('metal', tube([[-0.18, hy + 0.08, 0.86], [-0.3, hy + 0.1, 0.86], [-0.32, hy + 0.24, 0.84]], 0.03, 6, 8));
    // picket fence down both sides
    const picket = (pz, y0, h) => extrudeSide([[pz - 0.036, y0], [pz + 0.036, y0], [pz + 0.036, y0 + h - 0.045], [pz, y0 + h], [pz - 0.036, y0 + h - 0.045]], 0.024, { x: 0.65, bevel: 0.004 });
    for (let i = 0; i < 9; i++) parts.add('white', both(picket(-0.42 + i * 0.105, 0.22, 0.3)));
    parts.add('white', both(box(0.02, 0.035, 0.94, [0.633, 0.29, 0])), both(box(0.02, 0.035, 0.94, [0.633, 0.41, 0])));
    for (const [fz, fy] of [[-0.3, 0.2], [0.12, 0.23], [0.36, 0.19]]) {
      for (const s of [-1, 1]) {
        const f = new Map();
        const bag = { add(m, ...g) { f.set(m, [...(f.get(m) || []), ...g]); } };
        blossom(bag, fz > 0 ? 'pink' : 'orange', [0, 0, 0], 0.05);
        for (const [m, list] of f) parts.add(m, list.map((g) => g.rotateY((s * Math.PI) / 2).translate(s * 0.68, fy + 0.06, fz)));
        parts.add('leaf', sphere(0.05, [s * 0.665, fy - 0.02, fz], [0.5, 0.7, 1.4], 0));
      }
    }
    // grass catcher on the tail, overflowing
    const tz = M.tailZ - 0.08;
    parts.add('dark', roundBox(0.78, 0.3, 0.2, 0.05, [0, 0.45, tz]));
    for (let i = 0; i < 8; i++) parts.add('leaf', sphere(0.085, [-0.31 + i * 0.09, 0.61 + (i % 2) * 0.025, tz], [1, 0.8, 1], 0));
    return { exhausts: [[-0.3, 0.42, -1.36], [0.3, 0.42, -1.36]] };
  },

  trail: {
    geometry() {
      const g = [tint(new THREE.BoxGeometry(0.16, 0.16, 1.3), '#2a2a33')];
      for (const s of [-1, 1]) {
        g.push(tint(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 7).rotateZ(s * 0.5).translate(s * 0.72, 0.38, 0.35), '#ffffff'));
        g.push(tint(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 7).rotateZ(s * 0.5).translate(s * 0.55, 0.3, -0.5), '#fff0c0'));
        g.push(tint(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 6).rotateZ(s * 0.5).translate(s * 0.86, 0.46, 0.4), '#3a2f45'));
      }
      return merge(g);
    },
    rate: 24, life: [1.0, 1.6], size: [0.1, 0.16], speed: 1.6, spread: 2.0, rise: 1.9, drag: 1.5, spin: 3,
    // the size flutters, which reads as beating wings
    scale: (t) => (t > 0.8 ? (1 - t) / 0.2 : Math.min(1, t * 8)) * (0.82 + 0.18 * Math.sin(t * 70)),
    colour: (t, p, base, out) => { out.copy(base); out.offsetHSL(Math.floor(p.seed * 5) / 5, 0, 0.05); },
  },
};
