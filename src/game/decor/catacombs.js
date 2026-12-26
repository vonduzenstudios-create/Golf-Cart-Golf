// Bone Catacombs scenery: walls stacked with skulls, a hall of bone pillars with three great skulls in its far wall, the
// broken bridge over the chasm, a giant skull with snapping teeth, crypts whose drawers shoot out, and a skeleton's hand
// round the cup. Colliders live in shared/courses/catacombs.js; this only draws.
import * as THREE from 'three';
import { Kit, build, banks, pipes, walls, slab, merge, mat4, of, solidsOf, specks, drawMovers, flames, hash, liquid, deckMat, instances, vcolMat, paint, many } from '../puzzle-kit.js';
import { carpet, ink2d } from '../wild-kit.js';
import { label, words } from '../household-kit.js';
import { batFlock, candle, limb, skull } from '../haunted-kit.js';
import { moverPos } from '../../../shared/sim.js';

const BONE = '#e9dcbc', BONE2 = '#d3c29a', BONE3 = '#bba67c', DARK = '#1a1210', STONE = ['#86705e', '#967f6a', '#75604f'], SLAB = '#5f4c40', IRON = '#2c2624', GOLD = '#d9a441';
const LIVE = '#5dffd0', DEAD = '#3b3350', FLAME = '#ffb84a', RED = '#7a2f35';

/** A long bone from a to b with a knuckle at each end. */
function bone(k, a, b, r, color = BONE) {
  const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p).normalize(), side = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(r * 0.75);
  const L = p.distanceTo(q), m = new THREE.Matrix4().compose(p.clone().add(q).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d), new THREE.Vector3(1, 1, 1));
  k.add(new THREE.CylinderGeometry(r * 0.72, r * 0.72, L, r > 0.5 ? 9 : 6, 1, true), color, m);
  for (const e of [p, q]) for (const s of [-1, 1]) k.add(new THREE.IcosahedronGeometry(r * 1.12, r > 0.4 ? 1 : 0), color, mat4(e.x + side.x * s, e.y + side.y * s, e.z + side.z * s));
}

/** A skull carved the size of a room, facing -z with its open mouth round the origin of a pipe. `eyes` go to lit. */
function mouthSkull(k, lit, live) {
  // Cranium and brow behind the wall line, so only the face stands out.
  k.ball(0, 9.4, 3.2, 5.6, BONE, 0.92, 0.72, 1.02).round(0, 6.7, 0.5, 9.4, 1.7, 2.4, 0.6, BONE);
  for (const s of [-1, 1]) {
    k.ball(s * 3.9, 5, 1, 1.7, BONE, 0.85, 0.8).round(s * 3.7, 2.7, 1.1, 1.5, 4.6, 1.7, 0.5, BONE2).ball(s * 5.2, 8.6, 2.6, 1.6, BONE2, 1.5, 0.8);
    k.ball(s * 2.15, 8.6, -0.75, 1.5, DARK, 0.95, 0.45); k.torus(s * 2.15, 8.6, -0.9, 1.5, 0.28, BONE2, 0);
    const o = live ? LIVE : DEAD;
    lit.ball(s * 2.15, 8.5, -1.25, live ? 0.75 : 0.35, o, 1, 0.5);
    k.rod([s * 2.6, 11.6, -0.4], [s * 3.6, 12.8, 0.6], 0.09, BONE3);
  }
  k.add(new THREE.ConeGeometry(0.75, 1.5, 3), DARK, mat4(0, 6.7, -0.75, 0.1, Math.PI, 0));
  // Teeth above and below the hole.
  for (let i = 0; i < 7; i++) { const a = Math.PI * (0.12 + (i / 6) * 0.76); k.within(mat4(Math.cos(a) * 2.95, 2.35 + Math.sin(a) * 2.95, -0.3, 0, 0, a - Math.PI / 2), () => k.round(0, 0, 0, 1, 1.25, 0.8, 0.22, i % 2 ? BONE : BONE2)); }
  for (const s of [-1, 1]) k.round(s * 3.1, 0.75, -0.4, 0.8, 1.5, 0.9, 0.2, BONE);
}

