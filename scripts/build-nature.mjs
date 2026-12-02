// Converts the models we use from Quaternius' "Ultimate Nature Pack" (CC0) into one small GLB.
//
//   node scripts/build-nature.mjs <folder with the pack's FBX files>
//
// Writes public/models/nature.glb (welded, 16-bit quantised positions, one primitive per material, no
// normals or colours: the client flat-shades and paints them with the game's toon palette) and
// shared/nature-data.js (which model each prop kind uses, plus the collider measured from its mesh, so
// the server and the client agree without the server having to load any geometry).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = process.argv[2];
if (!src) { console.error('usage: node scripts/build-nature.mjs <FBX folder>'); process.exit(1); }

const seq = (base, ids) => ids.map((i) => `${base}_${i}`);
// kind -> { scale: pack centimetres to game units, solid: collider type, models, tint: per-variant palette overrides }
const KINDS = {
  tree: { scale: 0.026, solid: 'trunk', models: seq('CommonTree', [1, 2, 3, 4, 5]) },
  birch: { scale: 0.022, solid: 'trunk', models: seq('BirchTree', [1, 3, 5]) },
  willow: { scale: 0.03, solid: 'trunk', models: seq('Willow', [1, 2, 4]) },
  pine: { scale: 0.028, solid: 'trunk', models: seq('PineTree', [1, 2, 3, 4, 5]) },
  palm: { scale: 0.026, solid: 'trunk', models: seq('PalmTree', [1, 2, 3, 4]) },
  autumntree: { scale: 0.026, solid: 'trunk', models: ['CommonTree_Autumn_2', 'CommonTree_Autumn_3', 'BirchTree_Autumn_1', 'BirchTree_Autumn_4'] },
  rock: { scale: 0.032, solid: 'rock', models: ['Rock_Moss_1', 'Rock_Moss_3', 'Rock_Moss_4', 'Rock_Moss_6', 'Rock_Moss_7', 'Rock_2', 'Rock_5'] },
  bush: { scale: 0.016, models: ['Bush_1', 'Bush_2', 'BushBerries_1', 'BushBerries_2'] },
  flowers: { scale: 0.011, models: ['Flowers', 'Flowers', 'Flowers', 'Plant_5'], tint: [{}, { Cyan: '#ff6b8b' }, { Cyan: '#c58bff', Yellow: '#ffffff' }, {}] },
  grass: { scale: 0.011, models: ['Grass', 'Grass_2', 'Grass_Short'] },
  plant: { scale: 0.012, models: ['Plant_1', 'Plant_3', 'Plant_4'] },
  stump: { scale: 0.02, solid: 'stump', models: ['TreeStump', 'TreeStump_Moss'] },
  log: { scale: 0.02, solid: 'log', models: ['WoodLog', 'WoodLog_Moss'] },
  lilypad: { scale: 0.02, models: ['Lilypad'] },
  snowpine: { scale: 0.028, solid: 'trunk', models: seq('PineTree_Snow', [1, 2, 3, 4, 5]) },
  snowtree: { scale: 0.026, solid: 'trunk', models: ['CommonTree_Snow_1', 'CommonTree_Snow_3', 'CommonTree_Snow_5', 'BirchTree_Snow_1', 'BirchTree_Snow_5'] },
  deadtree: { scale: 0.028, solid: 'trunk', models: ['CommonTree_Dead_Snow_3', 'CommonTree_Dead_Snow_5', 'BirchTree_Dead_Snow_2', 'Willow_Dead_Snow_5'] },
  snowrock: { scale: 0.032, solid: 'rock', models: seq('Rock_Snow', [1, 3, 4, 6, 7]) },
  snowbush: { scale: 0.016, models: ['Bush_Snow_1', 'Bush_Snow_2'] },
  snowstump: { scale: 0.02, solid: 'stump', models: ['TreeStump_Snow'] },
  snowlog: { scale: 0.02, solid: 'log', models: ['WoodLog_Snow'] },
};
const BARK = new Set(['Wood', 'White', 'Black', 'LightWood']);
const r2 = (v) => Math.round(v * 100) / 100;

const loader = new FBXLoader();
const warn = console.warn; console.warn = () => {};
const cache = new Map();

