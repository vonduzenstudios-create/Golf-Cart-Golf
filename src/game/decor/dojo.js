// Ninja Dojo scenery: the garden walls, the dojo with its sliding screens, the arched bridge, torii, lanterns, cherry
// trees and falling petals, on a mountain top above the clouds. Colliders live in shared/courses/dojo.js.
import * as THREE from 'three';
import { Bag, byKind, solidsOf, hullGeo, skirt, drawMovers, onDeck, tint, hash, box, cyl, cone, ball } from '../adventure-decor-kit.js';

const RED = '#d8362c', INK = '#2d2a33', PLASTER = '#f3ead8', TILE = '#4b5a72', WOOD = '#7a4e30', BAMBOO = '#8fbf4f', PINK = ['#ffb3cc', '#ff9dbd', '#ffc9da'];

function walls(course) {
  const bag = new Bag();
  for (const d of byKind(course, 'gardenwall')) {
    const L = d.hz * 2, H = d.hy * 2;
    bag.add(box(1, H, L), PLASTER, onDeck(d)).add(box(1.24, 0.9, L), '#8b8790', onDeck(d, 0, 0.45 - d.hy, 0));
    const n = Math.max(1, Math.round(L / 6));
    for (let i = 0; i <= n; i++) bag.add(box(1.16, H, 0.4), WOOD, onDeck(d, 0, 0, -d.hz + (i * L) / n));
    // A little tiled roof along the top.
    for (const s of [-1, 1]) bag.add(box(1.3, 0.22, L + 0.4), TILE, onDeck(d, s * 0.5, d.hy + 0.2, 0, 0, 0, s * -0.5));
    bag.add(box(0.4, 0.35, L + 0.5), tint(TILE, 0.75), onDeck(d, 0, d.hy + 0.5, 0));
  }
  for (const d of byKind(course, 'bamboo')) {
    const n = Math.round((d.hz * 2) / 1.15);
    for (let i = 0; i < n; i++) {
      const z = -d.hz + (i + 0.5) * ((d.hz * 2) / n), h = d.hy * 2 + hash(i, d.x) * 2.4 - 0.4, x = (hash(i, d.z) - 0.5) * 0.7;
      bag.add(cyl(0.2, 0.24, h, 5), tint(BAMBOO, 0.8 + hash(i, 2) * 0.35), onDeck(d, x, h / 2 - d.hy, z));
      for (let k = 0; k < 2; k++) bag.add(cone(0.55, 1.9, 4), tint('#6faa45', 0.85 + hash(i, k) * 0.35), onDeck(d, x + (hash(i, k + 4) - 0.5), h - d.hy - k * 1.3, z, 0.5, i, 0.7));
    }
  }
  return bag.mesh();
}

