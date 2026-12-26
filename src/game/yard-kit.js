// Scenery shared by the Yard world's holes: the picket fence, the house, the trees beyond, and garden odds and ends.
import * as THREE from 'three';
import { mat4 } from './toon.js';
import { Kit, glow } from './household-kit.js';

export const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/** A tall picket fence round the garden, facing in from every side. */
export function gardenFence(group, Y, tones = ['#c08a54', '#b47e4a', '#c9945e', '#bb8650'], rail = '#a87444') {
  const k = new Kit(), H = 28, picket = [[-3.6, -4], [3.6, -4], [3.6, H - 4], [0, H], [-3.6, H - 4]];
  let i = 0;
  const plank = (x, z, ry) => k.slab(picket, 1.2, tones[(i * 7 + (i >> 2)) % 4], mat4(x, (i++ % 3) * 0.35, z, 0, ry, 0), { bevel: 0.25 });
  for (let x = Y.x0 + 4; x < Y.x1; x += 8) { plank(x, Y.z0 - 1.4, 0); plank(x, Y.z1 + 1.4, 0); }
  for (let z = Y.z0 + 4; z < Y.z1; z += 8) { plank(Y.x0 - 1.4, z, Math.PI / 2); plank(Y.x1 + 1.4, z, Math.PI / 2); }
  const xm = (Y.x0 + Y.x1) / 2, zm = (Y.z0 + Y.z1) / 2;
  for (const y of [7, 19]) {
    for (const z of [Y.z0 - 0.4, Y.z1 + 0.4]) k.round(xm, y, z, Y.x1 - Y.x0, 2.2, 1, 0.3, rail);
    for (const x of [Y.x0 - 0.4, Y.x1 + 0.4]) k.round(x, y, zm, 1, 2.2, Y.z1 - Y.z0, 0.3, rail);
  }
  group.add(k.mesh({ outline: 0.08 }));
}

/** The family house, its garden front looking down +z from `z` (turn it with `ry`), and the lawn that runs to the horizon. */
export function house(group, x, z, { ry = 0, y = 0, wall = '#f2dcc0', roof = '#a8503c', pane = '#ffe08a', grass = '#6fa648', trim = '#ffffff', shutter = '#4a8a84' } = {}) {
  const h = new Kit();
  h.cyl(x, y - 9, z + 230, 720, 720, 8, grass, 24);
  h.within(mat4(x, y, z, 0, ry, 0), (q) => {
    q.box(0, 50, 0, 210, 130, 60, wall).add(new THREE.CylinderGeometry(0, 150, 60, 4), roof, mat4(0, 145, 0, 0, Math.PI / 4, 0, 1, 1, 0.5));
    for (const dx of [-74, 74]) for (const wy of [36, 86]) {
      q.round(dx, wy, 30.5, 38, 32, 2, 0.6, trim).box(dx, wy, 31.6, 33, 27, 1, pane).box(dx, wy, 32.2, 1.4, 27, 1, trim).box(dx, wy, 32.2, 33, 1.4, 1, trim);
      for (const s of [-1, 1]) q.round(dx + s * 25, wy, 31, 10, 32, 1.6, 0.6, shutter);
    }
    q.box(0, 26, 30.5, 62, 58, 2, trim).box(-15, 26, 31.6, 27, 52, 1, pane).box(15, 26, 31.6, 27, 52, 1, pane).box(0, 92, 31, 26, 26, 2, trim).box(0, 92, 32, 21, 21, 1, pane).box(60, 146, 0, 16, 46, 16, '#b8604a');
  });
  group.add(h.mesh({ outline: 0, shadow: false }));
}

