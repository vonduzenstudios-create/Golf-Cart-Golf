// Water Park scenery: slide rims and running water, mushroom fountains, the inflatable crocodile and duck, and the beach.
// Colliders live in shared/courses/waterpark.js; this only draws.
import * as THREE from 'three';
import { pointAlong } from '../../../shared/math.js';
import { box, cyl, cone, ball, solid, follow, sign, paint, mat4 } from '../fun-kit.js';

const COLORS = { speed: ['#ff4f6d', '#ffe45c'], twister: ['#7d4cff', '#7be36b'] };

const frameAt = (s, d) => {
  const p = pointAlong(s.pts, d), a = pointAlong(s.pts, Math.max(0, d - 1)), b = pointAlong(s.pts, Math.min(s.len, d + 1));
  const l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  return { x: p.x, z: p.z, tx: (b.x - a.x) / l, tz: (b.z - a.z) / l };
};

/** Fat coloured tubes down both edges of a slide. */
function rims(course, s) {
  const parts = [];
  for (const side of [-1, 1]) {
    let prev = null, i = 0;
    for (let d = 2; d <= s.len - 1; d += 2.2, i++) {
      const f = frameAt(s, d), x = f.x + f.tz * side * s.hw, z = f.z - f.tx * side * s.hw;
      const p = new THREE.Vector3(x, course.heightAt(x, z) + 0.15, z);
      if (prev) {
        const len = prev.distanceTo(p), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.clone().sub(prev).normalize());
        parts.push(paint(cyl(0.5, 0.5, len + 0.3, 7), COLORS[s.id][Math.floor(i / 3) % 2], new THREE.Matrix4().compose(prev.clone().add(p).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1))));
      }
      prev = p;
    }
  }
  return parts;
}

function croc() {
  const G = '#3fbf5a', p = [];
  p.push(paint(ball(1.5, 12), G, mat4(-0.3, 0, 0, 0, 0, 0, 1.9, 0.8, 1)));
  p.push(paint(cone(1, 3, 8), G, mat4(-3.4, 0.2, 0, 0, 0, Math.PI / 2 - 0.15)));
  p.push(paint(box(2.4, 0.6, 1.7), G, mat4(3, 0.35, 0)), paint(box(2.4, 0.3, 1.7), '#ff8a9a', mat4(3, 0, 0)), paint(box(2.4, 0.4, 1.7), G, mat4(3, -0.35, 0)));
  for (let i = 0; i < 4; i++) for (const z of [-0.75, 0.75]) p.push(paint(cone(0.16, 0.4, 4), '#ffffff', mat4(2.2 + i * 0.55, 0.08, z, Math.PI)));
  for (const z of [-0.6, 0.6]) p.push(paint(ball(0.5, 8), '#ffffff', mat4(1.7, 1.1, z)), paint(ball(0.24, 6), '#22222c', mat4(2.05, 1.2, z)));
  for (let i = 0; i < 5; i++) p.push(paint(cone(0.4, 0.8, 4), '#ffe45c', mat4(0.9 - i * 0.8, 1.35 - Math.abs(i - 1.5) * 0.12, 0)));
  for (const x of [-1.6, 1]) for (const z of [-1.3, 1.3]) p.push(paint(ball(0.6, 7), '#2f9e48', mat4(x, -0.5, z)));
  return solid(p, { outline: 0.05 });
}
function rubberDuck() {
  const Y = '#ffd23f', p = [paint(ball(1.8, 14), Y, mat4(-0.2, 0, 0, 0, 0, 0, 1.15, 0.75, 0.95)), paint(ball(1.1, 12), Y, mat4(0.9, 1.7, 0)), paint(cone(0.7, 1.2, 7), Y, mat4(-2.1, 0.7, 0, 0, 0, 0.8))];
  p.push(paint(box(0.9, 0.25, 0.9), '#ff8a2a', mat4(2.1, 1.55, 0)));
  for (const z of [-0.6, 0.6]) p.push(paint(ball(0.2, 6), '#22222c', mat4(1.65, 2.1, z)));
  for (const z of [-1.6, 1.6]) p.push(paint(ball(0.8, 8), '#ffbf2a', mat4(-0.4, 0.3, z, 0, 0, 0, 1.3, 0.7, 0.4)));
  return solid(p, { outline: 0.05 });
}

