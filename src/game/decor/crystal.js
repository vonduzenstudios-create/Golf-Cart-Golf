// Crystal Cavern scenery: the cave roof, crystal mirrors, glowing crystals and mushrooms, and a mine cart track.
// Colliders live in shared/courses/crystal.js; this only draws.
import * as THREE from 'three';
import { cyl, cone, ico, box, vary, instances, drawDecks, drawProps, specks, solidMesh, vcolMat, paint, merge, mat4, glowMat, limb } from '../wild-kit.js';

const GEMS = ['#ff6ae0', '#54e8ff', '#a98bff', '#7dffb0'];
const MIRROR = ['#54e8ff', '#ff6ae0', '#ffd257'];

const shard = (r, h) => merge([paint(cyl(r, r * 0.8, h * 0.72, 6), '#ffffff', mat4(0, h * 0.36, 0)), paint(cone(r, h * 0.28, 6), '#ffffff', mat4(0, h * 0.86, 0))]);
function cluster(k) {
  const parts = [shard(0.55, 3.4)];
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + k, t = 0.45 + vary(i, k) * 0.3;
    parts.push(shard(0.28 + vary(i, k + 1) * 0.16, 1.5 + vary(i, k + 2) * 1.3).applyMatrix4(mat4(Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4, Math.sin(a) * t, 0, -Math.cos(a) * t)));
  }
  return merge(parts);
}

