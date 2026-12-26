// Procedural add-ons fitted around the base model: roofs, body kits and
// accessories. Each builder adds geometry (in cart space) to a Parts
// collection under a material name.

import * as THREE from 'three';
import { MODEL } from './model.js';
import { WORLD_LOOKS } from './worlds/index.js';
import { both, box, cone, cyl, extrudeSide, extrudeUp, mirrorX, place, roundBox, sphere, strut, torus, tube } from './geo.js';

const M = MODEL;

// ---------------------------------------------------------------- roofs --

function stockStruts(parts, assets) {
  parts.add('metal', assets.body.roofStrut.clone());
}

function spotlight(parts, x, y, z, r = 0.055) {
  parts.add('dark', cyl(r, r * 0.8, 0.07, 8, [x, y, z - 0.01], [Math.PI / 2, 0, 0]));
  parts.add('headlight', cyl(r * 0.8, r * 0.8, 0.02, 8, [x, y, z + 0.03], [Math.PI / 2, 0, 0]));
}

const ROOFS = {
  none() {},

  canopy(parts, assets) {
    parts.add('roof', assets.body.roofTop.clone());
    stockStruts(parts, assets);
  },

  surrey(parts, assets) {
    parts.add('roof', assets.body.roofTop.clone());
    stockStruts(parts, assets);
    // candy stripes across the top
    const len = M.roofFrontZ - M.roofRearZ;
    const n = 7;
    for (let i = 0; i < n; i++) {
      const z = M.roofRearZ + ((i + 0.5) / n) * len;
      if (i % 2 === 0) parts.add('white', roundBox(M.roofHalfW * 2 - 0.1, 0.02, (len / n) * 0.9, 0.008, [0, M.roofTopY, z]));
    }
    // scalloped fringe hanging from the edges
    const scallop = (x, z, rotY, i) => {
      const g = cyl(0.062, 0.062, 0.016, 8, [0, 0, 0], [Math.PI / 2, 0, 0]);
      place(g, [0, 0, 0], null, [1, 0.8, 1]);
      place(g, [x, M.roofY + 0.005, z], [0, rotY, 0]);
      parts.add(i % 2 ? 'white' : 'roof', g);
    };
    const sideN = 13;
    for (let i = 0; i < sideN; i++) {
      const z = M.roofRearZ + 0.12 + (i / (sideN - 1)) * (len - 0.24);
      scallop(M.roofHalfW - 0.012, z, Math.PI / 2, i);
      scallop(-M.roofHalfW + 0.012, z, Math.PI / 2, i);
    }
    const endN = 9;
    for (let i = 0; i < endN; i++) {
      const x = -M.roofHalfW + 0.12 + (i / (endN - 1)) * (M.roofHalfW * 2 - 0.24);
      scallop(x, M.roofFrontZ - 0.012, 0, i);
      scallop(x, M.roofRearZ + 0.012, 0, i);
    }
  },

  safari(parts, assets) {
    parts.add('roof', assets.body.roofTop.clone());
    stockStruts(parts, assets);
    const y = M.roofTopY + 0.07;
    const x = 0.5;
    const z0 = M.roofRearZ + 0.15;
    const z1 = M.roofFrontZ - 0.25;
    parts.add('metal', tube([[x, y, z0], [x, y, z1], [-x, y, z1], [-x, y, z0]], 0.018, 6, 24, true));
    for (const px of [-x, 0, x]) {
      for (const pz of [z0, (z0 + z1) / 2, z1]) {
        if (px === 0 && pz !== z0 && pz !== z1) continue;
        parts.add('metal', strut([px, M.roofTopY - 0.01, pz], [px, y, pz], 0.012, 5));
      }
    }
    // luggage: a crate, a bedroll and a jerry can
    parts.add('wood', roundBox(0.5, 0.2, 0.42, 0.02, [-0.14, M.roofTopY + 0.1, -0.5]));
    parts.add('dark', box(0.52, 0.03, 0.06, [-0.14, M.roofTopY + 0.12, -0.5]));
    parts.add('accent', cyl(0.09, 0.09, 0.7, 8, [0, M.roofTopY + 0.09, 0.05], [0, 0, Math.PI / 2]));
    parts.add('dark', torus(0.092, 0.012, [-0.2, M.roofTopY + 0.09, 0.05], [0, Math.PI / 2, 0], 4, 10));
    parts.add('dark', torus(0.092, 0.012, [0.2, M.roofTopY + 0.09, 0.05], [0, Math.PI / 2, 0], 4, 10));
    parts.add('red', roundBox(0.16, 0.24, 0.3, 0.03, [0.32, M.roofTopY + 0.12, -0.5]));
    for (const lx of [-0.42, -0.14, 0.14, 0.42]) spotlight(parts, lx, M.roofTopY + 0.06, M.roofFrontZ - 0.1);
  },

  rollcage(parts) {
    const x = M.strutX;
    const top = M.roofY + 0.02;
    const r = 0.03;
    const side = [
      [x, M.strutFront.baseY - 0.05, M.strutFront.baseZ],
      [x, top - 0.25, M.strutFront.topZ + 0.03],
      [x - 0.04, top, M.strutFront.topZ - 0.2],
      [x - 0.04, top, M.strutRear.z + 0.25],
      [x, top - 0.3, M.strutRear.z],
      [x, M.strutRear.baseY - 0.05, M.strutRear.z],
    ];
    parts.add('roof', both(tube(side, r, 6, 28)));
    for (const z of [M.strutFront.topZ - 0.2, -0.15, M.strutRear.z + 0.25]) {
      parts.add('roof', strut([-x + 0.04, top, z], [x - 0.04, top, z], r, 6));
    }
    parts.add('roof', strut([-x + 0.04, top, M.strutRear.z + 0.25], [x - 0.04, top, -0.15], r * 0.8, 6));
    parts.add('roof', strut([-x, top - 0.55, M.strutRear.z - 0.01], [x, top - 0.55, M.strutRear.z - 0.01], r * 0.8, 6));
    // light bar
    parts.add('dark', roundBox(0.8, 0.07, 0.08, 0.02, [0, top + 0.07, M.strutFront.topZ - 0.2]));
    for (const lx of [-0.3, -0.1, 0.1, 0.3]) {
      parts.add('headlight', box(0.15, 0.045, 0.02, [lx, top + 0.07, M.strutFront.topZ - 0.2 + 0.04]));
    }
    // corner padding
    for (const sx of [-1, 1]) {
      parts.add('dark', cyl(r * 1.35, r * 1.35, 0.3, 6, [sx * (x - 0.04), top, -0.5], [Math.PI / 2, 0, 0]));
    }
  },

  umbrella(parts) {
    const hub = [0, 1.9, -0.12];
    parts.add(
      'metal',
      tube([[0, M.rackY - 0.02, -0.93], [0, 1.25, -0.95], [0, 1.72, -0.72], hub], 0.022, 6, 20)
    );
    parts.add('dark', cyl(0.05, 0.06, 0.08, 6, [0, M.rackY + 0.03, -0.93]));
    const n = 8;
    const R = 0.82;
    const drop = 0.28;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2;
      const a1 = ((i + 1) / n) * Math.PI * 2;
      const am = (a0 + a1) / 2;
      const rim0 = [hub[0] + Math.cos(a0) * R, hub[1] - drop, hub[2] + Math.sin(a0) * R];
      const rim1 = [hub[0] + Math.cos(a1) * R, hub[1] - drop, hub[2] + Math.sin(a1) * R];
      const mid = [hub[0] + Math.cos(am) * R * 0.55, hub[1] - drop * 0.34, hub[2] + Math.sin(am) * R * 0.55];
      const apex = [hub[0], hub[1] + 0.02, hub[2]];
      const g = new THREE.BufferGeometry();
      // two-sided panel with a slight bulge
      const tris = [apex, rim1, mid, apex, mid, rim0, mid, rim1, rim0];
      const flat = tris.flat();
      const back = [];
      for (let t = 0; t < tris.length; t += 3) back.push(...tris[t], ...tris[t + 2], ...tris[t + 1]);
      g.setAttribute('position', new THREE.Float32BufferAttribute([...flat, ...back.map((v, k) => (k % 3 === 1 ? v - 0.012 : v))], 3));
      g.computeVertexNormals();
      parts.add(i % 2 ? 'white' : 'roof', g);
      parts.add('metal', strut([hub[0], hub[1] - 0.02, hub[2]], [rim0[0], rim0[1] - 0.01, rim0[2]], 0.008, 4));
    }
    parts.add('roof', sphere(0.04, [hub[0], hub[1] + 0.04, hub[2]]));
  },
};

