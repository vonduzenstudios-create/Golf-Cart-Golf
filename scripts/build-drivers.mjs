// Converts the driver characters (Quaternius "Ultimate Modular Characters" style glTF files, one
// rigged character per file) into small GLBs for the cart.
//
//   node scripts/build-drivers.mjs <folder with the character .gltf/.glb files>
//
// Every character shares one 23-bone rig and is only ever shown seated, so each output keeps just the
// mesh and skeleton with the last frame of its "SitDown" clip baked into the bones: no animations at
// all. Geometry is quantised and meshopt-compressed (about 2 MB of glTF becomes roughly 50-100 KB).
// Writes public/models/drivers/<id>.glb and src/cart/driver-data.js (seated head heights, so roofs
// can be raised to clear hats without loading the model first).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { NodeIO, Logger } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { meshopt, prune } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import { CART_OPTIONS } from '../src/cart/config.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = process.argv[2];
if (!src) { console.error('usage: node scripts/build-drivers.mjs <character folder>'); process.exit(1); }

// source file (without extension) -> driver id in CART_OPTIONS.driver
const SOURCES = {
  Cow: 'cow', Pug: 'pug', Zombie_Male: 'zombie', Zombie_Female: 'zombie-f', Goblin_Male: 'goblin', Goblin_Female: 'goblin-f',
  BaseCharacter: 'dummy',
  Pirate_Female: 'pirate', Pirate_Male: 'pirate-m', Viking_Male: 'viking', VikingHelmet: 'viking-helmet', Viking_Female: 'viking-f',
  Wizard: 'wizard', Witch: 'witch', Elf: 'elf',
  Knight_Male: 'knight', Knight_Golden_Male: 'knight-gold', Knight_Golden_Female: 'knight-gold-f',
  Ninja_Female: 'ninja', Ninja_Male: 'ninja-m', Ninja_Male_Hair: 'ninja-hair', Ninja_Sand: 'ninja-sand', Ninja_Sand_Female: 'ninja-sand-f',
  Kimono_Male: 'kimono', Kimono_Female: 'kimono-f', Cowboy_Male: 'cowboy', Cowboy_Hair: 'cowboy-hair', Cowboy_Female: 'cowboy-f',
  Soldier_Male: 'soldier', Soldier_Female: 'soldier-f', BlueSoldier_Male: 'soldier-blue', BlueSoldier_Female: 'soldier-blue-f',
  Casual_Male: 'casual', Casual_Female: 'casual-f', Casual_Bald: 'casual-bald', Casual2_Male: 'casual2', Casual2_Female: 'casual2-f',
  Casual3_Male: 'casual3', Casual3_Female: 'casual3-f',
  Suit_Male: 'suit', Suit_Female: 'suit-f', Worker_Male: 'worker', Worker_Female: 'worker-f',
  Chef_Male: 'chef', Chef_Hat: 'chef-hat', Chef_Female: 'chef-f',
  Doctor_Male_Young: 'doctor', Doctor_Female_Young: 'doctor-f', Doctor_Male_Old: 'doctor-old', Doctor_Female_Old: 'doctor-old-f',
  OldClassy_Male: 'classy', OldClassy_Female: 'classy-f',
};

await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });

const outDir = path.join(root, 'public/models/drivers');
fs.mkdirSync(outDir, { recursive: true });
const tops = {};
let total = 0;
const seen = new Set();

