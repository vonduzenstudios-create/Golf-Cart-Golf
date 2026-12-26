// Belly of the Whale scenery: the whale itself, inside and out, with its tonsil, stomach, heart, gut, blowhole and tail,
// and the reef round about. Colliders live in shared/courses/whale.js; this only draws.
import * as THREE from 'three';
import { cone, box, vary, instances, solidMesh, vcolMat, paint, merge, mat4, limb, sweepRails, carpet, ink2d, specks } from '../wild-kit.js';
import { Sculpt, inked, skin, wobble } from '../sculpt.js';
import { Bag, drawMovers, rbox, orb, ringGeo, lathe } from '../adventure-decor-kit.js';
import { pale, KERB, braincoral, drawReef, drawBanks, paintSand, paintShells, paintTee, shoals, lightShafts, bubbles, seahorses, swirl } from '../ocean-kit.js';
import { moverPos } from '../../../shared/sim.js';

const BLUE = '#3d6fa8', DEEP = '#2f5a8f', BELLY = '#e9eef2', PINK = '#f08a96', ROSE = '#d9657a', WINE = '#a83e58';

function groundPaint(course) {
  const S = course.stomach, H = course.heart, A = course.acidPool, G = course.green, T = course.tongue;
  return (ctx, B) => {
    paintSand(ctx, B, '#f0dda6', '#dcc389');
    paintShells(ctx, B, 260);
    paintTee(ctx, '#2f5a8f', '#5f9ad6', '#fff6e0');
    ink2d.arrows(ctx, [[0, 14], [0, 40]], '#4a86c4', { every: 8 });
    // Everything from the lips to the way out is whale.
    const inside = (fn) => { ctx.save(); ctx.beginPath(); ctx.rect(-40, 41, 80, 204); ctx.clip(); fn(); ctx.restore(); };
    inside(() => {
      ctx.fillStyle = PINK; ctx.fillRect(-40, 41, 80, 204);
      // Folds of flesh across the floor.
      ctx.lineWidth = 0.5; ctx.strokeStyle = '#e5727f';
      for (let z = 42; z < 246; z += 2.6) { ctx.beginPath(); for (let x = -40; x <= 40; x += 1.5) ctx.lineTo(x, z + Math.sin(x * 0.3 + z) * 0.7 + Math.sin(x * 0.9 + z * 2) * 0.25); ctx.stroke(); }
      for (let i = 0; i < 260; i++) ink2d.disc(ctx, -34 + vary(i, 1) * 68, 98 + vary(i, 2) * 146, 0.2 + vary(i, 3) * 0.3, i % 2 ? '#ffb3b8' : '#d9657a');
      // The lips, and the tongue with its groove and its taste buds.
      ctx.fillStyle = DEEP; ctx.fillRect(-20, 41, 40, 3);
      ctx.beginPath(); ctx.moveTo(-T.hw, T.z1 + 4); ctx.lineTo(-T.hw, T.z0 + 4); ctx.quadraticCurveTo(-T.hw, T.z0 - 7, 0, T.z0 - 7); ctx.quadraticCurveTo(T.hw, T.z0 - 7, T.hw, T.z0 + 4); ctx.lineTo(T.hw, T.z1 + 4); ctx.quadraticCurveTo(0, T.z1 + 8, -T.hw, T.z1 + 4);
      ctx.fillStyle = '#ff5f7d'; ctx.fill(); ctx.strokeStyle = '#d63d60'; ctx.lineWidth = 0.6; ctx.stroke();
      ink2d.poly(ctx, [[0, T.z0 - 2], [0, T.z1 + 3]], '#e0486a', 0.7);
      for (let i = 0; i < 110; i++) ink2d.disc(ctx, (vary(i, 7) - 0.5) * 15.4, T.z0 - 3 + vary(i, 8) * (T.z1 - T.z0 + 4), 0.24, '#ff9aae');
      // Round the rim of the stomach.
      ink2d.disc(ctx, S.x, S.z, S.r + 1, '#e98591'); ink2d.disc(ctx, S.x, S.z, S.r - 1.4, '#f39aa2');
      for (let k = 0; k < 30; k++) { const a = k * Math.PI / 15; ink2d.poly(ctx, [[S.x + Math.cos(a) * 18, S.z + Math.sin(a) * 18], [S.x + Math.cos(a + 0.05) * (S.r + 1), S.z + Math.sin(a + 0.05) * (S.r + 1)]], '#e07a88', 0.5); }
      ink2d.disc(ctx, A.x, A.z, A.r + 1.2, '#b8c96a', 1.2);
      // Ship's planks over the acid.
      for (let z = 122, i = 0; z < 170; z += 1.5, i++) { const o = (vary(i) - 0.5) * 0.7; ctx.fillStyle = ['#a9794c', '#98693e', '#b98755'][i % 3]; ctx.fillRect(-3.2 + o, z, 6.4, 1.38); ctx.fillStyle = '#5f4029'; for (const x of [-2.4, 2.4]) ctx.fillRect(x + o, z + 0.55, 0.26, 0.26); }
      // The heart's chamber.
      ink2d.disc(ctx, H.x, H.z, H.r + 1, '#e4606f'); ink2d.disc(ctx, H.x, H.z, H.r - 1.6, '#ef7f8a');
      for (let k = 0; k < 10; k++) { const a = k * 0.628, pts = Array.from({ length: 7 }, (_, i) => { const r = 4 + i * 2.4, b = a + Math.sin(i * 1.7 + k) * 0.1; return [H.x + Math.cos(b) * r, H.z + Math.sin(b) * r]; }); ink2d.poly(ctx, pts, k % 2 ? '#c93a52' : '#5a7fc4', 0.7); }
      ink2d.disc(ctx, H.x, H.z, 5.4, '#b8324a');
      // The gut.
      const gut = course.gut.slice(1); ink2d.poly(ctx, gut, '#e8909c', 12.4); ink2d.poly(ctx, gut, '#f7b0b4', 9);
      ink2d.arrows(ctx, gut, '#d9657a', { every: 7, size: 1.4, width: 0.5 });
    });
    for (const p of course.pads) { ink2d.disc(ctx, p.x, p.z, p.r + 1.2, WINE); ink2d.disc(ctx, p.to.x, p.to.z, 3, '#4a86c4', 0.35); ink2d.disc(ctx, p.to.x, p.to.z, 1.8, '#4a86c4', 0.35); }
    // Outside again: where the tail comes down, and the green.
    const F = course.movers.find((m) => m.id === 'fluke');
    for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? '#fff6e0' : '#e2504a'; ctx.fillRect(F.x - 9 + i * 2, course.end.z - 6.4, 2, 1); ctx.fillRect(F.x - 9 + i * 2, course.end.z + 5.4, 2, 1); }
    ink2d.arrows(ctx, [[-8, course.end.z], [-68, course.end.z]], '#4a86c4', { every: 11 });
    ink2d.disc(ctx, G.x, G.z, G.r + 1, '#4fc98d'); ink2d.disc(ctx, G.x, G.z, G.r - 2, '#5fd99b'); ink2d.disc(ctx, G.x, G.z, G.r - 7, '#4fc98d');
  };
}

