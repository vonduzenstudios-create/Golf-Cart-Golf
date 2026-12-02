// Headless smoke test of the simulation: drives a cart into its ball on every hole and checks the rules.
import { initPhysics, Game } from '../shared/sim.js';
import { COURSES } from '../shared/courses/index.js';

await initPhysics();
let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };
const input = (o = {}) => ({ throttle: 0, steer: 0, pitch: 0, roll: 0, jump: false, boost: false, brake: false, reset: false, ...o });

for (const course of COURSES) {
  console.log(course.name);
  const t0 = performance.now();
  const g = new Game(course, { mode: 'solo' });
  const p = g.addPlayer('a', 1);
  let hit = null, rested = null, maxSpeed = 0, steps = 0;
  for (let i = 0; i < 60 * 40 && !rested; i++) {
    g.setInput('a', input({ throttle: hit ? 0 : 1, pitch: hit ? 0 : 1 }));
    g.step(); steps++;
    const v = p.cart.body.linvel();
    maxSpeed = Math.max(maxSpeed, Math.hypot(v.x, v.y, v.z));
    for (const e of g.events) { if (e.t === 'hit') hit = e; if (e.t === 'rest' || e.t === 'oob' || e.t === 'holed') rested = e; }
    g.events.length = 0;
  }
  const ms = (performance.now() - t0) / steps;
  const bp = p.ball.body.translation();
  check(!!hit, `cart rammed the ball (ball speed ${hit && hit.v})`);
  check(!!rested, `ball came to rest: ${rested && rested.t}, travelled ${Math.hypot(bp.x - course.tee.x, bp.z - course.tee.z).toFixed(1)} m, ${rested && rested.d} m from hole`);
  check(g.rules.strokes.a === 1, `stroke counted (${g.rules.strokes.a})`);
  check(maxSpeed > 8 && maxSpeed < 47, `cart top speed sane (${maxSpeed.toFixed(1)} m/s)`);
  check(ms < 2, `step cost ${ms.toFixed(3)} ms`);
  // snapshot round trip
  const snap = JSON.parse(JSON.stringify(g.serialize()));
  const g2 = new Game(course, { mode: 'solo', authoritative: false });
  g2.addPlayer('a', 1); g2.applyState(snap);
  const a = g2.players.get('a').cart.body.translation(), b = p.cart.body.translation();
  check(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.01, 'snapshot restores state');
  g.free(); g2.free();
}

// Chaos: two carts, first ball in wins.
{
  console.log('Chaos mode');
  const g = new Game(COURSES[0], { mode: 'chaos' });
  g.addPlayer('a', 1); g.addPlayer('b', 2);
  for (let i = 0; i < 60 * 8; i++) { g.setInput('a', input({ throttle: 1 })); g.setInput('b', input({ throttle: 1, boost: true })); g.step(); }
  check(g.rules.phase === 'play', 'in play after countdown');
  check(g.rules.strokes.a >= 1 && g.rules.strokes.b >= 1, `both carts hit (${JSON.stringify(g.rules.strokes)})`);
  const b = g.players.get('a').ball;
  b.body.setTranslation({ x: g.course.hole.x, y: g.course.hole.y + 1.9, z: g.course.hole.z }, true);
  b.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
  for (let i = 0; i < 10; i++) g.step();
  check(g.rules.phase === 'done' && g.rules.winner === 'a', 'first ball in the hole wins');
}
console.log(failed ? `${failed} check(s) failed` : 'All checks passed');
process.exit(failed ? 1 : 0);