export default function build(course) {
  const group = new THREE.Group(), mat = vcolMat(), B = course.bounds;
  const cx = (B.minX + B.maxX) / 2, cz = (B.minZ + B.maxZ) / 2;

  // Walls: cut stone with a glowing seam along the top.
  group.add(drawDecks(course, 'bumperwall', paint(box(2, 2, 2.02), (x, y, z) => ((Math.floor((y + 1) * 1.5) + (z > 0 ? 1 : 0)) % 2 ? '#6a5c94' : '#5d5085')), mat));
  group.add(drawDecks(course, 'bumperwall', paint(box(1.3, 0.12, 2.04), '#ffffff', mat4(0, 0.98, 0)), glowMat('#7de8ff', 0.6)));

  // Mirrors: a row of tall polished crystals per corner, each corner its own colour.
  const face = merge([paint(box(2, 2, 2.02), '#ffffff'), paint(box(2.6, 1.9, 0.14), '#ffffff', mat4(0, 0, 0))]);
  const tip = merge([paint(cone(1, 1, 4), '#ffffff', mat4(0, 0.5, 0, 0, Math.PI / 4))]);
  const mirrorMats = MIRROR.map((c) => glowMat(c, 0.35));
  MIRROR.forEach((c, k) => {
    const own = course.decks.filter((d) => d.mirror === k);
    group.add(instances(own, face, mirrorMats[k], (d) => ({ x: d.x, y: d.y, z: d.z, rot: d.yaw, s: [d.hx, d.hy, d.hz] })));
    group.add(instances(own, tip, mirrorMats[k], (d, i) => ({ x: d.x, y: d.y + d.hy - 0.05, z: d.z, rot: d.yaw, s: [0.9, 1.2 + vary(i, k) * 2.4, 1.75] })));
    const mid = own[Math.floor(own.length / 2)];
    const l = new THREE.PointLight(c, 130, 46, 1.5), C = course.corners[k];
    l.position.set(mid.x - C.nx * 5, mid.y + 5, mid.z - C.nz * 5);
    group.add(l);
  });

  const gemMats = GEMS.map((c) => glowMat(c, 0.42));
  group.add(drawProps(course, 'crystals', GEMS.map((_, k) => cluster(k)), gemMats));
  const caps = GEMS.map((_, k) => merge([paint(cyl(0.14, 0.2, 1.2, 6), '#ffffff', mat4(0, 0.5, 0)), paint(ico(0.75, 1), '#ffffff', mat4(0, 1.2, 0, 0, 0, 0, 1, 0.55, 1)), paint(ico(0.4, 1), '#ffffff', mat4(0.75, 0.65, 0.3, 0, k, 0, 1, 0.6, 1)), paint(cyl(0.08, 0.1, 0.7, 5), '#ffffff', mat4(0.75, 0.25, 0.3))]));
  group.add(drawProps(course, 'glowcap', caps, GEMS.map((c) => glowMat(c, 0.6)), { shadow: false }));
  const spike = merge([paint(cone(1.1, 3.2, 7), '#6a5c94', mat4(0, 1.6, 0)), paint(cone(0.6, 1.7, 6), '#5d5085', mat4(1, 0.8, 0.3))]);
  group.add(drawProps(course, 'stalagmite', [spike], mat));

  // Pins: a fat crystal in a brass collar.
  const pins = course.props.filter((p) => p.kind === 'crystalpin');
  GEMS.forEach((c, k) => {
    const own = pins.filter((p) => p.v % GEMS.length === k);
    if (own.length) group.add(instances(own, shard(1, 1), gemMats[k], (p) => ({ x: p.x, y: p.y - 0.3, z: p.z, s: [p.r, p.high + 0.9, p.r] })));
  });
  group.add(instances(pins, merge([paint(cyl(1.12, 1.25, 0.5, 8), '#c9a35a')]), mat, (p) => ({ x: p.x, y: p.y + 0.2, z: p.z, s: [p.r, 1, p.r] })));

  // The roof: a rough dome with stalactites and crystals hanging from it, and rock sides that close the cave off.
  const R = 128;
  const dome = new THREE.SphereGeometry(R, 26, 12, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const dp = dome.attributes.position, seen = new Map();
  for (let i = 0; i < dp.count; i++) {
    const key = `${dp.getX(i).toFixed(1)},${dp.getY(i).toFixed(1)},${dp.getZ(i).toFixed(1)}`;
    if (!seen.has(key)) seen.set(key, 0.9 + vary(seen.size, 7) * 0.16);
    const s = seen.get(key);
    dp.setXYZ(i, dp.getX(i) * s, dp.getY(i) * s * 0.62, dp.getZ(i) * s * 1.12);
  }
  const roof = new THREE.Mesh(paint(dome, (x, y, z) => (vary(Math.round(x + z), 3) > 0.5 ? '#3a2f63' : '#332a58')), vcolMat({ side: THREE.BackSide }));
  roof.position.set(cx, 0, cz);
  group.add(roof);
  const hang = Array.from({ length: 90 }, (_, i) => { const a = vary(i, 1) * Math.PI * 2, r = Math.sqrt(vary(i, 2)) * 92; return { x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r * 1.1, y: Math.sqrt(1 - (r / R) ** 2) * R * 0.62 * 0.95 + 1, s: 2 + vary(i, 3) * 3.4 }; });
  const down = (h) => ({ x: h.x, y: h.y, z: h.z, q: { x: 1, y: 0, z: 0, w: 0 }, s: [h.s, h.s * 1.7, h.s] });
  group.add(instances(hang.slice(20), spike, mat, down, { shadow: false }));
  GEMS.forEach((_, k) => group.add(instances(hang.slice(k * 5, k * 5 + 5), cluster(k), gemMats[k], down, { shadow: false })));

  // An old mine track on a trestle crosses high over the lane, with a cart full of gems trundling along it.
  const T = { y: 25, z: 84, x0: -46, x1: 94 }, track = [];
  for (const s of [-1, 1]) track.push(paint(box(T.x1 - T.x0, 0.25, 0.25), '#9aa3b8', mat4((T.x0 + T.x1) / 2, T.y, T.z + s * 1.1)));
  for (let x = T.x0; x <= T.x1; x += 2) track.push(paint(box(0.5, 0.25, 3.4), '#7a5a3a', mat4(x, T.y - 0.25, T.z)));
  for (const x of [-20, 6, 24, 74]) for (const s of [-1, 1]) {
    const y0 = course.heightAt(x, T.z + s * 3) - 1, h = T.y - y0;
    track.push(limb([[x, y0, T.z + s * 3, 0.3], [x, T.y - 0.4, T.z + s * 1.1, 0.3]], '#6b4d30', 5));
    track.push(paint(box(0.3, 0.3, 4.6), '#7a5a3a', mat4(x, y0 + h * 0.5, T.z, 0.35 * s)));
  }
  group.add(solidMesh(track));
  const tub = new THREE.Group();
  tub.add(solidMesh([
    paint(cyl(1.9, 1.4, 1.7, 4), '#8a94a8', mat4(0, 1.5, 0, 0, Math.PI / 4, 0, 1.25, 1, 0.9)),
    ...[[-1, -1.1], [1, -1.1], [-1, 1.1], [1, 1.1]].map(([x, z]) => paint(cyl(0.45, 0.45, 0.2, 10), '#3b4152', mat4(x, 0.5, z, Math.PI / 2))),
  ]));
  GEMS.forEach((_, k) => { const m = new THREE.Mesh(shard(0.4, 1.4), gemMats[k]); m.position.set(-1 + k * 0.65, 2.1, (k % 2) * 0.7 - 0.35); m.rotation.z = 0.5 - k * 0.3; tub.add(m); });
  group.add(tub);

  const motes = specks({ n: 260, box: [B.minX + 30, B.maxX - 20, 0, 44, B.minZ + 40, B.maxZ - 20], color: 0xb9f4ff, size: 0.28, speed: 0.6, sway: 1.6, opacity: 0.8, additive: true });
  group.add(motes.pts);
  const cup = new THREE.PointLight(0x7dffb0, 90, 40, 1.5);
  cup.position.set(course.hole.x - 4, 8, course.hole.z + 4);
  group.add(cup);

  return {
    group,
    update(t) {
      mirrorMats.forEach((m, k) => { m.emissiveIntensity = 0.34 + 0.12 * Math.sin(t * 1.6 + k * 2); });
      gemMats.forEach((m, k) => { m.emissiveIntensity = 0.42 + 0.12 * Math.sin(t * 1.1 + k * 1.6); });
      const u = (t * 0.035) % 1, back = u > 0.5, k = back ? 2 - u * 2 : u * 2;
      tub.position.set(T.x0 + 4 + (T.x1 - T.x0 - 8) * k, T.y + 0.1 + Math.abs(Math.sin(t * 9)) * 0.05, T.z);
      motes.update(t);
    },
  };
}
