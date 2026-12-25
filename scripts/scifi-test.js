// Robot Factory, Mad Science Lab, Rooftop City and Moon Base: what makes each hole its own works. Tee, cup and the
// drive to the green are covered by course-test.js.
import { initPhysics, Game } from '../shared/sim.js';
import { COURSES, COURSE_SETS } from '../shared/courses/index.js';

await initPhysics();
let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };
const mini = COURSE_SETS.find((s) => s.id === 'minigolf');
const get = (id) => {
  const c = COURSES.find((k) => k.id === id);
  check(!!c && mini.holes.includes(COURSES.indexOf(c)), `${c?.name || id} is in the Mini Golf set`);
  return c;
};
/** Rolls a ball from (x, z) at (vx, vz) with matching spin until it stops, drops or leaves; `wait` ticks pass first. */
function roll(c, x, z, vx, vz, { secs = 14, vy = 0, wait = 0 } = {}) {
  const g = new Game(c, { mode: 'chaos' });
  const p = g.addPlayer('a', 1), b = p.ball.body;
  for (let t = 0; t < 200 + wait; t++) g.step();
  g.events.length = 0;
  b.setTranslation({ x, y: c.heightAt(x, z) + 1.85, z }, true);
  b.setLinvel({ x: vx, y: vy, z: vz }, true); b.setAngvel({ x: vz / 1.8, y: 0, z: -vx / 1.8 }, true);
  const seen = new Set();
  let still = 0, minD = Infinity;
  for (let t = 0; t < 60 * secs && still < 30; t++) {
    g.step();
    for (const e of g.events) if (e.t !== 'pad' && e.t !== 'portal' || e.k === 'ball') seen.add(e.t);
    g.events.length = 0;
    const v = b.linvel(), q = b.translation();
    minD = Math.min(minD, Math.hypot(q.x - c.hole.x, q.z - c.hole.z));
    still = Math.hypot(v.x, v.y, v.z) < 0.4 ? still + 1 : 0;
    if (seen.has('oob') || seen.has('holed')) break;
  }
  const q = { ...b.translation() };
  g.free();
  return { ...q, seen, minD };
}
const byId = (id) => COURSES.find((k) => k.id === id);
const at = (r) => `(${r.x.toFixed(0)}, ${r.y.toFixed(1)}, ${r.z.toFixed(0)})`;

/** Rolls the same ball at several moments, so moving parts are caught at different places. */
const rolls = (c, waits, ...a) => waits.map((wait) => roll(c, a[0], a[1], a[2], a[3], { ...(a[4] || {}), wait }));
const near = (r, p, d) => Math.hypot(r.x - p.x, r.z - p.z) < d;
/** Drops a ball at rest and runs until it goes through a portal; where it came out. */
function through(c, i, wait) {
  const g = new Game(c, { mode: 'chaos' }), p = g.addPlayer('a', 1), b = p.ball.body, m = c.portals[i];
  for (let t = 0; t < 200 + wait; t++) g.step();
  g.events.length = 0;
  const s = Math.sin(m.yaw), k = Math.cos(m.yaw);
  b.setTranslation({ x: m.x - s * 3, y: m.y + 1.9, z: m.z - k * 3 }, true); b.setLinvel({ x: s * 14, y: 0, z: k * 14 }, true);
  let ev = null;
  for (let t = 0; t < 90 && !ev; t++) { g.step(); ev = g.events.find((e) => e.t === 'portal' && e.k === 'ball'); g.events.length = 0; }
  g.free();
  return ev && { x: ev.q[0], y: ev.q[1], z: ev.q[2] };
}

