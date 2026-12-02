// One pooled particle system for sparks, dust, confetti, splashes and the stand-in boost trail.
import * as THREE from 'three';

const MAX = 2400;
export class Particles {
  constructor(scene) {
    this.pos = new Float32Array(MAX * 3); this.col = new Float32Array(MAX * 3); this.size = new Float32Array(MAX);
    this.vel = new Float32Array(MAX * 3); this.life = new Float32Array(MAX); this.maxLife = new Float32Array(MAX);
    this.grav = new Float32Array(MAX); this.drag = new Float32Array(MAX); this.base = new Float32Array(MAX);
    this.next = 0;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: { scale: { value: 600 } }, depthWrite: true,
      vertexShader: 'attribute float size; attribute vec3 color; varying vec3 vC; uniform float scale; void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * scale / -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying vec3 vC; void main(){ vec2 p = abs(gl_PointCoord - 0.5); if (p.x + p.y > 0.5) discard; gl_FragColor = vec4(vC, 1.0); }',
    });
    this.points = new THREE.Points(g, m);
    this.points.frustumCulled = false;
    scene.add(this.points);
    this.c = new THREE.Color();
  }
  setViewport(h) { this.points.material.uniforms.scale.value = h * 0.9; }
  emit(x, y, z, vx, vy, vz, color, size, life, grav = 0, drag = 0) {
    const i = this.next; this.next = (i + 1) % MAX;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.vel[i * 3] = vx; this.vel[i * 3 + 1] = vy; this.vel[i * 3 + 2] = vz;
    this.c.set(color); this.col[i * 3] = this.c.r; this.col[i * 3 + 1] = this.c.g; this.col[i * 3 + 2] = this.c.b;
    this.base[i] = size; this.size[i] = size; this.life[i] = life; this.maxLife[i] = life; this.grav[i] = grav; this.drag[i] = drag;
  }
  burst(p, n, speed, colors, size, life, grav, up = 0.6) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, e = Math.random() * Math.PI * 0.5, s = speed * (0.35 + Math.random() * 0.65);
      this.emit(p.x, p.y, p.z, Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s * up + speed * 0.15, Math.sin(a) * Math.cos(e) * s,
        colors[i % colors.length], size * (0.6 + Math.random() * 0.8), life * (0.6 + Math.random() * 0.6), grav, 1.2);
    }
  }
  hit(p, power) { this.burst(p, 10 + Math.floor(power * 0.6), 6 + power * 0.25, ['#ffffff', '#ffe45c', '#ffb23f'], 0.5, 0.5, -14); }
  dust(p, color = '#d9d2b8') { this.burst(p, 10, 4, [color], 0.55, 0.5, -3, 0.3); }
  confetti(p) { this.burst({ x: p.x, y: p.y + 1, z: p.z }, 160, 17, ['#ff4b3e', '#ffd23f', '#3fa7ff', '#7be36b', '#ff7bd5', '#ffffff'], 0.6, 2.4, -12, 1.4); }
  splash(p) { this.burst(p, 46, 11, ['#bfeaff', '#ffffff', '#6fc8f2'], 0.6, 0.9, -22, 1.5); }
  update(dt) {
    for (let i = 0; i < MAX; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      if (this.life[i] <= 0) { this.size[i] = 0; continue; }
      const k = 1 / (1 + this.drag[i] * dt);
      this.vel[i * 3] *= k; this.vel[i * 3 + 2] *= k;
      this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * k + this.grav[i] * dt;
      this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      this.size[i] = this.base[i] * Math.min(1, (this.life[i] / this.maxLife[i]) * 2);
    }
    const a = this.points.geometry.attributes;
    a.position.needsUpdate = a.color.needsUpdate = a.size.needsUpdate = true;
  }
}
