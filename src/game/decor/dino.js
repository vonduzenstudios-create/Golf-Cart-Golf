// Dinosaur Valley scenery: the longneck you drive over, the T. rex and its tail, the giant ribcage and skull, log
// walls, the twig nest and its eggs, and pterosaurs overhead. Colliders live in shared/courses/dino.js; this only draws.
import * as THREE from 'three';
import { cyl, cone, ico, box, vary, instances, drawDecks, drawProps, solidMesh, vcolMat, paint, merge, mat4, limb, loft, deckQ } from '../wild-kit.js';
import { moverAngle } from '../../../shared/sim.js';

const BONE = '#efe6cf', BONE2 = '#d9cdb0', HIDE = '#5fa8a0', HIDE2 = '#4a8f8a', REX = '#e57a50', REX2 = '#bd5236', BELLY = '#f0c98a';

function longneck(course) {
  const B = course.back, parts = [], rings = [];
  // Flanks bulge out past the drivable back and tuck in under the belly.
  for (let z = B.z0 - 1; z <= B.z1 + 1; z += 2) {
    const t = Math.max(0.05, B.topAt(z)), w = B.halfAt(z);
    const pt = (x, y) => [x, y, z];
    rings.push([pt(-w - 0.6, -0.4), pt(-w - 2.1, t * 0.3), pt(-w - 2.3, t * 0.6), pt(-w - 1.2, t * 0.92), pt(-w + 0.25, t + 0.02), pt(-w + 0.3, t - 0.8)]);
  }
  const flank = (x, y, z) => (Math.sin(z * 0.9) * Math.sin(y * 1.4 + z * 0.4) > 0.55 ? HIDE2 : y < 1.3 ? '#8ccabb' : HIDE);
  parts.push(loft(rings, flank), loft(rings.map((r) => r.map(([x, y, z]) => [-x, y, z])), flank));
  // Legs with toenails, standing where the foot colliders are.
  for (const p of course.props.filter((q) => q.kind === 'dinofoot')) {
    const s = Math.sign(p.x);
    parts.push(limb([[p.x - s * 2.6, 5, p.z, 2.4], [p.x - s * 0.6, 3, p.z, 2.1], [p.x, 1, p.z, 1.8], [p.x, -0.3, p.z, 2]], HIDE, 9));
    for (let i = -1; i <= 1; i++) parts.push(paint(ico(0.45, 1), BONE, mat4(p.x + i * 0.9, 0.2, p.z - 1.75, 0, 0, 0, 1, 1, 0.7)));
  }
  // The tail's tip curls round to one side, clear of the way on; the head lies in the grass at the far end.
  parts.push(limb([[-3.4, 0.7, 92, 1.1], [-6.5, 0.6, 89.5, 0.8], [-9.6, 0.5, 90, 0.55], [-12, 0.6, 92.5, 0.3], [-12.6, 0.9, 95, 0.1]], HIDE, 7));
  for (const s of [-1, 1]) {
    const x = s * 5.4, z = B.z1 - 3;
    parts.push(paint(ico(1.9, 1), HIDE, mat4(x, 0.9, z, 0, 0, 0, 0.85, 0.95, 1.5)));
    parts.push(paint(ico(0.85, 1), '#ffffff', mat4(x, 2.6, z - 0.4)), paint(ico(0.45, 1), '#22223a', mat4(x + s * 0.25, 2.8, z + 0.25)));
    parts.push(paint(ico(0.9, 1), HIDE2, mat4(x, 2.95, z - 0.7, 0, 0, 0, 1.05, 0.7, 1)));
    parts.push(paint(ico(0.3), HIDE2, mat4(s * 4.6, 1.5, z + 2.8)));
  }
  return solidMesh(parts);
}

