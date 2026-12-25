// Crystal Cavern scenery: the cave roof, crystal mirrors, the turning prism, the gate, the chasm with its runaway mine
// cart, the geode, glowing crystals and mushrooms. Colliders live in shared/courses/crystal.js; this only draws.
import * as THREE from 'three';
import { cyl, cone, ico, box, vary, instances, drawProps, specks, solidMesh, vcolMat, paint, merge, mat4, glowMat, limb, sweepRails, carpet, ink2d } from '../wild-kit.js';
import { Sculpt, wobble } from '../sculpt.js';
import { drawMovers } from '../adventure-decor-kit.js';

const GEMS = ['#ff6ae0', '#54e8ff', '#a98bff', '#7dffb0'];
const MIRROR = ['#54e8ff', '#ff6ae0', '#ffd257', '#7dffb0', '#a98bff', '#ff8f6a'];
const STONE = '#6a5c94', STONE2 = '#5a4d82', STONE3 = '#7d6fa8';

/** A cut crystal: a six-sided shaft with a bevelled point, light on some faces and darker on others. */
function shard(r, h, lean = 0.12) {
  const g = new THREE.LatheGeometry([[0, 0], [r * 0.72, 0], [r, h * 0.16], [r * 0.94, h * 0.66], [r * 0.5, h * 0.88], [0, h]].map(([x, y]) => new THREE.Vector2(x, y)), 6);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + lean * r * (p.getY(i) / h) ** 2);
  return paint(g, (x, y, z) => ['#ffffff', '#d2d2de', '#f1f1f8', '#b9b9cc', '#e6e6f0', '#c6c6d6'][(Math.floor(((Math.atan2(z, x) + Math.PI) / Math.PI) * 3) + (y > h * 0.66 ? 2 : 0)) % 6]);
}
function cluster(k) {
  const parts = [shard(0.6, 3.8)];
  for (let i = 0; i < 8; i++) {
    const a = i * 0.8 + k, t = 0.35 + vary(i, k) * 0.5, s = 1 - (i > 4 ? 0.45 : 0);
    parts.push(shard((0.28 + vary(i, k + 1) * 0.18) * s, (1.6 + vary(i, k + 2) * 1.5) * s).applyMatrix4(mat4(Math.cos(a) * 0.45, -0.1, Math.sin(a) * 0.45, Math.sin(a) * t, i, -Math.cos(a) * t)));
  }
  return merge(parts);
}

