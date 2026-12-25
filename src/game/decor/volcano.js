// Magma Mountain scenery: the lake of lava, the mountain with a stone face spilling lava, the swinging boulders, lava
// tubes, punching pillars, the steam vent and the crater. Colliders live in shared/courses/volcano.js; this only draws.
import * as THREE from 'three';
import { cyl, ico, vary, specks, solidMesh, instances, paint, merge, mat4, limb, sweepRails, carpet, ink2d, lavaMat, vcolMat } from '../wild-kit.js';
import { Sculpt, inked, wobble } from '../sculpt.js';
import { drawMovers } from '../adventure-decor-kit.js';

const ROCK = '#5d5068', ROCK2 = '#473c54', ROCK3 = '#75667f', HOT = '#ff8a2a', HOTTER = '#ffd34d';
const crackle = (x, y, z, f = 1) => Math.abs(wobble(x, y, z, f)) < 0.045;
const stone = (c, x, y, z) => { c.multiplyScalar(0.94 + 0.1 * Math.round(wobble(x, y, z, 0.55) * 1.6)); };

function groundPaint(course) {
  const P = course.peak, M = course.moat;
  return (ctx, B) => {
    ctx.fillStyle = '#5f5369'; ctx.fillRect(B.x0, B.z0, B.x1 - B.x0, B.z1 - B.z0);
    ink2d.stones(ctx, B, 3.1, ['#8d7f9c', '#877894', '#9587a4', '#80728e'], 0.1, (x, z) => z < 152);
    ink2d.stones(ctx, { x0: -72, x1: 72, z0: 152, z1: B.z1 }, 2.7, ['#a07a78', '#96706f', '#a98482', '#8d6869'], 0.1);
    // Tee mat, and a line down the way to go.
    ctx.fillStyle = '#c96a2c'; ctx.fillRect(-9.6, -13, 19.2, 20);
    ctx.fillStyle = '#e58a3c'; ctx.fillRect(-9, -12.4, 18, 18.8);
    ctx.fillStyle = '#ffd9a0'; ctx.fillRect(-9, -0.25, 18, 0.5);
    ink2d.arrows(ctx, [[0, 10], [0, 56]], '#ffb45e', { every: 9 });
    ink2d.arrows(ctx, [[8, 64], [50, 64]], '#ffb45e', { every: 8 });
    ink2d.arrows(ctx, [[60, 70], [60, 132]], '#ffb45e', { every: 9 });
    ink2d.arrows(ctx, course.ledge, '#ffcf8a', { every: 9 });
    // Scorch marks under the boulders.
    for (const m of course.movers) if (m.id === 'boulder') { ctx.fillStyle = 'rgba(50,30,50,0.45)'; ctx.fillRect(m.x - 7.6, m.z - 1.6, 15.2, 3.2); }
    // Three painted trails lead to the tubes. More flames: further up the mountain.
    for (const t of course.portals) {
      ink2d.poly(ctx, [[24, 138 + (t.z - 138) * 0.4], [14, t.z], [t.x, t.z]], t.color, 1.3);
      for (let i = 0; i < t.rank; i++) {
        const x = 9.5 - i * 2.6 + (t.rank - 1) * 1.3, z = t.z;
        ink2d.disc(ctx, x, z, 1.25, '#3a2c42');
        ink2d.poly(ctx, [[x - 0.7, z - 0.55], [x - 0.1, z - 0.8], [x + 0.95, z], [x - 0.1, z + 0.8], [x - 0.7, z + 0.55]], HOTTER);
      }
    }
    for (const m of course.movers) if (m.id === 'pillar') { ctx.save(); ctx.translate(m.x, m.z); ctx.rotate(-m.phase); ctx.fillStyle = '#2c2233'; ctx.fillRect(-2.3, -2.3, 4.6, 4.6); ctx.strokeStyle = HOT; ctx.lineWidth = 0.35; ctx.strokeRect(-2.1, -2.1, 4.2, 4.2); ctx.restore(); }
    // The crater: turf in rings, with paved bridges.
    for (const [r, c] of [[P.rCrater + 1, '#6fae52'], [17.6, '#7fc05c'], [14.6, '#6fae52'], [M.r1 + 0.7, '#4a3a44'], [M.r0 + 0.2, '#4a3a44'], [M.r0 - 0.4, '#8fd068'], [4.4, '#a5e07a']]) ink2d.disc(ctx, P.x, P.z, r, c);
    for (const b of M.bridges) { const d = [Math.cos(b), Math.sin(b)]; ink2d.poly(ctx, [[P.x + d[0] * 5.4, P.z + d[1] * 5.4], [P.x + d[0] * 13.4, P.z + d[1] * 13.4]], '#b79a86', M.w * 2 - 0.4); ink2d.arrows(ctx, [[P.x + d[0] * 13.5, P.z + d[1] * 13.5], [P.x + d[0] * 6, P.z + d[1] * 6]], '#ffe2b0', { every: 4, size: 1.1 }); }
  };
}

