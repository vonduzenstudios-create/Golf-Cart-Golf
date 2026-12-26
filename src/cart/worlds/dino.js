// Dinosaur set: ammonite fossils, old bones, hatchling, spiny plates, T. rex.
import * as THREE from 'three';
import { MODEL as M } from '../model.js';
import { both, box, cone, extrudeSide, latheX, mirrorX, place, roundBox, sphere, strut, tube } from '../geo.js';
import { eye, merge, onRim, popScale, teeth, tint } from './kit.js';

export default {
  rims(parts) {
    // a slab of rock with an ammonite in it
    parts.add('stone', latheX([[0.03, 0.0], [0.03, 0.14], [0.07, 0.136], [0.078, 0.0]], 11, true));
    const at = (t) => {
      const a = t * Math.PI * 2 * 2.3;
      const r = 0.012 + 0.088 * t ** 1.25;
      return [Math.cos(a) * r, Math.sin(a) * r, 0];
    };
    const n = 26;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const [x, y] = at(t);
      parts.add('rim', onRim(sphere(0.009 + 0.024 * t, [x, y, 0], [1, 1, 0.8], 0), 0.012));
    }
  },

  accessory(parts) {
    const y = M.rackY;
    const z = M.rackZ;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      parts.add(i % 3 ? 'wood' : 'sand', strut([Math.cos(a) * 0.3, y + 0.03 + (i % 2) * 0.07, z + Math.sin(a) * 0.19], [Math.cos(a + 0.9) * 0.3, y + 0.1 - (i % 2) * 0.05, z + Math.sin(a + 0.9) * 0.19], 0.032, 5));
    }
    // lower shell with a jagged edge, baby inside, top shell as a hat
    parts.add('bone', sphere(0.17, [0, y + 0.19, z], [1, 0.95, 0.95]));
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      parts.add('bone', cone(0.055, 0.1, 4, [Math.cos(a) * 0.145, y + 0.31, z + Math.sin(a) * 0.14]));
    }
    for (const [x, dy, dz] of [[0.1, 0.17, -0.125], [-0.07, 0.12, -0.14], [0.0, 0.23, -0.16], [-0.14, 0.22, -0.07]]) parts.add('leaf', sphere(0.028, [x, y + dy, z + dz], null, 0));
    parts.add('leaf', sphere(0.115, [0, y + 0.4, z], [1, 1, 1]), sphere(0.075, [0, y + 0.37, z - 0.1], [1, 0.7, 1.1]));
    for (const s of [-1, 1]) {
      eye(parts, [s * 0.062, y + 0.45, z - 0.075], 0.036, [s * 0.2, 0, -1]);
      parts.add('dark', sphere(0.009, [s * 0.025, y + 0.395, z - 0.178], null, 0));
      parts.add('leaf', strut([s * 0.09, y + 0.3, z - 0.1], [s * 0.12, y + 0.34, z - 0.2], 0.02, 5));
    }
    parts.add('bone', cone(0.115, 0.1, 9, [0.02, y + 0.535, z + 0.01], [0.1, 0, -0.18]));
    // an egg waiting its turn
    parts.add('bone', sphere(0.085, [0.24, y + 0.15, z + 0.02], [1, 1.25, 1]), sphere(0.08, [-0.25, y + 0.14, z - 0.02], [1, 1.25, 1]));
  },

  roof(parts, assets) {
    parts.add('roof', assets.body.roofTop.clone());
    // bone posts with knuckles
    for (const [z0, y0, z1] of [[M.strutFront.baseZ, M.strutFront.baseY, M.strutFront.topZ], [M.strutRear.z, M.strutRear.baseY, M.strutRear.z]]) {
      parts.add('bone', both(strut([0.54, y0 - 0.05, z0], [0.54, 1.86, z1], 0.03, 6)));
      for (const [y, z] of [[1.8, z1]]) parts.add('bone', both(sphere(0.05, [0.51, y, z])), both(sphere(0.05, [0.57, y, z])));
    }
    // two staggered rows of stegosaurus plates
    const plates = [[-0.86, 0.2], [-0.6, 0.3], [-0.32, 0.39], [-0.02, 0.42], [0.28, 0.35], [0.54, 0.25]];
    plates.forEach(([z, h], i) => {
      const w = h * 0.42;
      const g = extrudeSide([[z - w, 1.9], [z + w, 1.9], [z + w * 1.15, 1.9 + h * 0.45], [z - w * 0.1, 1.9 + h], [z - w * 1.05, 1.9 + h * 0.5]], 0.05, { bevel: 0.014 });
      const s = i % 2 ? 1 : -1;
      parts.add('accent', place(g, [s * 0.16, 0, 0]));
    });
    for (const [x, z, r] of [[0.42, 0.4, 0.11], [-0.44, 0.1, 0.13], [0.45, -0.35, 0.14], [-0.4, -0.72, 0.1], [-0.42, 0.62, 0.08]]) parts.add('leaf', sphere(r, [x, 1.915, z], [1, 0.12, 1]));
    // thagomizer
    for (const s of [-1, 1]) for (const z of [-0.88, -0.98]) parts.add('bone', cone(0.035, 0.26, 5, [s * 0.36, 1.99, z - 0.09], [-0.9, 0, -s * 0.5]));
  },

  body(parts) {
    // upper jaw over the hood, lower jaw as the bumper
    const n = M.noseZ;
    parts.add('paint', extrudeSide([[0.62, 0.78], [0.78, 1.0], [0.98, 0.98], [n + 0.16, 0.9], [n + 0.4, 0.86], [n + 0.45, 0.74], [n + 0.4, 0.64], [0.95, 0.64]], 0.86, { bevel: 0.06, smooth: true }));
    parts.add('paint', extrudeSide([[0.95, 0.32], [n + 0.26, 0.3], [n + 0.35, 0.38], [n + 0.3, 0.45], [0.95, 0.45]], 0.78, { bevel: 0.04, smooth: true }));
    parts.add('red', roundBox(0.6, 0.05, 0.36, 0.02, [0, 0.46, n + 0.06], [-0.05, 0, 0]));
    parts.add('dark', box(0.72, 0.2, 0.06, [0, 0.55, n + 0.0]));
    for (const s of [-1, 1]) {
      teeth(parts, [s * 0.38, 0.65, n - 0.05], [s * 0.36, 0.65, n + 0.33], 5, 0.1, -1);
      teeth(parts, [s * 0.34, 0.44, n - 0.02], [s * 0.32, 0.44, n + 0.25], 4, 0.085, 1);
    }
    teeth(parts, [-0.26, 0.65, n + 0.39], [0.26, 0.65, n + 0.39], 4, 0.11, -1);
    teeth(parts, [-0.22, 0.44, n + 0.3], [0.22, 0.44, n + 0.3], 3, 0.085, 1);
    parts.add('dark', both(sphere(0.024, [0.13, 0.85, n + 0.41], [1, 0.7, 0.8], 0)));
    // brows and eyes
    for (const s of [-1, 1]) {
      eye(parts, [s * 0.34, 1.0, 0.92], 0.095, [s * 0.45, 0, 1]);
      parts.add('accent', place(roundBox(0.24, 0.06, 0.2, 0.025), [s * 0.33, 1.085, 0.91], [0.18, 0, s * -0.3]));
    }
    // spine down the hood
    for (const [z, y] of [[0.74, 1.02], [0.9, 1.02], [1.06, 0.97]]) parts.add('accent', cone(0.06, 0.13, 4, [0, y + 0.03, z], [-0.35, 0, 0]));
    // little arms (of course), hind claws and a tail
    const arm = tube([[0.6, 0.44, 0.44], [0.74, 0.4, 0.5], [0.73, 0.34, 0.62]], 0.04, 6, 8);
    parts.add('paint', arm, mirrorX(arm));
    for (const dy of [-0.025, 0.02]) parts.add('bone', both(cone(0.016, 0.07, 4, [0.73, 0.335 + dy, 0.68], [Math.PI / 2, 0, 0])));
    parts.add('paint', tube([[0, 0.5, -1.02], [0, 0.52, -1.25], [0, 0.6, -1.42]], 0.15, 8, 8), tube([[0, 0.58, -1.38], [0.02, 0.72, -1.55], [0.1, 0.92, -1.6]], 0.085, 7, 8), cone(0.085, 0.22, 7, [0.13, 1.03, -1.6], [0, 0, -0.35]));
    for (const [y, z] of [[0.71, -1.2], [0.78, -1.38], [0.88, -1.56]]) parts.add('accent', cone(0.05, 0.13, 4, [0, y, z - 0.03], [-0.75, 0, 0]));
    for (const z of [-0.28, -0.05, 0.18]) parts.add('accent', both(roundBox(0.02, 0.2, 0.085, 0.008, [0.61, 0.38, z], [0.25, 0, 0])));
    return { exhausts: [[-0.32, 0.3, -1.25], [0.32, 0.3, -1.25]] };
  },

  trail: {
    geometry() {
      const g = [new THREE.CylinderGeometry(0.22, 0.22, 1.6, 6)];
      for (const y of [-0.85, 0.85]) for (const x of [-0.25, 0.25]) g.push(new THREE.IcosahedronGeometry(0.36, 0).translate(x, y, 0));
      return merge(g.map((b) => tint(b, '#ffffff')));
    },
    rate: 40, life: [0.8, 1.2], size: [0.1, 0.16], speed: 2.4, spread: 1.5, rise: 2.4, gravity: 7, drag: 1.3, spin: 12,
    scale: popScale,
    colour: (t, p, base, out, tmp) => out.copy(base).lerp(tmp.set('#cdb588'), 0.5 * (p.seed * 7 % 1)),
  },
};
