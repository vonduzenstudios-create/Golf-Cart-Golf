// The Pharaoh's Board Game scenery: an ivory and faience Senet board the size of a field, its pieces and throwing sticks,
// the pictures on the special squares, the royal cat, and the pharaoh's table in a lamplit palace hall.
// Colliders live in shared/courses/senet.js; this only draws.
import * as THREE from 'three';
import { build, banks, pipes, walls, slab, merge, mat4, drawMovers, flames, liquid, specks, chevrons, many } from '../puzzle-kit.js';
import { label } from '../household-kit.js';
import { C, friezeWall, lotusColumn, falcon, jar, colossus } from '../egypt-kit.js';

const IVORY = '#f7ecd2', EBONY = '#3b2620', WOOD = ['#8a4f2a', '#7a4526', '#985a32'], FUR = '#c98d4e', DARK = '#8d5a2c', TABLE = -12;

const cone = (k) => { k.lathe(0, 0, 0, [[0, 0], [1.75, 0], [1.75, 0.35], [1.35, 0.6], [0.75, 2.4], [0.55, 3], [0.95, 3.15], [0.55, 3.3], [0, 3.3]], IVORY, 20).ball(0, 3.7, 0, 0.62, IVORY); for (const [y, r] of [[0.7, 1.33], [2.2, 0.83]]) k.torus(0, y, 0, r, 0.12, C.gold); };
const spool = (k) => { k.lathe(0, 0, 0, [[0, 0], [1.75, 0], [1.75, 0.5], [1.05, 0.95], [0.9, 1.6], [1.05, 2.3], [1.65, 2.75], [1.65, 3.15], [1.3, 3.25], [0, 3.1]], C.blue, 20).torus(0, 1.6, 0, 0.95, 0.16, C.gold).torus(0, 0.45, 0, 1.72, 0.1, C.gold).torus(0, 3, 0, 1.62, 0.1, C.gold); };

