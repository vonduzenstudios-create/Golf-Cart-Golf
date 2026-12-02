// Visuals for carts and balls. Carts come from the cart module when it is present, else a simple stand-in.
import * as THREE from 'three';
import { BALL, CART } from '../../shared/constants.js';
import { cartMod } from '../optional.js';
import { toonMat, vcolMat, paint, merge, mat4, addOutline } from './toon.js';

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
  constructor(config) {
    this.config = config || {};
    this.root = new THREE.Group(); // follows the physics body centre
    this.model = cartMod ? cartMod.buildCart(this.config) : fallbackCart(this.config);
    this.model.position.y = -CART.rideHeight;
    this.root.add(this.model);
    this.root.traverse((o) => { if (o.isMesh && !o.userData.outline) o.castShadow = true; });
    this.trail = cartMod?.createBoostTrail ? cartMod.createBoostTrail(this.config) : null;
    this.velocity = new THREE.Vector3();
    this.tilt = 0;
  }
  update(dt, speed, steer, boosting) {
    if (cartMod) cartMod.updateCart(this.model, { dt, speed, steer: steer * 0.5, boosting });
    else for (const w of this.model.userData.fallback.wheels) { w.w.rotation.x += (speed / 0.26) * dt; if (w.front) w.pivot.rotation.y = -steer * 0.5; }
    if (this.trail) this.trail.update(dt, this.model, { active: boosting, velocity: this.velocity });
  }
  dispose() {
    if (cartMod?.disposeCart) cartMod.disposeCart(this.model);
    if (this.trail) { this.trail.object3D.removeFromParent(); this.trail.dispose(); }
    this.root.removeFromParent();
  }
}

let ballGeo = null;
export class BallView {
  constructor(color) {
    if (!ballGeo) ballGeo = new THREE.IcosahedronGeometry(BALL.radius, 2);
    const band = new THREE.Color(color);
    const geo = paint(ballGeo, (x, y) => (Math.abs(y) < BALL.radius * 0.16 ? '#' + band.getHexString() : '#ffffff'));
    this.root = new THREE.Mesh(geo, vcolMat());
    this.root.castShadow = true;
    addOutline(this.root, 0.07);
    this.marker = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.4, 4), new THREE.MeshBasicMaterial({ color, fog: false }));
    this.marker.rotation.x = Math.PI;
    this.sink = 0;
  }
  dispose() { this.root.removeFromParent(); this.marker.removeFromParent(); this.root.geometry.dispose(); }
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
