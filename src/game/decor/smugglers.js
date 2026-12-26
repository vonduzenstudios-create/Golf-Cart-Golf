// Smuggler's Grotto scenery: dripstone, rock arches and lanterns, glowing crystals, the underground river and its whirlpool,
// the chasm with its hanging cage, and the vault with its portcullis, gold and bony guard. Colliders live in
// shared/courses/smugglers.js; this only draws.
import * as THREE from 'three';
import { Kit, build, many, pipes, walls, merge, mat4, solidsOf, drawMovers, flames, hash, liquid, glowMat, specks, of } from '../puzzle-kit.js';
import { PLANK, DARK, BONE, ROPE, IRON, barrel, skullFace, lantern, crate, chest, hoard, sloop, bones } from '../pirate-kit.js';
import { crowd } from '../crowd.js';

const ROCK = ['#5b7083', '#4f6375', '#667c8e', '#465868'], WET = ['#8fa8ae', '#7f989f', '#9db5b8'], GLOW = ['#4df3ff', '#b57dff', '#5dffb0'];
/** A dripstone hanging from y = 0 down to -h, ringed like the real thing. */
const drip = (k, x, y, z, r, h, c = 0) => k.lathe(x, y, z, [[0, -h], [r * 0.28, -h * 0.72], [r * 0.4, -h * 0.66], [r * 0.52, -h * 0.4], [r * 0.7, -h * 0.34], [r * 0.85, -h * 0.1], [r * 1.25, 0.2]], WET[c % 3], 9);
const stand = (k, x, y, z, r, h, c = 0) => k.lathe(x, y - 0.3, z, [[r * 1.3, 0], [r * 1.05, h * 0.12], [r * 0.95, h * 0.3], [r * 0.72, h * 0.36], [r * 0.6, h * 0.62], [r * 0.36, h * 0.68], [0, h * 1.05]], WET[c % 3], 9);

/** The roof of the great cave: a rough dome far overhead, hung with dripstone. */
function roof(course) {
  const B = course.bounds, x = (B.minX + B.maxX) / 2, z = (B.minZ + B.maxZ) / 2, R = 230;
  const geo = new THREE.SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), k = 0.94 + hash(Math.round(v.x * 40), Math.round(v.z * 40 + v.y * 90)) * 0.12; p.setXYZ(i, v.x * k * R, v.y * k * 88, v.z * k * R); }
  const kit = new Kit();
  kit.add(geo, (a, y, b) => ['#1c3a4b', '#1f4152', '#193545'][Math.floor(hash(Math.round(a), Math.round(b)) * 3)]);
  for (let i = 0; i < 70; i++) { const a = i * 2.4, q = 20 + Math.sqrt(i / 70) * 180, s = 3 + hash(i, 1) * 5; kit.add(new THREE.ConeGeometry(s, s * (4 + hash(i, 2) * 4), 7), i % 2 ? '#27495a' : '#21404f', mat4(Math.cos(a) * q, 88 * Math.sqrt(1 - (q / R) ** 2) - 6, Math.sin(a) * q, Math.PI, 0, 0)); }
  const m = new THREE.Mesh(merge(kit.parts), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }));
  m.position.set(x, -4, z);
  return m;
}