function hall(course, lit, fires) {
  const H = course.hall, W = course.well;
  return build((k) => {
    solidsOf(course, 'bonepillar').forEach((p, i) => k.within(mat4(p.x, 0, p.z, 0, i, 0), () => {
      k.cyl(0, 0.35, 0, 2.1, 2.3, 0.9, STONE[1], 12).cyl(0, 4.6, 0, 1.05, 1.15, 8, SLAB, 10);
      for (let j = 0; j < 12; j++) { const a = j * 0.5236; bone(k, [Math.cos(a) * 1.3, 1.1, Math.sin(a) * 1.3], [Math.cos(a) * 1.3, 4, Math.sin(a) * 1.3], 0.27, j % 2 ? BONE : BONE2); bone(k, [Math.cos(a) * 1.3, 5.5, Math.sin(a) * 1.3], [Math.cos(a) * 1.3, 8.2, Math.sin(a) * 1.3], 0.27, j % 2 ? BONE2 : BONE3); }
      for (let j = 0; j < 6; j++) k.within(mat4(Math.sin(j * 1.047) * 1.35, 4.75, Math.cos(j * 1.047) * 1.35, 0, j * 1.047, 0), () => skull(k, 0.5));
      k.cyl(0, 8.8, 0, 2.3, 1.6, 0.8, STONE[1], 12).lathe(0, 9.2, 0, [[0.5, 0], [0.4, 0.4], [1.4, 1], [1.6, 1.5], [0, 1.4]], IRON, 12);
      fires.push([p.x, 10.4, p.z, 1.9], [p.x + 0.6, 10.3, p.z + 0.3, 1.3], [p.x - 0.5, 10.3, p.z - 0.4, 1.3]);
    }));
    // The well: a rim flush with the floor, and a shaft lit from below.
    const wx = (W.x0 + W.x1) / 2, wz = (W.z0 + W.z1) / 2, w = W.x1 - W.x0;
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { k.round(wx + s * (w / 2 + 0.15), 0.04, wz - w / 2 + (i + 0.5) * w / 5, 1.1, 0.24, w / 5 - 0.08, 0.08, STONE[i % 3]).round(wx - w / 2 + (i + 0.5) * w / 5, 0.04, wz + s * (w / 2 + 0.15), w / 5 - 0.08, 0.24, 1.1, 0.08, STONE[(i + 1) % 3]); }
    for (const s of [-1, 1]) k.box(wx + s * (w / 2), -5, wz, 0.3, 10, w, STONE[2]).box(wx, -5, wz + s * (w / 2), w, 10, 0.3, '#66523f');
    // The far wall with the skulls, and carved arches on the other three.
    const z = H.z1 + 2.2;
    for (let r = 0; r < 9; r++) for (let i = 0; i < 24; i++) k.box(-34.5 + i * 3 + (r % 2) * 1.5, 0.75 + r * 1.5, z + hash(i, r) * 0.3, 2.94, 1.44, 2.2, STONE[Math.floor(hash(r, i) * 3)]);
    k.box(0, 14.3, z - 0.4, 74, 1, 3.4, SLAB);
    course.portals.slice(0, 3).forEach((p) => {
      k.within(mat4(p.x, 0, H.z1 + 0.4), () => lit.within(mat4(p.x, 0, H.z1 + 0.4), () => mouthSkull(k, lit, p.lit)));
      if (p.lit) fires.push([p.x - 2.15, 8.9, H.z1 - 1.1, 1.1], [p.x + 2.15, 8.9, H.z1 - 1.1, 1.1]);
      // Every skull has its row of candles, burnt down to nothing by the ones that lie.
      for (let i = 0; i < 6; i++) { const x = p.x + (i - 2.5) * 1.5 * (Math.abs(i - 2.5) > 1 ? 1.35 : 1), h = 0.4 + hash(i, p.x) * 0.9; if (p.lit) candle(k, fires, x, 14.8, H.z1 + 1.2, h, 0.5); else k.cyl(x, 14.9, H.z1 + 1.2, 0.2, 0.3, 0.3, BONE2, 7); }
    });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const x = s * 36.6, cz = 50 + i * 12; if (s > 0 && cz > 56 && cz < 84) continue;
      k.within(mat4(x, 0, cz, 0, -s * Math.PI / 2, 0), () => { k.box(0, 4, -1.2, 11, 9, 1, STONE[2]).box(0, 4.4, -0.62, 5.6, 6, 0.3, DARK); for (let j = 0; j < 9; j++) { const a = (j + 0.5) / 9 * Math.PI; k.within(mat4(Math.cos(a) * 3.3, 5.2 + Math.sin(a) * 2.6, 0.4, 0, 0, a), () => k.round(0, 0, 0, 1.2, 1.05, 0.9, 0.15, STONE[j % 3])); } for (const e of [-1, 1]) k.box(e * 3.3, 3, 0.4, 1.2, 5, 0.9, STONE[1]); standing(k, i); });
    }
  });
}
/** A skeleton on its feet, facing +z, about 5 m tall. */
function standing(k, v = 0) {
  k.within(mat4(0, 0.6, 0.3), () => {
    for (const s of [-1, 1]) { bone(k, [s * 0.4, 0.2, 0], [s * 0.42, 1.3, 0.05], 0.14); bone(k, [s * 0.42, 1.4, 0.05], [s * 0.36, 2.5, 0], 0.16); bone(k, [s * 0.95, 4, 0], [s * 1.25, 3, 0.1], 0.13); bone(k, [s * 1.25, 2.9, 0.1], [v % 2 && s > 0 ? 1.1 : s * 0.6, v % 2 && s > 0 ? 4 : 2.4, 0.5], 0.12); }
    k.ball(0, 2.7, 0, 0.55, BONE2, 0.5, 0.6); for (let i = 0; i < 6; i++) k.ball(0, 2.9 + i * 0.25, 0, 0.16, BONE); for (let i = 0; i < 4; i++) k.torus(0, 3.2 + i * 0.27, 0.05, 0.62 - Math.abs(i - 2) * 0.06, 0.07, BONE);
    k.within(mat4(0, 4.8, 0.05, 0, 0, (hash(v) - 0.5) * 0.4), () => skull(k, 0.55));
  });
}

