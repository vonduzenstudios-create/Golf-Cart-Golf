// Wild nature mini golf holes (Magma Mountain, Coral Reef, Crystal Cavern, Dinosaur Valley): the set piece of each hole
// does what it is there for, and a simple robot golfer can get round every one of them in a sensible number of strokes.
// Pass a hole id to check only that hole. The generic checks (flat cup, level tee, cart path) are in course-test.js.
import { initPhysics, Game } from '../shared/sim.js';
import { COURSES } from '../shared/courses/index.js';
import { BALL } from '../shared/constants.js';
import { alongPath, pathLen } from '../shared/courses/wild.js';

await initPhysics();
let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };
const only = process.argv[2];

/** Launch a ball from `from` along a heading at a speed, the way a ram does, and follow it until it stops. */
function shot(c, from, yaw, speed, { startTick = 0, y, secs = 14 } = {}) {
  const g = new Game(c, { mode: 'solo' });
  const p = g.addPlayer('a', 1), b = p.ball;
  g.rules.phase = 'play'; g.rules.turn = 'a'; g.rules.turnPhase = 'flight';
  g.tick = startTick;
  g.lockBall(b, false);
  b.body.setTranslation({ x: from.x, y: y ?? c.heightAt(from.x, from.z) + BALL.radius, z: from.z }, true);
  // The same loft and spin as Game.applyHit for a level ram.
  const loft = 0.1 + 0.34 * Math.max(0, Math.min(1, (speed - 8) / 30)), l = Math.hypot(1, loft);
  b.body.setLinvel({ x: (Math.sin(yaw) / l) * speed, y: (loft / l) * speed, z: (Math.cos(yaw) / l) * speed }, true);
  b.body.setAngvel({ x: (Math.cos(yaw) * speed * 0.6) / BALL.radius, y: 0, z: (-Math.sin(yaw) * speed * 0.6) / BALL.radius }, true);
  b.lastRest = { x: from.x, y: from.y ?? 0, z: from.z };
  const r = { holed: false, oob: false, pads: 0, trail: [], rest: false };
  for (let t = 0; t < 60 * secs; t++) {
    g.step();
    const q = b.body.translation();
    if (t % 4 === 0) r.trail.push([q.x, q.y, q.z]);
    for (const e of g.events) { if (e.t === 'holed') r.holed = true; if (e.t === 'oob') r.oob = true; if (e.t === 'pad') r.pads++; if (e.t === 'rest') r.rest = true; }
    g.events.length = 0;
    if (r.holed || r.oob || r.rest) break;
  }
  const q = b.body.translation();
  r.x = q.x; r.z = q.z; r.y = q.y;
  g.free();
  return r;
}

/** Plays a hole by trying a fan of shots each turn and keeping the one that leaves the least of `route` to go. */
function robot(c, route) {
  const L = pathLen(route);
  const left = (p) => { const a = alongPath(p.x, p.z, route); return L - a.along + a.d * 1.2; };
  let at = { ...c.tee }, strokes = 0;
  const log = [];
  while (strokes < 9) {
    const a = alongPath(at.x, at.z, route), d = Math.hypot(c.hole.x - at.x, c.hole.z - at.z);
    const ahead = alongPath(at.x + a.tx * 14 + (a.x - at.x), at.z + a.tz * 14 + (a.z - at.z), route);
    const base = d < 25 ? Math.atan2(c.hole.x - at.x, c.hole.z - at.z) : Math.atan2(ahead.x - at.x, ahead.z - at.z);
    let best = null;
    for (const sp of d < 25 ? [7, 10, 14, 19] : [16, 25, 36, 47]) for (const da of [0, -0.12, 0.12, -0.3, 0.3]) {
      const r = shot(c, at, base + da, sp);
      const score = r.holed ? -100 : r.oob ? 1e4 : left(r);
      if (!best || score < best.score) best = { ...r, score, sp };
    }
    strokes += best.oob ? 2 : 1;
    log.push(best.holed ? 'in' : `${best.x.toFixed(0)},${best.z.toFixed(0)}`);
    if (best.holed) break;
    if (!best.oob) at = { x: best.x, z: best.z, y: best.y };
  }
  const max = c.par + 2;
  check(log.at(-1) === 'in' && strokes <= max, `the robot golfer holes out in ${strokes} (par ${c.par}): ${log.join(' > ')}`);
}

