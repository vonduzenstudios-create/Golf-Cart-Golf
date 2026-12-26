// The Deep Sea holes (Kelp Forest, Lost City of Atlantis, The Midnight Zone, Belly of the Whale): every obstacle can be
// beaten but does not always let you by, and a simple robot golfer gets round in a sensible number of strokes.
// Pass a hole id to check only that hole, and `robot` or `parts` after it for only the golfer or only the obstacles. Coral Reef is in wild-test.js, the generic checks in course-test.js.
import { initPhysics, Game } from '../shared/sim.js';
import { COURSES } from '../shared/courses/index.js';
import { BALL } from '../shared/constants.js';
import { pointAlong } from '../shared/math.js';
import { alongPath, pathLen } from '../shared/courses/wild.js';

await initPhysics();
let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };
const [only, part] = process.argv.slice(2);

/** Launch a ball from `from` along a heading at a speed, the way a ram does, and follow it until it stops. */
function shot(c, from, yaw, speed, { startTick = 0, y, secs = 14 } = {}) {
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
function robot(c, route = c.path) {
  if (part === 'parts') return;
  // A path with a hop through a door is two legs: play each to its own end.
  const legs = c.hop ? [route.slice(0, c.hop + 1), route.slice(c.hop + 1)] : [route];
  const leg = (p) => legs.map((pts, i) => ({ pts, i, ...alongPath(p.x, p.z, pts) })).sort((a, b) => a.d - b.d)[0];
  const left = (p) => { const a = leg(p); return legs.slice(a.i).reduce((s, pts) => s + pathLen(pts), 0) - a.along + a.d * 1.1; };
  let at = { ...c.tee }, strokes = 0, tick = 0;
  const log = [];
  while (strokes < 15) {
    const a = leg(at), d = Math.hypot(c.hole.x - at.x, c.hole.z - at.z);
    const on = pointAlong(a.pts, a.along + 16), near = d < 22;
    const base = near ? Math.atan2(c.hole.x - at.x, c.hole.z - at.z) : Math.atan2(on.x - at.x, on.z - at.z);
    let best = null;
    for (const wait of [0, 120]) for (const sp of near ? [7, 11, 16] : [14, 22, 32, 45]) for (const da of [0, -0.12, 0.12, -0.35, 0.35, ...(near ? [] : [-0.8, 0.8])]) {
      if (best?.holed) break;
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
const timed = (c, n, every, from, yaw, sp, good) => Array.from({ length: n }, (_, k) => good(shot(c, from, yaw, sp, { startTick: k * every }))).filter(Boolean).length;
const some = (n, of, what) => check(n > 0 && n < of, `${what} (${n} of ${of} shots get by)`);
const DEG = Math.PI / 180;

const at = (r) => `${r.x.toFixed(0)},${r.z.toFixed(0)}`;
const near = (r, p, d) => !r.oob && Math.hypot(r.x - p.x, r.z - p.z) < d;

const tests = {
  kelp(c) {
    some(timed(c, 10, 27, { x: 0, z: 86 }, 0, 26, (r) => r.z > 138), 10, 'the morays');
    check(timed(c, 6, 45, { x: 34, z: 74 }, 50 * DEG, 20, (r) => !r.oob && r.x > 40) === 6, 'the loop is safe at any moment');
    some(timed(c, 10, 31, { x: 3, z: 142 }, 0.1, 30, (r) => r.z > 176 || Math.abs(r.x) > 14), 10, 'the crabs');
    some(timed(c, 12, 30, { x: -26, z: 166 }, -90 * DEG, 30, (r) => r.x < -70), 12, 'the kelp gates');
    const spiral = [10, 16, 22, 28, 36, 44].map((s) => [s, shot(c, { x: c.run.x, z: 122 }, 180 * DEG, s)]);
    console.log('    shell:', spiral.map(([s, r]) => `${s}: ${r.holed ? 'in' : at(r)}`).join('; '));
    check(spiral.some(([, r]) => r.holed || near(r, c.hole, 8)) && !spiral[0][1].holed, 'a firm shot winds its way into the middle of the shell');
    robot(c);
  },
  atlantis(c) {
    const straight = shot(c, { x: 0, z: 14 }, 0, 40);
    check(straight.z < 60, `the toppled columns stop a straight shot (${at(straight)})`);
    for (const d of c.doors) {
      const r = shot(c, { x: d.x, z: 149 }, 0, 16), p = c.portals.find((q) => q.id === d.id);
      check(r.portal === 1 && !r.oob && Math.hypot(r.x - p.to.x, r.z - p.to.z) < 60, `the ${d.id} door leads where it should (${at(r)})`);
    }
    const walk = (da, z) => shot(c, { x: c.aqua.x, z }, da * DEG, 34);
    check(!walk(0, 130).oob, `a straight shot stays on the aqueduct (${at(walk(0, 130))})`);
    check(walk(9, 130).oob && walk(-9, 130).oob, 'a crooked one falls off');
    some(timed(c, 9, 38, { x: c.garden.x, z: 230 }, 0, 26, (r) => r.z > 256), 9, 'the trident');
    some(timed(c, 20, 53, { x: c.arena.x + 23, z: c.arena.z }, -90 * DEG, 20, (r) => near(r, c.hole, 9.4)), 20, 'the rings');
    robot(c);
  },
  trench(c) {
    check(shot(c, { x: 0, z: 22 }, 14 * DEG, 24).oob && !shot(c, { x: -4, z: 22 }, 0, 22).oob, 'the bites in the first ledge punish a crooked shot only');
    some(timed(c, 10, 26, { x: 0, z: 68 }, 0, 20, (r) => r.portal === 1), 10, 'the lure');
    some(timed(c, 10, 31, { x: c.ledge.x, z: 88 }, 0, 26, (r) => !r.oob && r.z > 130), 10, 'the isopods');
    for (const p of c.pads) {
      const r = shot(c, { x: p.x, z: p.z - 5 }, 0, 9);
      check(r.pads === 1 && near(r, p.to, 16), `the ${p.id} vent throws a ball over the Abyss (${at(r)})`);
    }
    const roll = [-6, -3, 0, 3, 6].map((dz) => [dz, shot(c, { x: -36, z: c.crater.z + dz }, -90 * DEG, 16)]);
    check(roll.filter(([, r]) => r.holed || near(r, c.hole, 9)).length >= 3 && !roll[2][1].holed, `the crater gathers a ball played round the tube worms (${roll.map(([s, r]) => `${s}: ${r.holed ? 'in' : at(r)}`).join('; ')})`);
    robot(c);
  },
  whale(c) {
    const chin = [8, 14, 22, 30].map((s) => [s, shot(c, { x: 0, z: 32 }, 0, s)]);
    check(chin[0][1].z < c.chin.z && chin.at(-1)[1].z > 52, `the chin wants some pace (${chin.map(([s, r]) => `${s}: ${at(r)}`).join('; ')})`);
    some(timed(c, 10, 25, { x: 0, z: 80 }, 0, 26, (r) => r.z > 104), 10, 'the tonsil');
    check(shot(c, { x: -8, z: 120 }, -8 * DEG, 26).oob, 'the acid eats a ball that misses the plank');
    some(timed(c, 10, 33, { x: 0, z: 122 }, 0, 34, (r) => r.trail.some((p) => p[2] > 168)), 10, 'the plank and its barrel');
    const heart = shot(c, { x: 0, z: 176 }, 0, 20);
    check(heart.z < c.heart.z, `the heart throws a straight ball back (${at(heart)})`);
    const blow = shot(c, { x: c.pads[0].x, z: c.pads[0].z - 6 }, 0, 9);
    check(blow.pads === 1 && near(blow, c.pads[0].to, 16), `the blowhole shoots a ball out of the whale (${at(blow)})`);
    some(timed(c, 10, 31, { x: -14, z: c.end.z }, -90 * DEG, 26, (r) => r.x < -52), 10, 'the tail');
    some(timed(c, 10, 31, { x: c.green.x, z: 274 }, 180 * DEG, 18, (r) => r.z < 254), 10, 'the calf');
    robot(c);
  },
};
for (const [id, run] of Object.entries(tests)) {
  if (only && only !== id) continue;
  const c = COURSES.find((k) => k.id === id);
  console.log(`${c.name} (par ${c.par}, ${c.length} m, ${c.decks.length} colliders, ${c.props.length} props)`);
  if (part === 'robot') robot(c); else run(c);
}
console.log(failed ? `${failed} check(s) failed` : 'All deep sea hole checks passed');
process.exit(failed ? 1 : 0);
