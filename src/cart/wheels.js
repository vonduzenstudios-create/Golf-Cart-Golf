// Wheels: the model's own wheel plus procedural tyres and rims.
// Wheel space: axle along X, outer face towards +X, radius 0.23, origin at the hub.

import { Parts, box, cyl, latheX, sphere, torus, place, normalize } from './geo.js';
import * as THREE from 'three';
import { WORLD_LOOKS } from './worlds/index.js';

const R = 0.23; // tyre radius
const RIM = 0.131; // rim radius
const FACE = 0.07; // x of the rim face

function tyreProfile(halfW, round) {
  const rin = 0.122;
  if (round) {
    // fat balloon tyre: a near-circular cross-section
    const pts = [[-halfW * 0.5, rin]];
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * (1 - i / 8);
      pts.push([Math.cos(a) * halfW, rin + 0.02 + Math.sin(a) * (R - rin - 0.02)]);
    }
    pts.push([halfW * 0.5, rin]);
    return pts;
  }
  const c = 0.03;
  return [
    [-halfW + 0.01, rin],
    [-halfW, rin + 0.03],
    [-halfW, R - c],
    [-halfW + c, R],
    [halfW - c, R],
    [halfW, R - c],
    [halfW, rin + 0.03],
    [halfW - 0.01, rin],
  ];
}

function addTyre(parts, assets, kind) {
  switch (kind) {
    case 'slick':
      parts.add('tire', latheX(tyreProfile(0.125, false), 20));
      // thin coloured line on the sidewall, like a racing compound marking
      parts.add('accent', latheX([[0.124, 0.19], [0.13, 0.186], [0.13, 0.172], [0.124, 0.168]], 20));
      break;
    case 'balloon':
      parts.add('tire', latheX(tyreProfile(0.15, true), 18));
      break;
    case 'offroad': {
      parts.add('tire', assets.wheel.tire.clone());
      const n = 12;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        for (const side of [-1, 1]) {
          const aa = a + (side > 0 ? Math.PI / n : 0);
          const g = box(0.085, 0.04, 0.062, [side * 0.058, 0, 0], [0, side * 0.35, 0]);
          place(g, [0, R + 0.004, 0]);
          place(g, [0, 0, 0], [aa, 0, 0]);
          parts.add('tire', g);
        }
      }
      break;
    }
    case 'whitewall':
      parts.add('tire', assets.wheel.tire.clone());
      parts.add('white', latheX([[0.09, 0.2], [0.106, 0.19], [0.106, 0.158], [0.09, 0.148]], 20));
      break;
    case 'standard':
    default:
      parts.add('tire', assets.wheel.tire.clone());
  }
}

function spoke(len, width, thick, angle, x = FACE + 0.01, tilt = 0) {
  const g = box(thick, len, width, [0, len / 2 + 0.02, 0], [0, tilt, 0]);
  place(g, [x, 0, 0], [angle, 0, 0]);
  return g;
}

function addRim(parts, assets, kind) {
  if (kind === 'stock') {
    parts.add('rim', assets.wheel.rim.clone());
    parts.add('accent', assets.wheel.hub.clone());
    parts.add('dark', assets.wheel.drum.clone());
    return;
  }
  if (WORLD_LOOKS[kind]) {
    WORLD_LOOKS[kind].rims(parts, assets);
    return;
  }
  // dark barrel behind every procedural rim
  parts.add('dark', latheX([[-0.075, 0.118], [0.045, 0.124], [0.045, 0.0]], 16));
  const lip = () => latheX([[0.04, 0.126], [FACE + 0.022, 0.134], [FACE + 0.026, 0.126], [FACE + 0.012, 0.108], [0.046, 0.104]], 20);
  const cap = (r = 0.03) => sphere(r, [FACE + 0.012, 0, 0], [0.55, 1, 1]);
  switch (kind) {
    case 'five':
      parts.add('rim', lip(), cap(0.036));
      for (let i = 0; i < 5; i++) parts.add('rim', spoke(0.095, 0.038, 0.02, (i / 5) * Math.PI * 2));
      break;
    case 'turbine':
      parts.add('rim', lip(), cap(0.03));
      for (let i = 0; i < 10; i++) parts.add('rim', spoke(0.094, 0.03, 0.012, (i / 10) * Math.PI * 2, FACE + 0.008, 0.6));
      break;
    case 'star': {
      parts.add('rim', lip());
      const shape = new THREE.Shape();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const r = i % 2 ? 0.05 : 0.118;
        if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      const g = normalize(new THREE.ExtrudeGeometry(shape, { depth: 0.014, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1 }), { facet: true });
      g.rotateY(Math.PI / 2);
      g.translate(FACE + 0.002, 0, 0);
      parts.add('rim', g);
      parts.add('accent', cap(0.022));
      break;
    }
    case 'dish':
      parts.add('rim', latheX([[0.04, 0.126], [FACE + 0.024, 0.134], [FACE + 0.026, 0.124], [0.05, 0.085], [0.046, 0.05], [0.05, 0.0]], 20));
      parts.add('accent', sphere(0.034, [0.052, 0, 0], [0.7, 1, 1]));
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        parts.add('dark', cyl(0.009, 0.009, 0.012, 6, [0.056, Math.cos(a) * 0.066, Math.sin(a) * 0.066], [0, 0, Math.PI / 2]));
      }
      break;
    case 'wire':
      parts.add('rim', lip(), cap(0.026), torus(0.04, 0.008, [FACE + 0.012, 0, 0], [0, Math.PI / 2, 0], 5, 12));
      for (let i = 0; i < 16; i++) {
        parts.add('rim', spoke(0.098, 0.008, 0.008, (i / 16) * Math.PI * 2, FACE + 0.006 + (i % 2) * 0.01, (i % 2 ? 1 : -1) * 0.25));
      }
      break;
    default:
      parts.add('rim', assets.wheel.rim.clone());
  }
}

/**
 * Geometry for one wheel, per material name.
 * @param {object} assets from loadCartAssets
 * @param {{ tires: string, rims: string }} config
 * @param {{ radius?: number, width?: number }} [scale]
 */
export function buildWheelParts(assets, config, scale = {}) {
  const parts = new Parts();
  addTyre(parts, assets, config.tires);
  addRim(parts, assets, config.rims);
  const r = scale.radius ?? 1;
  const w = scale.width ?? 1;
  if (r !== 1 || w !== 1) parts.transform(new THREE.Matrix4().makeScale(w, r, r));
  return parts.merged();
}

export const WHEEL_RADIUS = R;
export const WHEEL_RIM_RADIUS = RIM;
