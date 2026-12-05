// Low-poly props, drawn instanced. Nature (trees, rocks, plants) comes from public/models/nature.glb, which
// scripts/build-nature.mjs makes from Quaternius' CC0 "Ultimate Nature Pack"; it is flat-shaded and painted
// here with the game's toon palette. Themed props (gifts, candy canes, lamps...) are built in code, and so
// are stand-ins for the nature kinds if the model file fails to load.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { NATURE } from '../../shared/nature-data.js';
import { paint, merge, mat4, vcolMat } from './toon.js';
import { HAUNTED_BUILDERS, HAUNTED_VARIANTS } from './haunted-props.js';
import { CANDY_BUILDERS, CANDY_VARIANTS } from './candy-props.js';

// Pack material name -> toon colour. Kinds can override single entries.
const PALETTE = {
  Wood: '#7a5230', LightWood: '#c79a62', White: '#ece8dc', Black: '#3b3a40', Green: '#55b548', DarkGreen: '#3f9d4b',
  Orange: '#e9742b', LightOrange: '#f5a83a', Snow: '#f4f9ff', Rock: '#8d8f98', Berry: '#e23d55', Pink: '#ff6b9d',
  Yellow: '#ffd23f', Cyan: '#6fd3ea', Coconuts: '#5d4028', Leaves: '#58b24c', Mushroom_Top: '#e0503f', Mushroom_Bottom: '#f3e9d4',
};
const KIND_PALETTE = {
  pine: { Green: '#2f7d4f', DarkGreen: '#286e45', Wood: '#6b4a2e' },
  snowpine: { Green: '#2f6f57', Wood: '#6b4a2e' },
  snowtree: { Green: '#3c8a5c', DarkGreen: '#2f6f57' },
  snowbush: { Green: '#3c8a5c' },
  deadtree: { Wood: '#6f5a4c' },
  willow: { Green: '#7cc653', DarkGreen: '#5aa946' },
  palm: { Green: '#5cc04f', DarkGreen: '#3fa04a', Wood: '#a57c4f' },
  birch: { Green: '#7ccf52', DarkGreen: '#58b24c' },
  grass: { Green: '#5db54a' },
  plant: { Green: '#49a651', DarkGreen: '#3f9d4b' },
  lilypad: { Green: '#3fa35a' },
  rock: { Green: '#6aa84f' },
};
const shadeBy = [1, 1.07, 0.93, 1.03, 0.97];

