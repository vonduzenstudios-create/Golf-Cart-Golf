// Visuals for carts and balls. Carts come from the cart module when it is present, else a simple stand-in.
import * as THREE from 'three';
import { BALL, CART } from '../../shared/constants.js';
import { cartMod } from '../optional.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toonMat, vcolMat, paint, merge, mat4, addOutline, toonGradient } from './toon.js';

function fallbackCart(config) {
  const paintCol = config.paint || '#f4f1e8', accent = config.accent || '#2e7d32';
  const g = new THREE.Group();
  const body = new THREE.Mesh(merge([
    paint(new THREE.BoxGeometry(1.2, 0.42, 2.3), paintCol, mat4(0, 0.5, 0)),
    paint(new THREE.BoxGeometry(1.14, 0.3, 0.7), paintCol, mat4(0, 0.82, 0.75)),
    paint(new THREE.BoxGeometry(1.1, 0.16, 0.6), '#3a3a44', mat4(0, 0.82, -0.1)),
    paint(new THREE.BoxGeometry(1.1, 0.55, 0.14), '#3a3a44', mat4(0, 1.05, -0.42)),
    paint(new THREE.BoxGeometry(1.0, 0.3, 0.55), accent, mat4(0, 0.86, -0.82)),
    paint(new THREE.BoxGeometry(1.26, 0.08, 1.7), accent, mat4(0, 1.86, -0.1)),
    ...[[0.56, 0.55], [-0.56, 0.55], [0.56, -0.72], [-0.56, -0.72]].map(([x, z]) => paint(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 5), '#dddddd', mat4(x, 1.3, z))),
    paint(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 8), '#222', mat4(0.28, 1.12, 0.3, 1.1, 0, 0)),
    paint(new THREE.BoxGeometry(0.2, 0.12, 0.06), '#fff3b0', mat4(0.4, 0.62, 1.16)), paint(new THREE.BoxGeometry(0.2, 0.12, 0.06), '#fff3b0', mat4(-0.4, 0.62, 1.16)),
  ]), vcolMat());
  body.castShadow = true;
  addOutline(body, 0.035);
  g.add(body);
  const wheelGeo = merge([paint(new THREE.CylinderGeometry(0.26, 0.26, 0.2, 10), '#26262c', mat4(0, 0, 0, 0, 0, Math.PI / 2)), paint(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 6), '#e8e8e8', mat4(0, 0, 0, 0, 0, Math.PI / 2))]);
  const wheels = [];
  for (const [x, z] of [[0.56, 0.78], [-0.56, 0.78], [0.56, -0.78], [-0.56, -0.78]]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.26, z);
    const w = new THREE.Mesh(wheelGeo, vcolMat());
    w.castShadow = true;
    pivot.add(w);
    g.add(pivot);
    wheels.push({ pivot, w, front: z > 0 });
  }
  g.userData.fallback = { wheels };
  return g;
}

