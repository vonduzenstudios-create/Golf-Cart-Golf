// Builds everything you can see of a course: terrain, props, sky, water, the hole, lights and weather.
import * as THREE from 'three';
import { SURF, BALL } from '../../shared/constants.js';
import { terrainFor } from '../../shared/sim.js';
import { pathDist } from '../../shared/math.js';
import { toonMat, vcolMat, paint, merge, mat4 } from './toon.js';
import { trackSun } from '../gfx/cel.js';
import { buildProps } from './props.js';
import { lampSpots } from '../../shared/lighting.js';
import { buildSpace } from './space.js';

// Per-course scenery modules (src/game/decor/<name>.js), picked by course.decor. Each default-exports
// build(course, theme) -> { group, update?(time, tick) }.
const DECOR = import.meta.glob('./decor/*.js', { eager: true });

const THEMES = {
  green: {
    sky: ['#3d8fe0', '#bfe6ff', '#e9f7d8'], fog: ['#cfeaf5', 160, 620], sun: '#fff4d6', sunDir: [0.5, 0.85, 0.3], hemi: ['#dff3ff', '#6f9a55', 1.05], sunI: 2.1,
    cliff: '#a98c63', clouds: { n: 16, y: [70, 120], color: '#ffffff' },
    surf: { [SURF.ROUGH]: '#4f9f43', [SURF.FAIRWAY]: '#6ec24f', [SURF.GREEN]: '#93dd62', [SURF.SAND]: '#f1dd9c', [SURF.TEE]: '#86d45b', [SURF.ROCK]: '#9a9aa2' },
    flag: '#ff4b3e',
  },
  sky: {
    sky: ['#2f7fe6', '#9fd6ff', '#ffe9c9'], fog: ['#c9e6ff', 200, 760], sun: '#fff1cc', sunDir: [-0.45, 0.8, 0.35], hemi: ['#e6f4ff', '#8fb6d9', 1.15], sunI: 2.0,
    cliff: '#8b6f55', clouds: { n: 40, y: [-80, 20], color: '#ffffff' },
    surf: { [SURF.ROUGH]: '#57a94a', [SURF.FAIRWAY]: '#78cc55', [SURF.GREEN]: '#9ee36b', [SURF.TEE]: '#8cd860', [SURF.ROCK]: '#a39077', [SURF.BRIDGE]: '#b98a55' },
    flag: '#ff9f1c',
  },
  // Hickory Hollow (parkland course): morning, an autumn hole and a sunset finish.
  parkland: {
    sky: ['#3a8ae0', '#c4e8ff', '#eef8dc'], fog: ['#d3ecf3', 190, 700], sun: '#fff4d6', sunDir: [0.45, 0.82, 0.36], hemi: ['#e2f4ff', '#6c9a52', 1.05], sunI: 2.1,
    cliff: '#9c8461', clouds: { n: 18, y: [80, 130], color: '#ffffff' },
    surf: { [SURF.ROUGH]: '#4b9a40', [SURF.FAIRWAY]: '#70c651', [SURF.GREEN]: '#98e166', [SURF.SAND]: '#f2e0a4', [SURF.TEE]: '#86d45b', [SURF.ROCK]: '#5f7f74', [SURF.PATH]: '#b9b2a2' },
    flag: '#ff4b3e',
  },
  autumn: {
    sky: ['#4a86d4', '#d8e6f0', '#f6e6c8'], fog: ['#e6dccb', 170, 640], sun: '#ffe8c2', sunDir: [0.55, 0.7, 0.3], hemi: ['#fff1dc', '#8a7a48', 1.05], sunI: 2.0,
    cliff: '#9a7a55', clouds: { n: 14, y: [80, 130], color: '#fffaf0' },
    surf: { [SURF.ROUGH]: '#6f9a3e', [SURF.FAIRWAY]: '#86c052', [SURF.GREEN]: '#a2dc69', [SURF.SAND]: '#f0dca0', [SURF.TEE]: '#92cf5c', [SURF.ROCK]: '#6a7a6c', [SURF.PATH]: '#bfb39c' },
    flag: '#ffb020',
  },
  dusk: {
    sky: ['#3b4f9a', '#f2a66b', '#ffd59a'], fog: ['#e9b58a', 170, 640], sun: '#ffc78a', sunDir: [-0.6, 0.38, 0.7], hemi: ['#ffd8b4', '#5a6e4a', 1.0], sunI: 2.2,
    cliff: '#9a7058', clouds: { n: 20, y: [70, 120], color: '#ffd3b0' },
    surf: { [SURF.ROUGH]: '#4f9440', [SURF.FAIRWAY]: '#78bf52', [SURF.GREEN]: '#9fdb68', [SURF.SAND]: '#f4d79c', [SURF.TEE]: '#8ccd5b', [SURF.ROCK]: '#5b7268', [SURF.PATH]: '#c4ad96' },
    flag: '#ff4b3e',
  },
  // Windmill Wharf: a sunny seaside putt-putt pier. Carpet greens, a red tee mat, boardwalk edges.
  putt: {
    sky: ['#2f86e8', '#aee0ff', '#fff1d6'], fog: ['#cfe9f7', 220, 820], sun: '#fff3d8', sunDir: [0.4, 0.85, -0.35], hemi: ['#e8f6ff', '#6fb0c8', 1.1], sunI: 2.1,
    cliff: '#8a6238', clouds: { n: 18, y: [70, 120], color: '#ffffff' },
    surf: { [SURF.ROUGH]: '#4f9f43', [SURF.FAIRWAY]: '#2fae58', [SURF.GREEN]: '#46c768', [SURF.TEE]: '#d9493a', [SURF.PATH]: '#b08250', [SURF.SAND]: '#f1dd9c' },
    flag: '#ffd23f', sea: true,
  },
  // Pirate Cove (mini golf): tropical afternoon, turquoise water, sandy beaches and jungle rough.
  pirate: {
    sky: ['#2c8fe8', '#a6e4ff', '#fff1d0'], fog: ['#cdeef6', 170, 640], sun: '#fff0cc', sunDir: [0.4, 0.8, 0.45], hemi: ['#e8f8ff', '#7aa35a', 1.1], sunI: 2.15,
    cliff: '#9a8466', clouds: { n: 14, y: [80, 130], color: '#ffffff' },
    surf: { [SURF.ROUGH]: '#4fa84a', [SURF.FAIRWAY]: '#3ccf6a', [SURF.GREEN]: '#5fe08a', [SURF.SAND]: '#f6e2a8', [SURF.TEE]: '#4ad57a', [SURF.ROCK]: '#d9c79a', [SURF.PATH]: '#e8d6a6' },
    flag: '#1d1d22',
  },
  christmas: {
    sky: ['#0b1433', '#2b3f7a', '#6d6aa8'], fog: ['#3b4a85', 110, 520], sun: '#cfdcff', sunDir: [-0.35, 0.8, -0.45], hemi: ['#b9c8ff', '#5a6a9a', 1.25], sunI: 1.5,
    cliff: '#8fa2c4', clouds: { n: 0 }, night: true, snow: true,
    surf: { [SURF.SNOW]: '#f2f7ff', [SURF.DEEPSNOW]: '#d5e2f5', [SURF.GREEN]: '#b9f0d0', [SURF.TEE]: '#e3f4ff', [SURF.ICE]: '#9fd8f2', [SURF.SAND]: '#d5e2f5' },
    flag: '#e53935',
  },
  // Haunted Manor (mini golf): a misty purple night, a big moon, purple carpet and a green felt green.
  haunted: {
    sky: ['#0d0820', '#3a2460', '#7a4a7a'], fog: ['#3b2d58', 55, 330], sun: '#c9b8ff', sunDir: [-0.4, 0.75, 0.5], hemi: ['#9c8ad8', '#3a3050', 1.2], sunI: 1.3,
    cliff: '#5a5066', clouds: { n: 14, y: [50, 90], color: '#4a3c6e' }, night: true,
    surf: { [SURF.ROUGH]: '#4f5a3c', [SURF.FAIRWAY]: '#6b4ea0', [SURF.GREEN]: '#4fae5a', [SURF.TEE]: '#8a64c0', [SURF.PATH]: '#3d3550', [SURF.BRIDGE]: '#86624a', [SURF.ROCK]: '#6a6478' },
    flag: '#ff8a1c',
  },
  // Neon Nebula (mini golf in space): always night, an indigo carpet under a starfield.
  space: {
    sky: ['#04010e', '#140a33', '#2b0f52'], fog: ['#160a36', 280, 1000], sun: '#d8c8ff', sunDir: [0.4, 0.8, -0.3], hemi: ['#a493ff', '#3a1f6e', 1.25], sunI: 1.7,
    cliff: '#3b2c66', clouds: { n: 0 }, night: true,
    surf: { [SURF.GREEN]: '#3a2c8f', [SURF.TEE]: '#4b3aa8', [SURF.PATH]: '#1c1446', [SURF.ROCK]: '#5a4a8c' },
    flag: '#ff3df2',
  },
};