/** A rock arch over the lane at (x, z), the lane running along `yaw`, `w` metres to either side. */
function arch(k, course, x, z, yaw, w, i) {
  const y = course.floor(x, z);
  k.within(mat4(x, y, z, 0, yaw, 0), () => {
    const n = 11, at = (j) => { const a = (j / n) * Math.PI; return [Math.cos(a) * (w + 5.4), Math.sin(a) * 17 - 1, (hash(j, i) - 0.5) * 2]; };
    for (let j = 0; j <= n; j++) { const [ax, ay, az] = at(j), r = 2.7 + hash(j, i + 4) * 1.1; k.add(new THREE.IcosahedronGeometry(r, 1), ROCK[(j + i) % 4], mat4(ax, ay, az, j, i + j, 0, 1.1, 1, 1.25)); }
    for (let j = 2; j < n - 1; j++) { const [ax, ay] = at(j + 0.5); drip(k, ax, ay - 1.7, (hash(j, i + 9) - 0.5) * 2, 0.55 + hash(j, i) * 0.3, 1.4 + hash(i, j) * 1.7, j); }
    lantern(k, (i % 2 ? 1 : -1) * w * 0.5, 12.6, 0, 1.25);
    k.cyl((i % 2 ? 1 : -1) * w * 0.5, 13.6, 0, 0.05, 0.05, 2, IRON, 5);
  });
}

/** A flat ribbon of water along a path, with flecks that run down it. */
function stream(course, pts, w, lift) {
  const pos = [], N = pts.length, group = new THREE.Group();
  const side = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  const wide = (i) => w * Math.min(1, 0.25 + Math.min(i, N - 1 - i) * 0.3); // rounded ends
  const v = (i, s) => { s *= wide(i) / w; const x = pts[i][0] + side[i][0] * s * w, z = pts[i][1] + side[i][1] * s * w; return [x, course.heightAt(x, z) + lift, z]; };
  for (let i = 0; i < N - 1; i++) for (const [a, b] of [[-1, 0], [0, 1]]) { const p = v(i, a), q = v(i, b), r = v(i + 1, a), s = v(i + 1, b); pos.push(...p, ...q, ...r, ...q, ...s, ...r); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, glowMat('#2492b8', 0.3, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.receiveShadow = true;
  const L = pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0), n = 64;
  const f = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.24, 1.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#bdf6ff', polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), n);
  f.frustumCulled = false; group.add(m, f);
  const spot = (d) => { for (let i = 0; i < N - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); if (d <= l || i === N - 2) { const u = Math.min(1, d / l); return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u, Math.atan2(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1])]; } d -= l; } return [0, 0, 0]; };
  return { group, update(t) {
    for (let i = 0; i < n; i++) {
      const d = (hash(i, 1) * L + t * (9 + hash(i, 2) * 5)) % L, [x, z, yaw] = spot(d), o = (hash(i, 3) - 0.5) * 2 * (w - 1), X = x + Math.cos(yaw) * o, Z = z - Math.sin(yaw) * o;
      f.setMatrixAt(i, mat4(X, course.heightAt(X, Z) + lift + 0.06, Z, 0, yaw, 0, Math.max(0.01, Math.min(1, d / 5, (L - d) / 5))));
    }
    f.instanceMatrix.needsUpdate = true;
  } };
}

/** The whirlpool: a turning spiral of foam with a dark eye. */
function whirlpool(P, y) {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d'); g.translate(512, 512);
  const fill = g.createRadialGradient(0, 0, 60, 0, 0, 510); fill.addColorStop(0, '#0a3550'); fill.addColorStop(0.45, '#1b7ea6'); fill.addColorStop(1, '#2ea6c8');
  g.fillStyle = fill; g.beginPath(); g.arc(0, 0, 510, 0, 7); g.fill();
  g.lineCap = 'round';
  for (let k = 0; k < 7; k++) for (let i = 0; i < 60; i++) {
    if (hash(k, i >> 2) < 0.24) continue;
    const at = (j) => { const u = j / 60, a = k * 0.8976 + u * 4.6, r = 90 + (1 - u) ** 1.25 * 400; return [Math.cos(a) * r, Math.sin(a) * r]; };
    g.strokeStyle = i % 9 < 5 ? '#d8fbff' : '#7fdcf0'; g.lineWidth = 5 + (1 - i / 60) * 11; g.globalAlpha = 0.85; g.beginPath(); g.moveTo(...at(i)); g.lineTo(...at(i + 1)); g.stroke();
  }
  g.globalAlpha = 1; g.fillStyle = '#04121f'; g.beginPath(); g.arc(0, 0, 512 * (P.eye / P.water), 0, 7); g.fill();
  g.strokeStyle = '#e9feff'; g.lineWidth = 12; g.stroke();
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.CircleGeometry(P.water, 64), new THREE.MeshBasicMaterial({ map, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }));
  m.rotation.x = -Math.PI / 2; m.position.set(P.x, y + 0.1, P.z);
  return { group: m, update(t) { m.rotation.z = t * 0.9; } };
}