/** The pictures on the squares that matter, drawn flat on the board and read by a player coming along the row. */
function pictures(course) {
  const group = new THREE.Group();
  const put = (n, draw, s = 7.5) => {
    const q = course.square(n), m = label(s, s, (g, w) => { g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = q.n === 15 || (q.row + Math.round((q.z - course.Z0) / course.SQ - 0.5)) % 2 ? '#fdf3d8' : '#23406e'; g.translate(w / 2, w / 2); g.scale(w / 10, w / 10); g.lineWidth = 0.8; draw(g); });
    m.material.transparent = true; m.material.depthWrite = false;
    m.rotation.set(-Math.PI / 2, 0, q.dir > 0 ? Math.PI : 0); m.position.set(q.x, 0.09, q.z);
    group.add(m);
  };
  const line = (g, ...pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const man = (g, x) => { g.beginPath(); g.arc(x, -2.6, 0.9, 0, 7); g.fill(); line(g, [x, -1.6], [x, 1], [x + 1, 3.6]); line(g, [x, 1], [x - 0.9, 3.6]); line(g, [x - 1.2, 0], [x, -1], [x + 1.4, -1.8]); };
  put(15, (g) => { g.beginPath(); g.ellipse(0, -2.3, 1.3, 1.9, 0, 0, 7); g.stroke(); line(g, [0, -0.4], [0, 4]); line(g, [-2.4, 0.5], [2.4, 0.5]); }); // House of Rebirth
  put(26, (g) => { for (const x of [-2.7, 0, 2.7]) { g.beginPath(); g.ellipse(x, 2.2, 0.9, 1.3, 0, 0, 7); g.fill(); line(g, [x, 1], [x, -3.4]); line(g, [x - 0.8, -2.2], [x + 0.8, -2.2]); } }); // Happiness
  put(28, (g) => { for (const x of [-3, 0, 3]) { g.beginPath(); g.ellipse(x, 0.4, 0.8, 1.7, 0.25, 0, 7); g.fill(); g.beginPath(); g.arc(x + 0.4, -1.8, 0.7, 0, 7); g.fill(); line(g, [x, 2], [x, 3.4], [x + 0.8, 3.4]); } }, 8.5); // Three Truths
  put(29, (g) => { man(g, -2); man(g, 2); }); // Re-Atum
  put(2, (g) => { g.beginPath(); g.arc(0, 0, 2.6, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, 0.7, 0, 7); g.fill(); });
  return group;
}

function board(course) {
  const group = new THREE.Group(), W = course.water;
  group.add(walls(course, ['lanewall'], merge([slab(-1, 0.72, 1, WOOD[0]), slab(0.72, 1.04, 1.5, IVORY), slab(0.1, 0.22, 1.12, C.gold), slab(-0.5, 0.1, 1.06, C.teal), slab(-0.62, -0.5, 1.12, C.gold)])));
  group.add(banks(course, { body: C.red, stripe: C.gold }));
  group.add(walls(course, ['ivory', 'truthpost'], friezeWall({ body: IVORY, foot: C.gold, cap: C.gold, band: C.red, dots: [C.gold, C.blue, C.gold] })));
  group.add(build((k) => {
    // The box the board is the lid of: dark wood with inlaid panels, open where the House of Water is.
    const top = -0.35, h = top - TABLE;
    const body = (x0, x1, z0, z1) => k.box((x0 + x1) / 2, top - h / 2, (z0 + z1) / 2, x1 - x0, h, z1 - z0, WOOD[0]);
    body(-40.5, 13.5, -23.5, 133.5); body(-66, -40.5, -23.5, W.z0 - 0.2); body(-66, -40.5, W.z1 + 0.2, 133.5); body(-66, -64.2, W.z0 - 0.2, W.z1 + 0.2);
    k.box(-52.5, -4.5, 72, 24, 0.4, 12.4, '#17618a');
    for (const y of [TABLE + 0.7, top - 0.6]) { for (const x of [-66.3, 13.8]) k.box(x, y, 55, 0.7, 0.9, 158, IVORY); for (const z of [-23.8, 133.8]) k.box(-26.25, y, z, 80.6, 0.9, 0.7, IVORY); }
    for (let i = 0; i < 10; i++) for (const x of [13.7, -66.2]) { const z = course.Z0 + course.SQ * (i + 0.5); k.box(x, TABLE + h / 2, z, 0.5, h - 4, 11, i % 2 ? C.blue : C.teal).box(x, TABLE + h / 2, z, 0.8, 2, 5, C.gold); }
    for (let i = 0; i < 5; i++) for (const z of [-23.7, 133.7]) { const x = 5.6 - i * 16; k.box(x, TABLE + h / 2, z, 11, h - 4, 0.5, i % 2 ? C.teal : C.blue).box(x, TABLE + h / 2, z, 5, 2, 0.8, C.gold); }
    // Ivory between the rows.
    for (const x of [-13, -39]) k.box(x, -0.15, x < -20 ? 66 : 44, 1.6, 0.5, x < -20 ? 128 : 126, IVORY);
    // The ankh over its door, tall enough to be seen from the tee.
    k.within(mat4(course.door.x - 2.6, 0, course.door.z, 0, Math.PI / 2, 0), () => { k.torus(0, 11.6, 0, 1.9, 0.6, C.gold, 0, 0, 0).box(0, 8.8, 0, 5.4, 1.1, 1.1, C.gold).box(0, 7, 0, 1.2, 4.4, 1.1, C.gold); for (const s of [-1, 1]) k.box(s * 2.5, 8.8, 0, 0.7, 1.5, 1.3, C.red); });
    // Little falcons on the posts of the three gates, and Horus himself behind the cup.
    for (const x of course.truths.posts) k.within(mat4(x, 4.4, course.truths.z, 0, Math.PI, 0, 0.32), () => falcon(k));
    k.within(mat4(-52, -0.4, 139, 0, Math.PI, 0, 1.7), () => falcon(k));
  }));
  // The blue squares lie on the board as thin tiles, because its 2 m ground grid can't follow their edges. The cup's own
  // square is coloured on the ground instead (tint in the course), so the cup and its dish stay clear.
  group.add(build((k) => {
    const tile = (x0, x1, z0, z1) => k.box((x0 + x1) / 2, 0.02, (z0 + z1) / 2, x1 - x0, 0.05, z1 - z0, course.BLUE);
    for (const q of course.squares) {
      if ((q.row + Math.round((q.z - course.Z0) / course.SQ - 0.5)) % 2 === 0 || q.n === 30) continue;
      const [x0, x1] = [[-13, 11], [-39, -13], [-63, -39]][q.row], z0 = q.z - course.SQ / 2, z1 = q.z + course.SQ / 2;
      if (q.row === 2 && z1 > W.z0 && z0 < W.z0) { tile(x0, x1, z0, W.z0 - 1); tile(x0, -58, W.z0 - 1, z1); tile(-46, x1, W.z0 - 1, z1); } else tile(x0, x1, z0, z1);
    }
  }, { outline: 0 }));
  for (const [kind, fn] of [[0, cone], [1, spool]]) group.add(many(course.pieces.filter((p) => p[2] === kind).map(([x, z]) => [x, 0, z, x]), fn));
  group.add(pictures(course));
  return group;
}

/** The royal cat, sitting by the board, facing +z. Its right front leg is drawn by the paw. */
function cat(k) {
  k.ball(0, 7, -4, 7.2, FUR, 0.95, 1.15).ball(0, 14, -1, 5.6, FUR, 1.35, 0.9).ball(0, 12.5, 2.4, 3.6, '#eccfa0', 1.6, 0.7);
  for (const s of [-1, 1]) k.ball(s * 5.2, 3.6, -1.5, 3.6, FUR, 1, 1.5).round(s * 4.6, 1.1, 3.6, 3, 2.2, 5, 1, FUR);
  k.rod([2.6, 12, 2], [2.7, 1.6, 4.6], 1.6, FUR, 1.35).round(2.7, 1.1, 5.6, 3, 2.2, 3.6, 1, '#eccfa0');
  for (const [y, r, z] of [[10, 6.1, -2.2], [13.4, 5.7, -1], [16.6, 4.8, -0.6]]) k.torus(0, y, z, r, 0.28, DARK);
  // Collar, head, ears with a gold ring, eyes lined with kohl.
  k.cyl(0, 19.4, 0, 3.5, 4.3, 1.5, C.blue, 26).torus(0, 20, 0, 3.6, 0.35, C.gold).torus(0, 18.9, 0, 4.2, 0.35, C.gold).ball(0, 18.4, 4.3, 1, C.red, 1, 0.6).torus(0, 18.4, 4.5, 1.05, 0.2, C.gold, 0);
  k.ball(0, 24.4, 0.6, 5, FUR, 0.9, 0.95).ball(0, 22.9, 4.1, 2.2, '#eccfa0', 0.75, 0.9).ball(0, 23.9, 5.9, 0.55, '#c25a5a', 0.7);
  for (const s of [-1, 1]) {
    k.cyl(s * 3, 29.4, 0, 0.1, 2.1, 5, FUR, 4, 0, Math.PI / 4, s * -0.18).cyl(s * 2.95, 29, 0.75, 0.05, 1.3, 3.6, '#e2a48a', 4, 0, Math.PI / 4, s * -0.18);
    k.ball(s * 1.95, 25.1, 4.35, 1.25, C.ink, 0.72, 0.5).ball(s * 1.95, 25.1, 4.6, 1.02, '#8fd14a', 0.78, 0.5).ball(s * 1.95, 25.1, 5.02, 0.34, C.ink, 2, 0.5).box(s * 3.6, 25.2, 3.7, 1.8, 0.35, 0.4, C.ink, 0, s * 0.7, 0);
    for (const a of [-0.2, 0.05, 0.3]) k.rod([s * 1.4, 22.9 + a, 5.4], [s * 5.4, 23.2 + a * 5, 5.2], 0.07, '#fff8e8');
    k.box(s * 1.1, 28.3, 2.7, 0.45, 0.35, 2.4, DARK, 0.7);
  }
  k.torus(-3.9, 28.6, 0.2, 0.7, 0.14, C.gold, 0).box(0, 28.6, 2.6, 0.5, 0.35, 2.6, DARK, 0.7);
}

function palace(course, fires) {
  const group = new THREE.Group();
  group.add(build((k) => {
    // The table: planks with an ivory edge, on a patterned floor far below.
    for (let i = 0; i < 13; i++) k.box(-26 + (i - 6) * 23, TABLE - 1.5, 55, 22.7, 3, 330, WOOD[(i * 2) % 3]);
    for (const s of [-1, 1]) k.box(-26 + s * 151, TABLE - 1.8, 55, 3, 5, 336, C.gold).box(-26, TABLE - 1.8, 55 + s * 166, 305, 5, 3, C.gold);
    // A runner under the board.
    k.box(-26, TABLE + 0.1, 55, 128, 0.3, 206, C.red).box(-26, TABLE + 0.2, 55, 120, 0.3, 198, '#23406e').box(-26, TABLE + 0.3, 55, 112, 0.3, 190, C.red);
    for (let i = 0; i < 26; i++) for (const s of [-1, 1]) k.box(-88 + i * 5, TABLE + 0.05, 55 + s * 105, 0.8, 0.3, 5, C.gold);
  }, { outline: 0 }));
  group.add(build((k) => {
    const T = TABLE;
    // Lamps, wine, figs, a scroll, spare throwing sticks and captured pieces.
    for (const [x, z] of [[52, -20], [54, 120], [-104, 122], [-100, -34]]) {
      k.within(mat4(x, T, z, 0, 0, 0, 1), () => k.lathe(0, 0, 0, [[0, 0], [7, 0], [6.5, 1.2], [2, 2.4], [1.5, 18], [2.6, 20], [8.5, 24], [9, 26], [8, 26], [0, 23]], C.gold, 26).torus(0, 9, 0, 1.9, 0.5, C.blue).torus(0, 14, 0, 1.8, 0.5, C.red).torus(0, 25.8, 0, 8.7, 0.4, C.amber));
      fires.push([x, T + 25, z, 6]);
    }
    k.within(mat4(60, T, 34), () => { k.lathe(0, 0, 0, [[0, 0], [7, 0], [6.4, 1], [1.4, 2.4], [1.2, 11], [6, 14.5], [9.4, 21], [9.8, 27], [9, 27], [8.4, 21], [0, 15]], C.gold, 28).cyl(0, 25.4, 0, 9, 9, 0.3, '#7d1f3a', 28); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.28; k.ball(Math.sin(a) * 8.9, 20.4, Math.cos(a) * 8.9, 1.1, [C.blue, C.red, C.teal][i % 3]); } });
    k.within(mat4(56, T, 74), () => { k.lathe(0, 0, 0, [[0, 0], [6, 0], [7, 1], [14, 5], [16, 9], [15, 9], [13, 6], [0, 3]], C.teal, 30).torus(0, 8.9, 0, 15.5, 0.6, C.gold); for (let i = 0; i < 19; i++) { const r = i < 11 ? 9.4 : i < 18 ? 5 : 0, a = i < 11 ? (i / 11) * 6.28 : ((i - 11) / 7) * 6.28; k.ball(Math.sin(a) * r, i < 11 ? 9 : i < 18 ? 12.4 : 15, Math.cos(a) * r, 3.1, ['#6b3a66', '#7d4672', '#8a9a3a'][i % 3], 1.05).cyl(Math.sin(a) * r, (i < 11 ? 9 : i < 18 ? 12.4 : 15) + 3.4, Math.cos(a) * r, 0.2, 0.4, 1.2, '#5f7a34', 6); } });
    k.within(mat4(44, T, 0, 0, 0.3, 0), () => { k.box(0, 0.6, 0, 22, 0.3, 30, '#efdcae'); for (const s of [-1, 1]) k.cyl(0, 2, s * 15, 2, 2, 24, '#e2c98f', 18, 0, 0, Math.PI / 2).cyl(0, 2, s * 15, 0.8, 0.8, 28, C.red, 12, 0, 0, Math.PI / 2); for (let r = 0; r < 8; r++) for (let c = 0; c < 7; c++) k.box(-8 + c * 2.7, 0.8, -10.5 + r * 3, [1.6, 0.4, 1][(r * 3 + c) % 3], 0.1, [0.4, 1.7, 1][(r + c * 2) % 3], [C.ink, C.red, C.blue][(r * 5 + c) % 5 ? 0 : (c % 2) + 1]); });
    for (let i = 0; i < 4; i++) k.within(mat4(36 + i * 4, T + 0.9, 152 + (i % 2) * 6, 0, 0.5 - i * 0.35, 0), () => { k.round(0, 0, 0, 3.2, 1.6, 30, 0.7, i % 2 ? IVORY : EBONY); for (const z of [-9, 0, 9]) k.box(0, 0.8, z, 3.3, 0.2, 0.8, C.red); });
    [[30, 100, 0], [36, 106, 1], [28, 110, 0], [33, 90, 1], [-84, 88, 1], [-90, 96, 0], [-82, 104, 0]].forEach(([x, z, c]) => k.within(mat4(x, T, z, 0, x, 0, 2), () => (c ? spool(k) : cone(k))));
    k.within(mat4(-96, T, 70, 0, 0.4, 0, 6), () => jar(k, { band: C.teal }));
    k.within(mat4(-102, T, 6), () => { k.ball(0, 5, 0, 9, C.teal, 0.6, 1.3).ball(0, 4.6, 11, 5, C.teal, 0.7, 0.7).box(0, 10.4, -1, 0.5, 0.6, 20, C.gold, 0.02).box(0, 9.6, 6, 14, 0.6, 0.6, C.gold); for (const s of [-1, 1]) { k.ball(s * 2, 6.4, 14, 0.9, C.gold); for (const z of [-6, 1, 8]) k.tube([[s * 7, 4, z], [s * 11, 3.4, z + 2], [s * 12.5, 0.4, z + 3]], 0.8, C.blue, 8, 7); } });
  }, { outline: 0.18 }));
  // The hall: painted walls, giant columns and two seated kings.
  const pillars = [];
  for (const x of [-250, -176, -100, -26, 48, 122, 198]) pillars.push([x, -120, 330], [x, -120, -230]);
  for (const z of [-130, -40, 50, 140, 230]) pillars.push([-262, -120, z], [214, -120, z]);
  group.add(many(pillars, (k) => lotusColumn(k, 290, 15, { shaft: '#d9b98a', flower: '#2f7f78' }), { shadow: false }));
  group.add(build((k) => {
    const wall = (x, z, w, ry) => k.within(mat4(x, 0, z, 0, ry, 0), () => { k.box(0, 20, 0, w, 300, 6, '#a8703f').box(0, 96, 3.5, w, 20, 2, C.blue).box(0, 107, 3.5, w, 3, 3, C.gold).box(0, 85, 3.5, w, 3, 3, C.gold).box(0, -60, 3.5, w, 36, 2, '#7a3326'); for (let i = 0; i < w / 22; i++) k.box(-w / 2 + 11 + i * 22, 96, 5, 11, 9, 1, [C.gold, C.cream, C.red][i % 3]); });
    wall(-26, 372, 620, Math.PI); wall(-26, -272, 620, 0); wall(-310, 50, 660, Math.PI / 2); wall(262, 50, 660, -Math.PI / 2);
    k.box(-26, -122, 50, 620, 4, 680, '#6e4630');
    for (const s of [-1, 1]) k.within(mat4(-26 + s * 37, -90, 312, 0, Math.PI, 0, 13), () => colossus(k, { body: '#caa06a' }));
  }, { outline: 0, shadow: false }));
  return group;
}