function dojo(course) {
  const bag = new Bag(), H = course.hall;
  for (const d of [...byKind(course, 'hall'), ...byKind(course, 'pillar')]) {
    const pillar = d.kind === 'pillar', w = d.hx * 2, h = d.hy * 2, l = d.hz * 2;
    bag.add(box(w, h, l), pillar ? RED : PLASTER, onDeck(d));
    if (pillar) { bag.add(box(w + 0.4, 0.8, l + 0.4), INK, onDeck(d, 0, 0.4 - d.hy, 0)); continue; }
    // Dark timber framing on both faces of the longer side.
    const alongX = w > l, L = Math.max(w, l), n = Math.max(1, Math.round(L / 4.7));
    for (let i = 0; i <= n; i++) { const a = -L / 2 + (i * L) / n; bag.add(alongX ? box(0.4, h, l + 0.16) : box(w + 0.16, h, 0.4), WOOD, onDeck(d, alongX ? a : 0, 0, alongX ? 0 : a)); }
    for (const y of [-d.hy + 0.3, d.hy - 0.3]) bag.add(alongX ? box(w + 0.1, 0.5, l + 0.2) : box(w + 0.2, 0.5, l + 0.1), WOOD, onDeck(d, 0, y, 0));
  }
  const roof = solidsOf(course, 'roof')[0], z = H.z1 + 0.5;
  bag.add(hullGeo(roof), TILE);
  const cx = (H.x0 + H.x1) / 2 + 0.5, W = H.x1 - H.x0;
  for (let x = H.x0 - 2; x < H.x1 + 3; x += 1.5) for (const s of [-1, 1]) bag.add(box(0.35, 0.3, 6.9), tint(TILE, 1.25), x, 10.65, z + s * 2.5, s * 0.785);
  bag.add(box(W + 2, 0.9, 0.9), INK, cx, 13.1, z).add(box(W + 7, 0.5, 0.5), RED, cx, 8.05, z - 5).add(box(W + 7, 0.5, 0.5), RED, cx, 8.05, z + 5);
  for (const x of [H.x0 - 0.6, H.x1 + 1.5]) bag.add(cone(0.7, 2.4, 5), '#ffcf4a', x, 14.4, z);
  // Pagoda tiers rise from behind the yard's back wall.
  for (let k = 0; k < 4; k++) {
    const s = 11 - k * 1.8, y = k * 6.4, pz = H.z0 - 1, px = 60;
    bag.add(box(s, 4.6, 5), k % 2 ? PLASTER : '#eadfc8', px, y + 2.3 + 1.5, pz).add(box(s + 0.2, 0.5, 5.2), RED, px, y + 5.6, pz);
    bag.add(new THREE.CylinderGeometry(s * 0.42, s * 0.92, 2, 4).rotateY(Math.PI / 4), TILE, px, y + 6.7, pz, 0, 0, 0, 1, 1, 0.75);
    for (const x of [-s / 3, 0, s / 3]) bag.add(box(1.2, 2, 0.3), '#ffd98a', px + x, y + 3.6, pz + 2.55);
  }
  bag.add(cyl(0.2, 0.3, 6, 6), '#ffcf4a', 60, 29.5, H.z0 - 1);
  // Training dummies: wrapped posts with pegs.
  for (const s of solidsOf(course, 'dummy')) {
    bag.add(cyl(0.75, 0.85, 5, 10), (x, y) => (y > 1.6 && y < 3.4 ? '#e9dcc0' : WOOD), s.x, 2.5, s.z).add(cyl(0.95, 0.95, 0.4, 10), RED, s.x, 4.8, s.z);
    for (const [y, a] of [[4.1, 0.6], [4.1, 2.4], [2.6, 4.2]]) bag.add(cyl(0.12, 0.16, 2.4, 6), '#5a3a22', s.x + Math.sin(a) * 0.9, y, s.z + Math.cos(a) * 0.9, Math.PI / 2, 0, -a);
  }
  return bag.mesh(0.04);
}

