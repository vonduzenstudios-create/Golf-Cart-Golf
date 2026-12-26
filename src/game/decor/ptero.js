// Pterosaur Peaks scenery: the ocean far below, thermals, the backbone bridge, swooping and flapping pterosaurs and the
// great nest. Colliders live in shared/courses/ptero.js; this only draws.
import * as THREE from 'three';
import { cone, box, vary, instances, solidMesh, vcolMat, paint, merge, mat4, sweepRails, carpet, ink2d, specks } from '../wild-kit.js';
import { Sculpt, inked, wobble } from '../sculpt.js';
import { moverPos } from '../../../shared/sim.js';
import { contours } from '../../../shared/courses/wild.js';
import { egg, nestRing, pterosaur, footprint } from '../dino-kit.js';

const BONE = '#f6ecd4', BONE2 = '#ddcca6';
const add = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });

function groundPaint(course) {
  const N = course.nest, R = course.ramp, G = course.gusts;
  return (ctx, V) => {
    ctx.fillStyle = '#a6d66a'; ctx.fillRect(V.x0, V.z0, V.x1 - V.x0, V.z1 - V.z0);
    for (let z = V.z0, i = 0; z < V.z1; z += 8, i++) if (i % 2) { ctx.fillStyle = '#b2de78'; ctx.fillRect(V.x0, z, V.x1 - V.x0, 8); }
    for (let i = 0; i < 2200; i++) { const x = V.x0 + vary(i, 1) * (V.x1 - V.x0), z = V.z0 + vary(i, 2) * (V.z1 - V.z0); ink2d.poly(ctx, [[x - 0.2, z + 0.3], [x, z - 0.2], [x + 0.2, z + 0.3]], i % 2 ? '#8dc056' : '#c6ea90', 0.12); }
    for (let i = 0; i < 260; i++) { const x = V.x0 + vary(i, 5) * (V.x1 - V.x0), z = V.z0 + vary(i, 6) * (V.z1 - V.z0); for (let k = 0; k < 5; k++) ink2d.disc(ctx, x + Math.cos(k * 1.26) * 0.24, z + Math.sin(k * 1.26) * 0.24, 0.16, i % 2 ? '#ffffff' : '#ffc4d8'); ink2d.disc(ctx, x, z, 0.14, '#ffd23f'); }
    ctx.fillStyle = '#9c4a28'; ctx.fillRect(-9.6, -13, 19.2, 20); ctx.fillStyle = '#d8703f'; ctx.fillRect(-9, -12.4, 18, 18.8); ctx.fillStyle = '#ffe9c8'; ctx.fillRect(-9, -0.25, 18, 0.5);
    // Rings under the thermals, and a trail to each.
    for (const p of course.pads) { ink2d.disc(ctx, p.x, p.z, p.r + 0.7, '#fff6e6'); ink2d.disc(ctx, p.x, p.z, p.r + 0.2, p.tint); ink2d.disc(ctx, p.x, p.z, p.r * 0.66, '#fff6e6', 0.35); ink2d.disc(ctx, p.x, p.z, p.r * 0.36, '#fff6e6', 0.35); }
    for (const p of course.pads.slice(0, 3)) ink2d.arrows(ctx, [[p.x * 0.45, 50], [p.x * 0.9, p.z - 5]], p.tint, { every: 4.5, size: 1.4 });
    // The backbone's hollow, worn smooth.
    ink2d.poly(ctx, course.bridge, '#cdb98e', course.bridgeW * 2 + 2); ink2d.poly(ctx, course.bridge, '#efe4cc', course.bridgeW * 2); ink2d.poly(ctx, course.bridge, '#fbf4e2', course.bridgeW * 0.9);
    for (const c of [course.left, course.roost]) { ink2d.disc(ctx, c.x, c.z, c.r - 0.6, '#b2de78'); ink2d.disc(ctx, c.x, c.z, c.r - 2.2, '#c6ea90', 0.4); }
    ink2d.arrows(ctx, course.bridge.slice(3, 12), '#d8a25a', { every: 7 });
    // Swoop lane: shadows of wings where they cross.
    for (const m of course.movers) { ctx.fillStyle = 'rgba(90,120,60,0.35)'; ctx.fillRect(-9, m.z - 5.5, 18, 11); ink2d.poly(ctx, [[-9, m.z - 5.5], [9, m.z - 5.5]], '#ff8a5a', 0.4); ink2d.poly(ctx, [[-9, m.z + 5.5], [9, m.z + 5.5]], '#ff8a5a', 0.4); }
    // The ramp.
    ctx.fillStyle = '#c98a50'; ctx.fillRect(R.x - 7, R.z0, 14, R.z1 - R.z0 + 2);
    for (let z = R.z0; z < R.z1 + 1; z += 1.5) { ctx.fillStyle = '#a66c3a'; ctx.fillRect(R.x - 7, z, 14, 0.16); }
    ink2d.arrows(ctx, [[R.x, R.z0 - 6], [R.x, R.z1 + 1]], '#fff3cf', { every: 4, size: 2.4, width: 0.8 });
    ink2d.disc(ctx, R.far.x, R.far.z - 2, 8, '#ff9a7a', 0.7); ink2d.disc(ctx, R.far.x, R.far.z - 2, 4.6, '#ff9a7a', 0.7);
    ink2d.arrows(ctx, [[-30, 180], [-16, 187]], '#ffffff', { every: 6 });
    // The windy ledge.
    for (const [a, b] of G.x) { ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(a, G.z - 9, b - a, 18); for (let x = a + 1.5; x < b; x += 3) ink2d.arrows(ctx, [[x, G.z + 7], [x, G.z - 8]], '#7fb8d8', { every: 5, size: 0.9, width: 0.35 }); }
    ink2d.arrows(ctx, [[60, 196], [72, 196]], '#ffffff', { every: 6 });
    // The climb: bare trodden rock with footprints.
    const C = course.climb;
    ctx.fillStyle = '#d3b183'; ctx.fillRect(C.x - 9, C.z0, 18, C.z1 - C.z0 + 2);
    for (let i = 0; i < 9; i++) footprint(ctx, C.x + (i % 2 ? 3.4 : -3.4), C.z0 + 2 + i * 2.7, 0, 0.8, '#b8936a');
    for (let r = N.r + 1, i = 0; r > 0; r -= 1.3, i++) ink2d.disc(ctx, N.x, N.z, r, ['#d9b56a', '#cfa757', '#e2c27c'][i % 3]);
    for (let i = 0; i < 900; i++) { const a = vary(i, 1) * 6.283, r = Math.sqrt(vary(i, 2)) * N.r, d = a + 1.57 + (vary(i, 3) - 0.5) * 0.7, x = N.x + Math.cos(a) * r, z = N.z + Math.sin(a) * r; ink2d.poly(ctx, [[x, z], [x + Math.cos(d) * 1.7, z + Math.sin(d) * 1.7]], ['#b98d42', '#f0d494', '#a87c38'][i % 3], 0.13); }
  };
}

