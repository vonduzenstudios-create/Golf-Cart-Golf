// buildCart(config) -> THREE.Group. Visual only: no physics, no colliders.

import * as THREE from 'three';
import { sanitizeCartConfig, CART_DIMENSIONS } from './config.js';
import { createCartMaterials, getOutlineMaterial, toonRamp, NO_OUTLINE } from './materials.js';
import { decalTextures } from './decals.js';
import { loadCartAssets, getCartAssets, MODEL } from './model.js';
import { Parts, outlineGeometry } from './geo.js';
import { buildWheelParts } from './wheels.js';
import { addRoof, addKit, addAccessory } from './addons.js';
import { loadDriver, createDriver, driverWheelHub, driverRoofLift } from './driver.js';
import { strut } from './geo.js';

const _axis = new THREE.Vector3(...MODEL.steerAxis).normalize();
const _yaw = new THREE.Quaternion();
const _up = new THREE.Vector3(0, 1, 0);

// Geometry depends only on the shape options, never on colours, so carts
// that share a shape share GPU buffers. Entries are reference counted.
const geometryCache = new Map();
const CACHE_LIMIT = 20;

function acquire(key, build) {
  let entry = geometryCache.get(key);
  if (!entry) {
    entry = { key, refs: 0, data: build() };
    geometryCache.set(key, entry);
  } else {
    geometryCache.delete(key); // refresh recency
    geometryCache.set(key, entry);
  }
  entry.refs++;
  return entry;
}

function release(entry) {
  entry.refs--;
  if (geometryCache.size <= CACHE_LIMIT) return;
  for (const [key, e] of geometryCache) {
    if (geometryCache.size <= CACHE_LIMIT) break;
    if (e.refs > 0) continue;
    e.data.dispose();
    geometryCache.delete(key);
  }
}

function bundle(merged, extra = {}) {
  const outlined = [...merged].filter(([name]) => !NO_OUTLINE.has(name)).map(([, g]) => g);
  const outline = outlined.length ? outlineGeometry(outlined) : null;
  return {
    merged,
    outline,
    ...extra,
    dispose() {
      for (const g of merged.values()) g.dispose();
      if (outline) outline.dispose();
    },
  };
}

function roofLift(config) {
  return config.roof === 'none' ? 0 : driverRoofLift(config.driver, MODEL.roofY);
}

// Tall hats: everything from the top of the posts up moves by `lift`, and the
// posts stretch to follow.
function raiseRoof(parts, lift) {
  if (!lift) return;
  const y0 = 0.85;
  const y1 = 1.6;
  for (const list of parts.buckets.values()) {
    for (const g of list) {
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        if (y > y0) pos.setY(i, y + lift * Math.min(1, (y - y0) / (y1 - y0)));
      }
      pos.needsUpdate = true;
    }
  }
}

function bodyBundle(assets, config) {
  const parts = new Parts();
  for (const name of ['paint', 'accent', 'dark', 'metal', 'headlight', 'taillight']) {
    if (assets.body[name]) parts.add(name, assets.body[name].clone());
  }
  const kit = addKit(parts, assets, config);
  const roof = new Parts();
  addRoof(roof, assets, config);
  raiseRoof(roof, roofLift(config));
  for (const [name, list] of roof.buckets) parts.add(name, list);
  addAccessory(parts, assets, config);
  return bundle(parts.merged(), { kit });
}

function steeringBundle(assets) {
  const merged = new Map();
  if (assets.steering.dark) merged.set('dark', assets.steering.dark.clone());
  if (assets.steering.paint) merged.set('paint', assets.steering.paint.clone());
  return bundle(merged);
}

function meshesFrom(data, materials, parent) {
  for (const [name, geometry] of data.merged) {
    const mesh = new THREE.Mesh(geometry, materials[name] || materials.dark);
    mesh.name = `cart_${name}`;
    mesh.castShadow = true;
    if (name === 'glass') mesh.renderOrder = 2;
    parent.add(mesh);
  }
  if (data.outline) {
    const mesh = new THREE.Mesh(data.outline, getOutlineMaterial());
    mesh.name = 'cart_outline';
    parent.add(mesh);
  }
}