function garden(course) {
  const bag = new Bag();
  for (const d of byKind(course, 'arch')) for (let k = 0; k < 3; k++) bag.add(box(d.hx * 2, d.hy * 2, 0.72), tint('#a5623c', 0.92 + hash(k, d.x) * 0.2), onDeck(d, 0, 0, -d.hz + 0.45 + k * 0.8));
  for (const d of byKind(course, 'archrail')) bag.add(box(0.45, 0.35, d.hz * 2), RED, onDeck(d, 0, 0.7, 0)).add(box(0.25, 0.2, d.hz * 2), RED, onDeck(d, 0, 0, 0)).add(box(0.4, 1.8, 0.4), RED, onDeck(d));
  for (const s of solidsOf(course, 'lantern')) {
    const g = '#a7a49c';
    bag.add(cyl(1, 1.15, 0.6, 6), g, s.x, 0.3, s.z).add(cyl(0.5, 0.6, 1.7, 6), g, s.x, 1.4, s.z).add(cyl(1, 0.7, 0.4, 6), g, s.x, 2.4, s.z);
    bag.add(box(1, 0.95, 1), '#ffd98a', s.x, 3, s.z).add(cone(1.5, 1, 6), tint(g, 0.85), s.x, 3.95, s.z).add(ball(0.25), g, s.x, 4.55, s.z);
  }
  for (const s of solidsOf(course, 'rock')) bag.add(ball(s.r, 1), (x, y) => (y > s.y + s.r * 0.55 ? '#7f9a5a' : hash(Math.round(x * 2), Math.round(y * 2)) > 0.5 ? '#80848c' : '#8c9098'), s.x, s.y, s.z);
  // Raked rings round each rock and long furrows through the sand.
  for (const s of solidsOf(course, 'rock')) for (let k = 1; k < 4; k++) bag.add(new THREE.RingGeometry(s.r + k * 0.8, s.r + k * 0.8 + 0.2, 28), '#cfc3a8', s.x, 0.05, s.z, -Math.PI / 2);
  for (let z = course.sand.z0 + 1.2; z < course.sand.z1; z += 1.5) {
    const free = [[course.sand.x0 + 4, course.sand.x1 - 4]];
    for (const r of solidsOf(course, 'rock')) for (let i = free.length - 1; i >= 0; i--) {
      const [a, b] = free[i], w = Math.abs(z - r.z) < r.r + 2.8 ? Math.sqrt((r.r + 2.8) ** 2 - (z - r.z) ** 2) : 0;
      if (w && r.x + w > a && r.x - w < b) free.splice(i, 1, [a, r.x - w], [r.x + w, b]);
    }
    for (const [a, b] of free) if (b - a > 0.6) bag.add(new THREE.PlaneGeometry(b - a, 0.2), '#d6cab0', (a + b) / 2, 0.05, z, -Math.PI / 2);
  }
  // The torii the log swings from.
  const T = course.torii;
  for (const s of solidsOf(course, 'torii')) bag.add(cyl(0.7, 0.85, T.h, 10), RED, s.x, T.h / 2, s.z).add(cyl(1, 1.1, 1.2, 10), INK, s.x, 0.6, s.z);
  bag.add(box(1, 1, T.hw * 2 + 3), RED, T.x, 10.6, T.z).add(box(1.4, 0.9, T.hw * 2 + 6), RED, T.x, T.h, T.z).add(box(1.9, 0.5, T.hw * 2 + 7.4), INK, T.x, T.h + 0.7, T.z);
  // Cherry trees.
  for (const [i, s] of solidsOf(course, 'cherry').entries()) {
    const k = s.r / 0.8;
    bag.add(cyl(0.45 * k, 0.8 * k, 5 * k, 7), '#5d4038', s.x, 2.5 * k, s.z);
    for (let b = 0; b < 7; b++) { const a = b * 2.4 + i, r = b ? 2.1 * k : 0; bag.add(ball((1.9 + hash(b, i) * 0.7) * k, 0), PINK[b % 3], s.x + Math.cos(a) * r, (5.6 + hash(b, i + 3) * 1.8) * k, s.z + Math.sin(a) * r, a, a, 0, 1, 0.8, 1); }
  }
  return bag.mesh(0.04);
}

function horizon() {
  // Blue peaks above the clouds, one snow-capped like Fuji.
  const bag = new Bag();
  bag.add(cyl(76, 230, 160, 20), '#8a88b8', -60, -5, 620).add(cyl(24, 77, 55, 20), '#fff4ee', -60, 102, 620);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.28 + hash(i, 1) * 0.3, r = 330 + hash(i, 2) * 260; bag.add(cone(60 + hash(i, 3) * 50, 80 + hash(i, 4) * 60, 6), i % 2 ? '#8d83ab' : '#a58fae', 30 + Math.cos(a) * r, -30, 30 + Math.sin(a) * r, 0, i); }
  const m = bag.mesh();
  m.castShadow = m.receiveShadow = false;
  return m;
}