// ---- the whale

const SEG = 144;
/** One ring of the body, all the way round from the belly. grow pushes it out (or in, for the lining). */
function hoop(b, grow) {
  const [z, cx, hw, top, low] = b, cy = (top + low) / 2, ry = (top - low) / 2;
  return Array.from({ length: SEG }, (_, k) => {
    const a = (k / SEG) * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
    // Squarer than an ellipse, so that the walls stand up.
    const p = (v) => Math.sign(v) * Math.abs(v) ** 0.78;
    return [cx + p(c) * (hw + grow), cy + p(s) * (ry + grow), z];
  });
}
/** Is this bit of skin where the lane goes through it? */
const holeIn = (course) => (q) => { const x = (q[0][0] + q[2][0]) / 2, y = (q[0][1] + q[2][1]) / 2, z = (q[0][2] + q[2][2]) / 2; return y < 7 && z > 232 && course.out(x, z) < 2.6; };

/** Skin over rings, leaving out the pieces where cut(quad) is true. */
function hide(rings, color, cut) {
  const pos = [], idx = [], n = rings[0].length;
  for (const r of rings) for (const p of r) pos.push(...p);
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) {
    const k2 = (k + 1) % n, a = i * n + k, b = i * n + k2, c = a + n, d = b + n;
    if (cut?.([rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]])) continue;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const f = g.toNonIndexed(), p = f.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { c.set(color(p.getX(i), p.getY(i), p.getZ(i))); c.toArray(col, i * 3); }
  f.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return f;
}

