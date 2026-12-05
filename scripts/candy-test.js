// Checks the Candy Land mini golf hole: a flat cup and tee, a cart that can drive the lane past the gumdrops and
// over the frosting ramp to the green, rails that bounce a ball back into the lane, gates for carts, and gumdrops that bounce the ball.
import { initPhysics, Game } from '../shared/sim.js';
import { COURSES, COURSE_SETS } from '../shared/courses/index.js';
import { pointAlong } from '../shared/math.js';
import { laneOutAt } from '../shared/courses/candy.js';

await initPhysics();
let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };
const polyLen = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
// Solo rounds open with a countdown that freezes carts and balls; run it out first.
const warm = (g) => { for (let t = 0; t < 60 * 3.3; t++) { g.step(); g.events.length = 0; } };
// Sets a ball rolling (spinning to match) so it does not lose speed skidding.
const roll = (b, vx, vz) => { b.setLinvel({ x: vx, y: 0, z: vz }, true); b.setAngvel({ x: vz / 1.8, y: 0, z: -vx / 1.8 }, true); };
const idle = { throttle: 0, steer: 0, pitch: 0, roll: 0, jump: false, boost: false, brake: false, reset: false, horn: false };

const c = COURSES.find((k) => k.id === 'candy');
const set = COURSE_SETS.find((s) => s.id === 'minigolf');
check(!!c && set && set.holes.includes(COURSES.indexOf(c)), 'Candy Land is in the Mini Golf course set');
console.log(`${c.name} (par ${c.par}, ${c.length} m, ${c.props.length} props)`);
const h = c.hole;
let dev = 0;
for (let a = 0; a < 8; a++) dev = Math.max(dev, Math.abs(c.heightAt(h.x + Math.cos(a) * 3, h.z + Math.sin(a) * 3) - h.y));
check(dev < 0.25, `cup sits on a flat spot (${dev.toFixed(2)} m)`);
let teeDev = 0;
for (const dx of [-7.8, -2.6, 2.6, 7.8]) for (const dz of [0, -11]) teeDev = Math.max(teeDev, Math.abs(c.heightAt(c.tee.x + dx, c.tee.z + dz) - c.heightAt(c.tee.x, c.tee.z)));
check(teeDev < 0.3, `tee box is level (${teeDev.toFixed(2)} m)`);

// Drive the lane from the tee to the green.
{
  const g = new Game(c, { mode: 'solo' });
  const p = g.addPlayer('a', 1);
  p.ball.body.setTranslation({ x: 60, y: 40, z: -60 }, true); // out of the way
  const route = [[c.tee.x, c.tee.z - 11], ...c.cartPath];
  const L = polyLen(route);
  let along = 0, reached = false, respawns = 0, t = 0;
  for (; t < 60 * 90 && !reached; t++) {
    const b = p.cart.body, pos = b.translation(), q = b.rotation();
    const fwd = { x: 2 * (q.x * q.z + q.w * q.y), z: 1 - 2 * (q.x * q.x + q.y * q.y) };
    while (along < L) { const w = pointAlong(route, along); if (Math.hypot(w.x - pos.x, w.z - pos.z) > 7) break; along += 2; }
    const tgt = pointAlong(route, Math.min(L, along));
    const want = Math.atan2(tgt.x - pos.x, tgt.z - pos.z), have = Math.atan2(fwd.x, fwd.z);
    let d = want - have; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    g.setInput('a', { ...idle, throttle: Math.abs(d) > 0.8 ? 0.4 : 0.75, steer: Math.max(-1, Math.min(1, -d * 2.5)) });
    g.step();
    for (const e of g.events) if (e.t === 'respawn') respawns++;
    g.events.length = 0;
    if (along >= L - 1 && Math.hypot(pos.x - route.at(-1)[0], pos.z - route.at(-1)[1]) < 10) reached = true;
  }
  check(reached && respawns === 0, `cart drove the lane over the ramp to the green in ${(t / 60).toFixed(0)} s (${respawns} respawns, ${Math.round(along)}/${Math.round(L)} m)`);
  g.free();
}