// Night over any hole: a moonlit sky with stars, a dimmer sun and darker turf. Christmas Land is already a night
// hole, so it keeps its own look.
const NIGHT_MOON = { sky: ['#050a1c', '#14224d', '#263a6e'], fog: ['#1b2650', 150, 560], sun: '#b7c8ff', sunI: 0.5, hemi: ['#5d70b8', '#1c2440', 0.85], clouds: '#38447a', ink: '#1a2448' };
function nightOf(base) {
  if (base.night) return base;
  const dark = (c, k = 0.7) => '#' + new THREE.Color(c).lerp(new THREE.Color(NIGHT_MOON.ink), 0.42).multiplyScalar(k).getHexString();
  const surf = {};
  for (const [k, c] of Object.entries(base.surf)) surf[k] = dark(c);
  return {
    ...base, night: true, sky: NIGHT_MOON.sky, fog: NIGHT_MOON.fog, sun: NIGHT_MOON.sun, sunI: base.sunI * NIGHT_MOON.sunI,
    hemi: [NIGHT_MOON.hemi[0], NIGHT_MOON.hemi[1], base.hemi[2] * NIGHT_MOON.hemi[2]], cliff: dark(base.cliff, 0.8),
    tint: base.tint && ((x, z, s) => { const c = base.tint(x, z, s); return c && dark(c); }),
    clouds: { ...base.clouds, color: NIGHT_MOON.clouds }, surf,
  };
}

