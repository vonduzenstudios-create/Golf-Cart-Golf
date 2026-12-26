// Witch's Hollow scenery: giant toadstools, the great cauldron and the witch on her rounds, the bog with its log bridge,
// a hut on hen's feet, the witch's cat, an enchanted broom and a ring of rune stones. Colliders live in
// shared/courses/witch.js; this only draws.
import * as THREE from 'three';
import { Kit, build, banks, pipes, walls, slab, merge, mat4, of, specks, drawMovers, drawProps, flames, hash, liquid, deckMat, glowMat, vcolMat } from '../puzzle-kit.js';
import { carpet, ink2d } from '../wild-kit.js';
import { label, words, puffs } from '../household-kit.js';
import { batFlock, candle, limb, tree } from '../haunted-kit.js';
import { portalExit } from '../../../shared/portals.js';

const BARK = ['#5d4433', '#6f523c', '#4a3529'], RING = '#c9a06a', MOSS = '#6fa04a', MOSS2 = '#86b852', IRON = '#2b2f36', IRON2 = '#3c424c';
const STONE = ['#76857c', '#8b9a8f', '#626f69'], PURPLE = '#6a3f8f', DARK = '#1d1626', GLOW = '#ffd25a', CREAM = '#f3ead2', STRAW = ['#c9a14a', '#b58d3c', '#d8b560'];
const CAPS = ['#d8434e', '#8f4fd0', '#e0843a'];

/** A toadstool standing on the origin: cap radius r, h tall. Spots and gills go to `lit`. */
function toadstool(k, lit, r, h, cap, spots = 9) {
  k.lathe(0, -0.2, 0, [[r * 0.62, 0], [r * 0.42, h * 0.25], [r * 0.36, h * 0.55], [r * 0.5, h * 0.78]], CREAM, 12);
  k.torus(0, h * 0.5, 0, r * 0.42, r * 0.09, '#e2d5b4');
  k.lathe(0, h * 0.72, 0, [[r * 0.4, 0.04], [r * 1.18, -0.05], [r * 1.24, h * 0.07], [r * 1.05, h * 0.26], [r * 0.7, h * 0.41], [r * 0.3, h * 0.48], [0, h * 0.5]], cap, 18);
  const on = (a, u) => { const y = h * (0.12 + u * 0.33), q = r * (1.17 - u * u * 0.8); return [Math.cos(a) * q, h * 0.72 + y, Math.sin(a) * q]; };
  for (let i = 0; i < spots; i++) { const p = on(i * 2.4, 0.15 + hash(i, r) * 0.7); k.ball(...p, r * (0.13 + hash(i, 3) * 0.1), CREAM, 0.7); }
  if (lit) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; lit.box(Math.cos(a) * r * 0.78, h * 0.72 - 0.04, Math.sin(a) * r * 0.78, r * 0.7, 0.07, 0.09, '#c8ff8a', 0, -a); }
}

function hat(k, y, s = 1, tilt = 0.12) {
  k.within(mat4(0, y, 0, tilt, 0, 0, s), () => {
    k.cyl(0, 0.05, 0, 1.15, 1.25, 0.1, DARK, 18).add(limb([[0, 0.05, 0, 0.72], [0, 0.6, -0.02, 0.52], [0, 1.2, -0.14, 0.3], [0, 1.7, -0.42, 0.16], [0, 1.95, -0.85, 0.03]], '#33244a', 12), '#33244a');
    k.cyl(0, 0.2, 0, 0.72, 0.76, 0.22, '#c25bff', 14).box(0, 0.2, 0.75, 0.34, 0.3, 0.06, GLOW);
  });
}
/** A besom, bristles toward -z, handle along z. */
function besom(k, len, s = 1) {
  k.rod([0, 0, -len / 2], [0, 0, len / 2], 0.13 * s, BARK[1]);
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.12 + hash(i) * 0.28; k.add(limb([[0, 0, -len / 2 + 0.4 * s, 0.12 * s], [Math.cos(a) * r * s, Math.sin(a) * r * s, -len / 2 - 0.9 * s, 0.15 * s], [Math.cos(a) * r * 1.8 * s, Math.sin(a) * r * 1.8 * s, -len / 2 - 2.3 * s, 0.03 * s]], STRAW[i % 3], 5), STRAW[i % 3]); }
  k.torus(0, 0, -len / 2 - 0.1 * s, 0.24 * s, 0.09 * s, '#c25bff', 0);
}