for (const file of fs.readdirSync(src).sort()) {
  const ext = path.extname(file);
  if (ext !== '.gltf' && ext !== '.glb') continue;
  const id = SOURCES[path.basename(file, ext)];
  if (!id) { console.warn(`skipped ${file}: not in SOURCES`); continue; }
  seen.add(id);
  const doc = await io.read(path.join(src, file));
  doc.setLogger(new Logger(Logger.Verbosity.WARN));
  const R = doc.getRoot();
  if (R.listSkins().length !== 1) throw new Error(`${file}: expected one skin`);

  // bake the seated pose into the bones, then drop every animation
  const sit = R.listAnimations().find((a) => a.getName() === 'SitDown');
  if (!sit) throw new Error(`${file} has no SitDown clip`);
  for (const ch of sit.listChannels()) {
    const out = ch.getSampler().getOutput();
    const v = out.getElement(out.getCount() - 1, []);
    const node = ch.getTargetNode();
    const p = ch.getTargetPath();
    if (p === 'translation') node.setTranslation(v);
    else if (p === 'rotation') node.setRotation(v);
    else if (p === 'scale') node.setScale(v);
  }
  for (const a of R.listAnimations()) {
    for (const c of a.listChannels()) c.dispose();
    for (const s of a.listSamplers()) s.dispose();
    a.dispose();
  }

  const skin = R.listSkins()[0];
  const joints = skin.listJoints();
  const ibmBefore = Array.from(skin.getInverseBindMatrices().getArray());

  // the files carry an all-white COLOR_0 on some characters; it does nothing
  for (const mesh of R.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const c = prim.getAttribute('COLOR_0');
      if (c && c.getArray().every((x) => x === (c.getNormalized() ? 65535 : 1) || x === 1 || x === 65535 || x === 255)) prim.setAttribute('COLOR_0', null);
    }
  }

  // seated height of the highest vertex (hat tip), in the character's own units
  const skinMats = joints.map((j, i) =>
    new THREE.Matrix4().fromArray(j.getWorldMatrix()).multiply(new THREE.Matrix4().fromArray(ibmBefore, i * 16))
  );
  let top = -Infinity;
  const v = new THREE.Vector3();
  const acc = new THREE.Vector3();
  for (const mesh of R.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const P = prim.getAttribute('POSITION');
      const J = prim.getAttribute('JOINTS_0');
      const W = prim.getAttribute('WEIGHTS_0');
      const pe = [], je = [], we = [];
      for (let i = 0; i < P.getCount(); i++) {
        P.getElement(i, pe); J.getElement(i, je); W.getElement(i, we);
        acc.set(0, 0, 0);
        let sum = 0;
        for (let k = 0; k < 4; k++) {
          if (!we[k]) continue;
          acc.addScaledVector(v.fromArray(pe).applyMatrix4(skinMats[je[k]]), we[k]);
          sum += we[k];
        }
        top = Math.max(top, acc.y / (sum || 1));
      }
    }
  }
  tops[id] = Math.round(top * 1000) / 1000;

  await doc.transform(
    prune(),
    meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14, quantizeNormal: 8, quantizeWeight: 8 })
  );

  // Quantising folds a scale and offset into the skin's inverse bind matrices. The ink outline is
  // pushed out along the normals in mesh space, so the client needs that scale to keep the line
  // the same thickness on every character: record it on the mesh node.
  const a = new THREE.Matrix4().fromArray(ibmBefore, 0);
  const b = new THREE.Matrix4().fromArray(Array.from(R.listSkins()[0].getInverseBindMatrices().getArray()), 0);
  const M = a.invert().multiply(b);
  const s = new THREE.Vector3().setFromMatrixScale(M);
  if (Math.abs(s.x - s.y) > 1e-4 || Math.abs(s.x - s.z) > 1e-4) throw new Error(`${file}: quantisation scale is not uniform`);
  for (const node of R.listNodes()) if (node.getMesh()) node.setExtras({ ...node.getExtras(), meshScale: Math.round(s.x * 1e5) / 1e5 });

  const glb = await io.writeBinary(doc);
  fs.writeFileSync(path.join(outDir, `${id}.glb`), glb);
  total += glb.byteLength;
  console.log(`${id.padEnd(16)} ${(glb.byteLength / 1024).toFixed(0).padStart(4)} KB  top ${tops[id]}`);
}

const wanted = CART_OPTIONS.driver.map((o) => o.id).filter((id) => id !== 'none');
const missing = wanted.filter((id) => !seen.has(id));
const extra = [...seen].filter((id) => !wanted.includes(id));
if (missing.length) console.warn(`No source file for: ${missing.join(', ')} (their existing GLBs were left alone)`);
if (extra.length) console.warn(`Built but not in CART_OPTIONS.driver: ${extra.join(', ')}`);

const dataFile = path.join(root, 'src/cart/driver-data.js');
let previous = {};
try { previous = (await import(dataFile)).DRIVER_SIT_TOP; } catch { /* first run */ }
const merged = { ...previous, ...tops };
const lines = Object.keys(merged).sort().map((id) => `  '${id}': ${merged[id]},`);
fs.writeFileSync(
  dataFile,
  `// Generated by scripts/build-drivers.mjs. Do not edit by hand.\n\n/** Height of the top of each seated driver's head or hat, in the character's own units. */\nexport const DRIVER_SIT_TOP = Object.freeze({\n${lines.join('\n')}\n});\n`
);
console.log(`${seen.size} drivers, ${(total / 1024 / 1024).toFixed(2)} MB in total`);