export default function build(course) {
  const group = new THREE.Group();
  group.add(skirt(course, ['#6c8a55', '#85786f', '#75685f', '#655a55'], 60, 0.35), horizon());
  const mist = new THREE.Mesh(new THREE.CircleGeometry(1100, 40), new THREE.MeshBasicMaterial({ color: 0xffe6da }));
  mist.rotation.x = -Math.PI / 2; mist.position.y = -58;
  group.add(mist, walls(course), dojo(course), garden(course));

  // Koi circle under the surface.
  const koiGeo = (c) => new Bag().add(ball(0.5, 1), c, 0, 0, 0, 0, 0, 0, 0.6, 0.5, 1.7).add(cone(0.4, 0.8, 4), c, 0, 0, -1, Math.PI / 2, 0, 0, 1, 1, 0.3).add(ball(0.3, 0), '#ffffff', 0, 0.14, 0.2).mesh();
  const koi = ['#ff7a2a', '#f4f4f4', '#ff4b3e', '#ffb347', '#ff7a2a', '#f4f4f4'].map((c, i) => { const m = koiGeo(c); group.add(m); return { m, i }; });
  // Petals drift across the whole garden.
  const N = 260, petals = new THREE.InstancedMesh(new THREE.CircleGeometry(0.2, 4), new THREE.MeshBasicMaterial({ color: 0xffb8cf, side: THREE.DoubleSide }), N);
  petals.frustumCulled = false;
  group.add(petals);
  const e = new THREE.Euler(), q = new THREE.Quaternion(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), M = new THREE.Matrix4();

  const pose = drawMovers(course, group, {
    turnstile(m) {
      const bag = new Bag(), len = m.boxes[0].hx;
      for (const b of m.boxes) {
        const turn = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion(b.q.x, b.q.y, b.q.z, b.q.w));
        for (const y of [-0.32, 0.32]) {
          bag.add(cyl(0.3, 0.3, len * 2, 8), BAMBOO, turn.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(0, y, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)), one)));
          for (let k = -3; k <= 3; k++) bag.add(cyl(0.36, 0.36, 0.2, 8), '#5f8a34', turn.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(k * 2.1, y, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)), one)));
        }
        for (const s of [-1, 1]) bag.add(box(0.5, 1.4, 0.8), RED, turn.clone().multiply(new THREE.Matrix4().makeTranslation(s * (len - 0.25), 0, 0)));
      }
      bag.add(cyl(0.7, 0.8, 4.4, 10), RED, 0, 0.5, 0).add(cone(1.2, 0.9, 8), INK, 0, 3.1, 0);
      return bag.mesh(0.05);
    },
    log() {
      const bag = new Bag();
      bag.add(cyl(1.15, 1.15, 5.2, 12), (x, y, z) => (Math.abs(z) > 2.55 ? '#d9b27a' : '#7a4e30'), 0, -9.7, 0, Math.PI / 2);
      for (const z of [-1.7, 1.7]) bag.add(cyl(1.24, 1.24, 0.5, 12), '#e9dcc0', 0, -9.7, z, Math.PI / 2).add(box(0.16, 9, 0.16), '#e9dcc0', 0, -4.4, z * 0.55, z * 0.11);
      return bag.mesh(0.05);
    },
    shoji(m) {
      const b = m.boxes[0], w = b.hx * 2, h = b.hy * 2, bag = new Bag();
      bag.add(box(w, h, 0.2), '#fff6e2');
      for (let i = 0; i <= 6; i++) bag.add(box(0.2, h, 0.34), WOOD, -w / 2 + 0.1 + (i * (w - 0.2)) / 6, 0, 0);
      for (let i = 0; i <= 5; i++) bag.add(box(w, 0.2, 0.34), WOOD, 0, -h / 2 + 0.1 + (i * (h - 0.2)) / 5, 0);
      bag.add(box(w, 1.1, 0.38), WOOD, 0, 0.55 - h / 2, 0);
      return bag.mesh(0.04);
    },
  });
  const G = course.garden, W = G.x1 - G.x0, D = G.z1 - G.z0;
  return {
    group,
    update(time, tick) {
      pose(time, tick);
      for (const { m, i } of koi) {
        const a = time * (0.22 + i * 0.03) * (i % 2 ? 1 : -1) + i, r = 4 + i * 0.9, cz = 8 + i * 6;
        m.position.set(30 + Math.cos(a) * r, course.pondY - 0.3, cz + Math.sin(a) * r * 1.3);
        m.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a) * 1.3) + (i % 2 ? 0 : Math.PI);
      }
      for (let i = 0; i < N; i++) {
        const t = time * 0.9 + i * 3.7;
        p.set(G.x0 + (((hash(i, 1) * W + time * 1.6) % W) + W) % W, 13 - ((hash(i, 2) * 13 + time * (0.8 + hash(i, 3))) % 13), G.z0 + hash(i, 4) * D + Math.sin(t) * 1.4);
        petals.setMatrixAt(i, M.compose(p, q.setFromEuler(e.set(t, t * 0.7, i)), one));
      }
      petals.instanceMatrix.needsUpdate = true;
    },
  };
}
