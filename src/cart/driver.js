// Drivers: rigged characters from public/models/drivers/*.glb, seated in the
// cart in their "SitDown" pose with their hands placed on the steering wheel.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { toonRamp, createOutlineMaterial } from './materials.js';

export const DRIVER_IDS = Object.freeze(['pirate', 'viking', 'wizard', 'cow', 'elf', 'ninja']);

/** Where and how big the driver sits, in cart space. */
export const DRIVER_SEAT = Object.freeze({
  x: 0.27, // driver's side
  seatY: 0.75, // top of the seat cushion
  hipZ: -0.46,
  scale: 0.5,
  sitHeight: 0.5, // height of the underside of the thighs in the character's own units
  hipOffsetZ: -0.42, // where the hips are in the character's own units when seated
  wheelHub: [0.27, 1.14, -0.12], // the steering wheel is moved here, within the driver's reach
  gripRadius: 0.14,
});

/**
 * Top of each seated driver's head or hat in cart space (metres), measured
 * from the models. The roof is raised to clear anything taller than it.
 */
export const DRIVER_TOP = Object.freeze({ cow: 1.72, pirate: 2.3, viking: 2.09, wizard: 2.32, elf: 2.32, ninja: 1.91 });

/** How far the roof must rise so this driver's hat fits under it. */
export function driverRoofLift(driverId, roofUndersideY, clearance = 0.07) {
  const top = DRIVER_TOP[driverId];
  return top ? Math.max(0, Math.round((top + clearance - roofUndersideY) * 100) / 100) : 0;
}

const cache = new Map();

function baseUrl() {
  let base = '/';
  try {
    base = import.meta.env?.BASE_URL || '/';
  } catch {
    /* not running under Vite */
  }
  return `${base}models/drivers/`;
}

// The ink hull needs smooth normals or it cracks along hard edges.
function hullGeometry(geometry) {
  const g = geometry.clone();
  const pos = g.attributes.position;
  const nrm = g.attributes.normal.clone();
  const sums = new Map();
  const keyOf = (i) => `${Math.round(pos.getX(i) * 500)},${Math.round(pos.getY(i) * 500)},${Math.round(pos.getZ(i) * 500)}`;
  for (let i = 0; i < pos.count; i++) {
    const k = keyOf(i);
    const s = sums.get(k) || [0, 0, 0];
    s[0] += nrm.getX(i);
    s[1] += nrm.getY(i);
    s[2] += nrm.getZ(i);
    sums.set(k, s);
  }
  for (let i = 0; i < pos.count; i++) {
    const s = sums.get(keyOf(i));
    const len = Math.hypot(s[0], s[1], s[2]) || 1;
    nrm.setXYZ(i, s[0] / len, s[1] / len, s[2] / len);
  }
  g.setAttribute('normal', nrm);
  return g;
}

function toonFrom(material) {
  const color = material.color.clone();
  const hsl = { h: 0, s: 0, l: 0 };
  color.getHSL(hsl);
  // the pack uses near-black for skin and suits; lift it a little so the
  // toon bands and the ink line still read
  if (hsl.l < 0.07) color.setHSL(hsl.h, Math.min(hsl.s, 0.3), 0.07 + hsl.l * 0.5);
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: toonRamp('standard'),
    vertexColors: material.vertexColors,
    name: material.name,
  });
}

function prepare(gltf) {
  const outline = createOutlineMaterial(0.05);
  const materials = new Map();
  const extras = [];
  gltf.scene.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    if (!materials.has(o.material)) materials.set(o.material, toonFrom(o.material));
    o.material = materials.get(o.material);
    o.frustumCulled = false;
    o.castShadow = true;
    extras.push(o);
  });
  for (const mesh of extras) {
    const hull = new THREE.SkinnedMesh(hullGeometry(mesh.geometry), outline);
    hull.name = `${mesh.name}_outline`;
    hull.frustumCulled = false;
    hull.bind(mesh.skeleton, mesh.bindMatrix);
    mesh.parent.add(hull);
  }
  const clips = new Map(gltf.animations.map((c) => [c.name, c]));
  return { scene: gltf.scene, clips };
}

/**
 * Loads one driver model (cached).
 * @param {string} id one of DRIVER_IDS
 */
export function loadDriver(id) {
  if (!DRIVER_IDS.includes(id)) return Promise.reject(new Error(`Unknown driver "${id}"`));
  if (!cache.has(id)) {
    const promise = new GLTFLoader()
      .loadAsync(`${baseUrl()}${id}.glb`)
      .then(prepare)
      .catch((err) => {
        cache.delete(id);
        throw err;
      });
    cache.set(id, promise);
  }
  return cache.get(id);
}