function ribcage(course) {
  const R = course.ribs, parts = [];
  for (let i = 0; i < R.n; i++) for (const s of [-1, 1]) {
    const z = R.z0 + i * R.gap, w = R.hw;
    parts.push(limb([[s * (w - 0.5), -0.5, z, 0.3], [s * w, 2, z, 0.46], [s * (w + 0.1), 4.6, z, 0.52], [s * (w - 1.2), 7.4, z, 0.5], [s * 3.2, 9.2, z, 0.46], [0, 9.8, z, 0.5]], i % 2 ? BONE : BONE2, 7));
    if (s > 0) parts.push(paint(ico(1, 1), BONE, mat4(0, R.h + 0.1, z, 0, 0, 0, 1.1, 0.85, 1.25)), paint(cone(0.45, 1.7, 5), BONE2, mat4(0, R.h + 1.4, z, -0.35)));
  }
  // Neck bones reach on past the ribs to a skull resting on the bank.
  const z1 = R.z0 + (R.n - 1) * R.gap;
  const neck = [[2, 10, z1 + 3], [5, 10.2, z1 + 6], [8.6, 9.4, z1 + 8.6], [12, 7.8, z1 + 10.4], [15, 5.8, z1 + 11.4]];
  neck.forEach(([x, y, z]) => parts.push(paint(ico(0.95, 1), BONE2, mat4(x, y, z)), paint(cone(0.35, 1.3, 5), BONE, mat4(x, y + 1.2, z))));
  const skull = [
    paint(ico(2.4, 1), BONE, mat4(0, 2.4, 0, 0, 0, 0, 1, 0.95, 1.1)), paint(box(2.9, 1.7, 4.4), BONE, mat4(0, 2, 3)), paint(box(2.5, 0.8, 4.4), BONE2, mat4(0, 0.1, 2.6, 0.16)),
    paint(ico(0.75), '#2a2430', mat4(-1.75, 3, 1.1)), paint(ico(0.75), '#2a2430', mat4(1.75, 3, 1.1)),
    paint(ico(0.3), '#2a2430', mat4(-0.7, 2.7, 5.1)), paint(ico(0.3), '#2a2430', mat4(0.7, 2.7, 5.1)),
  ];
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) skull.push(paint(cone(0.26, 1, 4), '#fffaf0', mat4(s * 1.25, 0.9, 1.6 + i * 0.8, Math.PI)));
  parts.push(merge(skull).applyMatrix4(mat4(17.5, course.heightAt(17.5, z1 + 12) + 0.4, z1 + 12, 0, -2.4, 0, 1.35)));
  return solidMesh(parts);
}

// Facing away from the trail (towards -x in its own frame), so its tail reaches across the lane.
function rexBody(course) {
  const parts = [], hip = 3.4;
  const skin = (x, y, z) => (y < 4.6 && Math.abs(z) < 1.4 ? BELLY : Math.sin(x * 1.7) > 0.62 ? REX2 : REX);
  parts.push(limb([[0.8, hip, 0, 1.3], [-1.5, 5.2, 0, 2.5], [-4.5, 7, 0, 3], [-7.5, 9.2, 0, 2.6], [-9.2, 11.6, 0, 1.9], [-10.2, 13.4, 0, 1.7]], skin, 10));
  for (const s of [-1, 1]) {
    parts.push(limb([[-2.5, 5.6, s * 2, 2], [-3.6, 3.4, s * 2.8, 1.35], [-2.2, 1.6, s * 2.9, 0.8], [-2.8, 0.3, s * 2.9, 0.75]], REX, 8));
    parts.push(paint(box(3.2, 0.8, 2), REX2, mat4(-3.8, 0.3, s * 2.9)));
    for (let i = -1; i <= 1; i++) parts.push(paint(cone(0.28, 0.9, 5), BONE, mat4(-5.7, 0.3, s * 2.9 + i * 0.65, 0, 0, Math.PI / 2)));
    parts.push(limb([[-8.2, 9, s * 1.9, 0.5], [-9.6, 8, s * 2.2, 0.36], [-10.4, 8.4, s * 2, 0.24]], REX, 6)); // silly little arms
  }
  return solidMesh(parts);
}
function rexHead() {
  const parts = [
    paint(box(5.6, 2.4, 3.2), REX, mat4(-2.4, 1.3, 0)), paint(ico(2.1, 1), REX, mat4(0.2, 1.3, 0)),
    paint(box(4.8, 0.3, 2.9), '#8c2f3a', mat4(-2.5, 0.05, 0)),
  ];
  for (const s of [-1, 1]) {
    parts.push(paint(ico(0.6, 1), '#fff6c8', mat4(-0.9, 2.5, s * 1.35)), paint(ico(0.28), '#22222a', mat4(-1.35, 2.55, s * 1.55)), paint(box(1.5, 0.4, 0.9), REX2, mat4(-1, 3.05, s * 1.35, 0, 0, 0.25)));
    parts.push(paint(ico(0.2), '#5a2018', mat4(-5.1, 2.1, s * 0.7)));
    for (let i = 0; i < 6; i++) parts.push(paint(cone(0.24, 0.8, 4), '#fffaf0', mat4(-0.8 - i * 0.8, -0.2, s * 1.4, Math.PI)));
  }
  const jaw = solidMesh([paint(box(4.8, 0.8, 2.7), REX2, mat4(-2.4, -0.4, 0)), paint(box(4.2, 0.2, 1.6), '#ff8fa0', mat4(-2.3, 0.08, 0))]);
  const head = new THREE.Group();
  jaw.position.set(0.2, -0.3, 0);
  head.add(solidMesh(parts), jaw);
  return { head, jaw };
}
function rexTail(L) {
  const parts = [limb([[-1, 0, 0, 1.5], [L * 0.25, 0, 0, 1.3], [L * 0.55, 0, 0, 1.05], [L * 0.85, 0, 0, 0.8], [L + 0.2, 0.1, 0, 0.35]], (x) => (Math.sin(x * 1.9) > 0.45 ? REX2 : REX), 9)];
  for (let i = 0; i < 9; i++) parts.push(paint(cone(0.4 - i * 0.02, 0.9, 4), BONE2, mat4(1 + i * L * 0.1, 1.55 - i * 0.09, 0)));
  return solidMesh(parts);
}

