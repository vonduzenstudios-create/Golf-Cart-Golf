// Meteor Night scenery: the comet, falling meteors, the triceratops herd and the guard round the cup, the great crater
// and its meteorite, burning trees and a distant volcano. Colliders live in shared/courses/meteor.js; this only draws.
import * as THREE from 'three';
import { cone, vary, instances, drawProps, solidMesh, vcolMat, paint, merge, mat4, limb, sweepRails, carpet, ink2d, specks, glowMat } from '../wild-kit.js';
import { Sculpt, inked, wobble, glaze } from '../sculpt.js';
import { flames } from '../adventure-decor-kit.js';
import { moverAngle, moverPos } from '../../../shared/sim.js';
import { fern, triceratops, egg } from '../dino-kit.js';

const glow = (color, opacity = 1, opts = {}) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, fog: false, ...opts });
/** A crooked crack from (x, z) out along angle a. */
const crackLine = (x, z, a, l, k) => Array.from({ length: 6 }, (_, i) => { const u = (i / 5) * l, b = a + (vary(i, k) - 0.5) * 0.7; return [x + Math.sin(b) * u, z + Math.cos(b) * u]; });

function groundPaint(course) {
  const H = course.herd, C = course.crater, G = course.green;
  return (ctx, V) => {
    ctx.fillStyle = '#6f9a5a'; ctx.fillRect(V.x0, V.z0, V.x1 - V.x0, V.z1 - V.z0);
    for (let z = V.z0, i = 0; z < V.z1; z += 9, i++) if (i % 2) { ctx.fillStyle = '#78a562'; ctx.fillRect(V.x0, z, V.x1 - V.x0, 9); }
    for (let i = 0; i < 1500; i++) { const x = V.x0 + vary(i, 1) * (V.x1 - V.x0), z = V.z0 + vary(i, 2) * (V.z1 - V.z0); ink2d.poly(ctx, [[x - 0.22, z + 0.3], [x, z - 0.25], [x + 0.22, z + 0.3]], i % 2 ? '#5f8a4e' : '#8db871', 0.13); }
    ctx.fillStyle = '#5a2a28'; ctx.fillRect(-9.6, -13, 19.2, 20); ctx.fillStyle = '#b5563c'; ctx.fillRect(-9, -12.4, 18, 18.8); ctx.fillStyle = '#ffe3b0'; ctx.fillRect(-9, -0.25, 18, 0.5);
    // Craters: scorched rings, brighter towards the rim, with spokes thrown outwards.
    const scar = (x, z, r, n) => {
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + vary(i, r), l = r * (1.15 + vary(i, 3) * 0.55); ink2d.poly(ctx, [[x + Math.sin(a) * r * 0.8, z + Math.cos(a) * r * 0.8], [x + Math.sin(a) * l, z + Math.cos(a) * l]], '#8a6a4c', 0.8); }
      [[1.06, '#b98a5e'], [0.92, '#8f6748'], [0.68, '#6e4c3e'], [0.42, '#4e3636']].forEach(([k, c]) => ink2d.disc(ctx, x, z, r * k, c));
    };
    course.dents.forEach((d) => scar(d.x, d.z, d.r, 18));
    // The herd's track, beaten bare.
    ctx.beginPath(); ctx.arc(H.x, H.z, H.r, 0, 7); ctx.strokeStyle = '#8f6448'; ctx.lineWidth = H.w * 2 + 3; ctx.stroke(); ctx.strokeStyle = '#a87858'; ctx.lineWidth = H.w * 2 + 1.8; ctx.stroke();
    for (let i = 0; i < 160; i++) { const a = (i / 160) * 6.283, r = H.r + (vary(i, 4) - 0.5) * 6; ink2d.disc(ctx, H.x + Math.cos(a) * r, H.z + Math.sin(a) * r, 0.55, '#7a5238'); }
    for (const z of [H.z - H.r - 7.6, H.z + H.r - 7.6]) { for (let x = -9, i = 0; x < 9; x += 1.5, i++) { ctx.fillStyle = i % 2 ? '#2f2630' : '#ffcf4a'; ctx.fillRect(x, z, 1.5, 0.9); } }
    ink2d.disc(ctx, H.x, H.z, 11, '#7fb068'); ink2d.disc(ctx, H.x, H.z, 11, '#a5cf80', 0.4);
    // Landing targets, with glowing cracks.
    for (const s of course.strikes) {
      scar(s.x, s.z, 4.6, 14);
      for (let k = 0; k < 7; k++) ink2d.poly(ctx, crackLine(s.x, s.z, k * 0.9, 5.6, k + s.x), '#ff7a2a', 0.26);
    }
    // The great crater.
    ink2d.disc(ctx, C.x, C.z, C.r + 1, '#a97c58');
    [[0.94, '#99694c'], [0.8, '#855745'], [0.64, '#6f4740'], [0.46, '#583a3c'], [0.3, '#422d36']].forEach(([k, c]) => { ctx.beginPath(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * 6.283, r = C.r * k * (1 + 0.03 * Math.sin(a * 7 + k * 9)); ctx.lineTo(C.x + Math.cos(a) * r, C.z + Math.sin(a) * r); } ctx.fillStyle = c; ctx.fill(); });
    for (let k = 0; k < 15; k++) { const p = crackLine(C.x, C.z, k * 0.42, 9 + vary(k, 2) * 12, k); ink2d.poly(ctx, p, '#c9401f', 0.6); ink2d.poly(ctx, p, '#ffb03a', 0.24); }
    // Which way round.
    for (let k = 0; k < 4; k++) { const a = -0.85 + k * 0.36, r = C.r - 5.5, p = (b) => [C.x + Math.cos(b) * r, C.z + Math.sin(b) * r]; ink2d.arrows(ctx, [p(a), p(a + 0.12)], '#ffe3b0', { every: 2.6 }); }
    ink2d.disc(ctx, G.x, G.z, G.r + 1, '#8fcf74');
    for (let r = G.r, i = 0; r > 2; r -= 2.4, i++) ink2d.disc(ctx, G.x, G.z, r, i % 2 ? '#99d87d' : '#8acb70');
    ctx.beginPath(); ctx.arc(G.x, G.z, course.guard.r, 0, 7); ctx.strokeStyle = '#b08a5a'; ctx.lineWidth = 4.4; ctx.stroke();
    ink2d.disc(ctx, G.x, G.z, 6.4, '#b6ea94');
  };
}

