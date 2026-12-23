// Coral Reef scenery: coral walls, kelp and clams, the starfish turnstile, the current's streaks, shafts of light,
// bubbles, shoals of fish and a manta ray gliding over. Colliders live in shared/courses/reef.js; this only draws.
import * as THREE from 'three';
import { cyl, cone, ico, box, vary, instances, drawDecks, drawProps, specks, solidMesh, vcolMat, paint, merge, mat4, limb, deckQ } from '../wild-kit.js';
import { moverAngle } from '../../../shared/sim.js';
import { pathLen } from '../../../shared/courses/wild.js';
import { pointAlong } from '../../../shared/math.js';

const CORALS = ['#ff6f91', '#ff9e5e', '#c77dff', '#ffd166', '#ff5d6c'];

function branchcoral(color) {
  const parts = [];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05, l = 1.5 + vary(i, 5) * 1.1, x = Math.cos(a), z = Math.sin(a);
    parts.push(limb([[0, -0.2, 0, 0.34], [x * 0.5, l * 0.5, z * 0.5, 0.27], [x * 0.95, l, z * 0.95, 0.2]], color, 6));
    parts.push(limb([[x * 0.5, l * 0.5, z * 0.5, 0.2], [x * 1.2 + z * 0.4, l * 0.85, z * 1.2 - x * 0.4, 0.15]], color, 5));
    parts.push(paint(ico(0.26), '#fff1e6', mat4(x * 0.95, l + 0.05, z * 0.95)));
  }
  return merge(parts);
}
function fancoral(color) {
  const parts = [paint(cyl(0.16, 0.26, 1, 5), color, mat4(0, 0.3, 0))];
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.36;
    parts.push(paint(box(0.5, 2.6 - Math.abs(i) * 0.2, 0.16), i % 2 ? color : '#fff1e6', mat4(-Math.sin(a) * 1.6, 0.8 + Math.cos(a) * 1.3, 0, 0, 0, a)));
  }
  return merge(parts);
}
function tubecoral(color) {
  const parts = [];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.1, r = i ? 0.75 : 0, h = 1.2 + vary(i, 9) * 1.5;
    parts.push(paint(cyl(0.42, 0.32, h, 7), color, mat4(Math.cos(a) * r, h / 2 - 0.1, Math.sin(a) * r)));
    parts.push(paint(cyl(0.28, 0.28, 0.08, 7), '#5b2a63', mat4(Math.cos(a) * r, h - 0.07, Math.sin(a) * r)));
  }
  return merge(parts);
}
function kelp(v) {
  const parts = [];
  for (let k = 0; k < 3; k++) {
    const h = 5 + k * 1.6 + v, a = k * 2.1;
    const pts = Array.from({ length: 7 }, (_, i) => { const u = i / 6; return [Math.cos(a) * 0.5 + Math.sin(u * 5 + a) * 0.5 * u, u * h - 0.2, Math.sin(a) * 0.5 + Math.cos(u * 4 + a) * 0.4 * u, 0.15 * (1 - u * 0.6)]; });
    parts.push(limb(pts, '#3a9a5f', 4));
    for (let i = 1; i < 7; i++) parts.push(paint(box(0.9 - i * 0.07, 0.42, 0.07), i % 2 ? '#4fb86f' : '#3a9a5f', mat4(pts[i][0] + (i % 2 ? 0.42 : -0.42), pts[i][1], pts[i][2], 0, a, i % 2 ? 0.5 : -0.5)));
  }
  return merge(parts);
}
function clam() {
  const parts = [];
  for (const top of [0, 1]) for (let i = -3; i <= 3; i++) {
    const a = i * 0.36;
    parts.push(paint(cone(0.45, 2.1, 5), i % 2 ? '#b48ae0' : '#d6b4f5', mat4(Math.sin(a) * 1.05, top ? 1.25 + Math.cos(a) * 0.3 : 0.25, Math.cos(a) * 1.05, (top ? -0.6 : 0.05) + Math.PI / 2, a, 0, 1, 1, 0.45)));
  }
  parts.push(paint(ico(0.5, 1), '#fffdf5', mat4(0, 0.75, 1)));
  return merge(parts);
}
function braincoral(p) {
  const R = p.r;
  return paint(ico(R, 2), (x, y, z) => (Math.sin(x * 4.2 / R + Math.sin(z * 5 / R)) * Math.cos(y * 4 / R + x) > 0 ? '#ff8fab' : '#f4577f'), mat4(0, R * 0.75, 0)).applyMatrix4(mat4(p.x, p.y, p.z));
}