function chasm(course) {
  const C = course.chasm, g = new THREE.Group();
  const glowmist = liquid({ x0: C.x0 + 1, x1: C.x1 - 1, z0: 59, z1: 81 }, -9, { color: '#1f8f78', fleck: '#8affdf', flow: [0.8, 0.4], n: 40 });
  g.add(glowmist.group, build((k) => {
    for (const [x0, x1, z0, z1] of [[43, 55, 60, 68], [65, 77, 72, 80]]) {
      // A spine down the middle and ribs laid side by side across it.
      const n = 13, mid = (z0 + z1) / 2;
      for (let i = 0; i < n; i++) { const x = x0 + ((i + 0.5) / n) * (x1 - x0); bone(k, [x, -0.2, z0 + 0.35], [x, -0.2, z1 - 0.35], 0.42, [BONE, BONE2, BONE][i % 3]); k.ball(x, 0.02, mid, 0.5, BONE3, 0.35, 1.5); }
      for (const z of [z0 + 1.1, z1 - 1.1]) k.tube([[x0 - 0.6, 0.18, z], [mid ? (x0 + x1) / 2 : 0, 0.18, z + 0.1], [x1 + 0.6, 0.18, z]], 0.12, RED, 12, 5);
      for (const x of [x0 + 2, x1 - 2]) for (const z of [z0 + 0.4, z1 - 0.4]) k.rod([x, -0.6, z], [x + 0.5, -10, z], 0.4, BONE3);
    }
    // Spikes down in the dark.
    for (let i = 0; i < 26; i++) { const x = 45 + hash(i, 2) * 30, z = 60 + hash(i, 3) * 20; if (x > 53 && x < 67) continue; k.add(new THREE.ConeGeometry(0.7 + hash(i) * 0.6, 5 + hash(i, 4) * 3, 6), '#4d6b60', mat4(x, -8, z)); }
  }));
  const l = new THREE.PointLight('#3dffc8', 130, 40, 1.4); l.position.set(60, -4, 70); g.add(l);
  return { group: g, update: glowmist.update };
}

function giantSkull(course, lit) {
  const S = course.skull, zc = (S.z0 + S.z1) / 2;
  return build((k) => k.within(mat4(S.x, 0, zc), () => {
    k.ball(0, 14.5, 1.5, 11.8, BONE, 0.72, 0.9, 1.02).round(0, 9.6, -5, 21, 3.2, 4, 1.2, BONE);
    for (const s of [-1, 1]) {
      k.round(s * 8.7, 3.9, 0, 5.3, 9, 10.2, 1.1, BONE2).ball(s * 9.6, 7.8, -3.4, 2.8, BONE, 0.9);
      k.ball(s * 4.7, 14, -8.1, 3.2, DARK, 0.95, 0.5).torus(s * 4.7, 14, -8.5, 3.2, 0.55, BONE2, 0); lit.within(mat4(S.x, 0, zc), () => lit.ball(s * 4.7, 13.7, -9.3, 1.15, '#ff7a3a', 1, 0.5));
      k.within(mat4(s * 6.6, 3, -5.2), () => { for (let i = 0; i < 3; i++) k.box(s * (0.2 + i * 1.5), 0, 0, 0.12, 4.6, 0.3, BONE3); });
      for (let i = 0; i < 5; i++) k.tube([[s * (3 + i * 0.5), 20 - i * 0.6, -6.6 + i * 0.5], [s * (4.5 + i), 19 - i, -5.5 + i], [s * (5 + i * 1.3), 17.6 - i * 0.5, -5 + i]], 0.09, BONE3, 5, 4);
    }
    k.add(new THREE.ConeGeometry(1.8, 3.2, 3), DARK, mat4(0, 10.3, -7.1, 0, Math.PI, 0));
    // Upper teeth, high enough to pass under.
    for (let i = 0; i < 9; i++) k.round((i - 4) * 1.32, 6.9 - (i % 2) * 0.12, -4.6, 1.2, 2.1, 1.1, 0.3, i % 2 ? BONE : '#f3e9cf');
    k.box(0, 8.2, 0.5, 12, 0.6, 9, '#7a3b3b');
  }), { outline: 0.09 });
}
const jaw = (m) => build((k) => { for (let i = 0; i < 4; i++) { k.round(-2.22 + i * 1.48, 0.25, 0, 1.4, 4.1, 1.3, 0.35, i % 2 ? BONE : '#f3e9cf').round(-2.22 + i * 1.48, -1.75, 0, 1.44, 1.1, 1.5, 0.2, '#8f4545'); } k.box(m.side * 3.4, -0.6, 0, 1.2, 2, 0.8, BONE3); });