/** The ocean: bands of toon swell, with foam where it meets the stacks. */
function ocean(course) {
  const g = new THREE.Group(), y = course.seaY;
  const mat = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, fog: { value: new THREE.Color(course.look.fog[0]) }, night: { value: 0 } },
    vertexShader: 'varying vec2 p; varying float d; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); p = w.xz; vec4 v = viewMatrix * w; d = -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: `
      varying vec2 p; varying float d; uniform float t, night; uniform vec3 fog;
      void main(){
        float a = sin(p.x * 0.07 + sin(p.y * 0.05 + t * 0.5) * 2.0 + t * 0.4) + sin(p.y * 0.09 - t * 0.5 + sin(p.x * 0.04) * 2.0);
        float b = sin(p.x * 0.31 + sin(p.y * 0.23 + t) * 1.7) * sin(p.y * 0.37 - t * 0.8 + sin(p.x * 0.19) * 1.5);
        vec3 c = mix(vec3(0.02, 0.27, 0.42), vec3(0.03, 0.38, 0.53), step(0.1, a));
        c = mix(c, vec3(0.08, 0.52, 0.64), step(1.1, a));
        c = mix(c, vec3(0.85, 0.96, 1.0), step(0.86, b) * step(d, 420.0));
        c = mix(c, vec3(0.02, 0.05, 0.13), night * 0.72);
        gl_FragColor = vec4(mix(c, fog, smoothstep(190.0, 760.0, d)), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600).rotateX(-Math.PI / 2), mat);
  sea.position.set(20, y, 120);
  g.add(sea);
  const pos = [], B = course.bounds;
  // Traced at 2.5 m, which is plenty for foam.
  const K = 2.5, S = { minX: B.minX / K, maxX: B.maxX / K, minZ: B.minZ / K, maxZ: B.maxZ / K };
  for (const line of contours((x, z) => y - course.heightAt(x * K, z * K), S, 0).map((l) => l.map(([x, z]) => [x * K, z * K]))) for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1], l = Math.hypot(bx - ax, bz - az);
    if (l < 1e-3) continue;
    // Water lies on the side where the ground is lower.
    let nx = (bz - az) / l, nz = (ax - bx) / l;
    if (course.heightAt(ax + nx, az + nz) > course.heightAt(ax - nx, az - nz)) { nx = -nx; nz = -nz; }
    const w = 2 + Math.sin(ax * 0.7 + az * 0.5) * 0.7;
    pos.push(ax - nx, 0, az - nz, bx - nx, 0, bz - nz, ax + nx * w, 0, az + nz * w, ax + nx * w, 0, az + nz * w, bx - nx, 0, bz - nz, bx + nx * w, 0, bz + nz * w);
  }
  const f = new THREE.BufferGeometry();
  f.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const foam = new THREE.Mesh(f, new THREE.MeshBasicMaterial({ color: '#f2fbff', side: THREE.DoubleSide }));
  foam.position.y = y + 0.25;
  g.add(foam);
  return { g, mat, foam };
}