/** A comet head with a long tail, fixed in the sky. */
function comet() {
  const g = new THREE.Group(), tail = (w, l, c, o) => { const m = new THREE.Mesh(new THREE.ConeGeometry(w, l, 18, 1, true), glow(c, o, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.position.y = l / 2; return m; };
  g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(17, 2), glow('#fff6d8')), new THREE.Mesh(new THREE.SphereGeometry(27, 20, 14), glow('#ffb45a', 0.4, { blending: THREE.AdditiveBlending })));
  const spin = [tail(24, 330, '#ffb04a', 0.34), tail(15, 470, '#ff6a3a', 0.3), tail(9, 260, '#fff2c0', 0.5)];
  spin.forEach((m) => { g.add(m); });
  return g;
}
function meteorRock(r) {
  const g = new THREE.Group();
  const s = new Sculpt(0.5).ball(0, 0, 0, r, '#4a3440').ball(r * 0.4, r * 0.3, 0.3, r * 0.6, '#4a3440').ball(-r * 0.4, -r * 0.1, -r * 0.4, r * 0.6, '#4a3440');
  g.add(s.mesh(0.3, { bump: (x, y, z) => wobble(x, y, z, 1.5) * 0.16, tint: (c, x, y, z) => { const w = Math.abs(wobble(x, y, z, 1.1)); return w < 0.07 ? '#ffd257' : w < 0.16 ? '#ff6a24' : null; }, outline: 0.07 }));
  const fire = new THREE.Group();
  for (const [w, h, c, o] of [[r * 1.15, 11, '#ff5a1f', 0.75], [r * 0.85, 8.4, '#ff9a2e', 0.85], [r * 0.5, 5.6, '#ffe58a', 0.95]]) { const m = new THREE.Mesh(new THREE.ConeGeometry(w, h, 12, 1, true), glow(c, o, { side: THREE.DoubleSide })); m.position.y = h / 2 - 0.2; fire.add(m); }
  g.add(fire);
  g.userData.fire = fire;
  return g;
}
function crystalRock(r) {
  const s = new Sculpt(0.5).ball(0, r * 0.75, 0, r, '#53405c').ball(r * 0.5, r * 0.5, r * 0.3, r * 0.65, '#53405c').ball(-r * 0.5, r * 0.9, -r * 0.2, r * 0.62, '#53405c');
  const g = new THREE.Group();
  g.add(s.mesh(0.3, { bump: (x, y, z) => wobble(x, y, z, 1.6) * 0.18, tint: (c, x, y, z) => { const w = Math.abs(wobble(x, y, z, 1)); return w < 0.06 ? '#9dfff0' : w < 0.12 ? '#38c9c0' : null; }, outline: 0.09 }));
  const spikes = [];
  for (let i = 0; i < 9; i++) { const a = i * 2.4, u = 0.4 + vary(i) * 0.6; spikes.push(paint(cone(0.42, 1.7 + vary(i, 2), 5), '#7ff5e6', mat4(Math.sin(a) * r * 0.75 * u, r * (1.62 - u * 0.4), Math.cos(a) * r * 0.75 * u, Math.cos(a) * u * 0.9, 0, -Math.sin(a) * u * 0.9))); }
  g.add(solidMesh(spikes, glowMat('#7ff5e6', 0.5)));
  return g;
}
function volcano() {
  const parts = [], H = 118, P = [[20, H], [24, H * 0.93], [40, H * 0.7], [70, H * 0.38], [120, 0]], n = 18;
  for (let i = 0; i < P.length - 1; i++) parts.push(paint(new THREE.CylinderGeometry(P[i][0], P[i + 1][0], P[i][1] - P[i + 1][1], n, 1, true), ['#6a3f4e', '#573450', '#48304e', '#3c2a4a'][i], mat4(0, (P[i][1] + P[i + 1][1]) / 2, 0)));
  const g = new THREE.Group();
  g.add(new THREE.Mesh(merge(parts), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })));
  const lava = [], run = (a, pts) => lava.push(limb(pts.map(([r, y, w, d]) => [Math.cos(a + (d || 0)) * r, y, Math.sin(a + (d || 0)) * r, w]), '#ff7a2a', 6));
  for (let i = 0; i < 6; i++) run(i * 1.05, [[21, H, 3], [25, H * 0.93, 3.4], [41, H * 0.7, 3.2, 0.06], [58, H * 0.52, 2.4, -0.05], [72, H * 0.37, 1.2, 0.03]]);
  g.add(new THREE.Mesh(merge(lava), glow('#ff7a2a')), new THREE.Mesh(new THREE.CircleGeometry(20, 18).rotateX(-Math.PI / 2).translate(0, H - 2, 0), glow('#ffd257')));
  return g;
}