for (const [id, least] of [['factory', 380], ['lab', 340], ['rooftops', 420], ['moonbase', 360]]) { const c = get(id); check(c.length >= least, `${c.name} is a long hole (${c.length} m)`); }
{
  const c = byId('factory');
  c.portals.forEach((p, i) => { const q = through(c, i, 0); check(q && near(q, p.to, 4), `pipe ${i + 1} brings the ball out at its other end ${q ? at(q) : 'not at all'}`); });
  const left = c.portals.slice(0, 3).map((p) => Math.hypot(p.to.x - c.hole.x, p.to.z - c.hole.z));
  check(c.portals[2].to.z > 140 && c.portals[1].to.z < 100 && c.portals[0].to.z < 100, `only the gold pipe skips the belts (${left.map((d) => d.toFixed(0)).join(', ')} m from the cup)`);
  let r = roll(c, 16, 78, 1, 0, { secs: 9 });
  check(r.x > 44, `the near belt carries a slow ball down the line ${at(r)}`);
  r = roll(c, 40, 90, 6, 0);
  check(r.x < 16, `the far belt brings a ball back to the corner ${at(r)}`);
  r = roll(c, 51, 150, 0, 30);
  check(r.seen.has('oob'), 'a ball in the molten steel is out of bounds');
  const board = [116.5, 119, 122, 125, 128, 131, 134, 137, 139.5].map((x) => roll(c, x, 186, 0, -5, { secs: 60 }));
  check(board.every((q) => !q.seen.has('oob')) && board.filter((q) => q.z < 128 || q.seen.has('holed')).length === 9, `the peg board always lets the ball through in the end (${board.map((q) => q.z.toFixed(0)).join(', ')})`);
}
{
  const c = byId('lab'), turn = c.mix.period * 60;
  for (let k = 0; k < 3; k++) {
    const q = c.portals.map((_, i) => through(c, i, Math.round(k * turn)));
    check(q.every((e, i) => e && (i === k ? e.x > 24 : e.z < 115)), `recipe ${k + 1}: only its own colour jumps ahead (${q.map((e) => (e ? at(e) : 'none')).join(' ')})`);
  }
  const tube = c.tubes.map((t) => roll(c, 45, (t.z0 + t.z1) / 2, 26, 0, { secs: 9 }));
  check(tube[2].x > c.rack.x1, `the fizzy tube shoots the ball out of the far end ${at(tube[2])}`);
  check(tube[1].x < tube[4].x - 10 && tube[0].x < c.rack.x0 + 6 && tube[3].x < c.rack.x0 + 6, `goo stops it and the blue tubes send it back (${tube.map((r) => r.x.toFixed(0)).join(', ')})`);
  const pulled = rolls(c, [0, 120, 240, 360], 121, 195, 0, 16).map((q) => q.x - 121);
  check(Math.max(...pulled) > 1.5 && Math.min(...pulled) < -1.5, `the magnets drag a slow ball either way (${pulled.map((d) => d.toFixed(1)).join(', ')} m)`);
  const edge = rolls(c, [0, 120, 240, 360], 126, 195, 0, 16).filter((q) => q.seen.has('oob')).length;
  check(edge > 0 && edge < 4, `near the edge that can cost a ball (${edge} of 4 lost)`);
  let r = roll(c, 0, 10, 60, 10, { vy: 20 });
  check(r.seen.has('oob'), 'a ball in the acid is out of bounds');
}
{
  const c = byId('rooftops');
  let r = roll(c, -5, 34, 0, 44);
  check(!r.seen.has('oob') && r.z > 72, `a firm shot off the kicker clears the first gap ${at(r)}`);
  r = roll(c, -5, 40, 0, 18);
  check(r.seen.has('oob') || r.z < 61, `a soft one does not ${at(r)}`);
  const p = c.pads[0];
  const fan = roll(c, p.x, p.z - 7, 0, 16);
  check(fan.seen.has('pad') && !fan.seen.has('oob') && fan.z > 171, `the roof fan blows a ball to the station ${at(fan)}`);
  const cross = Array.from({ length: 8 }, (_, i) => roll(c, -84, 190, 26, 0, { wait: i * 120, secs: 5 }));
  const over = cross.filter((q) => q.x > -61 && !q.seen.has('oob')).length;
  check(over >= 3 && over < 8, `the train has to be timed (${over} of 8 balls got across)`);
}
{
  const c = byId('moonbase');
  check(c.gravity < 0.6, `low gravity (${c.gravity})`);
  let r = roll(c, 0, 46, 0, 14);
  check(!r.seen.has('oob') && r.z > c.canyon.z + c.canyon.hw, `the mass driver throws a slow ball over the canyon ${at(r)}`);
  r = roll(c, -16, 74, 0, 9);
  check(r.seen.has('oob'), 'a ball rolled into the canyon is out of bounds');
  const well = [0, 1.6, 3.1, 4.7].map((a) => roll(c, c.well.x + Math.sin(a) * 20, c.well.z + Math.cos(a) * 20, Math.cos(a) * 4, -Math.sin(a) * 4, { secs: 12 }));
  check(well.every((q) => q.seen.has('pad') && !q.seen.has('oob') && q.x < -25), `the gravity well swallows a slow ball from any side and fires it at the habitat (${well.map(at).join(' ')})`);
  const gey = c.pads.filter((p) => p.kind === 'geyser').map((p) => roll(c, p.x, p.z + 8, 0, -7, { secs: 12 }));
  check(gey[2].z < 84 && !gey[2].seen.has('oob') && gey[0].z > 104 && gey[1].z > 104, `only one geyser throws the ball over the canyon (${gey.map(at).join(' ')})`);
  const [a, b] = [roll(c, 0, 20, 55, 0, { vy: 24 }), roll(c, -112, 50, -55, 0, { vy: 24 })];
  check([a, b].every((q) => q.seen.has('oob') || Math.abs(q.x) < 45 || (q.x > -157 && q.x < -67)), 'a ball hit over the crater wall comes back or is out of play');
}
console.log(failed ? `${failed} check(s) failed` : 'All sci-fi and city hole checks passed');
process.exit(failed ? 1 : 0);