function lavaSheet(course, mat) {
  const B = course.bounds, g = new THREE.PlaneGeometry(B.maxX - B.minX, B.maxZ - B.minZ).rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, mat);
  m.position.set((B.minX + B.maxX) / 2, course.lavaY, (B.minZ + B.maxZ) / 2);
  return m;
}

// A carved stone head as big as a house, leaning back against the mountain with lava pouring from its mouth.
function face() {
  const s = new Sculpt(1.6);
  s.box(0, 9, 0, [10.5, 11, 4.4], ROCK, { r: 3 }).box(0, 20.5, -0.4, [8, 3, 3.6], ROCK, { r: 1.6 });
  for (const e of [-1, 1]) {
    s.box(e * 11, 10.5, -0.8, [1.7, 3.6, 2.4], ROCK2, { r: 0.9 });
    s.limb([[e * 1.4, 14, 4.2, 1.2], [e * 5, 15.6, 4.6, 1.6], [e * 9, 14.6, 3.2, 1.3]], ROCK3, { k: 0.9 });
    s.ball(e * 6.4, 6.6, 4, 2.4, ROCK, { k: 1.4 });
  }
  s.limb([[0, 14, 4, 1.1], [0, 9.6, 6, 1.8]], ROCK3, { k: 1 }).ball(-1.6, 8.9, 5.2, 1.2, ROCK3).ball(1.6, 8.9, 5.2, 1.2, ROCK3);
  s.limb([[-6, 5.4, 4.4, 0.9], [0, 6.6, 5.2, 1], [6, 5.4, 4.4, 0.9]], ROCK3, { k: 0.6 });
  s.limb([[-5.4, -0.6, 4.6, 1], [0, -1.6, 5.4, 1.1], [5.4, -0.6, 4.6, 1]], ROCK3, { k: 0.6 });
  s.carve((q) => q.box(0, 2.4, 6, [5.2, 2.6, 4.4], '#ff7a24', { r: 1.6, k: 0.4 }));
  for (const e of [-1, 1]) s.carve((q) => q.ball(e * 4.9, 12, 5, 2.1, '#ffb02e', { s: [1.15, 0.75, 1], k: 0.35 }));
  const parts = [s.geometry(0.42, { tint: (c, x, y, z) => { if (c.r > 0.75 && c.b < 0.2) return null; stone(c, x, y, z); return crackle(x, y, z, 0.28) && y > 14 ? HOT : null; }, bump: (x, y, z) => wobble(x, y, z, 0.8) * 0.16 })];
  for (const e of [-1, 1]) parts.push(paint(cyl(0.9, 0.75, 1.8, 6), '#d8c9b4', mat4(e * 2.9, 4.4, 4.7, 0.1)), paint(cyl(0.9, 0.7, 1.7, 6), '#cbbba6', mat4(e * 1, 4.6, 5, 0.1)), paint(cyl(0.7, 0.9, 1.9, 6), '#d8c9b4', mat4(e * 4, 0.6, 4.6)));
  const mesh = inked(merge(parts), 0.12);
  const eyes = new THREE.Mesh(merge([-1, 1].map((e) => paint(new THREE.SphereGeometry(1.15, 14, 10), '#ffe27a', mat4(e * 4.9, 12, 3.4)))), new THREE.MeshBasicMaterial({ vertexColors: true }));
  mesh.add(eyes);
  return { mesh, eyes };
}