// A cart can drive out of the lane through a gap in the rails.
{
  const g = new Game(c, { mode: 'solo' });
  const p = g.addPlayer('a', 1);
  warm(g);
  p.ball.body.setTranslation({ x: 60, y: 40, z: -60 }, true);
  let maxX = -99;
  const target = (pos) => (pos.z < 8 ? { x: 0, z: 9 } : { x: 24, z: 20 });
  for (let t = 0; t < 60 * 8; t++) {
    const b = p.cart.body, pos = b.translation(), q = b.rotation();
    maxX = Math.max(maxX, pos.x);
    const fwd = { x: 2 * (q.x * q.z + q.w * q.y), z: 1 - 2 * (q.x * q.x + q.y * q.y) };
    const tg = target(pos);
    let d = Math.atan2(tg.x - pos.x, tg.z - pos.z) - Math.atan2(fwd.x, fwd.z);
    while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    g.setInput('a', { ...idle, throttle: Math.abs(d) > 0.8 ? 0.4 : 0.7, steer: Math.max(-1, Math.min(1, -d * 2.5)) });
    g.step(); g.events.length = 0;
  }
  check(maxX > 16, `cart drove out through a gate in the rails (reached x = ${maxX.toFixed(1)}, rail at 12.5)`);
  g.free();
}

// A ball rolled hard into a bank climbs it and comes back into the lane, like a mini golf wall.
for (const [x, z, vx, vz] of [[4, 24, 26, 4], [-4, 52, -30, 2], [-26, 140, 24, 8], [-30, 172, -26, -2]]) {
  const g = new Game(c, { mode: 'solo' });
  const p = g.addPlayer('a', 1);
  warm(g);
  p.cart.body.setTranslation({ x: 0, y: 5, z: -10 }, true);
  const b = p.ball.body;
  g.lockBall(p.ball, false);
  b.setTranslation({ x, y: c.heightAt(x, z) + 1.85, z }, true);
  roll(b, vx, vz);
  for (let t = 0; t < 60 * 3; t++) { g.step(); g.events.length = 0; }
  const q = b.translation();
  check(laneOutAt(q.x, q.z) < 0, `ball sent at ${Math.round(Math.hypot(vx, vz))} m/s into the rail bounced back into the lane (now ${q.x.toFixed(1)}, ${q.z.toFixed(1)})`);
  g.free();
}

// A ball rolled at a gumdrop bounces off it.
{
  const g = new Game(c, { mode: 'solo' });
  const p = g.addPlayer('a', 1);
  warm(g);
  p.cart.body.setTranslation({ x: 0, y: 5, z: -10 }, true);
  const b = p.ball.body;
  g.lockBall(p.ball, false);
  b.setTranslation({ x: 0, y: 1.9, z: 30 }, true);
  roll(b, 0, 22);
  let minVz = Infinity;
  for (let t = 0; t < 60 * 2; t++) { g.step(); g.events.length = 0; minVz = Math.min(minVz, b.linvel().z); }
  check(minVz < -2, `ball bounced back off the middle gumdrop (vz ${minVz.toFixed(1)} m/s)`);
  g.free();
}

// A fast ball up the frosting ramp takes off at the lip.
{
  const g = new Game(c, { mode: 'solo' });
  const p = g.addPlayer('a', 1);
  warm(g);
  p.cart.body.setTranslation({ x: 0, y: 5, z: -10 }, true);
  const b = p.ball.body;
  g.lockBall(p.ball, false);
  b.setTranslation({ x: 0, y: 1.9, z: 62 }, true);
  roll(b, 0, 38);
  let air = 0;
  for (let t = 0; t < 60 * 4; t++) { g.step(); g.events.length = 0; const q = b.translation(); if (q.y - 1.8 - c.heightAt(q.x, q.z) > 1.5) air++; }
  check(air > 15, `ball flew off the ramp lip (${(air / 60).toFixed(2)} s in the air)`);
  g.free();
}

console.log(failed ? `${failed} check(s) failed` : 'All Candy Land checks passed');
process.exit(failed ? 1 : 0);
