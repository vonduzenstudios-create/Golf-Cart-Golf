// Magma Mountain scenery: the lava river, the steaming vent, basalt columns, the smoking crater and a big brother
// volcano on the horizon. Colliders live in shared/courses/volcano.js; this only draws.
import * as THREE from 'three';
import { cyl, ico, box, vary, drawDecks, specks, solidMesh, vcolMat, paint, merge, mat4, limb } from '../wild-kit.js';

function lavaRiver(course) {
  const B = course.bounds, y = course.lavaY, verts = [], s = 2;
  for (let x = B.minX - 6; x < B.maxX + 6; x += s) for (let z = 44; z < 76; z += s) {
    if (Math.min(course.lavaDist(x, z), course.lavaDist(x + s, z + s), course.lavaDist(x + s, z), course.lavaDist(x, z + s)) > 1.5) continue;
    verts.push(x, 0, z, x, 0, z + s, x + s, 0, z, x + s, 0, z, x, 0, z + s, x + s, 0, z + s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  // Two-tone cartoon lava: bright veins crawl along between darker plates.
  const mat = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec2 p; uniform float t;
      vec2 h(vec2 c){ return fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))) * 43758.5453); }
      void main(){
        vec2 q = p * 0.24 + vec2(t * 0.16, sin(p.x * 0.2 + t * 0.4) * 0.15);
        vec2 c = floor(q), f = fract(q);
        float a = 8.0, b = 8.0;
        for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
          vec2 o = vec2(float(i), float(j)), k = h(c + o);
          float d = length(o + 0.5 + 0.38 * sin(t * 0.5 + 6.28 * k) - f);
          if (d < a) { b = a; a = d; } else if (d < b) b = d;
        }
        float e = b - a;
        vec3 col = mix(vec3(1.0, 0.86, 0.32), vec3(1.0, 0.48, 0.1), step(0.09, e));
        col = mix(col, vec3(0.86, 0.22, 0.07), step(0.24, e));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(g, mat);
  m.position.y = y;
  m.frustumCulled = false;
  return m;
}

function basalt(p) {
  // A cluster of hexagonal columns as wide as its collider.
  const parts = [paint(cyl(p.r * 0.62, p.r * 0.62, p.high + 1, 6), '#5d5566', mat4(0, p.high / 2 - 0.5, 0))];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, h = p.high * (0.62 + vary(i, p.x) * 0.34);
    parts.push(paint(cyl(p.r * 0.36, p.r * 0.36, h + 1, 6), i % 2 ? '#4b4454' : '#6b6276', mat4(Math.cos(a) * p.r * 0.64, h / 2 - 0.5, Math.sin(a) * p.r * 0.64)));
    parts.push(paint(cyl(p.r * 0.37, p.r * 0.37, 0.12, 6), '#ff8a3c', mat4(Math.cos(a) * p.r * 0.64, h * 0.42, Math.sin(a) * p.r * 0.64)));
  }
  return merge(parts).applyMatrix4(mat4(p.x, p.y, p.z));
}