// Rounded rock with a glowing mouth: one behind each tube, and an arch over each way out.
function tubeWall(course) {
  const s = new Sculpt(1.2), T = course.portals, x = T[0].x;
  s.box(x - 5, 3.2, T[0].z / 2 + T[2].z / 2, [4.6, 5, 11], ROCK, { r: 2.4 });
  s.ball(x - 6, 7.5, 134, 5, ROCK3, { s: [1, 0.8, 1.2] }).ball(x - 6.4, 7.2, 143, 4.4, ROCK, { s: [1, 0.9, 1.1] }).ball(x - 4, 1, 126.6, 3.2, ROCK2).ball(x - 4, 1, 149.6, 3.2, ROCK2);
  for (const t of T) s.limb([[x - 0.7, 2.2, t.z - 0.01, 3.1], [x - 0.7, 2.2, t.z + 0.01, 3.1]], ROCK3, { k: 0.8 });
  for (const t of T) s.carve((q) => q.limb([[x + 5, 2.1, t.z, 2.55], [x - 6, 2.1, t.z, 2.3]], '#2a1c30', { k: 0.3 }));
  const g = s.geometry(0.34, { tint: (c, px, py, pz) => { stone(c, px, py, pz); return py > 5.4 && crackle(px, py, pz, 0.5) ? HOT : null; }, bump: (a, b, c) => (a > x + 0.4 ? 0 : wobble(a, b, c, 1.1) * 0.18) });
  const group = new THREE.Group();
  group.add(inked(g, 0.08));
  for (const t of T) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.24, 8, 28), new THREE.MeshBasicMaterial({ color: t.color }));
    ring.rotation.y = Math.PI / 2; ring.position.set(x + 1.75, 2.1, t.z);
    const deep = new THREE.Mesh(new THREE.CircleGeometry(2.5, 24), new THREE.MeshBasicMaterial({ color: '#1a1020' }));
    deep.rotation.y = Math.PI / 2; deep.position.set(x - 1.6, 2.1, t.z);
    group.add(ring, deep);
    // The way out: a stone arch in the same colour.
    const a = new Sculpt(0.7), o = t.to, arch = new THREE.Group();
    a.limb([[-3.7, -1, 0, 1.2], [-3.6, 2.4, 0, 1.05], [-2, 4.9, 0, 0.95], [0, 5.7, 0, 1], [2, 4.9, 0, 0.95], [3.6, 2.4, 0, 1.05], [3.7, -1, 0, 1.2]], ROCK3);
    arch.add(a.mesh(0.3, { tint: stone, bump: (p, q, r) => wobble(p, q, r, 1.4) * 0.12 }));
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.18, 8, 26), new THREE.MeshBasicMaterial({ color: t.color }));
    hoop.position.set(0, 2.3, 0.75); arch.add(hoop);
    const dark = new THREE.Mesh(new THREE.CircleGeometry(2.9, 24), new THREE.MeshBasicMaterial({ color: '#1a1020', side: THREE.DoubleSide }));
    dark.position.set(0, 2.3, 0.1); arch.add(dark);
    arch.position.set(o.x, o.y, o.z); arch.rotation.y = o.yaw;
    group.add(arch);
  }
  return group;
}

