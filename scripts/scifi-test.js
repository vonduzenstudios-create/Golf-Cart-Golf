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
const at = (r) => `(${r.x.toFixed(0)}, ${r.y.toFixed(1)}, ${r.z.toFixed(0)})`;

{
  const c = get('factory');
  let r = roll(c, 16, 69, 1, 0);
  check(r.x > 44, `the near belt carries a slow ball along to the arm ${at(r)}`);
  r = roll(c, 40, 85, 10, 0);
  check(r.x < 14, `the far belt brings a ball back to the corner ${at(r)}`);
  r = roll(c, -7, 58, 0, 34);
  check(r.x > 20, `the first bank wall turns a ball on to the belts ${at(r)}`);
  r = roll(c, 59, 110, 0, 40, { vy: 14 });
  check(!r.seen.has('oob'), `a ball over the walls stays on the factory floor ${at(r)}`);
}
{
  const c = get('lab');
  for (const [i, p] of c.portals.entries()) {
    const out = [0, 40, 80, 120].map((wait) => roll(c, p.x, 48, 0, 16, { wait }));
    const ok = out.filter((r) => r.seen.has('portal') && !r.seen.has('oob'));
    check(ok.length >= 3, `teleporter ${i + 1} took ${ok.length} of 4 balls through safely`);
    if (i === 0) check(Math.min(...ok.map((r) => r.minD)) < 6, `the guarded teleporter comes out aimed at the cup (closest ${Math.min(...ok.map((r) => r.minD)).toFixed(1)} m)`);
  }
  const r = roll(c, 0, 10, 60, 10, { vy: 14 });
  check(r.seen.has('oob'), 'a ball in the acid is out of bounds');
}
{
  const c = get('rooftops');
  let r = roll(c, -0.5, 20, 0, 46);
  check(!r.seen.has('oob') && r.z > 56, `a firm shot off the kicker clears the first gap ${at(r)}`);
  r = roll(c, -0.5, 30, 0, 15);
  check(r.seen.has('oob') || r.z < 44, `a soft one does not ${at(r)}`);
  const p = c.pads[0];
  r = roll(c, p.x, p.z - 8, 0, 12);
  check(r.seen.has('pad') && Math.hypot(r.x - c.helipad.x, r.z - c.helipad.z) < c.helipad.r && r.y > c.helipad.y, `the roof fan blows a ball to the helipad ${at(r)}`);
}
{
  const c = get('moonbase');
  check(c.gravity < 0.6, `low gravity (${c.gravity})`);
  let r = roll(c, 0, 46, 0, 14);
  check(!r.seen.has('oob') && r.z > c.canyon.z + c.canyon.hw, `the mass driver throws a slow ball over the canyon ${at(r)}`);
  r = roll(c, -16, 80, 0, 9);
  check(r.seen.has('oob'), 'a ball rolled into the canyon is out of bounds');
  let out = 0;
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; if (roll(c, 0, 130 + (k % 2) * 50, Math.sin(a) * 58, Math.cos(a) * 58, { vy: 26 }).seen.has('oob')) out++; }
  check(out <= 1, `the crater wall holds in the hardest hits (${out} of 8 lost, only the canyon can take them)`);
}
console.log(failed ? `${failed} check(s) failed` : 'All sci-fi and city hole checks passed');
process.exit(failed ? 1 : 0);