function whale(course) {
  const g = new THREE.Group(), cut = holeIn(course), stations = [], B = course.body, z1 = B.at(-1)[0];
  for (let z = 40; z < z1; z += z > 234 && z < 258 ? 0.5 : 3) stations.push(course.bodyAt(z));
  stations.push(B.at(-1));
  const outer = hide(stations.map((b) => hoop(b, 0.7)), (x, y, z) => {
    if (y < 5.5 + Math.sin(x * 0.4) * 0.5 && z < 236) return Math.floor(y * 1.1 + 40) % 2 ? BELLY : '#c3d0dc';
    if (wobble(x, y, z, 0.32) > 0.62) return '#6d9acb';
    return y > 24 ? DEEP : BLUE;
  }, cut);
  const hull = new THREE.Mesh(outer, vcolMat());
  hull.receiveShadow = true;
  const lining = new THREE.Mesh(hide(stations.map((b) => hoop(b, -0.4)), (x, y, z) => { const f = Math.sin(z * 0.9 + Math.sin(y * 0.4) * 1.2 + Math.sin(x * 0.2)); return f > 0.55 ? ROSE : f < -0.6 ? '#f7a3aa' : y > 26 ? '#d9707f' : '#ea8490'; }, cut), vcolMat({ side: THREE.BackSide }));
  g.add(hull, lining);

  // The jaws. The top one is a vaulted beak with baleen hanging from its edges.
  const jaw = [], jawIn = [];
  for (let i = 0; i <= 12; i++) {
    const u = i / 12, z = 41 - u * 26, w = 19.7 * Math.sqrt(1 - (u * 0.985) ** 2.6), rim = 14.5 - u * 1.5, high = 24.4 - u * u * 7.5;
    const arc = (grow, lift) => Array.from({ length: 25 }, (_, k) => { const a = (k / 24) * Math.PI, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.75 * (w + grow), rim + lift + s ** 0.8 * (high - rim + grow), z]; });
    jaw.push(arc(0, 0)); jawIn.push(arc(-0.8, 0));
  }
  // Close the tip of the snout.
  for (const list of [jaw, jawIn]) list.push(list.at(-1).map(([x, y, z]) => [x * 0.05, 13.2 + (y - 13.2) * 0.05, z - 1.4]));
  const top = inked(skin(jaw, (x, y, z) => (wobble(x, y, z, 0.32) > 0.62 ? '#6d9acb' : y > 21 ? DEEP : BLUE)), 0, vcolMat({ side: THREE.DoubleSide }));
  top.castShadow = false;
  const roof = new THREE.Mesh(skin(jawIn, (x, y, z) => (Math.sin(z * 1.4) > 0.2 ? '#f39aa2' : '#e5727f')), vcolMat({ side: THREE.DoubleSide }));
  g.add(top, roof);
  const bits = [];
  for (const s of [-1, 1]) {
    // Lips, top and bottom.
    bits.push(limb(jaw.map((r) => { const p = s > 0 ? r[0] : r[24]; return [p[0], p[1], p[2], 0.95]; }).concat([[0, 13, 14.6, 0.9]]), '#28507f', 8));
    bits.push(limb([[s * 20.4, 14.5, 41, 1.1], [s * 21.4, 9, 42.5, 1.3], [s * 20.6, 3.4, 41.5, 1.4], [s * 16, 1.2, 40, 1.4], [s * 10.6, 0.7, 39.6, 1.2]], '#28507f', 8));
    for (let i = 0; i < 26; i++) { const u = i / 26, r = jaw[Math.floor(u * 12)][s > 0 ? 0 : 24], z = 41 - u * 26, l = 5.4 - u * 2.6; bits.push(paint(box(0.24, l, 0.66), i % 2 ? '#e8dcb0' : '#d6c48e', mat4(r[0] - s * 1.1, r[1] - l / 2, z, 0, 0, s * 0.06))); }
  }
  const fins = new Sculpt(1);
  for (const s of [-1, 1]) fins.limb([[s * 30, 3, 116, 3], [s * 38, 2.4, 128, 2.6], [s * 46, 1.6, 142, 1.3]], DEEP, { k: 0.5 }).ball(s * 38, 2, 129, 7, DEEP, { s: [0.8, 0.22, 1.5], rot: [0, s * 0.62, 0] });
  g.add(fins.mesh(0.8, { outline: 0.12, tint: (c, x, y) => (y < 1.6 ? BELLY : null) }));
  g.add(solidMesh(bits));
  // Eyes: small, kind and rather surprised.
  const eye = new Bag();
  for (const s of [-1, 1]) eye.within([s * 17.6, 18.6, 27.5, 0, s * 2.35, 0, 1.15], (b) => b.soft(orb(3, 24), '#28507f', 0, 0, -0.6, 0, 0, 0, 1.15, 1.05, 0.5).soft(orb(2.3, 24), '#fffbe8', 0, 0, 0, 0, 0, 0, 1, 1, 0.55).soft(orb(1.25, 18), '#16233f', s * 0.7, -0.3, 1, 0, 0, 0, 1, 1, 0.45).soft(orb(0.42, 10), '#ffffff', s * 0.7 + 0.4, 0.3, 1.45));
  g.add(eye.mesh());
  // Barnacles on its brow and back.
  const crust = [];
  for (let i = 0; i < 70; i++) { const b = course.bodyAt(44 + vary(i, 1) * 180), r = hoop(b, 0.8), k = 26 + Math.floor(vary(i, 2) * 92), p = r[k]; crust.push({ x: p[0], y: p[1], z: p[2], s: 0.7 + vary(i, 3) * 1.1, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(p[0] - b[1], p[1] - (b[3] + b[4]) / 2, 0).normalize()) }); }
  g.add(instances(crust, barnacleGeo(), vcolMat(), (p) => p));

  // Inside: ribs under the skin, and the rim of flesh where the lane leaves.
  const ribs = [];
  for (let z = 62; z < 236; z += 14) { const r = hoop(course.bodyAt(z), -0.9); ribs.push(limb(r.slice(10, 136).filter((p, i) => i % 6 === 0).map((p) => [...p, 0.9]), '#f9c4c4', 7)); }
  const e = course.gut.findIndex((p) => p[1] > 243), [ex, ez] = course.gut[e] || [0, 246];
  ribs.push(limb(Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * Math.PI; return [ex + Math.cos(a) * 8, Math.sin(a) * 8.6 - 0.3, ez + 0.6, 1.7]; }), '#e8788a', 9));
  g.add(solidMesh(ribs));
  g.traverse((o) => { if (o.isMesh && o !== hull) o.castShadow = false; });
  hull.castShadow = false;
  return g;
}
const barnacleGeo = () => { const b = new Bag(); for (const [x, z, k] of [[0, 0, 1], [0.95, 0.3, 0.7], [-0.6, 0.8, 0.62]]) b.soft(lathe([[0.85, -0.3], [0.62, 0.5], [0.4, 0.85], [0.3, 0.8], [0.24, 0.4], [0, 0.35]], 12), '#e6dfcf', x, 0, z, 0, 0, 0, k); return merge(b.parts); };