function gantry(m) {
  const s = new Sculpt(0.9);
  s.limb([[-11.6, -5, 0, 2], [-11, 5, 0, 1.5], [-8.5, 12.6, 0, 1.3], [-3, 15.6, 0, 1.2], [3, 15.6, 0, 1.2], [8.5, 12.6, 0, 1.3], [11, 5, 0, 1.5], [11.6, -5, 0, 2]], ROCK);
  s.ball(-11.5, 0, 0.8, 2.4, ROCK2).ball(11.5, 0, -0.8, 2.4, ROCK2).ball(0, 15.6, 0, 1.7, ROCK3);
  const g = s.mesh(0.42, { tint: (c, x, y, z) => { stone(c, x, y, z); return crackle(x, y, z, 0.35) ? HOT : null; }, bump: (x, y, z) => wobble(x, y, z, 0.9) * 0.22, outline: 0.09 });
  g.position.set(m.x, 0, m.z);
  return g;
}
function boulder(course) {
  const L = course.boulder.len, R = course.boulder.r, g = new THREE.Group();
  const s = new Sculpt(0.8);
  s.ball(0, -L, 0, R * 0.98, ROCK2);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, y = -0.8 + i * 0.2; s.ball(Math.cos(a) * R * 0.55, -L + y * R * 0.6, Math.sin(a) * R * 0.55, R * 0.5, i % 2 ? ROCK : ROCK2); }
  g.add(s.mesh(0.26, { tint: (c, x, y, z) => { stone(c, x, y, z); return crackle(x * 1.2, y * 1.2, z * 1.2, 0.8) ? HOT : null; }, bump: (x, y, z) => wobble(x, y, z, 1.6) * 0.1 }));
  const chain = [];
  for (let y = -0.4, i = 0; y > -L + R; y -= 0.72, i++) chain.push(paint(new THREE.TorusGeometry(0.4, 0.13, 6, 10), i % 2 ? '#8b8593' : '#a39dab', mat4(0, y, 0, 0, i % 2 ? Math.PI / 2 : 0, 0, 0.8, 1.25, 1)));
  g.add(solidMesh(chain));
  return g;
}
function pillar(course, m) {
  const P = course.pillar, parts = [], r = 0.72;
  for (const [x, z, h] of [[0, 0, 0], [1.02, 0.55, -0.35], [1.02, -0.6, -0.15], [-1.02, 0.6, -0.1], [-1.02, -0.55, -0.4], [0, 1.15, -0.2], [0, -1.15, -0.3]]) {
    parts.push(paint(cyl(r, r, P.h, 6), z > 0 ? '#6b5d78' : '#574a64', mat4(x, h, z)), paint(cyl(r * 0.86, r * 0.86, 0.08, 6), HOTTER, mat4(x, h + P.h / 2 + 0.02, z)), paint(cyl(r * 1.02, r * 1.02, 0.3, 6), HOT, mat4(x, h + P.h / 2 - 1.1, z)));
  }
  const g = new THREE.Group(), o = solidMesh(parts);
  o.rotation.y = m.phase;
  g.add(o);
  return g;
}
function basalt(p) {
  // A cluster of hexagonal columns as wide as its collider.
  const parts = [paint(cyl(p.r * 0.5, p.r * 0.5, p.high + 1, 6), ROCK3, mat4(0, p.high / 2 - 0.5, 0))];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, h = p.high * (0.5 + vary(i, p.x) * 0.45), r = p.r * 0.3, x = Math.cos(a) * p.r * 0.72, z = Math.sin(a) * p.r * 0.72;
    parts.push(paint(cyl(r, r * 1.04, h + 1, 6), [ROCK, ROCK2, '#655670'][i % 3], mat4(x, h / 2 - 0.5, z, 0, i)), paint(cyl(r * 0.84, r * 0.84, 0.07, 6), '#9a8ba6', mat4(x, h + 0.02, z, 0, i)));
  }
  parts.push(paint(cyl(p.r * 0.42, p.r * 0.42, 0.08, 6), '#a798b3', mat4(0, p.high + 0.02, 0)));
  return merge(parts).applyMatrix4(mat4(p.x, p.y, p.z));
}