/** Ribs and vertebrae along the gutter, and the sea monster's skull where it starts. */
function backbone(course) {
  const g = new THREE.Group(), P = course.bridge, W = course.bridgeW, list = [];
  const L = P.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - P[i][0], p[1] - P[i][1]), 0);
  let acc = 0, want = 9;
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1], l = Math.hypot(bx - ax, bz - az);
    for (; want < acc + l && want < L - 9; want += 3.4) { const u = (want - acc) / l; list.push({ x: ax + (bx - ax) * u, z: az + (bz - az) * u, rot: Math.atan2(bx - ax, bz - az), u: want / L }); }
    acc += l;
  }
  for (const p of list) p.y = course.heightAt(p.x, p.z);
  const s = new Sculpt(0.4);
  for (const e of [-1, 1]) s.limb([[e * (W - 0.2), 0.2, 0, 0.62], [e * (W + 1.1), 1.5, 0, 0.6], [e * (W + 1.6), 3, 0, 0.44], [e * (W + 1.3), 4.5, 0, 0.2]], BONE).ball(e * (W + 0.2), 1, 0, 0.95, BONE, { s: [0.8, 0.8, 1.2] }).limb([[e * (W + 0.4), -0.2, 0, 0.8], [e * (W - 0.3), -3.4, 0, 0.5]], BONE);
  g.add(instances(list, s.geometry(0.26, { tint: (c, x, y, z) => (wobble(x, y, z, 1.4) > 0.6 ? BONE2 : null) }), vcolMat(), (p) => ({ ...p, s: [1, 0.75 + Math.sin(p.u * 3.14) * 0.45, 1] })));
  const k = new Sculpt(0.7);
  k.ball(0, 2.4, 0, 2.4, BONE, { s: [1, 0.8, 1.2] }).limb([[0, 1.9, 1.6, 1.6], [0, 1.4, 5, 1], [0, 1.1, 8.4, 0.6]], BONE).limb([[0, 0.5, 0.8, 0.9], [0, 0.3, 4.8, 0.6], [0, 0.3, 7.8, 0.4]], BONE2, { k: 0.2 });
  k.carve((c) => { for (const e of [-1, 1]) c.ball(e * 2, 2.9, 0.9, 0.95, '#4a3a38', { k: 0.25 }).ball(e * 0.6, 2.4, 4.6, 0.32, '#4a3a38', { k: 0.1 }); });
  const parts = [k.geometry(0.28)];
  for (let i = 0; i < 8; i++) for (const e of [-1, 1]) parts.push(paint(cone(0.17, 0.95, 5), '#fffbf0', mat4(e * (1.35 - i * 0.1), 0.95, 2 + i * 0.8, Math.PI, 0, e * 0.15)));
  const skull = inked(merge(parts), 0.09);
  skull.position.set(course.left.x + 12.4, course.heightAt(course.left.x, course.left.z) - 0.3, course.left.z + 3); skull.rotation.y = 2.6;
  g.add(skull);
  return g;
}

