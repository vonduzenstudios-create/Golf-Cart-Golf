// House set: cookie wheels, popcorn, toaster, lampshade, bathtub.
import * as THREE from 'three';
import { MODEL as M } from '../model.js';
import { both, box, cone, cyl, extrudeSide, latheX, mergeGeometries, normalize, roundBox, sphere, strut, torus, tube } from '../geo.js';
import { merge, onRim, popScale, tint } from './kit.js';

export default {
  rims(parts) {
    // a big round cookie, bumpy at the edge
    parts.add('rim', latheX([[0.03, 0.0], [0.04, 0.135], [0.07, 0.15], [0.09, 0.135], [0.1, 0.08], [0.104, 0.0]], 18));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      parts.add('rim', sphere(0.026, [0.07, Math.cos(a) * 0.142, Math.sin(a) * 0.142], null, 0));
    }
    for (const [y, z] of [[0.03, 0.02], [-0.05, 0.045], [0.08, -0.045], [-0.03, -0.07], [0.055, 0.09], [-0.1, -0.015], [0.0, -0.012], [-0.07, 0.1], [0.105, 0.025]]) {
      parts.add('choc', sphere(0.021, [0.1 - Math.hypot(y, z) * 0.1, y, z], [0.8, 1, 1], 0));
    }
  },

  accessory(parts) {
    const y = M.rackY;
    const z = M.rackZ;
    parts.add('metal', roundBox(0.6, 0.32, 0.32, 0.06, [0, y + 0.18, z]));
    parts.add('dark', roundBox(0.62, 0.05, 0.34, 0.02, [0, y + 0.03, z]));
    for (const dz of [-0.075, 0.075]) {
      parts.add('dark', box(0.44, 0.012, 0.075, [0, y + 0.342, z + dz]));
      // toast, caught mid-pop
      const dy = dz > 0 ? 0.1 : 0.02;
      parts.add('crust', roundBox(0.34, 0.26, 0.05, 0.03, [0, y + 0.36 + dy, z + dz]), both(sphere(0.06, [0.13, y + 0.49 + dy, z + dz], [1, 0.8, 0.42])));
      parts.add('bone', roundBox(0.27, 0.2, 0.058, 0.025, [0, y + 0.37 + dy, z + dz]));
    }
    parts.add('dark', box(0.05, 0.035, 0.08, [0.33, y + 0.26, z]), box(0.012, 0.18, 0.025, [0.302, y + 0.2, z]));
    parts.add('red', cyl(0.028, 0.028, 0.03, 8, [0.18, y + 0.12, z - 0.165], [Math.PI / 2, 0, 0]));
  },

  roof(parts) {
    // one brass stand behind the seat, holding a shade over the driver
    const hub = [0, 2.2, -0.12];
    parts.add('gold', tube([[0, M.rackY - 0.02, -0.9], [0, 1.35, -0.95], [0, 2.02, -0.8], [0, 2.3, -0.4], [hub[0], 2.32, hub[2]]], 0.028, 6, 24), strut([0, 2.0, hub[2]], [0, 2.42, hub[2]], 0.02, 6), sphere(0.05, [0, 2.44, hub[2]]));
    parts.add('gold', cyl(0.1, 0.13, 0.05, 10, [0, M.rackY + 0.02, -0.9]));
    const shade = (r0, r1, y0, y1) => {
      const outer = normalize(new THREE.CylinderGeometry(r1, r0, y1 - y0, 14, 1, true));
      const inner = normalize(new THREE.CylinderGeometry(r1 - 0.02, r0 - 0.02, y1 - y0, 14, 1, true));
      const p = inner.attributes.position; // turn it inside out
      const n = inner.attributes.normal;
      for (let i = 0; i < p.count; i += 3) {
        for (const at of [p, n]) {
          const b = [at.getX(i + 1), at.getY(i + 1), at.getZ(i + 1)];
          at.setXYZ(i + 1, at.getX(i + 2), at.getY(i + 2), at.getZ(i + 2));
          at.setXYZ(i + 2, ...b);
        }
      }
      for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
      return mergeGeometries([outer, inner]).translate(0, (y0 + y1) / 2, hub[2]);
    };
    parts.add('roof', shade(0.86, 0.5, 1.8, 2.34));
    parts.add('white', torus(0.86, 0.024, [0, 1.8, hub[2]], [Math.PI / 2, 0, 0], 5, 28), torus(0.5, 0.02, [0, 2.34, hub[2]], [Math.PI / 2, 0, 0], 5, 20));
    for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) parts.add('gold', strut([0, 2.3, hub[2]], [Math.cos(a) * 0.5, 2.33, hub[2] + Math.sin(a) * 0.5], 0.01, 4));
    // tassels round the hem
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      parts.add('accent', cone(0.03, 0.1, 5, [Math.cos(a) * 0.86, 1.745, hub[2] + Math.sin(a) * 0.86]));
    }
    parts.add('headlight', sphere(0.1, [0, 2.06, hub[2]], [1, 1.15, 1]));
  },

  body(parts, assets) {
    // roll-top tub wrapped round the cart, lower at the doorway
    const x = 0.64;
    parts.add('paint', both(extrudeSide([[-1.16, 0.7], [-0.7, 0.66], [-0.34, 0.5], [0.4, 0.5], [0.66, 0.68], [1.06, 0.72], [1.04, 0.42], [0.95, 0.5], [0.5, 0.5], [0.44, 0.24], [-0.44, 0.24], [-0.5, 0.52], [-0.96, 0.52], [-1.05, 0.4]], 0.06, { x, bevel: 0.018 })));
    const rim = [[x, 0.71, 0.98], [x, 0.7, 0.68], [x, 0.52, 0.42], [x, 0.52, -0.36], [x, 0.68, -0.72], [x, 0.72, -1.02]];
    parts.add('white', both(tube(rim, 0.042, 7, 26)));
    parts.add('white', tube([[-x, 0.71, 0.98], [-0.5, 0.73, 1.16], [0, 0.74, 1.24], [0.5, 0.73, 1.16], [x, 0.71, 0.98]], 0.042, 7, 20));
    parts.add('white', tube([[-x, 0.72, -1.02], [-0.5, 0.74, -1.2], [0.5, 0.74, -1.2], [x, 0.72, -1.02]], 0.042, 7, 16));
    // claw feet
    for (const z of [-0.38, 0.38]) {
      parts.add('gold', both(tube([[0.65, 0.27, z], [0.72, 0.2, z], [0.7, 0.12, z], [0.76, 0.09, z]], 0.028, 5, 8)), both(sphere(0.045, [0.76, 0.09, z], [1.2, 0.75, 1])));
    }
    // taps on the hood
    const hy = assets.surfaceY(0, 0.98, 0.74);
    parts.add('metal', cyl(0.05, 0.06, 0.05, 8, [0, hy + 0.02, 0.98]), tube([[0, hy, 0.98], [0, hy + 0.26, 0.98], [0, hy + 0.34, 1.08], [0, hy + 0.3, 1.2], [0, hy + 0.22, 1.21]], 0.034, 7, 14));
    for (const s of [-1, 1]) {
      const ty = assets.surfaceY(0.2, 0.96, 0.74);
      parts.add('metal', cyl(0.03, 0.036, 0.09, 6, [s * 0.2, ty + 0.04, 0.96]), box(0.14, 0.024, 0.024, [s * 0.2, ty + 0.1, 0.96]), box(0.024, 0.024, 0.14, [s * 0.2, ty + 0.1, 0.96]));
      parts.add(s > 0 ? 'red' : 'aqua', sphere(0.024, [s * 0.2, ty + 0.12, 0.96]));
    }
    // suds piled along the sides, and the duck
    const suds = [[0.56, 0.74, 0.72, 0.08], [0.5, 0.8, 0.82, 0.07], [0.57, 0.75, 0.9, 0.065], [0.58, 0.72, -0.82, 0.075], [0.6, 0.72, -0.96, 0.06], [0.44, 0.79, 0.72, 0.055]];
    for (const [sx, sy, sz, r] of suds) parts.add('white', both(sphere(r, [sx, sy, sz])));
    const dy = assets.surfaceY(0.36, 0.84, 0.76) + 0.06;
    parts.add('gold', sphere(0.09, [0.36, dy + 0.02, 0.82], [0.9, 0.75, 1.15]), sphere(0.062, [0.36, dy + 0.12, 0.88]), cone(0.03, 0.07, 5, [0.36, dy + 0.11, 0.725], [-1.1, 0, 0]));
    parts.add('orange', cone(0.026, 0.06, 5, [0.36, dy + 0.115, 0.965], [Math.PI / 2, 0, 0]));
    for (const s of [-1, 1]) parts.add('dark', sphere(0.012, [0.36 + s * 0.034, dy + 0.145, 0.925], null, 0));
    return {};
  },

  trail: {
    geometry() {
      const g = [tint(new THREE.IcosahedronGeometry(0.5, 0), '#ffcf5a')];
      for (const [x, y, z, r] of [[0.5, 0.2, 0, 0.55], [-0.45, 0.3, 0.2, 0.55], [0, 0.6, -0.2, 0.55], [0.1, 0, 0.55, 0.5], [-0.1, -0.1, -0.55, 0.5]]) {
        g.push(tint(new THREE.IcosahedronGeometry(r, 0).translate(x, y, z), '#fffaf0'));
      }
      return merge(g);
    },
    rate: 60, life: [0.8, 1.2], size: [0.08, 0.13], speed: 2.4, spread: 1.8, rise: 3.0, gravity: 8, drag: 1.2, spin: 12,
    scale: popScale,
    colour: (t, p, base, out) => out.set('#ffffff').lerp(base, 0.45 * (p.seed * 3 % 1)),
  },
};