function witch() {
  // Faces -z, the way she flies.
  const g = new THREE.Group();
  g.add(build((k) => k.within(mat4(0, 0, 0, 0, Math.PI, 0), () => {
    k.within(mat4(0, -0.35, 0, 0, 0, 0), () => besom(k, 4.2));
    k.lathe(0, -0.5, -0.1, [[1.05, 0], [0.85, 0.5], [0.58, 1.2], [0.5, 1.8], [0.2, 2.1]], PURPLE, 12);
    k.add(limb([[0, 1.3, -0.4, 0.55], [0, 0.9, -1.4, 0.8], [0.2, 1.1, -2.6, 0.5], [-0.1, 0.8, -3.4, 0.05]], '#33244a', 8), '#33244a');
    for (const s of [-1, 1]) k.rod([s * 0.45, 1.35, 0.1], [s * 0.5, 0.4, 1], 0.17, PURPLE).ball(s * 0.45, 0.05, 1.3, 0.2, '#9ecb6a').rod([s * 0.4, -0.3, 0.4], [s * 0.5, -0.95, 0.9], 0.15, '#c25bff').round(s * 0.5, -1.05, 1.1, 0.3, 0.28, 0.75, 0.1, DARK);
    k.ball(0, 2.35, 0.15, 0.62, '#9ecb6a', 1.05).add(new THREE.ConeGeometry(0.16, 0.75, 7), '#8ab85a', mat4(0, 2.25, 0.95, 1.75)).ball(0.1, 2.32, 1.05, 0.08, '#6f9a45');
    for (const s of [-1, 1]) k.ball(s * 0.24, 2.5, 0.68, 0.13, '#fff7c8').ball(s * 0.24, 2.5, 0.78, 0.06, DARK).add(limb([[s * 0.35, 2.7, -0.1, 0.22], [s * 0.62, 2, -0.2, 0.2], [s * 0.7, 1.4, -0.5, 0.03]], '#d9d5e8', 6), '#d9d5e8');
    hat(k, 2.75, 0.85);
  }), { outline: 0.05 }));
  return g;
}

function cauldron(course, fires) {
  const P = course.pot, g = new THREE.Group();
  g.add(build((k) => k.within(mat4(P.x, 0, P.z), () => {
    k.lathe(0, 0.5, 0, [[0, 0], [3.4, 0.05], [4.7, 0.9], [5.4, 2.2], [5.45, 3.4], [4.9, 4.7], [4.5, 5.2], [4.9, 5.6], [4.6, 5.8], [4.1, 5.5]], (x, y) => (y > 4.6 ? IRON2 : Math.floor(y * 1.3) % 2 ? IRON : '#30353d'), 30);
    k.torus(0, 5.7, 0, 4.75, 0.38, IRON2).torus(0, 3.1, 0, 5.45, 0.2, IRON2);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; k.ball(Math.cos(a) * 5.52, 3.1, Math.sin(a) * 5.52, 0.26, '#59606c'); }
    for (const a of [0.6, 2.54, 3.9, 5.5]) k.add(limb([[Math.cos(a) * 3.6, 1.8, Math.sin(a) * 3.6, 0.7], [Math.cos(a) * 4.4, 0.8, Math.sin(a) * 4.4, 0.5], [Math.cos(a) * 4.9, 0, Math.sin(a) * 4.9, 0.55]], IRON2, 8), IRON2);
    for (const s of [-1, 1]) k.torus(s * 5.6, 4, 0, 1.1, 0.24, IRON2, 0, Math.PI / 2);
    // Firewood and embers underneath, and the ladle.
    for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.35; if (Math.abs(Math.sin(a) + 1) < 0.35) continue; k.cyl(Math.cos(a) * 4.3, 0.35, Math.sin(a) * 4.3, 0.32, 0.36, 2.6, BARK[i % 3], 7, Math.PI / 2, 0, a); fires.push([P.x + Math.cos(a) * 4.8, 0.3, P.z + Math.sin(a) * 4.8, 1]); }
  })));
  const brew = new THREE.Mesh(new THREE.CircleGeometry(4.5, 28).rotateX(-Math.PI / 2), glowMat('#7dff4a', 0.8)); brew.position.set(P.x, 6.05, P.z);
  const spoon = build((k) => { k.rod([0, -0.4, 2.6], [0, 7, 4.2], 0.24, BARK[1]); });
  spoon.position.set(P.x, 6, P.z);
  const steam = puffs({ n: 16, x: P.x, y: 6.2, z: P.z, spread: 3.2, rise: 13, size: 1.5, color: '#7dff4a', opacity: 0.35, speed: 0.13 });
  const bubbles = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8), brew.material); g.add(m); return m; });
  const light = new THREE.PointLight('#7dff4a', 90, 42, 1.4); light.position.set(P.x, 8, P.z - 5);
  g.add(brew, spoon, steam.group, light);
  const pipe = course.portals[0], c = new THREE.Color();
  return {
    group: g,
    update(t, tick) {
      c.set(portalExit(pipe, tick).color);
      brew.material.color.copy(c); brew.material.emissive.copy(c); light.color.copy(c);
      steam.group.children.forEach((m) => m.material.color.copy(c)); steam.update(t);
      spoon.rotation.y = t * 1.3;
      bubbles.forEach((m, i) => { const u = (t * (0.5 + hash(i) * 0.4) + hash(i, 2)) % 1, a = i * 2.4, r = 0.8 + hash(i, 5) * 2.9; m.position.set(P.x + Math.cos(a) * r, 5.8 + u * 0.7, P.z + Math.sin(a) * r); m.scale.setScalar(Math.max(0.01, u < 0.85 ? u * 1.2 : (1 - u) * 5)); });
    },
  };
}