function fluke() {
  const s = new Sculpt(1);
  s.limb([[0, 0, 0, 2.6], [0, 0, -6, 2.2], [0, 0, -10, 1.6]], BLUE);
  for (const e of [-1, 1]) s.ball(e * 5.2, 0, -14.4, 6, BLUE, { s: [1.05, 0.17, 0.82], rot: [0, e * 0.35, 0] }).ball(e * 8.2, 0, -17, 3, DEEP, { s: [1.1, 0.24, 0.7], rot: [0, e * 0.7, 0] });
  return s.mesh(0.5, { outline: 0.12, tint: (c, x, y, z) => (y < -0.35 && z < -9 ? (wobble(x, 0, z, 0.8) > 0.3 ? '#9fb8d2' : BELLY) : null) });
}
function tonsil() {
  const s = new Sculpt(0.8).limb([[0, 3, 0, 1.3], [0, -3, 0, 0.75], [0, -10.4, 0, 0.7]], '#e8566f').ball(0, -12.8, 0, 2, '#ff7a90', { s: [1, 1.08, 1] });
  return s.mesh(0.3, { outline: 0.08, tint: (c, x, y, z) => (wobble(x, y, z, 1.6) > 0.6 ? '#ffb0ba' : null) });
}
function heart(course) {
  const H = course.heart, r = H.size, s = new Sculpt(1.2), red = '#d8304c', g = new THREE.Group();
  s.ball(0, 4.2, 0, r * 0.94, red, { s: [1, 1.15, 0.95] }).ball(-1.7, 6.6, 0, r * 0.62, red).ball(1.9, 6.4, 0.2, r * 0.58, '#c02542').ball(0, 1.6, 0, r * 0.62, red);
  const beat = new THREE.Group();
  beat.add(s.mesh(0.36, { outline: 0.1, tint: (c, x, y, z) => { const v = Math.sin(x * 0.8 + Math.sin(y * 0.9) * 1.6 + z * 0.4); return Math.abs(v) < 0.09 ? '#7a1230' : v > 0.93 ? '#f2667c' : null; } }));
  const pipes = [limb([[-1.6, 7.6, 0, 1.2], [-2.4, 12, 1, 1.1], [-7, 17, 2, 1.1], [-15, 21, 4, 1], [-26, 18, 6, 0.9]], '#e0445c', 10), limb([[1.8, 7.6, 0, 1.2], [2.6, 13, -1, 1.1], [8, 18, -3, 1.1], [16, 21, -5, 1], [26, 17, -8, 0.9]], '#5a7fc4', 10), limb([[0, 8, 1, 1], [0.4, 14, 3, 0.9], [0, 22, 7, 0.9], [0, 32, 10, 0.9]], '#e0445c', 10), limb([[0, 8, -1, 1], [-0.6, 15, -4, 0.9], [2, 24, -8, 0.9], [2, 33, -10, 0.9]], '#5a7fc4', 10)];
  g.add(beat, solidMesh(pipes));
  g.position.set(H.x, 0, H.z);
  return { g, beat };
}

