// Mad Science Lab scenery: acid vat, teleporter rings, flasks, the centrifuge, the swinging electrode, Tesla coils
// and a hall full of oversized glassware. Colliders live in shared/courses/lab.js; this only draws them.
import * as THREE from 'three';
import { vcolMat, paint, merge, mat4, addOutline } from '../toon.js';
import { ofKind, instanced, box, cyl, ball, solid, poseMover, hash, glow } from '../decor-kit.js';

const STEEL = '#8a94a6', DARK = '#2c3340', COPPER = '#d9824a';
const glass = (color = '#bff4ff', opacity = 0.28) => new THREE.MeshToonMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
const lathe = (pts, color) => paint(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 18), color);

/** A round-bottomed cone flask with liquid in it; r is its foot radius, h its height. */
function flask(r, h, color) {
  const g = new THREE.Group();
  const liquid = solid([lathe([[0, 0.1], [r * 0.93, 0.1], [r * 0.93, h * 0.12], [r * 0.52, h * 0.5], [0, h * 0.5]], color)], { mat: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }) });
  const shell = new THREE.Mesh(new THREE.LatheGeometry([[r * 0.9, 0], [r, h * 0.05], [r, h * 0.13], [r * 0.3, h * 0.72], [r * 0.3, h * 0.94], [r * 0.4, h]].map(([a, b]) => new THREE.Vector2(a, b)), 20), glass('#dffbff', 0.34));
  g.add(liquid, shell);
  return g;
}
function portalView(ring, p, r, color, exit) {
  const g = new THREE.Group();
  g.position.set(p.x, r + 0.1, p.z); g.rotation.y = p.yaw;
  g.add(new THREE.Mesh(new THREE.TorusGeometry(r + 0.15, 0.42, 10, 36), new THREE.MeshToonMaterial({ color: DARK })), new THREE.Mesh(new THREE.TorusGeometry(r - 0.1, 0.2, 8, 36), glow(color)));
  const swirl = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, c: { value: new THREE.Color(color) }, a: { value: exit ? 0.35 : 0.9 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 v; uniform float t, a; uniform vec3 c; void main(){ float r = length(v), k = sin(atan(v.y, v.x) * 3.0 + r * 9.0 - t * 5.0); float b = step(0.1, k) * 0.45 + step(0.75, k) * 0.4; gl_FragColor = vec4(mix(c * 0.45, vec3(1.0), b * (1.0 - r * 0.6)), a); }',
  }));
  g.add(swirl);
  ring.push(swirl.material);
  return g;
}

