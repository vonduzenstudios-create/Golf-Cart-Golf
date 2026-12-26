// Egypt set: sun discs, scarabs, temple cat, pyramid, sun chariot.
import * as THREE from 'three';
import { MODEL as M } from '../model.js';
import { both, box, cone, cyl, extrudeSide, latheX, place, roundBox, sphere, torus, tube } from '../geo.js';
import { merge, onRim, plate, popScale, posts, rimBarrel, taper, tint } from './kit.js';

export default {
  rims(parts) {
    parts.add('dark', rimBarrel());
    parts.add('rim', latheX([[0.05, 0.0], [0.05, 0.07], [0.095, 0.062], [0.108, 0.0]], 16));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = i % 2 ? 0.115 : 0.138;
      const w = 0.17;
      parts.add('rim', onRim(plate([[Math.cos(a - w) * 0.066, Math.sin(a - w) * 0.066], [Math.cos(a + w) * 0.066, Math.sin(a + w) * 0.066], [Math.cos(a) * r, Math.sin(a) * r]], 0.02, { bevel: 0.003 }), 0.006));
    }
    parts.add('accent', onRim(torus(0.128, 0.009, [0, 0, 0], null, 5, 20), 0.004), onRim(sphere(0.022, [0, 0, 0], [1, 1, 0.5]), 0.04));
  },

  accessory(parts) {
    const y = M.rackY;
    const z = M.rackZ;
    parts.add('sand', roundBox(0.46, 0.09, 0.38, 0.012, [0, y + 0.045, z]));
    parts.add('gold', box(0.47, 0.025, 0.39, [0, y + 0.085, z]));
    // seated cat, facing back
    parts.add('dark', sphere(0.12, [0, y + 0.22, z + 0.05], [1, 1.05, 1.05]), sphere(0.09, [0, y + 0.33, z - 0.0], [0.95, 1.5, 0.85]));
    parts.add('dark', both(cyl(0.026, 0.03, 0.22, 6, [0.048, y + 0.2, z - 0.09])), both(sphere(0.036, [0.048, y + 0.11, z - 0.11], [1, 0.7, 1.4])));
    parts.add('dark', sphere(0.09, [0, y + 0.52, z - 0.03], [1, 0.92, 1]), sphere(0.045, [0, y + 0.495, z - 0.105], [1, 0.75, 1]), both(cone(0.042, 0.13, 4, [0.055, y + 0.64, z - 0.02], [0, 0.78, -0.12])));
    parts.add('dark', tube([[0.08, y + 0.13, z + 0.12], [0.2, y + 0.13, z + 0.06], [0.19, y + 0.13, z - 0.1]], 0.024, 5, 10));
    parts.add('gold', torus(0.075, 0.022, [0, y + 0.42, z - 0.015], [Math.PI / 2 - 0.2, 0, 0], 5, 14), both(torus(0.022, 0.006, [0.078, y + 0.585, z - 0.02], [0, Math.PI / 2, 0], 4, 8)));
    parts.add('gold', both(sphere(0.018, [0.036, y + 0.54, z - 0.108], [1.2, 0.8, 0.5], 0)));
    parts.add('aqua', sphere(0.026, [0, y + 0.4, z - 0.095], null, 0));
  },

  roof(parts) {
    posts(parts, 'gold', M.roofY + 0.03, 0.034, 8);
    const cz = -0.09;
    // four stepped courses, then a gold cap
    let w = 1.42;
    let d = 1.98;
    let y = 1.87;
    for (let i = 0; i < 4; i++) {
      parts.add(i % 2 ? 'sand' : 'roof', taper(w, d, w - 0.07, d - 0.09, 0.15, [0, y, cz]));
      y += 0.15;
      w -= 0.29;
      d -= 0.42;
    }
    parts.add('gold', taper(w + 0.03, d + 0.03, 0.01, 0.01, 0.26, [0, y, cz]));
    // painted frieze under the edge
    for (let i = 0; i < 12; i++) parts.add(i % 2 ? 'accent' : 'gold', both(box(0.02, 0.06, 0.12, [0.712, 1.905, cz - 0.86 + i * 0.156])));
    // the all-seeing eye on the front
    const e = place(plate([[-0.13, 0], [-0.06, 0.055], [0.06, 0.055], [0.13, 0], [0.06, -0.045], [-0.06, -0.045]], 0.03), [0, 2.095, cz + 0.79], [-0.3, 0, 0]);
    parts.add('white', e);
    parts.add('dark', sphere(0.034, [0, 2.1, cz + 0.808], [1, 1, 0.5]));
  },

  body(parts, assets) {
    // high curved chariot sides, gold edged
    const x = 0.645;
    parts.add('paint', both(extrudeSide([[-1.1, 0.62], [-0.8, 0.86], [-0.56, 0.78], [-0.3, 0.46], [0.36, 0.46], [0.56, 0.72], [0.84, 0.92], [1.04, 0.78], [1.06, 0.56], [0.5, 0.52], [0.44, 0.24], [-0.44, 0.24], [-0.5, 0.52], [-1.08, 0.52]], 0.045, { x, bevel: 0.012 })));
    parts.add('gold', both(tube([[x, 0.6, -1.12], [x, 0.87, -0.8], [x, 0.78, -0.54], [x, 0.47, -0.28], [x, 0.47, 0.34], [x, 0.73, 0.56], [x, 0.94, 0.84], [x, 0.8, 1.05], [x, 0.54, 1.08]], 0.032, 6, 40)));
    // a spread wing on each side
    for (let i = 0; i < 6; i++) {
      const half = 0.25 - i * 0.017;
      const up = 0.5 - i * 0.2; // feathers fan from the shoulder, top one highest
      const g = place(sphere(0.1), [0, 0, 0], null, [0.16, 0.3, half * 10]);
      place(g, [x + 0.03, 0.38 + Math.sin(up) * half, 0.13 - Math.cos(up) * half], [up, 0, 0]);
      parts.add(['gold', 'accent', 'gold', 'red', 'gold', 'accent'][i], both(g));
    }
    parts.add('gold', both(sphere(0.06, [x + 0.03, 0.38, 0.17], [0.4, 1, 1])));
    parts.add('red', both(sphere(0.034, [x + 0.05, 0.38, 0.17], [0.5, 1, 1])));
    // winged scarab on the nose, holding up the sun
    const nz = assets.surfaceZ(0, 0.56, -1, M.noseZ) + 0.03;
    parts.add('accent', sphere(0.11, [0, 0.56, nz], [0.9, 1.15, 0.6]), sphere(0.06, [0, 0.68, nz], [1.1, 0.7, 0.8]));
    parts.add('gold', box(0.012, 0.2, 0.02, [0, 0.54, nz + 0.064]), sphere(0.09, [0, 0.82, nz - 0.03], [1, 1, 0.5]));
    for (let i = 0; i < 4; i++) {
      const feather = plate([[0.08, 0.62 - i * 0.045], [0.44 - i * 0.05, 0.72 - i * 0.07], [0.46 - i * 0.05, 0.67 - i * 0.07], [0.08, 0.57 - i * 0.045]], 0.025, { z: nz - 0.01, bevel: 0.004 });
      parts.add(i % 2 ? 'accent' : 'gold', both(feather));
    }
    // cobra headlamp posts
    const hy = assets.surfaceY(0.34, 0.8, M.hoodY) - 0.02;
    parts.add('gold', both(tube([[0.34, hy, 0.76], [0.34, hy + 0.12, 0.72], [0.34, hy + 0.22, 0.78], [0.34, hy + 0.3, 0.84]], 0.03, 6, 12)), both(sphere(0.075, [0.34, hy + 0.22, 0.79], [1, 1.2, 0.35])), both(sphere(0.036, [0.34, hy + 0.32, 0.87], [1, 0.8, 1.3])));
    parts.add('red', both(sphere(0.012, [0.356, hy + 0.335, 0.9], null, 0)));
    // ankh on the tail
    const tz = M.tailZ - 0.03;
    parts.add('gold', torus(0.055, 0.018, [0, 0.6, tz], null, 5, 12), box(0.036, 0.2, 0.03, [0, 0.45, tz]), box(0.18, 0.036, 0.03, [0, 0.52, tz]));
    return {};
  },

  trail: {
    geometry() {
      const shell = '#ffffff';
      const g = [
        tint(new THREE.IcosahedronGeometry(0.8, 1).scale(0.85, 0.6, 1.1), shell),
        tint(new THREE.IcosahedronGeometry(0.42, 0).scale(1.2, 0.8, 0.8).translate(0, 0, 0.95), '#ffd24a'),
        tint(new THREE.BoxGeometry(0.07, 0.12, 1.5).translate(0, 0.45, -0.1), '#ffd24a'),
      ];
      for (const s of [-1, 1]) for (const z of [-0.5, 0, 0.5]) g.push(tint(new THREE.BoxGeometry(0.7, 0.12, 0.14).rotateY(s * z).translate(s * 0.85, -0.2, z), '#3a2f45'));
      return merge(g);
    },
    rate: 34, life: [0.8, 1.2], size: [0.09, 0.14], speed: 2.6, spread: 1.6, rise: 2.0, gravity: 6, drag: 1.4, spin: 8,
    scale: popScale,
    colour: (t, p, base, out, tmp) => out.copy(base).lerp(tmp.set(p.seed < 0.5 ? '#2f7bff' : '#8affea'), 0.5 * (p.seed * 5 % 1)),
  },
};
