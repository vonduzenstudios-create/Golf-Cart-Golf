// The look of space holes (Neon Nebula): glowing rails and bumpers, pulsing jump pads with a dotted preview of
// their arc, a starfield, a ringed planet and drifting asteroids. Physics lives in the course file and shared/pads.js.
import * as THREE from 'three';
import { GRAVITY, BALL } from '../../shared/constants.js';
import { toonMat, vcolMat, paint, merge, mat4 } from './toon.js';

export const NEON = ['#29f3ff', '#ff3df2', '#9dff3a'];
const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, blending: opacity < 1 ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false });

function hash(i, k) { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }

// Instanced boxes scaled by each deck's half extents: a dark core, a bright strip on top and a soft additive halo.
export function neonBoxes(list, colorOf) {
  const group = new THREE.Group();
  if (!list.length) return group;
  const layers = [
    { geo: new THREE.BoxGeometry(2, 2, 2), mat: toonMat('#1b1336'), tint: false },
    { geo: new THREE.BoxGeometry(2.25, 0.32, 2.02).translate(0, 0.92, 0), mat: glow('#ffffff'), tint: true },
    { geo: new THREE.BoxGeometry(3.6, 1.1, 2.3).translate(0, 0.8, 0), mat: glow('#ffffff', 0.22), tint: true },
  ];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), col = new THREE.Color();
  for (const L of layers) {
    const mesh = new THREE.InstancedMesh(L.geo, L.mat, list.length);
    list.forEach((d, i) => {
      q.setFromEuler(e.set(d.pitch || 0, d.yaw || 0, 0));
      m.compose(new THREE.Vector3(d.x, d.y, d.z), q, new THREE.Vector3(d.hx, d.hy, d.hz));
      mesh.setMatrixAt(i, m);
      if (L.tint) mesh.setColorAt(i, col.set(colorOf(d)));
    });
    mesh.frustumCulled = false;
    if (!L.tint) mesh.castShadow = mesh.receiveShadow = true;
    if (L.geo.parameters.height > 1 && L.tint) mesh.renderOrder = 2;
    group.add(mesh);
  }
  return group;
}

// A jump pad: a glowing ring, chevrons pointing where it throws you, a light column and the arc it will fly.
function buildPad(course, pad, color) {
  const g = new THREE.Group();
  g.position.set(pad.x, pad.y + 0.06, pad.z);
  const dir = Math.atan2(pad.to.x - pad.x, pad.to.z - pad.z);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(pad.r, 36), new THREE.MeshBasicMaterial({ color: '#130b2e', polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  disc.rotation.x = -Math.PI / 2;
  const ring = new THREE.Mesh(new THREE.RingGeometry(pad.r - 0.7, pad.r, 40), glow(color));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02;
  const inner = new THREE.Mesh(new THREE.RingGeometry(pad.r * 0.45, pad.r * 0.55, 32), glow(color, 0.6));
  inner.rotation.x = -Math.PI / 2; inner.position.y = 0.03;
  const chevrons = new THREE.Group();
  chevrons.rotation.y = dir;
  const chev = new THREE.Shape();
  chev.moveTo(-1.4, 0); chev.lineTo(0, 1.1); chev.lineTo(1.4, 0); chev.lineTo(1.4, -0.6); chev.lineTo(0, 0.5); chev.lineTo(-1.4, -0.6);
  const chevGeo = new THREE.ShapeGeometry(chev).rotateX(-Math.PI / 2).rotateY(Math.PI); // tip along +z
  const chevMats = [];
  for (let i = 0; i < 3; i++) {
    const mat = glow('#ffffff', 0.9);
    chevMats.push(mat);
    const c = new THREE.Mesh(chevGeo, mat);
    c.position.set(0, 0.04, -1.8 + i * 1.6);
    chevrons.add(c);
  }
  const column = new THREE.Mesh(new THREE.CylinderGeometry(pad.r * 0.9, pad.r, 9, 28, 1, true), glow(color, 0.14));
  column.position.y = 4.5;
  column.material.side = THREE.DoubleSide;
  g.add(disc, ring, inner, chevrons, column);

  // Dots along the arc a ball would fly (the same low-gravity parabola as shared/pads.js).
  const lg = -GRAVITY * course.lowG, T = pad.T;
  const dy = (pad.to.y + BALL.radius) - (pad.y + BALL.radius);
  const vy = (dy + 0.5 * lg * T * T) / T;
  const N = 26, dots = [];
  for (let i = 1; i < N; i++) {
    const t = (i / N) * T;
    dots.push(new THREE.Vector3((pad.to.x - pad.x) * (t / T), BALL.radius + vy * t - 0.5 * lg * t * t, (pad.to.z - pad.z) * (t / T)));
  }
  const dotMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.32, 0), glow(color, 0.75), dots.length);
  dotMesh.frustumCulled = false;
  g.add(dotMesh);
  // Landing target on the next platform.
  const target = new THREE.Mesh(new THREE.RingGeometry(2.4, 3.0, 32), glow(color, 0.7));
  target.rotation.x = -Math.PI / 2;
  target.position.set(pad.to.x - pad.x, pad.to.y - pad.y + 0.05, pad.to.z - pad.z);
  g.add(target);
  g.userData = { ring, inner, chevMats, column, dots, dotMesh, target };
  return g;
}

