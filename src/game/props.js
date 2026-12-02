// Procedural low-poly props. Each kind builds a few vertex-coloured variants that are drawn instanced.
import * as THREE from 'three';
import { paint, merge, mat4, vcolMat } from './toon.js';

const cyl = (rt, rb, h, seg = 6) => new THREE.CylinderGeometry(rt, rb, h, seg);
const cone = (r, h, seg = 7) => new THREE.ConeGeometry(r, h, seg);
const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const shade = (hex, f) => '#' + new THREE.Color(hex).multiplyScalar(f).getHexString();

function tree(v) {
  const greens = ['#4caf50', '#5fbf4a', '#3f9d4b'];
  const g = greens[v % 3];
  return merge([
    paint(cyl(0.38, 0.55, 4.2), '#7a5230', mat4(0, 2.1, 0)),
    paint(ico(2.4), g, mat4(0, 5.6, 0, 0.3 * v, v, 0, 1, 0.85, 1)),
    paint(ico(1.7), shade(g, 1.12), mat4(1.3, 6.9, 0.4, v, 0.5, 0)),
    paint(ico(1.5), shade(g, 0.9), mat4(-1.2, 4.9, -0.8, 0.2, v * 2, 0)),
  ]);
}
function pine(v, snowy) {
  const g = snowy ? '#2f6f57' : ['#2f7d4f', '#37895a', '#2a7048'][v % 3];
  const parts = [paint(cyl(0.35, 0.5, 2.4), '#6b4a2e', mat4(0, 1.2, 0))];
  const layers = [[2.6, 3.4, 3.2], [2.1, 3.0, 5.0], [1.5, 2.6, 6.7]];
  layers.forEach(([r, h, y], i) => {
    parts.push(paint(cone(r, h), shade(g, 1 + i * 0.06), mat4(0, y, 0, 0, i * 0.5 + v, 0)));
    if (snowy) parts.push(paint(cone(r * 0.62, h * 0.5), '#f4f9ff', mat4(0, y + h * 0.27, 0, 0, i * 0.5 + v, 0)));
  });
  return merge(parts);
}
function rock(v, snowy) {
  const parts = [paint(ico(1.5), ['#8d8f98', '#9a9aa2', '#7f838c'][v % 3], mat4(0, 0.3, 0, v, v * 2, v * 3, 1, 0.7, 0.9))];
  if (snowy) parts.push(paint(ico(1.1), '#f4f9ff', mat4(0, 0.85, 0, v, v, 0, 1, 0.45, 0.9)));
  return merge(parts);
}
function bush(v) {
  const g = ['#58b24c', '#4aa052', '#6cc04a'][v % 3];
  return merge([paint(ico(0.9), g, mat4(0, 0.5, 0, v, v, 0, 1, 0.75, 1)), paint(ico(0.6), shade(g, 1.1), mat4(0.6, 0.45, 0.2, 0, v, 0))]);
}
function flowers(v) {
  const cols = ['#ff6b8b', '#ffd23f', '#ffffff', '#c58bff'];
  const parts = [];
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + v, r = 0.25 + (i % 2) * 0.3;
    parts.push(paint(cyl(0.03, 0.03, 0.45, 4), '#3f8f3f', mat4(Math.cos(a) * r, 0.22, Math.sin(a) * r)));
    parts.push(paint(new THREE.OctahedronGeometry(0.14), cols[(v + i) % 4], mat4(Math.cos(a) * r, 0.5, Math.sin(a) * r, 0, a, 0)));
  }
  return merge(parts);
}
function gift(v) {
  const combos = [['#e53935', '#ffd54f'], ['#2e7d32', '#ffffff'], ['#1e88e5', '#ffd54f'], ['#8e24aa', '#f8bbd0']];
  const [c, r] = combos[v % 4];
  return merge([
    paint(box(2, 2, 2), c, mat4(0, 0, 0)),
    paint(box(2.06, 2.06, 0.36), r), paint(box(0.36, 2.06, 2.06), r),
    paint(new THREE.TorusGeometry(0.3, 0.1, 4, 6), r, mat4(-0.3, 1.2, 0, 0, 0, 0.5)), paint(new THREE.TorusGeometry(0.3, 0.1, 4, 6), r, mat4(0.3, 1.2, 0, 0, 0, -0.5)),
  ]);
}
function candy() {
  const parts = [];
  const n = 12, r = 0.45, seg = 0.55;
  for (let i = 0; i < n; i++) parts.push(paint(cyl(r, r, seg, 7), i % 2 ? '#e53935' : '#ffffff', mat4(0, seg / 2 + i * seg, 0)));
  const top = n * seg, hr = 1.1;
  for (let i = 0; i <= 7; i++) {
    const a = (i / 7) * Math.PI;
    parts.push(paint(cyl(r, r, 0.62, 7), (i + n) % 2 ? '#e53935' : '#ffffff', mat4(hr - Math.cos(a) * hr, top + Math.sin(a) * hr, 0, 0, 0, Math.PI / 2 - a + Math.PI / 2)));
  }
  return merge(parts);
}
function snowman() {
  return merge([
    paint(ico(1.5, 1), '#f7fbff', mat4(0, 1.3, 0)), paint(ico(1.1, 1), '#f7fbff', mat4(0, 3.2, 0)), paint(ico(0.78, 1), '#ffffff', mat4(0, 4.7, 0)),
    paint(cone(0.16, 0.8, 5), '#ff8f3f', mat4(0, 4.7, 0.95, Math.PI / 2, 0, 0)),
    paint(ico(0.1), '#222', mat4(-0.28, 4.95, 0.68)), paint(ico(0.1), '#222', mat4(0.28, 4.95, 0.68)),
    paint(cyl(0.75, 0.75, 0.1, 8), '#222', mat4(0, 5.35, 0)), paint(cyl(0.5, 0.5, 0.8, 8), '#222', mat4(0, 5.75, 0)), paint(cyl(0.52, 0.52, 0.16, 8), '#e53935', mat4(0, 5.5, 0)),
    paint(cyl(0.05, 0.05, 1.8, 4), '#6b4a2e', mat4(1.5, 3.5, 0, 0, 0, -1.0)), paint(cyl(0.05, 0.05, 1.8, 4), '#6b4a2e', mat4(-1.5, 3.5, 0, 0, 0, 1.0)),
    paint(ico(0.13), '#222', mat4(0, 3.6, 1.02)), paint(ico(0.13), '#222', mat4(0, 3.0, 1.08)),
  ]);
}
function lamp() {
  return merge([
    paint(cyl(0.14, 0.2, 5.6, 6), '#2b2f3a', mat4(0, 2.8, 0)),
    paint(box(0.8, 0.9, 0.8), '#fff3b0', mat4(0, 6.0, 0)),
    paint(cone(0.75, 0.5, 4), '#2b2f3a', mat4(0, 6.7, 0, 0, Math.PI / 4, 0)),
    paint(cone(0.5, 0.3, 4), '#f4f9ff', mat4(0, 6.95, 0, 0, Math.PI / 4, 0)),
  ]);
}
function bigtree() {
  const parts = [paint(cyl(0.9, 1.2, 3), '#6b4a2e', mat4(0, 1.5, 0))];
  const orn = ['#e53935', '#ffd54f', '#1e88e5', '#ffffff', '#ff8f3f'];
  for (let i = 0; i < 5; i++) {
    const r = 5.2 - i * 0.95, h = 4.6, y = 4 + i * 2.6;
    parts.push(paint(cone(r, h, 9), i % 2 ? '#2f7d4f' : '#286e45', mat4(0, y, 0, 0, i * 0.4, 0)));
    parts.push(paint(cone(r * 0.5, h * 0.4, 9), '#f4f9ff', mat4(0, y + h * 0.31, 0, 0, i * 0.4, 0)));
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2 + i;
      parts.push(paint(ico(0.32), orn[(k + i) % 5], mat4(Math.cos(a) * r * 0.78, y - h * 0.32, Math.sin(a) * r * 0.78)));
    }
  }
  parts.push(paint(new THREE.OctahedronGeometry(0.9), '#ffe45c', mat4(0, 17.6, 0, 0, 0, 0, 1, 1.4, 0.5)));
  return merge(parts);
}