function bog(course) {
  const B = course.bog, g = new THREE.Group();
  const water = liquid({ x0: B.x0 + 0.6, x1: B.x1 - 0.6, z0: 76, z1: 90.4 }, -1.1, { color: '#3f6f3a', fleck: '#a9e05c', flow: [0.5, 0.3], n: 40 });
  g.add(water.group, build((k) => {
    // Logs laid side by side, lashed with rope.
    for (let i = 0; i < 24; i++) { const x = 38.6 + i * 1.12; k.cyl(x, -0.42, 95 + (hash(i) - 0.5) * 0.5, 0.58, 0.58, 9.6, BARK[i % 3], 9, Math.PI / 2).cyl(x, -0.42, 90.1 + (hash(i) - 0.5) * 0.5, 0.5, 0.5, 0.1, RING, 9, Math.PI / 2); }
    for (const z of [91.6, 98]) k.box(51.5, 0.16, z, 27, 0.1, 0.3, '#c9b48a');
    for (let i = 0; i < 12; i++) { const x = 42.5 + hash(i, 7) * 19, z = 78 + hash(i, 8) * 11; k.add(new THREE.CylinderGeometry(1.1, 1.1, 0.12, 14, 1, false, 0.4, 5.6), i % 2 ? '#6fae4a' : '#85c257', mat4(x, -1, z, 0, i)); if (i % 3 === 0) k.within(mat4(x, -0.85, z), () => { for (let j = 0; j < 6; j++) k.add(new THREE.ConeGeometry(0.2, 0.75, 5), '#f0a8e0', mat4(Math.cos(j) * 0.25, 0.2, Math.sin(j) * 0.25, Math.sin(j) * 0.7, 0, -Math.cos(j) * 0.7)); k.ball(0, 0.25, 0, 0.2, GLOW); }); }
    for (let i = 0; i < 26; i++) { const x = i % 2 ? 41.5 + hash(i, 1) * 3 : 59 + hash(i, 1) * 4, z = 77.5 + hash(i, 2) * 11; k.cyl(x, 0, z, 0.06, 0.1, 2.6 + hash(i, 3), '#8fae4a', 4, (hash(i, 5) - 0.5) * 0.3); if (i % 3 === 0) k.cyl(x, 1.4, z, 0.18, 0.18, 0.8, '#6b4230', 7); }
    // A frog who has seen it all.
    k.within(mat4(54.5, -0.9, 81, 0, Math.PI + 0.4, 0, 1.25), () => { k.ball(0, 0.55, 0, 0.95, '#7cc24a', 0.75, 1.1).ball(0, 0.35, 0.35, 0.8, '#d6ec9a', 0.6); for (const s of [-1, 1]) k.ball(s * 0.45, 1.2, 0.5, 0.33, '#7cc24a').ball(s * 0.47, 1.28, 0.74, 0.2, GLOW).ball(s * 0.48, 1.28, 0.9, 0.09, DARK).ball(s * 0.95, 0.3, -0.35, 0.5, '#6bb03e', 0.7, 1.4).ball(s * 0.7, 0.05, 0.85, 0.24, '#6bb03e', 0.5, 1.4); });
  }));
  // The springy toadstool that throws you over, and the ring where you land.
  const pad = course.pads[0], cap = new THREE.Group();
  cap.add(build((k) => { k.lathe(0, 0, 0, [[pad.r + 0.3, 0.02], [pad.r + 0.2, 0.2], [pad.r * 0.7, 0.42], [0, 0.5]], '#e0843a', 26); for (let i = 0; i < 8; i++) k.ball(Math.cos(i * 0.785) * 2.6, 0.34, Math.sin(i * 0.785) * 2.6, 0.42, CREAM, 0.35); k.ball(0, 0.48, 0, 0.75, CREAM, 0.25); }));
  cap.position.set(pad.x, 0, pad.z);
  const land = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.2, 8, 34).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e0843a' })); land.position.set(pad.to.x, 0.08, pad.to.z);
  g.add(cap, land);
  return { group: g, update(t) { water.update(t); const s = 1 + Math.sin(t * 5) * 0.05; cap.scale.set(1 / s, s * s, 1 / s); } };
}