const coffinLid = (m) => build((k) => {
  // The drawer sticks out along -side: a stone front, then the box with its sleeper.
  const d = -m.side;
  k.round(0, -0.2, 0, 5.2, 3.2, 11, 0.2, STONE[2]).round(0, 1.45, -d * 0.2, 5.4, 0.5, 10.6, 0.15, STONE[1]).round(0, 0, d * 5.45, 5.5, 3.7, 0.5, 0.2, STONE[1]);
  k.within(mat4(0, 0.15, d * 5.75, 0, d > 0 ? 0 : Math.PI, 0), () => skull(k, 0.85)); for (const s of [-1, 1]) k.torus(s * 1.9, -0.2, d * 5.8, 0.42, 0.1, IRON, 0);
  k.box(0, 1.75, 0, 0.7, 0.16, 8, GOLD).box(0, 1.75, d * 2.2, 2.6, 0.16, 0.7, GOLD);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.round(s * 2.62, -0.2, -3.8 + i * 2.5, 0.16, 2, 1.7, 0.06, STONE[0]);
});
function crypts(course) {
  // Banks of tombs either side of the last lane; the drawers in play come out of the open ones.
  const drawers = course.movers.filter((m) => m.id === 'drawer');
  return build((k) => {
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) for (let r = 0; r < 2; r++) {
      const x = 22 + i * 7, z = 200 + s * 13.4, y = 1.9 + r * 4.3, open = r === 0 && drawers.some((d) => d.side === s && Math.abs(d.x - x) < 3.5), ry = s > 0 ? Math.PI : 0;
      const dx = open ? drawers.find((d) => d.side === s && Math.abs(d.x - x) < 3.5).x : x;
      k.within(mat4(dx, y, z, 0, ry, 0), () => {
        if (!open || dx === x) k.box(0, 2.15, -0.4, 7, 0.55, 2.4, SLAB);
        k.box(3.35, 0, -0.4, 0.8, 4.2, 2.2, STONE[(i + r) % 3]).box(-3.35, 0, -0.4, 0.8, 4.2, 2.2, STONE[(i + r + 1) % 3]);
        if (open) { k.box(0, 0, -1.3, 6, 4, 0.2, DARK); return; }
        const v = (i * 3 + r + (s > 0 ? 1 : 0)) % 4;
        if (v === 0) { k.box(0, 0, -1.2, 6, 4, 0.2, DARK).box(0, -1.6, -0.4, 6, 0.4, 2, STONE[2]); k.within(mat4(-1.9, -0.85, 0, 0, 0, 0), () => skull(k, 0.6)); bone(k, [-0.8, -1.2, 0.1], [2.4, -1.2, 0], 0.18); bone(k, [-0.6, -1.1, -0.4], [2.3, -1.2, -0.5], 0.18, BONE2); for (let j = 0; j < 4; j++) k.torus(-0.6 + j * 0.4, -0.95, -0.2, 0.5, 0.07, BONE, 0, Math.PI / 2, 0, Math.PI); } else {
          k.round(0, 0, -0.1, 5.7, 3.7, 0.7, 0.2, STONE[(v + i) % 3]); if (v === 1) k.box(0, 0.1, 0.3, 0.5, 2.6, 0.2, SLAB).box(0, 0.5, 0.3, 1.8, 0.5, 0.2, SLAB); else if (v === 2) k.within(mat4(0, 0.2, 0.3), () => skull(k, 0.7)); else for (let j = 0; j < 3; j++) k.box(0, 0.8 - j * 0.7, 0.28, 3.4 - j * 0.7, 0.18, 0.12, SLAB);
          k.ball(2, -1.4, 0.35, 0.3, '#6c8a5a', 0.7);
        }
      });
    }
  });
}

