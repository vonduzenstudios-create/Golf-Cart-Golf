// Ocean set: scallop shells, fish school, octopus, jellyfish, submarine.
import * as THREE from 'three';
import { MODEL as M } from '../model.js';
import { both, cone, cyl, extrudeSide, latheX, place, roundBox, sphere, strut, torus, tube } from '../geo.js';
import { eye, merge, onRim, plate, posts, rimBarrel, sheet, tint } from './kit.js';

export default {
  rims(parts) {
    parts.add('dark', rimBarrel());
    // ribs fanning up from the hinge
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = Math.PI / 2 + ((i - (n - 1) / 2) / (n - 1)) * 2.5;
      const len = 0.2 - Math.abs(i - (n - 1) / 2) * 0.012;
      const rib = sphere(0.5, [len / 2, 0, 0], [len, 0.052, 0.05]);
      rib.rotateZ(a);
      rib.translate(0, -0.092, 0);
      parts.add(i % 2 ? 'white' : 'rim', onRim(rib, 0.004));
    }
    parts.add('rim', onRim(roundBox(0.11, 0.045, 0.04, 0.012, [0, -0.1, 0]), 0.006));
    parts.add('white', onRim(sphere(0.022, [0, -0.07, 0.03]), 0.006));
  },

  accessory(parts) {
    const y = M.rackY;
    const z = M.rackZ;
    parts.add('coral', sphere(0.19, [0, y + 0.31, z + 0.02], [0.95, 1.12, 0.9]), sphere(0.16, [0, y + 0.15, z], [1.1, 0.7, 1]));
    // eight arms draped over the rack, some gripping the edge
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const out = s < 0 ? 0.24 : 0.12; // room behind, not much towards the seat
      const drop = s < 0 ? -0.2 : 0.03;
      parts.add('coral', tube([[c * 0.1, y + 0.13, z + s * 0.08], [c * 0.26, y + 0.09, z + s * out], [c * 0.4, y + 0.03 + drop * 0.5, z + s * (out + 0.06)], [c * 0.44, y + 0.05 + drop, z + s * (out + 0.07)], [c * 0.38, y + 0.12 + drop, z + s * (out + 0.1)]], 0.042, 6, 14));
    }
    for (const s of [-1, 1]) eye(parts, [s * 0.085, y + 0.33, z - 0.14], 0.055, [s * 0.15, 0, -1]);
    parts.add('dark', torus(0.028, 0.009, [0, y + 0.235, z - 0.155], null, 4, 10));
    parts.add('pink', both(sphere(0.026, [0.13, y + 0.25, z - 0.125], [1, 0.7, 0.4], 0)));
  },

  roof(parts) {
    posts(parts, 'white', M.roofY + 0.06, 0.022, 6);
    const cz = -0.09;
    // the bell: one dome with paler panels, scalloped at the hem
    const dome = (r, a) => {
      const k = Math.sqrt(Math.max(0, 1 - r * r));
      return [Math.cos(a) * r * 0.82, 1.88 + k * 0.46, cz + Math.sin(a) * r * 1.08];
    };
    const n = 12;
    for (let i = 0; i < n; i++) {
      const seg = (u, v) => dome(v, ((i + 1 - u) / n) * Math.PI * 2);
      parts.add(i % 2 ? 'pink' : 'roof', sheet(seg, 2, 6, 0.02));
      const [x, , z] = dome(1, ((i + 0.5) / n) * Math.PI * 2);
      parts.add(i % 2 ? 'pink' : 'roof', sphere(0.11, [x, 1.87, z], [1.3, 0.6, 1.3], 1));
    }
    for (const [x, z] of [[0.24, 0.3], [-0.26, 0.2], [0.22, -0.45], [-0.2, -0.5]]) parts.add('white', sphere(0.075, [x, 2.265, cz + z], [1, 0.35, 1]));
    // tentacles at the corners, clear of the driver's view
    for (const [x, z] of [[0.7, 0.62], [0.72, -0.82], [0.76, -0.36], [0.5, -1.08], [0.22, -1.16]]) {
      parts.add('pink', both(tube([[x, 1.85, z], [x + 0.05, 1.66, z], [x - 0.04, 1.48, z], [x + 0.03, 1.3, z], [x, 1.18, z]], 0.02, 5, 14)));
    }
  },

  body(parts, assets) {
    const x = 0.63;
    // rounded pressure hull along each side with portholes
    parts.add('paint', both(extrudeSide([[-1.0, 0.56], [-0.42, 0.52], [0.42, 0.52], [0.98, 0.58], [1.02, 0.52], [0.48, 0.48], [0.44, 0.24], [-0.44, 0.24], [-0.48, 0.48], [-1.04, 0.5]], 0.07, { x, bevel: 0.02 })));
    for (const z of [-0.29, 0, 0.29]) {
      parts.add('metal', both(torus(0.09, 0.022, [x + 0.045, 0.38, z], [0, Math.PI / 2, 0], 6, 16)));
      parts.add('aqua', both(cyl(0.085, 0.085, 0.02, 14, [x + 0.04, 0.38, z], [0, 0, Math.PI / 2])));
      parts.add('white', both(sphere(0.02, [x + 0.05, 0.415, z + 0.03], [0.4, 1, 1], 0)));
    }
    // dive planes over the front wheels
    for (const s of [-1, 1]) parts.add('accent', place(roundBox(0.22, 0.035, 0.26, 0.015), [s * 0.7, 0.64, 0.82], [0.15, 0, s * -0.12]));
    // big round window and searchlights in the nose
    const nz = assets.surfaceZ(0, 0.58, -1, M.noseZ);
    parts.add('metal', torus(0.17, 0.036, [0, 0.58, nz + 0.025], null, 7, 20));
    parts.add('aqua', sphere(0.165, [0, 0.58, nz - 0.01], [1, 1, 0.55]));
    parts.add('white', sphere(0.035, [-0.06, 0.64, nz + 0.07], [1, 0.8, 0.5]));
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      parts.add('gold', sphere(0.015, [Math.cos(a) * 0.17, 0.58 + Math.sin(a) * 0.17, nz + 0.06], null, 0));
    }
    // conning tower with periscope and hatch
    const hy = assets.surfaceY(0, 0.8, M.hoodY) - 0.03;
    parts.add('paint', latheX([[0, 0.2], [0.13, 0.17], [0.17, 0.15], [0.17, 0]], 14).rotateZ(Math.PI / 2).translate(0, hy, 0.8));
    parts.add('metal', torus(0.1, 0.02, [0, hy + 0.175, 0.8], [Math.PI / 2, 0, 0], 5, 14));
    parts.add('metal', tube([[-0.1, hy + 0.1, 0.72], [-0.1, hy + 0.42, 0.72], [-0.1, hy + 0.5, 0.76], [-0.1, hy + 0.5, 0.86]], 0.032, 7, 14), cyl(0.05, 0.042, 0.06, 8, [-0.1, hy + 0.5, 0.89], [Math.PI / 2, 0, 0]));
    parts.add('aqua', cyl(0.038, 0.038, 0.012, 8, [-0.1, hy + 0.5, 0.923], [Math.PI / 2, 0, 0]));
    // propeller in a ring, and a rudder
    const tz = M.tailZ - 0.14;
    parts.add('metal', torus(0.22, 0.026, [0, 0.46, tz], null, 6, 20), cyl(0.05, 0.07, 0.24, 8, [0, 0.46, tz + 0.06], [Math.PI / 2, 0, 0]), cone(0.05, 0.08, 8, [0, 0.46, tz - 0.09], [-Math.PI / 2, 0, 0]));
    for (let i = 0; i < 4; i++) {
      const blade = place(plate([[-0.02, 0.03], [0.02, 0.03], [0.055, 0.15], [0.02, 0.2], [-0.05, 0.16]], 0.018), [0, 0, 0], [0, 0.5, 0]);
      parts.add('gold', place(blade, [0, 0.46, tz - 0.02], [0, 0, (i / 4) * Math.PI * 2]));
    }
    parts.add('accent', extrudeSide([[tz + 0.06, 0.24], [tz - 0.1, 0.24], [tz - 0.18, 0.02], [tz - 0.02, 0.06]], 0.045, { bevel: 0.012 }));
    parts.add('metal', both(strut([0.2, 0.46, tz], [0.26, 0.46, tz + 0.16], 0.016, 5)));
    return { exhausts: [[-0.12, 0.46, -1.38], [0.12, 0.46, -1.38]] };
  },

  trail: {
    geometry() {
      const g = [tint(new THREE.IcosahedronGeometry(0.8, 1).scale(0.42, 0.8, 1.15), '#ffffff')];
      const tail = new THREE.ConeGeometry(0.55, 0.8, 4).scale(0.25, 1, 1).rotateX(Math.PI / 2).translate(0, 0, -1.15);
      const fin = new THREE.ConeGeometry(0.35, 0.6, 4).scale(0.25, 1, 1).translate(0, 0.75, -0.1);
      g.push(tint(tail, '#fff0c0'), tint(fin, '#fff0c0'), tint(new THREE.BoxGeometry(0.74, 1.2, 0.18).translate(0, 0, 0.12), '#ffffff'));
      for (const s of [-1, 1]) g.push(tint(new THREE.IcosahedronGeometry(0.14, 0).translate(s * 0.28, 0.18, 0.62), '#1b1726'));
      return merge(g);
    },
    align: true, // they swim along behind, nose first
    rate: 26, life: [0.9, 1.4], size: [0.13, 0.2], speed: 0.9, spread: 1.6, rise: 0.8, drag: 1.6, spin: 0,
    scale: (t) => (t > 0.8 ? (1 - t) / 0.2 : Math.min(1, t * 7)),
    colour(t, p, base, out) {
      out.copy(base);
      const k = Math.floor(p.seed * 4);
      if (k) out.set(['', '#2ec4e6', '#ffe14d', '#ff5fa2'][k]);
    },
  },
};
