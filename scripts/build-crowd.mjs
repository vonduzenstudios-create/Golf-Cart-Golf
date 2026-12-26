// Turns some of the driver characters (the same rigged glTF files as build-drivers.mjs) into standing figures for the
// scenery: knights on the castle walls, townsfolk in the mine, spectators at the dojo.
//
//   node scripts/build-crowd.mjs <folder with the character .gltf files> [figure ids; all of them if left out]
//
// Each figure is one frame of one clip baked into a plain mesh with vertex colours: no skeleton, no textures and one
// draw call. Writes public/models/crowd/<id>.glb; src/game/crowd.js loads them.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { NodeIO, Document } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { meshopt, weld } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = process.argv[2];
if (!src) { console.error('usage: node scripts/build-crowd.mjs <character folder>'); process.exit(1); }

// id: [source file, clip, how far through the clip (0..1)]
const FIGURES = {
  knight: ['Knight_Male', 'Idle', 0], 'knight-sword': ['Knight_Male', 'SwordSlash', 0.35], 'knight-gold': ['Knight_Golden_Male', 'Victory', 0.5],
  explorer: ['OldClassy_Male', 'Idle', 0], 'explorer-f': ['OldClassy_Female', 'Victory', 0.45],
  cowboy: ['Cowboy_Male', 'Idle', 0], 'cowboy-f': ['Cowboy_Female', 'Victory', 0.45], gunslinger: ['Cowboy_Hair', 'Shoot_OneHanded', 0.5],
  ninja: ['Ninja_Male', 'Punch', 0.4], 'ninja-sand': ['Ninja_Sand', 'SwordSlash', 0.35], kimono: ['Kimono_Male', 'Idle', 0], 'kimono-f': ['Kimono_Female', 'Victory', 0.45],
  pirate: ['Pirate_Male', 'Idle', 0], 'pirate-sword': ['Pirate_Male', 'SwordSlash', 0.35], 'pirate-cheer': ['Pirate_Male', 'Victory', 0.45],
};

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const outDir = path.join(root, 'public/models/crowd');
fs.mkdirSync(outDir, { recursive: true });

const only = process.argv.slice(3);
for (const [id, [file, clip, at]] of Object.entries(FIGURES)) {
  if (only.length && !only.includes(id)) continue;
  const doc = await io.read(path.join(src, `${file}.gltf`)), R = doc.getRoot();
  const anim = R.listAnimations().find((a) => a.getName() === clip);
  if (!anim) throw new Error(`${file} has no ${clip} clip`);
  for (const ch of anim.listChannels()) {
    const times = ch.getSampler().getInput(), out = ch.getSampler().getOutput(), node = ch.getTargetNode();
    const v = out.getElement(Math.round(at * (times.getCount() - 1)), []), p = ch.getTargetPath();
    if (p === 'translation') node.setTranslation(v); else if (p === 'rotation') node.setRotation(v); else if (p === 'scale') node.setScale(v);
  }
  const skin = R.listSkins()[0], ibm = Array.from(skin.getInverseBindMatrices().getArray());
  const bones = skin.listJoints().map((j, i) => new THREE.Matrix4().fromArray(j.getWorldMatrix()).multiply(new THREE.Matrix4().fromArray(ibm, i * 16)));
  const pos = [], nor = [], col = [], idx = [];
  const v = new THREE.Vector3(), p = new THREE.Vector3(), n = new THREE.Vector3(), pe = [], ne = [], je = [], we = [];
  for (const mesh of R.listMeshes()) for (const prim of mesh.listPrimitives()) {
    const P = prim.getAttribute('POSITION'), N = prim.getAttribute('NORMAL'), J = prim.getAttribute('JOINTS_0'), W = prim.getAttribute('WEIGHTS_0');
    const base = pos.length / 3, c = prim.getMaterial()?.getBaseColorFactor() || [1, 1, 1, 1];
    for (let i = 0; i < P.getCount(); i++) {
      P.getElement(i, pe); N.getElement(i, ne); J.getElement(i, je); W.getElement(i, we);
      p.set(0, 0, 0); n.set(0, 0, 0);
      let sum = 0;
      for (let k = 0; k < 4; k++) if (we[k]) { p.addScaledVector(v.fromArray(pe).applyMatrix4(bones[je[k]]), we[k]); n.addScaledVector(v.fromArray(ne).transformDirection(bones[je[k]]), we[k]); sum += we[k]; }
      p.multiplyScalar(1 / (sum || 1)); n.normalize();
      pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); col.push(c[0], c[1], c[2]);
    }
    for (const i of prim.getIndices().getArray()) idx.push(base + i);
  }
  // Stand it on y = 0.
  let low = Infinity, top = -Infinity;
  for (let i = 1; i < pos.length; i += 3) { low = Math.min(low, pos[i]); top = Math.max(top, pos[i]); }
  for (let i = 1; i < pos.length; i += 3) pos[i] -= low;
  const o = new Document(), buf = o.createBuffer();
  const acc = (arr, type) => o.createAccessor().setType(type).setArray(arr).setBuffer(buf);
  const prim = o.createPrimitive().setAttribute('POSITION', acc(new Float32Array(pos), 'VEC3')).setAttribute('NORMAL', acc(new Float32Array(nor), 'VEC3'))
    .setAttribute('COLOR_0', acc(new Float32Array(col), 'VEC3')).setIndices(acc(new Uint32Array(idx), 'SCALAR'));
  o.createScene().addChild(o.createNode(id).setMesh(o.createMesh(id).addPrimitive(prim)));
  await o.transform(weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 13, quantizeNormal: 8, quantizeColor: 8 }));
  const glb = await io.writeBinary(o);
  fs.writeFileSync(path.join(outDir, `${id}.glb`), glb);
  console.log(`${id.padEnd(14)} ${(glb.byteLength / 1024).toFixed(0)} KB, ${idx.length / 3} triangles, ${(top - low).toFixed(2)} tall`);
}