export default function build(course) {
  const group = new THREE.Group(), y = course.heightAt, P = course.pool;
  group.add(solid(course.slides.flatMap((s) => rims(course, s)), { outline: 0.04 }));

  // Running water: white streaks that race down each slide.
  const streaks = [];
  for (const s of course.slides) for (let i = 0; i < 34; i++) streaks.push({ s, off: ((i * 0.618) % 1) * s.len, side: (((i * 0.37) % 1) - 0.5) * 5.2, v: s.id === 'speed' ? 30 : 17 });
  const water = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.05, 2.4), new THREE.MeshBasicMaterial({ color: '#e9fbff' }), streaks.length);
  water.frustumCulled = false;
  group.add(water);

  // Fountains, with rings of falling drops.
  const parts = [], drops = [];
  const caps = ['#ff4f6d', '#ffd23f', '#7d4cff'];
  const mush = course.posts.filter((p) => p.kind === 'mushroom');
  mush.forEach((p, i) => {
    const top = p.y + p.h;
    parts.push(paint(cyl(p.r * 0.8, p.r, p.h, 10), '#ffffff', mat4(p.x, p.y + p.h / 2, p.z)));
    parts.push(paint(new THREE.SphereGeometry(4, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), caps[i % 3], mat4(p.x, top - 0.4, p.z, 0, 0, 0, 1, 0.55, 1)));
    parts.push(paint(cyl(4, 3.6, 0.35, 16), '#ffffff', mat4(p.x, top - 0.5, p.z)));
    for (let k = 0; k < 6; k++) { const a = k * 1.05; parts.push(paint(ball(0.65, 7), '#ffffff', mat4(p.x + Math.cos(a) * 2.5, top + 1.1, p.z + Math.sin(a) * 2.5, 0, 0, 0, 1, 0.5, 1))); }
    for (let k = 0; k < 36; k++) drops.push({ x: p.x + Math.cos((k / 36) * Math.PI * 2) * 4.1, z: p.z + Math.sin((k / 36) * Math.PI * 2) * 4.1, top: top - 0.5, off: (k * 0.618) % 1 });
  });

  // Parasols, sun loungers and beach balls on the sand and round the pool.
  const at = (x, z) => y(x, z);
  const shades = ['#ff4f6d', '#ffd23f', '#29b6e8', '#7be36b'];
  [[-26, 146], [-32, 138], [26, 148], [-24, 160], [25, 166], [-39, 104], [-39, 122]].forEach(([x, z], i) => {
    const h = at(x, z);
    parts.push(paint(cyl(0.12, 0.12, 5, 6), '#ffffff', mat4(x, h + 2.5, z)));
    for (let k = 0; k < 8; k++) parts.push(paint(new THREE.ConeGeometry(3, 1.3, 1, 1, false, (k * Math.PI) / 4, Math.PI / 4), k % 2 ? '#ffffff' : shades[i % 4], mat4(x, h + 5.2, z)));
    parts.push(paint(box(1.3, 0.3, 3.2), shades[(i + 1) % 4], mat4(x + 2.2, h + 0.7, z)), paint(box(1.3, 0.3, 1.8), shades[(i + 1) % 4], mat4(x + 2.2, h + 1.3, z - 2.1, 0.8)));
  });
  [[-20, 151, 1], [22, 156, 0.8], [30, 140, 1.1]].forEach(([x, z, r]) => parts.push(paint(ball(r, 12), (px, py, pz) => ['#ffffff', '#ff4f6d', '#ffffff', '#29b6e8', '#ffffff', '#ffd23f'][Math.floor(((Math.atan2(pz - z, px - x) + Math.PI) / (Math.PI * 2)) * 6) % 6], mat4(x, at(x, z) + r, z))));

  // The start gate, with a sign over each slide.
  const deckY = y(0, 0);
  for (const x of [-16, 0, 17]) parts.push(paint(cyl(0.45, 0.45, 11, 8), '#ffffff', mat4(x, deckY + 5.5, 8)));
  parts.push(paint(box(34, 0.7, 0.9), '#29b6e8', mat4(0.5, deckY + 11, 8)));
  for (const [text, x, id] of [['SPEED SLIDE', 8.5, 'speed'], ['TWISTER', -8, 'twister']]) {
    const s = sign(text, 13, 2.6, { bg: COLORS[id][0], fg: '#ffffff', font: 'italic 900 140px sans-serif' });
    s.position.set(x, deckY + 9.2, 7.6); s.rotation.y = Math.PI;
    group.add(s);
  }
  group.add(solid(parts, { outline: 0.04 }));

  const fall = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.9, 0.14), new THREE.MeshBasicMaterial({ color: '#d8f6ff' }), drops.length);
  fall.frustumCulled = false;
  group.add(fall);

  const floats = course.movers.map((m) => follow(m, m.kind === 'croc' ? croc() : rubberDuck()));
  for (const f of floats) group.add(f.object);

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), one = new THREE.Vector3(1, 1, 1), pos = new THREE.Vector3();
  return {
    group,
    update(time, tick = time * 60) {
      for (const f of floats) {
        f.update(tick);
        f.object.position.y += Math.sin(time * 1.6 + f.mover.z) * 0.12 - 0.3;
        f.object.rotation.z = Math.sin(time * 1.3 + f.mover.z) * 0.05;
      }
      streaks.forEach((k, i) => {
        const d = (k.off + time * k.v) % k.s.len, f = frameAt(k.s, d);
        const x = f.x + f.tz * k.side, z = f.z - f.tx * k.side, h = y(x, z), h2 = y(x + f.tx, z + f.tz);
        e.set(-Math.atan2(h2 - h, 1), Math.atan2(f.tx, f.tz), 0);
        water.setMatrixAt(i, m4.compose(pos.set(x, Math.max(h, P.level) + 0.1, z), q.setFromEuler(e), one));
      });
      water.instanceMatrix.needsUpdate = true;
      drops.forEach((d, i) => {
        const t = (d.off + time * 1.1) % 1;
        fall.setMatrixAt(i, m4.makeTranslation(d.x, d.top - (d.top - P.level) * t * t, d.z));
      });
      fall.instanceMatrix.needsUpdate = true;
    },
  };
}