/** Loads one model, scales it to game units and returns { groups: [{ material, positions }] , solid } . */
function convert(name, scale, solid) {
  const key = `${name}@${scale}`;
  if (cache.has(key)) return cache.get(key);
  const buf = fs.readFileSync(path.join(src, name + '.fbx'));
  const obj = loader.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '');
  obj.updateMatrixWorld(true);
  const groups = new Map(); // material -> flat triangle soup
  const v = new THREE.Vector3();
  obj.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry, pos = g.attributes.position, mats = [].concat(o.material);
    const ranges = g.groups.length ? g.groups : [{ start: 0, count: g.index ? g.index.count : pos.count, materialIndex: 0 }];
    for (const r of ranges) {
      const mat = mats[r.materialIndex].name.replace(/\.\d+$/, '');
      if (!groups.has(mat)) groups.set(mat, []);
      const out = groups.get(mat);
      for (let i = r.start; i < r.start + r.count; i++) {
        v.fromBufferAttribute(pos, g.index ? g.index.getX(i) : i).applyMatrix4(o.matrixWorld).multiplyScalar(scale);
        out.push(v.x, v.y, v.z);
      }
    }
  });
  const all = [...groups.values()].flat();
  const box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  const grow = (b, x, y, z) => { b.min[0] = Math.min(b.min[0], x); b.min[1] = Math.min(b.min[1], y); b.min[2] = Math.min(b.min[2], z); b.max[0] = Math.max(b.max[0], x); b.max[1] = Math.max(b.max[1], y); b.max[2] = Math.max(b.max[2], z); };
  for (let i = 0; i < all.length; i += 3) grow(box, all[i], all[i + 1], all[i + 2]);

  // Re-centre: trees on the foot of the trunk, everything else on the middle of its footprint.
  let cx = (box.min[0] + box.max[0]) / 2, cz = (box.min[2] + box.max[2]) / 2, trunkR = 0;
  if (solid === 'trunk') {
    const foot = { min: [Infinity, 0, Infinity], max: [-Infinity, 0, -Infinity] };
    for (const [mat, arr] of groups) if (BARK.has(mat)) for (let i = 0; i < arr.length; i += 3) if (arr[i + 1] < 0.8) grow(foot, arr[i], 0, arr[i + 2]);
    cx = (foot.min[0] + foot.max[0]) / 2; cz = (foot.min[2] + foot.max[2]) / 2;
    // Trunk radius a little above the root flare.
    let n = 0, sum = 0;
    for (const [mat, arr] of groups) if (BARK.has(mat)) for (let i = 0; i < arr.length; i += 3) if (arr[i + 1] > 0.8 && arr[i + 1] < 1.8) { sum += Math.hypot(arr[i] - cx, arr[i + 2] - cz); n++; }
    trunkR = n ? sum / n : (foot.max[0] - foot.min[0]) / 4;
  }
  for (const arr of groups.values()) for (let i = 0; i < arr.length; i += 3) { arr[i] -= cx; arr[i + 2] -= cz; }
  const sx = box.max[0] - box.min[0], sy = box.max[1], sz = box.max[2] - box.min[2];

  let c = null;
  if (solid === 'trunk') c = { r: r2(Math.min(0.9, Math.max(0.4, trunkR * 1.15))) };
  else if (solid === 'rock') { const r = (sx + sz) / 4; c = { r: r2(r), cy: r2(Math.min(sy - r, r * 0.35)) }; }
  else if (solid === 'stump') c = { r: r2(Math.min(sx, sz) * 0.36), hh: r2(sy * 0.45) };
  else if (solid === 'log') c = { hx: r2(sx * 0.4), hy: r2(sy * 0.42), hz: r2(sz * 0.47) };
  const out = { name, groups, c, tris: all.length / 9, size: [r2(sx), r2(sy), r2(sz)] };
  cache.set(key, out);
  return out;
}

// ---- gather ----
const manifest = {};
const meshes = new Map(); // glb mesh name -> converted model
for (const [kind, def] of Object.entries(KINDS)) {
  manifest[kind] = def.models.map((name, i) => {
    const m = convert(name, def.scale, def.solid);
    meshes.set(name, m);
    const e = { m: name };
    if (m.c) e.c = m.c;
    if (def.tint && Object.keys(def.tint[i] || {}).length) e.tint = def.tint[i];
    return e;
  });
}
console.warn = warn;