function hand(course) {
  const h = course.hole;
  return build((k) => {
    course.fingers.forEach((f, v) => {
      const L = Math.hypot(f.x1 - f.x0, f.z1 - f.z0), at = (u, y) => [f.x0 + (f.x1 - f.x0) * u, y, f.z0 + (f.z1 - f.z0) * u], n = v === 4 ? 2 : 3;
      for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; const p = at(a, 0.95 + Math.sin(a * 2.6) * 0.5), q = at(b, 0.95 + Math.sin(b * 2.6) * 0.5); k.rod(p, q, 0.55, BONE).ball(...p, 0.92 - i * 0.08, BONE2, 0.9); if (i === n - 1) k.ball(...q, 0.7, BONE2, 0.9); }
      k.within(mat4(...at(1 + 0.6 / L, 1.05), 0, Math.atan2(f.x1 - f.x0, f.z1 - f.z0), 0), () => k.add(new THREE.ConeGeometry(0.62, 2, 8), BONE3, mat4(0, 0, 0.3, 1.75)));
    });
    // The arm reaches in from behind the cup, over the wall.
    const wx = h.x - 22;
    for (const s of [-1, 1]) bone(k, [wx - 24, 7, h.z + s * 3], [wx - 1, 1.8, h.z + s * 1.9], 1.35, s > 0 ? BONE : BONE2);
    for (let i = 0; i < 6; i++) k.ball(wx + 0.4 + (i % 3) * 1.5, 1.7 + (i > 2 ? 0.9 : 0), h.z - 2.6 + (i % 3) * 2.4, 1.35, i % 2 ? BONE2 : BONE);
    k.within(mat4(wx - 8, 3.6, h.z, 0, Math.PI / 2, 0.02), () => k.torus(0, 0, 0, 4.4, 0.7, GOLD, 0).ball(0, 4.4, 0, 1, '#c0394a'));
  }, { outline: 0.07 });
}

function groundPlan(course, theme) {
  const h = course.hole, W = course.well, C = course.chasm;
  return carpet(course, theme, (c, B) => {
    c.fillStyle = '#5a4a3e'; c.fillRect(B.x0, B.z0, B.x1 - B.x0, B.z1 - B.z0);
    ink2d.stones(c, B, 3.2, ['#93806c', '#87745f', '#9c8a76', '#7d6b59'], 0.07, (x, z) => course.out(x, z) < 3);
    // A threadbare red runner along the way round.
    ink2d.poly(c, [[0, -8], [0, 44]], '#5e2329', 8.4); ink2d.poly(c, [[0, -8], [0, 44]], RED, 7.4); for (const s of [-1, 1]) ink2d.poly(c, [[s * 3, -8], [s * 3, 44]], GOLD, 0.24);
    for (const run of [[[96, 86], [96, 104]], [[84, 200], [16, 200]]]) { ink2d.poly(c, run, '#5e2329', 6.4); ink2d.poly(c, run, RED, 5.6); }
    ink2d.arrows(c, course.path.slice(0, -1), '#e9dcbc', { size: 1.1, every: 14, width: 0.38 });
    // A wheel of bones inlaid round the well, and a worn path of light to the skull that tells the truth.
    const x = (W.x0 + W.x1) / 2, z = (W.z0 + W.z1) / 2;
    ink2d.disc(c, x, z, 11.4, '#6d5a49'); for (const r of [11.4, 8.4]) ink2d.disc(c, x, z, r, BONE2, 0.3);
    for (let i = 0; i < 16; i++) { const a = i * 0.3927; ink2d.poly(c, [[x + Math.cos(a) * 8.8, z + Math.sin(a) * 8.8], [x + Math.cos(a) * 11, z + Math.sin(a) * 11]], BONE2, 0.55); }
    for (const p of course.portals) { ink2d.disc(c, p.x, 94, 5, p.lit ? '#2f7a68' : '#4a4058'); ink2d.disc(c, p.x, 94, 5, p.lit ? LIVE : '#6d6090', 0.22); }
    // The palm.
    ink2d.disc(c, h.x, h.z, 20.6, '#4a8a76'); ink2d.disc(c, h.x, h.z, 8.6, '#5fa58c'); ink2d.disc(c, h.x, h.z, 8.6, BONE2, 0.25);
    for (const f of course.fingers) { const a = Math.atan2(f.z0 - h.z, f.x0 - h.x); ink2d.poly(c, [[h.x + Math.cos(a) * 3.8, h.z + Math.sin(a) * 3.8], [h.x + Math.cos(a) * 7.8, h.z + Math.sin(a) * 7.8]], BONE, 1.1); for (const r of [3.8, 7.8]) ink2d.disc(c, h.x + Math.cos(a) * r, h.z + Math.sin(a) * r, 0.8, BONE); }
    ink2d.poly(c, [[h.x - 9, h.z - 2], [h.x - 19, h.z - 2]], BONE, 1.6); ink2d.poly(c, [[h.x - 9, h.z + 2], [h.x - 19, h.z + 2]], BONE, 1.6);
  }, { cut: (c) => { c.fillRect(W.x0, W.z0, W.x1 - W.x0, W.z1 - W.z0); c.fillRect(C.x0, C.z0, 10, 4.4); c.fillRect(C.x0, 67.6, 10, 16); c.fillRect(66, C.z0, 10, 16.4); c.fillRect(66, 79.6, 10, 5); } });
}