let nature = null; // Map of model name -> [{ material, geometry }]
/** Loads the nature models once. Safe to skip: props fall back to code-built stand-ins. */
export async function loadNatureAsset() {
  if (nature) return nature;
  try {
    const gltf = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}models/nature.glb`);
    gltf.scene.updateMatrixWorld(true);
    const map = new Map(), v = new THREE.Vector3();
    for (const node of gltf.scene.children) {
      const parts = [];
      node.traverse((o) => {
        if (!o.isMesh) return;
        // Positions are 16-bit integers scaled by the node; bake them to floats in game units.
        const src = o.geometry.attributes.position, pos = new Float32Array(src.count * 3);
        for (let i = 0; i < src.count; i++) v.fromBufferAttribute(src, i).applyMatrix4(o.matrixWorld).toArray(pos, i * 3);
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        g.setIndex(o.geometry.index);
        parts.push({ material: o.material.name, geometry: g });
      });
      map.set(node.name, parts);
    }
    nature = map;
  } catch (e) {
    console.warn('nature models failed to load, using code-built props', e);
    nature = new Map();
  }
  return nature;
}
function natureGeo(kind, v) {
  const entry = NATURE[kind]?.[v];
  const parts = entry && nature?.get(entry.m);
  if (!parts?.length) return null;
  const k = shadeBy[v % shadeBy.length];
  return merge(parts.map((p) => {
    const hex = entry.tint?.[p.material] || KIND_PALETTE[kind]?.[p.material] || PALETTE[p.material] || '#ff00ff';
    return paint(p.geometry, '#' + new THREE.Color(hex).multiplyScalar(k).getHexString());
  }));
}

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

// --- Pirate Cove
function shipwreck() {
  const dark = '#5b3a22', mid = '#7a5230', light = '#9c6b3f';
  const parts = [];
  // Hull: stacked planks that taper towards the bow (+z) and the stern, listing to one side.
  const list = mat4(0, 0, 0, 0, 0, 0.16);
  for (let i = 0; i < 6; i++) {
    const y = 0.45 + i * 0.85, w = 2.4 + i * 0.28;
    for (const side of [-1, 1]) parts.push(paint(box(0.4, 0.8, 17 - Math.abs(i - 3) * 0.8), i % 2 ? mid : light, mat4(side * w, y, 0)));
    parts.push(paint(cone(w + 0.2, 4.2, 4), i % 2 ? mid : light, mat4(0, y, 9.6 - Math.abs(i - 3) * 0.3, Math.PI / 2, Math.PI / 4, 0, 1, 1, 0.2 + i * 0.02)));
  }
  parts.push(paint(box(5.2, 0.5, 17), dark, mat4(0, 0.3, 0)));
  parts.push(paint(box(5.6, 0.3, 6.5), light, mat4(0, 4.1, -6.5))); // stern deck
  parts.push(paint(box(5.9, 1.4, 0.4), mid, mat4(0, 4.9, -9.6))); // transom
  parts.push(paint(box(1.4, 1.2, 1.2), '#2a1a10', mat4(2.95, 2.1, 2, 0, 0, 0.1))); // hole in the side
  parts.push(paint(box(1.0, 0.9, 1.0), '#2a1a10', mat4(-2.95, 3.0, -2.5)));
  // Broken mainmast, tattered sail and the Jolly Roger.
  parts.push(paint(cyl(0.32, 0.4, 11, 7), dark, mat4(0, 5.5, 1.5, 0.12, 0, -0.08)));
  parts.push(paint(cyl(0.18, 0.2, 7, 6), dark, mat4(0, 8.6, 1.9, 0, 0, Math.PI / 2 - 0.15)));
  parts.push(paint(box(5.6, 3.6, 0.08), '#efe3c2', mat4(0.3, 6.6, 1.95, 0.1, 0, -0.1)));
  parts.push(paint(box(1.8, 1.2, 0.06), '#1d1d22', mat4(0.6, 11.0, 1.4, 0, 0, 0)));
  parts.push(paint(ico(0.3), '#f4f4f4', mat4(0.6, 11.1, 1.36)));
  parts.push(paint(cyl(0.18, 0.22, 6, 6), dark, mat4(0, 4.2, -5.5, -0.5, 0, 0.3))); // snapped mizzen
  return merge(parts).applyMatrix4(list);
}
function chest(v) {
  const wood = v % 2 ? '#8a5a2b' : '#7a4c24', band = '#d9a520';
  return merge([
    paint(box(3, 1.4, 2), wood, mat4(0, 0.7, 0)),
    paint(cyl(1, 1, 3, 8), wood, mat4(0, 1.4, -0.25, 0, 0, Math.PI / 2, 1, 1, 0.9)),
    paint(box(0.22, 2.6, 2.08), band, mat4(-1.1, 1.2, 0)), paint(box(0.22, 2.6, 2.08), band, mat4(1.1, 1.2, 0)),
    paint(box(0.5, 0.55, 0.12), band, mat4(0, 1.4, 1.03)),
    // Spilled gold and a gem or two.
    paint(cyl(1.3, 1.6, 0.5, 8), '#ffd23f', mat4(0, 0.2, 1.6, 0, 0, 0, 1, 1, 0.6)),
    paint(ico(0.35), '#ffe680', mat4(0.6, 0.5, 1.5)), paint(ico(0.28), '#ff4b6e', mat4(-0.5, 0.55, 1.7)), paint(ico(0.26), '#3fd0ff', mat4(0.1, 0.6, 2.0)),
    paint(ico(0.7), '#ffd23f', mat4(0, 2.1, 0, 0, 0, 0, 1.6, 0.6, 1)),
  ]);
}
function barrel(v) {
  const wood = ['#8a5a2b', '#9c6b3f', '#7a4c24'][v % 3];
  return merge([
    paint(cyl(0.8, 0.8, 2.2, 10), wood, mat4(0, 1.1, 0)), paint(cyl(0.92, 0.92, 0.9, 10), wood, mat4(0, 1.1, 0)),
    paint(cyl(0.88, 0.88, 0.14, 10), '#3b3a40', mat4(0, 0.4, 0)), paint(cyl(0.88, 0.88, 0.14, 10), '#3b3a40', mat4(0, 1.8, 0)),
  ]);
}
function skull() {
  const bone = '#e9e1cc', parts = [
    paint(ico(2.6, 1), bone, mat4(0, 2.6, 0, 0, 0, 0, 1, 0.9, 1)),
    paint(box(2.6, 1.2, 2), bone, mat4(0, 0.7, 0.9)),
    paint(ico(0.7), '#2a2a30', mat4(-0.95, 2.6, 2.05)), paint(ico(0.7), '#2a2a30', mat4(0.95, 2.6, 2.05)),
    paint(cone(0.35, 0.6, 3), '#2a2a30', mat4(0, 1.75, 2.25, Math.PI, 0, 0)),
  ];
  for (let i = -2; i <= 2; i++) parts.push(paint(box(0.32, 0.5, 0.2), '#fffaf0', mat4(i * 0.45, 0.95, 1.95)));
  return merge(parts);
}
function waterfall() {
  // A sheet of water down the cliff (local +z faces the pool), with foam where it lands.
  const parts = [];
  const cols = ['#7fd6f5', '#a8e6fa', '#5cc4ee'];
  for (let i = 0; i < 7; i++) parts.push(paint(box(1.4, 18, 0.5), cols[i % 3], mat4(-4.2 + i * 1.4, 9, -0.8 + (i % 2) * 0.35, -0.12, 0, 0)));
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7;
    parts.push(paint(ico(1.1 + (i % 3) * 0.3), '#ffffff', mat4(-4.5 + i * 1.1, 0.5, 1.2 + Math.sin(a) * 0.9, i, i, 0, 1, 0.55, 1)));
  }
  parts.push(paint(box(11, 1.2, 1.6), '#f2fbff', mat4(0, 18.2, -2)));
  return merge(parts);
}
function ropepost() {
  return merge([
    paint(cyl(0.16, 0.2, 2.6, 6), '#6b4a2e', mat4(0, 1.3, 0)),
    paint(new THREE.TorusGeometry(0.24, 0.07, 4, 8), '#d9c18a', mat4(0, 2.3, 0, Math.PI / 2, 0, 0)),
    paint(cyl(0.06, 0.06, 2.1, 4), '#d9c18a', mat4(0, 2.05, 0, Math.PI / 2 - 0.12, 0, 0)),
  ]);
}

const BUILDERS = {
  tree: (v) => tree(v), pine: (v) => pine(v, false), snowpine: (v) => pine(v, true), rock: (v) => rock(v, false), snowrock: (v) => rock(v, true),
  bush, flowers, gift, candy, snowman, lamp, bigtree,
  shipwreck, chest, barrel, skull, waterfall, ropepost,
  ...HAUNTED_BUILDERS,
  ...CANDY_BUILDERS,
};
const VARIANTS = { tree: 3, pine: 3, snowpine: 3, rock: 3, snowrock: 3, bush: 3, flowers: 4, gift: 4, candy: 1, snowman: 1, lamp: 1, bigtree: 1, shipwreck: 1, chest: 2, barrel: 3, skull: 1, waterfall: 1, ropepost: 1, ...HAUNTED_VARIANTS, ...CANDY_VARIANTS };
// Code-built stand-ins for nature kinds that have no builder of their own.
const FALLBACK = { birch: 'tree', willow: 'tree', palm: 'tree', autumntree: 'tree', snowtree: 'snowpine', deadtree: 'snowpine', snowbush: 'bush' };
const NO_SHADOW = new Set(['flowers', 'grass', 'plant', 'lilypad', 'waterfall', 'sprinkle', 'peppermint']);

export function buildProps(course) {
  const group = new THREE.Group();
  const material = vcolMat();
  const buckets = new Map();
  const loaded = nature && nature.size > 0;
  for (const p of course.props) {
    const fromPack = loaded && NATURE[p.kind];
    const kind = fromPack ? p.kind : BUILDERS[p.kind] ? p.kind : FALLBACK[p.kind];
    if (!kind) continue;
    const key = (fromPack ? 'n:' : 'b:') + kind + ':' + ((p.v || 0) % (fromPack ? NATURE[kind].length : VARIANTS[kind]));
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(p);
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const [key, list] of buckets) {
    const [from, kind, v] = key.split(':');
    const geo = from === 'n' ? natureGeo(kind, Number(v)) : BUILDERS[kind](Number(v));
    if (!geo) continue;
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