function crystals(course) {
  const group = new THREE.Group(), list = [];
  const cluster = (k, n, r, h, seed) => {
    for (let i = 0; i < n; i++) { const a = i * 2.4 + seed, q = i ? r * (0.45 + hash(i, seed) * 0.4) : 0, s = i ? 0.45 + hash(i, seed + 2) * 0.35 : 1; k.within(mat4(Math.cos(a) * q, 0, Math.sin(a) * q, Math.sin(a) * 0.35 * (i ? 1 : 0), a, -Math.cos(a) * 0.35 * (i ? 1 : 0)), () => k.cyl(0, h * s * 0.42, 0, r * 0.42 * s, r * 0.5 * s, h * s * 0.84, '#ffffff', 6).add(new THREE.ConeGeometry(r * 0.42 * s, h * s * 0.3, 6), '#ffffff', mat4(0, h * s * 0.99, 0))); }
  };
  // In play: they flash and throw a ball back. Beyond the walls: just for the light.
  course.posts.forEach((p, i) => list.push([p.x, p.y, p.z, p.r * 1.25, 4.2, i]));
  for (const [i, [x, z]] of [[13.5, 12], [-14, 40], [16, 66], [-24.6, 84], [24, 78], [0, 130], [5, 116], [-46, 126], [48, 134], [-34, 178], [-20, 204], [34, 176], [60, 220], [104, 196], [73, 140], [102, 128], [118, 78], [70, 98], [88, 48.6], [109, 58]].entries()) list.push([x, course.heightAt(x, z) - 0.4, z, 1.6 + hash(i, 5), 4.5 + hash(i, 6) * 3.5, i + 9]);
  const mats = GLOW.map((c) => glowMat(c, 0.6));
  for (const [x, y, z, r, h, i] of list) {
    const k = new Kit(); cluster(k, 6, r, h, i);
    const geo = merge(k.parts); geo.deleteAttribute('color');
    const m = new THREE.Mesh(geo, mats[i % 3]); m.position.set(x, y, z); m.castShadow = true; group.add(m);
  }
  return { group, update(t) { mats.forEach((m, i) => { m.emissiveIntensity = 0.55 + Math.sin(t * 1.6 + i * 2) * 0.2; }); } };
}