export default function buildCatacombs(course, theme) {
  const group = new THREE.Group(), fires = [], lit = new Kit();
  group.add(groundPlan(course, theme));
  // Lane walls: a stone kerb with a shelf of skulls between two rows of thigh bones.
  const knob = (y, z, c) => paint(new THREE.IcosahedronGeometry(1, 0), c, mat4(0, y, z, 0, 0, 0, 1.12, 0.13, 0.13));
  group.add(walls(course, ['lanewall'], merge([slab(-1, -0.45, 1.35, STONE[2]), slab(-0.45, 0.62, 0.7, SLAB), slab(0.8, 1.02, 1.3, STONE[1]), ...Array.from({ length: 8 }, (_, i) => knob(0.68, -0.875 + i * 0.25, i % 2 ? BONE : BONE2)), ...Array.from({ length: 8 }, (_, i) => knob(-0.36, -0.875 + i * 0.25, i % 2 ? BONE2 : BONE3))])));
  const head = new Kit(); head.within(mat4(0, 0, 0, 0, 0, 0, 1), () => { head.add(new THREE.IcosahedronGeometry(1, 1), BONE, mat4(0, 0.3, 0, 0, 0, 0, 1, 0.95, 0.85)).box(0, -0.6, 0.2, 1, 0.55, 0.8, BONE2); for (const e of [-1, 1]) head.box(e * 0.4, 0.28, 0.82, 0.5, 0.5, 0.2, DARK, 0, 0, 0.78); head.box(0, -0.12, 0.86, 0.22, 0.3, 0.12, DARK); });
  const rows = of(course, 'lanewall').flatMap((d) => { const n = 3; return Array.from({ length: n }, (_, i) => ({ d, u: (i - 1) * (d.hz * 2) / n })); });
  group.add(instances(rows, merge(head.parts), vcolMat(), ({ d, u }, i) => {
    const m = deckMat(d).multiply(mat4(0, 0.18, u)), p = new THREE.Vector3().setFromMatrixPosition(m), e = 0.5, gx = course.out(p.x + e, p.z) - course.out(p.x - e, p.z), gz = course.out(p.x, p.z + e) - course.out(p.x, p.z - e), l = Math.hypot(gx, gz) || 1;
    return { x: p.x - (gx / l) * 0.22, y: p.y, z: p.z - (gz / l) * 0.22, rot: Math.atan2(-gx, -gz) + (hash(i) - 0.5) * 0.5, s: 0.4 + hash(i, 2) * 0.06 };
  }, { shadow: false }));
  group.add(banks(course, { body: '#4f7f72', stripe: BONE }));

  const deep = chasm(course);
  group.add(hall(course, lit, fires), deep.group, giantSkull(course, lit), crypts(course), hand(course));
  group.add(build((k) => {
    // Rib walls: a row of ribs curling up out of the ground.
    for (const d of of(course, 'rib')) k.within(deckMat(d), () => { k.rod([0, -0.9, -d.hz], [0, -0.9, d.hz], 0.6, BONE3); for (let i = 0; i < 6; i++) { const z = -d.hz + 0.7 + i * ((d.hz * 2 - 1.2) / 5); k.add(limb([[0, -1.2, z, 0.62], [0.1, 0.4, z, 0.6], [-0.1, 1.7, z + 0.2, 0.42], [-0.7, 2.8, z + 0.5, 0.1]], i % 2 ? BONE : BONE2, 8), i % 2 ? BONE : BONE2); } });
    // A great rib cage arching over the lane behind the skull.
    k.tube([[96, 15.6, 119], [96, 15, 140], [96, 13.6, 164]], 0.9, BONE3, 20, 8);
    for (let i = 0; i < 6; i++) { const z = 122 + i * 7.6, t = 15 - i * 0.25; for (const s of [-1, 1]) k.add(limb([[96, t, z, 0.7], [96 + s * 7, t - 0.8, z + 0.4, 0.75], [96 + s * 13, t - 5.5, z + 0.8, 0.7], [96 + s * 13.6, 3, z + 1.1, 0.55], [96 + s * 12.8, 0.5, z + 1.3, 0.3]], i % 2 ? BONE : BONE2, 9), i % 2 ? BONE : BONE2); k.ball(96, t + 0.3, z, 1.25, BONE, 0.8); }
    // Torches in iron brackets along the lanes.
    for (const [x, z] of [[12.6, -6], [-12.6, 8], [12.6, 22], [-12.6, 36], [40, 57.4], [60, 82.6], [76, 57.4], [108.6, 86], [83.4, 98], [83.4, 126], [108.6, 150], [83.4, 166], [108.6, 194], [90, 212.6], [6, 184], [-20, 219]]) {
      const y = course.floor(x, z); const n = 0.5, gx = course.out(x + n, z) - course.out(x - n, z), gz = course.out(x, z + n) - course.out(x, z - n);
      k.cyl(x, y + 3.2, z, 0.2, 0.28, 6, IRON, 7).lathe(x - gx * 0.3, y + 6, z - gz * 0.3, [[0.25, 0], [0.7, 0.7], [0.8, 1.1], [0, 1]], IRON, 9); fires.push([x - gx * 0.3, y + 7, z - gz * 0.3, 1.5]);
    }
    // The gate at the top of the steps.
    for (const s of [-1, 1]) { k.round(s * 12.8, 11, 12, 2.6, 10, 2.6, 0.2, STONE[1]).box(s * 12.8, 16.2, 12, 3.2, 0.7, 3.2, SLAB); standAt(k, s * 12.8, 16.4, 12, s); }
    for (let i = 0; i < 11; i++) { const a = ((i + 0.5) / 11) * Math.PI; k.within(mat4(Math.cos(a) * 12.4, 16.2 + Math.sin(a) * 5, 12, 0, 0, Math.atan2(5 * Math.cos(a), -12.4 * Math.sin(a)) + Math.PI), () => k.round(0, 0, 0, 3.6, 1.9, 2.4, 0.2, STONE[i % 3])); }
    k.within(mat4(0, 21.6, 10.6, 0, Math.PI, 0), () => skull(k, 1.7));
  }));
  function standAt(k, x, y, z, s) { k.within(mat4(x, y - 0.4, z, 0, Math.PI, 0, 0.9), () => standing(k, s > 0 ? 1 : 0)); }
  const name = label(13, 1.7, (g, W, H) => { g.fillStyle = SLAB; g.fillRect(0, 0, W, H); words(g, 'ABANDON HOPE, AND BOGEYS', W / 2, H * 0.54, H * 0.4, BONE); }, 640);
  name.position.set(0, 18.9, 10.68); name.rotation.y = Math.PI; group.add(name);

  const heads = [];
  const pose = drawMovers(course, group, {
    teeth: jaw, drawer: coffinLid,
    head: (m) => { const g = new THREE.Group(), b = build((k) => { k.base = mat4(0, 0, 0, 0, Math.PI, 0); k.ball(0, 0.15, 0, 2.05, BONE, 0.98).round(0, -1.25, 0.7, 2.2, 1.1, 1.9, 0.3, BONE2); for (const e of [-1, 1]) k.ball(e * 0.82, 0.3, 1.5, 0.62, DARK, 1, 0.6); k.add(new THREE.ConeGeometry(0.32, 0.6, 3), DARK, mat4(0, -0.35, 1.95, 0, Math.PI, 0)); for (let i = -2; i <= 2; i++) k.box(i * 0.4, -1.25, 1.66, 0.07, 0.75, 0.06, DARK); }); g.add(b); heads.push({ b, m }); return g; },
    sarcophagus: () => build((k) => {
      k.round(0, -0.5, 0, 9.2, 2.6, 3.4, 0.2, STONE[2]).round(0, 1, 0, 9.5, 0.6, 3.7, 0.2, STONE[1]); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.within(mat4(-3.6 + i * 1.8, -0.4, s * 1.72, 0, s > 0 ? 0 : Math.PI, 0), () => (i % 2 ? skull(k, 0.55) : k.round(0, 0, 0, 1.2, 1.9, 0.2, 0.08, STONE[0])));
      // The knight on the lid.
      k.round(0.4, 1.65, 0, 5.4, 0.8, 1.6, 0.35, STONE[0]).ball(-3, 1.85, 0, 0.75, STONE[0]).round(-3.6, 1.45, 0, 1.6, 0.4, 2.2, 0.15, SLAB).box(0.6, 2.15, 0, 4.4, 0.16, 0.3, GOLD).box(-0.9, 2.15, 0, 0.3, 0.16, 1.5, GOLD);
      for (const s of [-1, 1]) for (const x of [-4, 4]) k.ball(x, -1.65, s * 1.3, 0.35, IRON);
    }),
  });
  const tubes = pipes(course, { rim: false, mouth: (k) => k.add(new THREE.CylinderGeometry(2.75, 2.75, 1.6, 22, 1, true), DARK, mat4(0, 2.35, 1.6, Math.PI / 2)) });
  group.add(tubes.group);

  // The cave roof, with stalactites.
  const cx = 40, cz = 96, R = 165, dome = new THREE.SphereGeometry(R, 36, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), dp = dome.attributes.position;
  for (let i = 0; i < dp.count; i++) { const s = 0.97 + (Math.sin(dp.getX(i) * 0.09) + Math.sin(dp.getZ(i) * 0.11 + dp.getY(i) * 0.1)) * 0.02; dp.setXYZ(i, dp.getX(i) * s, dp.getY(i) * s * 0.4, dp.getZ(i) * s * 1.1); }
  const roof = new THREE.Mesh(paint(dome, (x, y, z) => (Math.sin(x * 0.13) + Math.sin(z * 0.17 + y) > 0.2 ? '#5a4438' : '#4c392f')), vcolMat({ side: THREE.BackSide })); roof.position.set(cx, 0, cz); group.add(roof);
  const hang = Array.from({ length: 90 }, (_, i) => { const a = hash(i, 1) * 6.283, r = Math.sqrt(hash(i, 2)) * 130; return { x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, y: Math.sqrt(1 - (r / R) ** 2) * R * 0.4 * 0.94, s: 2 + hash(i, 3) * 3.4 }; });
  group.add(instances(hang, merge([paint(new THREE.ConeGeometry(1, 6, 6), '#54402f', mat4(0, 1.6, 0)), paint(new THREE.ConeGeometry(0.6, 3.6, 5), '#5f4a38', mat4(1.1, 0.8, 0.3))]), vcolMat(), (h) => ({ x: h.x, y: h.y, z: h.z, q: { x: 1, y: 0, z: 0, w: 0 }, s: h.s }), { shadow: false }));
  // Bone heaps and grave goods on the ledges outside the lanes.
  const ledge = []; for (let i = 0; ledge.length < 34 && i < 2500; i++) { const B = course.bounds, x = B.minX + hash(i, 11) * (B.maxX - B.minX), z = B.minZ + hash(i, 12) * (B.maxZ - B.minZ), d = course.out(x, z); if (d > 2.4 && d < 4 && !(z > 94 && z < 104 && Math.abs(x) < 40) && !(z > 205 && x > 14)) ledge.push([x, course.heightAt(x, z) + 0.2, z, i, 0.9 + hash(i, 13) * 0.9]); }
  group.add(many(ledge, (k) => { skull(k, 0.7); k.within(mat4(1.3, -0.1, 0.4, 0, 1, 0.3), () => skull(k, 0.55)); bone(k, [-1.6, -0.2, 0.6], [0.4, -0.1, 1.4], 0.2); bone(k, [-1.2, 0, -0.6], [1.2, 0.1, -0.9], 0.2, BONE2); }, { shadow: false }));

  group.add(new THREE.Mesh(merge(lit.parts), new THREE.MeshBasicMaterial({ vertexColors: true })));
  const fire = flames(fires); group.add(fire.mesh);
  for (const [x, y, z, c, s] of [[0, 12, 16, FLAME, 110], [0, 10, 60, FLAME, 150], [-22, 7, 88, LIVE, 80], [96, 9, 94, '#ff8a4a', 110], [96, 9, 140, FLAME, 110], [92, 8, 196, FLAME, 90], [46, 8, 200, FLAME, 110], [-8, 9, 200, LIVE, 90]]) { const l = new THREE.PointLight(c, s, 52, 1.4); l.position.set(x, y, z); group.add(l); }
  const dust = specks({ n: 110, box: [-36, 110, 0.5, 16, -18, 222], color: '#ffd9a0', size: 0.24, speed: 0.25, opacity: 0.6 }); group.add(dust.pts);
  const bats = batFlock(7, (i) => (i % 2 ? [96, 26, 130] : [0, 22, 66])); group.add(bats.group);
  return { group, update(time, tick) {
    const t = tick ?? time * 60;
    pose(time, t); tubes.update(time, t); deep.update(time); fire.update(time); dust.update(time); bats.update(time);
    for (const { b, m } of heads) b.rotation.z = -(moverPos(m, t).x - m.x) / m.boxes[0].r;
  } };
}
