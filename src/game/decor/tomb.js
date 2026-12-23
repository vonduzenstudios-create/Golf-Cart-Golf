// Pharaoh's Tomb scenery: sandstone corridors with painted bands, the pyramid, statues, torches, the boulder and the
// sliding blocks. Colliders live in shared/courses/tomb.js; this only draws.
import * as THREE from 'three';
import { Bag, blocks, byKind, solidsOf, hullGeo, drawMovers, flames, onDeck, chevrons, hash, box, cyl, cone, ball } from '../adventure-decor-kit.js';
import { moverPos } from '../../../shared/sim.js';

const SAND = ['#d8b27a', '#cfa76e', '#dfbb86', '#c79f67'], GOLD = '#ffc933', BLUE = '#1f56c4', TEAL = '#1f9e95', RED = '#c9452f', INK = '#2b2420';

function walls(course) {
  const bag = new Bag();
  for (const d of byKind(course, 'tombwall')) {
    blocks(bag, d, SAND, 3, 1.2);
    // A painted frieze along the top of the inner faces.
    const alongX = d.hx > d.hz, L = (alongX ? d.hx : d.hz) * 2, y = course.top - 0.75;
    for (const s of [-1, 1]) {
      const n = Math.max(1, Math.round(L / 1.6));
      for (let i = 0; i < n; i++) {
        const a = -L / 2 + (i + 0.5) * (L / n), c = [BLUE, GOLD, RED, GOLD, TEAL, GOLD][i % 6];
        if (alongX) bag.add(box(L / n - 0.12, 0.5, 0.1), c, d.x + a, y, d.z + s * (d.hz + 0.03)); else bag.add(box(0.1, 0.5, L / n - 0.12), c, d.x + s * (d.hx + 0.03), y, d.z + a);
      }
    }
  }
  for (const d of byKind(course, 'pylon')) {
    blocks(bag, d, SAND, 2.4, 1.4);
    bag.add(box(d.hx * 2 + 0.7, 0.9, d.hz * 2 + 0.7), GOLD, d.x, d.y + d.hy + 0.4, d.z);
    for (const s of [-1, 1]) for (const y of [2.4, 5.4]) {
      // Simple painted figures: eye, ankh, scarab blobs.
      const x = d.x + s * (d.hx + 0.06);
      for (let k = -1; k <= 1; k++) { bag.add(box(0.12, 1.5, 0.35), INK, x, y, d.z + k * 2.6).add(box(0.12, 0.35, 1.2), INK, x, y + 0.2, d.z + k * 2.6).add(ball(0.42, 0), k ? RED : BLUE, x, y + 1.1, d.z + k * 2.6, 0, 0, 0, 0.25, 1, 1); }
    }
  }
  return bag.mesh();
}
function gold(course) {
  const bag = new Bag();
  for (const d of byKind(course, 'bank')) {
    bag.add(box(d.hx * 2, d.hy * 2, d.hz * 2), GOLD, onDeck(d));
    // A sun disc with rays on the playing face, whichever side that is.
    for (const s of [-1, 1]) {
      const x = s * (d.hx + 0.05);
      bag.add(cyl(1.25, 1.25, 0.16, 20), RED, onDeck(d, x, 0.6, 0, 0, 0, Math.PI / 2));
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; bag.add(box(0.12, 0.2, 0.9), '#e09a14', onDeck(d, x, 0.6 + Math.sin(a) * 1.95, Math.cos(a) * 1.95, -a)); }
      for (const z of [-d.hz + 1.5, d.hz - 1.5]) bag.add(box(0.12, d.hy * 2, 0.6), BLUE, onDeck(d, x, 0, z));
    }
  }
  for (const s of solidsOf(course, 'obelisk')) {
    bag.add(cyl(0.95, 1.7, 10, 4), (x, y) => (Math.floor(y / 1.6) % 2 ? SAND[2] : SAND[0]), s.x, 5, s.z, 0, Math.PI / 4);
    bag.add(cone(1.35, 2, 4), GOLD, s.x, 11, s.z, 0, Math.PI / 4);
  }
  for (const s of solidsOf(course, 'column')) {
    bag.add(cyl(1.25, 1.4, 8, 12), (x, y) => (y > 6.4 ? BLUE : y > 5.8 ? GOLD : y < 1 ? RED : SAND[2]), s.x, 4, s.z);
    bag.add(cyl(2.1, 1.25, 1.6, 12), TEAL, s.x, 8.6, s.z).add(box(3.4, 0.7, 3.4), GOLD, s.x, 9.7, s.z);
  }
  // The sarcophagus against the back wall.
  for (const d of byKind(course, 'sarcophagus')) {
    bag.add(box(d.hx * 2 + 0.4, 0.8, d.hz * 2 + 0.4), SAND[3], d.x, 0.4, d.z).add(box(d.hx * 2, 1.6, d.hz * 2), GOLD, d.x, 1.4, d.z);
    for (let k = 0; k < 7; k++) bag.add(box(d.hx * 2 + 0.06, 0.4, 0.35), k % 2 ? BLUE : TEAL, d.x, 2.1, d.z - 1.4 + k * 0.75);
    bag.add(ball(1.1), '#e0a070', d.x, 2.6, d.z - 2.4).add(box(2.6, 0.8, 1.6), BLUE, d.x, 2.4, d.z - 2.6);
  }
  return bag.mesh(0.05);
}
function anubis(bag, x, y, z, ry, s = 1) {
  const at = new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(ry)).multiply(new THREE.Matrix4().makeScale(s, s, s));
  const add = (geo, c, ...p) => bag.add(geo, c, at.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(p[0], p[1], p[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(p[3] || 0, p[4] || 0, p[5] || 0)), new THREE.Vector3(1, 1, 1))));
  add(box(4, 1.2, 4), SAND[0], 0, 0.6, 0);
  for (const k of [-0.7, 0.7]) add(box(0.9, 3.6, 1.1), INK, k, 3, 0);
  add(box(2.6, 1.6, 1.5), GOLD, 0, 4.4, 0); add(box(2.2, 2.6, 1.3), INK, 0, 6.4, 0); add(box(3, 0.7, 1.6), BLUE, 0, 7.6, 0);
  for (const k of [-1.5, 1.5]) add(box(0.7, 3.4, 0.8), INK, k, 6, 0.1);
  add(box(1.3, 1.5, 1.3), INK, 0, 8.7, 0); add(box(0.7, 0.7, 1.6), INK, 0, 8.5, 1.1);
  for (const k of [-0.42, 0.42]) { add(cone(0.32, 1.7, 4), INK, k, 10.1, -0.1); add(box(0.2, 0.2, 0.1), GOLD, k, 9, 0.68); }
  add(cyl(0.12, 0.12, 9, 6), GOLD, 2.1, 5.6, 0.7);
}
function monuments(course) {
  const bag = new Bag(), P = course.pyramid;
  // The pyramid in stepped shades with a gold cap.
  bag.add(hullGeo(solidsOf(course, 'pyramid')[0]), SAND[0]);
  const n = 14;
  for (let i = 0; i < n; i++) {
    const y = P.y + (i + 0.5) * (P.h / n), w = P.half * 2 * (1 - i / n);
    bag.add(box(w - 0.35, P.h / n, w - 0.35), i === n - 1 ? GOLD : SAND[i % 4], P.x, y - 0.35, P.z);
  }
  // Anubis pair over the chamber door, and a sphinx watching the tee.
  anubis(bag, 21, course.top - 0.4, 93, Math.PI / 2, 0.9);
  anubis(bag, 21, course.top - 0.4, 123, Math.PI / 2, 0.9);
  const sx = -30, sz = -2, y = course.top;
  bag.add(box(7, 2, 17), SAND[3], sx, y + 0.6, sz).add(box(5, 4, 11), SAND[0], sx, y + 3.4, sz - 1);
  for (const k of [-1.8, 1.8]) bag.add(box(1.5, 1.6, 8), SAND[2], sx + k, y + 2.2, sz + 7);
  bag.add(box(3.4, 5, 3.4), SAND[2], sx, y + 6, sz + 3.4).add(ball(2), '#e0b684', sx, y + 9.6, sz + 3.8);
  for (let k = 0; k < 6; k++) bag.add(box(5.6 - k * 0.35, 0.72, 2.6), k % 2 ? GOLD : BLUE, sx, y + 7.6 + k * 0.7, sz + 2.8);
  for (const k of [-0.7, 0.7]) bag.add(box(0.5, 0.25, 0.2), INK, sx + k, y + 9.8, sz + 5.6);
  // Far-off pyramids on the horizon.
  for (const [x, z, r, h] of [[-210, 250, 95, 90], [-90, 330, 70, 66], [230, 260, 110, 100], [260, -60, 60, 55]]) bag.add(cone(r, h, 4), '#dcae72', x, h / 2 - 8, z, 0, Math.PI / 4);
  return bag.mesh();
}