function fern(v) {
  const parts = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + v, c = i % 2 ? '#4fae4a' : '#3a9448';
    for (let k = 0; k < 3; k++) {
      const r = 0.5 + k * 0.75, y = 0.7 + k * 0.45 - k * k * 0.18;
      parts.push(paint(cone(0.36 - k * 0.07, 1, 3), c, mat4(Math.cos(a) * r, y, Math.sin(a) * r, 0, -a, -1.1 - k * 0.32, 1, 1, 0.5)));
    }
  }
  return merge(parts);
}
function egg(p) {
  const spots = ['#7cc6a4', '#f2a65a', '#b78bd9'][p.v % 3];
  return paint(ico(p.r, 2), (x, y, z) => (Math.sin(x * 2.6 + p.v) * Math.sin(y * 2.4) * Math.cos(z * 2.8) > 0.28 ? spots : '#fbf3df'), mat4(0, p.r * 0.95, 0, 0, 0, 0, 0.95, 1.2, 0.95)).applyMatrix4(mat4(p.x, p.y, p.z));
}
function pterosaur() {
  const g = new THREE.Group(), body = solidMesh([
    paint(ico(0.6, 1), '#a0623f', mat4(0, 0, 0, 0, 0, 0, 0.8, 0.7, 2)), paint(cone(0.35, 2.2, 5), '#f2c14e', mat4(0, 0.35, 2.2, Math.PI / 2)), paint(cone(0.28, 1.5, 4), '#d8543a', mat4(0, 0.75, 0.7, -1)),
  ]);
  const wings = [-1, 1].map((s) => {
    const w = new THREE.Group(), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.8, s * 5, 0, 0.2, 0, 0, -1, s * 5, 0, 0.2, s * 2.4, 0, -0.9, 0, 0, -1], 3));
    geo.computeVertexNormals();
    w.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xc98358, side: THREE.DoubleSide })));
    g.add(w);
    return w;
  });
  g.add(body);
  return { g, wings };
}