export default function build(course, theme) {
  const group = new THREE.Group(), C = course.peak;
  const lava = lavaMat();
  group.add(lavaSheet(course, lava));
  group.add(carpet(course, theme, groundPaint(course), { edge: 0.62, cut: (ctx) => {
    // The lava ring in the crater, in three pieces between the bridges.
    const M = course.moat;
    M.bridges.forEach((b, i) => {
      const e = M.bridges[(i + 1) % 3] + (i === 2 ? Math.PI * 2 : 0), a = M.w / M.r1, q = M.w / M.r0;
      ctx.beginPath(); ctx.arc(C.x, C.z, M.r1 - 0.2, b + a, e - a); ctx.arc(C.x, C.z, M.r0 + 0.4, e - q, b + q, true); ctx.fill();
    });
  } }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(course.moat.r0 - 0.4, course.moat.r1 + 0.6, 48).rotateX(-Math.PI / 2), lava);
  ring.position.set(C.x, C.floor - 1.1, C.z);
  group.add(ring);

  // Walls: a rounded basalt kerb with a seam of lava glowing along its shoulder.
  const kerb = [[-0.45, -3.4], [-0.5, -0.75], [-0.42, -0.72], [-0.42, -0.5], [-0.52, -0.46], [-0.46, -0.12], [-0.2, 0.06], [0.2, 0.06], [0.46, -0.12], [0.55, -0.6], [0.6, -3.4]];
  const warm = [ROCK2, HOT, HOT, HOT, ROCK3, '#8d7d98', '#9a8aa5', '#8d7d98', ROCK, ROCK2];
  group.add(sweepRails(course, 'bumperwall', kerb, (i, a) => (i === 0 && Math.floor(a / 1.7) % 2 ? '#514560' : warm[i])));
  // The obsidian: a slab of black glass with violet lights in it.
  group.add(sweepRails(course, 'obsidian', [[-0.45, -6], [-0.5, -0.4], [-0.2, 0.05], [0.4, 0.05], [0.9, -0.5], [1, -6]], (i, a) => (i === 0 ? (Math.floor(a * 0.9 + 0.4) % 4 === 0 ? '#8f6bd8' : Math.floor(a * 0.9) % 3 ? '#2b2140' : '#3d2f5c') : i === 1 ? '#c9a9ff' : '#4a3a6c')));

  const F = face();
  F.mesh.position.set(0, -1.5, 178.5); F.mesh.rotation.set(-0.3, Math.PI, 0, 'YXZ');
  group.add(F.mesh);
  // The lava it spills, down to the lake.
  const fall = new THREE.Mesh(new THREE.CylinderGeometry(4, 5.6, 9, 20, 6, true, Math.PI / 2, Math.PI).scale(1, 1, 0.55), lava);
  fall.position.set(0, -2.4, 173.4); fall.rotation.x = 0.28;
  group.add(fall);

  group.add(tubeWall(course), solidMesh(course.props.filter((p) => p.kind === 'basalt').map(basalt)));
  for (const m of course.movers) if (m.id === 'boulder') group.add(gantry(m));
  const pose = drawMovers(course, group, { boulder: () => boulder(course), pillar: (m) => pillar(course, m) });

  // Glowing cracks run down the cone from the rim, clear of the lanes.
  const cracks = [];
  for (let i = 0; i < 22; i++) {
    let a = (i / 22) * Math.PI * 2 + vary(i) * 0.25;
    const pts = [];
    for (let r = C.rRim - 1; r < C.rRim + 30; r += 2) {
      a += (vary(i, r) - 0.5) * 0.14;
      const x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r;
      if (course.out(x, z) < 1.8 || Math.abs(x) < 13 && z < C.z) break;
      pts.push([x, course.heightAt(x, z) - 0.05, z, 0.42 * (1 - (r - C.rRim) / 34)]);
    }
    if (pts.length > 2) cracks.push(limb(pts, HOT, 5));
  }
  if (cracks.length) group.add(new THREE.Mesh(merge(cracks), new THREE.MeshBasicMaterial({ color: 0xff8a2a })));

  // A lip of boulders round the crater, open where the ledge comes in.
  const lip = new Sculpt(0.7), [ex, ez] = course.ledge.at(-1), door = Math.atan2(ez - C.z, ex - C.x);
  for (let i = 0; i < 46; i++) { const a = door + 0.4 + (i / 45) * (Math.PI * 2 - 0.8), r = C.rCrater + 0.7 + vary(i) * 0.4; lip.ball(C.x + Math.cos(a) * r, C.floor + 0.2, C.z + Math.sin(a) * r, 1.5 + vary(i, 2) * 0.5, i % 3 ? ROCK : ROCK3, { s: [1, 0.85, 1] }); }
  group.add(lip.mesh(0.5, { tint: stone, bump: (x, y, z) => wobble(x, y, z, 1.3) * 0.12 }));

  // Rocky crags standing in the lake.
  const crag = new Sculpt(0.7);
  crag.ball(0, 0, 0, 1.6, ROCK2, { s: [1.2, 1.1, 1] }).limb([[0, 0, 0, 1.2], [0.3, 2.6, 0.1, 0.35]], ROCK).limb([[1, -0.3, 0.3, 0.9], [1.5, 1.5, 0.4, 0.25]], ROCK3).limb([[-1, -0.3, -0.2, 0.9], [-1.3, 1.1, -0.3, 0.3]], ROCK);
  const cragGeo = crag.geometry(0.36, { tint: (c, x, y, z) => (y < 0.1 ? HOT : stone(c, x, y, z)), bump: (x, y, z) => wobble(x, y, z, 1.8) * 0.12 });
  const crags = [];
  for (let i = 0; i < 400 && crags.length < 46; i++) {
    const x = -105 + vary(i, 1) * 210, z = -50 + vary(i, 2) * 370;
    if (course.out(x, z) < 9 || course.heightAt(x, z) > -5 || (Math.abs(x) < 16 && z > 150 && z < 180) || crags.some((c) => Math.hypot(c.x - x, c.z - z) < 11)) continue;
    crags.push({ x, z, y: course.lavaY + 0.1, rot: i, s: 1.2 + vary(i, 3) * 2.6 });
  }
  for (const p of course.props) if (p.kind === 'crag') crags.push({ ...p, y: p.y - p.s * 1.1 });
  group.add(instances(crags, cragGeo, vcolMat(), (c) => c));

  // The steam vent: rocks round a glowing throat, with steam climbing out of it.
  const V = course.vent, vent = new THREE.Group();
  vent.position.set(V.x, V.y, V.z);
  const rim = new Sculpt(0.4);
  for (let i = 0; i < 13; i++) { const a = (i / 13) * Math.PI * 2; rim.ball(Math.cos(a) * V.r, -0.12, Math.sin(a) * V.r, 0.62 + vary(i) * 0.22, i % 2 ? ROCK : ROCK3, { s: [1.1, 0.7, 1.1] }); }
  vent.add(rim.mesh(0.18, { tint: stone, outline: 0.05 }));
  const flat = (r, color, y) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.position.y = y; return m; };
  const throat = flat(V.r * 0.5, 0xffd34d, 0.12);
  vent.add(flat(V.r * 0.92, 0xff7a24, 0.09), throat);
  const puffs = Array.from({ length: 9 }, (_, i) => {
    const m = new THREE.Mesh(ico(1, 2), new THREE.MeshBasicMaterial({ color: 0xfff3e4, transparent: true, opacity: 0.5, depthWrite: false }));
    m.userData.u = i / 9;
    vent.add(m);
    return m;
  });
  group.add(vent);

  // Smoke from the crater's back rim, and a taller volcano erupting on the horizon.
  const smokeAt = [{ x: C.x - 12, y: C.rim + 1, z: C.z + 20, s: 1.2 }, { x: -190, y: 128, z: 470, s: 7 }];
  const smoke = smokeAt.flatMap((o) => Array.from({ length: 10 }, (_, i) => {
    const m = new THREE.Mesh(ico(1.6, 2), new THREE.MeshBasicMaterial({ color: 0x5c4650, transparent: true, depthWrite: false, fog: o.s < 2 }));
    m.userData = { o, u: i / 10, i };
    group.add(m);
    return m;
  }));
  const far = [-190, 470];
  group.add(new THREE.Mesh(merge([paint(cyl(20, 150, 170, 16), '#6a3f48', mat4(far[0], 40, far[1])), paint(cyl(19, 19, 3, 16), '#ffb03a', mat4(far[0], 125, far[1]))]), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })));
  const streams = [];
  for (const [dx, k] of [[-0.3, 0.9], [0.2, 0.6], [0.65, 0.75]]) streams.push(limb(Array.from({ length: 7 }, (_, i) => { const u = (i / 6) * k, r = 20 + 130 * u, a = -Math.PI / 2 + 0.35 + dx + Math.sin(i * 1.7) * 0.05; return [far[0] + Math.cos(a) * r, 125 - 170 * u, far[1] + Math.sin(a) * r, 4.5 - u * 2]; }), '#ff9a2e', 5));
  group.add(new THREE.Mesh(merge(streams), new THREE.MeshBasicMaterial({ color: 0xff8a2a, fog: false })));

  const embers = specks({ n: 420, box: [-90, 95, -2, 36, -30, 280], color: 0xffa63d, size: 0.45, speed: 2.6, sway: 1.4, additive: true });
  group.add(embers.pts);
  const glows = [[30, 4, 50, 170], [0, 5, 166, 260], [C.x, C.floor + 3, C.z, 130]].map(([x, y, z, k]) => { const l = new THREE.PointLight(0xff7a2a, k, 52, 1.5); l.position.set(x, y, z); l.userData.k = k; group.add(l); return l; });

  return {
    group,
    update(t, tick) {
      lava.uniforms.t.value = t;
      pose(t, tick);
      glows.forEach((l, i) => { l.intensity = l.userData.k * (1 + Math.sin(t * 5 + i) * 0.08 + Math.sin(t * 13 + i * 2) * 0.05); });
      F.eyes.material.color.setScalar(0.85 + 0.15 * Math.sin(t * 3));
      throat.scale.setScalar(1 + Math.sin(t * 6) * 0.12);
      for (const p of puffs) {
        const u = (p.userData.u + t * 0.55) % 1;
        p.position.set(Math.sin(u * 9 + p.userData.u * 20) * 0.5, u * 12, Math.cos(u * 7 + p.userData.u * 20) * 0.5);
        p.scale.setScalar(0.5 + u * 1.9);
        p.material.opacity = 0.5 * (1 - u);
      }
      for (const m of smoke) {
        const { o, u: u0, i } = m.userData, u = (u0 + t * (o.s > 2 ? 0.03 : 0.07)) % 1;
        m.position.set(o.x + (u * 9 + Math.sin(i * 2.4) * 1.6) * o.s, o.y + u * 24 * o.s, o.z + Math.cos(i * 1.9) * 1.6 * o.s);
        m.scale.setScalar((0.8 + u * 2.4) * o.s);
        m.material.opacity = 0.75 * Math.min(1, u * 6) * (1 - u);
      }
      embers.update(t);
    },
  };
}