function chasm(course) {
  const B = course.bridge, C = course.chasm, group = new THREE.Group();
  group.add(build((k) => {
    for (let i = 0; i < 14; i++) k.box(88, 0.03, C.z0 - 0.4 + i * 0.98, 8, 0.24, 0.86, PLANK[i % 4], 0, (hash(i, 2) - 0.5) * 0.06);
    for (const x of [B.x0, B.x1]) {
      for (const z of [C.z0 - 1, C.z1 + 1]) k.cyl(x, 1.2, z, 0.28, 0.34, 3.2, DARK, 8).ball(x, 2.9, z, 0.38, BONE).torus(x, 2.2, z, 0.36, 0.1, ROPE);
      for (const [a, b] of [[2.4, 1.6], [1.2, 0.6]]) k.tube([[x, a, C.z0 - 1], [x, b, 162], [x, a, C.z1 + 1]], 0.09, ROPE, 12, 5);
    }
    // The beam the cage hangs from.
    k.within(mat4(88, 0, 162), () => {
      for (const s of [-1, 1]) k.cyl(s * 13.4, 5.6, 0, 0.5, 0.7, 16, DARK, 10, 0, 0, s * 0.08).tube([[s * 13, 9, 0], [s * 9, 13.2, 0]], 0.3, DARK, 4, 6);
      k.cyl(0, 13.4, 0, 0.55, 0.55, 27, PLANK[0], 12, 0, 0, Math.PI / 2).torus(0, 13.2, 0, 0.75, 0.2, IRON, 0, Math.PI / 2);
    });
    for (let i = 0; i < 22; i++) { const s = i % 2, x = 76 + (i >> 1) * 2.4; if (x > B.x0 - 1.4 && x < B.x1 + 1.4) continue; k.add(new THREE.DodecahedronGeometry(0.8 + hash(i) * 0.5), ROCK[i % 4], mat4(x, -0.5, s ? C.z0 - 0.2 : C.z1 + 0.2, i, i * 2, 0, 1, 0.7, 1)); }
  }));
  const w = liquid({ x0: C.x0, x1: C.x1, z0: C.z0, z1: C.z1 }, -3.1, { color: '#1b7ea6', fleck: '#bdf6ff', flow: [3, 0] });
  group.add(w.group);
  return { group, update: w.update };
}

function vault(course) {
  const V = course.vault, G = course.gate, group = new THREE.Group();
  group.add(build((k) => {
    // Gatehouse cut from the rock, with a skull over the way in.
    for (const d of of(course, 'gatewall')) for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) k.round(d.x + (c - 1) * d.hx * 0.66 + (r % 2 ? 0.3 : -0.3), 0.75 + r * 1.5, d.z, d.hx * 0.68, 1.46, 2.5 + hash(r, c) * 0.3, 0.14, ROCK[(r * 2 + c) % 4]);
    k.round(V.x, 10, G.z, 14, 2.4, 3, 0.3, ROCK[2]).within(mat4(V.x, 12.6, G.z + 0.6), () => skullFace(k, 2.2));
    for (const s of [-1, 1]) k.box(V.x + s * (G.hw + 0.25), 4.5, G.z, 0.6, 9, 2.8, IRON).within(mat4(V.x + s * 4, 12, G.z + 0.8, 0, 0, s * 0.8), () => k.rod([0, -3, 0], [0, 2.4, 0], 0.26, BONE));
    for (const p of solidsOf(course, 'heap')) k.within(mat4(p.x, 0, p.z, 0, 0, 0, 1, 1.7, 1), () => hoard(k, p.r + 0.7, p.x));
    for (const [x, z, a] of [[70, 58, 0.7], [107, 74, -1.4], [81, 53.4, 0.2], [98, 54, -0.3]]) k.within(mat4(x, 0.4, z, 0, a, 0, 1.4), () => chest(k));
    k.within(mat4(114, 1, 88, 0, -1.2, 0), () => hoard(k, 6, 3)).within(mat4(62, 1, 70, 0, 1, 0), () => hoard(k, 6, 7));
  }));
  return { group };
}

