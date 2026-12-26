// Haunted set: cobweb rims, little ghosts, jack-o'-lantern, manor roof, bat hearse.
import * as THREE from 'three';
import { MODEL as M } from '../model.js';
import { both, box, cone, cyl, extrudeSide, place, roundBox, sphere, strut, torus, tube } from '../geo.js';
import { merge, onRim, plate, posts, rimBarrel, taper, tint } from './kit.js';

export default {
  rims(parts) {
    parts.add('dark', rimBarrel());
    const n = 8;
    const at = (i, r) => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r, 0];
    parts.add('rim', onRim(torus(0.124, 0.011, [0, 0, 0], null, 5, 20), 0.008));
    for (let i = 0; i < n; i++) {
      parts.add('rim', onRim(strut(at(i, 0), at(i, 0.122), 0.006, 4), 0.004));
      for (const r of [0.05, 0.088]) {
        const sag = at(i + 0.5, r * 0.8); // threads droop towards the middle
        parts.add('rim', onRim(strut(at(i, r), sag, 0.005, 4), 0.004), onRim(strut(sag, at(i + 1, r), 0.005, 4), 0.004));
      }
    }
    // the spider
    parts.add('accent', onRim(sphere(0.024, [0.022, 0.016, 0.01]), 0.01), onRim(sphere(0.015, [0.044, 0.034, 0.01]), 0.01));
  },

  accessory(parts) {
    const c = [0, M.rackY + 0.21, M.rackZ];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      parts.add('orange', sphere(0.15, [c[0] + Math.cos(a) * 0.12, c[1], c[2] + Math.sin(a) * 0.1], [0.75, 1.3, 0.75]));
    }
    parts.add('leaf', tube([[0, c[1] + 0.15, c[2]], [0.01, c[1] + 0.25, c[2]], [0.07, c[1] + 0.3, c[2]]], 0.028, 5, 6));
    // carved face, glowing at whoever is behind
    const z = c[2] - 0.218;
    const tri = (x, y, s) => plate([[x - s, y - s * 0.7], [x + s, y - s * 0.7], [x, y + s]], 0.03, { z, bevel: 0 });
    parts.add('headlight', tri(-0.085, c[1] + 0.06, 0.05), tri(0.085, c[1] + 0.06, 0.05), tri(0, c[1] - 0.005, 0.026));
    parts.add('headlight', plate([[-0.14, c[1] - 0.05], [-0.08, c[1] - 0.075], [-0.05, c[1] - 0.05], [0, c[1] - 0.08], [0.05, c[1] - 0.05], [0.08, c[1] - 0.075], [0.14, c[1] - 0.05], [0.07, c[1] - 0.13], [0.02, c[1] - 0.115], [-0.02, c[1] - 0.145], [-0.07, c[1] - 0.13]], 0.03, { z: z + 0.004, bevel: 0 }));
  },

  roof(parts) {
    posts(parts, 'dark', M.roofY + 0.03, 0.03);
    const cz = -0.09;
    parts.add('dark', roundBox(1.44, 0.07, 2.0, 0.02, [0, 1.895, cz]));
    // steep mansard with a flared foot
    parts.add('roof', taper(1.36, 1.92, 1.0, 1.5, 0.2, [0, 1.93, cz]), taper(1.0, 1.5, 0.52, 1.0, 0.42, [0, 2.13, cz]));
    parts.add('dark', roundBox(0.6, 0.05, 1.08, 0.015, [0, 2.565, cz]));
    // iron cresting
    for (let i = 0; i < 6; i++) for (const x of [-0.25, 0.25]) parts.add('dark', cone(0.028, 0.13, 4, [x, 2.65, cz - 0.45 + i * 0.18]));
    // crooked chimney and dormers with a light on
    parts.add('stone', box(0.17, 0.5, 0.17, [-0.3, 2.62, -0.62], [0, 0, 0.12]), box(0.23, 0.06, 0.23, [-0.33, 2.87, -0.62], [0, 0, 0.12]));
    for (const s of [1, -1]) {
      const z = cz + s * 0.77;
      const d = plate([[-0.19, 2.02], [0.19, 2.02], [0.19, 2.28], [0, 2.46], [-0.19, 2.28]], 0.2, { z: z - s * 0.06 });
      parts.add('roof', d);
      parts.add('headlight', plate([[-0.1, 2.08], [0.1, 2.08], [0.1, 2.24], [0, 2.33], [-0.1, 2.24]], 0.03, { z: z + s * 0.045, bevel: 0 }));
      parts.add('dark', box(0.016, 0.24, 0.036, [0, 2.2, z + s * 0.048]), box(0.2, 0.016, 0.036, [0, 2.17, z + s * 0.048]));
    }
  },

  body(parts, assets) {
    // bat-wing tail fins
    const wing = extrudeSide([[-0.5, 0.62], [-0.72, 0.9], [-1.0, 1.2], [-1.5, 1.42], [-1.36, 1.16], [-1.46, 1.0], [-1.27, 0.92], [-1.3, 0.74], [-1.1, 0.72], [-1.06, 0.6]], 0.045, { x: 0, bevel: 0.012 });
    place(wing, [0.56, 0, 0], [0, -0.16, 0]);
    parts.add('paint', both(wing));
    for (const [z, y] of [[-1.46, 1.38], [-1.41, 1.0], [-1.25, 0.74]]) parts.add('accent', both(strut([0.6, 0.66, -0.58], [0.61 - z * 0.06, y, z], 0.014, 4)));
    // iron fence along the doorway and round the hood
    const rail = (x0, z0, x1, z1, y0, y1, n) => {
      parts.add('dark', both(strut([x0, y0 + 0.17, z0], [x1, y1 + 0.17, z1], 0.012, 4)), both(strut([x0, y0 + 0.05, z0], [x1, y1 + 0.05, z1], 0.012, 4)));
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const p = [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t];
        parts.add('dark', both(strut(p, [p[0], p[1] + 0.2, p[2]], 0.011, 4)), both(cone(0.026, 0.07, 4, [p[0], p[1] + 0.235, p[2]])));
      }
    };
    rail(0.635, -0.4, 0.635, 0.4, 0.3, 0.3, 8);
    // hood: a coffin-shaped lid with a gold cross-band, and two candle lanterns
    const hy = assets.surfaceY(0, 0.84, M.hoodY);
    const lid = plate([[-0.13, -0.24], [0.13, -0.24], [0.21, 0.08], [0.12, 0.24], [-0.12, 0.24], [-0.21, 0.08]], 0.08, { bevel: 0.015 });
    place(lid, [0, hy + 0.03, 0.82], [Math.PI / 2 - 0.12 + Math.PI, 0, 0]);
    parts.add('wood', lid);
    parts.add('gold', box(0.05, 0.02, 0.34, [0, hy + 0.08, 0.82], [0.12, 0, 0]), box(0.24, 0.02, 0.05, [0, hy + 0.085, 0.76], [0.12, 0, 0]));
    const ly = assets.surfaceY(0.42, 0.86, 0.78) - 0.01;
    parts.add('dark', both(cyl(0.055, 0.065, 0.03, 6, [0.42, ly + 0.015, 0.86])), both(cone(0.075, 0.1, 6, [0.42, ly + 0.25, 0.86])));
    parts.add('spook', both(cyl(0.05, 0.045, 0.17, 6, [0.42, ly + 0.115, 0.86])));
    // a bat for a hood badge
    const nz = assets.surfaceZ(0, 0.58, -1, M.noseZ);
    parts.add('accent', plate([[0, 0.6], [0.05, 0.64], [0.06, 0.6], [0.16, 0.66], [0.3, 0.63], [0.22, 0.58], [0.2, 0.53], [0.12, 0.55], [0.07, 0.5], [0, 0.47], [-0.07, 0.5], [-0.12, 0.55], [-0.2, 0.53], [-0.22, 0.58], [-0.3, 0.63], [-0.16, 0.66], [-0.06, 0.6], [-0.05, 0.64]], 0.03, { z: nz + 0.035 }));
    return {};
  },

  trail: {
    geometry() {
      const white = '#ffffff';
      const parts = [tint(new THREE.IcosahedronGeometry(0.75, 1), white), tint(new THREE.CylinderGeometry(0.75, 0.9, 0.9, 10).translate(0, -0.45, 0), white)];
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        parts.push(tint(new THREE.ConeGeometry(0.4, 0.55, 5).rotateX(Math.PI).translate(Math.cos(a) * 0.5, -1.1, Math.sin(a) * 0.5), white));
      }
      for (const x of [-0.28, 0.28]) parts.push(tint(new THREE.IcosahedronGeometry(0.16, 0).scale(1, 1.4, 1).translate(x, 0.08, -0.68), '#1b1726'));
      parts.push(tint(new THREE.IcosahedronGeometry(0.15, 0).scale(1, 1.2, 1).translate(0, -0.32, -0.74), '#1b1726'));
      return merge(parts);
    },
    align: true, // upright, looking back at whoever is chasing
    rate: 17, life: [1.0, 1.5], size: [0.13, 0.22], speed: 1.4, spread: 1.3, rise: 1.3, drag: 1.4, spin: 0,
    scale: (t) => (t < 0.15 ? t / 0.15 : 1 - ((t - 0.15) / 0.85) ** 2),
    colour: (t, p, base, out) => out.set('#ffffff').lerp(base, 0.25 + 0.6 * t),
  },
};