function hut(course) {
  const H = course.hut, g = new THREE.Group(), y0 = 11.5;
  g.add(build((k) => {
    // Feathered hips, then a crooked timber house.
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.lathe(s * H.foot, -1.6 + i * 0.75, 0, [[0.9 + i * 0.35, 0], [1.7 + i * 0.3, 0.9], [1.1, 1.6]], STRAW[i], 9);
    k.round(0, 0.6, 0, 15.5, 1, 11.5, 0.2, BARK[2]);
    for (let r = 0; r < 6; r++) for (const [z, s] of [[-4.6, 1], [4.6, 1]]) k.cyl((hash(r, z) - 0.5) * 0.4, 1.7 + r * 1.05, z, 0.56, 0.56, 13.4 - (r > 3 ? 0.4 : 0), BARK[r % 3], 9, 0, 0, Math.PI / 2 + (hash(r, 2) - 0.5) * 0.03);
    for (let r = 0; r < 6; r++) for (const s of [-1, 1]) k.cyl(s * 6, 2.1 + r * 1.05, 0, 0.56, 0.56, 10.6, BARK[(r + 1) % 3], 9, Math.PI / 2);
    for (const s of [-1, 1]) { k.within(mat4(s * 6.2, 7.6, 0, 0, Math.PI / 2, 0), () => { k.slab([[-5.3, 0], [5.3, 0], [0, 5.6]], 0.5, BARK[1]); }); }
    // Thatch in shaggy layers.
    for (const s of [-1, 1]) for (let r = 0; r < 5; r++) for (let i = 0; i < 8; i++) { const u = r / 5; k.within(mat4(-7 + i * 2, 7.6 + u * 5.9, s * (6.2 - u * 6), s * 0.78, 0, 0), () => k.round(0, 0, 0, 2.1, 0.75, 2.5 + hash(i, r) * 0.5, 0.2, STRAW[(i * 3 + r) % 3])); }
    k.rod([-8.2, 13.4, 0], [8.2, 13.1, 0], 0.55, BARK[0]);
    k.within(mat4(4, 12, 2, 0, 0, 0.12), () => { for (let r = 0; r < 5; r++) k.round(0, r * 0.95, 0, 1.9 - (r % 2) * 0.12, 0.92, 1.9 - (r % 2) * 0.12, 0.15, STONE[r % 3]); k.box(0, 4.6, 0, 2.3, 0.4, 2.3, STONE[2]); });
    // Front (toward -z): round window, door and a hanging lantern.
    k.torus(-3, 4.2, -5.25, 1.55, 0.3, PURPLE, 0).box(-3, 4.2, -5.3, 0.18, 3, 0.18, PURPLE).box(-3, 4.2, -5.3, 3, 0.18, 0.18, PURPLE);
    k.round(2.6, 3.4, -5.2, 3, 4.6, 0.4, 0.15, PURPLE).torus(3.5, 3.3, -5.5, 0.24, 0.08, GLOW, 0); for (const x of [1.8, 2.6, 3.4]) k.box(x, 3.4, -5.44, 0.1, 4.2, 0.06, '#523070');
    for (const s of [-1, 1]) k.box(6.65 * s, 5, 0, 0.2, 2.8, 2.8, PURPLE);
    k.rod([-7.3, 6.6, -5.6], [-7.3, 5.2, -5.6], 0.06, IRON).cyl(-7.3, 5, -5.6, 0.2, 0.6, 0.35, IRON, 6);
    // Bunches of herbs along the beam.
    for (let i = 0; i < 7; i++) k.add(new THREE.ConeGeometry(0.35, 1.1, 6), ['#7fae4a', '#b77ad0', '#c9a14a'][i % 3], mat4(-5.4 + i * 1.8, 0, -5.6));
  }, { outline: 0.07 }));
  const inner = new Kit(); inner.cyl(-3, 4.2, -5.12, 1.5, 1.5, 0.12, GLOW, 20, Math.PI / 2).ball(-7.3, 4.4, -5.6, 0.45, GLOW).box(6.8, 5, 0, 0.1, 2.2, 2.2, GLOW).box(-6.8, 5, 0, 0.1, 2.2, 2.2, GLOW);
  g.add(new THREE.Mesh(merge(inner.parts), new THREE.MeshBasicMaterial({ vertexColors: true })));
  const smoke = puffs({ n: 9, x: 4, y: 17, z: 2, spread: 0.8, rise: 11, size: 1, color: '#b7a4d8', opacity: 0.4, speed: 0.12, drift: [3, 0] });
  g.add(smoke.group); g.position.set(H.x, y0, H.z);
  const l = new THREE.PointLight('#ffb84a', 70, 34, 1.5); l.position.set(-3, 0, -8); g.add(l);
  return { group: g, update(t) { g.position.y = y0 + Math.sin(t * 3.14) * 0.35; g.rotation.z = Math.sin(t * 1.57) * 0.035; smoke.update(t); } };
}
const henFoot = () => build((k) => {
  const c = '#e8a33a', d = '#c9812a';
  k.add(limb([[0, 1.2, 0, 0.75], [0, 3, 0.3, 0.55], [0, 5.5, 0.2, 0.55], [0, 9.6, 0, 0.8], [0, 11.5, 0, 0.9]], c, 10), c);
  for (let i = 0; i < 6; i++) k.torus(0, 2.6 + i * 0.95, 0.25 - i * 0.03, 0.56, 0.13, d);
  for (const [a, L] of [[Math.PI, 3.1], [Math.PI - 0.85, 3.5], [Math.PI + 0.85, 3.5], [0, 2]]) { const x = Math.sin(a), z = Math.cos(a); k.add(limb([[0, 1.3, 0, 0.7], [x * L * 0.5, 1.15, z * L * 0.35, 0.62], [x * L, 0.55, z * L * 0.62, 0.6]], c, 8), c).add(new THREE.ConeGeometry(0.34, 1, 7), CREAM, mat4(x * (L + 0.3), 0.4, z * (L * 0.62 + 0.3), Math.cos(a) * 1.5, 0, -Math.sin(a) * 1.5)); }
});