const BUILDERS = {
  tree: (v) => tree(v), pine: (v) => pine(v, false), snowpine: (v) => pine(v, true), rock: (v) => rock(v, false), snowrock: (v) => rock(v, true),
  bush, flowers, gift, candy, snowman, lamp, bigtree,
};
const VARIANTS = { tree: 3, pine: 3, snowpine: 3, rock: 3, snowrock: 3, bush: 3, flowers: 4, gift: 4, candy: 1, snowman: 1, lamp: 1, bigtree: 1 };
const NO_SHADOW = new Set(['flowers']);

export function buildProps(course) {
  const group = new THREE.Group();
  const material = vcolMat();
  const buckets = new Map();
  for (const p of course.props) {
    if (!BUILDERS[p.kind]) continue;
    const key = p.kind + ':' + ((p.v || 0) % VARIANTS[p.kind]);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(p);
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const [key, list] of buckets) {
    const [kind, v] = key.split(':');
    const geo = BUILDERS[kind](Number(v));
    const mesh = new THREE.InstancedMesh(geo, material, list.length);
    list.forEach((p, i) => {
      const s = p.s || 1;
      const yOff = kind === 'gift' ? s * 0.9 : 0;
      q.setFromEuler(e.set(0, p.rot || 0, 0));
      m.compose(new THREE.Vector3(p.x, p.y + yOff, p.z), q, new THREE.Vector3(s, s, s));
      mesh.setMatrixAt(i, m);
    });
    mesh.castShadow = !NO_SHADOW.has(kind);
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  return group;
}