function stomach(course, group) {
  const A = course.acidPool, b = new Bag();
  // The acid: slow green swirls, with bubbles coming up through it.
  const acid = new THREE.Mesh(new THREE.CircleGeometry(A.r + 0.6, 48), new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 p; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); p = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec2 p; uniform float t;
      void main(){
        vec2 q = p * 0.34; q += 0.7 * sin(q.yx * 1.3 + t * vec2(0.5, 0.35)); q += 0.4 * sin(q.yx * 2.3 - t * 0.4);
        float v = sin(q.x) * sin(q.y);
        vec3 c = mix(vec3(0.42, 0.66, 0.1), vec3(0.6, 0.85, 0.16), step(0.0, v)); c = mix(c, vec3(0.86, 0.98, 0.42), step(0.72, abs(v)));
        gl_FragColor = vec4(pow(c, vec3(2.2)), 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  acid.rotation.x = -Math.PI / 2; acid.position.set(A.x, A.level, A.z);
  group.add(acid);
  // Trestles under the plank.
  for (let z = 130; z < 166; z += 7) for (const s of [-1, 1]) b.soft(new THREE.CylinderGeometry(0.42, 0.5, 6, 9), '#6b4a30', s * 3.5, -1.4, z);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) if (vary(i, s) > 0.2) b.soft(rbox(0.36, 0.3, 6, 0.1), '#8a5f3d', s * 3.35, 0.02, 131 + i * 6.2);
  for (const s of [-1, 1]) b.soft(rbox(0.3, 1.7, 39, 0.08), '#7c5230', s * 3.55, -0.92, 146);
  // A swollen lip round the pool.
  const lip = [];
  for (const s of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, x = A.x + Math.cos(a) * (A.r - 0.8), z = A.z + Math.sin(a) * (A.r - 0.8); if (s * x > 2.6) pts.push([x, -1.2, z, 1.5]); }
    // The right-hand half starts and ends part of the way round: put it in order.
    if (s > 0) { const cut = pts.findIndex((p, i) => i && Math.hypot(p[0] - pts[i - 1][0], p[2] - pts[i - 1][2]) > 8); if (cut > 0) pts.push(...pts.splice(0, cut).filter((p, i) => i)); }
    lip.push(limb(pts, '#e0667a', 10));
  }
  group.add(solidMesh(lip));
  // Things it has swallowed: a rowing boat, a fish's bones, a crate or two.
  b.within([-14, A.level + 0.5, 138, 0.1, 0.6, 0.14], (q) => {
    const rings = Array.from({ length: 9 }, (_, i) => { const u = i / 8 * 2 - 1, w = 1.9 * (1 - u * u * 0.86); return Array.from({ length: 9 }, (_, k) => { const a = Math.PI + (k / 8) * Math.PI; return [Math.cos(a) * w, 0.9 + Math.sin(a) * (1.7 - u * u * 0.5) + u * u * 0.9, u * 4.6]; }); });
    q.parts.push(skin(rings, '#c9473f').applyMatrix4(q.base), skin(rings.map((r) => r.map(([x, y, z]) => [x * 0.9, y + 0.12, z * 0.96])).reverse(), '#a9794c').applyMatrix4(q.base));
    for (const z of [-1.8, 1]) q.soft(rbox(3.3, 0.22, 0.9, 0.06), '#d6a873', 0, 0.8, z);
    q.soft(new THREE.CylinderGeometry(0.1, 0.1, 6, 7), '#d6a873', 1.4, 1.6, 0.4, 1.2, 0.3, 0.4);
  });
  b.within([-16, A.level + 0.3, 154, 0, -0.5, 0], (q) => {
    q.soft(new THREE.CapsuleGeometry(0.22, 7, 4, 8), '#f7f3e4', 0, 0.2, 0, Math.PI / 2);
    for (let i = 0; i < 7; i++) q.soft(ringGeo(1.5 - Math.abs(i - 2) * 0.18, 0.14, Math.PI, 14), '#f7f3e4', 0, 0, -2.6 + i * 0.85);
    q.soft(orb(1.2, 14), '#f7f3e4', 0, 0.4, -4.8, 0, 0, 0, 0.7, 0.8, 1.2).soft(orb(0.3, 10), '#3a2a3a', 0.72, 0.7, -5).soft(orb(0.3, 10), '#3a2a3a', -0.72, 0.7, -5).add(cone(1.1, 1.6, 3), '#f7f3e4', 0, 0.3, 4.2, Math.PI / 2, 0, 0, 0.3, 1, 1.4);
  });
  // A castaway's camp on the rim: he has been here a while.
  b.within([29.5, 1.4, 147, 0, -1.57, 0], (q) => {
    q.soft(rbox(3, 0.25, 2, 0.06), '#b98755', -2.6, 1.7, 0).soft(rbox(1.5, 1.8, 1.4, 0.08), '#98693e', -2.6, 0.7, 0).soft(new THREE.CylinderGeometry(0.3, 0.34, 0.7, 10), '#ffe08a', -3.2, 2.2, 0).soft(ringGeo(0.34, 0.06), '#5f4029', -3.2, 2.6, 0).soft(orb(0.42, 14), '#7cc4e8', -2, 2.2, 0.2);
    q.add(cone(2.7, 3.6, 4), '#e9dfc4', 2.4, 1.6, -0.6, 0, Math.PI / 4).add(new THREE.CircleGeometry(0.9, 3), '#7a5a40', 2.4, 0.8, 1.4, -0.45, 0, Math.PI / 2);
    q.soft(rbox(2.6, 1.6, 0.16, 0.05), '#b98755', 5.6, 3.1, 0).soft(new THREE.CylinderGeometry(0.12, 0.12, 3, 7), '#6b4a30', 5.6, 1.4, -0.1);
    for (let i = 0; i < 9; i++) q.add(box(0.1, 0.9, 0.06), '#5f4029', 4.7 + i * 0.22 + (i > 4 ? 0.1 : 0), 3.1, 0.12, 0, 0, i === 4 ? 1 : 0);
  });
  group.add(b.mesh());
  const lamp = new THREE.PointLight('#ffd98a', 60, 34, 1.5), glow = new THREE.PointLight('#c8ff6a', 90, 40, 1.5);
  lamp.position.set(24, 6, 144); glow.position.set(A.x - 6, 5, A.z);
  group.add(lamp, glow);
  const fizz = specks({ n: 130, box: [A.x - 13, -4, A.level, 7, A.z - 14, A.z + 14], color: '#d9ff7a', size: 0.55, speed: 1.6, sway: 0.4, opacity: 0.8 });
  group.add(fizz.pts);
  return { acid, fizz };
}

