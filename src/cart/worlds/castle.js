// Castle set: round shields, crown jewels, catapult, battlements, battering ram.
import * as THREE from 'three';
import { MODEL as M } from '../model.js';
import { both, box, cone, cyl, extrudeSide, latheX, roundBox, sphere, strut, torus, tube } from '../geo.js';
import { onRim, plate, posts, tint } from './kit.js';

const pennant = (parts, [x, y, z], h, material = 'roof') => {
  parts.add('dark', strut([x, y, z], [x, y + h, z], 0.011, 4));
  parts.add(material, extrudeSide([[z, y + h], [z, y + h - 0.13], [z - 0.24, y + h - 0.065]], 0.014, { x, bevel: 0.003 }));
  parts.add('gold', sphere(0.02, [x, y + h + 0.01, z], null, 0));
};

export default {
  rims(parts) {
    // a quartered shield with an iron edge and boss
    for (let q = 0; q < 4; q++) {
      const a0 = (q * Math.PI) / 2;
      const pts = [[0, 0]];
      for (let i = 0; i <= 5; i++) pts.push([Math.cos(a0 + (i / 5) * (Math.PI / 2)) * 0.13, Math.sin(a0 + (i / 5) * (Math.PI / 2)) * 0.13]);
      parts.add(q % 2 ? 'rim' : 'white', onRim(plate(pts, 0.03, { bevel: 0 }), 0.004));
    }
    parts.add('metal', latheX([[0.05, 0.146], [0.1, 0.146], [0.1, 0.12], [0.05, 0.12]], 20), onRim(sphere(0.036, [0, 0, 0], [1, 1, 0.8]), 0.022));
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      parts.add('gold', onRim(sphere(0.011, [Math.cos(a) * 0.133, Math.sin(a) * 0.133, 0], null, 0), 0.031));
    }
  },

  accessory(parts) {
    const y = M.rackY;
    const z = M.rackZ - 0.02;
    for (const s of [-1, 1]) {
      parts.add('wood', box(0.06, 0.07, 0.46, [s * 0.2, y + 0.05, z]), strut([s * 0.2, y + 0.06, z + 0.13], [s * 0.2, y + 0.42, z], 0.026, 5), strut([s * 0.2, y + 0.06, z - 0.17], [s * 0.2, y + 0.42, z], 0.026, 5));
      parts.add('dark', torus(0.07, 0.022, [s * 0.27, y + 0.07, z - 0.14], [0, Math.PI / 2, 0], 5, 12), torus(0.07, 0.022, [s * 0.27, y + 0.07, z + 0.12], [0, Math.PI / 2, 0], 5, 12));
    }
    parts.add('wood', strut([-0.24, y + 0.42, z], [0.24, y + 0.42, z], 0.03, 6), strut([-0.2, y + 0.06, z - 0.15], [0.2, y + 0.06, z - 0.15], 0.022, 5));
    // throwing arm, cocked back with a boulder in the spoon
    parts.add('wood', strut([0, y + 0.3, z + 0.13], [0, y + 0.62, z - 0.34], 0.03, 6));
    parts.add('bone', torus(0.045, 0.02, [0, y + 0.4, z - 0.02], [0.95, 0, 0], 5, 10));
    parts.add('dark', cyl(0.12, 0.07, 0.07, 8, [0, y + 0.66, z - 0.37]));
    parts.add('stone', sphere(0.115, [0, y + 0.75, z - 0.37], null, 0), sphere(0.08, [0, y + 0.27, z + 0.13], [1.2, 1, 1], 0));
  },

  roof(parts) {
    posts(parts, 'stone', M.roofY + 0.03, 0.045, 6);
    const cz = -0.09;
    const hw = 0.66;
    const hl = 0.97;
    parts.add('stone', roundBox(hw * 2, 0.12, hl * 2, 0.015, [0, 1.925, cz]));
    parts.add('roof', box(hw * 2 - 0.3, 0.03, hl * 2 - 0.3, [0, 1.99, cz]));
    for (let i = 0; i < 5; i++) parts.add('stone', both(box(0.12, 0.17, 0.2, [hw - 0.05, 2.05, cz - 0.62 + i * 0.31])));
    for (const s of [-1, 1]) for (const x of [-0.29, 0, 0.29]) parts.add('stone', box(0.18, 0.17, 0.12, [x, 2.05, cz + s * (hl - 0.05)]));
    // corner turrets
    for (const s of [-1, 1]) {
      const z = cz + s * (hl - 0.06);
      parts.add('stone', both(cyl(0.14, 0.12, 0.42, 8, [hw - 0.04, 2.0, z])), both(cone(0.12, 0.16, 8, [hw - 0.04, 1.71, z], [Math.PI, 0, 0])), both(cyl(0.165, 0.165, 0.06, 8, [hw - 0.04, 2.2, z])));
      parts.add('roof', both(cone(0.18, 0.34, 8, [hw - 0.04, 2.4, z])));
      parts.add('dark', both(box(0.02, 0.12, 0.045, [hw + 0.09, 2.03, z])));
      for (const x of [-1, 1]) pennant(parts, [x * (hw - 0.04), 2.54, z], 0.24, 'accent');
    }
  },

  body(parts, assets) {
    // the ram: a banded log on chains with an iron ram's head
    const nose = M.noseZ;
    const y = 0.56;
    parts.add('wood', cyl(0.125, 0.125, 0.5, 10, [0, y, nose + 0.08], [Math.PI / 2, 0, 0]));
    for (const dz of [0.0, 0.22]) parts.add('metal', cyl(0.138, 0.138, 0.05, 10, [0, y, nose + dz], [Math.PI / 2, 0, 0]));
    parts.add('metal', cyl(0.1, 0.15, 0.16, 8, [0, y, nose + 0.38], [Math.PI / 2, 0, 0]), sphere(0.115, [0, y - 0.01, nose + 0.46], [0.85, 0.85, 1]));
    parts.add('gold', both(tube([[0.09, y + 0.1, nose + 0.34], [0.22, y + 0.17, nose + 0.3], [0.31, y + 0.05, nose + 0.32], [0.28, y - 0.09, nose + 0.4], [0.18, y - 0.08, nose + 0.46], [0.19, y + 0.0, nose + 0.45]], 0.036, 6, 18)));
    parts.add('dark', both(sphere(0.02, [0.06, y + 0.06, nose + 0.52], null, 0)));
    // gallows frame it hangs from
    parts.add('wood', both(strut([0.32, 0.36, nose - 0.02], [0.24, 0.96, nose + 0.08], 0.034, 6)), strut([-0.3, 0.95, nose + 0.08], [0.3, 0.95, nose + 0.08], 0.036, 6));
    parts.add('metal', both(strut([0.09, 0.94, nose + 0.08], [0.09, y + 0.1, nose + 0.08], 0.013, 4)));
    // plank walls with iron bands, and a shield hung on each
    const x = 0.65;
    for (let i = 0; i < 3; i++) parts.add('wood', both(roundBox(0.045, 0.098, 0.94, 0.012, [x, 0.265 + i * 0.104, 0])));
    for (const z of [-0.36, 0.36]) parts.add('metal', both(box(0.058, 0.33, 0.05, [x, 0.37, z])));
    const shield = plate([[-0.13, 0.16], [0, 0.185], [0.13, 0.16], [0.125, 0.0], [0.075, -0.11], [0, -0.17], [-0.075, -0.11], [-0.125, 0.0]], 0.03);
    const cross = [plate([[-0.025, 0.17], [0.025, 0.17], [0.025, -0.14], [-0.025, -0.14]], 0.02, { z: 0.014, bevel: 0 }), plate([[-0.122, 0.07], [0.122, 0.07], [0.122, 0.02], [-0.122, 0.02]], 0.02, { z: 0.014, bevel: 0 })];
    for (const s of [-1, 1]) {
      const hang = (g) => g.clone().rotateY((s * Math.PI) / 2).translate(s * 0.695, 0.39, 0);
      parts.add('accent', hang(shield));
      parts.add('gold', cross.map(hang));
    }
    // stone merlons round the hood and tail
    for (const bx of [-0.4, -0.13, 0.13, 0.4]) parts.add('stone', box(0.16, 0.13, 0.11, [bx, 0.71, M.tailZ - 0.01]));
    parts.add('stone', box(1.1, 0.07, 0.13, [0, 0.63, M.tailZ - 0.01]));
    const hy = assets.surfaceY(0.46, 0.74, M.hoodY);
    parts.add('stone', both(cyl(0.085, 0.1, 0.16, 8, [0.46, hy + 0.05, 0.74])), both(cyl(0.105, 0.105, 0.045, 8, [0.46, hy + 0.14, 0.74])));
    parts.add('headlight', both(cone(0.06, 0.16, 6, [0.46, hy + 0.23, 0.74])));
    return {};
  },

  trail: {
    geometry: () => tint(new THREE.OctahedronGeometry(1, 0).scale(0.8, 1.15, 0.8), '#ffffff'),
    rate: 52, life: [0.7, 1.1], size: [0.09, 0.16], speed: 2.2, spread: 1.4, rise: 2.0, gravity: 5, drag: 1.4, spin: 10,
    scale: (t) => (t > 0.75 ? (1 - t) / 0.25 : Math.min(1, t * 8)),
    colour(t, p, base, out, tmp) {
      // ruby, emerald, sapphire, gold, with a glint as they turn
      const k = Math.floor(p.seed * 4);
      if (k === 0) out.copy(base);
      else out.set(['', '#1fbf6a', '#3a6ff7', '#ffc93c'][k]);
      out.lerp(tmp.set('#ffffff'), 0.75 * Math.max(0, Math.sin(p.seed * 60 + t * 18)) ** 4);
    },
  },
};
