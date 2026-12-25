// Standing figures for the scenery (knights, cowboys, ninjas): the driver characters baked into still poses by
// scripts/build-crowd.mjs. They load after the course appears, so a slow connection never holds up play.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { vcolMat, addOutline } from './toon.js';

let loader = null;
const figures = new Map(); // id -> promise of a geometry in game units

function figure(id) {
  if (!figures.has(id)) {
    loader ||= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    figures.set(id, loader.loadAsync(`${import.meta.env.BASE_URL}models/crowd/${id}.glb`).then((gltf) => {
      gltf.scene.updateMatrixWorld(true);
      let geo = null;
      const v = new THREE.Vector3();
      gltf.scene.traverse((o) => {
        if (!o.isMesh) return;
        // Quantised attributes become plain floats, so the outline can be built from them.
        const src = o.geometry, n = src.attributes.position.count, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) {
          v.fromBufferAttribute(src.attributes.position, i).applyMatrix4(o.matrixWorld).toArray(pos, i * 3);
          v.fromBufferAttribute(src.attributes.normal, i).normalize().toArray(nor, i * 3);
          v.fromBufferAttribute(src.attributes.color, i).toArray(col, i * 3);
        }
        geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        geo.setIndex(src.index);
      });
      return geo;
    }));
  }
  return figures.get(id);
}

/**
 * Places figures: [{ id, x, y, z, ry, s, hop }]. `hop` makes one bounce on the spot, cheering.
 * Returns { group, update(time) }; the group fills in as the models arrive.
 */
export function crowd(list) {
  const group = new THREE.Group(), hoppers = [];
  list.forEach((f, i) => {
    figure(f.id).then((geo) => {
      const m = new THREE.Mesh(geo, vcolMat());
      m.castShadow = true;
      addOutline(m, 0.035);
      m.position.set(f.x, f.y, f.z);
      m.rotation.y = f.ry || 0;
      m.scale.setScalar(f.s || 0.95);
      group.add(m);
      if (f.hop) hoppers.push({ m, y: f.y, p: i * 1.7, h: f.hop });
    }).catch((e) => console.warn('scenery figure failed to load', f.id, e));
  });
  return { group, update(time) { for (const { m, y, p, h } of hoppers) m.position.y = y + Math.max(0, Math.sin(time * 5 + p)) * h; } };
}