function barrel() {
  const b = new Bag();
  b.within([0, 0, 0, Math.PI / 2, 0, 0], (q) => {
    q.soft(lathe([[0, -1.9], [1.35, -1.9], [1.75, -0.6], [1.75, 0.6], [1.35, 1.9], [0, 1.9]], 20), '#a9713f', 0, 0, 0);
    for (const y of [-1.5, -0.55, 0.55, 1.5]) q.soft(ringGeo(Math.abs(y) > 1 ? 1.54 : 1.8, 0.1, Math.PI * 2, 24), '#6d7480', 0, y, 0, Math.PI / 2);
    for (let i = 0; i < 10; i++) { const a = i * 0.628; q.add(box(0.1, 3, 0.06), '#7c5230', Math.cos(a) * 1.76, 0, Math.sin(a) * 1.76, 0, -a + Math.PI / 2, 0); }
  });
  const g = new THREE.Group(), m = b.mesh(0.06);
  g.add(m); g.userData.roll = m;
  return g;
}
function calf() {
  const s = new Sculpt(0.6), g = new THREE.Group();
  s.ball(0, 0, 0.7, 2, BLUE, { s: [1, 0.92, 1.25] }).limb([[0, 0, -0.6, 1.3], [0, 0.3, -2.6, 0.6], [0, 0.5, -3.6, 0.32]], BLUE).ball(0, -0.7, 1.2, 1.55, BELLY, { s: [0.92, 0.72, 1.25], k: 0.3 });
  for (const e of [-1, 1]) s.ball(e * 0.95, 0.65, -4.2, 0.95, BLUE, { s: [1, 0.18, 0.6], rot: [0, e * 0.4, 0], k: 0.25 }).ball(e * 2, -0.7, 0.6, 0.95, DEEP, { s: [1, 0.2, 0.5], rot: [0, e * 0.6, e * -0.4], k: 0.25 }).ball(e * 1.62, 0.4, 1.9, 0.36, '#fffbe8', { k: 0.05 }).ball(e * 1.8, 0.44, 2.08, 0.2, '#16233f', { k: 0.01 });
  g.add(s.mesh(0.2, { outline: 0.07, tint: (c, x, y) => (y < -0.7 && c.r > 0.7 && Math.sin(x * 9) > 0.6 ? '#b9c8d6' : null) }));
  return g;
}