export function addRoof(parts, assets, config) {
  (ROOFS[config.roof] || WORLD_LOOKS[config.roof]?.roof || ROOFS.none)(parts, assets, config);
}

// ----------------------------------------------------------------- kits --

/**
 * Kits return optional tweaks: wheel scales (visual) per axle and exhaust
 * positions for the boost trail.
 */
const KITS = {
  stock() {
    return {};
  },

  sport(parts, assets) {
    // front splitter and canards
    parts.add('dark', extrudeUp([[-0.62, 1.0], [-0.5, 1.3], [0.5, 1.3], [0.62, 1.0]], 0.035, 0.235));
    for (const g of both(extrudeSide([[1.02, 0.36], [1.22, 0.4], [1.22, 0.43], [1.02, 0.46]], 0.14, { x: 0.57 }))) parts.add('dark', g);
    // side skirts
    parts.add('paint', both(roundBox(0.09, 0.1, 0.92, 0.025, [0.6, 0.265, 0.0])));
    parts.add('dark', both(box(0.1, 0.03, 0.8, [0.61, 0.22, 0.0])));
    // hood scoop
    const hy = assets.surfaceY(0, 0.82, M.hoodY);
    parts.add('paint', extrudeSide([[0.58, hy - 0.03], [1.0, hy - 0.05], [0.98, hy + 0.035], [0.66, hy + 0.085]], 0.34, { bevel: 0.03, smooth: true }));
    parts.add('dark', box(0.26, 0.05, 0.02, [0, hy + 0.012, 0.995], [-0.2, 0, 0]));
    // rear diffuser and twin exhaust
    for (const x of [-0.3, -0.1, 0.1, 0.3]) parts.add('dark', extrudeSide([[-0.9, 0.3], [-1.2, 0.3], [-1.2, 0.2], [-0.9, 0.24]], 0.025, { x, bevel: 0.005 }));
    const tips = [];
    for (const x of [-0.14, 0.14]) {
      parts.add('metal', cyl(0.045, 0.04, 0.16, 8, [x, 0.3, -1.2], [Math.PI / 2, 0, 0]));
      parts.add('dark', cyl(0.032, 0.032, 0.01, 8, [x, 0.3, -1.282], [Math.PI / 2, 0, 0]));
      tips.push([x, 0.3, -1.3]);
    }
    return { exhausts: tips };
  },

  offroad(parts, assets) {
    // bull bar with spotlights
    const z = M.noseZ + 0.14;
    parts.add('metal', tube([[-0.42, 0.28, z - 0.08], [-0.42, 0.74, z], [0.42, 0.74, z], [0.42, 0.28, z - 0.08]], 0.03, 6, 24));
    parts.add('metal', strut([-0.42, 0.52, z - 0.03], [0.42, 0.52, z - 0.03], 0.025, 6));
    for (const x of [-0.16, 0.16]) parts.add('metal', strut([x, 0.52, z - 0.03], [x, 0.74, z], 0.02, 6));
    for (const x of [-0.26, 0.26]) spotlight(parts, x, 0.83, z, 0.065);
    // skid plate
    parts.add('metal', extrudeSide([[0.75, 0.16], [1.12, 0.18], [1.24, 0.34], [1.2, 0.36], [1.08, 0.22], [0.75, 0.2]], 0.7, { bevel: 0.01 }));
    // fender flares
    for (const az of [M.axleFrontZ, M.axleRearZ]) {
      const g = torus(0.305, 0.045, [0, 0, 0], null, 5, 10, Math.PI);
      place(g, [0, 0, 0], [0, -Math.PI / 2, 0], [1, 1, 1.5]);
      place(g, [0.585, 0.3, az]);
      parts.add('dark', both(g));
    }
    // snorkel up the driver-side front pillar
    const sx = -(M.strutX + 0.05);
    parts.add('dark', tube([[sx + 0.02, 0.62, 0.95], [sx, 0.8, 0.87], [sx, 1.08, 0.8], [sx, 1.2, 0.78]], 0.035, 6, 14));
    parts.add('dark', roundBox(0.1, 0.12, 0.12, 0.02, [sx, 1.24, 0.8]));
    // jerry can and shovel on the flank
    parts.add('red', roundBox(0.07, 0.2, 0.26, 0.02, [0.63, 0.5, -0.32]));
    parts.add('dark', box(0.075, 0.03, 0.28, [0.63, 0.5, -0.32]));
    return { wheelScale: { front: 1.18, rear: 1.18, width: 1.12 }, exhausts: [[-0.3, 0.34, -1.22], [0.3, 0.34, -1.22]] };
  },

  hotrod(parts, assets) {
    const hy = assets.surfaceY(0, 0.82, M.hoodY) - 0.02;
    // blown engine through the hood
    parts.add('metal', roundBox(0.3, 0.18, 0.38, 0.03, [0, hy + 0.07, 0.82]));
    parts.add('dark', roundBox(0.22, 0.07, 0.3, 0.02, [0, hy + 0.19, 0.82]));
    parts.add('red', extrudeSide([[0.66, hy + 0.22], [0.98, hy + 0.22], [1.0, hy + 0.34], [0.72, hy + 0.36]], 0.2, { bevel: 0.025, smooth: true }));
    parts.add('dark', box(0.15, 0.07, 0.02, [0, hy + 0.285, 1.0]));
    for (const pz of [0.7, 0.78, 0.86, 0.94]) {
      const g = tube([[0.14, hy + 0.08, pz], [0.25, hy + 0.12, pz], [0.33, hy + 0.24, pz - 0.05]], 0.022, 6, 6);
      parts.add('metal', both(g));
    }
    // side pipes
    const pipe = tube([[0.6, 0.42, 0.42], [0.66, 0.3, 0.3], [0.66, 0.29, -0.45], [0.68, 0.3, -0.62]], 0.045, 8, 16);
    parts.add('metal', both(pipe));
    parts.add('dark', both(cyl(0.05, 0.05, 0.3, 8, [0.662, 0.292, -0.05], [Math.PI / 2, 0, 0])));
    // grille teeth
    for (const x of [-0.24, -0.12, 0, 0.12, 0.24]) parts.add('metal', box(0.03, 0.16, 0.03, [x, 0.5, assets.surfaceZ(x, 0.5, -1, M.noseZ) + 0.01]));
    return {
      wheelScale: { front: 0.94, rear: 1.26, width: 1.0, rearWidth: 1.35 },
      exhausts: [[-0.68, 0.3, -0.68], [0.68, 0.3, -0.68]],
    };
  },

  cruiser(parts, assets) {
    // tail fins with rocket lights
    const fin = extrudeSide([[-0.2, 0.58], [-1.06, 0.6], [-1.22, 0.95], [-1.0, 0.74], [-0.5, 0.66]], 0.07, { x: 0.53, bevel: 0.02, smooth: true });
    parts.add('paint', both(fin));
    parts.add('taillight', both(cone(0.045, 0.14, 8, [0.53, 0.86, -1.2], [-Math.PI / 2 - 0.5, 0, 0])));
    // bumper bullets, hood ornament and a chrome grille bar
    for (const x of [-0.3, 0.3]) {
      parts.add('metal', sphere(0.06, [x, 0.36, assets.surfaceZ(x, 0.36, -1, M.noseZ) + 0.07], [0.9, 1.1, 1.3]));
      parts.add('metal', sphere(0.06, [x, 0.36, assets.surfaceZ(x, 0.36, 1, M.tailZ) - 0.07], [0.9, 1.1, 1.3]));
    }
    parts.add('metal', roundBox(0.46, 0.035, 0.03, 0.01, [0, 0.52, assets.surfaceZ(0, 0.52, -1, M.noseZ) + 0.012]));
    const hy = assets.surfaceY(0, 1.0, 0.75);
    parts.add('gold', sphere(0.035, [0, hy + 0.03, 1.0], [0.7, 1, 2.2]));
    parts.add('gold', extrudeSide([[0.98, hy + 0.03], [0.9, hy + 0.12], [0.86, hy + 0.03]], 0.014, { bevel: 0.004 }));
    return { exhausts: [[-0.3, 0.3, -1.22], [0.3, 0.3, -1.22]] };
  },

  sleigh(parts, assets) {
    // golden runners that curl up at the front
    const x = 0.7;
    const runner = tube(
      [[x, 0.2, -1.22], [x, 0.06, -1.05], [x, 0.045, 0.0], [x, 0.06, 1.0], [x, 0.22, 1.3], [x, 0.5, 1.4], [x, 0.7, 1.3], [x, 0.68, 1.14], [x, 0.56, 1.14]],
      0.03,
      6,
      40
    );
    parts.add('gold', both(runner));
    for (const z of [-0.3, 0.35]) parts.add('gold', both(tube([[x, 0.06, z], [x - 0.02, 0.2, z], [0.58, 0.3, z]], 0.02, 5, 6)));
    // fur trim along the top of the tail and a wreath on the nose
    parts.add('white', roundBox(1.16, 0.09, 0.1, 0.04, [0, 0.64, -1.13]));
    const nz = assets.surfaceZ(0, 0.6, -1, M.noseZ);
    parts.add('accent', torus(0.13, 0.04, [0, 0.6, nz + 0.03], null, 5, 12));
    parts.add('red', sphere(0.035, [0.09, 0.69, nz + 0.07]), sphere(0.035, [-0.1, 0.52, nz + 0.07]), sphere(0.03, [0.12, 0.55, nz + 0.07]));
    // bells on the flanks
    for (const bz of [0.3, 0.1, -0.1]) {
      parts.add('gold', both(sphere(0.035, [0.615, 0.4, bz])));
    }
    parts.add('red', both(roundBox(0.02, 0.03, 0.6, 0.008, [0.607, 0.43, 0.1])));
    // lantern
    const ly = assets.surfaceY(0.42, 0.95, 0.75);
    parts.add('gold', cyl(0.035, 0.045, 0.02, 6, [0.42, ly + 0.01, 0.95]), cone(0.05, 0.05, 6, [0.42, ly + 0.145, 0.95]));
    parts.add('headlight', cyl(0.034, 0.034, 0.1, 6, [0.42, ly + 0.07, 0.95]));
    return { exhausts: [[-0.3, 0.3, -1.22], [0.3, 0.3, -1.22]] };
  },
};