function groundPaint(course) {
  const G = course.geode, H = course.hub;
  return (ctx, B) => {
    ctx.fillStyle = '#2c4a66'; ctx.fillRect(B.x0, B.z0, B.x1 - B.x0, B.z1 - B.z0);
    ink2d.stones(ctx, B, 3.4, ['#3f7f94', '#3a7489', '#47899d', '#356b80', '#4a7ea6'], 0.07);
    // Veins of light in the floor.
    for (let i = 0; i < 90; i++) {
      let x = B.x0 + vary(i, 1) * (B.x1 - B.x0), z = B.z0 + vary(i, 2) * (B.z1 - B.z0), a = i;
      const pts = [[x, z]];
      for (let k = 0; k < 6; k++) { a += (vary(i, k + 5) - 0.5) * 1.6; x += Math.cos(a) * 2; z += Math.sin(a) * 2; pts.push([x, z]); }
      ink2d.poly(ctx, pts, ['#6fe9ff', '#c79bff', '#7dffc4'][i % 3], 0.16);
    }
    ctx.fillStyle = '#5c45a0'; ctx.fillRect(-7.8, -13, 15.6, 20);
    ctx.fillStyle = '#8f6be0'; ctx.fillRect(-7.2, -12.4, 14.4, 18.8);
    ctx.fillStyle = '#e8dcff'; ctx.fillRect(-7.2, -0.25, 14.4, 0.5);
    // A brass inlay runs down the middle and turns in front of every mirror: that is the line to play.
    ink2d.poly(ctx, [...course.path.slice(0, 4)], '#e3b95a', 0.42);
    ink2d.poly(ctx, course.path.slice(4, 8).concat([[G.x - 14, course.path[7][1]]]), '#e3b95a', 0.42);
    course.corners.forEach((c, i) => { ink2d.disc(ctx, c.x, c.z, 1.9, '#24384f'); ink2d.disc(ctx, c.x, c.z, 1.5, MIRROR[i]); ink2d.disc(ctx, c.x, c.z, 0.7, '#ffffff'); });
    // Steps down.
    for (const [x0, z0, x1, z1] of [[18, 55, 24, 73], [51, 82, 69, 88], [-13, 155, -7, 173], [20, 193, 26, 211]]) for (let k = 0; k < 6; k += 2) {
      ctx.fillStyle = '#c9a35a';
      if (x1 - x0 === 6) ctx.fillRect(x0 + k, z0, 1, z1 - z0); else ctx.fillRect(x0, z0 + k, x1 - x0, 1);
    }
    // The chamber of the prism.
    for (const [r, c] of [[17, '#4b3f86'], [15.6, '#5a4c9c'], [10, '#4b3f86'], [8.6, '#6a59b4'], [2.6, '#e3b95a']]) ink2d.disc(ctx, H.x, H.z, r, c);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; ink2d.poly(ctx, [[H.x + Math.cos(a) * 11.2, H.z + Math.sin(a) * 11.2], [H.x + Math.cos(a) * 14.4, H.z + Math.sin(a) * 14.4]], i % 6 ? '#8d7ad8' : '#ffd257', 0.4); }
    ink2d.arrows(ctx, [[74, H.z], [89, H.z]], '#ffd257', { every: 4 });
    ink2d.arrows(ctx, [[46, H.z], [34, H.z]], '#9fefff', { every: 4 });
    for (const b of course.bridges) { ctx.fillStyle = '#8a7a5e'; ctx.fillRect(course.chasm.x0 - 2, b.z - b.w - 1, course.chasm.x1 - course.chasm.x0 + 4, b.w * 2 + 2); for (let x = course.chasm.x0 - 2, i = 0; x < course.chasm.x1 + 2; x += 1.6, i++) { ctx.fillStyle = i % 2 ? '#b39a6c' : '#a58c60'; ctx.fillRect(x, b.z - b.w - 1, 1.45, b.w * 2 + 2); } }
    // The geode: bands of agate closing in on the cup.
    const cols = ['#5b3c9c', '#8f63d8', '#c79bff', '#f0dcff', '#7de0d0', '#3fae9c', '#c9fff0', '#59c79a', '#4fb98c'];
    cols.forEach((c, i) => {
      ctx.beginPath();
      for (let k = 0; k <= 60; k++) { const a = (k / 60) * Math.PI * 2, r = (G.r + 1 - i * 1.15) * (1 + Math.sin(a * 5 + i * 0.5) * 0.02 * (i > 0)); ctx.lineTo(G.x + Math.cos(a) * r, G.z + Math.sin(a) * r); }
      ctx.fillStyle = c; ctx.fill();
    });
  };
}