function cat(course) {
  const C = course.cat, g = new THREE.Group(), fur = '#2a2436', soft = '#3a3249';
  g.add(build((k) => {
    k.add(limb([[0, 0, 0.6, 4], [0, 2.4, 0.5, 4.3], [0, 5.2, -0.4, 3.2], [0, 7.6, -1.2, 2.3], [0, 9, -1.4, 1.7]], fur, 16), fur).ball(0, 4.2, -2.6, 1.8, soft, 1.5, 0.7);
    for (const s of [-1, 1]) { k.add(limb([[s * 1.3, 5.2, -2.4, 0.95], [s * 1.3, 2.4, -3.2, 0.8], [s * 1.3, 0.4, -3.4, 0.85]], fur, 9), fur).ball(s * 1.3, 0.3, -3.9, 0.95, soft, 0.7, 1.2).ball(s * 3.4, 1.4, -0.4, 1.9, fur, 0.95, 1.4).ball(s * 3.4, 0.3, -2.4, 0.9, soft, 0.7, 1.3); }
    k.within(mat4(0, 10.4, -1.9, 0.12, 0, 0.1), () => {
      k.ball(0, 0, 0, 2.5, fur, 0.88, 0.92, 1.1).ball(0, -0.75, -1.95, 0.95, soft, 0.7, 0.8, 1.25).ball(0, -0.4, -2.75, 0.26, '#e58ab0', 0.7);
      for (const s of [-1, 1]) { k.within(mat4(s * 1.6, 2.1, 0.1, 0, 0, -s * 0.3), () => { k.add(new THREE.ConeGeometry(0.95, 2.1, 4), fur, mat4(0, 0, 0, 0, Math.PI / 4)).add(new THREE.ConeGeometry(0.55, 1.4, 4), '#b76a94', mat4(0, -0.1, -0.3, 0, Math.PI / 4)); }); for (let w = 0; w < 3; w++) k.rod([s * 0.8, -0.7 + w * 0.12, -2.6], [s * 3.1, -1 + w * 0.5, -2.9], 0.035, CREAM); }
    });
    k.torus(0, 8.6, -1.4, 1.95, 0.24, '#c25bff', Math.PI / 2 + 0.2).ball(0, 8, -3.35, 0.5, GLOW);
    hat(k, 12.4, 1.7, -0.2);
  }, { outline: 0.08 }));
  const eyes = new Kit();
  for (const s of [-1, 1]) eyes.within(mat4(0, 10.4, -1.9, 0.12, 0, 0.1), () => eyes.ball(s * 1.05, 0.35, -2.02, 0.58, '#c8ff4a', 1.05, 0.4));
  const glow = new THREE.Mesh(merge(eyes.parts), new THREE.MeshBasicMaterial({ vertexColors: true }));
  const slit = build((k) => k.within(mat4(0, 10.4, -1.9, 0.12, 0, 0.1), () => { for (const s of [-1, 1]) k.ball(s * 1.03, 0.35, -2.26, 0.4, DARK, 1.1, 0.3, 0.32); }), { outline: 0 });
  g.add(glow, slit); g.position.set(C.x, course.heightAt(C.x, C.z + 8.5) - 0.3, C.z + 8.5);
  return { group: g, update(t) { const b = (t % 5) < 0.16 ? 0.1 : 1; glow.visible = slit.visible = b === 1; g.scale.y = 1 + Math.sin(t * 1.6) * 0.008; } };
}
const catTail = () => build((k) => { k.add(limb([[0, 3, 6, 1.1], [0, 3.6, 2.5, 1], [0, 2.9, -0.4, 0.9], [0, 0.8, -2.6, 0.85], [0, 0, -5, 0.85], [0, 0, -9, 0.85], [0, 0, -12.4, 0.85], [0, 0.15, -13.8, 0.6], [0, 0.4, -14.7, 0.1]], '#2a2436', 12), (x, y, z) => (z < -12.6 ? CREAM : z % 3 > -1.1 ? '#3a3249' : '#2a2436')); });

