// Everything you see and hear of the weather: falling rain and snow, gust streaks, fog, the darker
// sky, lightning, and the view from under a lake. The physics live in shared/weather.js; this file only
// dresses the scene a CourseView has already built, so it never touches the hole layouts.
import * as THREE from 'three';
import { makeWeather, cartSub, waterLevel } from '../../shared/weather.js';
import { sound } from '../optional.js';

// What each kind does to the look of a hole. `sky` is [colour, how far to blend towards it].
const LOOK = {
  clear: {},
  rain: { sky: ['#7f8d9b', 0.78], fog: ['#9fb0bd', 55, 340], sun: 0.45, hemi: 0.85, clouds: '#aab4bd' },
  snow: { sky: ['#dfe7ef', 0.7], fog: ['#e3ebf3', 45, 300], sun: 0.65, hemi: 1, clouds: '#eef2f6' },
  wind: {},
  fog: { sky: ['#cdd5da', 1], fog: ['#cdd5da', 4, 78], sun: 0.5, hemi: 0.95, hideClouds: true },
};
// At night (Christmas Land) the sky stays dark and the fog takes the colour of the night.
const NIGHT = {
  rain: { sky: ['#1b2238', 0.6], fog: ['#2a3350', 45, 300], sun: 0.6, hemi: 0.85 },
  snow: { fog: ['#46548c', 60, 380] },
  fog: { sky: ['#56608a', 1], fog: ['#56608a', 4, 78], sun: 0.5, hemi: 0.9 },
};
const WATER_FOG = new THREE.Color('#1c6c96');

/**
 * A cloud of particles that wraps around the camera, so a few thousand of them cover the whole hole.
 * All the motion is in the vertex shader: the CPU only moves one offset per frame.
 */
function drift({ count, box, lines, color, opacity, size = 0.3, sway = 0 }) {
  const per = lines ? 2 : 1;
  const pos = new Float32Array(count * per * 3), end = new Float32Array(count * per);
  for (let i = 0; i < count; i++) {
    const x = Math.random(), y = Math.random(), z = Math.random();
    for (let k = 0; k < per; k++) { pos.set([x, y, z], (i * per + k) * 3); end[i * per + k] = k; }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('end', new THREE.BufferAttribute(end, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: {
      uOff: { value: new THREE.Vector3() }, uCam: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(...box) },
      uStreak: { value: new THREE.Vector3() }, uTime: { value: 0 }, uSway: { value: sway }, uSize: { value: size }, uScale: { value: 600 },
      uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity },
    },
    vertexShader: `
      attribute float end; uniform vec3 uOff, uCam, uBox, uStreak; uniform float uTime, uSway, uSize, uScale; varying float vFade;
      void main(){
        // Each particle moves at one of nine speeds, all multiples of 1/20, so the offset can wrap cleanly.
        float k = (16.0 + floor(fract(position.x * 7.31 + position.z * 3.17) * 9.0)) / 20.0;
        vec3 p = position * uBox + uOff * k;
        p.x += sin(uTime * 1.3 + position.z * 40.0) * uSway; p.z += cos(uTime * 1.1 + position.x * 40.0) * uSway;
        p = mod(p - uCam + uBox * 0.5, uBox) - uBox * 0.5;
        vFade = 1.0 - smoothstep(0.38, 0.5, max(abs(p.x) / uBox.x, abs(p.z) / uBox.z));
        p += uCam + uStreak * end;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_PointSize = uSize * uScale / max(0.5, -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity; varying float vFade;
      void main(){
        ${lines ? '' : 'vec2 q = abs(gl_PointCoord - 0.5); if (q.x + q.y > 0.5) discard;'}
        gl_FragColor = vec4(uColor, uOpacity * vFade);
      }`,
  });
  const obj = lines ? new THREE.LineSegments(geo, mat) : new THREE.Points(geo, mat);
  obj.frustumCulled = false;
  obj.renderOrder = 5;
  const u = mat.uniforms;
  return {
    obj, u,
    /** vel in m/s; streak is the tail drawn behind each line. */
    move(dt, vel, cam, time) {
      u.uOff.value.addScaledVector(vel, dt);
      // Keep the offset small so the shader never runs out of float precision.
      for (const a of ['x', 'y', 'z']) { const w = u.uBox.value[a] * 20; u.uOff.value[a] = ((u.uOff.value[a] % w) + w) % w; }
      u.uCam.value.copy(cam); u.uTime.value = time;
    },
  };
}