export default function build(course) {
  const group = new THREE.Group();
  group.add(walls(course), gold(course), monuments(course));
  const T = course.top, spots = [];
  // Wall torches down the corridors, standing on the wall tops.
  for (const [x, z] of [[-14.5, 6], [14.5, 6], [-14.5, 40], [14.5, 34], [24, 62.5], [37.5, 76], [62.5, 66], [37.5, 90], [62.5, 98], [45, 120.5], [17, 96], [17, 120], [-24.5, 96], [-24.5, 120]]) spots.push([x, T + 1.5, z, 1.1]);
  const bowls = new Bag();
  for (const [x, y, z] of spots) bowls.add(cyl(0.8, 0.45, 0.6, 8), '#8a5a2c', x, y - 0.2, z).add(cyl(0.2, 0.3, 1.3, 6), INK, x, y - 1, z);
  group.add(bowls.mesh());
  const fire = flames(spots);
  group.add(fire.mesh);
  const strips = course.strips.map((s) => chevrons(course, s, s, ['#e8a92a', '#fff2b0'], 2.8));
  for (const s of strips) group.add(s.group);

  let boulder = null;
  const pose = drawMovers(course, group, {
    boulder(m) {
      const r = course.boulder, geo = ball(r, 2), p = geo.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 0.95 + hash(Math.round(v.x * 5) + Math.round(v.y * 7), Math.round(v.z * 5)) * 0.07; p.setXYZ(i, v.x * k, v.y * k, v.z * k); }
      const mesh = new Bag().add(geo, (x, y, z) => ['#9b7f5c', '#8d7252', '#a88b66'][Math.floor(hash(Math.round(x * 2), Math.round(y * 2 + z * 3)) * 3)]).mesh(0.07);
      boulder = { mesh, m };
      return mesh;
    },
    block(m) {
      const b = m.boxes[0], bag = new Bag();
      blocks(bag, { x: 0, y: 0, z: 0, ...b }, ['#b88d57', '#c39964', '#ad824d'], 2.2, 1.5);
      for (const s of [-1, 1]) {
        const x = s * (b.hx + 0.05);
        bag.add(box(0.12, 0.5, b.hz * 2), GOLD, x, b.hy - 0.5, 0).add(box(0.12, 0.5, b.hz * 2), GOLD, x, 0.5 - b.hy, 0);
        // The eye of Horus.
        bag.add(box(0.14, 0.25, 3), INK, x, 0.75, 0).add(ball(0.75), '#f6ecd2', x, 0, 0, 0, 0, 0, 0.2, 0.8, 1.6).add(ball(0.45), BLUE, x + s * 0.08, 0, 0, 0, 0, 0, 0.25, 1, 1).add(box(0.14, 1.1, 0.25), INK, x, -0.9, -0.4);
      }
      return bag.mesh(0.05);
    },
  });
  return {
    group,
    update(time, tick) {
      pose(time, tick); fire.update(time);
      for (const s of strips) s.update(time);
      // The boulder's roll follows how far it has travelled.
      if (boulder) boulder.mesh.rotation.z = -(moverPos(boulder.m, tick ?? time * 60).x - boulder.m.x) / course.boulder;
    },
  };
}