/** Big round trees over the fence: [[x, z, scale], ...]. */
export function farTrees(group, list, { y = 0, bark = '#7a5230', leaves = ['#6fae40', '#5f9e38', '#66a63c', '#5f9e38', '#78b848'] } = {}) {
  const h = new Kit();
  for (const [x, z, s] of list) {
    h.lathe(x, y - 6, z, [[11 * s, 0], [7 * s, 12 * s], [5.6 * s, 34 * s], [7 * s, 58 * s]], bark, 10);
    [[0, 78, 0, 27], [20, 62, 8, 21], [-20, 64, -6, 22], [4, 60, -20, 18], [-4, 60, 20, 18]].forEach(([dx, dy, dz, r], i) => h.add(new THREE.IcosahedronGeometry(r * s, 2), leaves[i], mat4(x + dx * s, y + dy * s, z + dz * s)));
  }
  group.add(h.mesh({ outline: 0, shadow: false }));
}
/** A ring of far trees round a garden. */
export const treeRing = (Y, n, seed = 1, out = 62) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2 + hash(i, seed) * 0.3, cx = (Y.x0 + Y.x1) / 2, cz = (Y.z0 + Y.z1) / 2;
  return [cx + Math.cos(a) * ((Y.x1 - Y.x0) / 2 + out) * 1.15, cz + Math.sin(a) * ((Y.z1 - Y.z0) / 2 + out) * 1.15, 1.15 + hash(i, seed + 2) * 0.4];
}).filter(([, z]) => z > Y.z0 - 20);

/** A pointed or rounded leaf `L` long and `W` wide, lying along +x from the origin, curling by `droop`. */
export function leaf(k, m, L, W, color, { droop = 0.3, notch = 0, rib = null } = {}) {
  const n = 8, pos = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, w = W * 0.5 * Math.sin(Math.PI * Math.min(1, u * 0.94 + 0.06)) ** 0.8 * (notch && i % 2 ? 1 - notch : 1), y = -droop * L * u * u + 0.12 * L * u;
    pos.push(u * L, y + w * 0.25, -w, u * L, y, 0, u * L, y + w * 0.25, w);
    if (i < n) for (const s of [0, 1]) { const a = i * 3 + s; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
  }
  const back = idx.slice(); for (let i = 0; i < back.length; i += 3) [back[i], back[i + 1]] = [back[i + 1], back[i]];
  const g = new THREE.BufferGeometry();
  // Two skins a hair apart, so a leaf shows from both sides.
  g.setAttribute('position', new THREE.Float32BufferAttribute([...pos, ...pos.map((v, i) => (i % 3 === 1 ? v - 0.06 : v))], 3));
  g.setIndex([...idx, ...back.map((i) => i + pos.length / 3)]);
  g.computeVertexNormals();
  k.add(g, color, m);
  if (rib) k.within(m, (q) => q.tube([[0, 0.05, 0], [L * 0.5, (0.06 - droop * 0.25) * L + 0.05, 0], [L * 0.95, (0.114 - droop * 0.9) * L + 0.05, 0]], Math.max(0.05, W * 0.035), rib, 6, 5));
}

/** Small things that drift on a current: at(i, t) gives [x, z, turn] for each, t in 0..1. */
export function drifters(group, n, geo, colors, y, speed, at) {
  const mesh = new THREE.InstancedMesh(geo, glow('#ffffff', { side: THREE.DoubleSide }), n), m = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < n; i++) mesh.setColorAt(i, c.set(colors[i % colors.length]));
  mesh.frustumCulled = false;
  group.add(mesh);
  return (time) => {
    for (let i = 0; i < n; i++) { const [x, z, r] = at(i, (time * speed + i / n) % 1); mesh.setMatrixAt(i, m.makeRotationY(r).setPosition(x, y + Math.sin(time * 2 + i) * 0.04, z)); }
    mesh.instanceMatrix.needsUpdate = true;
  };
}
/** A flat petal for drifters. */
export const petal = (s = 1) => new THREE.CircleGeometry(0.5 * s, 7).rotateX(-Math.PI / 2).scale(1.5, 1, 0.9);

/** Rings that open out on water, in a loop: spots are [x, z]. */
export function ripples(group, spots, y, { r = 4, period = 3, color = '#ffffff' } = {}) {
  const geo = new THREE.RingGeometry(0.86, 1, 28).rotateX(-Math.PI / 2);
  const list = spots.flatMap(([x, z], i) => [0, 0.5].map((p) => { const m = new THREE.Mesh(geo, glow(color, { transparent: true, opacity: 0, depthWrite: false })); m.position.set(x, y, z); group.add(m); return { m, p: p + i * 0.17 }; }));
  return (time) => { for (const { m, p } of list) { const u = (time / period + p) % 1; m.scale.setScalar(0.3 + u * r); m.material.opacity = 0.55 * (1 - u); } };
}