export default function build(course, theme) {
  const group = new THREE.Group(), mat = vcolMat(), C = course.crater;
  group.add(carpet(course, theme, groundPaint(course), { edge: 0.62 }));
  // Charred boulders with embers glowing between them; slate on the corner; tall cooled rock round the crater.
  const stones = [[-0.4, -3.2], [-0.62, -1.3], [-0.42, -1.16], [-0.66, -0.9], [-0.5, -0.15], [0, 0.12], [0.55, -0.1], [0.7, -3.2]];
  group.add(sweepRails(course, 'bumperwall', stones, (i, a) => { const b = Math.floor(a / 2.1 + (i > 2 ? 0.5 : 0)); return i === 1 ? '#ff8a3a' : i < 3 ? ['#4a3a46', '#56444f', '#40323e'][b % 3] : ['#6f5c66', '#7d6a72', '#64525e'][b % 3]; }));
  group.add(sweepRails(course, 'slab', [[-0.45, -5], [-0.5, -0.3], [-0.25, 0.05], [0.5, 0.05], [0.9, -0.5], [1, -5]], (i, a) => (i === 0 ? ['#7a86a8', '#8a96b6', '#6c789a'][Math.floor(a / 2.4) % 3] : i < 3 ? '#b8c4dc' : '#56607e')));
  group.add(sweepRails(course, 'craterwall', [[-0.4, -4], [-0.6, -1.7], [-0.45, -0.5], [-0.7, -0.35], [-0.35, 0.25], [0.7, 0.35], [1.4, -0.6], [1.6, -5]], (i, a) => { const b = Math.floor(a / 3); return i === 2 ? '#ff7a2a' : ['#6a4648', '#7a5250', '#5e3f44'][(b + i) % 3]; }));

  // The rest of the herd's track, outside the lane.
  const track = new THREE.Mesh(new THREE.RingGeometry(course.herd.r - course.herd.w - 0.6, course.herd.r + course.herd.w + 0.6, 90, 1), new THREE.MeshToonMaterial({ color: '#a87858', polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  track.rotation.x = -Math.PI / 2; track.position.set(course.herd.x, 0.05, course.herd.z); track.receiveShadow = true;
  group.add(track);

  // The herd gallops; the guards pace, facing outwards.
  const herdM = course.movers.find((m) => m.id === 'herd'), guardM = course.movers.find((m) => m.id === 'guard');
  const make = (m, colors, s) => m.boxes.map((b, i) => { const t = triceratops(colors[i % colors.length]); t.g.scale.setScalar(s); group.add(t.g); return { ...t, b, a: 2 * Math.atan2(b.q.y, b.q.w), i }; });
  const herd = make(herdM, [{ hide: '#d98a52', dark: '#b0643a', frill: '#5fc4c0', belly: '#f6dcae' }, { hide: '#c77a86', dark: '#9a5468', frill: '#ffd257', belly: '#f2d8d2' }], 0.98);
  const guards = make(guardM, [{ hide: '#6f93ad', dark: '#4d6f8c', frill: '#f0a04a', belly: '#d5dfc8' }], 0.92);
  const place = (list, m, tick, gait, stride) => {
    const base = moverAngle(m, tick), s = Math.sin(base), c = Math.cos(base);
    for (const { g, legs, head, b, a, i } of list) {
      const x = m.x + b.x * c + b.z * s, z = m.z - b.x * s + b.z * c, w = (tick / 60) * gait + i * 1.3;
      g.position.set(x, course.heightAt(x, z) + Math.abs(Math.sin(w)) * stride * 0.7, z);
      g.rotation.set(Math.sin(w * 2) * stride * 0.06, base + a, 0);
      legs.forEach((l, k) => { l.rotation.x = Math.sin(w + (k === 0 || k === 3 ? 0 : Math.PI)) * stride; });
      head.rotation.x = Math.sin(w * 2 + 0.6) * stride * 0.12;
    }
  };
  // The little one they are looking after, and its nest-mates still in their eggs.
  const baby = triceratops({ hide: '#8fd0c0', dark: '#62aa9e', frill: '#ff9ab0', belly: '#f4f6d8' });
  baby.g.scale.setScalar(0.42); baby.g.position.set(course.hole.x + 5.4, course.heightAt(course.hole.x + 5.4, course.hole.z + 2.6), course.hole.z + 2.6); baby.g.rotation.y = Math.PI;
  group.add(baby.g);

  const mets = course.movers.filter((m) => m.id === 'meteor').map((m) => {
    const rock = meteorRock(2.5), ring = new THREE.Mesh(new THREE.RingGeometry(3.4, 4.3, 36), glow('#ff5a2c', 0.8)), wave = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 36), glow('#ffe58a', 0.7));
    for (const r of [ring, wave]) { r.rotation.x = -Math.PI / 2; r.position.set(m.x, course.heightAt(m.x, m.z) + 0.14, m.z); }
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 24, 20, 1, true), glow('#ff6a2a', 0.18, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    beam.position.set(m.x, 12, m.z);
    group.add(rock, ring, wave, beam);
    return { m, rock, ring, wave, beam };
  });
  const rock = crystalRock(3.2);
  rock.position.set(C.x, course.heightAt(C.x, C.z), C.z);
  group.add(rock);
  const aura = new THREE.PointLight('#6ff5e6', 160, 40, 1.6);
  aura.position.set(C.x, 5, C.z);
  group.add(aura);

  const boulder = new Sculpt(0.4).ball(0, 1.2, 0, 1.7, '#7d6a72').ball(0.7, 0.8, 0.5, 1, '#7d6a72').geometry(0.28, { bump: (x, y, z) => wobble(x, y, z, 1.6) * 0.14, tint: (c, x, y, z, n) => (n.y > 0.75 ? '#7fa86a' : null) });
  group.add(instances(course.props.filter((p) => p.kind === 'boulder'), boulder, mat, (p) => p));
  group.add(drawProps(course, 'fern', [fern(0), fern(0.5)], vcolMat({ side: THREE.DoubleSide }), { shadow: false }));
  const eggs = [];
  for (let i = 0; i < 5; i++) { const x = course.green.x + 19 + (i % 2) * 1.6, z = course.green.z + 14 + i * 1.7; eggs.push(egg({ x, z, y: course.heightAt(x, z), r: 0.8 + (i % 2) * 0.2, v: i })); }
  group.add(inked(merge(eggs), 0.05));
  // Burning stumps.
  const embers = course.props.filter((p) => p.kind === 'ember');
  group.add(instances(embers, merge([limb([[0, -0.4, 0, 0.7], [0.1, 1.2, 0, 0.5], [0.4, 2.4, 0.2, 0.3]], '#2f2430', 7), limb([[0.1, 1.2, 0, 0.3], [-0.9, 2.3, 0.3, 0.12]], '#2f2430', 6)]), mat, (p) => p));
  const fires = flames(embers.map((p) => [p.x + 0.2, p.y + 1.6 * p.s, p.z, p.s * 1.2]));
  group.add(fires.mesh);
  const ash = specks({ n: 260, box: [-40, 150, 0, 34, -20, 300], color: '#ffa04a', size: 0.55, speed: 1.6, sway: 1.4 });
  group.add(ash.pts);

  // Far away: the comet, shooting stars and a volcano waking up.
  const sky = comet();
  sky.position.set(-150, 235, 780); sky.rotation.set(-0.2, 0, 0.95); sky.scale.setScalar(1.25);
  group.add(sky);
  const cone1 = volcano();
  cone1.position.set(330, -24, 640); cone1.scale.setScalar(1.7);
  group.add(cone1);
  const streaks = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(2.2, 70, 6), glow(i % 2 ? '#ffd9a0' : '#ff9a5a', 0.9)); m.rotation.z = 0.9; group.add(m); return { m, i }; });

  return {
    group,
    update(t, tick) {
      const k = tick ?? t * 60;
      place(herd, herdM, k, 11, 0.62);
      place(guards, guardM, k, 4, 0.26);
      baby.head.rotation.set(Math.sin(t * 2) * 0.15, Math.sin(t * 0.9) * 0.5, 0);
      baby.g.position.y = course.heightAt(baby.g.position.x, baby.g.position.z) + Math.max(0, Math.sin(t * 5)) * 0.3;
      for (const { m, rock: r, ring, wave, beam } of mets) {
        const u = ((k / 60 / m.period + (m.offset || 0)) % 1 + 1) % 1, p = moverPos(m, k);
        r.position.set(p.x, p.y, p.z);
        // It is only seen coming down. Once it has struck it breaks up, and the next one follows.
        r.visible = u > 0.36 && u < 0.67;
        r.userData.fire.scale.setScalar(u < 0.5 ? 1 + Math.sin(t * 40) * 0.06 : Math.max(0.01, 1 - (u - 0.5) * 6));
        r.scale.setScalar(u > 0.63 ? Math.max(0.05, 1 - (u - 0.63) * 25) : 1);
        const warn = u < 0.5 ? u / 0.5 : 0;
        ring.scale.setScalar(1.5 - warn * 0.6); ring.material.opacity = 0.15 + warn * 0.85;
        beam.material.opacity = warn > 0.45 ? 0.1 + 0.16 * Math.abs(Math.sin(t * 9)) : 0;
        const w = (u - 0.5) / 0.14;
        wave.visible = w > 0 && w < 1; wave.scale.setScalar(2.5 + w * 7); wave.material.opacity = 0.8 * (1 - w);
      }
      aura.intensity = 150 + Math.sin(t * 2.4) * 50;
      fires.update(t); ash.update(t);
      sky.scale.setScalar(1.25 + Math.sin(t * 3) * 0.012);
      for (const { m, i } of streaks) { const u = (t * 0.16 + vary(i, 5)) % 1, v = u * 5; m.visible = v < 1; m.position.set(-300 + vary(i, 1) * 700 + v * 220, 330 - v * 175 + vary(i, 2) * 90, 430 + vary(i, 3) * 240); }
    },
  };
}