function starfish(course) {
  const S = course.star, parts = [];
  for (let k = 0; k < S.arms; k++) {
    const a = (k / S.arms) * Math.PI * 2, d = [Math.sin(a), Math.cos(a)], at = (r) => [d[0] * r, d[1] * r];
    parts.push(limb([0, 2, 4, 5.6, S.len].map((r, i) => [at(r)[0], [0.2, 0.05, -0.1, -0.2, -0.3][i], at(r)[1], [1.55, 1.3, 1.1, 0.85, 0.3][i]]), '#ffa36b', 8));
    for (let i = 1; i < 6; i++) parts.push(paint(ico(0.26), '#ffe0b3', mat4(at(i * 1.05)[0], 1.36 - i * 0.12, at(i * 1.05)[1])));
  }
  parts.push(paint(ico(1.7, 1), '#ffa36b', mat4(0, 0.2, 0, 0, 0, 0, 1, 0.9, 1)));
  for (const s of [-1, 1]) parts.push(paint(ico(0.4, 1), '#ffffff', mat4(s * 0.55, 1.65, -0.7)), paint(ico(0.2, 1), '#22223a', mat4(s * 0.55, 1.75, -1)));
  const m = solidMesh(parts, vcolMat({ emissive: '#ff6a2a', emissiveIntensity: 0.3 }));
  m.position.set(course.movers[0].x, course.movers[0].y, course.movers[0].z);
  return m;
}

function fishGeo(color, stripe) {
  return merge([
    paint(ico(0.6, 1), (x, y, z) => (Math.abs(z - 0.15) < 0.17 ? stripe : color), mat4(0, 0, 0, 0, 0, 0, 0.45, 0.85, 1.25)),
    paint(cone(0.5, 0.7, 4), color, mat4(0, 0, -0.95, Math.PI / 2, 0, 0, 0.25, 1, 1)),
    paint(cone(0.25, 0.5, 4), stripe, mat4(0, 0.55, -0.1, -0.5, 0, 0, 0.3, 1, 1)),
    paint(ico(0.1), '#1b1b2a', mat4(0.22, 0.12, 0.45)), paint(ico(0.1), '#1b1b2a', mat4(-0.22, 0.12, 0.45)),
  ]);
}

