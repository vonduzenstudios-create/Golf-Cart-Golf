// Rooftop City scenery: lit tower blocks under every roof and all round, streets with traffic far below, the roof fan,
// the crane and its wrecking ball, and a helicopter. Colliders live in shared/courses/rooftops.js; this only draws.
import * as THREE from 'three';
import { vcolMat, paint, merge, mat4, addOutline, toonGradient } from '../toon.js';
import { ofKind, instanced, box, cyl, ball, solid, poseMover, hash, glow } from '../decor-kit.js';

const STREET = -58, STEEL = '#8a90a2', DARK = '#2b2d42', YEL = '#ffc531';

function windowTexture() {
  const c = document.createElement('canvas'), n = 8, s = 32;
  c.width = c.height = n * s;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const h = hash(i, j + 3);
    x.fillStyle = h > 0.45 ? ['#ffd98a', '#ffe9b8', '#ffc06a', '#a8e6ff'][Math.floor(hash(i, j + 40) * 4)] : '#252a48';
    x.fillRect(i * s + 7, j * s + 6, 18, 20);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
/** A tower's four walls, with uvs in metres so windows are the same size on every building. */
function towerWalls(w, d, y0, y1, x, z, color, round = 0) {
  const geo = round ? new THREE.CylinderGeometry(round, round, y1 - y0, 24, 1, true) : new THREE.BoxGeometry(w, y1 - y0, d);
  const g = geo.toNonIndexed(), p = g.attributes.position, nrm = g.attributes.normal, uv = g.attributes.uv, TILE = 28;
  const col = new Float32Array(p.count * 3), c = new THREE.Color(color);
  for (let i = 0; i < p.count; i++) {
    const u = round ? uv.getX(i) * 4 : (Math.abs(nrm.getX(i)) > 0.5 ? p.getZ(i) + d / 2 : p.getX(i) + w / 2) / TILE;
    if (Math.abs(nrm.getY(i)) > 0.5) uv.setXY(i, 0, 0); else uv.setXY(i, u, (p.getY(i) - (y1 - y0) / 2) / TILE);
    c.toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.translate(x, (y0 + y1) / 2, z);
  return g;
}

function helicopter() {
  const g = new THREE.Group();
  const body = solid([ball(0, 0, 0, 2.2, '#ff5a4f', 2), box(0, 0.3, -4.2, 0.8, 0.9, 5.6, '#ff5a4f'), box(0, 1.2, -6.8, 0.3, 2.4, 1.3, '#ffffff'), ball(0, 0.2, 1.1, 1.6, '#9fe8ff', 2), cyl(0, 2.4, 0, 0.2, 0.3, 1.2, DARK, 8),
    ...[-1, 1].flatMap((s) => [box(s * 1.4, -2.5, 0, 0.25, 0.25, 5, DARK), box(s * 1.2, -1.9, 1, 0.2, 1.2, 0.2, DARK), box(s * 1.2, -1.9, -1, 0.2, 1.2, 0.2, DARK)])]);
  addOutline(body, 0.05);
  const rotor = solid([box(0, 0, 0, 12, 0.12, 0.6, DARK), box(0, 0, 0, 0.6, 0.12, 12, DARK)]); rotor.position.y = 3;
  const tail = solid([box(0, 0, 0, 0.1, 2.6, 0.3, DARK)]); tail.position.set(0.4, 1.4, -6.9);
  g.add(body, rotor, tail);
  g.userData = { rotor, tail };
  return g;
}

export default function build(course, theme) {
  const group = new THREE.Group(), mat = vcolMat();
  const tex = windowTexture();
  const towers = [], parts = [];
  const cols = ['#5a4f86', '#6b5a92', '#4a5488', '#7a5a86', '#545c94'];
  course.roofs.forEach((r, i) => towers.push(towerWalls(r.x1 - r.x0 - 0.5, r.z1 - r.z0 - 0.5, STREET, r.y - 0.5, (r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, cols[i])));
  const H = course.helipad;
  towers.push(towerWalls(0, 0, STREET, H.y - 1, H.x, H.z, '#4a6a94', H.r - 0.4));
  // The rest of the city, on a street grid, kept clear of the course.
  const clear = (x, z, w, d) => !course.roofs.some((r) => x + w / 2 > r.x0 - 9 && x - w / 2 < r.x1 + 9 && z + d / 2 > r.z0 - 9 && z - d / 2 < r.z1 + 9) && Math.hypot(Math.max(0, Math.abs(x - H.x) - w / 2), Math.max(0, Math.abs(z - H.z) - d / 2)) > H.r + 9;
  let n = 0;
  for (let gx = -9; gx <= 8; gx++) for (let gz = -7; gz <= 9; gz++) {
    const x = -33 + gx * 44, z = 72 + gz * 44, w = 24 + hash(gx, gz) * 9, d = 24 + hash(gx, gz + 50) * 9;
    if (!clear(x, z, w, d)) continue;
    const far = Math.hypot(x + 33, z - 70), h = 26 + hash(gx, gz + 90) * 40 + Math.min(70, far * 0.22) * hash(gx, gz + 70);
    const top = STREET + h + (far > 130 ? 14 : 0), col = cols[n++ % cols.length];
    towers.push(towerWalls(w, d, STREET, top, x, z, col));
    parts.push(box(x, top + 0.5, z, w + 0.8, 1, d + 0.8, '#8c7a9e'));
    if (hash(gx, gz + 12) > 0.5) parts.push(box(x + w * 0.2, top + 2.4, z, 6, 3, 5, STEEL)); else if (far > 120) parts.push(cyl(x, top + 8, z, 0.2, 0.5, 15, DARK, 5), ball(x, top + 15.6, z, 0.8, '#ff4b3e'));
  }
  const city = new THREE.Mesh(merge(towers), new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient(), emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: theme.night ? 1.0 : 0.75 }));
  city.receiveShadow = true;
  group.add(city);
  parts.push(box(-33, STREET - 0.5, 80, 1400, 1, 1400, '#3b3552'));

  // Parapets, handrails, bank boards.
  group.add(instanced(ofKind(course, 'parapet'), merge([paint(new THREE.BoxGeometry(2, 1.8, 2), '#b86a5e', mat4(0, -0.1, 0)), paint(new THREE.BoxGeometry(2.4, 0.28, 2.02), '#f4dcc8', mat4(0, 0.88, 0))]), mat));
  group.add(instanced(ofKind(course, 'handrail'), merge([paint(new THREE.BoxGeometry(2, 0.25, 2), YEL, mat4(0, 0.85, 0)), paint(new THREE.BoxGeometry(1.4, 0.2, 2), YEL, mat4(0, 0.1, 0)), ...[-0.96, 0, 0.96].map((z) => paint(new THREE.BoxGeometry(1.4, 2, 0.05), STEEL, mat4(0, 0, z)))]), mat));
  for (const d of ofKind(course, 'bank')) {
    const k = Math.round(d.hz);
    for (let i = 0; i < k; i++) parts.push(box(0, 0, -d.hz + ((i + 0.5) * 2 * d.hz) / k, d.hx * 2.2, d.hy * 2.1, (2 * d.hz) / k, i % 2 ? '#fff4d8' : '#3f6fd0').applyMatrix4(mat4(d.x, d.y, d.z, 0, d.yaw)));
  }
  // Scaffolding under the bridges.
  for (const b of course.bridges) {
    const alongZ = b.axis === 'z', L = b.b - b.a, w = alongZ ? b.x1 - b.x0 : b.z1 - b.z0, len = Math.hypot(L, b.y1 - b.y0), y = (b.y0 + b.y1) / 2, slope = Math.atan2(b.y1 - b.y0, Math.abs(L));
    const m = alongZ ? mat4((b.x0 + b.x1) / 2, y - 0.6, (b.a + b.b) / 2, -slope) : mat4((b.a + b.b) / 2, y - 0.6, (b.z0 + b.z1) / 2, 0, 0, -slope);
    parts.push((alongZ ? box(0, 0, 0, w, 0.7, len, '#a8743c') : box(0, 0, 0, len, 0.7, w, '#a8743c')).applyMatrix4(m));
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const g = alongZ ? box(s * (w / 2 - 0.3), -1.4, (i - 2) * (len / 4.4), 0.25, 3, 0.25, YEL, 0, i % 2 ? 0.8 : -0.8) : box((i - 2) * (len / 4.4), -1.4, s * (w / 2 - 0.3), 0.25, 3, 0.25, YEL, 0, 0, i % 2 ? 0.8 : -0.8); parts.push(g.applyMatrix4(m)); }
  }
  // Air conditioners and the water tower.
  const fans = [];
  const blades = () => solid([box(0, 0, 0, 2.2, 0.08, 0.4, DARK), box(0, 0, 0, 0.4, 0.08, 2.2, DARK)], { shadow: false });
  for (const a of course.acs) {
    const at = mat4(a.x, a.y, a.z, 0, a.yaw);
    parts.push(box(0, 1.3, 0, 3.4, 2.6, 2.8, '#c9ced9').applyMatrix4(at), cyl(0, 2.7, 0, 1.25, 1.25, 0.3, '#6a7084', 16).applyMatrix4(at));
    for (let i = 0; i < 4; i++) parts.push(box(0, 0.6 + i * 0.5, 1.42, 2.6, 0.2, 0.1, '#6a7084').applyMatrix4(at));
    const f = blades(); f.position.set(a.x, a.y + 2.92, a.z); group.add(f); fans.push(f);
  }
  const T = course.waterTower;
  parts.push(cyl(T.x, T.y + 6.8, T.z, 3.4, 3.4, 6, (x, y, z) => (Math.floor(Math.atan2(z - T.z, x - T.x) * 5) % 2 ? '#a8683c' : '#965a32'), 18), paint(new THREE.ConeGeometry(4, 3, 18), '#d4463a', mat4(T.x, T.y + 11.3, T.z)), cyl(T.x, T.y + 1.9, T.z, 2.5, 2.7, 3.8, '#6a7084', 8));
  // Helipad: a painted ring and H.
  const paintMat = new THREE.MeshBasicMaterial({ color: '#fff4d8', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mark = (geo, x, z) => { const m = new THREE.Mesh(geo.rotateX(-Math.PI / 2), paintMat); m.position.set(x, H.y + 0.06, z); group.add(m); };
  mark(new THREE.RingGeometry(16.6, 17.6, 48), H.x, H.z);
  // The H lies on the flat part short of the cup's funnel.
  for (const s of [-1, 1]) mark(new THREE.PlaneGeometry(1.2, 7), H.x + s * 2.6, H.z - 9.6);
  mark(new THREE.PlaneGeometry(4.2, 1.2), H.x, H.z - 9.6);
  const lights = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; const l = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 0), new THREE.MeshBasicMaterial({ color: '#ff4b3e' })); l.position.set(H.x + Math.cos(a) * 18.6, H.y + 0.4, H.z + Math.sin(a) * 18.6); group.add(l); lights.push(l); }

  // The roof fan (a jump pad): a caged turbine with streaks of air above it.
  const fanPads = course.pads.map((p) => {
    const g = new THREE.Group(); g.position.set(p.x, p.y, p.z);
    const turbine = solid(Array.from({ length: 6 }, (_, i) => box(0, 0, 0, p.r * 1.8, 0.06, 0.9, i % 2 ? '#ffffff' : '#ff8a3c', (i / 6) * Math.PI)), { shadow: false }); turbine.position.y = 0.12;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(p.r, 32), new THREE.MeshBasicMaterial({ color: '#20243c', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.05;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(p.r, 0.22, 8, 40), new THREE.MeshToonMaterial({ color: YEL })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.12;
    const wind = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 4), glow('#ffffff', 0.5), 22); wind.frustumCulled = false;
    const arrow = new THREE.Mesh(merge([paint(new THREE.ConeGeometry(1.1, 1.8, 4), '#ffffff', mat4(0, 0, 2, Math.PI / 2)), paint(new THREE.BoxGeometry(0.7, 0.3, 2.4), '#ffffff')]), new THREE.MeshBasicMaterial({ color: YEL }));
    arrow.rotation.y = Math.atan2(p.to.x - p.x, p.to.z - p.z);
    g.add(disc, turbine, rim, wind, arrow); group.add(g);
    return { turbine, wind, arrow, p };
  });

  // The crane: a lattice mast from the street, its jib over the gap.
  const C = course.crane, mx = -28, y1 = C.y + 1.4;
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) parts.push(box(mx + dx, (STREET + y1 + 6) / 2, C.z + 9 + dz, 0.35, y1 + 6 - STREET, 0.35, YEL));
  for (let y = STREET; y < y1 + 4; y += 3) parts.push(box(mx, y + 1.5, C.z + 8, 0.25, 3.6, 0.25, YEL, 0, 0, (y / 3) % 2 ? 0.6 : -0.6), box(mx - 1, y, C.z + 9, 0.25, 0.25, 2, YEL));
  const jl = 52, ang = Math.atan2(9, mx - C.x), jib = mat4(mx, y1 + 0.9, C.z + 9, 0, -ang);
  for (const dz of [-0.8, 0.8]) parts.push(box(-jl / 2 + 10, 0, dz, jl, 0.35, 0.35, YEL).applyMatrix4(jib));
  parts.push(box(-jl / 2 + 10, 1.8, 0, jl, 0.35, 0.35, YEL).applyMatrix4(jib), box(9, -1, 0, 4, 3.4, 3, STEEL).applyMatrix4(jib), box(0, -1.8, 0, 3, 3, 3, '#ff8a3c').applyMatrix4(jib));
  for (let i = 0; i < 20; i++) parts.push(box(-jl + 12 + i * 2.5, 0.9, 0, 0.2, 2.3, 0.2, YEL, 0, 0, i % 2 ? 0.7 : -0.7).applyMatrix4(jib));

  // A neon billboard on the building behind the second roof.
  const sign = document.createElement('canvas'); sign.width = 512; sign.height = 160;
  const sx = sign.getContext('2d'); sx.fillStyle = '#1b1740'; sx.fillRect(0, 0, 512, 160); sx.font = '900 104px "Trebuchet MS", sans-serif'; sx.textAlign = 'center'; sx.textBaseline = 'middle'; sx.lineWidth = 8; sx.strokeStyle = '#ff3d8b'; sx.strokeText('GOLF CITY', 256, 84, 480); sx.fillStyle = '#fff6c8'; sx.fillText('GOLF CITY', 256, 84, 480);
  const st = new THREE.CanvasTexture(sign); st.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(26, 8.2), new THREE.MeshBasicMaterial({ map: st })); board.position.set(-10, 8.4, 103.4); board.rotation.y = Math.PI; group.add(board);
  parts.push(box(-10, 8.4, 104, 27, 9.2, 0.8, DARK), box(-19, -8, 104.4, 0.8, 26, 0.8, STEEL), box(-1, -8, 104.4, 0.8, 26, 0.8, STEEL));
  group.add(solid(parts));

  // Traffic: head and tail lights streaming along the streets of the grid.
  const NC = 160, cars = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 1.2, 3.8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), NC), cc = new THREE.Color();
  for (let i = 0; i < NC; i++) cars.setColorAt(i, cc.set(i % 2 ? '#fff2c0' : '#ff5a4a'));
  cars.frustumCulled = false; group.add(cars);

  const heli = helicopter(); group.add(heli);
  const posed = course.movers.map((m) => {
    const g = new THREE.Group();
    const b = solid([ball(0, -m.len, 0, m.r, '#3a3d52', 2), cyl(0, -m.len + m.r, 0, 0.6, 0.8, 0.8, STEEL, 10), cyl(0, -m.len / 2, 0, 0.14, 0.14, m.len - m.r, DARK, 5)]);
    addOutline(b, 0.06); g.add(b); group.add(g);
    return { g, m };
  });
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
  return {
    group,
    update(time, tick) {
      for (const { g, m } of posed) poseMover(g, m, tick ?? time * 60);
      for (const f of fans) f.rotation.y = time * 7;
      for (const f of fanPads) {
        f.turbine.rotation.y = time * 14;
        f.arrow.position.y = 5.2 + Math.sin(time * 4) * 0.4;
        for (let i = 0; i < 22; i++) { const k = (hash(i) + time * 1.3) % 1, a = hash(i, 2) * 6.28, r = hash(i, 3) * f.p.r * 0.9; f.wind.setMatrixAt(i, M.makeTranslation(Math.cos(a) * r, 1 + k * 10, Math.sin(a) * r)); }
        f.wind.instanceMatrix.needsUpdate = true;
      }
      for (let i = 0; i < NC; i++) {
        const dir = i % 2 ? 1 : -1, along = ((hash(i, 1) + dir * time * (0.018 + hash(i, 2) * 0.014)) % 1 + 1) % 1 * 740 - 370, lane = (Math.floor(hash(i, 3) * 16) - 8 + 0.5) * 44 + dir * 2.6;
        const alongX = i % 4 < 2;
        v.set(-33 + (alongX ? along : lane), STREET + 1, 72 + (alongX ? lane : along));
        cars.setMatrixAt(i, M.compose(v, q.setFromAxisAngle(up, alongX ? Math.PI / 2 : 0), one));
      }
      cars.instanceMatrix.needsUpdate = true;
      const a = time * 0.22;
      heli.position.set(H.x - 18 + Math.cos(a) * 34, H.y + 25 + Math.sin(time * 0.9) * 1.5, H.z + 26 + Math.sin(a) * 26);
      heli.rotation.set(0.12, -a, 0);
      heli.userData.rotor.rotation.y = time * 22; heli.userData.tail.rotation.x = time * 25;
      lights.forEach((l, i) => l.material.color.set((Math.floor(time * 6) + i) % 4 ? '#7a2a34' : '#ff6a5a'));
    },
  };
}
