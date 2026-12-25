// Neon Nebula scenery: laser gates, the black hole, the turning bar, wormholes, the launch ramp, two moons and the traffic
// drifting past. Rails, jump pads, stars and planets come from src/game/space.js. Colliders live in shared/courses/neon.js.
import * as THREE from 'three';
import { build, pipes, chevrons, skirt, mat4, merge, paint, vcolMat, drawMovers, hash } from '../puzzle-kit.js';
import { neonBoxes } from '../space.js';

const CYAN = '#29f3ff', PINK = '#ff3df2', LIME = '#9dff3a', AMBER = '#ffb13d', HULL = '#cfd6ee', DARK = '#1b1336';
const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, side: THREE.DoubleSide, blending: opacity < 1 ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false });
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };

function blackHole(course) {
  const W = course.well, g = new THREE.Group(), y = 5;
  g.position.set(W.x, y, W.z);
  // The hole itself, a hot ring round its lip and a disc of gas spiralling in.
  g.add(mesh(new THREE.SphereGeometry(4.3, 28, 18), new THREE.MeshBasicMaterial({ color: '#000004', fog: false }), 0, -3.4, 0));
  const lip = mesh(new THREE.TorusGeometry(5.1, 0.32, 10, 48), glow('#ffe2a8'), 0, 0.12, 0); lip.rotation.x = Math.PI / 2; g.add(lip);
  const v = [], c = [], a0 = new THREE.Color('#ffd27a'), a1 = new THREE.Color('#ff5a3c'), a2 = new THREE.Color('#7a3cff'), col = new THREE.Color();
  for (let arm = 0; arm < 5; arm++) for (let i = 0; i < 40; i++) {
    const at = (j, w) => { const u = j / 40, r = 5.2 + u * (W.pull - 5.2), a = arm * 1.2566 + u * 3.6; return [Math.cos(a) * (r + w), 0, Math.sin(a) * (r + w)]; };
    const w0 = 1.5 * Math.sin((i / 40) * Math.PI), w1 = 1.5 * Math.sin(((i + 1) / 40) * Math.PI);
    v.push(...at(i, -w0), ...at(i + 1, -w1), ...at(i, w0), ...at(i, w0), ...at(i + 1, -w1), ...at(i + 1, w1));
    const u = i / 40; if (u < 0.4) col.lerpColors(a0, a1, u / 0.4); else col.lerpColors(a1, a2, (u - 0.4) / 0.6);
    for (let k = 0; k < 6; k++) c.push(col.r, col.g, col.b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  const swirl = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  swirl.position.y = 0.08; g.add(swirl);
  // Where the pull starts.
  const edge = mesh(new THREE.TorusGeometry(W.pull, 0.12, 6, 72), glow('#b08cff'), 0, 0.08, 0); edge.rotation.x = Math.PI / 2; g.add(edge);
  const rings = [7, 10, 13].map((r) => { const m = mesh(new THREE.TorusGeometry(r, 0.09, 6, 56), glow('#ffd9a0', 0.7), 0, 0.12, 0); m.rotation.x = Math.PI / 2; g.add(m); return m; });
  return { g, update(t) { swirl.rotation.y = t * 0.9; lip.scale.setScalar(1 + Math.sin(t * 5) * 0.02); rings.forEach((m, i) => { const u = 1 - ((t * 0.35 + i / 3) % 1); m.scale.set((5 + u * 9) / [7, 10, 13][i], (5 + u * 9) / [7, 10, 13][i], 1); m.material.opacity = 0.75 * Math.sin(u * Math.PI); }); } };
}

function moon(r, color) {
  return build((k) => {
    k.add(new THREE.IcosahedronGeometry(r, 3), color);
    for (let i = 0; i < 12; i++) { const u = hash(i, r) * 2 - 1, a = i * 2.4, s = Math.sqrt(1 - u * u), n = new THREE.Vector3(Math.cos(a) * s, u, Math.sin(a) * s), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n), w = r * (0.12 + hash(i, 3) * 0.17); k.add(new THREE.TorusGeometry(w, w * 0.24, 6, 14).rotateX(Math.PI / 2), '#e9e4ff', new THREE.Matrix4().compose(n.clone().multiplyScalar(r * 0.99), q, new THREE.Vector3(1, 1, 1))); k.add(new THREE.CircleGeometry(w, 12).rotateX(-Math.PI / 2), '#8d86b8', new THREE.Matrix4().compose(n.multiplyScalar(r * 1.005), q, new THREE.Vector3(1, 1, 1))); }
  }, { outline: 0.05 });
}

/** A space station with a turning ring, solar wings and docked ship. */
function station() {
  const g = new THREE.Group(), ring = build((k) => {
    k.torus(0, 0, 0, 15, 1.7, HULL);
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; k.box(Math.cos(a) * 15.2, 1.45, Math.sin(a) * 15.2, 1, 0.5, 1.7, i % 4 ? '#ffe9a0' : CYAN, 0, -a, 0); }
    for (let i = 0; i < 4; i++) k.cyl(Math.cos(i * 1.571) * 7.5, 0, Math.sin(i * 1.571) * 7.5, 0.7, 0.7, 14, '#9aa4cc', 10, 0, -i * 1.571, Math.PI / 2);
  });
  const hub = build((k) => {
    k.lathe(0, -9, 0, [[0, 0], [2, 0.4], [3, 2.6], [3, 12], [2.2, 14], [2.2, 17], [1, 18.5], [0, 18.8]], HULL, 20).torus(0, 2, 0, 3.05, 0.3, PINK).torus(0, -5, 0, 3.05, 0.3, CYAN);
    for (const s of [-1, 1]) { k.cyl(s * 9, 7, 0, 0.35, 0.35, 14, '#9aa4cc', 8, 0, 0, Math.PI / 2); for (let i = 0; i < 4; i++) for (const e of [-1, 1]) k.box(s * (7 + i * 3.1), 7, e * 4, 2.8, 0.2, 6.6, i % 2 ? '#3a55c8' : '#4a68e0').box(s * (7 + i * 3.1), 7.12, e * 4, 2.85, 0.08, 0.2, '#b9c8ff'); }
    k.within(mat4(0, 11.5, 0, 0.5, 0, 0), () => k.lathe(0, 0, 0, [[0.2, 0], [2.4, 1.1], [3, 2.3], [2.8, 2.3], [0, 0.7]], '#ffffff', 18).cyl(0, 1.8, 0, 0.12, 0.12, 2.6, PINK, 6));
  });
  g.add(ring, hub); g.userData.ring = ring;
  return g;
}
const saucer = () => build((k) => {
  k.lathe(0, 0, 0, [[0, -0.9], [2.2, -0.6], [4.2, 0], [4, 0.4], [2.2, 0.9], [0, 1.1]], HULL, 24).lathe(0, 0.9, 0, [[1.9, 0], [1.6, 1.1], [0.8, 1.8], [0, 2]], '#8ff5ff', 18);
  for (let i = 0; i < 10; i++) k.ball(Math.cos(i * 0.628) * 3.7, 0.15, Math.sin(i * 0.628) * 3.7, 0.34, [LIME, PINK, AMBER][i % 3]);
  k.ball(0, 1.7, 0, 0.75, LIME, 1.2).ball(0.28, 1.95, 0.6, 0.2, DARK).ball(-0.28, 1.95, 0.6, 0.2, DARK);
});
const astronaut = () => build((k) => {
  k.round(0, 0, 0, 1.5, 1.8, 1, 0.35, '#ffffff').ball(0, 1.6, 0, 0.85, '#ffffff').ball(0, 1.65, 0.3, 0.66, AMBER, 0.85).round(0, 0.1, -0.8, 1.3, 1.7, 0.7, 0.2, '#c3cbe6').box(0, 0.2, 0.52, 0.8, 0.5, 0.1, CYAN);
  for (const s of [-1, 1]) k.cyl(s * 1.05, 0.3, 0.2, 0.3, 0.28, 1.4, '#ffffff', 10, 0.5, 0, s * 0.9).ball(s * 1.6, 0, 0.5, 0.33, PINK).cyl(s * 0.42, -1.4, 0.1, 0.34, 0.32, 1.4, '#ffffff', 10, -0.2, 0, s * 0.12).round(s * 0.5, -2.2, 0.35, 0.6, 0.45, 0.95, 0.15, PINK);
});