const tests = {
  volcano(c) {
    const lava = shot(c, { x: 0, z: 30 }, 0.45, 30);
    check(lava.oob, 'a shot that misses the causeway is lost in the lava');
    const vent = shot(c, { x: c.vent.x, z: c.vent.z - 8 }, 0, 12);
    check(vent.pads === 1 && Math.hypot(vent.x - c.cone.x, vent.z - c.cone.z) < c.cone.rRim, `the steam vent throws a ball into the crater (${vent.x.toFixed(0)}, ${vent.z.toFixed(0)})`);
    const crater = (r) => r.holed || Math.hypot(r.x - c.cone.x, r.z - c.cone.z) < c.cone.rRim;
    const up = [30, 36, 42, 47, 52].map((s) => [s, shot(c, { x: 0, z: 92 }, 0, s)]);
    check(up.some(([, r]) => crater(r)), `a firm shot straight up the chute reaches the crater (${up.filter(([, r]) => crater(r)).map(([s]) => s).join(', ')} m/s)`);
    check(!crater(shot(c, { x: 0, z: 92 }, 0, 16)), 'and a soft one does not');
    robot(c, c.path);
  },
  reef(c) {
    const jump = shot(c, { x: 0, z: 34 }, 0, 40);
    check(!jump.oob && jump.z > c.trench.z1, `a hard shot off the ramp clears the trench (${jump.z.toFixed(0)} m)`);
    check(shot(c, { x: 0, z: 40 }, 0, 14).z < c.trench.z1, 'a timid one does not');
    const ride = shot(c, { x: 10, z: 34 }, Math.atan2(12, 3), 16);
    check(!ride.oob && (ride.holed || ride.z > 105) && ride.trail.some((p) => p[0] > 38), `the current carries a gentle shot round the trench (${ride.x.toFixed(0)}, ${ride.z.toFixed(0)})`);
    robot(c, c.path);
  },
  crystal(c) {
    const one = shot(c, { x: 0, z: 14 }, 0, 40);
    check(one.x > 16, `a straight shot banks round the first corner (${one.x.toFixed(0)}, ${one.z.toFixed(0)})`);
    const two = shot(c, { x: 48, z: 66 }, 0, 40);
    check(two.x < 36 && two.z > 95, `and round the last one (${two.x.toFixed(0)}, ${two.z.toFixed(0)})`);
    robot(c, c.path);
  },
  dino(c) {
    const over = [28, 34, 40, 47].map((s) => [s, shot(c, { x: 0, z: 78 }, 0, s)]);
    const good = over.filter(([, r]) => r.holed || r.z > 160);
    check(good.length > 0, `a straight shot goes over the longneck (${good.map(([s]) => s).join(', ')} m/s; ${over.map(([s, r]) => `${s}: ${r.x.toFixed(0)},${r.z.toFixed(0)}`).join('; ')})`);
    const rib = shot(c, { x: 0, z: 20 }, 0.12, 25);
    check(rib.trail.filter((p) => p[2] > 28 && p[2] < 50).every((p) => Math.abs(p[0]) < c.ribs.hw), 'balls stay inside the ribcage');
    let hits = 0;
    const quiet = { ...c, id: 'dino-still', movers: [] };
    for (let k = 0; k < 8; k++) {
      const from = { x: -41, z: 112 }, a = shot(c, from, 0, 22, { startTick: k * 41 }), b = shot(quiet, from, 0, 22, { startTick: k * 41 });
      if (Math.hypot(a.x - b.x, a.z - b.z) > 2) hits++;
    }
    check(hits > 0 && hits < 8, `the T. rex tail swats some balls on the trail, not all (${hits} of 8)`);
    robot(c, c.path);
  },
};
for (const [id, run] of Object.entries(tests)) {
  if (only && only !== id) continue;
  const c = COURSES.find((k) => k.id === id);
  console.log(`${c.name} (par ${c.par}, ${c.length} m, ${c.decks.length} colliders, ${c.props.length} props)`);
  run(c);
}
console.log(failed ? `${failed} check(s) failed` : 'All wild hole checks passed');
process.exit(failed ? 1 : 0);