// A lamp post for the cart path: a dark pole with a warm lantern on top.
function lampPost() {
  return merge([
    paint(new THREE.CylinderGeometry(0.14, 0.2, 5.6, 6), '#2b2f3a', mat4(0, 2.8, 0)),
    paint(new THREE.BoxGeometry(0.8, 0.9, 0.8), '#fff3b0', mat4(0, 6.0, 0)),
    paint(new THREE.ConeGeometry(0.75, 0.5, 4), '#2b2f3a', mat4(0, 6.7, 0, 0, Math.PI / 4, 0)),
  ]);
}

function hash(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function buildTerrainMesh(course, theme) {
  const { positions, indices } = terrainFor(course);
  const n = indices.length;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const c = new THREE.Color(), cliff = new THREE.Color(theme.cliff);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), nrm = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) {
    const ia = indices[i] * 3, ib = indices[i + 1] * 3, ic = indices[i + 2] * 3;
    a.fromArray(positions, ia); b.fromArray(positions, ib); d.fromArray(positions, ic);
    a.toArray(pos, i * 3); b.toArray(pos, i * 3 + 3); d.toArray(pos, i * 3 + 6);
    const cx = (a.x + b.x + d.x) / 3, cz = (a.z + b.z + d.z) / 3;
    nrm.subVectors(b, a).cross(d.clone().sub(a)).normalize();
    const s = course.surfaceAt(cx, cz);
    // A course can colour its own ground pattern (floorboards, tiles, a checked blanket) with `look.tint`.
    const own = theme.tint?.(cx, cz, s);
    c.set(own || theme.surf[s] || '#888888');
    let k = 0.96 + hash(Math.floor(cx / 2.5), Math.floor(cz / 2.5)) * 0.08;
    if (own) k = 0.98 + (k - 0.96) * 0.5;
    else if (s === SURF.FAIRWAY || s === SURF.SNOW) k *= Math.floor(pathDist(cx, cz, course.path).along / 9) % 2 ? 1.0 : 0.93;
    else if (s === SURF.GREEN || s === SURF.TEE) k *= (Math.floor(cx / 5) + Math.floor(cz / 5)) % 2 ? 1.0 : 0.95;
    c.multiplyScalar(k);
    if (nrm.y < 0.8 && s !== SURF.SAND && s !== SURF.ICE) c.lerp(cliff, THREE.MathUtils.smoothstep(0.8 - nrm.y, 0, 0.22));
    for (let v = 0; v < 3; v++) c.toArray(col, (i + v) * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, vcolMat());
  mesh.receiveShadow = true;
  return mesh;
}