export default function build(course, theme) {
  const group = new THREE.Group();
  group.add(carpet(course, theme, groundPaint(course), { edge: 0.62, cut: (ctx) => { const A = course.acidPool; for (let x = A.x - A.r; x < A.x + A.r; x += 0.5) for (let z = A.z - A.r; z < A.z + A.r; z += 0.5) if (course.acid(x + 0.25, z + 0.25) > 0.3) ctx.fillRect(x, z, 0.52, 0.52); } }));
  const SHADES = ['#6fb7e0', '#ffd98a', '#8fd6c8', '#ff9fae'];
  group.add(sweepRails(course, 'bumperwall', KERB, (i, a) => (i === 0 || i === 9 ? (Math.floor(a / 1.3) % 2 ? '#5f86b0' : '#54799f') : Math.floor(a / 1.75) % 2 ? SHADES[Math.floor(a / 12) % 4] : pale(SHADES[Math.floor(a / 12) % 4], 0.45))));
  group.add(drawBanks(course, 'shellbank', ['#fbe8f4', '#dff4f6', '#f4e6ff', '#fff6df'], '#8fd0f0', '#5f86b0'));
  // Inside, the walls are swollen folds of flesh.
  group.add(sweepRails(course, 'flesh', [[-0.4, -3.6], [-0.62, -2], [-0.95, -1.1], [-0.92, -0.4], [-0.55, 0.06], [0, 0.22], [0.7, 0.05], [1.2, -0.7], [1.3, -3.6]], (i, a) => (i === 0 || i === 7 ? '#c24f66' : Math.sin(a * 1.5) > 0.4 ? '#f7a3aa' : i < 3 ? '#e0667a' : '#ee7f8f')));

  const has = (kind) => course.props.filter((p) => p.kind === kind);
  group.add(whale(course), drawReef(course), solidMesh(has('braincoral').map(braincoral)));
  group.add(instances(has('tooth'), new Sculpt(0.3).limb([[0, -0.5, 0, 1.2], [0, 1.6, 0, 1.05], [0.2, 3.7, 0, 0.35]], '#fffaf0').geometry(0.2, { tint: (c, x, y) => (y < 0.5 ? '#f08a96' : null) }), vcolMat(), (p) => ({ x: p.x, y: p.y, z: p.z, rot: p.x > 0 ? 0 : Math.PI })));
  group.add(solidMesh(has('polyp').map((p, i) => new Sculpt(0.4).ball(0, p.r * 0.75, 0, p.r, i % 2 ? '#c74f86' : '#a86fd0').ball(p.r * 0.5, p.r * 1.4, 0.2, p.r * 0.5, '#ff9fc0').ball(-p.r * 0.5, p.r * 1.3, -0.3, p.r * 0.42, '#ff9fc0').geometry(0.2, { tint: (c, x, y, z) => (wobble(x, y, z, 2.6) > 0.55 ? '#ffd0dc' : null) }).applyMatrix4(mat4(p.x, p.y, p.z)))));
  group.add(instances(has('barnacle'), barnacleGeo(), vcolMat(), (p) => ({ x: p.x, y: p.y + 0.3, z: p.z, rot: p.v, s: [p.r * 1.25, p.high * 1.05, p.r * 1.25] })));
  const beat = heart(course), pool = stomach(course, group);
  group.add(beat.g);

  // The blowhole: a sphincter in the floor, a pipe up through the back, and a fountain on top.
  const P = course.pads[0], back = course.bodyAt(P.z)[3], rim = new Sculpt(0.4);
  for (let i = 0; i < 12; i++) { const a = i * 0.5236; rim.ball(P.x + Math.cos(a) * (P.r + 0.6), P.y - 0.1, P.z + Math.sin(a) * (P.r + 0.6), 0.72, i % 2 ? '#c74f86' : '#e0667a'); }
  group.add(rim.mesh(0.24, { outline: 0 }));
  const whirl = swirl(P.r, '#7a1f4a', '#ffd0dc'), hold = new THREE.Group();
  hold.add(whirl); hold.position.set(P.x, P.y + 0.1, P.z); hold.rotation.x = -Math.PI / 2;
  const jet = specks({ n: 150, box: [P.x - 1.4, P.x + 1.4, 0, back + 20, P.z - 1.4, P.z + 1.4], color: '#e6fbff', size: 0.75, speed: 15, sway: 0.7, opacity: 0.85 });
  const collar = new THREE.Mesh(paint(new THREE.TorusGeometry(2.6, 0.9, 10, 24), '#28507f', mat4(P.x, back - 0.8, P.z, Math.PI / 2 + 0.05, 0.2)), vcolMat());
  group.add(hold, jet.pts, collar);

  const rolling = [], kids = [];
  const pose = drawMovers(course, group, { tonsil, barrel: (m) => { const o = barrel(); rolling.push({ m, o }); return o; }, fluke, calf: (m) => { const o = new THREE.Group(), c = calf(); o.add(c); kids.push({ m, c }); return o; } });
  for (const [x, y, z, c, k] of [[0, 12, 70, '#ffb0b8', 260], [0, 14, 214, '#ffb0b8', 260]]) { const l = new THREE.PointLight(c, k, 60, 1.4); l.position.set(x, y, z); group.add(l); }

  const fish = shoals([
    { c: [0, 15, 6], r: 30, n: 26, sp: 0.18, col: ['#ffd23f', '#ff9e3d', '#fff6dc'] }, { c: [-50, 13, 190], r: 13, n: 16, sp: -0.26, col: ['#ff6b6b', '#ffe8d6', '#ff9e5e'] }, { c: [-70, 17, 290], r: 24, n: 22, sp: 0.2, col: ['#7ad9ff', '#1d5f9a', '#ffe14d'] },
    { c: [4, 15, 146], r: 13, n: 9, sp: 0.3, col: ['#ffb84d', '#ffffff', '#e2504a'] }, // the unlucky ones
  ]);
  const horses = seahorses([[15, 0.5, 14, -2.3, 1.2], [-15, 0.5, 20, 2.3, 1.1], [-98, 0.6, 246, 1.7, 1.2], [-60, 0.6, 224, -1.2, 1.1]], [['#ffc145', '#ff7b2e'], ['#7ad9c4', '#2f8f8a']]);
  const shafts = lightShafts({ x0: -120, x1: -44, z0: 0, z1: 330 }, 10), shafts2 = lightShafts({ x0: -30, x1: 30, z0: -40, z1: 8 }, 5), air = bubbles([-120, 80, 0, 44, -40, 330], 460);
  group.add(fish.group, horses.group, shafts.group, shafts2.group, air.pts);

  return {
    group,
    update(t, tick) {
      const k = tick ?? t * 60;
      pose(t, tick);
      // Lub-dub.
      const u = (t * 1.1) % 1, thump = Math.exp(-(((u - 0.12) / 0.07) ** 2)) + 0.7 * Math.exp(-(((u - 0.36) / 0.08) ** 2));
      beat.beat.scale.set(1 + thump * 0.09, 1 + thump * 0.06, 1 + thump * 0.09);
      for (const { m, o } of rolling) { const p = moverPos(m, k); o.userData.roll.rotation.z = -(p.x - m.x) / 1.8; }
      for (const { m, c } of kids) { const v = Math.max(-1, Math.min(1, (moverPos(m, k + 1).x - moverPos(m, k - 1).x) * 14)); c.rotation.set(Math.sin(t * 3) * 0.08, Math.PI / 2 * v, 0); }
      pool.acid.material.uniforms.t.value = t; pool.fizz.update(t);
      whirl.rotation.z = t * 2; jet.update(t);
      fish.update(t); horses.update(t); shafts.update(t); shafts2.update(t); air.update(t);
    },
  };
}