/** A thermal: a swirling column with streamers winding up it. */
function thermal(p) {
  const g = new THREE.Group(), swirl = [];
  for (const [r0, r1, h, o] of [[p.r, p.r * 1.5, 13, 0.16], [p.r * 0.6, p.r * 1.1, 17, 0.2]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 20, 1, true), add(p.tint, o)); m.position.y = h / 2; g.add(m); }
  for (let i = 0; i < 3; i++) {
    const pos = [];
    for (let k = 0; k < 26; k++) { const at = (j, w) => { const u = j / 26, a = u * 7 + i * 2.1, r = p.r * (0.7 + u * 0.75); return [Math.cos(a) * r, u * 14 + w, Math.sin(a) * r]; }, w = 0.32 * Math.sin((k / 26) * 3.14); pos.push(...at(k, -w), ...at(k + 1, -w), ...at(k, w), ...at(k, w), ...at(k + 1, -w), ...at(k + 1, w)); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const m = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false })); g.add(m); swirl.push(m);
  }
  g.position.set(p.x, p.y + 0.1, p.z);
  return { g, swirl };
}

function spire(v) {
  const s = new Sculpt(0.5).limb([[0, -0.8, 0, 1.7], [0, 1.5, 0, 1.4], [0.15, 3.4, 0, 1.35], [0, 4.8, 0.1, 0.8]], '#c4906e');
  return merge([s.geometry(0.26, { bump: (x, y, z) => Math.sin(y * 4 + v) * 0.07 + wobble(x, y, z, 1.3) * 0.1, tint: (c, x, y, z, n) => (n.y > 0.55 && y > 3 ? '#8dc056' : Math.sin(y * 2.6 + v) > 0.45 ? '#dcae88' : null) })]);
}
/** One of the two great pterosaurs that flap up the gusts, sitting on its stack and facing -z. */
function greatFlapper(colors) {
  const g = new THREE.Group(), p = pterosaur(colors), feet = new Sculpt(0.3);
  p.g.scale.setScalar(2.1); p.g.rotation.set(-0.75, Math.PI, 0, 'YXZ'); p.g.position.y = 4.6;
  for (const e of [-1, 1]) feet.limb([[e * 0.8, 3.4, 0.4, 0.7], [e * 1.1, 1.2, 0.2, 0.4], [e * 1.1, 0.4, -0.2, 0.45]], colors.body).limb([[e * 1.1, 0.3, -0.2, 0.35], [e * 1.4, 0.2, -1.3, 0.18]], colors.beak).limb([[e * 1.1, 0.3, -0.2, 0.35], [e * 0.7, 0.2, -1.3, 0.18]], colors.beak);
  g.add(p.g, feet.mesh(0.2, { outline: 0.07 }));
  return { g, wings: p.wings, body: p.g };
}