function buildStars() {
  const N = 2600, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const u = hash(i, 1) * 2 - 1, a = hash(i, 2) * Math.PI * 2, r = 1100;
    const s = Math.sqrt(1 - u * u);
    pos[i * 3] = Math.cos(a) * s * r; pos[i * 3 + 1] = u * r; pos[i * 3 + 2] = Math.sin(a) * s * r;
    c.set(['#ffffff', '#cfe3ff', '#ffd6f6', '#b8fff7'][i % 4]).multiplyScalar(0.55 + hash(i, 3) * 0.45);
    c.toArray(col, i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false }));
  pts.frustumCulled = false;
  pts.renderOrder = -9;
  return pts;
}

function buildPlanets(course) {
  const B = course.bounds, cx = (B.minX + B.maxX) / 2, cz = (B.minZ + B.maxZ) / 2;
  const g = new THREE.Group();
  const planet = new THREE.Mesh(new THREE.IcosahedronGeometry(120, 3), toonMat('#ff7ad9', { fog: false }));
  planet.position.set(cx - 520, 120, cz + 380);
  const band = new THREE.Mesh(new THREE.RingGeometry(170, 230, 64), glow('#ffd3f4', 0.35));
  band.material.side = THREE.DoubleSide;
  band.rotation.set(-Math.PI / 2 + 0.35, 0, 0.3);
  planet.add(band);
  const moon = new THREE.Mesh(new THREE.IcosahedronGeometry(42, 2), toonMat('#7fe8ff', { fog: false }));
  moon.position.set(cx + 460, 210, cz - 260);
  const small = new THREE.Mesh(new THREE.IcosahedronGeometry(18, 1), toonMat('#c6ff7a', { fog: false }));
  small.position.set(cx + 300, -140, cz + 520);
  g.add(planet, moon, small);
  return g;
}

function buildAsteroids(course) {
  const B = course.bounds;
  const parts = [];
  for (let i = 0; i < 46; i++) {
    const a = hash(i, 4) * Math.PI * 2, r = 70 + hash(i, 5) * 160;
    const x = (B.minX + B.maxX) / 2 + Math.cos(a) * r * 0.8, z = (B.minZ + B.maxZ) / 2 + Math.sin(a) * r * 1.2;
    const y = -60 + hash(i, 6) * 110, s = 1.5 + hash(i, 7) ** 2 * 9;
    parts.push(paint(new THREE.IcosahedronGeometry(1, 0), hash(i, 8) > 0.5 ? '#4a3a72' : '#5b4a86', mat4(x, y, z, hash(i, 9) * 6, hash(i, 10) * 6, 0, s, s * (0.6 + hash(i, 11) * 0.5), s)));
  }
  const mesh = new THREE.Mesh(merge(parts), vcolMat());
  return mesh;
}

// Glowing exhaust under each floating platform, as if it were held up by thrusters.
function buildThrusters(course) {
  const g = new THREE.Group();
  (course.islands || []).forEach((I, n) => {
    const depth = 16 + Math.min(I.rx, I.rz) * 0.9;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(4.5, 22, 20, 1, true), glow(NEON[n % NEON.length], 0.3));
    cone.material.side = THREE.DoubleSide;
    cone.rotation.x = Math.PI;
    cone.position.set(I.x, I.y - depth * 1.15 - 10, I.z);
    g.add(cone);
  });
  return g;
}

export function buildSpace(course) {
  const group = new THREE.Group();
  const rails = course.decks.filter((d) => d.kind === 'neon');
  const bumpers = course.decks.filter((d) => d.kind === 'bumper');
  group.add(neonBoxes(rails, (d) => NEON[d.plat % NEON.length]));
  group.add(neonBoxes(bumpers, () => '#ffb13d'));
  const pads = course.pads.map((p, i) => buildPad(course, p, NEON[(i + 1) % NEON.length]));
  pads.forEach((p) => group.add(p));
  group.add(buildStars(), buildPlanets(course), buildThrusters(course));
  const rocks = buildAsteroids(course);
  group.add(rocks);
  const m = new THREE.Matrix4(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), q = new THREE.Quaternion();
  let time = 0;
  return {
    group,
    update(dt) {
      time += dt;
      for (const p of pads) {
        const u = p.userData;
        u.ring.scale.setScalar(1 + Math.sin(time * 4) * 0.03);
        u.inner.material.opacity = 0.4 + 0.35 * (0.5 + 0.5 * Math.sin(time * 6));
        u.chevMats.forEach((mat, i) => { mat.opacity = 0.25 + 0.75 * Math.max(0, Math.sin(time * 5 - i * 1.1)); });
        u.column.material.opacity = 0.1 + Math.sin(time * 3) * 0.04;
        u.target.rotation.z = time;
        // The arc's dots flow from the pad to the landing spot.
        const n = u.dots.length;
        for (let i = 0; i < n; i++) {
          const k = (i + time * 6) % n, i0 = Math.floor(k), f = k - i0;
          v.lerpVectors(u.dots[i0], u.dots[Math.min(n - 1, i0 + 1)], f);
          const s = 0.6 + 0.6 * Math.sin((k / n) * Math.PI);
          m.compose(v, q, one.set(s, s, s));
          u.dotMesh.setMatrixAt(i, m);
        }
        u.dotMesh.instanceMatrix.needsUpdate = true;
      }
      rocks.rotation.y = time * 0.01;
    },
  };
}
