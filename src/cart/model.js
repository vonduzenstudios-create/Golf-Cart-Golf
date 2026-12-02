// Loads public/models/golf-cart.glb (CC0) once and takes it apart into
// re-colourable pieces: paint shell, seats, roof, struts, golf bag, lights,
// trim, steering wheel and one wheel. The model's body is a single mesh with a
// baked colour atlas, so we split it into its connected parts and sort those
// by where they are and what colour the atlas gives them.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { normalize } from './geo.js';

/** The model is shifted so the origin sits midway between the axles. */
export const MODEL_SHIFT_Z = -0.129;

/** Fixed points of the model in cart space (after the shift). */
export const MODEL = Object.freeze({
  wheelX: 0.54,
  wheelY: 0.23,
  axleFrontZ: 0.73,
  axleRearZ: -0.73,
  wheelRadius: 0.23,
  rimRadius: 0.131,
  rimFaceX: 0.066, // outer face of the wheel, measured from the hub centre
  roofY: 1.85, // underside of the stock canopy
  roofTopY: 1.915,
  roofHalfW: 0.64,
  roofFrontZ: 0.83,
  roofRearZ: -1.01,
  strutX: 0.54,
  strutFront: { baseY: 0.78, baseZ: 0.73, topZ: 0.57 },
  strutRear: { baseY: 0.6, z: -0.91 },
  seatTopY: 0.75,
  seatBackTopY: 1.12,
  seatBackZ: -0.79,
  rackY: 0.66, // top of the rear bag rack
  rackZ: -1.06,
  hoodY: 0.83,
  noseZ: 1.15,
  tailZ: -1.15,
  steerHub: [0.27, 1.05, 0.23],
  steerAxis: [0, 0.772, -0.636], // along the steering column
});

const PALETTE = {
  cream: [246, 240, 229],
  mint: [150, 215, 195],
  charcoal: [55, 58, 72],
  coral: [235, 115, 100],
  metal: [215, 220, 230],
  yellow: [240, 200, 90],
  blue: [90, 160, 230],
  purple: [170, 140, 220],
};

let assetsPromise = null;
let assets = null;

function defaultUrl() {
  let base = '/';
  try {
    base = import.meta.env?.BASE_URL || '/';
  } catch {
    /* not running under Vite */
  }
  return `${base}models/golf-cart.glb`;
}

/**
 * Loads and prepares the cart model. Safe to call many times; the work
 * happens once. buildCart() calls this for you, but calling it during your
 * loading screen avoids carts popping in.
 * @param {{ url?: string }} [options]
 */
export function loadCartAssets(options = {}) {
  if (!assetsPromise) {
    assetsPromise = new GLTFLoader()
      .loadAsync(options.url || defaultUrl())
      .then((gltf) => {
        assets = prepare(gltf);
        return assets;
      })
      .catch((err) => {
        assetsPromise = null;
        throw err;
      });
  }
  return assetsPromise;
}

/** The prepared assets, or null if they have not finished loading. */
export function getCartAssets() {
  return assets;
}

function readPixels(texture, size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(texture.image, 0, 0, size, size);
  return { data: ctx.getImageData(0, 0, size, size).data, size, flipY: texture.flipY };
}