export default function build_(course) {
  const group = new THREE.Group(), P = course.pool;
  // Lane walls: water-worn stones with a glowing seam of moss along the top.
  const stone = merge([...[-0.68, 0, 0.68].map((z, i) => new Kit().round(0, -0.12, z, 2.1 + (i % 2) * 0.5, 1.9, 0.72, 0.16, ROCK[i]).parts[0]), new Kit().round(0, 0.84, 0, 1.7, 0.34, 2.04, 0.1, '#5fd6a8').parts[0]]);
  group.add(walls(course, ['lanewall', 'bank'], stone));
  group.add(many(solidsOf(course, 'fang').map((p, i) => [p.x, 9, p.z, i]), (k) => { stand(k, 0, 0, 0, 1.3, 4.6); stand(k, 0.9, 0, 0.5, 0.55, 2, 1); }));
  const S = solidsOf(course, 'splitter')[0];
  group.add(build((k) => {
    stand(k, S.x, S.y - S.hh, S.z, 3.6, 11, 1); for (const [a, r, h] of [[0.4, 1.4, 4], [2.4, 1.6, 5], [4.3, 1.3, 3.4]]) stand(k, S.x + Math.cos(a) * 3, S.y - S.hh, S.z + Math.sin(a) * 3, r, h, 2);
    // Arches over the passages.
    const spots = [];
    for (const [pts, w, f] of [[course.dry, 8, 0.5], [course.river, 8, 0.36], [course.long, 10, 0.25], [course.long, 10, 0.5]]) { const i = Math.round(f * (pts.length - 2)), a = pts[i], b = pts[i + 1]; spots.push([a[0], a[1], Math.atan2(b[0] - a[0], b[1] - a[1]), w]); }
    spots.forEach(([x, z, yaw, w], i) => arch(k, course, x, z, yaw, w, i));
    // Tall dripstone columns on the rock, and the smugglers' stores by the way in.
    let n = 0;
    for (let i = 0; i < 900 && n < 46; i++) { const B = course.bounds, x = B.minX + hash(i, 11) * (B.maxX - B.minX), z = B.minZ + hash(i, 12) * (B.maxZ - B.minZ), d = course.out(x, z); if (d < 5 || d > 22 || !course.maskAt(x, z)) continue; stand(k, x, course.heightAt(x, z), z, 1 + hash(i, 13) * 1.7, 4 + hash(i, 14) * 8, n++); }
    for (const [x, z, s] of [[14.4, -8, 2.6], [14.6, -4.4, 2], [-14.4, 3, 2.6], [30, 90, 2.4], [66, 218, 2.4]]) crate(k, x, course.heightAt(x, z) - 0.5, z, s, x, z & 3);
    for (const [x, z] of [[14, 0], [15, 3], [-14, -1], [-15.4, -4], [70, 217], [-23, 74], [-25, 77]]) k.within(mat4(x, course.heightAt(x, z) - 0.2, z), () => barrel(k, x & 3));
  }, { outline: 0.07 }));
  // A smugglers' boat run up on the ledge behind the tee.
  const boat = build((k) => sloop(k, { sails: ['#3a3440', '#2c2733'], stripe: '#2fd0d8', furled: true }), { side: THREE.DoubleSide, outline: 0.05 });
  boat.position.set(-27, course.floor(0, -8) + 5.4, -6); boat.rotation.set(0, 0.5, 0.16); boat.scale.setScalar(1.1); group.add(boat);
  const parts = [stream(course, course.river, 6.6, 0.12), whirlpool(P, course.floor(P.x, P.z)), crystals(course), chasm(course), vault(course)];
  group.add(...parts.map((p) => p.group));
  const fire = flames([[88 - 7, 5.6, course.gate.z - 2, 1.1], [88 + 7, 5.6, course.gate.z - 2, 1.1], [88 - 7, 5.6, course.gate.z + 2, 1.1], [88 + 7, 5.6, course.gate.z + 2, 1.1]]);
  group.add(fire.mesh, build((k) => { for (const s of [-1, 1]) for (const e of [-1, 1]) k.lathe(88 + s * 7, 4.7, course.gate.z + e * 2, [[0.15, -1.2], [0.25, 0], [0.75, 0.5], [0.8, 0.9], [0, 0.9]], IRON, 10); }));
  // Pools of lantern light.
  for (const [x, y, z] of [[0, 17, 23], [0, 15, 78], [88, 9, 122], [88, 12, 76]]) { const l = new THREE.PointLight('#ffc27a', 260, 46, 1.5); l.position.set(x, y, z); group.add(l); }
  const motes = specks({ n: 260, box: [-50, 120, 1, 22, -10, 215], color: '#8ff7e6', size: 0.34, speed: 0.4, sway: 1.4, opacity: 0.75 });
  group.add(motes.pts);
  const pose = drawMovers(course, group, {
    dripstone: () => build((k) => { drip(k, 0, 6, 0, 1.45, 7.9); drip(k, 0.8, 6, 0.4, 0.6, 5, 1); k.cyl(0, 36, 0, 0.09, 0.09, 60, IRON, 5); }),
    cage: () => build((k) => {
      k.cyl(0, -4.4, 0, 0.1, 0.1, 8.6, IRON, 6).cyl(0, -12.4, 0, 1.6, 1.6, 0.3, IRON, 14).lathe(0, -9.6, 0, [[1.6, 0], [1.3, 0.5], [0.4, 0.9], [0, 0.95]], IRON, 14);
      for (let i = 0; i < 10; i++) k.cyl(Math.cos(i * 0.628) * 1.5, -11, Math.sin(i * 0.628) * 1.5, 0.08, 0.08, 2.9, IRON, 5);
      k.torus(0, -10.8, 0, 1.52, 0.09, IRON).within(mat4(0, -12.2, 0, 0, 0.5, 0, 0.44), () => bones(k));
    }),
    portcullis: () => build((k) => {
      const w = course.gate.hw;
      for (let i = -4; i <= 4; i++) k.box(i * (w / 4.4), 0, 0, 0.36, 4, 0.5, IRON).add(new THREE.ConeGeometry(0.3, 0.7, 4), IRON, mat4(i * (w / 4.4), -2.1, 0, Math.PI));
      for (const y of [-1.2, 0.2, 1.6]) k.box(0, y, 0, w * 2, 0.34, 0.6, '#4a4d58');
    }),
    oars: () => build((k) => {
      k.within(mat4(0, -1.5, 0), () => { k.cyl(0, 0.35, 0, 1.5, 1.7, 0.7, PLANK[1], 16); k.within(mat4(0, 0.6, 0, 0, 0, 0, 1.15), () => bones(k)); });
      for (const s of [-1, 1]) { k.cyl(s * 3.8, 0, 0, 0.24, 0.24, 6.4, PLANK[2], 8, 0, 0, Math.PI / 2).round(s * 6.5, 0, 0, 2.6, 1.6, 0.34, 0.14, PLANK[2]).rod([s * 1.55, 3.7, 0], [s * 2.3, 2.1, 0.5], 0.2, BONE).rod([s * 2.3, 2.1, 0.5], [s * 2.6, 0.2, 0.1], 0.18, BONE).ball(s * 2.6, 0.2, 0.1, 0.4, BONE); }
      k.lathe(0, 4.9 + 0.6, 0.1, [[1.9, 0], [2, 0.2], [0.95, 0.35], [0.85, 1.1], [0, 1.2]], '#1d1d22', 14).torus(0, 5.9, 0.1, 0.95, 0.12, '#d9a520');
    }),
  });
  const tubes = pipes({ portals: course.portals.map((p) => ({ ...p, y: -60 })) }, { rim: false }); // the eye is part of the whirlpool; only its way out is marked
  group.add(tubes.group, roof(course));
  const Y = (x, z) => course.heightAt(x, z), who = (id, x, z, ry, hop) => ({ id, x, y: Y(x, z), z, ry, s: 1.25, hop });
  const people = crowd([who('pirate', 14, 8, -1.8), who('pirate-cheer', -14, 12, 1.6, true), who('pirate-sword', 24, 100, -1.2), who('pirate-cheer', -31.5, 184, 1.8, true), who('pirate', -31, 172, 1.5), who('explorer', 99.6, 146, -1.5), who('pirate-cheer', 75.6, 112, 1.5, true), who('pirate', 100.6, 112, -1.6)]);
  group.add(people.group);
  return { group, update(time, tick) { pose(time, tick ?? time * 60); tubes.update(time); fire.update(time); motes.update(time); people.update(time); for (const p of parts) p.update?.(time); } };
}