export default function build(course) {
  const group = new THREE.Group(), mat = vcolMat();
  // Log walls; round the nest they give way to a tangle of twigs.
  const H = course.hole, walls = course.decks.filter((d) => d.kind === 'bumperwall'), nest = (d) => Math.hypot(d.x - H.x, d.z - H.z) < 18.5;
  const log = merge([
    paint(cyl(1, 1, 2, 7), '#8a5f3a', mat4(0, -0.52, 0, Math.PI / 2, 0, 0, 1, 1.02, 0.5)), paint(cyl(1, 1, 2, 7), '#9c6f45', mat4(0, 0.45, 0, Math.PI / 2, 0, 0, 0.95, 1.02, 0.5)),
    paint(cyl(0.7, 0.7, 2.04, 7), '#d9b27a', mat4(0, 0.45, 0, Math.PI / 2, 0, 0, 0.9, 1.0, 0.45)),
  ]);
  const place = (d) => ({ x: d.x, y: d.y, z: d.z, q: deckQ(d), s: [d.hx * 1.25, d.hy, d.hz] });
  group.add(instances(walls.filter((d) => !nest(d)), log, mat, place));
  const twig = [];
  for (let i = 0; i < 13; i++) twig.push(paint(cyl(0.14, 0.18, 3.4, 5), ['#8a6238', '#a97c48', '#6f4d2c', '#c49a5e'][i % 4], mat4((vary(i) - 0.5) * 1.1, -0.9 + i * 0.155, (vary(i, 2) - 0.5) * 0.6, Math.PI / 2 + (vary(i, 3) - 0.5) * 0.7, 0, (vary(i, 4) - 0.5) * 0.8)));
  group.add(instances(walls.filter(nest), merge(twig), mat, (d, i) => ({ ...place(d), s: [1.1, d.hy, d.hz * (0.9 + vary(i) * 0.25)] })));

  group.add(longneck(course), ribcage(course));
  // Back plates along the longneck, over the scale colliders.
  group.add(drawDecks(course, 'scale', merge([paint(box(2, 1.6, 2), HIDE2, mat4(0, -0.2, 0)), paint(cone(1.1, 1.3, 4), '#f2a65a', mat4(0, 1.0, 0, 0, Math.PI / 4, 0, 1.2, 1, 1.2))]), mat));
  group.add(solidMesh(course.props.filter((p) => p.kind === 'egg').map(egg)));
  group.add(drawProps(course, 'fern', [fern(0), fern(0.5)], vcolMat({ side: THREE.DoubleSide }), { shadow: false }));

  const R = course.rex, rex = new THREE.Group(), y0 = course.heightAt(R.x - 3, R.z);
  rex.position.set(R.x, 0, R.z);
  const bodyMesh = rexBody(course), { head, jaw } = rexHead();
  head.position.set(-10.4, 13.6, 0);
  rex.add(bodyMesh, head);
  // Stand its feet on the ground without moving the tail off its collider.
  bodyMesh.scale.y = (3.4 - Math.min(2, y0)) / 3.4;
  bodyMesh.position.y = Math.min(2, y0);
  const tail = rexTail(R.tail), mv = course.movers[0];
  tail.position.set(mv.x, mv.y, mv.z);
  group.add(rex, tail);
  const headY = bodyMesh.position.y + 13.6 * bodyMesh.scale.y;

  const flyers = [[40, 34, 0.12, 0], [58, 42, -0.09, 2], [30, 29, 0.15, 4]].map(([r, y, w, ph]) => { const p = pterosaur(); p.g.scale.setScalar(1.6); group.add(p.g); return { ...p, r, y, w, ph }; });
  const axis = new THREE.Vector3(0, 1, 0);
  return {
    group,
    update(t, tick) {
      const a = moverAngle(mv, tick ?? t * 60);
      tail.quaternion.setFromAxisAngle(axis, a);
      bodyMesh.rotation.y = a * 0.08;
      head.position.y = headY + Math.sin(t * 1.3) * 0.25;
      head.rotation.y = Math.sin(t * 0.5) * 0.5;
      jaw.rotation.z = 0.12 + Math.max(0, Math.sin(t * 0.7)) ** 6 * 0.45;
      for (const f of flyers) {
        const b = t * f.w + f.ph;
        f.g.position.set(Math.cos(b) * f.r, f.y + Math.sin(t * 0.5 + f.ph) * 3, 100 + Math.sin(b) * f.r * 1.5);
        f.g.rotation.y = Math.atan2(-Math.sin(b) * f.w * f.r, Math.cos(b) * f.w * f.r * 1.5);
        f.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(t * 3.2 + f.ph) * 0.45; });
      }
    },
  };
}
