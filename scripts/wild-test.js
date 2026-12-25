// Wild nature mini golf holes (Magma Mountain, Coral Reef, Crystal Cavern, Dinosaur Valley): the set piece of each hole
// does what it is there for, and a simple robot golfer can get round every one of them in a sensible number of strokes.
// Pass a hole id to check only that hole. The generic checks (flat cup, level tee, cart path) are in course-test.js.
import { initPhysics, Game } from '../shared/sim.js';
import { COURSES } from '../shared/courses/index.js';
import { BALL } from '../shared/constants.js';
import { pointAlong } from '../shared/math.js';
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
const timed = (c, n, every, from, yaw, sp, good) => Array.from({ length: n }, (_, k) => good(shot(c, from, yaw, sp, { startTick: k * every }))).filter(Boolean).length;
const some = (n, of, what) => check(n > 0 && n < of, `${what} (${n} of ${of} shots get by)`);
const DEG = Math.PI / 180;

const tests = {
  volcano(c) {
    const bank = shot(c, { x: 0, z: 20 }, 0, 34);
    check(!bank.oob && bank.x > 14, `a straight shot banks off the obsidian (${bank.x.toFixed(0)}, ${bank.z.toFixed(0)})`);
    check(shot(c, { x: 14, z: 64 }, 106 * DEG, 24).oob, 'a crooked shot falls off the causeway');
    check(!shot(c, { x: 14, z: 64 }, 90 * DEG, 24).oob, 'a straight one crosses it');
    some(timed(c, 8, 29, { x: 60, z: 78 }, 0, 34, (r) => r.z > 122), 8, 'the swinging boulders');
    for (const t of c.portals) {
      const r = shot(c, { x: -5, z: t.z }, -90 * DEG, 18);
      check(r.portal === 1 && !r.oob && Math.hypot(r.x - t.to.x, r.z - t.to.z) < 40, `the ${t.id} tube comes out on the ledge (${r.x.toFixed(0)}, ${r.z.toFixed(0)})`);
    }
    const v = c.vent, vent = shot(c, { x: v.x * 0.86 , z: c.peak.z + (v.z - c.peak.z) * 0.86 }, Math.atan2(v.x - c.peak.x, v.z - c.peak.z), 9);
    check(vent.pads === 1 && !vent.oob && Math.hypot(vent.x - c.peak.x, vent.z - c.peak.z) < c.peak.rRim, `the steam vent throws a ball into the crater (${vent.x.toFixed(0)}, ${vent.z.toFixed(0)})`);
    const ring = (a, sp) => shot(c, { x: c.peak.x + Math.cos(a) * 16, z: c.peak.z + Math.sin(a) * 16 }, Math.atan2(-Math.cos(a), -Math.sin(a)), sp);
    check(ring(c.moat.bridges[0], 11).holed || !ring(c.moat.bridges[0], 11).oob, 'a bridge leads over the crater lava to the cup');
    check(ring(c.moat.bridges[0] + 1, 11).oob, 'a shot between the bridges is lost');
    robot(c);
  },
  reef(c) {
    some(timed(c, 9, 40, { x: 0, z: 84 }, 0, 26, (r) => r.z > 104), 9, 'the clams');
    const fly = [20, 28, 36, 44].map((s) => [s, shot(c, { x: 0, z: 126 }, 0, s)]);
    check(fly.some(([, r]) => !r.oob && r.z > c.trench.z1), `a hard shot clears the trench (${fly.filter(([, r]) => !r.oob && r.z > c.trench.z1).map(([s]) => s).join(', ')} m/s)`);
    check(fly[0][1].z < c.trench.z1, 'a timid one does not');
    const ride = shot(c, { x: 8, z: 118 }, 85 * DEG, 18);
    check(!ride.oob && ride.z > 185, `the current carries a gentle shot round the trench (${ride.x.toFixed(0)}, ${ride.z.toFixed(0)})`);
    some(timed(c, 9, 37, { x: -20, z: 200 }, -90 * DEG, 24, (r) => r.x < -56), 9, 'the octopus');
    const mound = [6, 9, 12, 16, 22].map((s) => [s, shot(c, { x: c.hole.x, z: c.hole.z + 15 }, 180 * DEG, s)]);
    check(mound.some(([, r]) => r.holed) && !mound[0][1].holed, `the sand dollar wants the right pace (${mound.filter(([, r]) => r.holed).map(([s]) => s).join(', ')} m/s)`);
    robot(c);
  },
  crystal(c) {
    const one = shot(c, { x: 0, z: 14 }, 0, 40);
    check(one.x > 16, `a straight shot banks round the first corner (${one.x.toFixed(0)}, ${one.z.toFixed(0)})`);
    const run = shot(c, { x: -6, z: 128 }, -90 * DEG, 47);
    check(run.z > 170, `one hard shot takes several of the last mirrors (${run.x.toFixed(0)}, ${run.z.toFixed(0)})`);
    const hub = Array.from({ length: 12 }, (_, k) => shot(c, { x: 60, z: 104 }, 0, 34, { startTick: k * 26 }));
    console.log('    hub:', hub.map((r) => `${r.x.toFixed(0)},${r.z.toFixed(0)}${r.portal ? 'P' : ''}`).join(' '));
    check(hub.some((r) => r.x < 44), 'the prism turns some shots right, towards the bridges');
    check(shot(c, { x: 74, z: 128 }, 90 * DEG, 16).portal === 1, 'the crystal gate jumps the chasm');
    some(timed(c, 9, 47, { x: 36, z: 134 }, -90 * DEG, 26, (r) => !r.oob && r.x < 3), 9, 'the runaway mine cart');
    robot(c);
  },
  dino(c) {
    const rib = shot(c, { x: 0, z: 14 }, 0.12, 25);
    check(rib.trail.filter((p) => p[2] > 24 && p[2] < 46).every((p) => Math.abs(p[0]) < c.ribs.hw), 'balls stay inside the ribcage');
    const drops = [];
    for (let k = -6; k <= 6; k++) { const r = shot(c, { x: k * 1.4, z: 58 }, k * 0.03, 14); drops.push(r.portal ? 'log' : r.x < -5 ? 'right' : r.x > 5 ? 'left' : 'middle'); }
    check(new Set(drops).size >= 2, `the egg slope scatters balls (${drops.join(' ')})`);
    const over = [28, 34, 40, 47].map((s) => [s, shot(c, { x: 0, z: 121 }, 0, s)]);
    check(over.some(([, r]) => r.z > 196), `a firm shot goes over the longneck (${over.map(([s, r]) => `${s}: ${r.x.toFixed(0)},${r.z.toFixed(0)}`).join('; ')})`);
    check(shot(c, { x: c.portals[0].x, z: 106 }, 0, 16).portal === 1, 'the hollow log leads past the valley');
    const quiet = { ...c, id: 'dino-still', movers: [] };
    let hits = 0;
    for (let k = 0; k < 8; k++) { const a = shot(c, { x: 45, z: 142 }, 0, 24, { startTick: k * 41 }), b = shot(quiet, { x: 45, z: 142 }, 0, 24); if (Math.hypot(a.x - b.x, a.z - b.z) > 2) hits++; }
    check(hits > 0 && hits < 8, `the T. rex tail swats some balls on the trail, not all (${hits} of 8)`);
    some(timed(c, 9, 24, { x: -14, z: 232 }, -90 * DEG, 32, (r) => r.x < -50), 9, 'the walking brachiosaur');
    check(shot(c, { x: c.river.log, z: 212 }, 180 * DEG, 26).trail.some((p) => p[2] < c.river.z0), 'the log bridge crosses the tar');
    check(shot(c, { x: c.river.log - 9, z: 212 }, 180 * DEG, 26).trail.every((p) => p[2] > c.river.z0), 'the tar stops a ball that misses it');
    some(timed(c, 9, 28, { x: c.anky.x - 17.5, z: 178 }, 180 * DEG, 22, (r) => r.z < 145), 9, 'the club tail');
    robot(c);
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
