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
  let hit = null, rested = null, maxSpeed = 0, steps = 0, slowFor = 0;
  for (let i = 0; i < 60 * 40 && !rested; i++) {
    g.setInput('a', input({ throttle: hit ? 0 : 1, pitch: hit ? 0 : 1 }));
    g.step(); steps++;
    const v = p.cart.body.linvel();
    maxSpeed = Math.max(maxSpeed, Math.hypot(v.x, v.y, v.z));
    for (const e of g.events) { if (e.t === 'hit') hit = e; if (e.t === 'rest' || e.t === 'oob' || e.t === 'holed') rested = e; }
    if (hit && !rested) { const bv = p.ball.body.linvel(); if (p.ball.grounded && Math.hypot(bv.x, bv.y, bv.z) < 4) slowFor += 1 / 60; }
    g.events.length = 0;
  }
  const ms = (performance.now() - t0) / steps;
  const bp = p.ball.body.translation();
  check(!!hit, `cart rammed the ball (ball speed ${hit && hit.v})`);
  check(!!rested, `ball came to rest: ${rested && rested.t}, travelled ${Math.hypot(bp.x - course.tee.x, bp.z - course.tee.z).toFixed(1)} m, ${rested && rested.d} m from hole`);
  // A shot that goes out of bounds (into a trench or lava) costs a penalty stroke on top.
  const want = rested && rested.t === 'oob' ? 2 : 1;
  check(g.rules.strokes.a === want, `stroke counted (${g.rules.strokes.a} of ${want})`);
  if (rested && rested.t === 'rest') check(slowFor < 2.6, `ball settled promptly once it slowed down (${slowFor.toFixed(2)} s under 4 m/s)`);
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
// Classic: nobody is teleported to their ball, everyone can drive at any time, only the active player's ram counts.
{
  console.log('Classic mode: driving to the ball');
  const g = new Game(COURSES[0], { mode: 'classic' });
  const A = g.addPlayer('a', 1), B = g.addPlayer('b', 2);
  const pos = (p) => { const t = p.cart.body.translation(); return { x: t.x, y: t.y, z: t.z }; };
  let last = { a: pos(A), b: pos(B) }, maxJump = 0, turns = [], rests = 0, bMoved = 0;
  const bStart = pos(B);
  let aHit = false, bStrokesDuringA = 0, secondTurnAt = null, cartAtRest = null, cartAtTurn = null;
  for (let i = 0; i < 60 * 60 && turns.length < 2; i++) {
    const turn = g.rules.turn;
    // The active player drives straight at their ball; the other one always drives straight through theirs.
    g.setInput('a', input({ throttle: turn === 'a' && g.rules.turnPhase === 'aim' && !aHit ? 1 : 0 }));
    g.setInput('b', input({ throttle: turns.length < 2 ? 1 : 0 }));
    g.step();
    for (const p of [A, B]) {
      const n = pos(p), o = last[p.id];
      maxJump = Math.max(maxJump, Math.hypot(n.x - o.x, n.y - o.y, n.z - o.z));
      last[p.id] = n;
    }
    for (const e of g.events) {
      if (e.t === 'hit' && e.id === 'a') aHit = true;
      if (e.t === 'rest') { rests++; cartAtRest = pos(A); }
      if (e.t === 'turn') { turns.push(e.id); if (turns.length === 2) { secondTurnAt = i; cartAtTurn = pos(A); bStrokesDuringA = g.rules.strokes.b || 0; } }
    }
    g.events.length = 0;
    const b = pos(B); bMoved = Math.max(bMoved, Math.hypot(b.x - bStart.x, b.z - bStart.z));
  }
  check(turns[0] === 'a' && aHit && rests >= 1, `first player hit and the ball came to rest (turns ${turns.join(',')})`);
  check(bMoved > 20, `waiting player drove freely during the other turn (${bMoved.toFixed(1)} m)`);
  check(bStrokesDuringA === 0, `waiting player driving through their ball cost no stroke (${bStrokesDuringA})`);
  check(turns.length >= 2 && turns[1] === 'b', `farthest from the hole plays next (${turns[1]})`);
  check(maxJump < 1.5, `no cart was teleported (largest single-step move ${maxJump.toFixed(2)} m)`);
  check(cartAtRest && cartAtTurn && secondTurnAt !== null, 'turn hand-over observed');
  // b's cart is past its ball now; it must turn round and come back for the ram to count.
  const bb = B.ball.body.translation();
  let bHit = false, slow = 0, backUp = 0;
  for (let i = 0; i < 60 * 40 && !bHit; i++) {
    const t = B.cart.body.translation(), q = B.cart.body.rotation();
    const fx = 2 * (q.x * q.z + q.w * q.y), fz = 1 - 2 * (q.x * q.x + q.y * q.y);
    const dx = bb.x - t.x, dz = bb.z - t.z;
    const cross = fx * dz - fz * dx, dotp = fx * dx + fz * dz;
    // Like a player would, back away when wedged against a rock, log or tree.
    const v = B.cart.body.linvel();
    slow = Math.hypot(v.x, v.z) < 0.6 ? slow + 1 : 0;
    if (slow > 40) { backUp = 80; slow = 0; }
    if (backUp > 0) { backUp--; g.setInput('b', input({ throttle: -1, steer: -0.6 })); }
    else g.setInput('b', input({ throttle: 1, steer: dotp < 0 ? 1 : Math.max(-1, Math.min(1, cross * 0.3)) }));
    g.step();
    if (g.events.some((e) => e.t === 'hit' && e.id === 'b')) bHit = true;
    g.events.length = 0;
  }
  check(bHit && g.rules.strokes.b === 1, `second player drove back to their ball and hit it (strokes ${JSON.stringify(g.rules.strokes)})`);
  g.free();
}
// Classic: a rolling ball that runs into a waiting ball knocks it away, and the turn waits for both to stop.
{
  console.log('Classic mode: ball knocks ball');
  const course = COURSES[0];
  const g = new Game(course, { mode: 'classic' });
  const A = g.addPlayer('a', 1), B = g.addPlayer('b', 2);
  for (let i = 0; i < 60 * 6 && g.rules.turn !== 'a'; i++) g.step();
  g.events.length = 0;
  // Put b's ball 10 m ahead of a's on flat ground, and send a's ball at it as if it had just been rammed.
  const x = course.tee.x, z = course.tee.z + 30, y = course.heightAt(x, z) + 2.2;
  B.ball.body.setTranslation({ x, y: course.heightAt(x, z + 10) + 2.2, z: z + 10 }, true);
  for (let i = 0; i < 30; i++) g.step();
  g.lockBall(A.ball, false);
  A.ball.body.setTranslation({ x, y, z }, true);
  A.ball.body.setLinvel({ x: 0, y: 0, z: 30 }, true);
  g.rules.turnPhase = 'flight'; g.flightT = 0;
  const bStart = { ...B.ball.body.translation() };
  let knock = null, restIds = [], turnAfter = null, bLockedWhileAMoving = true;
  for (let i = 0; i < 60 * 30 && !turnAfter; i++) {
    g.step();
    for (const e of g.events) {
      if (e.t === 'knock') knock = e;
      if (e.t === 'rest') restIds.push(e.id);
      if (e.t === 'turn') turnAfter = e.id;
    }
    g.events.length = 0;
    if (g.rules.turnPhase === 'wait' && !B.ball.locked) bLockedWhileAMoving = false;
  }
  const bEnd = B.ball.body.translation();
  const moved = Math.hypot(bEnd.x - bStart.x, bEnd.z - bStart.z);
  check(!!knock && knock.id === 'a' && knock.ball === 'b', `ball hit the waiting ball (${JSON.stringify(knock)})`);
  check(moved > 3, `waiting ball was knocked away (${moved.toFixed(1)} m)`);
  check(restIds.includes('a') && restIds.includes('b'), `both balls came to rest before the turn ended (${restIds.join(',')})`);
  check(B.ball.locked && A.ball.locked && bLockedWhileAMoving, 'both balls locked again for the next turn');
  check(!g.rules.strokes.b, `knocked player was not charged a stroke (${JSON.stringify(g.rules.strokes)})`);
  g.free();
}
// Together: classic stroke play, but every player plays their own ball at the same time and nothing collides.
{
  console.log('Together mode');
  const g = new Game(COURSES[0], { mode: 'together' });
  const A = g.addPlayer('a', 1), B = g.addPlayer('b', 2);
  const hits = [], rests = [], turns = [];
  for (let i = 0; i < 60 * 30 && rests.length < 2; i++) {
    for (const id of ['a', 'b']) g.setInput(id, input({ throttle: hits.some((h) => h.id === id) ? 0 : 1, pitch: 1 }));
    g.step();
    for (const e of g.events) { if (e.t === 'hit') hits.push({ ...e, i }); if (e.t === 'rest' || e.t === 'oob') rests.push(e); if (e.t === 'turn') turns.push(e.id); }
    g.events.length = 0;
  }
  check(turns.slice(0, 2).sort().join() === 'a,b', `both players get their first shot at the go (${turns.join(',')})`);
  check(hits.length === 2 && hits[0].id !== hits[1].id && Math.abs(hits[0].i - hits[1].i) < 30, `both rammed their balls at the same time (ticks ${hits.map((h) => h.i).join(', ')})`);
  check(g.rules.strokes.a === 1 && g.rules.strokes.b === 1, `each counts their own strokes (${JSON.stringify(g.rules.strokes)})`);
  check(rests.length === 2, `both balls came to rest (${rests.map((e) => e.t).join(',')})`);
  for (let i = 0; i < 60; i++) { g.setInput('a', input()); g.setInput('b', input()); g.step(); }
  g.events.length = 0;
  check(g.shotPhase('a') === 'aim' && g.shotPhase('b') === 'aim', `both balls are live again (${g.shotPhase('a')}, ${g.shotPhase('b')})`);
  // A ram only counts on your own ball: park B's ball in front of A's cart.
  const ca = A.cart.body.translation();
  B.ball.body.setTranslation({ x: ca.x, y: ca.y + 1, z: ca.z + 6 }, true);
  for (let i = 0; i < 90; i++) { g.setInput('a', input({ throttle: 1 })); g.setInput('b', input()); g.step(); }
  check((g.rules.strokes.b || 0) === 1 && !g.events.some((e) => e.t === 'hit' && e.ball === 'b'), 'driving into another player\'s ball costs nothing');
  g.events.length = 0;
  // The two balls pass through each other.
  const h = g.course.hole, spot = { x: h.x + 30, z: h.z };
  for (const p of [A, B]) { g.lockBall(p.ball, false); p.ball.body.setTranslation({ x: spot.x, y: g.course.heightAt(spot.x, spot.z) + 2.5, z: spot.z }, true); p.ball.body.setLinvel({ x: 0, y: 0, z: 0 }, true); }
  for (let i = 0; i < 20; i++) g.step();
  const pa = A.ball.body.translation(), pb = B.ball.body.translation();
  check(Math.hypot(pa.x - pb.x, pa.z - pb.z) < 0.5, `balls do not collide with each other (${Math.hypot(pa.x - pb.x, pa.z - pb.z).toFixed(2)} m apart)`);
  // Snapshot carries each player's phase and clock.
  const snap = JSON.parse(JSON.stringify(g.serialize()));
  const g2 = new Game(COURSES[0], { mode: 'together', authoritative: false });
  g2.addPlayer('a', 1); g2.addPlayer('b', 2); g2.applyState(snap);
  check(g2.shotPhase('a') === g.shotPhase('a') && Math.abs(g2.rules.pc.b - g.rules.pc.b) < 0.11, 'snapshot restores per-player shot state');
  g2.free();
  // The hole ends only when everyone has holed out.
  const sink = (p) => { g.lockBall(p.ball, false); p.ball.body.setTranslation({ x: h.x, y: h.y + 1.9, z: h.z }, true); p.ball.body.setLinvel({ x: 0, y: 0, z: 0 }, true); for (let i = 0; i < 15; i++) g.step(); };
  sink(A);
  check(g.rules.done.a === 1 && g.rules.phase === 'play', 'first player holed out, hole still in play for the other');
  sink(B);
  check(g.rules.done.b === 1 && g.rules.phase === 'done', 'hole ends once everyone is in');
  g.free();
}
console.log(failed ? `${failed} check(s) failed` : 'All checks passed');
process.exit(failed ? 1 : 0);
