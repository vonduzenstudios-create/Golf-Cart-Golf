// Code-built sweets for the Candy Land mini golf hole: gumdrop bumpers, giant lollipops, cotton candy trees,
// cupcakes, ice cream cones, peppermints and sprinkles. Each builder sits on y = 0 and matches the colliders in
// shared/courses/candy.js.
import * as THREE from 'three';
import { paint, merge, mat4 } from './toon.js';

const cyl = (rt, rb, h, seg = 8) => new THREE.CylinderGeometry(rt, rb, h, seg);
const ico = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
const GUM = ['#ff4f6d', '#ff9a3c', '#ffd23f', '#5fd36b', '#a66bff', '#ff7ad1'];
const POP = [['#ff4f8b', '#ffffff', '#ffd23f', '#6fd3ea'], ['#7d5cff', '#ffd1f0', '#5fd36b', '#ffffff'], ['#ff9a3c', '#fff3b0', '#ff4f6d', '#ffffff'], ['#3fc8ff', '#ffffff', '#ff7ad1', '#b8ff7a']];
const PUFF = ['#ffb3dc', '#b9d9ff', '#d8b8ff', '#ffd0ea'];

function gumdrop(v) {
  const c = GUM[v % GUM.length];
  const dome = new THREE.SphereGeometry(2.35, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const parts = [paint(dome, c, mat4(0, 0.15, 0, 0, 0, 0, 1, 1.12, 1)), paint(cyl(2.38, 2.38, 0.3, 12), c, mat4(0, 0.1, 0))];
  // Sugar crystals.
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4, el = 0.25 + ((i * 0.37) % 1) * 1.05;
    parts.push(paint(ico(0.16, 0), '#ffffff', mat4(Math.cos(a) * Math.cos(el) * 2.4, 0.15 + Math.sin(el) * 2.62, Math.sin(a) * Math.cos(el) * 2.4)));
  }
  return merge(parts);
}

function lollipop(v) {
  const cols = POP[v % POP.length];
  const parts = [paint(cyl(0.3, 0.3, 8.2, 8), '#fffaf2', mat4(0, 4.1, 0))];
  // Concentric candy rings, facing along z.
  const radii = [3, 2.35, 1.7, 1.05, 0.45];
  radii.forEach((r, i) => parts.push(paint(cyl(r, r, 0.9 + i * 0.07, 22), cols[i % cols.length], mat4(0, 10.6, 0, Math.PI / 2, 0, 0))));
  parts.push(paint(new THREE.TorusGeometry(1.6, 0.14, 4, 18), '#ffffff', mat4(0, 10.6, 0.5)), paint(new THREE.TorusGeometry(1.6, 0.14, 4, 18), '#ffffff', mat4(0, 10.6, -0.5)));
  return merge(parts);
}

function cottontree(v) {
  const c = PUFF[v % PUFF.length], c2 = PUFF[(v + 1) % PUFF.length];
  const parts = [paint(cyl(0.32, 0.5, 5.2, 6), '#f3e2c4', mat4(0, 2.6, 0))];
  const puffs = [[0, 6.4, 0, 2.3], [1.5, 5.6, 0.6, 1.6], [-1.4, 5.7, -0.5, 1.7], [0.3, 5.5, -1.5, 1.5], [-0.4, 7.8, 0.3, 1.5]];
  puffs.forEach(([x, y, z, r], i) => parts.push(paint(ico(r, 1), i % 3 === 1 ? c2 : c, mat4(x, y, z))));
  return merge(parts);
}