// ---- write GLB ----
const json = {
  asset: { version: '2.0', generator: 'golf-cart-golf build-nature', copyright: 'Models: Ultimate Nature Pack by Quaternius, CC0 1.0' },
  extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'],
  scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [{ byteLength: 0 }],
};
const chunks = []; let offset = 0;
const push = (typed, target) => {
  const bytes = Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength);
  const pad = (4 - (bytes.length % 4)) % 4;
  json.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length, target });
  chunks.push(bytes, Buffer.alloc(pad)); offset += bytes.length + pad;
  return json.bufferViews.length - 1;
};
const matIndex = new Map();
const material = (name) => {
  if (!matIndex.has(name)) { matIndex.set(name, json.materials.length); json.materials.push({ name }); }
  return matIndex.get(name);
};
let totalTris = 0, totalVerts = 0;
for (const [name, m] of meshes) {
  let maxAbs = 0;
  for (const arr of m.groups.values()) for (const x of arr) maxAbs = Math.max(maxAbs, Math.abs(x));
  const q = maxAbs / 32767;
  const primitives = [];
  for (const [mat, arr] of m.groups) {
    const index = new Map(), verts = [], idx = [];
    for (let i = 0; i < arr.length; i += 9) {
      const tri = [];
      for (let k = 0; k < 9; k += 3) {
        const a = Math.round(arr[i + k] / q), b = Math.round(arr[i + k + 1] / q), c = Math.round(arr[i + k + 2] / q);
        const key = a + ',' + b + ',' + c;
        if (!index.has(key)) { index.set(key, verts.length / 3); verts.push(a, b, c); }
        tri.push(index.get(key));
      }
      if (tri[0] !== tri[1] && tri[1] !== tri[2] && tri[0] !== tri[2]) idx.push(...tri);
    }
    if (verts.length / 3 > 65535) throw new Error(name + ' has too many vertices for 16-bit indices');
    const min = [0, 1, 2].map((k) => Math.min(...verts.filter((_, i) => i % 3 === k)));
    const max = [0, 1, 2].map((k) => Math.max(...verts.filter((_, i) => i % 3 === k)));
    const pv = push(new Int16Array(verts), 34962), iv = push(new Uint16Array(idx), 34963);
    json.accessors.push({ bufferView: pv, componentType: 5122, count: verts.length / 3, type: 'VEC3', min, max });
    json.accessors.push({ bufferView: iv, componentType: 5123, count: idx.length, type: 'SCALAR' });
    primitives.push({ attributes: { POSITION: json.accessors.length - 2 }, indices: json.accessors.length - 1, material: material(mat) });
    totalTris += idx.length / 3; totalVerts += verts.length / 3;
  }
  json.meshes.push({ name, primitives });
  json.nodes.push({ name, mesh: json.meshes.length - 1, scale: [q, q, q] });
  json.scenes[0].nodes.push(json.nodes.length - 1);
}
const bin = Buffer.concat(chunks);
json.buffers[0].byteLength = bin.length;
let jsonBuf = Buffer.from(JSON.stringify(json));
jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc((4 - (jsonBuf.length % 4)) % 4, 0x20)]);
const header = Buffer.alloc(12);
header.writeUInt32LE(0x46546c67, 0); header.writeUInt32LE(2, 4); header.writeUInt32LE(12 + 8 + jsonBuf.length + 8 + bin.length, 8);
const chunkHead = (len, type) => { const b = Buffer.alloc(8); b.writeUInt32LE(len, 0); b.writeUInt32LE(type, 4); return b; };
const glb = Buffer.concat([header, chunkHead(jsonBuf.length, 0x4e4f534a), jsonBuf, chunkHead(bin.length, 0x004e4942), bin]);
fs.writeFileSync(path.join(root, 'public/models/nature.glb'), glb);

// ---- write the shared manifest ----
const lines = Object.entries(manifest).map(([kind, list]) => `  ${kind}: [\n${list.map((e) => '    ' + JSON.stringify(e).replace(/"(\w+)":/g, '$1: ').replace(/"/g, "'").replace(/,(\w)/g, ', $1') + ',').join('\n')}\n  ],`);
fs.writeFileSync(path.join(root, 'shared/nature-data.js'), `// GENERATED by scripts/build-nature.mjs. Do not edit by hand.
// Which model of public/models/nature.glb each prop kind draws (picked by prop.v % length) and the
// collider measured from it: trunk { r }, rock { r, cy }, stump { r, hh }, log { hx, hy, hz }.
// Models: "Ultimate Nature Pack" by Quaternius, CC0 1.0.
export const NATURE = {
${lines.join('\n')}
};
`);
console.log(`${meshes.size} models, ${totalTris} triangles, ${totalVerts} vertices, nature.glb ${(glb.length / 1024).toFixed(0)} KB`);