export default function build(course, theme) {
  const group = new THREE.Group(), mat = vcolMat(), B = course.bounds, C = course.chasm, H = course.hub;
  const cx = (B.minX + B.maxX) / 2, cz = (B.minZ + B.maxZ) / 2;
  group.add(carpet(course, theme, groundPaint(course), { edge: 0.62, cut: (ctx) => {
    let z = C.z0 - 1;
    for (const b of course.bridges) { ctx.fillRect(C.x0, z, C.x1 - C.x0, b.z - b.w - z); z = b.z + b.w; }
    ctx.fillRect(C.x0, z, C.x1 - C.x0, C.z1 - z);
  } }));

  // Walls: cut stone with a channel of light along the top.
  const kerb = [[-0.45, -4], [-0.5, -1.7], [-0.62, -1.6], [-0.62, -1.2], [-0.5, -1.1], [-0.5, -0.2], [-0.34, 0.02], [0.34, 0.02], [0.55, -0.2], [0.7, -4]];
  group.add(sweepRails(course, 'bumperwall', kerb, (i, a) => (i === 4 || i === 0 ? (Math.floor(a / 2.2 + (i ? 0.5 : 0)) % 2 ? STONE : STONE2) : i < 4 ? '#c9a35a' : i === 6 ? '#8d7fba' : STONE3)));
  const seam = sweepRails(course, 'bumperwall', [[-0.2, 0.05], [-0.14, 0.12], [0.14, 0.12], [0.2, 0.05]], ['#ffffff'], glowMat('#7de8ff', 0.7));
  seam.castShadow = false;
  group.add(seam);

  // Mirrors: a polished face to play off, backed by a row of tall crystals, each corner its own colour.
  const plan = new THREE.Shape([[0.5, -1], [1, -0.72], [1, 0.72], [0.5, 1], [-0.5, 1], [-1, 0.72], [-1, -0.72], [-0.5, -1]].map(([x, z]) => new THREE.Vector2(x, z)));
  const slab = paint(new THREE.ExtrudeGeometry(plan, { depth: 2, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, 1, 0), (x, y, z) => (y > 0.99 ? '#ffffff' : Math.abs(z) < 0.72 ? '#cfcfe0' : z > 0 ? '#8d8da8' : '#a9a9c2'));
  const shine = [-1, 1].flatMap((e) => [[-0.35, 0.16], [0.12, 0.06]].map(([z, w]) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([e * 1.02, -0.7, z - w, e * 1.02, -0.7, z + w, e * 1.02, 0.7, z + w + 0.35, e * 1.02, -0.7, z - w, e * 1.02, 0.7, z + w + 0.35, e * 1.02, 0.7, z - w + 0.35], 3))));
  const shineGeo = merge(shine.map((g) => { g.computeVertexNormals(); return paint(g, '#ffffff'); }));
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false });
  const mirrorMats = MIRROR.map((c) => glowMat(c, 0.16, { vertexColors: true }));
  const lights = [];
  MIRROR.forEach((c, k) => {
    const own = course.decks.filter((d) => d.mirror === k), K = course.corners[k];
    const at = (d) => ({ x: d.x, y: d.y, z: d.z, rot: d.yaw, s: [d.hx, d.hy, d.hz] });
    group.add(instances(own, slab, mirrorMats[k], at), instances(own, shineGeo, shineMat, at, { shadow: false }));
    const row = [];
    own.forEach((d, i) => { for (const u of [-0.6, 0.1, 0.8]) { const n = i * 3 + u * 2; row.push({ x: d.x + Math.sin(d.yaw) * d.hz * u + K.nx * (0.7 + vary(n, k) * 0.5), z: d.z + Math.cos(d.yaw) * d.hz * u + K.nz * (0.7 + vary(n, k) * 0.5), y: d.y - d.hy, rot: n, s: [0.8 + vary(n, 3) * 0.5, 7 + vary(n, k + 2) * 5.5, 0.8 + vary(n, 3) * 0.5] }); } });
    group.add(instances(row, shard(1, 1, 0.1), mirrorMats[k], (p) => p));
    const mid = own[Math.floor(own.length / 2)];
    if (k % 2 === 0) lights.push([mid.x - K.nx * 5, mid.y + 5, mid.z - K.nz * 5, c, 130]);
  });

  const gemMats = GEMS.map((c) => glowMat(c, 0.38, { vertexColors: true }));
  group.add(drawProps(course, 'crystals', GEMS.map((_, k) => cluster(k)), gemMats));
  const cap = (k) => {
    const s = new Sculpt(0.12), one = (x, z, h, r) => { s.limb([[x, -0.2, z, 0.17 * r], [x * 1.15, h, z * 1.15, 0.12 * r]], '#cfc6e8').ball(x * 1.15, h, z * 1.15, 0.78 * r, '#ffffff', { s: [1, 0.62, 1], k: 0.08 }); };
    one(0, 0, 1.4, 1); one(0.8, 0.3 + k * 0.1, 0.8, 0.6); one(-0.55, 0.65, 0.6, 0.5);
    return s.geometry(0.2, { tint: (c, x, y, z) => (c.g > 0.9 && wobble(x, y, z, 5) > 0.35 ? '#a9a9c4' : null) });
  };
  group.add(drawProps(course, 'glowcap', GEMS.map((_, k) => cap(k)), GEMS.map((c) => glowMat(c, 0.5, { vertexColors: true })), { shadow: false }));
  const drip = (v) => new Sculpt(0.5).limb([[0, -0.4, 0, 1.15], [0.05, 0.8, 0, 0.72], [0, 2.1, 0, 0.42], [0.05, 3.5, 0, 0.12]], STONE).limb([[1.1, -0.3, 0.3 + v, 0.62], [1.15, 0.8, 0.3 + v, 0.34], [1.15, 1.8, 0.3 + v, 0.1]], STONE2).geometry(0.3, { bump: (x, y) => Math.sin(y * 7 + x) * 0.05, tint: (c, x, y) => (Math.sin(y * 4.5) > 0.7 ? STONE3 : null) });
  const spike = drip(0);
  group.add(drawProps(course, 'stalagmite', [spike, drip(-0.8)], mat));

  // Pins: a fat crystal in a brass collar.
  const pins = course.props.filter((p) => p.kind === 'crystalpin');
  GEMS.forEach((c, k) => {
    const own = pins.filter((p) => p.v % GEMS.length === k);
    if (own.length) group.add(instances(own, shard(1, 1, 0), gemMats[k], (p) => ({ x: p.x, y: p.y - 0.3, z: p.z, rot: p.x, s: [p.r, p.high + 1.2, p.r] })));
  });
  const collar = merge([paint(new THREE.LatheGeometry([[0, 0.62], [0.98, 0.62], [1.12, 0.45], [1.12, 0.2], [1.3, 0.1], [1.3, -0.1]].map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 20), '#d9ad55')]);
  group.add(instances(pins, collar, mat, (p) => ({ x: p.x, y: p.y, z: p.z, s: [p.r, 1, p.r] })));

  // The prism: two long crystals end to end on a brass turntable, with a jewel at the hub.
  const prismMats = [glowMat('#54e8ff', 0.4, { vertexColors: true }), glowMat('#ff6ae0', 0.4, { vertexColors: true })];
  const prism = () => {
    const g = new THREE.Group();
    [-1, 1].forEach((s, i) => {
      const body = new THREE.CylinderGeometry(1, 1, 1, 6, 1).rotateZ(Math.PI / 2), tip = new THREE.CylinderGeometry(0, 1, 1, 6, 1).rotateZ(-Math.PI / 2 * s);
      const col = (x, y, z) => ['#ffffff', '#c9c9da', '#ebebf4', '#b4b4c8'][Math.abs(Math.round(Math.atan2(z, y) * 1.6)) % 4];
      const m = new THREE.Mesh(merge([paint(body, col, mat4(s * H.len * 0.42, 0, 0, 0, 0, 0, H.len * 0.76, 1.85, 1.02)), paint(tip, col, mat4(s * H.len * 0.92, 0, 0, 0, 0, 0, H.len * 0.24, 1.85, 1.02))]), prismMats[i]);
      m.castShadow = true;
      g.add(m);
    });
    g.add(solidMesh([paint(cyl(2.1, 2.4, 0.7, 24), '#d9ad55', mat4(0, -1.62, 0)), paint(cyl(1.5, 1.5, 4.3, 12), '#b88c3e', mat4(0, 0.1, 0)), paint(cyl(1.9, 1.7, 0.5, 24), '#d9ad55', mat4(0, 2, 0))]));
    const jewel = new THREE.Mesh(paint(new THREE.OctahedronGeometry(1.5), (x, y, z) => (x * z > 0 ? '#ffffff' : '#dcd2ff')), glowMat('#ffd257', 0.6, { vertexColors: true }));
    jewel.position.y = 3.9; jewel.scale.y = 1.4;
    g.add(jewel);
    return g;
  };

  // The gate: an arch of crystals round a shimmering pool of light, and its twin over the chasm.
  const G = course.portals[0], swirl = new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 u; void main(){ u = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 u; uniform float t;
      void main(){ float r = length(u) * 2.0, a = atan(u.y, u.x); float w = sin(a * 3.0 + r * 9.0 - t * 4.0);
        vec3 c = mix(vec3(1.0, 0.72, 0.2), vec3(1.0, 0.95, 0.7), step(0.35, w)); c = mix(c, vec3(0.75, 0.35, 0.9), step(0.75, -w));
        gl_FragColor = vec4(c, 0.9 * step(r, 0.98)); #include <colorspace_fragment>
      }`.replace('); #include', ');\n#include'),
  });
  for (const [p, sgn] of [[G, 1], [G.to, -1]]) {
    const g = new THREE.Group(), gold = [];
    for (let i = 0; i <= 10; i++) { const a = -0.25 + (i / 10) * (Math.PI + 0.5); gold.push(shard(0.75, 2.6 + vary(i, 2) * 2).applyMatrix4(mat4(Math.cos(a) * 4, 2.6 + Math.sin(a) * 3.8, 0, (vary(i, 5) - 0.5) * 0.4, 0, a - Math.PI / 2))); }
    const m = new THREE.Mesh(merge(gold), glowMat('#ffd257', 0.4, { vertexColors: true }));
    m.castShadow = true;
    const pool = new THREE.Mesh(new THREE.CircleGeometry(4.1, 32), swirl);
    pool.position.y = 2.7;
    g.add(m, pool);
    g.position.set(p.x + (sgn > 0 ? 0.8 : 0), p.y, p.z); g.rotation.y = p.yaw; g.scale.setScalar(sgn > 0 ? 1 : 0.72);
    group.add(g);
  }
  lights.push([G.x - 6, G.y + 5, G.z, '#ffd257', 110]);

  // The runaway mine cart on a trestle across the chasm, over both bridges.
  const M = course.movers.find((m) => m.id === 'minecart'), y0 = M.y - 1.95, za = C.z0 - 6, zb = C.z1 + 6, track = [];
  for (const s of [-1, 1]) track.push(limb([[M.x + s * 1.1, y0 + 0.12, za, 0.13], [M.x + s * 1.1, y0 + 0.12, zb, 0.13]], '#b9c2d6', 6));
  const onBridge = (z) => course.bridges.some((b) => Math.abs(z - b.z) < b.w + 0.3);
  for (let z = za; z <= zb; z += 1.5) track.push(paint(box(3.4, onBridge(z) ? 0.08 : 0.28, 0.5), vary(z) > 0.5 ? '#7a5a3a' : '#6a4c30', mat4(M.x, y0 - (onBridge(z) ? 0 : 0.1), z)));
  for (let z = C.z0 + 3; z < C.z1; z += 5.6) if (!onBridge(z)) { for (const s of [-1, 1]) track.push(limb([[M.x + s * 1.2, y0 - 0.2, z, 0.26], [M.x + s * 3.4, y0 - 26, z, 0.34]], '#6b4d30', 6)); for (const h of [5, 12, 19]) track.push(paint(box(3 + h * 0.18, 0.34, 0.34), '#7a5a3a', mat4(M.x, y0 - h, z)), limb([[M.x - 1.3, y0 - h, z, 0.15], [M.x + 1.9, y0 - h - 6, z, 0.15]], '#6b4d30', 5)); }
  group.add(solidMesh(track));
  const minecart = () => {
    const g = new THREE.Group(), tub = new THREE.CylinderGeometry(2.7, 2.1, 2.5, 4, 1, true).rotateY(Math.PI / 4), parts = [];
    parts.push(paint(tub, (x, y, z) => (Math.abs(x) > Math.abs(z) ? '#7c879c' : '#8f9ab0'), mat4(0, 0.35, 0, 0, 0, 0, 0.92, 1, 1.22)), paint(box(3, 0.3, 4), '#5d667a', mat4(0, -0.85, 0)));
    for (const s of [-1, 1]) { parts.push(paint(box(0.3, 0.34, 5), '#b9c2d6', mat4(s * 1.78, 1.6, 0)), paint(box(3.8, 0.34, 0.3), '#b9c2d6', mat4(0, 1.6, s * 2.36))); for (const z of [-1, 0, 1]) parts.push(paint(ico(0.13, 1), '#d9deea', mat4(s * 1.62, 0.7, z * 1.4))); }
    for (const x of [-1.1, 1.1]) for (const z of [-1.3, 1.3]) parts.push(paint(cyl(0.62, 0.62, 0.26, 16), '#3b4152', mat4(x, -1.25, z, 0, 0, Math.PI / 2)), paint(cyl(0.22, 0.22, 0.34, 8), '#b9c2d6', mat4(x, -1.25, z, 0, 0, Math.PI / 2)));
    // A lantern on the front, and one on the back for the return trip.
    for (const s of [-1, 1]) parts.push(paint(cyl(0.34, 0.34, 0.6, 10), '#ffe08a', mat4(0, 1.1, s * 2.7)), paint(cone(0.45, 0.35, 10), '#4a4436', mat4(0, 1.58, s * 2.7)));
    g.add(solidMesh(parts));
    GEMS.forEach((_, k) => { const gems = []; for (let i = 0; i < 4; i++) gems.push(shard(0.42, 1.5).applyMatrix4(mat4((vary(i, k) - 0.5) * 2.4, 1.0, (vary(i, k + 4) - 0.5) * 3.4, vary(i, k + 7) - 0.5, i, vary(i, k + 9) - 0.5))); g.add(new THREE.Mesh(merge(gems), gemMats[k])); });
    return g;
  };
  const pose = drawMovers(course, group, { prism, minecart });

  // Timber beams along the bridges, flush with the planks: nothing there to stop a ball.
  const beams = [];
  for (const b of course.bridges) for (const s of [-1, 1]) for (let x = C.x0 - 1.5; x < C.x1 + 1.5; x += 4) beams.push(paint(box(3.94, 3.4, 1.5), vary(x, s) > 0.5 ? '#7a5a3a' : '#8a6843', mat4(x + 2, course.floorAt(x + 2, b.z) - 1.62, b.z + s * (b.w + 0.45))));
  group.add(solidMesh(beams));

  // Depths of the chasm: a glow far below, and stone piers under the bridges.
  const deep = new THREE.Mesh(new THREE.PlaneGeometry(C.x1 - C.x0 + 8, C.z1 - C.z0 + 8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2fd0ff }));
  deep.position.set((C.x0 + C.x1) / 2, -19, (C.z0 + C.z1) / 2);
  const mist = [0, 1, 2].map((i) => { const m = new THREE.Mesh(deep.geometry, new THREE.MeshBasicMaterial({ color: 0x3a7dff, transparent: true, opacity: 0.32, depthWrite: false })); m.position.copy(deep.position); m.position.y += 4 + i * 4; return m; });
  group.add(deep, ...mist);
  const floorGems = Array.from({ length: 26 }, (_, i) => ({ x: C.x0 + 3 + vary(i, 1) * (C.x1 - C.x0 - 6), z: C.z0 + 3 + vary(i, 2) * (C.z1 - C.z0 - 6), y: -19, rot: i, s: 1.6 + vary(i, 3) * 2 }));
  GEMS.forEach((_, k) => group.add(instances(floorGems.filter((_, i) => i % 4 === k), cluster(k), gemMats[k], (p) => p, { shadow: false })));
  lights.push([(C.x0 + C.x1) / 2, 0, 127.5, '#3fb8ff', 200]);

  // The geode: a broken shell of rock standing round the green, lined with amethyst that points in at the cup.
  const Q = course.geode, crust = new Sculpt(1.4), y1 = course.floorAt(Q.x, Q.z), teeth = [];
  for (let i = 0; i < 26; i++) {
    const a = -2.5 + (i / 25) * 5, r = Q.r + 3.2, x = Q.x + Math.cos(a) * r, z = Q.z + Math.sin(a) * r, h = 8 + Math.sin(i * 1.3) * 1.6 + vary(i, 3) * 2;
    crust.limb([[x, y1 - 1, z, 2.6], [x + Math.cos(a) * 1.6, y1 + h * 0.55, z + Math.sin(a) * 1.6, 2.4], [x - Math.cos(a) * 0.6, y1 + h, z - Math.sin(a) * 0.6, 1.5]], i % 2 ? '#7a68a6' : '#6a5a94');
    for (let k = 0; k < 5; k++) { const b = a + (vary(i, k) - 0.5) * 0.18, y = y1 + 3 + k * 1.7, q = Q.r + 1.9 + Math.sin(k * 0.9) * 0.9; teeth.push({ x: Q.x + Math.cos(b) * q, y, z: Q.z + Math.sin(b) * q, a: b, s: 0.7 + vary(i, k + 9) * 0.6, k, i }); }
  }
  group.add(crust.mesh(0.62, { bump: (x, y, z) => wobble(x, y, z, 0.9) * 0.35, outline: 0 }));
  const inward = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
  [['#a24be8', 0], ['#d58bff', 1]].forEach(([c, k]) => group.add(instances(teeth.filter((t) => (t.i + t.k) % 2 === k), shard(0.55, 3.4), glowMat(c, 0.25, { vertexColors: true }), (t) => { inward.setFromUnitVectors(up, dir.set(-Math.cos(t.a), 0.75 + vary(t.i, t.k) * 0.7, -Math.sin(t.a)).normalize()); return { x: t.x, y: t.y, z: t.z, q: { x: inward.x, y: inward.y, z: inward.z, w: inward.w }, s: t.s }; })));
  lights.push([course.hole.x, y1 + 8, course.hole.z, '#d9a8ff', 130]);

  // The roof: a rough dome with stalactites and crystals hanging from it, and rock sides that close the cave off.
  const R = 150;
  const dome = new THREE.SphereGeometry(R, 40, 18, 0, Math.PI * 2, 0, Math.PI * 0.56), dp = dome.attributes.position;
  for (let i = 0; i < dp.count; i++) { const x = dp.getX(i), y = dp.getY(i), z = dp.getZ(i), s = 0.98 + wobble(x, y, z, 0.045) * 0.09; dp.setXYZ(i, x * s, y * s * 0.56, z * s * 1.16); }
  const roof = new THREE.Mesh(paint(dome, (x, y, z) => (wobble(x, y, z, 0.07) > 0.1 ? '#3d3268' : '#332a58')), vcolMat({ side: THREE.BackSide }));
  roof.position.set(cx, 0, cz);
  group.add(roof);
  const hang = Array.from({ length: 120 }, (_, i) => { const a = vary(i, 1) * Math.PI * 2, r = Math.sqrt(vary(i, 2)) * 108; return { x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r * 1.15, y: Math.sqrt(1 - (r / R) ** 2) * R * 0.56 * 0.93 + 1, s: 2.4 + vary(i, 3) * 4 }; });
  const down = (h) => ({ x: h.x, y: h.y, z: h.z, q: { x: 1, y: 0, z: 0, w: 0 }, s: [h.s, h.s * 1.7, h.s] });
  group.add(instances(hang.slice(28), spike, mat, down, { shadow: false }));
  GEMS.forEach((_, k) => group.add(instances(hang.slice(k * 7, k * 7 + 7), cluster(k), gemMats[k], down, { shadow: false })));

  // Bats.
  const bat = (() => { const w = new THREE.Shape(); w.moveTo(0, 0.3); w.quadraticCurveTo(1.2, 1, 2.4, 0.2); w.quadraticCurveTo(1.9, 0.1, 1.7, -0.5); w.quadraticCurveTo(1.2, -0.1, 0.9, -0.6); w.quadraticCurveTo(0.5, -0.2, 0, -0.5); return new THREE.ShapeGeometry(w).rotateX(-Math.PI / 2); })();
  const bats = Array.from({ length: 9 }, (_, i) => {
    const g = new THREE.Group(), dark = new THREE.MeshBasicMaterial({ color: 0x120c22, side: THREE.DoubleSide });
    const wings = [1, -1].map((s) => { const m = new THREE.Mesh(bat, dark); m.scale.x = s; g.add(m); return m; });
    g.add(new THREE.Mesh(ico(0.35, 1), dark)); group.add(g);
    return { g, wings, i };
  });

  const motes = specks({ n: 360, box: [B.minX + 30, B.maxX - 20, 0, 46, B.minZ + 40, B.maxZ - 20], color: 0xb9f4ff, size: 0.28, speed: 0.6, sway: 1.6, opacity: 0.8, additive: true });
  group.add(motes.pts);
  for (const [x, y, z, c, k] of lights) { const l = new THREE.PointLight(c, k, 48, 1.5); l.position.set(x, y, z); group.add(l); }

  return {
    group,
    update(t, tick) {
      pose(t, tick);
      swirl.uniforms.t.value = t;
      mirrorMats.forEach((m, k) => { m.emissiveIntensity = 0.16 + 0.07 * Math.sin(t * 1.6 + k * 2); });
      gemMats.forEach((m, k) => { m.emissiveIntensity = 0.36 + 0.1 * Math.sin(t * 1.1 + k * 1.6); });
      mist.forEach((m, i) => { m.position.y = -15 + i * 4 + Math.sin(t * 0.5 + i * 2) * 0.8; });
      for (const { g, wings, i } of bats) {
        const a = t * (0.35 + vary(i) * 0.2) + i * 0.7, r = 26 + vary(i, 2) * 26;
        g.position.set(cx + Math.cos(a) * r, 30 + Math.sin(t + i) * 3 + vary(i, 4) * 8, cz + Math.sin(a) * r * 1.4);
        g.rotation.y = -a; wings.forEach((w, k) => { w.rotation.z = (k ? -1 : 1) * Math.sin(t * 11 + i) * 0.7; });
      }
      motes.update(t);
    },
  };
}