export default function build(course) {
  const group = new THREE.Group(), mat = vcolMat(), Y = course.acidY;
  const wallGeo = merge([paint(new THREE.BoxGeometry(2, 1.8, 2), '#46506a', mat4(0, -0.1, 0)), paint(new THREE.BoxGeometry(2.4, 0.3, 2.02), '#7dff4a', mat4(0, 0.86, 0))]);
  group.add(instanced(ofKind(course, 'wall'), wallGeo, mat));
  group.add(instanced(ofKind(course, 'piperail'), merge([paint(new THREE.BoxGeometry(2, 0.5, 2), COPPER, mat4(0, 0.7, 0)), paint(new THREE.BoxGeometry(1.2, 1.4, 0.12), STEEL, mat4(0, -0.2, 0.8)), paint(new THREE.BoxGeometry(1.2, 1.4, 0.12), STEEL, mat4(0, -0.2, -0.8))]), mat));
  const rim = instanced(ofKind(course, 'glass'), new THREE.BoxGeometry(2, 2, 2), glass('#8fefff', 0.36));
  const rimTop = instanced(ofKind(course, 'glass'), new THREE.BoxGeometry(2.3, 0.14, 2.02).translate(0, 0.95, 0), glow('#d8ffff'));
  rim.castShadow = rimTop.castShadow = false;
  group.add(rim, rimTop);

  const parts = [];
  // Platforms: steel skirts and stout legs standing in the acid.
  const D = course.deck, dz = (D.z0 + D.z1) / 2;
  parts.push(box(0, -1.2, dz, D.hw * 2 - 0.3, 2, D.z1 - D.z0 - 0.3, DARK), cyl(course.dish.x, -2.4, course.dish.z, course.dish.r - 0.1, course.dish.r - 2, 2, '#54708a', 48), cyl(course.pad.x, -1.7, course.pad.z, course.pad.r - 0.1, course.pad.r - 2, 2, DARK, 40));
  for (const b of course.bridges) parts.push(box(0, -0.7, (b.z0 + b.z1) / 2, b.hw * 2, 0.9, b.z1 - b.z0, STEEL));
  for (const [x, z] of [[-9, -12], [9, -12], [-9, 20], [9, 20], [-9, 50], [9, 50], [-14, 86], [14, 86], [-14, 110], [14, 110], [-10, 152], [10, 152], [0, 172]]) parts.push(cyl(x, Y - 1, z, 1.4, 1.8, 8, STEEL, 10));
  // The electrode's gantry straddles the lane.
  const E = course.movers.find((m) => m.part === 'electrode');
  for (const s of [-1, 1]) parts.push(box(s * 13.6, 6.5, E.z, 1.2, 14, 1.2, COPPER));
  parts.push(box(0, 13.4, E.z, 28.4, 1.2, 1.2, COPPER), box(E.x, 12.6, E.z, 2, 1.4, 2, DARK));
  // The vat and the hall around it.
  const cz = 82, RX = 78, RZ = 146;
  for (const s of [-1, 1]) {
    parts.push(box(s * RX, 12, cz, 4, 44, RZ * 2, (x, y, z) => ((Math.floor(y / 4) + Math.floor(z / 8)) % 2 ? '#3a4356' : '#343c4d')));
    parts.push(box(0, 12, cz + s * RZ, RX * 2, 44, 4, (x, y) => ((Math.floor(y / 4) + Math.floor(x / 8)) % 2 ? '#3a4356' : '#343c4d')));
    parts.push(box(s * (RX - 4), Y + 2.4, cz, 6, 5, RZ * 2, '#4b5468'), box(s * (RX - 7), Y + 5.2, cz, 0.8, 0.8, RZ * 2, '#7dff4a'));
    // Shelves of glowing jars.
    for (const y of [10, 21]) parts.push(box(s * (RX - 5), y, cz, 8, 1, RZ * 1.7, '#6b4a3a'));
    for (let i = 0; i < 22; i++) {
      const z = cz - RZ * 0.8 + i * 11, y = i % 2 ? 10.5 : 21.5, h = 5 + hash(i, s) * 3, r = 2 + hash(i, s + 5) * 1.2, col = ['#7dff4a', '#ff5ad1', '#49c8ff', '#ffb52e', '#b48cff'][Math.floor(hash(i, s + 9) * 5)];
      parts.push(cyl(s * (RX - 5), y + h / 2, z, r, r, h, col, 12), cyl(s * (RX - 5), y + h + 0.6, z, r * 0.7, r * 0.7, 1.4, DARK, 10), box(s * (RX - 5) - s * r, y + h * 0.5, z, 0.3, 1.6, 2, '#f4ead2'));
    }
  }
  // Tesla coils rise out of the vat, in pairs.
  const coils = [[-34, 30], [34, 30], [-44, 132], [44, 132]].map(([x, z]) => {
    parts.push(cyl(x, Y + 3, z, 4, 5, 8, DARK, 14));
    for (let i = 0; i < 9; i++) parts.push(cyl(x, 4.6 + i * 1.6, z, 2.1, 2.1, 0.9, i % 2 ? COPPER : '#b8632f', 12));
    parts.push(cyl(x, 20, z, 0.9, 1.4, 3, STEEL, 10));
    const top = new THREE.Mesh(new THREE.TorusGeometry(3.4, 1.3, 10, 24), new THREE.MeshToonMaterial({ color: '#dfe8f4' }));
    top.rotation.x = Math.PI / 2; top.position.set(x, 22.4, z); group.add(top);
    return new THREE.Vector3(x, 22.6, z);
  });
  const main = solid(parts);
  group.add(main);

  // The acid, a slow glowing slick with bubbles.
  const acid = new THREE.Mesh(new THREE.PlaneGeometry(RX * 2, RZ * 2), new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 p; uniform float t; void main(){ float a = sin(p.x * 0.16 + t * 0.5 + sin(p.y * 0.11 + t * 0.3) * 2.0) + sin(p.y * 0.19 - t * 0.4 + sin(p.x * 0.13) * 2.0); vec3 c = mix(vec3(0.11, 0.5, 0.1), vec3(0.22, 0.75, 0.13), step(0.0, a)); c = mix(c, vec3(0.6, 1.0, 0.3), step(1.35, a)); gl_FragColor = vec4(c, 1.0); }',
  }));
  acid.rotation.x = -Math.PI / 2; acid.position.set(0, Y, cz); group.add(acid);
  const NB = 70, bubbles = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshToonMaterial({ color: '#b6ff7a', transparent: true, opacity: 0.75 }), NB);
  bubbles.frustumCulled = false; group.add(bubbles);

  // Flasks: the bumpers on the lane and giant ones in the vat.
  for (const f of course.flasks) { const v = flask(f.r * 1.08, 6.4, f.color); v.position.set(f.x, 0, f.z); group.add(v); }
  [[-46, 74, 11, 32, '#ff5ad1'], [48, 84, 12, 36, '#49c8ff'], [-38, -40, 9, 26, '#ffb52e'], [36, -36, 10, 30, '#b48cff'], [0, 206, 13, 36, '#ff8a3c']].forEach(([x, z, r, h, c]) => { const v = flask(r, h, c); v.position.set(x, Y, z); group.add(v); });
  // A brain in a jar watches the green.
  const jar = new THREE.Group(), lumps = [];
  for (let i = 0; i < 26; i++) { const a = hash(i, 1) * 6.28, u = hash(i, 2) * 2 - 0.8, s = Math.sqrt(Math.max(0, 1 - u * u * 0.6)); lumps.push(ball(Math.cos(a) * s * 3, u * 2.4, Math.sin(a) * s * 3.6, 1.7, i % 2 ? '#ff9ec2' : '#f283ae')); }
  const brain = solid(lumps); brain.position.y = 9;
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 15, 24), glass('#9dffcf', 0.25)); tank.position.y = 9;
  jar.add(brain, tank, solid([cyl(0, 0.6, 0, 8, 8.6, 2.6, DARK, 24), cyl(0, 17, 0, 7.6, 7.6, 1.8, STEEL, 24)]));
  jar.position.set(34, Y + 1, 166); group.add(jar);

  // Movers.
  const posed = course.movers.map((m) => {
    const g = new THREE.Group(), p = [];
    if (m.part === 'rotor') {
      p.push(cyl(0, 0.4, 0, 1.7, 2.2, 3.4, STEEL, 16), cyl(0, 2.4, 0, 1.2, 1.7, 0.8, '#ff4b3e', 16));
      m.boxes.slice(0, m.arms).forEach((b, k) => {
        const a = (k / m.arms) * Math.PI * 2, at = mat4(0, 0, 0, 0, a), c = m.len / 2 + 0.6, col = ['#ff5ad1', '#49c8ff', '#ffb52e'][k % 3];
        p.push(box(0, 0.4, c, 1.4, 1.5, m.len - 1.2, '#e8eef8').applyMatrix4(at), box(0, -0.7, c, 1, 1.0, m.len - 1.2, DARK).applyMatrix4(at));
        for (const t of [0.55, 0.78, 1.0]) p.push(cyl(0, 1.5, t * m.len, 0.55, 0.55, 2.2, col, 9).applyMatrix4(at));
      });
    } else {
      p.push(box(0, -m.len / 2, 0, 0.4, m.len - 1, 0.4, STEEL), cyl(0, -m.len + 2.1, 0, 1, 0.8, 1, COPPER, 12), ball(0, -m.len, 0, m.r * 1.1, '#e8d4ff', 2));
      const halo = new THREE.Mesh(new THREE.IcosahedronGeometry(m.r * 1.6, 2), glow('#c04bff', 0.3)); halo.position.y = -m.len; g.add(halo);
    }
    const mesh = solid(p); addOutline(mesh, 0.05);
    g.add(mesh); group.add(g);
    return { g, m };
  });

  // Teleporters: bright mouths, and fainter rings where they let you out.
  const swirls = [];
  for (const p of course.portals) {
    group.add(portalView(swirls, p, p.r, p.color, false), portalView(swirls, { ...p.to }, 2.3, p.color, true));
    const l = new THREE.PointLight(p.color, 60, 24, 1.6); l.position.set(p.x, 4, p.z - 2); group.add(l);
  }
  const green = new THREE.PointLight('#8dff6a', 90, 60, 1.4); green.position.set(0, 14, 100); group.add(green);

  // Lightning jumps between coils and on to the electrode's gantry.
  const targets = [[coils[0], coils[1]], [coils[2], coils[3]], [coils[0], new THREE.Vector3(-13.6, 13.4, E.z)], [coils[1], new THREE.Vector3(13.6, 13.4, E.z)]];
  const SEG = 18, bolts = targets.map(() => {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SEG * 6 * 3), 3));
    const l = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#e6d4ff', side: THREE.DoubleSide, fog: false })); l.frustumCulled = false; group.add(l); return l;
  });
  let lastStep = -1;
  const M = new THREE.Matrix4(), a = new THREE.Vector3(), b = new THREE.Vector3();
  return {
    group,
    update(time, tick) {
      for (const { g, m } of posed) poseMover(g, m, tick ?? time * 60);
      for (const s of swirls) s.uniforms.t.value = time;
      acid.material.uniforms.t.value = time;
      brain.position.y = 9 + Math.sin(time * 1.2) * 0.5; brain.rotation.y = Math.sin(time * 0.4) * 0.5;
      for (let i = 0; i < NB; i++) {
        const k = (hash(i, 5) + time * (0.12 + hash(i, 6) * 0.2)) % 1, n = Math.floor(hash(i, 5) + time * (0.12 + hash(i, 6) * 0.2));
        const s = (0.5 + hash(i, 7) * 1.1) * Math.sin(Math.min(1, k * 1.15) * Math.PI);
        const side = i % 2 ? 1 : -1;
        bubbles.setMatrixAt(i, M.makeScale(s, s, s).setPosition(side * (22 + hash(i, n + 11) * 44), Y + k * 1.2, cz - 120 + hash(i, n + 23) * 240));
      }
      bubbles.instanceMatrix.needsUpdate = true;
      const step = Math.floor(time * 14);
      if (step === lastStep) return;
      lastStep = step;
      bolts.forEach((l, i) => {
        l.visible = hash(Math.floor(step / 5), i) > 0.55;
        if (!l.visible) return;
        const p = l.geometry.attributes.position, [from, to] = targets[i];
        const at = (k, out) => { const w = Math.sin((k / SEG) * Math.PI) * 5; return out.lerpVectors(from, to, k / SEG).add({ x: (hash(step, k + i * 40) - 0.5) * w * 0.5, y: (hash(step, k + 90 + i) - 0.5) * w + w * 0.3, z: (hash(step, k + 170 + i) - 0.5) * w }); };
        for (let k = 0; k < SEG; k++) {
          at(k, a); at(k + 1, b);
          [[a, -1], [b, -1], [b, 1], [a, -1], [b, 1], [a, 1]].forEach(([v, s], j) => p.setXYZ(k * 6 + j, v.x, v.y + s * 0.22, v.z));
        }
        p.needsUpdate = true;
      });
    },
  };
}