export class WeatherView {
  /** world: the CourseView for this hole. spec: { id, a, s } from the hole message (nothing = clear). */
  constructor(world, spec, fx) {
    this.world = world;
    this.fx = fx;
    this.wx = makeWeather(spec);
    this.course = world.course;
    this.time = 0;
    this.under = 0;
    this.flash = 0;
    this.nextBolt = 6 + Math.random() * 10;
    this.acc = 0;
    this.vel = new THREE.Vector3();
    this.tmp = new THREE.Color();
    const id = this.wx.id, scene = world.scene, theme = world.theme;
    const look = { ...LOOK[id], ...(theme.night ? NIGHT[id] : null) };
    if (theme.night && !NIGHT[id]) { look.sky = null; look.fog = null; look.clouds = null; }

    scene.traverse((o) => {
      if (o.isHemisphereLight) this.hemi = o;
      if (o.material && o.material.uniforms && o.material.uniforms.top && o.material.uniforms.low) this.sky = o;
    });
    if (look.sky && this.sky) {
      const [c, k] = look.sky, u = this.sky.material.uniforms, t = new THREE.Color(c);
      u.top.value.lerp(this.tmp.copy(t).multiplyScalar(k >= 1 ? 1 : 0.8), k); u.mid.value.lerp(t, k); u.low.value.lerp(t, k);
      if (u.sunCol) u.sunCol.value.lerp(t, k * 0.9);
    }
    if (look.fog) { scene.fog.color.set(look.fog[0]); scene.fog.near = look.fog[1]; scene.fog.far = look.fog[2]; scene.background = new THREE.Color(look.fog[0]); }
    this.baseFog = { color: scene.fog.color.clone(), near: scene.fog.near, far: scene.fog.far };
    if (look.sun) world.sun.intensity *= look.sun;
    if (look.hemi && this.hemi) this.hemi.intensity *= look.hemi;
    this.hemiBase = this.hemi ? this.hemi.intensity : 1;
    if (world.clouds) {
      if (look.hideClouds) world.clouds.visible = false;
      else if (look.clouds) world.clouds.traverse((o) => { if (o.material) o.material.color.set(look.clouds); });
    }
    // In fog even the guide beam over the hole is swallowed: you have to drive until you find the flag.
    if (id === 'fog' && world.hole) world.hole.userData.beam.visible = false;
    // Snowfall on a hole that is not already snowy dusts the ground white.
    if (id === 'snow' && !theme.snow && world.terrain) {
      const col = world.terrain.geometry.attributes.color, nrm = world.terrain.geometry.attributes.normal;
      const white = new THREE.Color('#eef4ff'), c = new THREE.Color();
      for (let i = 0; i < col.count; i++) {
        c.fromBufferAttribute(col, i).lerp(white, 0.68 * THREE.MathUtils.smoothstep(nrm.getY(i), 0.72, 0.92));
        col.setXYZ(i, c.r, c.g, c.b);
      }
      col.needsUpdate = true;
    }
    // Lakes are seen from below now.
    for (const w of world.waters || []) w.material.side = THREE.DoubleSide;

    // The hole's old always-on snowfall is replaced by real weather (so Christmas Land can be clear too).
    if (world.snow) { world.snow.removeFromParent(); world.snow.geometry.dispose(); world.snow.material.dispose(); world.snow = null; }

    this.parts = [];
    if (id === 'rain') this.rain = this.add(drift({ count: 2600, box: [90, 46, 90], lines: true, color: theme.night ? '#9fb4e6' : '#d6e8f7', opacity: 0.5 }));
    if (id === 'snow') this.snow = this.add(drift({ count: 2400, box: [100, 50, 100], color: '#ffffff', opacity: 0.92, size: 0.26, sway: 0.7 }));
    if (this.wx.s >= 6) this.gust = this.add(drift({ count: 150, box: [110, 26, 110], lines: true, color: '#ffffff', opacity: 0.3 }));

    // A blue wash over the whole view while the camera is under water.
    this.veil = document.createElement('div');
    this.veil.className = 'wx-veil';
    const canvas = document.getElementById('game');
    if (canvas && canvas.parentNode) canvas.parentNode.insertBefore(this.veil, canvas.nextSibling);
  }

  add(d) { this.parts.push(d); this.world.scene.add(d.obj); return d; }
  setViewport(h) { for (const d of this.parts) d.u.uScale.value = h * 0.9; }

  /** A splash when a cart or ball drops into a lake. */
  splash(p, power = 10) {
    this.fx.splash(p);
    if (power > 14) this.fx.burst(p, 26, 15, ['#ffffff', '#bfeaff'], 0.7, 1.1, -22, 2);
  }

  /** Bubbles streaming off a cart that is driving under water. Call every frame for each submerged cart. */
  bubbles(pos, dt, rate = 1) {
    this.acc += dt * 26 * rate;
    while (this.acc > 1) {
      this.acc -= 1;
      this.fx.emit(pos.x + (Math.random() - 0.5) * 1.4, pos.y + Math.random() * 0.8, pos.z + (Math.random() - 0.5) * 1.4,
        (Math.random() - 0.5) * 1.5, 1.5 + Math.random() * 2, (Math.random() - 0.5) * 1.5, Math.random() < 0.5 ? '#ffffff' : '#bfeaff', 0.22 + Math.random() * 0.25, 0.7 + Math.random() * 0.5, 2.5, 1.5);
    }
  }

