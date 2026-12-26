// Boost trails: chunky toon particles (instanced low-poly shapes, no textures)
// that are left behind in world space while a cart boosts.

import * as THREE from 'three';
import { sanitizeCartConfig } from './config.js';
import { WORLD_LOOKS } from './worlds/index.js';

const MAX = 260;
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _c = new THREE.Color();
const _c2 = new THREE.Color();
const _fwd = new THREE.Vector3();
const _wq = new THREE.Quaternion();

function starGeometry() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 ? 0.45 : 1;
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false });
  g.translate(0, 0, -0.15);
  return g;
}

function flakeGeometry() {
  const parts = [];
  for (let i = 0; i < 3; i++) {
    const b = new THREE.BoxGeometry(2, 0.28, 0.28);
    b.rotateZ((i / 3) * Math.PI);
    parts.push(b);
  }
  // merge by hand to avoid importing utils here
  const g = new THREE.BufferGeometry();
  const pos = [];
  for (const b of parts) {
    const nb = b.toNonIndexed();
    pos.push(...nb.attributes.position.array);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

const lerp = (a, b, t) => a + (b - a) * t;
const hsl = (h, s, l) => _c.setHSL(((h % 1) + 1) % 1, s, l);

/**
 * Each style: geometry, how fast it emits, and per-particle behaviour.
 * colour(t, particle, base, out, scratch) writes into _c (passed as `out`) for life fraction t (0 -> 1).
 * A geometry with vertex colours has them multiplied by that colour.
 */
const STYLES = {
  flame: {
    geometry: () => new THREE.OctahedronGeometry(1, 0),
    rate: 70, life: [0.35, 0.6], size: [0.16, 0.26], speed: 2.4, spread: 0.7, rise: 1.6, drag: 2.5, spin: 6,
    scale: (t) => (t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85),
    colour: (t, p, base) => {
      _c.set('#fff3b0').lerp(base, Math.min(1, t * 2.5));
      if (t > 0.55) _c.lerp(_c2.set('#b3122d'), (t - 0.55) / 0.45);
    },
  },
  plasma: {
    geometry: () => new THREE.IcosahedronGeometry(1, 0),
    rate: 60, life: [0.4, 0.7], size: [0.1, 0.2], speed: 1.6, spread: 0.5, rise: 0, drag: 1.5, spin: 9,
    scale: (t) => 1 - t * t,
    colour: (t, p, base) => {
      _c.set('#ffffff').lerp(base, Math.min(1, t * 3));
      _c.offsetHSL(Math.sin(p.seed * 20 + t * 6) * 0.06, 0, 0);
    },
  },
  rainbow: {
    geometry: () => new THREE.BoxGeometry(2.2, 0.5, 1.6),
    rate: 55, life: [0.7, 0.9], size: [0.13, 0.13], speed: 0.4, spread: 0.05, rise: 0, drag: 3, spin: 0,
    align: true,
    scale: (t) => 1 - t * t * t,
    colour: (t, p) => hsl(p.born * 0.9, 0.9, 0.6),
  },
  bubbles: {
    geometry: () => new THREE.IcosahedronGeometry(1, 1),
    rate: 42, life: [0.9, 1.5], size: [0.08, 0.22], speed: 1.2, spread: 1.0, rise: 1.3, drag: 1.8, spin: 1,
    opacity: 0.55,
    scale: (t) => (t < 0.1 ? t / 0.1 : t > 0.92 ? (1 - t) / 0.08 : 1 + Math.sin(t * 20) * 0.04),
    colour: (t, p, base) => _c.set('#ffffff').lerp(base, 0.35 + 0.3 * Math.sin(p.seed * 50)),
  },
  confetti: {
    geometry: () => new THREE.BoxGeometry(1.6, 1, 0.12),
    rate: 95, life: [0.8, 1.3], size: [0.08, 0.14], speed: 3.2, spread: 1.6, rise: 2.4, gravity: 7, drag: 1.6, spin: 14,
    scale: (t) => (t > 0.85 ? (1 - t) / 0.15 : 1),
    colour: (t, p) => hsl(p.seed * 7.3, 0.9, 0.6),
  },
  snow: {
    geometry: flakeGeometry,
    rate: 75, life: [0.9, 1.5], size: [0.07, 0.15], speed: 1.6, spread: 1.2, rise: 0.9, gravity: 1.6, drag: 2, spin: 4,
    scale: (t) => (t > 0.8 ? (1 - t) / 0.2 : Math.min(1, t * 8)),
    colour: (t, p, base) => _c.set('#ffffff').lerp(base, 0.25 * (p.seed % 1)),
  },
  smoke: {
    geometry: () => new THREE.IcosahedronGeometry(1, 0),
    rate: 45, life: [0.8, 1.3], size: [0.14, 0.24], speed: 1.2, spread: 0.6, rise: 1.2, drag: 1.4, spin: 2,
    scale: (t) => (0.5 + t * 1.3) * (t > 0.75 ? (1 - t) / 0.25 : 1),
    colour: (t, p, base) => {
      const g = 0.35 + 0.5 * t;
      _c.setRGB(g, g, g * 1.04).lerp(base, Math.max(0, 0.35 - t * 0.5));
    },
  },
  stars: {
    geometry: starGeometry,
    rate: 48, life: [0.6, 1.0], size: [0.13, 0.24], speed: 2.2, spread: 1.0, rise: 1.0, drag: 2.2, spin: 7,
    scale: (t) => (t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85),
    colour: (t, p, base) => _c.copy(base).lerp(_c2.set('#ffffff'), 0.5 * Math.abs(Math.sin(p.seed * 30 + t * 14))),
  },
};

/**
 * Creates the boost trail for a cart config.
 *
 *   const trail = createBoostTrail(config);
 *   scene.add(trail.object3D);                 // the scene, not the cart
 *   trail.update(dt, cart, { active, velocity }); // every frame
 *
 * @param {object} config cart config (uses `trail` and `trailColor`)
 */
export function createBoostTrail(config) {
  const cfg = sanitizeCartConfig(config);
  const style = STYLES[cfg.trail] || WORLD_LOOKS[cfg.trail]?.trail;
  const object3D = new THREE.Group();
  object3D.name = 'cart_boost_trail';
  if (!style) {
    return { object3D, style: 'none', update() {}, clear() {}, dispose() {} };
  }

  const base = new THREE.Color(cfg.trailColor);
  const geometry = style.geometry();
  const material = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    vertexColors: !!geometry.attributes.color,
    transparent: !!(style.additive || style.opacity),
    opacity: style.opacity ?? 1,
    blending: style.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: !(style.additive || style.opacity),
    toneMapped: false,
  });
  const mesh = new THREE.InstancedMesh(geometry, material, MAX);
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.setColorAt(0, _c.set('#ffffff'));
  mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  object3D.add(mesh);

  /** @type {Array<any>} */
  const live = [];
  const pool = [];
  let debt = 0;
  let clock = 0;
  let emitter = 0;

  function spawn(origin, back, inherit) {
    if (live.length >= MAX) return;
    const p = pool.pop() || { pos: new THREE.Vector3(), vel: new THREE.Vector3(), rot: new THREE.Euler(), rv: new THREE.Vector3() };
    const r = Math.random;
    p.pos.copy(origin);
    p.vel
      .copy(back)
      .multiplyScalar(style.speed * (0.7 + r() * 0.6))
      .add(_s.set((r() - 0.5) * style.spread, (r() - 0.3) * style.spread + style.rise * (0.5 + r() * 0.5), (r() - 0.5) * style.spread));
    if (inherit) p.vel.addScaledVector(inherit, 0.25);
    p.age = 0;
    p.life = lerp(style.life[0], style.life[1], r());
    p.size = lerp(style.size[0], style.size[1], r());
    p.seed = r();
    p.born = clock;
    if (style.align) {
      p.rot.setFromQuaternion(_wq);
      p.rv.set(0, 0, 0);
    } else {
      p.rot.set(r() * 6.3, r() * 6.3, r() * 6.3);
      p.rv.set((r() - 0.5) * style.spin, (r() - 0.5) * style.spin, (r() - 0.5) * style.spin);
    }
    live.push(p);
  }

  function update(dt, cart, state = {}) {
    dt = Math.min(dt || 0, 0.1);
    clock += dt;
    const anchors = cart?.userData?.cart?.exhausts;
    if (state.active && anchors && anchors.length) {
      debt += style.rate * dt * (state.intensity ?? 1);
      cart.getWorldQuaternion(_wq);
      _fwd.set(0, 0, -1).applyQuaternion(_wq);
      while (debt >= 1) {
        debt -= 1;
        const anchor = anchors[emitter++ % anchors.length];
        anchor.getWorldPosition(_p);
        spawn(_p, _fwd, state.velocity);
      }
    } else {
      debt = 0;
    }

    let n = 0;
    for (let i = live.length - 1; i >= 0; i--) {
      const p = live[i];
      p.age += dt;
      if (p.age >= p.life) {
        pool.push(p);
        live[i] = live[live.length - 1];
        live.pop();
        continue;
      }
      const drag = Math.exp(-(style.drag || 0) * dt);
      p.vel.multiplyScalar(drag);
      if (style.gravity) p.vel.y -= style.gravity * dt;
      p.pos.addScaledVector(p.vel, dt);
      if (p.pos.y < p.size * 0.5 && style.gravity) {
        p.pos.y = p.size * 0.5;
        p.vel.y *= -0.3;
      }
      p.rot.x += p.rv.x * dt;
      p.rot.y += p.rv.y * dt;
      p.rot.z += p.rv.z * dt;
    }
    for (const p of live) {
      const t = p.age / p.life;
      const s = Math.max(0.0001, style.scale(t) * p.size);
      _e.copy(p.rot);
      _q.setFromEuler(_e);
      _m.compose(p.pos, _q, _s.set(s, s, s));
      mesh.setMatrixAt(n, _m);
      style.colour(t, p, base, _c, _c2);
      mesh.setColorAt(n, _c);
      n++;
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  return {
    object3D,
    style: cfg.trail,
    update,
    /** Removes all live particles (e.g. on respawn or teleport). */
    clear() {
      pool.push(...live.splice(0));
      mesh.count = 0;
    },
    dispose() {
      object3D.removeFromParent();
      geometry.dispose();
      material.dispose();
      mesh.dispose();
    },
  };
}