function cupcake(v) {
  const wrap = ['#ff7fa8', '#7fc8ff', '#a6f0a0'][v % 3];
  const frost = ['#fff3fa', '#ffd1e8', '#d8b8ff'][v % 3];
  const parts = [paint(cyl(4.3, 3.4, 3.4, 16), (x, y, z) => (Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 16) % 2 ? wrap : '#ffffff'), mat4(0, 1.7, 0))];
  parts.push(paint(cyl(4.5, 4.5, 0.9, 16), frost, mat4(0, 3.8, 0)));
  parts.push(paint(ico(3.6, 1), frost, mat4(0, 4.6, 0, 0, 0, 0, 1, 0.55, 1)), paint(ico(2.5, 1), frost, mat4(0, 6.2, 0, 0, 0, 0, 1, 0.6, 1)), paint(ico(1.4, 1), frost, mat4(0, 7.4, 0, 0, 0, 0, 1, 0.8, 1)));
  parts.push(paint(ico(0.8, 1), '#e8203f', mat4(0, 8.6, 0)), paint(cyl(0.06, 0.06, 1.2, 4), '#3f7a2a', mat4(0.3, 9.4, 0, 0, 0, -0.4)));
  for (let i = 0; i < 14; i++) {
    const a = i * 2.2, r = 1.2 + (i % 4) * 0.6;
    parts.push(paint(cyl(0.12, 0.12, 0.6, 4), GUM[i % GUM.length], mat4(Math.cos(a) * r, 5.4 + (i % 3) * 0.5 - r * 0.25, Math.sin(a) * r, 1.2, a, 0.5)));
  }
  return merge(parts);
}

function icecream(v) {
  const scoops = [['#ffb3dc', '#fff3e0'], ['#a6f0a0', '#8b5a3c']][v % 2];
  const parts = [paint(new THREE.ConeGeometry(2.6, 7.4, 10), (x, y) => (Math.floor((y + 5) * 1.1) % 2 ? '#e7b06a' : '#d39a52'), mat4(0, 3.7, 0, Math.PI, 0, 0))];
  parts.push(paint(ico(2.9, 1), scoops[0], mat4(0, 8.4, 0)), paint(ico(2.4, 1), scoops[1], mat4(0.2, 11.4, 0.1)));
  parts.push(paint(cyl(3.0, 3.0, 0.5, 10), scoops[0], mat4(0, 7.4, 0)));
  parts.push(paint(ico(0.6, 1), '#e8203f', mat4(0, 13.9, 0)));
  return merge(parts);
}

function peppermint(v) {
  const c = ['#ff3d5a', '#3fbf6a'][v % 2];
  return merge([paint(cyl(1.6, 1.6, 0.45, 16), (x, y, z) => (Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 16) % 2 ? c : '#ffffff'), mat4(0, 0.25, 0))]);
}

function sprinkle(v) {
  const parts = [];
  for (let i = 0; i < 3; i++) {
    const a = v * 1.7 + i * 2.1;
    parts.push(paint(cyl(0.16, 0.16, 1.1, 5), GUM[(v + i) % GUM.length], mat4(Math.cos(a) * 0.9, 0.18, Math.sin(a) * 0.9, Math.PI / 2, a, 0)));
  }
  return merge(parts);
}

// One peppermint rail segment (3.3 m long, along z), sunk a little so it follows sloping ground.
function candyrail(v) {
  const stripe = (x, y, z) => (Math.floor((z + y * 0.6 + 4) / 0.55) % 2 ? '#ff3d5a' : '#ffffff');
  return merge([
    paint(new THREE.BoxGeometry(1.0, 3.0, 3.3, 1, 1, 6), stripe, mat4(0, 1.1, 0)),
    paint(new THREE.CylinderGeometry(0.5, 0.5, 3.3, 8, 6), stripe, mat4(0, 2.6, 0, Math.PI / 2, 0, 0)),
    paint(new THREE.BoxGeometry(1.3, 0.35, 3.3), v ? '#8fe3c4' : '#ffd36e', mat4(0, -0.2, 0)),
  ]);
}

export const CANDY_BUILDERS = { candyrail, gumdrop, lollipop, cottontree, cupcake, icecream, peppermint, sprinkle };
export const CANDY_VARIANTS = { candyrail: 2, gumdrop: 6, lollipop: 4, cottontree: 4, cupcake: 3, icecream: 2, peppermint: 2, sprinkle: 6 };
