// Moon Base scenery: habitat domes, the mass driver, the canyon bridge, radar, rover, a lander on its pad and the
// Earth in a black sky. Colliders live in shared/courses/moonbase.js; this only draws them.
import * as THREE from 'three';
import { vcolMat, paint, merge, mat4, addOutline } from '../toon.js';
import { ofKind, instanced, box, cyl, ball, solid, poseMover, beltMesh, hash, glow } from '../decor-kit.js';

const WHITE = '#eef1f7', GREY = '#8c92a4', DARK = '#2c3244', ORANGE = '#f08a3c', CYAN = '#6af0ff', GOLD = '#e8b84a';

function earth() {
  const g = new THREE.Group();
  const col = (x, y, z) => { const l = Math.hypot(x, y, z), n = Math.sin(x / l * 4.1 + 1) + Math.sin(y / l * 5.3 + z / l * 3) + Math.sin(z / l * 6.1 + x / l * 2); return Math.abs(y / l) > 0.88 ? '#ffffff' : n > 0.7 ? '#58b368' : '#2f7fe0'; };
  const globe = new THREE.Mesh(paint(new THREE.IcosahedronGeometry(70, 5), col), vcolMat({ fog: false }));
  const clouds = new THREE.Mesh(paint(new THREE.IcosahedronGeometry(71.5, 5), '#ffffff'), vcolMat({ fog: false, transparent: true, opacity: 0.9 }));
  // Only some of the cloud shell's faces are kept, which leaves stylised streaks.
  const p = clouds.geometry.attributes.position, keep = [];
  for (let i = 0; i < p.count; i += 3) { const x = p.getX(i) / 70, y = p.getY(i) / 70, z = p.getZ(i) / 70; if (Math.sin(y * 11 + Math.sin(x * 4) * 1.6) + Math.sin(x * 5 + z * 6) > 1.0) keep.push(i, i + 1, i + 2); }
  clouds.geometry.setIndex(keep);
  const halo = new THREE.Mesh(new THREE.IcosahedronGeometry(76, 4), glow('#4aa3ff', 0.22, { side: THREE.BackSide }));
  g.add(globe, clouds, halo);
  return g;
}