function buildSky(theme) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(theme.sky[0]) }, mid: { value: new THREE.Color(theme.sky[1]) }, low: { value: new THREE.Color(theme.sky[2]) }, sunDir: { value: new THREE.Vector3(...theme.sunDir).normalize() }, sunCol: { value: new THREE.Color(theme.sun) }, night: { value: theme.night ? 1 : 0 }, aurora: { value: theme.aurora === false ? 0 : 1 } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec3 vDir; uniform vec3 top, mid, low, sunDir, sunCol; uniform float night, aurora;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        vec3 d = normalize(vDir);
        float t = d.y;
        vec3 c = mix(low, mid, smoothstep(-0.25, 0.12, t));
        c = mix(c, top, smoothstep(0.1, 0.75, t));
        float s = dot(d, sunDir);
        c = mix(c, sunCol, smoothstep(0.9965, 0.9972, s));
        c += sunCol * 0.18 * smoothstep(0.93, 1.0, s);
        if (night > 0.5) {
          vec2 cell = d.xz / max(0.15, d.y + 0.4) * 60.0;
          // One small round star per grid cell, a few cells in ten, fading in above the horizon.
          float star = step(0.9, h21(floor(cell))) * (1.0 - smoothstep(0.08, 0.2, length(fract(cell) - 0.5)));
          float st = star * smoothstep(0.02, 0.3, t);
          c += vec3(st);
          float au = sin(d.x * 6.0 + sin(d.z * 4.0) * 2.0) * 0.5 + 0.5;
          c += vec3(0.1, 0.55, 0.4) * au * smoothstep(0.12, 0.3, t) * smoothstep(0.62, 0.34, t) * 0.5 * aurora;
        }
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1500, 24, 16), mat);
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  return mesh;
}

function buildClouds(theme, course, rng) {
  const group = new THREE.Group();
  if (!theme.clouds.n) return group;
  const parts = [];
  for (let i = 0; i < 5; i++) parts.push(paint(new THREE.IcosahedronGeometry(1, 0), '#ffffff', mat4((i - 2) * 1.05, Math.sin(i * 2.3) * 0.25, Math.cos(i * 1.7) * 0.5, i, i * 2, 0, 1 + Math.sin(i * 1.9) * 0.3, 0.7, 1)));
  const geo = merge(parts);
  const mat = new THREE.MeshBasicMaterial({ color: theme.clouds.color, fog: false });
  const mesh = new THREE.InstancedMesh(geo, mat, theme.clouds.n);
  const B = course.bounds, m = new THREE.Matrix4();
  for (let i = 0; i < theme.clouds.n; i++) {
    const x = B.minX - 320 + rng() * (B.maxX - B.minX + 640), z = B.minZ - 320 + rng() * (B.maxZ - B.minZ + 640);
    const y = theme.clouds.y[0] + rng() * (theme.clouds.y[1] - theme.clouds.y[0]);
    const s = 9 + rng() * 16;
    m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rng() * 6, 0)), new THREE.Vector3(s, s * 0.55, s));
    mesh.setMatrixAt(i, m);
  }
  mesh.frustumCulled = false;
  group.add(mesh);
  return group;
}