  /** wind: { x, z, s } in m/s right now (the game's own gusting wind). */
  update(dt, camera, focus, wind) {
    this.time += dt;
    const { wx, course, world } = this;
    const cam = camera.position, scene = world.scene;
    const w01 = Math.min(1.4, wind.s / 12);

    // Under water?
    const camWater = waterLevel(course, cam.x, cam.z);
    const dip = camWater !== null ? camWater - cam.y : -1;
    const under = dip > 0 ? Math.min(1, dip / 0.35) : 0;
    this.under += (under - this.under) * Math.min(1, dt * 10);
    const u = this.under;
    scene.fog.color.copy(this.baseFog.color).lerp(WATER_FOG, u);
    scene.fog.near = this.baseFog.near + (0.5 - this.baseFog.near) * u;
    scene.fog.far = this.baseFog.far + (34 - this.baseFog.far) * u;
    this.veil.style.opacity = (u * 0.42).toFixed(3);

    // Particles.
    const show = u < 0.5;
    if (this.rain) {
      this.vel.set(wind.x * 1.3, -36, wind.z * 1.3);
      this.rain.move(dt, this.vel, cam, this.time);
      this.rain.u.uStreak.value.copy(this.vel).multiplyScalar(-0.045);
      this.rain.obj.visible = show;
      if (show) for (let i = 0; i < 5; i++) {
        const x = focus.x + (Math.random() - 0.5) * 50, z = focus.z + (Math.random() - 0.5) * 50;
        if (!course.maskAt(x, z)) continue;
        const lvl = waterLevel(course, x, z), wet = lvl !== null, y = wet ? lvl : course.heightAt(x, z);
        this.fx.emit(x, y + 0.1, z, 0, 1.6, 0, wet ? '#ffffff' : '#dcecf8', 0.26, 0.2, -6, 0);
      }
    }
    if (this.snow) {
      this.vel.set(wind.x * 0.9, -4.6, wind.z * 0.9);
      this.snow.move(dt, this.vel, cam, this.time);
      this.snow.obj.visible = show;
    }
    if (this.gust) {
      this.vel.set(wind.x * 2.4, 0, wind.z * 2.4);
      this.gust.move(dt, this.vel, cam, this.time);
      this.gust.u.uStreak.value.set(-wx.dx * (2 + w01 * 4), 0, -wx.dz * (2 + w01 * 4));
      this.gust.u.uOpacity.value = 0.1 + 0.22 * Math.min(1, w01);
      this.gust.obj.visible = show;
      // Leaves (or flurries) torn along by the gusts.
      if (show && Math.random() < dt * 14 * w01) {
        const x = focus.x - wx.dx * 30 + (Math.random() - 0.5) * 50, z = focus.z - wx.dz * 30 + (Math.random() - 0.5) * 50;
        const y = (course.maskAt(x, z) ? course.heightAt(x, z) : focus.y) + 0.5 + Math.random() * 6;
        const leaf = world.theme.snow ? '#ffffff' : ['#8fd15a', '#d9c85a', '#e39a3c'][Math.floor(Math.random() * 3)];
        this.fx.emit(x, y, z, wind.x * 1.6, (Math.random() - 0.3) * 2, wind.z * 1.6, leaf, 0.3, 2.2, -1.2, 0);
      }
    }

    // The flag flies downwind and snaps harder in a gust.
    if (wx.s > 0 && world.hole) world.hole.userData.flag.rotation.y = Math.atan2(-wx.dz, wx.dx) + Math.sin(this.time * (3 + w01 * 7)) * (0.12 + 0.22 * w01);

    // Lightning and thunder in the rain.
    if (this.rain && this.hemi) {
      this.nextBolt -= dt;
      if (this.nextBolt <= 0) {
        this.nextBolt = 11 + Math.random() * 18;
        const near = Math.random();
        this.flash = 0.45;
        sound.play('thunder', { intensity: 0.35 + near * 0.6, delay: 0.4 + (1 - near) * 2.2 });
      }
      let f = 0;
      if (this.flash > 0) { this.flash -= dt; f = this.flash > 0.36 || (this.flash > 0.2 && this.flash < 0.28) ? 1 : 0; }
      this.hemi.intensity = this.hemiBase * (1 + f * 1.6 * (1 - u));
    }

    sound.weather(wx.id, { wind: Math.min(1, wind.s / 13), underwater: u });
  }

  /** How deep a cart is in a lake, 0..1 (for bubbles and the engine sound). */
  cartDepth(pos) { return cartSub(this.course, pos); }

  dispose() {
    this.veil.remove();
    for (const d of this.parts) { d.obj.removeFromParent(); d.obj.geometry.dispose(); d.obj.material.dispose(); }
    this.parts.length = 0;
  }
}
