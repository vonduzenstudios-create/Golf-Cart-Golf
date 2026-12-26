// Shared by the mini golf hole tests: launch single balls at a hole's set pieces, and play it with a simple robot golfer.
import { Game } from '../shared/sim.js';
import { BALL } from '../shared/constants.js';
import { pointAlong } from '../shared/math.js';
import { alongPath, pathLen } from '../shared/courses/wild.js';

let failed = 0;
export const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };
export const DEG = Math.PI / 180;

/** Launch a ball from `from` along a heading at a speed, the way a ram does, and follow it until it stops. */
export function shot(c, from, yaw, speed, { startTick = 0, y, secs = 14 } = {}) {
  const g = new Game(c, { mode: 'solo' });
  const p = g.addPlayer('a', 1), b = p.ball;
  g.rules.phase = 'play'; g.rules.turn = 'a'; g.rules.turnPhase = 'flight';
  g.tick = startTick;
  g.lockBall(b, false);
  b.body.setTranslation({ x: from.x, y: y ?? c.heightAt(from.x, from.z) + BALL.radius, z: from.z }, true);
  // The same loft and spin as Game.applyHit for a level ram.
  const loft = (0.1 + 0.34 * Math.max(0, Math.min(1, (speed - 8) / 30))) * (c.loft ?? 1), l = Math.hypot(1, loft);
  b.body.setLinvel({ x: (Math.sin(yaw) / l) * speed, y: (loft / l) * speed, z: (Math.cos(yaw) / l) * speed }, true);
  b.body.setAngvel({ x: (Math.cos(yaw) * speed * 0.6) / BALL.radius, y: 0, z: (-Math.sin(yaw) * speed * 0.6) / BALL.radius }, true);
  b.lastRest = { x: from.x, y: from.y ?? 0, z: from.z };
  const r = { holed: false, oob: false, pads: 0, portal: 0, trail: [], rest: false };
  for (let t = 0; t < 60 * secs; t++) {
    g.step();
    const q = b.body.translation();
    if (t % 4 === 0) r.trail.push([q.x, q.y, q.z]);
    for (const e of g.events) { if (e.t === 'holed') r.holed = true; if (e.t === 'oob') r.oob = true; if (e.t === 'pad') r.pads++; if (e.t === 'portal') r.portal++; if (e.t === 'rest') r.rest = true; }
    g.events.length = 0;
    if (r.holed || r.oob || r.rest) break;
  }
  const q = b.body.translation();
  r.x = q.x; r.z = q.z; r.y = q.y;
  g.free();
  return r;
}

/**
 * Plays a hole by trying a fan of shots each turn, at a couple of moments in the obstacles' cycles, and keeping the one
 * that leaves the least of `route` to go. It aims by trial, so its score is what a careful player could do.
 */
export function robot(c, route = c.path) {
  const L = pathLen(route);
  const left = (p) => { const a = alongPath(p.x, p.z, route); return L - a.along + a.d * 1.1; };
  let at = { ...c.tee }, strokes = 0, tick = 0;
  const log = [];
  while (strokes < 15) {
    const a = alongPath(at.x, at.z, route), d = Math.hypot(c.hole.x - at.x, c.hole.z - at.z);
    const on = pointAlong(route, a.along + 16), near = d < 22;
    const base = near ? Math.atan2(c.hole.x - at.x, c.hole.z - at.z) : Math.atan2(on.x - at.x, on.z - at.z);
    let best = null;
    for (const wait of [0, 100]) for (const sp of near ? [7, 11, 16] : [14, 22, 32, 45]) for (const da of [0, -0.12, 0.12, -0.35, 0.35, ...(near ? [] : [-0.8, 0.8])]) {
      const r = shot(c, at, base + da, sp, { startTick: tick + wait });
      const score = r.holed ? -100 : r.oob ? 1e4 : left(r);
      if (!best || score < best.score) best = { ...r, score, sp };
    }
    strokes += best.oob ? 2 : 1;
    tick += 700;
    log.push(best.holed ? 'in' : `${best.x.toFixed(0)},${best.z.toFixed(0)}${best.portal ? ' (tunnel)' : best.pads ? ' (pad)' : ''}`);
    if (best.holed) break;
    if (!best.oob) at = { x: best.x, z: best.z, y: best.y };
  }
  check(log.at(-1) === 'in' && strokes <= c.par + 2 && strokes >= c.par - 2, `the robot golfer holes out in ${strokes} (par ${c.par}): ${log.join(' > ')}`);
}
/** How many of n shots at different moments pass `good`. */
export const timed = (c, n, every, from, yaw, sp, good) => Array.from({ length: n }, (_, k) => good(shot(c, from, yaw, sp, { startTick: k * every }))).filter(Boolean).length;
export const some = (n, of, what) => check(n > 0 && n < of, `${what} (${n} of ${of} shots get by)`);

/** Runs { holeId: (course) => checks }, or only the hole named on the command line, and exits with the result. */
export function runHoles(tests, courseById) {
  const only = process.argv[2];
  for (const [id, run] of Object.entries(tests)) {
    if (only && only !== id) continue;
    const c = courseById(id);
    console.log(`${c.name} (par ${c.par}, ${c.length} m, ${c.decks.length} colliders, ${c.props.length} props)`);
    run(c);
  }
  console.log(failed ? `${failed} check(s) failed` : 'All hole checks passed');
  process.exit(failed ? 1 : 0);
}