/** Preloads driver models, all of them by default. Use during a loading screen. */
export function loadDriverAssets(ids = DRIVER_IDS) {
  return Promise.all(ids.map(loadDriver));
}

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _axis = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _qw = new THREE.Quaternion();
const _qp = new THREE.Quaternion();

// Rotate a bone by a rotation given in world space.
function rotateWorld(bone, worldRotation) {
  bone.getWorldQuaternion(_qw);
  bone.parent.getWorldQuaternion(_qp);
  bone.quaternion.copy(_qp.invert().multiply(worldRotation).multiply(_qw));
  bone.updateWorldMatrix(false, true);
}

// Two-bone reach: bend the elbow to the right length, then aim the arm.
function reach(upper, lower, hand, target) {
  upper.getWorldPosition(_a);
  lower.getWorldPosition(_b);
  hand.getWorldPosition(_c);
  const l1 = _a.distanceTo(_b);
  const l2 = _b.distanceTo(_c);
  const want = Math.min(_a.distanceTo(target), (l1 + l2) * 0.985);
  const angleFor = (d) => Math.acos(THREE.MathUtils.clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
  const delta = angleFor(want) - angleFor(_a.distanceTo(_c));
  _v1.subVectors(_a, _b).normalize();
  _v2.subVectors(_c, _b).normalize();
  _axis.crossVectors(_v1, _v2);
  if (_axis.lengthSq() < 1e-8) _axis.set(1, 0, 0);
  rotateWorld(lower, _q.setFromAxisAngle(_axis.normalize(), delta));
  hand.getWorldPosition(_c);
  _v1.subVectors(_c, _a).normalize();
  _v2.subVectors(target, _a).normalize();
  rotateWorld(upper, _q.setFromUnitVectors(_v1, _v2));
}

/** Where the steering wheel hub sits when a driver is aboard (pulled toward them). */
export function driverWheelHub() {
  return new THREE.Vector3(...DRIVER_SEAT.wheelHub);
}

/**
 * A posed driver ready to be added to the cart body (cart space).
 * @returns {{ object: THREE.Group, head: THREE.Bone|null, headRest: THREE.Quaternion, dispose(): void }}
 */
export function createDriver(asset) {
  const object = new THREE.Group();
  object.name = 'cart_driver';
  const figure = cloneSkinned(asset.scene);
  object.add(figure);

  const S = DRIVER_SEAT;
  object.scale.setScalar(S.scale);
  object.position.set(S.x, S.seatY - S.sitHeight * S.scale, S.hipZ - S.hipOffsetZ * S.scale);

  // hold the last frame of SitDown (sampled by hand: the pose never changes)
  const clip = asset.clips.get('SitDown');
  if (clip) {
    for (const track of clip.tracks) {
      const dot = track.name.lastIndexOf('.');
      const node = figure.getObjectByName(track.name.slice(0, dot));
      const prop = track.name.slice(dot + 1);
      if (!node) continue;
      const size = track.getValueSize();
      const v = track.values.slice(track.values.length - size);
      if (prop === 'quaternion') node.quaternion.fromArray(v);
      else if (prop === 'position') node.position.fromArray(v);
      else if (prop === 'scale') node.scale.fromArray(v);
    }
  }
  object.updateMatrixWorld(true);

  // hands to the wheel
  const bone = (name) => figure.getObjectByName(name);
  const hub = driverWheelHub();
  const arms = [
    ['UpperArmL', 'LowerArmL', 'FistL', 1],
    ['UpperArmR', 'LowerArmR', 'FistR', -1],
  ];
  for (const [u, l, h, side] of arms) {
    const upper = bone(u);
    const lower = bone(l);
    const hand = bone(h);
    if (!upper || !lower || !hand) continue;
    const target = new THREE.Vector3(hub.x + side * S.gripRadius, hub.y + 0.02, hub.z - 0.03);
    reach(upper, lower, hand, target);
    reach(upper, lower, hand, target);
  }

  const head = bone('Head') || null;
  const skeletons = new Set();
  figure.traverse((o) => o.isSkinnedMesh && skeletons.add(o.skeleton));
  return {
    object,
    head,
    headRest: head ? head.quaternion.clone() : new THREE.Quaternion(),
    dispose() {
      for (const s of skeletons) s.dispose();
    },
  };
}