export default function build(course, theme) {
  const group = new THREE.Group(), mat = vcolMat(), N = course.nest;
  group.add(carpet(course, theme, groundPaint(course), { edge: 0.62 }));
  // Dry stone walls with turf on top; slate on the corner and behind the long jump; twigs round the nest.
  const wall = [[-0.38, -3.4], [-0.5, -1.2], [-0.36, -1.12], [-0.5, -1.02], [-0.46, -0.22], [-0.6, -0.12], [-0.3, 0.16], [0.35, 0.16], [0.75, -0.2], [0.8, -3.6]];
  const nest = course.decks.filter((d) => d.kind === 'bumperwall' && Math.hypot(d.x - N.x, d.z - N.z) < N.r + 1.6);
  group.add(sweepRails(course, 'bumperwall', wall, (i, a) => { const b = Math.floor(a / 1.9 + (i > 2 ? 0.5 : 0)); return i > 4 && i < 8 ? (b % 2 ? '#8dc056' : '#9ccc62') : i === 1 || i === 2 ? '#8f6550' : ['#d3a284', '#c4906e', '#dfb698', '#ca9a7c'][((b * 7) % 4 + 4) % 4]; }));
  const slate = [['#8fa0b4', '#9fb0c2', '#8393a8'], '#c9d6e2', '#6a7a90'];
  group.add(sweepRails(course, 'slab', [[-0.45, -5], [-0.5, -0.3], [-0.25, 0.05], [0.5, 0.05], [0.9, -0.5], [1, -5]], (i, a) => (i === 0 ? slate[0][Math.floor(a / 2.4) % 3] : i < 3 ? slate[1] : slate[2])));
  for (const d of course.decks.filter((q) => q.kind === 'leapbank')) {
    const parts = [];
    for (let i = 0; i < 5; i++) parts.push(paint(box(d.hx * 2, d.hy * 2, d.hz * 0.4), slate[0][i % 3], mat4(0, 0, (i - 2) * d.hz * 0.4)));
    parts.push(paint(box(d.hx * 2.6, 0.4, d.hz * 2.03), slate[1], mat4(0, d.hy, 0)));
    const m = solidMesh(parts); m.position.set(d.x, d.y, d.z); m.rotation.y = d.yaw; group.add(m);
  }
  group.add(nestRing(nest));

  const sea = ocean(course);
  sea.mat.uniforms.night.value = theme.night ? 1 : 0; sea.mat.uniforms.fog.value.set(theme.fog[0]);
  group.add(sea.g, backbone(course));
  const therms = course.pads.map(thermal);
  therms.forEach((t) => group.add(t.g));
  const spires = course.props.filter((p) => p.kind === 'spire');
  for (const v of [0, 1]) group.add(instances(spires.filter((p, i) => i % 2 === v), spire(v * 2), mat, (p) => p));
  group.add(inked(merge(course.props.filter((p) => p.kind === 'egg').map(egg)), 0.06));

  // Swooping pterosaurs, posed on their colliders.
  const reds = { body: '#c2553f', crest: '#ffd257', beak: '#f2c14e', skinA: '#e27a52', skinB: '#f6a878' }, blues = { body: '#4c6fae', crest: '#ff8a5a', beak: '#f4d27a', skinA: '#6f96d0', skinB: '#a4c2ea' };
  const swoops = course.movers.map((m, i) => { const p = pterosaur(i ? blues : reds); p.g.scale.setScalar(1.12); group.add(p.g); return { ...p, m }; });
  const flappers = course.gusts.x.map(([a, b], k) => { const x = (a + b) / 2, z = 213, f = greatFlapper(k ? { ...blues, body: '#5a7f6a', skinA: '#7fae8a', skinB: '#b4d8a8' } : { ...reds, body: '#8a5fa8', skinA: '#a880c8', skinB: '#d4b4e6' }); f.g.position.set(x, course.heightAt(x, z) - 0.1, z); f.g.scale.setScalar(1.1); group.add(f.g); return f; });
  // Streaks of wind over the ledge while a gust blows.
  const streak = new THREE.PlaneGeometry(0.16, 3.4).rotateX(-Math.PI / 2), winds = course.gusts.x.map(() => { const m = new THREE.InstancedMesh(streak, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }), 26); m.frustumCulled = false; group.add(m); return m; });

  // Mother on the rim of the nest, two hatchlings, and a flock over the sea.
  const mum = greatFlapper({ body: '#a0623f', crest: '#d8543a', beak: '#f2c14e', skinA: '#c98358', skinB: '#e0a070' });
  mum.g.position.set(N.x + 1, course.heightAt(N.x, N.z + N.r - 1) + 1.6, N.z + N.r + 1.4); mum.g.scale.setScalar(1.15);
  group.add(mum.g);
  const chicks = [[-7.4, -9, 0.7], [-10.6, 0, 1.6]].map(([dx, dz, ry]) => { const p = pterosaur({ body: '#d99a5a', crest: '#ff8a7a', beak: '#ffd98a', skinA: '#efb67a', skinB: '#f9d3a4' }); p.g.scale.setScalar(0.62); p.g.position.set(N.x + dx, course.heightAt(N.x + dx, N.z + dz) + 0.8, N.z + dz); p.g.rotation.set(-0.5, ry, 0, 'YXZ'); group.add(p.g); return p; });
  const flock = Array.from({ length: 6 }, (_, i) => { const p = pterosaur(i % 2 ? reds : blues); p.g.scale.setScalar(1.5 + vary(i) * 0.8); group.add(p.g); return { ...p, r: 58 + i * 13, y: -8 + i * 7, w: (i % 2 ? 1 : -1) * (0.1 + vary(i, 2) * 0.06), ph: i * 1.3 }; });
  const feathers = specks({ n: 120, box: [-60, 90, -8, 26, 30, 260], color: '#ffffff', size: 0.4, speed: 1.4, sway: 2.2, opacity: 0.7 });
  group.add(feathers.pts);
  const flap = (wings, a) => wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * a; });
  const M = new THREE.Matrix4();

  return {
    group,
    update(t, tick) {
      const k = tick ?? t * 60;
      sea.mat.uniforms.t.value = t;
      sea.foam.position.y = course.seaY + 0.3 + Math.sin(t * 1.1) * 0.15;
      therms.forEach(({ swirl }, j) => swirl.forEach((m, i) => { m.rotation.y = -t * (2.2 + i * 0.3) + j; m.position.y = ((t * 1.6 + i * 1.3) % 4) - 1; }));
      for (const { g, wings, m } of swoops) {
        const p = moverPos(m, k), q = moverPos(m, k + 6), v = (q.x - p.x) / 6;
        g.position.set(p.x, p.y, p.z);
        // Turns round over the sea at each end, banking as it goes.
        const f = Math.max(-1, Math.min(1, v * 9));
        g.rotation.set(0.1 * (1 - Math.abs(f)), (f * Math.PI) / 2, (1 - Math.abs(f)) * 0.6, 'YXZ');
        flap(wings, Math.abs(f) > 0.9 ? 0.06 + Math.sin(t * 5) * 0.07 : Math.sin(t * 9) * 0.45);
      }
      flappers.forEach((f, i) => {
        const on = course.gust(i, k), soon = course.gust(i, k + 40);
        flap(f.wings, on ? 0.15 + Math.sin(t * 15) * 0.75 : soon ? -1.0 : 1.15 + Math.sin(t * 1.5) * 0.04);
        f.body.position.y = 4.6 + (on ? Math.sin(t * 15) * 0.35 : 0);
        const [a, b] = course.gusts.x[i], W = winds[i];
        W.visible = !!on;
        if (on) { for (let n = 0; n < W.count; n++) { const u = (t * (1.3 + vary(n, 2) * 0.6) + vary(n, 3)) % 1; W.setMatrixAt(n, M.makeTranslation(a + vary(n, 1) * (b - a), 0.6 + vary(n, 4) * 3.6, 206 - u * 26)); } W.instanceMatrix.needsUpdate = true; }
      });
      flap(mum.wings, 1.1 + Math.sin(t * 1.2) * 0.06 - Math.max(0, Math.sin(t * 0.5) - 0.9) * 9);
      chicks.forEach((c, i) => flap(c.wings, Math.sin(t * 13 + i) * 0.5 * Math.max(0, Math.sin(t * 0.8 + i * 2)) + 0.4));
      for (const f of flock) { const a = t * f.w + f.ph; f.g.position.set(10 + Math.cos(a) * f.r, f.y + Math.sin(t * 0.6 + f.ph) * 3, 130 + Math.sin(a) * f.r * 1.7); f.g.rotation.y = Math.atan2(-Math.sin(a) * f.w * f.r, Math.cos(a) * f.w * f.r * 1.7); flap(f.wings, Math.sin(t * 3 + f.ph) * 0.4); }
      feathers.update(t);
    },
  };
}