export default function senet(course) {
  const group = new THREE.Group(), fires = [], P = course.paw, W = course.water;
  group.add(board(course), palace(course, fires));
  const beast = build(cat, { outline: 0.14 }); beast.position.set(-83, TABLE, P.z - 2.6); beast.rotation.y = Math.PI / 2; group.add(beast);
  const tail = new THREE.Group(); tail.add(build((k) => k.tube([[0, 0, 0], [-6, 0.6, 5], [-9, 1, 13], [-5, 1.6, 20], [1, 2, 22]], 1.35, FUR, 22, 10).ball(1, 2, 22, 1.45, DARK).torus(-8.7, 1, 12, 1.5, 0.3, DARK, 0, 0.1).torus(-6.6, 1.4, 18, 1.5, 0.3, DARK, 0, 0.6), { outline: 0.14 })); tail.position.set(-93, TABLE + 1.4, P.z + 4); group.add(tail);
  // The reaching leg is stretched between the cat's shoulder and its paw.
  const leg = build((k) => k.cyl(0, 0.5, 0, 1.5, 1.9, 1, FUR, 14), { outline: 0 }); group.add(leg);
  const shoulder = new THREE.Vector3(-81, TABLE + 13, P.z), wrist = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
  const pipe = pipes(course, { lip: C.red }), fire = flames(fires), water = liquid({ x0: -63.6, x1: -40.6, z0: W.z0, z1: W.z1 }, -1.3, { color: '#2796c4', fleck: '#d5f5fb', flow: [0.8, 0.3], n: 24 });
  const lines = course.arrows.map((s) => chevrons(course, s, s.x ? { x: s.x } : { z: s.z }, s.happy ? [C.amber, '#fff3b0'] : s.x || s.z > 0 ? [C.red, '#ffb09a'] : [C.teal, '#b6fff0'], 4.4));
  for (const l of lines) for (const m of l.group.children) m.scale.setScalar(1.7);
  const dust = specks({ n: 60, box: [-70, 20, 2, 40, -20, 130], color: '#ffdf9a', size: 0.5, speed: 0.4 });
  group.add(pipe.group, fire.mesh, water.group, dust.pts, ...lines.map((l) => l.group));
  let paw = null;
  const pose = drawMovers(course, group, {
    player: (m) => { const g = new THREE.Group(), o = build(m.kind ? spool : cone); o.position.y = -m.y; g.add(o); return g; },
    sticks: (m) => build((k) => { const L = m.len * 2; for (const [y, c, s] of [[-0.4, EBONY, 1], [0.4, IVORY, -1]]) { k.round(0, y, 0, L, 0.78, 1.1, 0.3, c); for (const x of [-0.6, 0, 0.6]) k.box((x * L) / 2, y, 0, 0.35, 0.84, 1.16, s > 0 ? C.gold : C.red); } k.cyl(0, -0.1, 0, 0.75, 0.95, 2.4, C.gold, 16).ball(0, 1.3, 0, 0.7, C.red); }),
    paw: () => { paw = build((k) => { k.round(0, 0, 0, 4.4, 2.9, 3.9, 1.2, '#eccfa0').ball(-1.6, 0.7, 0, 1.75, FUR); for (const z of [-1.2, 0, 1.2]) k.ball(1.9, -0.3, z, 0.82, '#f5dfb8', 1.1).cyl(2.8, -0.5, z, 0.02, 0.18, 0.8, C.ink, 5, 0, 0, -1.9); }, { outline: 0.08 }); return paw; },
    truth: (m) => build((k) => { const b = m.boxes[0]; k.box(0, 0, 0, b.hx * 2, b.hy * 2, b.hz * 2, C.gold); for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) k.box(i * b.hx * 0.62, 0, s * 0.5, b.hx * 0.5, b.hy * 1.4, 0.16, [C.red, C.blue, C.teal][i + 1]); }),
  });
  return {
    group,
    update(time, tick) {
      pose(time, tick); pipe.update(time); fire.update(time); water.update(time); dust.update(time); lines.forEach((l) => l.update(time));
      wrist.copy(paw.position).add(dir.set(-1.6, 0.9, 0)); dir.subVectors(wrist, shoulder);
      const L = dir.length();
      leg.position.copy(shoulder); leg.quaternion.setFromUnitVectors(up, dir.normalize()); leg.scale.set(1, L, 1);
      tail.rotation.y = Math.sin(time * 1.3) * 0.22; beast.rotation.z = Math.sin(time * 1.6) * 0.008;
    },
  };
}