export function addKit(parts, assets, config) {
  return (KITS[config.body] || WORLD_LOOKS[config.body]?.body || KITS.stock)(parts, assets, config) || {};
}

// ---------------------------------------------------------- accessories --

const ACCESSORIES = {
  none() {},

  golfbag(parts, assets) {
    parts.add('atlas', assets.body.bag.clone());
  },

  flag(parts) {
    const x = -0.36;
    const z = M.rackZ;
    parts.add('dark', cyl(0.035, 0.045, 0.08, 6, [x, M.rackY + 0.04, z]));
    parts.add('white', tube([[x, M.rackY + 0.05, z], [x, 1.5, z - 0.02], [x, 2.25, z - 0.1]], 0.012, 5, 10));
    parts.add('accent', extrudeSide([[z - 0.1, 2.24], [z - 0.1, 1.98], [z - 0.52, 2.11]], 0.012, { x, bevel: 0.003 }));
    parts.add('gold', sphere(0.028, [x, 2.27, z - 0.1]));
  },

  cooler(parts) {
    const z = M.rackZ;
    const y = M.rackY;
    parts.add('accent', roundBox(0.56, 0.26, 0.3, 0.03, [0, y + 0.13, z]));
    parts.add('white', roundBox(0.59, 0.08, 0.33, 0.03, [0, y + 0.29, z]));
    parts.add('dark', tube([[-0.2, y + 0.33, z], [-0.2, y + 0.4, z], [0.2, y + 0.4, z], [0.2, y + 0.33, z]], 0.014, 5, 10));
    parts.add('dark', box(0.08, 0.06, 0.02, [0, y + 0.2, z - 0.155]));
  },

  wing(parts) {
    const z = M.rackZ - 0.05;
    const y = 1.02;
    parts.add('dark', both(extrudeSide([[z + 0.1, M.rackY], [z - 0.06, M.rackY], [z - 0.12, y], [z, y]], 0.03, { x: 0.34, bevel: 0.006 })));
    parts.add('paint', extrudeSide([[z + 0.12, y - 0.01], [z + 0.02, y + 0.035], [z - 0.2, y + 0.06], [z - 0.24, y + 0.035], [z - 0.2, y + 0.02]], 1.2, { bevel: 0.012, smooth: true }));
    parts.add('accent', both(extrudeSide([[z + 0.16, y - 0.06], [z + 0.14, y + 0.07], [z - 0.26, y + 0.13], [z - 0.28, y - 0.03]], 0.025, { x: 0.61, bevel: 0.006 })));
  },

  reindeer(parts, assets) {
    const hy = assets.surfaceY(0.3, 0.72, M.hoodY) - 0.02;
    const antler = [
      tube([[0.3, hy, 0.72], [0.36, hy + 0.2, 0.7], [0.5, hy + 0.36, 0.66], [0.52, hy + 0.5, 0.68]], 0.024, 5, 10),
      tube([[0.37, hy + 0.2, 0.7], [0.3, hy + 0.34, 0.74], [0.3, hy + 0.42, 0.76]], 0.019, 5, 6),
      tube([[0.47, hy + 0.33, 0.67], [0.6, hy + 0.4, 0.66], [0.64, hy + 0.48, 0.67]], 0.018, 5, 6),
    ];
    for (const g of antler) parts.add('wood', g, mirrorX(g));
    const nz = assets.surfaceZ(0, 0.66, -1, M.noseZ);
    parts.add('taillight', sphere(0.1, [0, 0.66, nz + 0.05], null, 1));
    // a little tail
    parts.add('white', sphere(0.08, [0, 0.52, assets.surfaceZ(0, 0.52, 1, M.tailZ) - 0.03], null, 1));
  },
};

export function addAccessory(parts, assets, config) {
  (ACCESSORIES[config.accessory] || WORLD_LOOKS[config.accessory]?.accessory || ACCESSORIES.none)(parts, assets, config);
}
