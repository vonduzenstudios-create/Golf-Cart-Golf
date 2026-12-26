// Pirate set: ship's wheels, doubloons, treasure chest, Jolly Roger sail, galleon hull.
import * as THREE from 'three';
import { MODEL as M } from '../model.js';
import { both, box, cone, cyl, extrudeSide, roundBox, sphere, strut, torus, tube } from '../geo.js';
import { onRim, plate, popScale, posts, sheet, tint } from './kit.js';

export default {
  rims(parts) {
    parts.add('rim', onRim(torus(0.1, 0.016, [0, 0, 0], null, 6, 20), 0.012), onRim(torus(0.052, 0.01, [0, 0, 0], null, 5, 14), 0.014));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const at = (r) => [Math.cos(a) * r, Math.sin(a) * r, 0];
      parts.add('rim', onRim(strut(at(0.02), at(0.13), 0.009, 5), 0.014));
      // the handles poke out over the tyre, like a real helm
      parts.add('rim', onRim(strut(at(0.12), at(0.185), 0.014, 5), 0.034));
    }
    parts.add('gold', onRim(sphere(0.034, [0, 0, 0], [1, 1, 0.7]), 0.018));
  },

  accessory(parts) {
    const y = M.rackY;
    const z = M.rackZ;
    parts.add('wood', roundBox(0.62, 0.24, 0.34, 0.015, [0, y + 0.13, z]));
    parts.add('gold', sphere(0.2, [0, y + 0.2, z], [1.35, 0.55, 0.72]));
    for (const [x, dy, dz] of [[-0.18, 0.09, 0.04], [0.05, 0.115, -0.05], [0.2, 0.08, 0.03], [-0.06, 0.1, 0.09]]) {
      parts.add('gold', cyl(0.05, 0.05, 0.016, 10, [x, y + 0.2 + dy, z + dz], [0.5, 0, x * 3]));
    }
    parts.add('red', sphere(0.035, [-0.02, y + 0.31, z - 0.03], null, 0));
    parts.add('aqua', sphere(0.032, [0.14, y + 0.3, z - 0.05], null, 0));
    // lid, propped open against the seat
    const lid = plate([[-0.32, 0], [0.32, 0], [0.32, 0.2], [0.24, 0.27], [-0.24, 0.27], [-0.32, 0.2]], 0.06);
    lid.rotateX(0.35);
    lid.translate(0, y + 0.26, z + 0.15);
    parts.add('wood', lid);
    for (const x of [-0.22, 0.22]) {
      parts.add('gold', box(0.05, 0.25, 0.36, [x, y + 0.13, z]));
      const band = box(0.05, 0.26, 0.075, [0, 0.13, 0]);
      band.rotateX(0.35);
      band.translate(x, y + 0.26, z + 0.15);
      parts.add('gold', band);
    }
    parts.add('gold', roundBox(0.1, 0.11, 0.03, 0.01, [0, y + 0.2, z - 0.18]));
    parts.add('dark', cyl(0.014, 0.014, 0.02, 6, [0, y + 0.2, z - 0.195], [Math.PI / 2, 0, 0]));
  },

  roof(parts) {
    posts(parts, 'wood', M.roofY + 0.05, 0.032);
    // a square sail rigged flat overhead, bellied up by the wind
    const top = (u, v) => [(u - 0.5) * 1.42, 1.88 + Math.sin(Math.PI * u) * Math.sin(Math.PI * v) * 0.24, -1.06 + v * 1.9];
    const stripes = 6;
    for (let i = 0; i < stripes; i++) {
      parts.add(i % 2 ? 'roof' : 'red', sheet((u, v) => top((i + u) / stripes, v), 2, 8, 0.02));
    }
    for (const z of [-1.06, 0.84]) {
      parts.add('wood', strut([-0.8, 1.88, z], [0.8, 1.88, z], 0.034, 6));
      parts.add('gold', both(sphere(0.045, [0.8, 1.88, z])));
    }
    // mast and flag at the back
    const mz = -1.06;
    parts.add('wood', strut([0, 1.86, mz], [0, 2.72, mz], 0.024, 6));
    parts.add('gold', sphere(0.04, [0, 2.74, mz]));
    parts.add('dark', extrudeSide([[mz, 2.68], [mz, 2.3], [mz - 0.3, 2.33], [mz - 0.58, 2.28], [mz - 0.52, 2.48], [mz - 0.58, 2.65], [mz - 0.3, 2.7]], 0.018, { bevel: 0.004 }));
    const sz = mz - 0.27;
    parts.add('white', sphere(0.085, [0, 2.52, sz], [0.35, 1, 1]), box(0.05, 0.06, 0.075, [0, 2.445, sz]));
    for (const s of [-1, 1]) {
      parts.add('white', box(0.036, 0.03, 0.3, [0, 2.4, sz], [s * 0.45, 0, 0]));
      parts.add('dark', both(sphere(0.024, [0.026, 2.525, sz + s * 0.034], [0.6, 1, 1])));
    }
  },

  body(parts, assets) {
    // planked hull: a raised bow and stern with a dip for the doorway
    const x = 0.635;
    const hull = (y0, y1, w) => extrudeSide([[-1.2, y1 + 0.2], [-0.62, y1 + 0.12], [-0.3, y1], [0.42, y1], [0.66, y1 + 0.18], [1.12, y1 + 0.24], [1.1, y0 + 0.24], [0.66, y0 + 0.18], [0.42, y0], [-0.3, y0], [-0.62, y0 + 0.12], [-1.2, y0 + 0.2]], w, { x, bevel: 0.01 });
    parts.add('wood', both(hull(0.36, 0.45, 0.05)), both(hull(0.24, 0.33, 0.05)));
    parts.add('gold', both(hull(0.45, 0.49, 0.075)));
    // cannons
    for (const z of [-0.12, 0.26]) {
      parts.add('dark', both(cyl(0.05, 0.062, 0.2, 8, [x + 0.09, 0.345, z], [0, 0, -Math.PI / 2])));
      parts.add('gold', both(torus(0.052, 0.012, [x + 0.185, 0.345, z], [0, Math.PI / 2, 0], 5, 10)));
    }
    // bowsprit and a little triangular jib
    const nose = assets.surfaceZ(0, 0.66, -1, M.noseZ);
    parts.add('wood', strut([0, 0.68, nose - 0.12], [0, 1.02, nose + 0.42], 0.036, 6));
    parts.add('gold', sphere(0.05, [0, 1.03, nose + 0.43]));
    parts.add('white', extrudeSide([[nose + 0.34, 1.0], [nose - 0.18, 1.32], [nose - 0.1, 0.82]], 0.016, { bevel: 0.003 }));
    parts.add('wood', strut([0, 0.78, nose - 0.2], [0, 1.36, nose - 0.2], 0.018, 5));
    // golden mermaid stand-in: a simple curled figurehead
    parts.add('gold', tube([[0, 0.42, nose + 0.02], [0, 0.55, nose + 0.12], [0, 0.66, nose + 0.1], [0, 0.63, nose + 0.03]], 0.035, 6, 10));
    // stern castle with lit windows and lanterns
    const tz = M.tailZ - 0.03;
    parts.add('wood', plate([[-0.6, 0.36], [0.6, 0.36], [0.68, 0.74], [-0.68, 0.74]], 0.07, { z: tz }));
    parts.add('gold', box(1.38, 0.045, 0.1, [0, 0.75, tz]), box(1.24, 0.04, 0.09, [0, 0.36, tz]));
    for (const wx of [-0.39, -0.13, 0.13, 0.39]) {
      parts.add('headlight', roundBox(0.15, 0.18, 0.02, 0.02, [wx, 0.56, tz - 0.04]));
      parts.add('dark', box(0.014, 0.18, 0.026, [wx, 0.56, tz - 0.045]), box(0.15, 0.014, 0.026, [wx, 0.56, tz - 0.045]));
    }
    parts.add('gold', both(cone(0.06, 0.06, 6, [0.6, 0.98, tz])), both(cyl(0.04, 0.05, 0.03, 6, [0.6, 0.79, tz])));
    parts.add('headlight', both(cyl(0.045, 0.04, 0.14, 6, [0.6, 0.88, tz])));
    return { exhausts: [[-0.3, 0.3, -1.26], [0.3, 0.3, -1.26]] };
  },

  trail: {
    geometry: () => tint(new THREE.CylinderGeometry(1, 1, 0.28, 10), '#ffffff'),
    rate: 46, life: [0.8, 1.2], size: [0.09, 0.14], speed: 2.6, spread: 1.4, rise: 2.4, gravity: 8, drag: 1.2, spin: 16,
    scale: popScale,
    colour: (t, p, base, out, tmp) => out.copy(base).lerp(tmp.set('#fff6c8'), 0.65 * Math.max(0, Math.sin(p.seed * 40 + t * 22))),
  },
};