export default function build(course) {
  const group = new THREE.Group(), mat = vcolMat(), soft = vcolMat({ side: THREE.DoubleSide });
  // Walls: a low rock footing crusted with knobs of coral, with sponge-topped caps.
  const walls = course.decks.filter((d) => d.kind === 'bumperwall');
  group.add(drawDecks(course, 'bumperwall', paint(box(1.7, 1.8, 2.02), '#8a6fae', mat4(0, -0.1, 0)), mat));
  const knob = merge([paint(ico(1, 1), '#ffffff')]);
  CORALS.forEach((c, k) => {
    const own = walls.flatMap((d, i) => [0, 1, 2].filter((j) => (i * 3 + j) % CORALS.length === k).map((j) => ({ d, i: i * 3 + j, u: (j - 1) * 0.72 })));
    group.add(instances(own, knob, vcolMat({ color: c }), ({ d, i, u }) => {
      const s = 0.62 + vary(i) * 0.3;
      return { x: d.x + Math.sin(d.yaw) * d.hz * u, y: d.y + d.hy - 0.35 - Math.tan(d.pitch) * d.hz * u, z: d.z + Math.cos(d.yaw) * d.hz * u, q: deckQ(d), s: [s * 0.95, s * 1.05, s * 1.35] };
    }));
  });
  for (const [kind, make] of [['branchcoral', branchcoral], ['fancoral', fancoral], ['tubecoral', tubecoral]]) group.add(drawProps(course, kind, CORALS.map(make), soft));
  group.add(drawProps(course, 'kelp', [kelp(0), kelp(1), kelp(2)], soft), drawProps(course, 'clam', [clam()], soft));
  group.add(solidMesh(course.props.filter((p) => p.kind === 'braincoral').map(braincoral)));

  const star = starfish(course);
  group.add(star);

  // The current: pale streaks racing along the lane.
  const L = pathLen(course.current), streakGeo = new THREE.PlaneGeometry(0.34, 3.4).rotateX(-Math.PI / 2);
  const streakMat = new THREE.MeshBasicMaterial({ color: 0xe8fbff, transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const N = 46, streaks = new THREE.InstancedMesh(streakGeo, streakMat, N);
  streaks.frustumCulled = false;
  group.add(streaks);

  // Shafts of sunlight from the surface.
  const shafts = [];
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(cyl(1.5 + vary(i) * 2, 5 + vary(i, 1) * 4, 80, 8).toNonIndexed(), new THREE.MeshBasicMaterial({ color: 0xc9fff4, transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    m.position.set(-50 + vary(i, 2) * 110, 36, -10 + i * 15);
    m.rotation.set(0.12, 0, -0.22);
    shafts.push(m);
    group.add(m);
  }

  // Shoals circle over the reef; each fish keeps its place in its shoal.
  const shoals = [
    { c: [0, 11, 72], r: 26, n: 26, sp: 0.16, col: ['#ffb703', '#ffffff'] }, { c: [-34, 9, 40], r: 14, n: 18, sp: -0.24, col: ['#4cc9f0', '#1d3557'] },
    { c: [24, 14, 120], r: 22, n: 22, sp: 0.2, col: ['#ff6b6b', '#ffe8d6'] },
  ].map((s) => { const m = new THREE.InstancedMesh(fishGeo(...s.col), mat, s.n); m.frustumCulled = false; group.add(m); return { ...s, m }; });

  const manta = new THREE.Group();
  const body = solidMesh([
    paint(ico(1.6, 1), '#33527d', mat4(0, 0, 0, 0, 0, 0, 1.1, 0.45, 1.7)), paint(ico(1.4, 1), '#e8f1fa', mat4(0, -0.25, 0.1, 0, 0, 0, 1, 0.4, 1.6)),
    limb([[0, 0, -2.4, 0.2], [0, 0.1, -5, 0.1], [0, 0, -8, 0.04]], '#33527d', 5),
    paint(cone(0.3, 1.2, 5), '#33527d', mat4(0.8, 0, 2.9, Math.PI / 2)), paint(cone(0.3, 1.2, 5), '#33527d', mat4(-0.8, 0, 2.9, Math.PI / 2)),
  ]);
  const wings = [-1, 1].map((s) => {
    const w = new THREE.Group();
    w.add(solidMesh([paint(cone(2.3, 6.4, 4), '#3f6494', mat4(s * 3.4, 0, 0, 0, 0, -s * Math.PI / 2, 1, 1, 0.14).multiply(mat4(0, 0, 0, 0, Math.PI / 4)))]));
    w.children[0].geometry.scale(1, 0.35, 1);
    manta.add(w);
    return w;
  });
  manta.add(body);
  manta.scale.setScalar(1.7);
  group.add(manta);

  const bubbles = specks({ n: 320, box: [-60, 62, -8, 34, -20, 170], color: 0xdffaff, size: 0.36, speed: 2.4, sway: 0.7, opacity: 0.65 });
  group.add(bubbles.pts);

  const o = new THREE.Object3D(), axis = new THREE.Vector3(0, 1, 0);
  return {
    group,
    update(t, tick) {
      star.quaternion.setFromAxisAngle(axis, moverAngle(course.movers[0], tick ?? t * 60));
      for (let i = 0; i < N; i++) {
        const a = 15 + ((vary(i, 1) * (L - 23) + t * 12) % (L - 23)), p = pointAlong(course.current, a), q = pointAlong(course.current, a + 1);
        const tx = q.x - p.x, tz = q.z - p.z, off = (vary(i, 2) - 0.5) * 12;
        o.position.set(p.x + tz * off, 0, p.z - tx * off);
        o.position.y = course.heightAt(o.position.x, o.position.z) + 0.07;
        o.rotation.set(0, Math.atan2(tx, tz), 0);
        o.scale.setScalar(Math.min(1, (a - 15) / 6, (L - 8 - a) / 6));
        o.updateMatrix();
        streaks.setMatrixAt(i, o.matrix);
      }
      streaks.instanceMatrix.needsUpdate = true;
      o.scale.setScalar(1);
      for (const s of shoals) {
        for (let i = 0; i < s.n; i++) {
          const a = t * s.sp + vary(i, 3) * 1.5, r = s.r + (vary(i, 4) - 0.5) * 7;
          o.position.set(s.c[0] + Math.cos(a) * r, s.c[1] + (vary(i, 5) - 0.5) * 4 + Math.sin(t + i) * 0.3, s.c[2] + Math.sin(a) * r);
          o.rotation.set(0, Math.atan2(-Math.sin(a) * s.sp, Math.cos(a) * s.sp) + Math.sin(t * 7 + i) * 0.12, 0);
          o.updateMatrix();
          s.m.setMatrixAt(i, o.matrix);
        }
        s.m.instanceMatrix.needsUpdate = true;
      }
      const b = t * 0.09;
      manta.position.set(Math.cos(b) * 46, 21 + Math.sin(t * 0.4) * 2, 75 + Math.sin(b) * 62);
      manta.rotation.y = Math.atan2(-Math.sin(b) * 46, Math.cos(b) * 62);
      wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(t * 1.5) * 0.4; });
      shafts.forEach((m, i) => { m.material.opacity = 0.05 + 0.035 * Math.sin(t * 0.6 + i * 1.7); });
      bubbles.update(t);
    },
  };
}
