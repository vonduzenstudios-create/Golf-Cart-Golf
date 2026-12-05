// Checks the Neon Nebula mini golf hole: level tee, flat cup, a cart that drives the route across both jump pads
// without falling into space, and balls rolled onto each pad that land on the next platform.
import { initPhysics, Game } from '../shared/sim.js';
import { COURSES, COURSE_SETS } from '../shared/courses/index.js';
import { pointAlong } from '../shared/math.js';

await initPhysics();
let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };
const polyLen = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
const c = COURSES.find((k) => k.id === 'neon');
console.log(`${c.name} (par ${c.par}, ${c.length} m)`);
check(COURSE_SETS.find((s) => s.id === 'minigolf')?.holes.includes(COURSES.indexOf(c)), 'in the Mini Golf set');
const h = c.hole;
let dev = 0;
for (let a = 0; a < 8; a++) dev = Math.max(dev, Math.abs(c.heightAt(h.x + Math.cos(a) * 3, h.z + Math.sin(a) * 3) - h.y));
check(dev < 0.25, `cup sits on a flat spot (${dev.toFixed(2)} m)`);
let teeDev = 0;
for (const dx of [-7.8, -2.6, 2.6, 7.8]) for (const dz of [0, -11]) teeDev = Math.max(teeDev, Math.abs(c.heightAt(c.tee.x + dx, c.tee.z + dz) - c.heightAt(c.tee.x, c.tee.z)));
check(teeDev < 0.3, `tee box is level (${teeDev.toFixed(2)} m)`);

// Drive the route, over both pads, to the green.
{
  const g = new Game(c, { mode: 'solo' });
  const p = g.addPlayer('a', 1);
  const route = [[c.tee.x, c.tee.z - 11], ...c.cartPath];
  const L = polyLen(route);
  let along = 0, reached = false, respawns = 0, pads = 0, t = 0;
  for (; t < 60 * 90 && !reached; t++) {
    const b = p.cart.body, pos = b.translation(), q = b.rotation();
    const fwd = { x: 2 * (q.x * q.z + q.w * q.y), z: 1 - 2 * (q.x * q.x + q.y * q.y) };
    while (along < L) { const w = pointAlong(route, along); if (Math.hypot(w.x - pos.x, w.z - pos.z) > 9) break; along += 2; }
    const tgt = pointAlong(route, Math.min(L, along));
    const want = Math.atan2(tgt.x - pos.x, tgt.z - pos.z), have = Math.atan2(fwd.x, fwd.z);
    let d = want - have; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    g.setInput('a', { throttle: Math.abs(d) > 0.8 ? 0.4 : 0.85, steer: Math.max(-1, Math.min(1, -d * 2.5)), pitch: 0, roll: 0, jump: false, boost: false, brake: false, reset: false, horn: false });
    g.step();
    for (const e of g.events) { if (e.t === 'respawn') respawns++; if (e.t === 'pad' && e.k === 'cart') pads++; }
    g.events.length = 0;
    if (along >= L - 1 && Math.hypot(pos.x - route.at(-1)[0], pos.z - route.at(-1)[1]) < 10) reached = true;
  }
  check(reached && respawns === 0 && pads === 2, `cart drove to the green in ${(t / 60).toFixed(0)} s (${pads} pad launches, ${respawns} respawns, ${Math.round(along)}/${Math.round(L)} m)`);
  g.free();
}

// Roll a ball onto each pad from a few angles and speeds; it should land and stop on the next platform.
for (const [i, pad] of c.pads.entries()) {
  for (const [ox, sp] of [[0, 9], [-3, 12], [3, 20], [0, 30]]) {
    const g = new Game(c, { mode: 'chaos' });
    const pl = g.addPlayer('a', 1);
    g.rules.phase = 'play';
    const b = pl.ball.body;
    const sx = pad.x + ox, sz = pad.z - 9;
    b.setTranslation({ x: sx, y: c.heightAt(sx, sz) + 1.8, z: sz }, true);
    b.setLinvel({ x: (pad.x - sx) / 9 * sp, y: 0, z: sp }, true);
    let launched = false, oob = false, t = 0;
    for (; t < 60 * 12; t++) {
      g.step();
      for (const e of g.events) { if (e.t === 'pad' && e.k === 'ball') launched = true; if (e.t === 'oob') oob = true; }
      g.events.length = 0;
      if (launched && !pl.ball.pad && Math.hypot(b.linvel().x, b.linvel().z) < 0.5 && t > 300) break;
    }
    const p = b.translation();
    const onNext = c.maskAt(p.x, p.z) && Math.abs(p.y - 1.8 - c.heightAt(p.x, p.z)) < 0.6 && Math.abs(c.heightAt(p.x, p.z) - c.pads[i].to.y) < 1;
    check(launched && !oob && onNext, `pad ${i + 1}: ball at ${sp} m/s (offset ${ox}) landed at (${p.x.toFixed(0)}, ${p.z.toFixed(0)})`);
    g.free();
  }
}
console.log(failed ? `${failed} check(s) failed` : 'All Neon Nebula checks passed');
process.exit(failed ? 1 : 0);
