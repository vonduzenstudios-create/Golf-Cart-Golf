// Haunted Manor (mini golf): tee and cup sit flat, bumpers line the lane, a cart can drive the route from the
// tee, up the ramp, through the manor and down to the green, and a ball rolled down the hall stays inside it.
import { initPhysics, Game } from '../shared/sim.js';
import { COURSES, COURSE_SETS } from '../shared/courses/index.js';
import { pointAlong } from '../shared/math.js';

await initPhysics();
let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };
const polyLen = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);

const c = COURSES.find((k) => k.id === 'haunted');
check(!!c, 'Haunted Manor is in COURSES');
const set = COURSE_SETS.find((s) => s.id === 'minigolf');
check(set && set.holes.includes(COURSES.indexOf(c)), 'Haunted Manor is in the Mini Golf set');
console.log(`${c.name} (par ${c.par}, ${c.length} m, ${c.decks.length} colliders, ${c.props.length} props)`);
const h = c.hole;
let dev = 0;
for (let a = 0; a < 8; a++) dev = Math.max(dev, Math.abs(c.heightAt(h.x + Math.cos(a) * 3, h.z + Math.sin(a) * 3) - h.y));
check(dev < 0.25, `cup sits on a flat spot (${dev.toFixed(2)} m)`);
let teeDev = 0;
for (const dx of [-7.8, -2.6, 2.6, 7.8]) for (const dz of [0, -11]) teeDev = Math.max(teeDev, Math.abs(c.heightAt(c.tee.x + dx, c.tee.z + dz) - c.heightAt(c.tee.x, c.tee.z)));
check(teeDev < 0.3, `tee box is level (${teeDev.toFixed(2)} m)`);
check(c.decks.filter((d) => d.kind === 'bumper').length > 200, 'bumpers line the lane');
check(Math.abs(c.heightAt(c.manor.x, (c.manor.z0 + c.manor.z1) / 2) - c.manor.floor) < 0.05, 'manor hall floor is level with its doors');

// Drive the route from the tee to the green.
{
  const g = new Game(c, { mode: 'solo' });
  const p = g.addPlayer('a', 1);
  const route = [[c.tee.x, c.tee.z - 11], ...c.cartPath];
  const L = polyLen(route);
  let along = 0, reached = false, respawns = 0, t = 0, maxY = -Infinity;
  for (; t < 60 * 120 && !reached; t++) {
    const b = p.cart.body, pos = b.translation(), q = b.rotation();
    maxY = Math.max(maxY, pos.y);
    const fwd = { x: 2 * (q.x * q.z + q.w * q.y), z: 1 - 2 * (q.x * q.x + q.y * q.y) };
    while (along < L) { const w = pointAlong(route, along); if (Math.hypot(w.x - pos.x, w.z - pos.z) > 9) break; along += 2; }
    const tgt = pointAlong(route, Math.min(L, along));
    const want = Math.atan2(tgt.x - pos.x, tgt.z - pos.z), have = Math.atan2(fwd.x, fwd.z);
    let d = want - have; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    g.setInput('a', { throttle: Math.abs(d) > 0.8 ? 0.4 : 0.85, steer: Math.max(-1, Math.min(1, -d * 2.5)), pitch: 0, roll: 0, jump: false, boost: false, brake: false, reset: false, horn: false });
    g.step();
    for (const e of g.events) if (e.t === 'respawn') respawns++;
    g.events.length = 0;
    if (along >= L - 1 && Math.hypot(pos.x - route.at(-1)[0], pos.z - route.at(-1)[1]) < 10) reached = true;
  }
  check(reached && respawns === 0, `cart drove through the manor to the green in ${(t / 60).toFixed(0)} s (${respawns} respawns, ${Math.round(along)}/${Math.round(L)} m)`);
  check(maxY > c.manor.floor, `cart went up the ramp (top ${maxY.toFixed(1)} m)`);
  g.free();
}

// A ball rammed along the hall from its front door rolls through and out the back door.
{
  const g = new Game(c, { mode: 'solo' });
  g.addPlayer('a', 1);
  const pl = [...g.players.values()][0];
  g.rules.phase = 'play';
  g.lockBall(pl.ball, false);
  const ball = pl.ball.body;
  ball.setTranslation({ x: c.manor.x + 2, y: c.manor.floor + 2.5, z: c.manor.z0 + 3 }, true);
  ball.setLinvel({ x: 0, y: 0, z: 45 }, true); // a firm boosted ram
  let minX = Infinity, maxX = -Infinity, out = false;
  for (let t = 0; t < 60 * 8; t++) {
    g.step(); g.events.length = 0;
    const p = ball.translation();
    if (p.z < c.manor.z1) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); }
    if (p.z > c.manor.z1 + 6) { out = true; break; }
  }
  check(out, 'a ball rolled down the hall comes out the back door');
  check(maxX - c.manor.x < c.manor.halfW && c.manor.x - minX < c.manor.halfW, 'and stays between the hall walls');
  g.free();
}
console.log(failed ? `${failed} check(s) failed` : 'All Haunted Manor checks passed');
process.exit(failed ? 1 : 0);