export default function build(course) {
  const group = new THREE.Group(), mat = vcolMat(), Y = (x, z) => course.heightAt(x, z);
  const parts = [], lit = [];

  // Domes: a white shell on a collar, a ring of lit windows, and an airlock facing the plain.
  for (const d of course.domes) {
    const at = (g) => { parts.push(g.applyMatrix4(mat4(d.x, d.y - 0.4, d.z, 0, Math.atan2(-d.x, 0.01)))); };
    at(cyl(0, 1, 0, d.r, d.r * 1.05, 3, GREY, 24));
    at(paint(new THREE.SphereGeometry(d.r * 0.96, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), (x, y, z) => (y > d.r * 0.72 ? ORANGE : Math.floor(Math.atan2(z, x) * 3.2 + 20) % 2 ? WHITE : '#d9dee9'), mat4(0, 2.4, 0)));
    at(box(0, 1.9, d.r + 0.8, 3.6, 4, 3, WHITE)); at(box(0, 1.6, d.r + 2.35, 2.2, 3, 0.2, ORANGE));
    at(cyl(0, d.r + 3, 0, 0.12, 0.2, 5, GREY, 5)); at(ball(0, d.r + 5.6, 0, 0.35, '#ff4b3e'));
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + 0.3; lit.push(box(d.x + Math.cos(a) * (d.r * 1.0), d.y + 1.2, d.z + Math.sin(a) * (d.r * 1.0), 0.5, 1, 1.8, '#ffe28a', -a)); }
  }
  for (const b of course.boulders) parts.push(paint(new THREE.IcosahedronGeometry(b.s * 1.15, 0), hash(b.x) > 0.5 ? '#8b8e9b' : '#7c7f8d', mat4(b.x, b.y + b.s * 0.45, b.z, 0, b.rot, 0, 1, 0.85, 1)));
  // Pebbles: tiny scenery only.
  for (let i = 0; i < 160; i++) { const x = (hash(i, 1) - 0.5) * 76 - 4, z = -28 + hash(i, 2) * 250; if (Math.abs(z - course.canyon.z) < 13 || (Math.abs(x) < 11 && z < 80) || Math.hypot(x - course.hole.x, z - course.hole.z) < 14) continue; const s = 0.15 + hash(i, 3) * 0.35; parts.push(paint(new THREE.IcosahedronGeometry(s, 0), '#83868f', mat4(x, Y(x, z) + s * 0.3, z, i, i))); }

  // The canyon bridge: a deck on trusses with orange rails.
  const R = course.bridge;
  parts.push(box(R.x, -0.4, (R.z0 + R.z1) / 2, R.hw * 2, 0.8, R.z1 - R.z0, GREY));
  for (let z = R.z0 + 2; z < R.z1; z += 4) for (const s of [-1, 1]) parts.push(box(R.x + s * (R.hw - 0.3), -2, z, 0.3, 4.4, 0.3, ORANGE, 0, Math.round(z / 4) % 2 ? 0.75 : -0.75));
  for (const s of [-1, 1]) parts.push(box(R.x + s * (R.hw - 0.3), -3.6, (R.z0 + R.z1) / 2, 0.4, 0.4, R.z1 - R.z0, ORANGE));
  group.add(instanced(ofKind(course, 'guard'), merge([paint(new THREE.BoxGeometry(2, 0.4, 2), ORANGE, mat4(0, 0.8, 0)), ...Array.from({ length: 9 }, (_, i) => paint(new THREE.BoxGeometry(1.2, 1.8, 0.03), WHITE, mat4(0, -0.1, -0.96 + i * 0.24)))]), mat));

  // The mass driver: guide rails, a scrolling strip and hoops overhead.
  const S = course.strip;
  group.add(instanced(ofKind(course, 'coil'), merge([paint(new THREE.BoxGeometry(2, 1.7, 2), DARK, mat4(0, -0.15, 0)), paint(new THREE.BoxGeometry(2.3, 0.35, 2.02), CYAN, mat4(0, 0.85, 0))]), mat));
  const strip = beltMesh(course, { ...S, z1: S.z1 - 0.3, dir: [0, 1] }, '#1d2438', CYAN, 16);
  group.add(strip.mesh);
  const hoops = [54, 61, 68, 75].map((z) => {
    const y = Y(0, Math.min(z, S.z1 - 0.5));
    parts.push(paint(new THREE.TorusGeometry(7.2, 0.5, 8, 28, Math.PI), WHITE, mat4(0, y, z)));
    const h = new THREE.Mesh(new THREE.TorusGeometry(6.6, 0.18, 6, 28, Math.PI), new THREE.MeshBasicMaterial({ color: CYAN, fog: false })); h.position.set(0, y, z); group.add(h);
    return h;
  });
  // The ramp's lip is propped on a dark block so the drop behind it looks built.
  parts.push(box(0, 0.9, S.z1 + 0.5, S.x1 - S.x0, 3.6, 0.8, DARK));

  // Radar mast.
  const D = course.radar;
  parts.push(cyl(D.x, D.y + 2.2, D.z, 0.9, 1.7, 5, GREY, 12), cyl(D.x, D.y + 0.3, D.z, 2.4, 2.8, 0.8, ORANGE, 14));

  // A lander on its pad, up on the crater's shoulder, and rows of solar panels.
  const lx = -56, lz = 74, ly = Y(lx, lz);
  parts.push(cyl(lx, ly - 11, lz, 11, 15, 25, GREY, 20), cyl(lx, ly + 1.7, lz, 9, 9, 0.5, DARK, 20));
  const L = (g) => parts.push(g.applyMatrix4(mat4(lx, ly + 2, lz)));
  L(cyl(0, 9, 0, 2.6, 3.2, 10, WHITE, 14)); L(paint(new THREE.ConeGeometry(2.6, 5, 14), ORANGE, mat4(0, 16.5, 0))); L(cyl(0, 3.2, 0, 1.6, 2.6, 2, DARK, 12)); L(cyl(0, 7, 0, 3.15, 3.15, 1, ORANGE, 14));
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.78; L(box(Math.cos(a) * 3.6, 2.8, Math.sin(a) * 3.6, 0.5, 6.5, 0.5, GOLD, 0, -Math.sin(a) * 0.45, Math.cos(a) * 0.45)); }
  L(ball(0, 11, 2.7, 0.9, CYAN));
  for (let i = 0; i < 8; i++) { const x = 45 + (i % 2) * 7, z = 90 + Math.floor(i / 2) * 9 + 8, y = Y(x, z); parts.push(cyl(x, y + 1.2, z, 0.2, 0.2, 3, GREY, 6), box(x, y + 3, z, 5.4, 0.25, 6, '#2f5fc4', 0, 0, 0.5), box(x, y + 3.02, z, 5.6, 0.12, 0.3, WHITE, 0, 0, 0.5), box(x, y + 3.04, z, 0.3, 0.12, 6.2, WHITE, 0, 0, 0.5)); }
  // Beacons round the cup's crater.
  const beacons = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, x = course.hole.x + Math.cos(a) * 19, z = course.hole.z + Math.sin(a) * 19, y = Y(x, z);
    parts.push(cyl(x, y + 0.7, z, 0.12, 0.2, 1.6, GREY, 6));
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), new THREE.MeshBasicMaterial({ color: CYAN, fog: false })); b.position.set(x, y + 1.7, z); group.add(b); beacons.push(b);
  }
  const main = solid(parts); group.add(main);
  group.add(solid(lit, { shadow: false, mat: new THREE.MeshBasicMaterial({ vertexColors: true }) }));

  const posed = course.movers.map((m) => {
    const g = new THREE.Group(), p = [], wheels = [];
    if (m.part === 'radar') {
      p.push(box(0, 0, 0, m.len * 2, 0.6, 0.7, GREY), box(0, 1.1, 0, 1.6, 1.8, 1.6, ORANGE));
      for (const s of [-1, 1]) {
        const x = s * (m.len - 3.5);
        p.push(box(x, 0, 0, 7, 7.8, 0.4, WHITE), box(x, 3.7, 0, 7.4, 0.5, 0.7, ORANGE), box(x, -3.7, 0, 7.4, 0.5, 0.7, ORANGE));
        for (let i = -2; i <= 2; i++) p.push(box(x + i * 1.35, 0, 0, 0.18, 7.4, 0.6, '#9aa3b8'), box(x, i * 1.4, 0, 6.8, 0.18, 0.6, '#9aa3b8'));
      }
    } else {
      p.push(box(0, -0.2, 0, 6, 1.1, 3.2, WHITE), box(0, -0.75, 0, 5.4, 0.5, 3.5, ORANGE), box(-1.6, 0.9, 0, 2.4, 1.2, 2.8, GOLD), ball(1.5, 0.7, 0, 1.4, CYAN, 2), cyl(-2.4, 2.2, 0.8, 0.07, 0.07, 2.4, GREY, 5), ball(-2.4, 3.5, 0.8, 0.25, '#ff4b3e'));
      const wg = merge([cyl(0, 0, 0, 0.95, 0.95, 0.8, DARK, 12, Math.PI / 2), box(0, 0, 0, 1.2, 0.3, 0.86, GREY), box(0, 0, 0, 0.3, 1.2, 0.86, GREY)]);
      for (const x of [-2.1, 0, 2.1]) for (const s of [-1, 1]) { const w = new THREE.Mesh(wg, mat); w.position.set(x, -1.2, s * 1.75); w.castShadow = true; g.add(w); wheels.push(w); }
    }
    const mesh = solid(p); addOutline(mesh, 0.05);
    g.add(mesh); group.add(g);
    return { g, m, wheels };
  });

  const globe = earth(); globe.position.set(-330, 250, 620); globe.rotation.set(0.3, 0, 0.35); group.add(globe);
  for (const [x, z] of [[0, 64], [course.hole.x, course.hole.z]]) { const l = new THREE.PointLight(CYAN, z < 100 ? 60 : 22, 36, 1.6); l.position.set(x, 9, z); group.add(l); }

  const on = new THREE.Color(WHITE), off = new THREE.Color('#1f8fa8');
  return {
    group,
    update(time, tick) {
      for (const { g, m, wheels } of posed) { poseMover(g, m, tick ?? time * 60); for (const w of wheels) w.rotation.z = -g.position.x / 0.95; }
      strip.update(time);
      hoops.forEach((h, i) => h.material.color.copy(Math.floor(time * 9) % 6 === i ? on : off));
      beacons.forEach((b, i) => b.material.color.copy(Math.floor(time * 5) % 12 === i ? on : off));
      globe.rotation.y = time * 0.01;
    },
  };
}