export default function buildNeon(course) {
  const group = new THREE.Group();
  const under = skirt(course, ['#6b57b0', '#4a3a86', '#332763', '#241a4c'], 9, 0.02);
  group.add(under);
  group.add(neonBoxes(course.decks.filter((d) => d.kind === 'neonwall' || d.kind === 'neonblock'), () => AMBER));
  // Glowing lines along the bottom edge and thrusters holding each part up.
  const jets = [[0, 0], [0, 40], [0, 95], [-16, 122], [16, 122], [-14, 180], [14, 180], [56, 176], [56, 206], [56, 246], [20, 262], [-26, 262]].map(([x, z], i) => {
    const y = course.floor(x, z) - 9, c = [CYAN, PINK, LIME][i % 3];
    group.add(build((k) => k.lathe(x, y - 2.4, z, [[2.6, 0], [2, 1.2], [1.4, 2.6], [2.6, 4.4], [2.6, 5.5]], '#8d97c4', 16).torus(x, y - 2.3, z, 2.6, 0.2, c), { outline: 0 }));
    const j = mesh(new THREE.ConeGeometry(2.1, 12, 18, 1, true), glow(c, 0.4), x, y - 8.4, z); j.rotation.x = Math.PI; group.add(j);
    return j;
  });
  const well = blackHole(course); group.add(well.g);
  // Hub floor markings: a coloured lane to each wormhole, dashed so you can follow it from the landing spot.
  const dash = [];
  for (const p of course.portals.slice(0, 3)) for (let i = 0; i < 8; i++) { const u = i / 8, x = p.x * Math.min(1, u * 1.5 + 0.1), z = 171 + u * 32; if (Math.abs(p.x) < 1 && i > 1 && i < 5) continue; dash.push(paint(new THREE.BoxGeometry(0.7, 0.08, 2.2), p.color, mat4(x, course.floor(x, z) + 0.07, z, 0, Math.atan2(p.x * 0.05, 1), 0))); }
  group.add(new THREE.Mesh(merge(dash), new THREE.MeshBasicMaterial({ vertexColors: true })));
  // Wormhole gates: a machined ring with lights and struts.
  const worm = pipes(course, { rim: false, mouth: (k, p) => {
    k.torus(0, 2.6, 0.4, 3.1, 0.5, '#9aa4cc', 0).torus(0, 2.6, 0, 2.75, 0.18, p.color, 0);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; k.within(mat4(Math.cos(a) * 3.3, 2.6 + Math.sin(a) * 3.3, 0.3, 0, 0, a), () => k.round(0, 0, 0, 0.9, 1.1, 1.3, 0.16, i % 2 ? '#5a4f94' : HULL).box(0.05, 0, -0.68, 0.4, 0.5, 0.08, p.color)); }
    for (const s of [-1, 1]) k.box(s * 3.3, 0.6, 0.6, 1, 1.4, 1.7, '#5a4f94', 0, 0, s * 0.35);
  } });
  group.add(worm.group);
  const chev = chevrons(course, course.strips[0], { x: 0, z: 1 }, [CYAN, '#ffffff']); group.add(chev.group);
  // Laser posts either side of each gate.
  const lasers = course.movers.filter((m) => m.id === 'laser');
  group.add(build((k) => { for (const m of lasers) { for (const s of [-1, 1]) k.round(s * 12.2, 1.9, m.z, 1.8, 4, 2.4, 0.3, HULL).box(s * 11.4, 2, m.z, 0.5, 2.6, 1.1, PINK).ball(s * 12.2, 4.3, m.z, 0.6, AMBER); k.box(0, 0.05, m.z, 22, 0.1, 1.2, '#1c1446'); } }));
  const pose = drawMovers(course, group, {
    laser: () => { const g = new THREE.Group(); g.add(build((k) => { for (const s of [-1, 1]) k.round(s * 4.8, 0, 0, 0.7, 2.6, 1.1, 0.2, HULL); k.box(0, 1.15, 0, 9.4, 0.22, 0.6, HULL).box(0, -1.15, 0, 9.4, 0.22, 0.6, HULL); }), mesh(new THREE.BoxGeometry(9.2, 2.1, 0.18), glow(PINK, 0.35)), ...[-0.7, 0, 0.7].map((y) => mesh(new THREE.BoxGeometry(9.2, 0.16, 0.3), glow('#ffb3fa'), 0, y, 0))); return g; },
    bar: () => { const g = new THREE.Group(); g.add(build((k) => { k.lathe(0, -1.4, 0, [[2, 0], [2, 0.5], [1.3, 0.9], [1.3, 2.4], [1.7, 2.7], [0, 3.4]], HULL, 20); for (const s of [-1, 1]) k.cyl(s * 5, 0, 0, 0.55, 0.8, 8.4, '#5a4f94', 12, 0, 0, s * -Math.PI / 2).ball(s * 9.2, 0, 0, 1.05, AMBER); }), ...[-1, 1].map((s) => mesh(new THREE.BoxGeometry(7.6, 0.3, 1.5), glow(AMBER), s * 5, 0, 0))); return g; },
    moon: (m) => { const g = new THREE.Group(), b = m.boxes[0], o = moon(b.r, b.r > 1.7 ? '#c9c2ef' : '#8ff0d8'); o.position.x = b.x; const tr = mesh(new THREE.TorusGeometry(b.x, 0.1, 6, 72), glow(b.r > 1.7 ? '#c9c2ef' : '#8ff0d8', 0.55), 0, -m.y + 5.12, 0); tr.rotation.x = Math.PI / 2; g.add(o, tr); return g; },
  });
  const st = station(); st.position.set(-62, 34, 170); st.rotation.set(0.3, 0, 0.35); st.scale.setScalar(1.25); group.add(st);
  const ufos = [0, 1, 2].map((i) => { const u = i ? group.userData.ufo.clone() : (group.userData.ufo = saucer()); group.add(u); return u; });
  const man = astronaut(); man.scale.setScalar(1.5); group.add(man);
  void vcolMat;
  return {
    group,
    update(time, tick) {
      pose(time, tick ?? time * 60); worm.update(time); chev.update(time); well.update(time);
      jets.forEach((j, i) => { j.scale.y = 1 + Math.sin(time * 14 + i) * 0.12; });
      st.userData.ring.rotation.y = time * 0.15;
      ufos.forEach((u, i) => { const a = time * 0.18 + i * 2.1; u.position.set(20 + Math.cos(a) * (60 + i * 8), 26 + i * 7 + Math.sin(time + i) * 2, 140 + Math.sin(a) * 120); u.rotation.set(0.15, time, 0); });
      man.position.set(30 + Math.sin(time * 0.1) * 6, 15 + Math.sin(time * 0.4) * 2, 112); man.rotation.set(time * 0.13, time * 0.2 + 2, 0.4);
    },
  };
}