let glowTexture = null;
function underglowTexture() {
  if (glowTexture) return glowTexture;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
  grad.addColorStop(0, 'rgba(255,255,255,0.9)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  glowTexture = new THREE.CanvasTexture(c);
  glowTexture.colorSpace = THREE.SRGBColorSpace;
  return glowTexture;
}

function clear(state) {
  const group = state.group;
  if (state.glow) state.glow.geometry.dispose();
  state.glow = null;
  for (const child of [...group.children]) group.remove(child);
  for (const entry of state.entries) release(entry);
  state.entries = [];
  for (const m of state.materials) m.dispose();
  state.materials = [];
  state.wheels = [];
  state.spinners = [];
  state.exhausts = [];
  state.steering = null;
  state.body = null;
  if (state.driver) state.driver.dispose();
  state.driver = null;
}

function fill(state, assets) {
  const config = state.config;
  const group = state.group;
  const decal = config.decal === 'none' ? null : decalTextures(config);
  const materials = createCartMaterials(config, decal);
  materials.atlas = new THREE.MeshToonMaterial({ map: assets.atlas, gradientMap: toonRamp('standard') });
  state.materials = Object.values(materials);

  // --- body -------------------------------------------------------------
  const bodyEntry = acquire(`body|${config.body}|${config.roof}|${config.accessory}|${roofLift(config)}`, () => bodyBundle(assets, config));
  state.entries.push(bodyEntry);
  const kit = bodyEntry.data.kit || {};
  const ws = { front: 1, rear: 1, width: 1, ...(kit.wheelScale || {}) };
  ws.rearWidth = ws.rearWidth ?? ws.width;

  const body = new THREE.Group();
  body.name = 'cart_body';
  meshesFrom(bodyEntry.data, materials, body);
  const liftF = MODEL.wheelRadius * (ws.front - 1);
  const liftR = MODEL.wheelRadius * (ws.rear - 1);
  body.position.y = (liftF + liftR) / 2;
  body.rotation.x = Math.asin((liftR - liftF) / CART_DIMENSIONS.wheelBase);
  state.bodyRest = { y: body.position.y, pitch: body.rotation.x };
  group.add(body);
  state.body = body;

  // steering wheel (turns with the front wheels)
  const steerEntry = acquire('steering', () => steeringBundle(assets));
  state.entries.push(steerEntry);
  const steering = new THREE.Group();
  steering.name = 'cart_steering';
  steering.position.set(...MODEL.steerHub);
  meshesFrom(steerEntry.data, materials, steering);
  if (config.driver !== 'none') {
    // pull the wheel toward the driver on a longer column
    const hub = driverWheelHub();
    const back = new THREE.Vector3(...MODEL.steerHub).sub(hub);
    const columnEntry = acquire('steering-column', () => bundle(new Map([['dark', strut([0, 0, 0], back.toArray(), 0.022, 6)]])));
    state.entries.push(columnEntry);
    meshesFrom(columnEntry.data, materials, steering);
    steering.position.copy(hub);
  }
  body.add(steering);
  state.steering = steering;

  // boost trail emitters
  const tips = kit.exhausts || [[-0.3, 0.3, -1.22], [0.3, 0.3, -1.22]];
  for (const p of tips) {
    const anchor = new THREE.Object3D();
    anchor.name = 'cart_exhaust';
    anchor.position.set(...p);
    body.add(anchor);
    state.exhausts.push(anchor);
  }

  // --- wheels -----------------------------------------------------------
  const layout = [
    { name: 'fl', side: 1, front: true },
    { name: 'fr', side: -1, front: true },
    { name: 'rl', side: 1, front: false },
    { name: 'rr', side: -1, front: false },
  ];
  for (const w of layout) {
    const radius = w.front ? ws.front : ws.rear;
    const width = w.front ? ws.width : ws.rearWidth;
    const entry = acquire(`wheel|${config.tires}|${config.rims}|${radius}|${width}`, () =>
      bundle(buildWheelParts(assets, config, { radius, width }))
    );
    state.entries.push(entry);
    const pivot = new THREE.Group(); // steers (rotation.y)
    pivot.name = `cart_wheel_${w.name}`;
    pivot.position.set(
      w.side * (MODEL.wheelX + (width - 1) * 0.1),
      MODEL.wheelRadius * radius,
      w.front ? MODEL.axleFrontZ : MODEL.axleRearZ
    );
    const spinner = new THREE.Group(); // rolls (rotation.x)
    const facing = new THREE.Group(); // flips the right-hand wheels
    if (w.side < 0) facing.rotation.y = Math.PI;
    meshesFrom(entry.data, materials, facing);
    spinner.add(facing);
    pivot.add(spinner);
    pivot.userData.radius = MODEL.wheelRadius * radius;
    pivot.userData.front = w.front;
    group.add(pivot);
    state.wheels.push(pivot);
    state.spinners.push(spinner);
  }

  // --- underglow --------------------------------------------------------
  if (config.underglow === 'on') {
    const mat = new THREE.MeshBasicMaterial({
      map: underglowTexture(),
      color: config.glowColor,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    state.materials.push(mat);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 3.1), mat);
    glow.name = 'cart_underglow';
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.03;
    glow.renderOrder = 1;
    glow.userData.ownGeometry = true;
    group.add(glow);
    state.glow = glow;
  } else {
    state.glow = null;
  }
}

/**
 * Builds a cart from a config. Returns at once; if the model file is still
 * loading the group is empty until it arrives (`group.userData.cart.ready`
 * resolves then). Call loadCartAssets() up front to avoid that.
 *
 * group.userData.cart = { config, ready, loaded, wheels[4], exhausts[], body, driver }
 *
 * @param {object} [config] anything; it is passed through sanitizeCartConfig
 * @returns {THREE.Group}
 */
export function buildCart(config) {
  const group = new THREE.Group();
  group.name = 'cart';
  const state = {
    group,
    config: sanitizeCartConfig(config),
    loaded: false,
    disposed: false,
    ready: null,
    entries: [],
    materials: [],
    wheels: [],
    spinners: [],
    exhausts: [],
    steering: null,
    body: null,
    driver: null,
    glow: null,
    spin: 0,
    steer: 0,
    bodyRest: { y: 0, pitch: 0 },
    version: 0,
  };
  group.userData.cart = state;
  state.ready = rebuild(state);
  return group;
}

function rebuild(state) {
  const version = ++state.version;
  const apply = (assets) => {
    if (state.disposed || version !== state.version) return state.group;
    clear(state);
    fill(state, assets);
    state.loaded = true;
    applyPose(state);
    if (state.config.driver === 'none') return state.group;
    // the driver model arrives separately so the cart never waits for it
    return loadDriver(state.config.driver)
      .then((asset) => {
        if (state.disposed || version !== state.version || !state.body) return state.group;
        state.driver = createDriver(asset);
        state.body.add(state.driver.object);
        applyPose(state);
        return state.group;
      })
      .catch((err) => {
        console.warn('Cart driver failed to load', err);
        return state.group;
      });
  };
  const assets = getCartAssets();
  if (assets) return Promise.resolve(apply(assets));
  return loadCartAssets().then(apply);
}

/**
 * Changes an existing cart to a new config in place (same Group object).
 * @returns {Promise<THREE.Group>} resolves when the new look is showing
 */
export function setCartConfig(cart, config) {
  const state = cart.userData.cart;
  state.config = sanitizeCartConfig(config);
  state.ready = rebuild(state);
  return state.ready;
}

function applyPose(state) {
  for (let i = 0; i < state.wheels.length; i++) {
    const pivot = state.wheels[i];
    pivot.rotation.y = pivot.userData.front ? state.steer : 0;
    state.spinners[i].rotation.x = state.spin / pivot.userData.radius;
  }
  if (state.steering) state.steering.quaternion.setFromAxisAngle(_axis, -state.steer * 2.5);
  if (state.driver?.head) {
    // the driver looks into the turn
    state.driver.head.quaternion.copy(state.driver.headRest).multiply(_yaw.setFromAxisAngle(_up, state.steer * 1.1));
  }
}

/**
 * Per-frame visual update. Everything is optional.
 * @param {THREE.Group} cart from buildCart
 * @param {object} input
 * @param {number} [input.dt] seconds since last frame
 * @param {number} [input.speed] forward speed in m/s (negative = reversing)
 * @param {number} [input.steer] front wheel angle in radians (positive = left)
 * @param {number} [input.wheelSpin] set the rolled distance in metres directly instead of dt * speed
 * @param {number} [input.lean] body roll in radians, for cornering flair
 * @param {number} [input.pitch] extra body pitch in radians, for boost squat
 */
export function updateCart(cart, input = {}) {
  const state = cart.userData.cart;
  if (!state) return;
  if (input.wheelSpin !== undefined) state.spin = input.wheelSpin;
  else if (input.dt && input.speed) state.spin += input.dt * input.speed;
  if (input.steer !== undefined) state.steer = input.steer;
  if (!state.loaded) return;
  applyPose(state);
  if (state.body && (input.lean !== undefined || input.pitch !== undefined)) {
    state.body.rotation.z = input.lean || 0;
    state.body.rotation.x = state.bodyRest.pitch + (input.pitch || 0);
  }
}

/** Frees the cart's materials and releases shared geometry. Remove it from the scene yourself. */
export function disposeCart(cart) {
  const state = cart.userData.cart;
  if (!state || state.disposed) return;
  state.disposed = true;
  clear(state);
}