function buildMountains(theme, course) {
  const parts = [];
  const B = course.bounds, cx = (B.minX + B.maxX) / 2, cz = (B.minZ + B.maxZ) / 2;
  const base = new THREE.Color(theme.cliff).lerp(new THREE.Color(theme.fog[0]), 0.55);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + hash(i, 1), r = 430 + hash(i, 2) * 160, h = 90 + hash(i, 3) * 130;
    const col = '#' + base.clone().multiplyScalar(0.9 + hash(i, 4) * 0.2).getHexString();
    parts.push(paint(new THREE.ConeGeometry(120 + hash(i, 5) * 80, h, 5), col, mat4(cx + Math.cos(a) * r, h / 2 - 22, cz + Math.sin(a) * r, 0, hash(i, 6) * 6, 0)));
    if (theme.night || h > 170) parts.push(paint(new THREE.ConeGeometry(40, h * 0.3, 5), '#f4f9ff', mat4(cx + Math.cos(a) * r, h * 0.85 - 22, cz + Math.sin(a) * r, 0, hash(i, 6) * 6, 0, 1.0 + hash(i, 5) * 0.66, 1, 1.0 + hash(i, 5) * 0.66)));
  }
  parts.push(paint(new THREE.CylinderGeometry(900, 900, 4, 24), '#' + base.getHexString(), mat4(cx, -26, cz)));
  const mesh = new THREE.Mesh(merge(parts), vcolMat());
  return mesh;
}

function buildIslandUndersides(course, theme) {
  const parts = [];
  const rockA = new THREE.Color(theme.cliff), rockB = rockA.clone().multiplyScalar(0.72);
  course.islands.forEach((I, n) => {
    const seg = 26;
    const rings = [];
    const edge = [];
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * Math.PI * 2;
      let lo = 0.4, hi = 1.5;
      for (let it = 0; it < 12; it++) {
        const mid = (lo + hi) / 2, x = I.x + Math.cos(a) * I.rx * mid, z = I.z + Math.sin(a) * I.rz * mid;
        if (course.islandE(I, x, z) < course.edgeLimit(x, z)) lo = mid; else hi = mid;
      }
      const x = I.x + Math.cos(a) * I.rx * hi, z = I.z + Math.sin(a) * I.rz * hi;
      edge.push(new THREE.Vector3(x, course.heightAt(x, z) + 0.05, z));
    }
    const depth = 16 + Math.min(I.rx, I.rz) * 0.9;
    rings.push(edge);
    rings.push(edge.map((p, k) => new THREE.Vector3(I.x + (p.x - I.x) * 1.02, p.y - 2.2, I.z + (p.z - I.z) * 1.02)));
    rings.push(edge.map((p, k) => new THREE.Vector3(I.x + (p.x - I.x) * (0.72 + hash(k, n) * 0.12), I.y - depth * 0.38 - hash(k, n + 9) * 3, I.z + (p.z - I.z) * (0.72 + hash(k, n) * 0.12))));
    rings.push(edge.map((p, k) => new THREE.Vector3(I.x + (p.x - I.x) * (0.34 + hash(k, n + 3) * 0.12), I.y - depth * 0.75 - hash(k, n + 5) * 4, I.z + (p.z - I.z) * (0.34 + hash(k, n + 3) * 0.12))));
    const apex = new THREE.Vector3(I.x, I.y - depth * 1.15, I.z);
    const verts = [], cols = [];
    const tri = (p, q, r, c) => { verts.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z); for (let i = 0; i < 3; i++) cols.push(c.r, c.g, c.b); };
    for (let r = 0; r < rings.length - 1; r++) for (let k = 0; k < seg; k++) {
      const k2 = (k + 1) % seg;
      const c = (r === 0 ? new THREE.Color(theme.surf[SURF.ROCK]) : rockA.clone().lerp(rockB, r / 3)).multiplyScalar(0.92 + hash(k, r + n) * 0.16);
      tri(rings[r][k], rings[r][k2], rings[r + 1][k], c);
      tri(rings[r][k2], rings[r + 1][k2], rings[r + 1][k], c);
    }
    for (let k = 0; k < seg; k++) tri(rings[3][k], rings[3][(k + 1) % seg], apex, rockB.clone().multiplyScalar(0.9 + hash(k, n) * 0.15));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    parts.push(g);
  });
  const mesh = new THREE.Mesh(merge(parts), vcolMat({ side: THREE.DoubleSide }));
  return mesh;
}