const sweeper = () => build((k) => {
  k.within(mat4(0, 0, 6.2, 0, Math.PI, 0), () => besom(k, 12.4, 2.4));
  k.cyl(0, 0.4, 0, 0.5, 0.6, 2.2, IRON2, 10).torus(0, 1.2, 0, 0.6, 0.14, '#c25bff');
});

function stones(course, lit) {
  const RUNES = [[[-0.35, 0.8, 0.35, 0.2], [0.35, 0.8, -0.35, 0.2], [0, 0.2, 0, -0.8]], [[0, 0.9, 0, -0.9], [0, 0.6, 0.45, 0.2], [0, 0, 0.45, -0.4]], [[-0.4, 0.8, -0.4, -0.8], [0.4, 0.8, 0.4, -0.8], [-0.4, 0.3, 0.4, -0.3]], [[0, 0.9, 0, -0.9], [-0.45, 0.4, 0.45, 0.4], [-0.45, -0.1, 0.45, -0.1]]];
  const g = new THREE.Group();
  g.add(build((k) => of(course, 'menhir').forEach((d, i) => k.within(deckMat(d), () => {
    const h = 2.3 + hash(i, 3) * 0.7, lean = (hash(i, 5) - 0.5) * 0.12;
    k.within(mat4(0, 0, 0, lean, 0, 0), () => {
      k.slab([[-1.25, -2.6], [1.25, -2.6], [1.2, 0.6], [0.85, h * 0.85], [0.1, h], [-0.8, h * 0.9], [-1.2, 0.8]], 1.35, STONE[i % 3], mat4(0, 0, 0, 0, Math.PI / 2, 0), { bevel: 0.18 });
      k.ball(0, h - 0.15, 0.2, 0.62, MOSS, 0.3, 1.1).ball(0.55, -1.5, -0.7, 0.4, MOSS2, 0.6);
    });
    for (const [a, b, c, e] of RUNES[i % 4]) for (const s of [-1, 1]) lit.within(deckMat(d).multiply(mat4(s * 0.73, 0.4, 0, lean, 0, 0)), () => lit.rod([0, b, a], [0, e, c], 0.07, '#d9a0ff'));
  }))));
  return g;
}

function groundPlan(course, theme) {
  const S = course.stools, H = course.hole, P = course.pot;
  return carpet(course, theme, (c, B) => {
    c.fillStyle = '#4b8757'; c.fillRect(B.x0, B.z0, B.x1 - B.x0, B.z1 - B.z0);
    for (let i = 0; i < 900; i++) { const x = B.x0 + hash(i, 1) * (B.x1 - B.x0), z = B.z0 + hash(i, 2) * (B.z1 - B.z0); if (course.out(x, z) < 3) ink2d.disc(c, x, z, 0.5 + hash(i, 3) * 1.5, ['#437a50', '#559360', '#3f7550'][i % 3]); }
    // A trodden path with stepping stones along the route.
    ink2d.poly(c, course.path.slice(0, -1), '#7a6a4a', 5.4); ink2d.poly(c, course.path.slice(0, -1), '#8a7853', 4.2);
    let acc = 0; const pts = course.path.slice(0, -1);
    for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az); for (; acc < L; acc += 2.6) { const u = acc / L, j = i * 40 + acc; ink2d.disc(c, ax + (bx - ax) * u + (hash(j) - 0.5) * 1.6, az + (bz - az) * u + (hash(j, 2) - 0.5) * 1.6, 0.7 + hash(j, 3) * 0.45, ['#a39a7a', '#8f8a70', '#b3aa88'][Math.floor(hash(j, 4) * 3)]); } acc -= L; }
    ink2d.arrows(c, pts, '#d9f59a', { size: 1.1, every: 15, width: 0.4 });
    for (const [x, z] of S) { ink2d.disc(c, x, z, 3.1, '#6fae57'); ink2d.disc(c, x, z, 3.1, '#c8ff8a', 0.16); }
    // Scorched earth and a circle of stars under the pot.
    ink2d.disc(c, P.x, P.z, 10.5, '#3d4a3a'); ink2d.disc(c, P.x, P.z, 7.6, '#2c3130');
    for (const r of [10.5, 9.9]) ink2d.disc(c, P.x, P.z, r, '#c25bff', 0.18);
    const star = (x, z, r, a, col) => ink2d.poly(c, Array.from({ length: 10 }, (_, i) => [x + Math.cos(a + i * 0.6283) * (i % 2 ? r * 0.45 : r), z + Math.sin(a + i * 0.6283) * (i % 2 ? r * 0.45 : r)]), col);
    for (let i = 0; i < 14; i++) star(P.x + Math.cos(i * 0.4488) * 8.8, P.z + Math.sin(i * 0.4488) * 8.8, 0.65, i, '#e2b0ff');
    // Rings of moons round the cup.
    ink2d.disc(c, H.x, H.z, 20.6, '#7fb653'); ink2d.disc(c, H.x, H.z, 13.6, '#93c95f'); ink2d.disc(c, H.x, H.z, 8, '#a5d86c');
    for (const r of [13.6, 13, 8]) ink2d.disc(c, H.x, H.z, r, '#5a3f8f', 0.2);
    for (let i = 0; i < 12; i++) { const a = i * 0.5236, x = H.x + Math.cos(a) * 16.6, z = H.z + Math.sin(a) * 16.6; if (i % 2) star(x, z, 0.9, a, '#5a3f8f'); else { ink2d.disc(c, x, z, 1.2, '#5a3f8f'); ink2d.disc(c, x + Math.cos(a) * 0.55, z + Math.sin(a) * 0.55, 1, '#7fb653'); } }
  }, { cut: (c) => { const b = course.bog; c.fillRect(b.x0 + 0.4, b.z0 - 2, b.x1 - b.x0 - 0.8, 90 - b.z0 + 2); } });
}