export default function build(course) {
  const group = new THREE.Group(), mat = vcolMat();
  const wall = merge([
    paint(box(2, 1.6, 2), (x, y, z) => (Math.floor((z + 1) * 1.5) % 2 ? '#544a5c' : '#473e50'), mat4(0, -0.2, 0)),
    paint(box(2.5, 0.36, 2.04), '#ff9a4a', mat4(0, 0.78, 0)),
  ]);
  group.add(drawDecks(course, 'bumperwall', wall, mat));
  group.add(solidMesh(course.props.filter((p) => p.kind === 'basalt').map(basalt)));

  const lava = lavaRiver(course);
  group.add(lava);

  // Glowing cracks run down the cone from the rim, clear of the lanes.
  const cracks = [];
  const C = course.cone;
  for (let i = 0; i < 16; i++) {
    let a = (i / 16) * Math.PI * 2 + vary(i) * 0.3;
    const pts = [];
    for (let r = C.rRim - 1; r < C.rRim + 8 + vary(i, 2) * 14; r += 2) {
      a += (vary(i, r) - 0.5) * 0.12;
      const x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r;
      if (Math.abs(x) < 10.5 && z < C.z) break;
      if (course.ramp.some((p) => Math.hypot(p[0] - x, p[1] - z) < 9.5)) break;
      pts.push([x, course.heightAt(x, z) - 0.05, z, 0.34 * (1 - (r - C.rRim) / 26)]);
    }
    if (pts.length > 2) cracks.push(limb(pts, '#ff8a2a', 5));
  }
  if (cracks.length) group.add(new THREE.Mesh(merge(cracks), new THREE.MeshBasicMaterial({ color: 0xff7a24 })));

  // The steam vent: a ring of rocks round a glowing throat, with rings of steam climbing out of it.
  const V = course.vent, vent = new THREE.Group();
  vent.position.set(V.x, V.y, V.z);
  const rocks = [];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; rocks.push(paint(ico(0.5 + vary(i) * 0.25), '#6b6276', mat4(Math.cos(a) * V.r, 0.05, Math.sin(a) * V.r, i, i, 0, 1, 0.55, 1))); }
  vent.add(solidMesh(rocks));
  const flat = (r, color, y) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshBasicMaterial({ color, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.rotation.x = -Math.PI / 2; m.position.y = y; return m; };
  const throat = flat(V.r * 0.5, 0xffd34d, 0.08);
  vent.add(flat(V.r * 0.92, 0xff7a24, 0.05), throat);
  const puffs = Array.from({ length: 7 }, (_, i) => {
    const m = new THREE.Mesh(ico(1, 1), new THREE.MeshBasicMaterial({ color: 0xfff3e4, transparent: true, opacity: 0.5, depthWrite: false }));
    m.userData.u = i / 7;
    vent.add(m);
    return m;
  });
  group.add(vent);

  // Smoke from the crater's back rim, and a taller volcano erupting on the horizon.
  const smokeAt = [{ x: C.x + 9, y: C.rim + 1, z: C.z + 15, s: 1 }, { x: 150, y: 128, z: 420, s: 7 }];
  const smoke = smokeAt.flatMap((o) => Array.from({ length: 9 }, (_, i) => {
    const m = new THREE.Mesh(ico(1.6, 1), new THREE.MeshBasicMaterial({ color: 0x5c4650, transparent: true, depthWrite: false, fog: o.s < 2 }));
    m.userData = { o, u: i / 9, i };
    group.add(m);
    return m;
  }));
  const far = new THREE.Mesh(merge([
    paint(cyl(20, 130, 150, 9), '#6a3f48', mat4(150, 50, 420)),
    paint(cyl(19, 19, 3, 9), '#ffb03a', mat4(150, 125, 420)),
  ]), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  group.add(far);
  const streams = [];
  for (const [dx, k] of [[-0.45, 0.9], [0.1, 0.6], [0.5, 0.75]]) streams.push(limb(Array.from({ length: 7 }, (_, i) => { const u = (i / 6) * k, r = 20 + 110 * u; const a = -Math.PI / 2 + dx + Math.sin(i * 1.7) * 0.05; return [150 + Math.cos(a) * r, 125 - 150 * u, 420 + Math.sin(a) * r, 4.5 - u * 2]; }), '#ff9a2e', 5));
  group.add(new THREE.Mesh(merge(streams), new THREE.MeshBasicMaterial({ color: 0xff8a2a, fog: false })));

  const embers = specks({ n: 260, box: [-60, 60, -2, 32, -20, 190], color: 0xffa63d, size: 0.42, speed: 2.6, sway: 1.4, additive: true });
  group.add(embers.pts);
  const glow = new THREE.PointLight(0xff7a2a, 160, 46, 1.5);
  glow.position.set(0, 3, 60);
  group.add(glow);

  return {
    group,
    update(t) {
      lava.material.uniforms.t.value = t;
      lava.position.y = course.lavaY + Math.sin(t * 0.8) * 0.08;
      glow.intensity = 150 + Math.sin(t * 5) * 14 + Math.sin(t * 13) * 8;
      throat.scale.setScalar(1 + Math.sin(t * 6) * 0.12);
      for (const p of puffs) {
        const u = (p.userData.u + t * 0.55) % 1;
        p.position.set(Math.sin(u * 9 + p.userData.u * 20) * 0.5, u * 10, Math.cos(u * 7 + p.userData.u * 20) * 0.5);
        p.scale.setScalar(0.5 + u * 1.7);
        p.material.opacity = 0.55 * (1 - u);
      }
      for (const m of smoke) {
        const { o, u: u0, i } = m.userData, u = (u0 + t * (o.s > 1 ? 0.03 : 0.07)) % 1;
        m.position.set(o.x + (u * 9 + Math.sin(i * 2.4) * 1.6) * o.s, o.y + u * 24 * o.s, o.z + Math.cos(i * 1.9) * 1.6 * o.s);
        m.scale.setScalar((0.8 + u * 2.4) * o.s);
        m.material.opacity = 0.75 * Math.min(1, u * 6) * (1 - u);
      }
      embers.update(t);
    },
  };
}