export class CartView {
  constructor(config, night = false) {
    this.config = config || {};
    this.root = new THREE.Group(); // follows the physics body centre
    this.model = cartMod ? cartMod.buildCart(this.config) : fallbackCart(this.config);
    this.model.position.y = -CART.rideHeight;
    this.root.add(this.model);
    if (night) {
      const beam = new THREE.Mesh(headlightGeo, new THREE.MeshBasicMaterial({ color: '#fff1c2', transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
      beam.position.set(0, 0.45 - CART.rideHeight, 6);
      beam.renderOrder = 2;
      this.model.add(beam);
      this.beam = beam;
    }
    this.root.traverse((o) => { if (o.isMesh && !o.userData.outline) o.castShadow = true; });
    this.trail = cartMod?.createBoostTrail ? cartMod.createBoostTrail(this.config) : null;
    this.velocity = new THREE.Vector3();
    this.tilt = 0;
  }
  update(dt, speed, steer, boosting) {
    if (cartMod) cartMod.updateCart(this.model, { dt, speed, steer: -steer * 0.5, boosting }); // input steer is + = right, the cart module wants + = left
    else for (const w of this.model.userData.fallback.wheels) { w.w.rotation.x += (speed / 0.26) * dt; if (w.front) w.pivot.rotation.y = -steer * 0.5; }
    if (this.trail) this.trail.update(dt, this.model, { active: boosting, velocity: this.velocity });
  }
  dispose() {
    if (cartMod?.disposeCart) cartMod.disposeCart(this.model);
    if (this.trail) { this.trail.object3D.removeFromParent(); this.trail.dispose(); }
    this.root.removeFromParent();
  }
}

// The ball uses the uploaded golf-ball.glb (CC0, Innerscene), scaled up and re-lit with the toon ramp.
// Its dimples come from the model's normal map. If the file fails to load we fall back to an icosphere.
let ballAsset = null;
export async function loadBallAsset() {
  if (ballAsset) return ballAsset;
  try {
    const gltf = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}models/golf-ball.glb`);
    let src = null;
    gltf.scene.traverse((o) => { if (o.isMesh && !src) src = o; });
    const geo = src.geometry.clone();
    geo.computeBoundingSphere();
    geo.translate(-geo.boundingSphere.center.x, -geo.boundingSphere.center.y, -geo.boundingSphere.center.z);
    geo.scale(BALL.radius / geo.boundingSphere.radius, BALL.radius / geo.boundingSphere.radius, BALL.radius / geo.boundingSphere.radius);
    const m = src.material;
    const mat = new THREE.MeshToonMaterial({ color: 0xffffff, map: m.map || null, normalMap: m.normalMap || null, gradientMap: toonGradient() });
    if (mat.normalMap) mat.normalScale.set(1.6, 1.6);
    ballAsset = { geo, mat };
  } catch (e) {
    console.warn('golf ball model failed to load, using fallback', e);
    ballAsset = { geo: paint(new THREE.IcosahedronGeometry(BALL.radius, 2), '#ffffff'), mat: vcolMat() };
  }
  const probe = new THREE.Mesh(ballAsset.geo, ballAsset.mat);
  const hull = addOutline(probe, 0.07);
  ballAsset.hull = hull.geometry;
  ballAsset.hullMat = hull.material;
  return ballAsset;
}
const bandGeo = new THREE.SphereGeometry(BALL.radius * 1.014, 32, 3, 0, Math.PI * 2, Math.PI / 2 - 0.13, 0.26);

const Y_AXIS = new THREE.Vector3(0, 1, 0);
const ringGeo = new THREE.RingGeometry(BALL.radius * 1.25, BALL.radius * 1.6, 48).rotateX(-Math.PI / 2);
const haloGeo = new THREE.SphereGeometry(BALL.radius * 1.13, 24, 16);
// At night a faint glow round each ball, so it stays easy to find on a dark fairway.
const nightGlowGeo = new THREE.SphereGeometry(BALL.radius * 1.3, 20, 14);
// Headlight beam: a soft cone that fans out in front of the cart (cart local +z is forward).
const headlightGeo = new THREE.CylinderGeometry(2.2, 0.35, 10, 14, 1, true).rotateX(Math.PI / 2);
const BEAM_H = 46;
const beamGeo = new THREE.CylinderGeometry(0.2, 0.75, BEAM_H, 6, 1, true).translate(0, BEAM_H / 2 + BALL.radius, 0);
export const BALL_LOOK = {
  ready: { color: '#5dff6a', ring: 0.95, halo: 0.9 },
  blocked: { color: '#ffb03b', ring: 0.8, halo: 0.6 },
  moving: { color: '#ff7a3d', ring: 0, halo: 0.85 },
  locked: { color: '#b9bec9', ring: 0.4, halo: 0 },
};

export class BallView {
  constructor(color, night = false) {
    const a = ballAsset || { geo: new THREE.IcosahedronGeometry(BALL.radius, 2), mat: toonMat('#ffffff'), hull: null };
    this.root = new THREE.Mesh(a.geo, a.mat);
    this.root.castShadow = true;
    if (a.hull) { const h = new THREE.Mesh(a.hull, a.hullMat); h.userData.outline = true; this.root.add(h); }
    if (night) this.root.add(new THREE.Mesh(nightGlowGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })));
    // A band in the player's colour tells the balls apart and shows the roll.
    this.band = new THREE.Mesh(bandGeo, toonMat(color));
    this.root.add(this.band);
    this.marker = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.4, 4), new THREE.MeshBasicMaterial({ color, fog: false }));
    this.marker.rotation.x = Math.PI;
    this.sink = 0;
    // Shot status: a ring on the ground, a coloured halo round the ball and, for a ball that is ready to be
    // hit, a beam of light that can be seen from the far end of the hole. Driven by setState().
    const glowMat = (opacity, side = THREE.DoubleSide) => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity, depthWrite: false, side, fog: false });
    this.ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.ring.renderOrder = 3;
    this.halo = new THREE.Mesh(haloGeo, glowMat(0.8, THREE.BackSide));
    this.beam = new THREE.Mesh(beamGeo, glowMat(0.3));
    this.beam.renderOrder = 4;
    this.status = new THREE.Group();
    this.status.add(this.ring, this.halo, this.beam);
    this.status.visible = false;
    this.state = 'none';
    this.stateT = 0;
  }

  /**
   * state: 'ready' (can be hit now), 'blocked' (your turn, but the cart has to back off first),
   * 'moving' (in flight or rolling), 'locked' (at rest, not playable yet) or 'none'.
   * mine: the local player's ball gets the full treatment; other players' balls a quieter ring.
   */
  setState(state, mine, dt, time, pos, normal) {
    if (state !== this.state) { this.state = state; this.stateT = 0; }
    this.stateT += dt;
    const look = BALL_LOOK[state];
    this.status.visible = !!look && (mine || state === 'ready');
    if (!this.status.visible) return;
    this.status.position.copy(pos);
    const ring = this.ring, halo = this.halo, beam = this.beam;
    const pop = Math.max(0, 1 - this.stateT / 0.45); // a short flash when the state changes
    ring.visible = state !== 'moving';
    if (ring.visible) {
      ring.material.color.set(look.color);
      ring.position.set(0, -BALL.radius + 0.22, 0).addScaledVector(normal, 0.12);
      ring.quaternion.setFromUnitVectors(Y_AXIS, normal);
      const pulse = state === 'ready' ? 1 + 0.12 * Math.sin(time * 6) + 0.6 * pop : 1;
      ring.scale.setScalar(pulse * (mine ? 1 : 0.85));
      ring.material.opacity = (mine ? look.ring : look.ring * 0.55) * (state === 'ready' ? 0.8 + 0.2 * Math.sin(time * 6) : 1);
    }
    halo.visible = mine && look.halo > 0;
    if (halo.visible) {
      halo.material.color.set(look.color);
      halo.material.opacity = look.halo * (state === 'ready' ? 0.75 + 0.25 * Math.sin(time * 6) : 1) + 0.4 * pop;
      halo.scale.setScalar(1 + 0.08 * pop);
    }
    beam.visible = mine && state === 'ready';
    if (beam.visible) {
      beam.material.color.set(look.color);
      beam.material.opacity = 0.38 + 0.1 * Math.sin(time * 6) + 0.3 * pop;
      beam.rotation.y = time * 0.8;
    }
  }

  dispose() {
    this.root.removeFromParent(); this.marker.removeFromParent(); this.status.removeFromParent();
    this.band.material.dispose(); this.marker.geometry.dispose(); this.marker.material.dispose();
    this.ring.material.dispose(); this.halo.material.dispose(); this.beam.material.dispose();
  }
}

export function nameTag(text, color) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const x = c.getContext('2d');
  x.font = '800 34px "Trebuchet MS", "Segoe UI", sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineWidth = 8; x.strokeStyle = '#1a1a22'; x.lineJoin = 'round';
  x.strokeText(text, 128, 34);
  x.fillStyle = color; x.fillText(text, 128, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, fog: false, transparent: true }));
  s.scale.set(5, 1.25, 1);
  s.renderOrder = 20;
  return s;
}
void toonMat;