export default function buildWitch(course, theme) {
  const group = new THREE.Group(), fires = [], lit = new Kit();
  group.add(groundPlan(course, theme));
  // Lane walls: two logs, one on the other, with moss on top.
  const log = (y, r, c) => new Kit().add(new THREE.CylinderGeometry(1, 1, 2, 9, 1), (x, yy) => (yy > y + r * 0.55 ? MOSS : c), mat4(0, y, 0, Math.PI / 2, 0, 0, 1.15, 1, r)).parts[0];
  group.add(walls(course, ['lanewall'], merge([log(-0.45, 0.55, BARK[2]), log(0.5, 0.5, BARK[1])])));
  group.add(banks(course, { body: '#7a45b0', stripe: '#c8ff8a' }));
  group.add(build((k) => {
    course.stools.forEach(([x, z], i) => { lit.within(mat4(x, 0, z), () => k.within(mat4(x, 0, z, 0, i), () => toadstool(k, lit, 2, 4.4, CAPS[i % 3], 12))); });
    for (const d of of(course, 'log')) k.within(deckMat(d), () => {
      const L = d.hz * 2; k.cyl(0, 0, 0, 1.15, 1.3, L, BARK[1], 14, Math.PI / 2);
      for (const s of [-1, 1]) { k.cyl(0, 0, s * (L / 2 + 0.03), s > 0 ? 1.02 : 1.16, s > 0 ? 1.02 : 1.16, 0.08, RING, 14, Math.PI / 2); for (const r of [0.75, 0.45]) k.torus(0, 0, s * (L / 2 + 0.06), r, 0.05, '#a87f4c', 0); }
      for (let i = 0; i < 7; i++) k.ball((hash(i) - 0.5) * 1.1, 1.05, -L / 2 + 1 + i * 1.6, 0.6, i % 2 ? MOSS : MOSS2, 0.35, 1.3);
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.within(mat4(s * 1.15, 0.2 + hash(i, s) * 0.5, -3.5 + i * 2.2, 0, 0, -s * 0.9, 0.35), () => toadstool(k, null, 1, 1.8, CAPS[(i + 1) % 3], 4));
      k.add(limb([[0, 0.6, L * 0.2, 0.35], [0.3, 1.9, L * 0.25, 0.25], [0.2, 2.8, L * 0.35, 0.06]], BARK[0], 6), BARK[0]);
    });
    // Twisted trees that lean over the lanes, and candles on stumps by the bends.
    for (const [x, z, s, r] of [[-20, 22, 1.3, 0.2], [19, 48, 1.2, 2.6], [-28, 78, 1.5, 0.6], [22, 118, 1.35, 1.8], [70, 118, 1.4, 4], [116, 92, 1.4, 3], [74, 168, 1.2, 0.8], [112, 208, 1.3, 2.2], [-22, 226, 1.4, 5], [18, 176, 1.3, 1.2]]) tree(k, x, course.heightAt(x, z), z, s, r, '#43362f');
    for (const [x, z] of [[14.5, 14], [-14.5, 40], [14, 66], [30, 73], [78, 73], [107, 112], [77, 150], [107, 176], [70, 185], [10, 185]]) { const y = course.heightAt(x, z); k.cyl(x, y + 0.6, z, 1, 1.35, 1.8, BARK[1], 10).cyl(x, y + 1.52, z, 0.95, 0.95, 0.06, RING, 10); for (let i = 0; i < 3; i++) candle(k, fires, x + Math.cos(i * 2.1) * 0.5, y + 1.5, z + Math.sin(i * 2.1) * 0.5, 0.5 + i * 0.35, 0.34); }
    // Spell shelf: giant potion bottles by the tee.
    [[-15.5, 4, '#7dff4a'], [-17, 8, '#c25bff'], [-15.2, 11, '#ff4a5e']].forEach(([x, z, c], i) => { const y = course.heightAt(x, z); k.within(mat4(x, y - 0.2, z, 0, 0, (i - 1) * 0.1), () => { k.lathe(0, 0, 0, [[0, 0], [1.3, 0.1], [1.6, 1.1], [1.2, 2.1], [0.45, 2.7], [0.42, 3.6], [0.65, 3.7], [0.62, 3.95], [0, 3.95]], (a, b) => (b < 1.75 ? c : '#cfe8e4'), 16).cyl(0, 4.2, 0, 0.36, 0.42, 0.7, RING, 9).torus(0, 2.75, 0, 0.5, 0.09, GLOW); }); });
  }));
  // The signpost that explains the brew.
  const px = -15.5, pz = 58, py = course.heightAt(px, pz);
  group.add(build((k) => k.cyl(px, py + 3.5, pz, 0.28, 0.36, 8, BARK[1], 8).ball(px, py + 7.7, pz, 0.5, MOSS, 0.6)));
  [['BLOOD RED: START AGAIN', '#ff4a5e'], ['MOONLIT PURPLE: THE STONES', '#c25bff'], ['TOAD GREEN: OVER THE BOG', '#7dff4a']].forEach(([t, c], i) => {
    const y = py + 3.2 + i * 1.5, ry = Math.PI - 0.35 + (i - 1) * 0.12;
    group.add(build((k) => k.round(px, y, pz - 0.25, 8.4, 1.25, 0.25, 0.08, '#3a2b22', ry)));
    const s = label(8, 1.05, (g, W, H) => { g.fillStyle = '#3a2b22'; g.fillRect(0, 0, W, H); words(g, t, W / 2, H * 0.54, H * 0.52, c); }, 512);
    s.position.set(px + Math.sin(ry) * 0.16, y, pz - 0.25 + Math.cos(ry) * 0.16); s.rotation.y = ry; group.add(s);
  });

  const pot = cauldron(course, fires), swamp = bog(course), house = hut(course), puss = cat(course);
  group.add(pot.group, swamp.group, house.group, puss.group, stones(course, lit));
  const pose = drawMovers(course, group, {
    witch: (m) => { const g = new THREE.Group(), w = witch(); w.position.x = m.boxes[0].x; g.add(w); return g; },
    foot: henFoot, tail: catTail, broom: sweeper,
  });
  // The way into the pot: an iron furnace door.
  const tubes = pipes(course, { rim: false, mouth: (k) => {
    k.torus(0, 2.35, 0.75, 2.8, 0.42, IRON2, 0); for (let i = 0; i < 10; i++) { const a = i * 0.628; k.ball(Math.cos(a) * 2.8, 2.35 + Math.sin(a) * 2.8, 0.35, 0.2, '#6b7380'); }
    k.add(new THREE.CylinderGeometry(2.8, 2.8, 2.4, 22, 1, true), IRON, mat4(0, 2.35, 1.9, Math.PI / 2));
  } });
  group.add(tubes.group);

  const cap = (c, v) => { const k = new Kit(), l = null; toadstool(k, l, 0.9, 2.2, c, 5); if (v) k.within(mat4(1.1, 0, 0.5, 0, 0, -0.15, 0.55), () => toadstool(k, l, 0.9, 2.2, c, 4)); return merge(k.parts); };
  group.add(drawProps(course, 'glowcap', [cap('#5ad0c0', 1), cap('#b06ae0', 0), cap('#7ddc6a', 1)], glowMat('#ffffff', 0, { vertexColors: true })));
  const fern = (c) => merge(Array.from({ length: 7 }, (_, i) => { const a = i * 0.9; return new Kit().add(limb([[0, 0, 0, 0.12], [Math.cos(a) * 0.6, 0.9, Math.sin(a) * 0.6, 0.2], [Math.cos(a) * 1.3, 0.85, Math.sin(a) * 1.3, 0.02]], c, 4), c).parts[0]; }));
  group.add(drawProps(course, 'fern', [fern('#5fa04a'), fern('#4a8a58')], vcolMat(), { shadow: false }));

  group.add(new THREE.Mesh(merge(lit.parts), new THREE.MeshBasicMaterial({ vertexColors: true })));
  const fire = flames(fires); group.add(fire.mesh);
  for (const [x, y, z, c] of [[course.hole.x, 7, course.hole.z, '#c890ff'], [92, 5, 88, '#a9ff8a'], [64, 6, 200, '#c890ff']]) { const l = new THREE.PointLight(c, 60, 40, 1.5); l.position.set(x, y, z); group.add(l); }
  const flies = specks({ n: 130, box: [-30, 116, 0.6, 9, -18, 222], color: '#e6ff7a', size: 0.38, speed: 0.35, sway: 2, additive: true }); group.add(flies.pts);
  const bats = batFlock(6, (i) => (i % 2 ? [92, 28, 134] : [0, 22, 90]), '#12201c'); group.add(bats.group);
  return { group, update(time, tick) { const t = tick ?? time * 60; pose(time, t); pot.update(time, t); tubes.update(time, t); swamp.update(time); house.update(time); puss.update(time); fire.update(time); flies.update(time); bats.update(time); } };
}