function nearestColour(r, g, b) {
  let best = 'cream';
  let bestD = Infinity;
  for (const [name, c] of Object.entries(PALETTE)) {
    const d = (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2;
    if (d < bestD) {
      bestD = d;
      best = name;
    }
  }
  return best;
}

/** Splits an indexed geometry into connected parts, each tagged with size and colours. */
function splitConnected(geometry, pixels) {
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  const index = geometry.index;
  const ids = new Map();
  const vid = new Int32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 2000)},${Math.round(pos.getY(i) * 2000)},${Math.round(pos.getZ(i) * 2000)}`;
    let id = ids.get(key);
    if (id === undefined) {
      id = ids.size;
      ids.set(key, id);
    }
    vid[i] = id;
  }
  const parent = Int32Array.from({ length: ids.size }, (_, i) => i);
  const find = (a) => {
    while (parent[a] !== a) {
      parent[a] = parent[parent[a]];
      a = parent[a];
    }
    return a;
  };
  const triCount = index.count / 3;
  for (let t = 0; t < triCount; t++) {
    const a = find(vid[index.getX(t * 3)]);
    const b = find(vid[index.getX(t * 3 + 1)]);
    parent[b] = a;
    parent[find(vid[index.getX(t * 3 + 2)])] = a;
  }
  const parts = new Map();
  for (let t = 0; t < triCount; t++) {
    const tri = [index.getX(t * 3), index.getX(t * 3 + 1), index.getX(t * 3 + 2)];
    const root = find(vid[tri[0]]);
    let part = parts.get(root);
    if (!part) {
      part = { tris: [], colours: [], counts: {}, min: new THREE.Vector3(9, 9, 9), max: new THREE.Vector3(-9, -9, -9) };
      parts.set(root, part);
    }
    let u = 0;
    let v = 0;
    for (const i of tri) {
      part.min.min(new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)));
      part.max.max(new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)));
      u += uv.getX(i) / 3;
      v += uv.getY(i) / 3;
    }
    const s = pixels.size;
    const px = Math.min(s - 1, Math.max(0, Math.floor(u * s)));
    const py = Math.min(s - 1, Math.max(0, Math.floor((pixels.flipY ? 1 - v : v) * s)));
    const o = (py * s + px) * 4;
    const colour = nearestColour(pixels.data[o], pixels.data[o + 1], pixels.data[o + 2]);
    part.tris.push(tri);
    part.colours.push(colour);
    part.counts[colour] = (part.counts[colour] || 0) + 1;
  }
  for (const part of parts.values()) {
    part.dominant = Object.entries(part.counts).sort((a, b) => b[1] - a[1])[0][0];
  }
  return [...parts.values()];
}

function subGeometry(source, tris) {
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const src = source.attributes[name];
    const n = src.itemSize;
    const arr = new Float32Array(tris.length * 3 * n);
    let o = 0;
    for (const tri of tris) {
      for (const i of tri) {
        for (let k = 0; k < n; k++) arr[o++] = src.array[i * n + k];
      }
    }
    out.setAttribute(name, new THREE.BufferAttribute(arr, n));
  }
  return out;
}

function classify(part) {
  const { min, max, dominant, counts } = part;
  if (part.tris.length > 2000) return 'paint';
  if (dominant === 'mint') return min.y > 1.8 ? 'roofTop' : 'accent';
  if (dominant === 'metal' && max.y > 1.8) return 'roofStrut';
  if (max.z < -0.8 && max.y > 1.2) return 'bag';
  if (max.z > 1.1 && (counts.yellow || 0) > 20) return 'headlightUnit';
  if (dominant === 'coral') return 'taillight';
  if (dominant === 'metal') return 'metal';
  return 'dark';
}

function prepare(gltf) {
  gltf.scene.updateMatrixWorld(true);
  const shift = new THREE.Matrix4().makeTranslation(0, 0, MODEL_SHIFT_Z);
  const bodyMesh = gltf.scene.getObjectByName('golf-cart_body');
  const atlas = bodyMesh.material.map;
  const pixels = readPixels(atlas);

  const buckets = {};
  const push = (name, g) => (buckets[name] = buckets[name] || []).push(g);
  for (const part of splitConnected(bodyMesh.geometry, pixels)) {
    const kind = classify(part);
    if (kind === 'headlightUnit') {
      const lens = part.tris.filter((_, i) => part.colours[i] === 'yellow');
      const bezel = part.tris.filter((_, i) => part.colours[i] !== 'yellow');
      push('headlight', subGeometry(bodyMesh.geometry, lens));
      if (bezel.length) push('metal', subGeometry(bodyMesh.geometry, bezel));
    } else {
      push(kind, subGeometry(bodyMesh.geometry, part.tris));
    }
  }
  const toCart = new THREE.Matrix4().multiplyMatrices(shift, bodyMesh.matrixWorld);
  const body = {};
  for (const [name, list] of Object.entries(buckets)) {
    const g = list.length === 1 ? list[0] : mergeGeometries(list);
    g.applyMatrix4(toCart);
    body[name] = g;
  }

  // Steering wheel: kept separate so it can turn. Geometry stays in its own
  // hub-centred space; buildCart positions it.
  const steerNode = gltf.scene.getObjectByName('golf-cart_steering_wheel');
  const steering = {};
  steerNode.traverse((o) => {
    if (!o.isMesh) return;
    const key = /paint/i.test(o.material.name) ? 'paint' : 'dark';
    steering[key] = normalize(o.geometry.clone());
  });

  // One wheel (front-left, outer face towards +X) is the template for all four.
  const wheelNode = gltf.scene.getObjectByName('golf-cart_wheel_fl');
  const wheel = {};
  let tireMap = null;
  wheelNode.traverse((o) => {
    if (!o.isMesh) return;
    const name = o.material.name;
    const key = /tire/i.test(name) ? 'tire' : /hubcap/i.test(name) ? 'hub' : /trim/i.test(name) ? 'drum' : 'rim';
    wheel[key] = normalize(o.geometry.clone());
    if (key === 'tire') tireMap = o.material.map;
  });

  for (const tex of [atlas, tireMap]) {
    if (tex) tex.colorSpace = THREE.SRGBColorSpace;
  }

  // The paint shell on its own, for finding surface heights when fitting kits.
  const shell = new THREE.Mesh(body.paint, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  shell.updateMatrixWorld(true);
  const raycaster = new THREE.Raycaster();
  const cache = new Map();
  const probe = (key, origin, dir, fallback, axis) => {
    if (cache.has(key)) return cache.get(key);
    raycaster.set(origin, dir);
    const hit = raycaster.intersectObject(shell, false)[0];
    const value = hit ? hit.point[axis] : fallback;
    cache.set(key, value);
    return value;
  };

  return {
    body,
    steering,
    wheel,
    atlas,
    tireMap,
    /** Height of the top of the paint shell at (x, z). */
    surfaceY: (x, z, fallback = 0.6) =>
      probe(`y${x.toFixed(3)},${z.toFixed(3)}`, new THREE.Vector3(x, 3, z), new THREE.Vector3(0, -1, 0), fallback, 'y'),
    /** X of the outer skin on the +X side at height y and position z. */
    surfaceX: (y, z, fallback = 0.6) =>
      probe(`x${y.toFixed(3)},${z.toFixed(3)}`, new THREE.Vector3(3, y, z), new THREE.Vector3(-1, 0, 0), fallback, 'x'),
    /** Z of the nose (dir = -1) or tail (dir = 1) skin at (x, y). */
    surfaceZ: (x, y, dir = -1, fallback = 1.15) =>
      probe(`z${x.toFixed(3)},${y.toFixed(3)},${dir}`, new THREE.Vector3(x, y, -3 * dir), new THREE.Vector3(0, 0, dir), fallback, 'z'),
  };
}