function buildDecks(course) {
  const group = new THREE.Group();
  const mat = vcolMat();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  for (const kind of ['deck', 'rail', 'bumper']) {
    const list = course.decks.filter((d) => d.kind === kind);
    if (!list.length) continue;
    let geo;
    if (kind === 'deck') {
      const parts = [];
      for (let i = 0; i < 5; i++) parts.push(paint(new THREE.BoxGeometry(2, 2, 0.38), i % 2 ? '#c2925a' : '#b08250', mat4(0, 0, -0.8 + i * 0.4)));
      parts.push(paint(new THREE.BoxGeometry(0.24, 2.6, 2), '#8a6238', mat4(-0.93, -0.5, 0)), paint(new THREE.BoxGeometry(0.24, 2.6, 2), '#8a6238', mat4(0.93, -0.5, 0)));
      geo = merge(parts);
    } else if (kind === 'bumper') {
      // Mini golf bumper: a painted wooden board with a cap rail, in a unit box scaled to the collider.
      geo = merge([
        paint(new THREE.BoxGeometry(1.6, 2, 2), '#c0392b', mat4(0, 0, 0)), paint(new THREE.BoxGeometry(2, 0.3, 2.04), '#f4ead2', mat4(0, 0.95, 0)),
        paint(new THREE.BoxGeometry(1.7, 0.18, 2.02), '#f4ead2', mat4(0, -0.2, 0)),
      ]);
    } else {
      geo = merge([
        paint(new THREE.BoxGeometry(1.2, 0.3, 2), '#d9b27a', mat4(0, 0.82, 0)), paint(new THREE.BoxGeometry(0.8, 0.22, 2), '#c2925a', mat4(0, 0.1, 0)),
        paint(new THREE.BoxGeometry(1.4, 2.3, 0.14), '#8a6238', mat4(0, -0.15, 0)),
      ]);
    }
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((d, i) => {
      q.setFromEuler(e.set(d.pitch, d.yaw, 0));
      m.compose(new THREE.Vector3(d.x, d.y, d.z), q, new THREE.Vector3(d.hx, d.hy, d.hz));
      mesh.setMatrixAt(i, m);
    });
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  // Any other deck with a colour is a plain painted box (Haunted Manor's bumper walls); without one it is an invisible collider.
  const byColor = new Map();
  for (const d of course.decks) if (d.color && !['deck', 'rail', 'bumper'].includes(d.kind)) (byColor.get(d.color) || byColor.set(d.color, []).get(d.color)).push(d);
  for (const [color, list] of byColor) {
    const geo = merge([paint(new THREE.BoxGeometry(2, 2, 2), color), paint(new THREE.BoxGeometry(2.3, 0.3, 2.04), new THREE.Color(color).multiplyScalar(1.35), mat4(0, 1.0, 0))]);
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((d, i) => {
      q.setFromEuler(e.set(d.pitch, d.yaw, 0));
      m.compose(new THREE.Vector3(d.x, d.y, d.z), q, new THREE.Vector3(d.hx, d.hy, d.hz));
      mesh.setMatrixAt(i, m);
    });
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  return group;
}

function buildHole(course, theme) {
  const g = new THREE.Group();
  const h = course.hole;
  g.position.set(h.x, h.y, h.z);
  const cup = new THREE.Mesh(new THREE.CircleGeometry(BALL.cupRadius, 28), new THREE.MeshBasicMaterial({ color: 0x0c0f14, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  cup.rotation.x = -Math.PI / 2; cup.position.y = 0.06 + (course.cupLift || 0);
  const rim = new THREE.Mesh(new THREE.RingGeometry(BALL.cupRadius, BALL.cupRadius + 0.28, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  rim.rotation.x = -Math.PI / 2; rim.position.y = 0.07 + (course.cupLift || 0);
  const poleParts = [];
  if (theme.night) for (let i = 0; i < 14; i++) poleParts.push(paint(new THREE.CylinderGeometry(0.14, 0.14, 1, 6), i % 2 ? '#e53935' : '#ffffff', mat4(0, 0.5 + i, 0)));
  else poleParts.push(paint(new THREE.CylinderGeometry(0.12, 0.12, 14, 6), '#f4f4f4', mat4(0, 7, 0)));
  poleParts.push(paint(new THREE.IcosahedronGeometry(0.3, 0), '#ffd54f', mat4(0, 14.2, 0)));
  const pole = new THREE.Mesh(merge(poleParts), vcolMat());
  pole.castShadow = true;
  const flagGeo = new THREE.BufferGeometry();
  flagGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 13.9, 0, 0, 11.1, 0, 4.4, 12.5, 0], 3));
  flagGeo.computeVertexNormals();
  const flag = new THREE.Mesh(flagGeo, new THREE.MeshBasicMaterial({ color: theme.flag, side: THREE.DoubleSide }));
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.4, 120, 12, 1, true), new THREE.MeshBasicMaterial({ color: theme.night ? 0xfff1a8 : 0xffffff, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }));
  beam.position.y = 60;
  g.add(cup, rim, pole, flag, beam);
  g.userData = { flag, beam };
  return g;
}

function buildTee(course) {
  const t = course.tee, parts = [];
  for (const sx of [-12, 12]) parts.push(paint(new THREE.IcosahedronGeometry(0.55, 0), sx < 0 ? '#ff4b3e' : '#3fa7ff', mat4(t.x + sx, course.heightAt(t.x + sx, t.z) + 0.4, t.z)));
  return new THREE.Mesh(merge(parts), vcolMat());
}

/** A flat sheet of water following a lake or creek outline. It runs a little under the banks so the
 *  shoreline is wherever the terrain meets it. */
function buildWaterSurface(course, body) {
  const B = body.box, s = 2;
  const verts = [];
  for (let x = B.minX; x < B.maxX; x += s) for (let z = B.minZ; z < B.maxZ; z += s) {
    const c = [[x, z], [x + s, z], [x, z + s], [x + s, z + s]];
    if (!c.some(([cx, cz]) => body.dist(cx, cz) < 2.5)) continue;
    if (!c.every(([cx, cz]) => course.maskAt(cx, cz))) continue;
    verts.push(x, 0, z, x, 0, z + s, x + s, 0, z, x + s, 0, z, x, 0, z + s, x + s, 0, z + s);
  }
  if (!verts.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  g.computeVertexNormals();
  const w = new THREE.Mesh(g, new THREE.MeshToonMaterial({ color: 0x3aaee4, transparent: true, opacity: 0.8 }));
  w.position.y = body.level;
  w.userData.level = body.level;
  return w;
}

export class CourseView {
  constructor(course, renderer, night = false) {
    this.course = course;
    const base = course.look || THEMES[course.theme];
    const theme = (this.theme = night ? nightOf(base) : base);
    this.night = theme.night;
    const scene = (this.scene = new THREE.Scene());
    let seed = 1234;
    const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    scene.fog = new THREE.Fog(theme.fog[0], theme.fog[1], theme.fog[2]);
    scene.background = new THREE.Color(theme.sky[1]);

    scene.add(buildSky(theme));
    this.terrain = buildTerrainMesh(course, theme);
    scene.add(this.terrain);
    scene.add(buildProps(course));
    this.clouds = buildClouds(theme, course, rng);
    scene.add(this.clouds);
    if (course.islands) scene.add(buildIslandUndersides(course, theme)); else if (!theme.sea) scene.add(buildMountains(theme, course));
    const decor = course.decor && DECOR[`./decor/${course.decor}.js`];
    if (decor) { this.decor = decor.default(course, theme); scene.add(this.decor.group); }
    if (course.decks.length) scene.add(buildDecks(course));
    if (course.theme === 'space') { this.space = buildSpace(course); scene.add(this.space.group); }
    this.hole = buildHole(course, theme);
    scene.add(this.hole);
    scene.add(buildTee(course));

    this.waters = [];
    for (const p of course.ponds) {
      const w = new THREE.Mesh(new THREE.CircleGeometry(p.r + 8, 26), new THREE.MeshToonMaterial({ color: 0x3fb3e8, transparent: true, opacity: 0.82 }));
      w.rotation.x = -Math.PI / 2; w.position.set(p.x, course.waterY, p.z);
      w.userData.level = course.waterY;
      scene.add(w); this.waters.push(w);
    }
    for (const body of course.waters || []) {
      const w = buildWaterSurface(course, body);
      if (w) { scene.add(w); this.waters.push(w); }
    }
    for (const p of course.lakes) {
      const w = new THREE.Mesh(new THREE.RingGeometry(p.r - 0.6, p.r + 0.9, 30), new THREE.MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      w.rotation.x = -Math.PI / 2; w.position.set(p.x, course.heightAt(p.x, p.z) + 0.05, p.z);
      scene.add(w);
    }

    const hemi = new THREE.HemisphereLight(theme.hemi[0], theme.hemi[1], theme.hemi[2]);
    scene.add(hemi);
    const sun = (this.sun = new THREE.DirectionalLight(theme.sun, theme.sunI));
    this.sunDir = new THREE.Vector3(...theme.sunDir).normalize();
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera;
    sc.left = -70; sc.right = 70; sc.top = 70; sc.bottom = -70; sc.near = 1; sc.far = 400;
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.6;
    this.untrackSun = trackSun(sun); // shadow softness and strength from the cel-shading settings
    scene.add(sun, sun.target);

    if (theme.night) {
      // Warm pools of light under the lamps.
      for (const p of course.props.filter((q) => q.kind === 'lamp')) {
        const l = new THREE.PointLight(0xffd27a, 60, 34, 1.6);
        l.position.set(p.x, p.y + 6, p.z);
        scene.add(l);
      }
      // Jack-o'-lanterns in play glow orange; the haunted manor is lit from inside.
      for (const p of course.props.filter((q) => q.kind === 'pumpkin' && (q.s || 1) >= 0.9).slice(0, 4)) {
        const l = new THREE.PointLight(0xff8a2a, 40, 22, 1.6);
        l.position.set(p.x, p.y + 2.4 * p.s, p.z + 3.5 * p.s);
        scene.add(l);
      }
      for (const p of course.props.filter((q) => q.kind === 'manor')) for (const dz of [-12, 12]) {
        const l = new THREE.PointLight(0xffc26a, 55, 30, 1.6);
        l.position.set(p.x, p.y + 6, p.z + dz);
        scene.add(l);
      }
    }
    if (night && !base.night) {
      // Night on a daytime hole: lamp posts along the cart path. Only the first few get a real light, to keep shading cheap.
      const spots = lampSpots(course);
      if (spots.length) {
        const parts = spots.map((s) => lampPost().applyMatrix4(new THREE.Matrix4().makeTranslation(s.x, s.y, s.z)));
        scene.add(new THREE.Mesh(merge(parts), vcolMat()));
        spots.slice(0, 4).forEach((s) => {
          const l = new THREE.PointLight(0xffd27a, 45, 36, 1.6);
          l.position.set(s.x, s.y + 6.2, s.z);
          scene.add(l);
        });
      }
    }
    if (theme.snow) {
      const N = 1400, pos = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) { pos[i * 3] = (rng() - 0.5) * 120; pos[i * 3 + 1] = rng() * 60; pos[i * 3 + 2] = (rng() - 0.5) * 120; }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      this.snow = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.24, transparent: true, opacity: 0.9, depthWrite: false, fog: false }));
      this.snow.frustumCulled = false;
      scene.add(this.snow);
    }
    this.time = 0;
    void renderer;
  }

  /** Per-frame ambience. `focus` is where the camera is looking; shadows and snow follow it. */
  update(dt, focus, camera, tick) {
    this.time += dt;
    this.decor?.update?.(this.time, tick);
    this.sun.target.position.copy(focus);
    this.sun.position.copy(focus).addScaledVector(this.sunDir, 160);
    this.hole.userData.flag.rotation.y = Math.sin(this.time * 2.2) * 0.25;
    // The beam over the flag is the hole's beacon: stronger at night.
    this.hole.userData.beam.material.opacity = (this.night ? 0.3 : 0.13) + Math.sin(this.time * 2) * 0.04;
    this.clouds.position.x = Math.sin(this.time * 0.01) * 60;
    this.space?.update(dt);
    for (const w of this.waters) w.position.y = w.userData.level + Math.sin(this.time * 1.3) * 0.06;
    if (this.snow) {
      const p = this.snow.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let y = p.getY(i) - dt * (5 + (i % 5));
        if (y < 0) y += 60;
        p.setY(i, y);
        p.setX(i, p.getX(i) + Math.sin(this.time + i) * dt * 0.8);
      }
      p.needsUpdate = true;
      this.snow.position.set(camera.position.x, camera.position.y - 25, camera.position.z);
    }
  }

  dispose() {
    this.untrackSun?.();
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
    });
  }
}
void toonMat;
