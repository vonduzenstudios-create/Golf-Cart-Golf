// Checks the toy-scale household holes: each one's special hazard does its job, balls stay on the course, and a
// simple bot that only ever hits sensible rams can finish every hole in a fair number of strokes.
import { initPhysics, Game, moverAngle } from '../shared/sim.js';
import { courseById, COURSES, COURSE_SETS } from '../shared/courses/index.js';
import { SURF } from '../shared/constants.js';
import { pathDist, pointAlong, qFromAxisAngle } from '../shared/math.js';
import { polyLen } from '../shared/courses/household.js';

await initPhysics();
let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };
const mini = COURSE_SETS.find((s) => s.id === 'minigolf');
const R = 1.8;

/** A solo game past its countdown, with the ball free and the cart parked out of the way. */
function open(c, tick0 = 0) {
  const g = new Game(c, { mode: 'solo' });
  const p = g.addPlayer('a', 1);
  g.rules.phase = 'play'; g.rules.turn = 'a'; g.rules.turnPhase = 'flight';
  g.tick = tick0;
  for (const { m, body } of g.movers) body.setRotation(qFromAxisAngle(m.axis, moverAngle(m, tick0)), true); // no jump from tick 0
  g.lockBall(p.ball, false);
  return { g, p, b: p.ball.body };
}
/** Sends a ball off and runs until it stops, drops in the cup or time runs out. */
function shoot(c, from, v, { tick0 = 0, seconds = 14, each } = {}) {
  const { g, p, b } = open(c, tick0);
  g.flightT = 0;
  p.ball.lastRest = { ...from };
  b.setTranslation(from, true);
  b.setLinvel(v, true);
  b.setAngvel({ x: v.z / R, y: 0, z: -v.x / R }, true);
  let oob = false, t = 0;
  for (; t < seconds * 60; t++) {
    g.step();
    for (const e of g.events) if (e.t === 'oob') oob = true;
    g.events.length = 0;
    each?.(b, t, g);
    if (oob || p.ball.holed || p.ball.locked) break;
  }
  const q = b.translation(), out = { x: q.x, y: q.y, z: q.z, holed: p.ball.holed, oob, t: t / 60, stopped: p.ball.locked };
  g.free();
  return out;
}
const at = (c, x, z) => ({ x, y: c.heightAt(x, z) + R + 0.02, z });

/** Greedy bot: tries a fan of rams (speeds and lofts a cart really produces) and keeps the one that gets furthest. */
function play(c, max = 7) {
  const L = polyLen(c.path);
  let from = at(c, c.tee.x, c.tee.z), strokes = 0;
  const log = [];
  while (strokes < max) {
    const pd = pathDist(from.x, from.z, c.path);
    let best = null;
    for (const ahead of [18, 40, 90]) {
      const aim = pointAlong(c.path, Math.min(L, pd.along + ahead));
      for (const off of [-0.25, 0, 0.25]) for (const sp of [14, 24, 38]) {
        const a = Math.atan2(aim.x - from.x, aim.z - from.z) + off;
        const loft = 0.1 + 0.34 * Math.max(0, Math.min(1, (sp - 8) / 30)), n = Math.hypot(1, loft);
        const r = shoot(c, from, { x: (Math.sin(a) * sp) / n, y: (loft * sp) / n, z: (Math.cos(a) * sp) / n }, { tick0: strokes * 700 });
        const score = r.holed ? 1e6 : r.oob ? -1e6 : pathDist(r.x, r.z, c.path).along - pathDist(r.x, r.z, c.path).d;
        if (!best || score > best.score) best = { ...r, score };
        if (r.holed) break;
      }
      if (best.holed) break;
    }
    strokes++;
    log.push(best.holed ? 'in' : `${best.x.toFixed(0)},${best.z.toFixed(0)}`);
    if (best.holed) return { strokes, log };
    from = { x: best.x, y: best.y, z: best.z };
  }
  return { strokes: Infinity, log };
}

for (const id of ['kitchen', 'backyard', 'bedroom', 'bathroom']) {
  const c = courseById(id);
  console.log(c.name);
  check(c.id === id && mini.holes.includes(COURSES.indexOf(c)), 'is in the Mini Golf set');

  if (id === 'kitchen') {
    // The same roll over a clean counter, the milk and the syrup.
    const roll = (x, z) => { const r = shoot(c, at(c, x, z), { x: 0, y: 0, z: 16 }, { seconds: 0.6 }); return r.z - z; };
    const dry = roll(-20, 0), milk = roll(-13, 44), syrup = roll(15, 51);
    check(c.surfaceAt(-13, 52) === SURF.MILK && c.surfaceAt(15, 58) === SURF.SYRUP, 'milk and syrup are where they look');
    check(milk < dry * 0.88 && syrup < milk * 0.8, `spills slow a ball: ${dry.toFixed(1)} m dry, ${milk.toFixed(1)} m in milk, ${syrup.toFixed(1)} m in syrup`);
    let out = 0;
    shoot(c, at(c, 9.5, 124), { x: 0, y: 0, z: 14 }, { seconds: 3, each: (b) => { if (b.translation().z > 148 && !out) out = b.linvel().z; } });
    check(out > 20, `the hot toaster slot fires a 14 m/s ball out at ${out.toFixed(0)} m/s`);
    const wet = shoot(c, at(c, 17, 98), { x: 0, y: 0, z: 0 });
    check(!wet.oob && wet.y > -4, `a ball in the sink floats and stays in play (y ${wet.y.toFixed(1)})`);
    check(shoot(c, at(c, -20, 120), { x: -20, y: 4, z: 14 }).oob, 'a ball over the open edge is out of bounds');
  }
  if (id === 'backyard') {
    // Rolled past the sprinkler at different moments, the ball ends up in different places.
    const ends = [0, 60, 120, 180].map((tick0) => shoot(c, at(c, 6, 20), { x: 0, y: 0, z: 15 }, { tick0, seconds: 3 }));
    const spread = Math.max(...ends.map((e) => Math.hypot(e.x - ends[0].x, e.z - ends[0].z)));
    check(spread > 4, `the sprinkler's timing changes a shot (by up to ${spread.toFixed(1)} m)`);
    let back = 0;
    const n = c.gnomes[2];
    shoot(c, at(c, n.x - 9, n.z), { x: 20, y: 0, z: 0 }, { seconds: 1.2, each: (b) => { back = Math.min(back, b.linvel().x); } });
    check(back < -5, `a gnome bounces a ball back (${back.toFixed(1)} m/s)`);
    let hop = 0;
    const m = c.molehills[1];
    shoot(c, at(c, m.x, m.z - 9), { x: 0, y: 0, z: 22 }, { seconds: 1.5, each: (b) => { const q = b.translation(); hop = Math.max(hop, q.y - R - c.heightAt(q.x, q.z)); } });
    check(hop > 0.5, `a ball hops off a molehill (${hop.toFixed(1)} m clear)`);
  }
  if (id === 'bedroom') {
    // A free ball sitting on the rails gets carried off by the train.
    const r = shoot(c, at(c, c.rail.x + c.rail.r, c.rail.z), { x: 0, y: 0, z: 0 }, { tick0: 300, seconds: 14, each: (b, t, g) => { g.rules.turnPhase = 'aim'; } });
    check(Math.hypot(r.x - c.rail.x - c.rail.r, r.z - c.rail.z) > 4, `the train shunts a ball off the track (to ${r.x.toFixed(0)}, ${r.z.toFixed(0)})`);
    const up = shoot(c, at(c, 0, 118), { x: 0, y: 0, z: 12 });
    check(up.y > c.bed.h, `the glow stars carry a gentle shot up onto the bed (y ${up.y.toFixed(1)})`);
    const back = shoot(c, at(c, 28, 180), { x: 0, y: 0, z: 30 });
    check(back.z < 194 && back.y > c.bed.h, 'the pillows bounce a ball back onto the quilt');
  }
  if (id === 'bathroom') {
    let holed = 0;
    for (let i = 0; i < 6; i++) { const a = i * 1.05; if (shoot(c, at(c, c.hole.x + Math.cos(a) * 13, c.hole.z + Math.sin(a) * 13), { x: Math.sin(a * 3) * 5, y: 0, z: Math.cos(a * 2) * 5 }).holed) holed++; }
    check(holed === 6, `the whirlpool takes a ball down the drain from every side (${holed}/6)`);
    const down = shoot(c, at(c, 0, 18), { x: 0, y: 0, z: 3 });
    check(down.z > 52, `a nudge onto the wet towel slides all the way down (z ${down.z.toFixed(0)})`);
    const r = shoot(c, at(c, 6, c.brush.z), { x: 0, y: 0, z: 0 }, { seconds: 6, each: (b, t, g) => { g.rules.turnPhase = 'aim'; } });
    check(Math.hypot(r.x - 6, r.z - c.brush.z) > 3, 'the toothbrush sweeps a ball away');
  }
  const bot = play(c);
  check(bot.strokes >= 2 && bot.strokes <= c.par + 2, `a simple bot holes out in ${bot.strokes} (par ${c.par}): ${bot.log.join(' > ')}`);
}
console.log(failed ? `${failed} check(s) failed` : 'All household checks passed');
process.exit(failed ? 1 : 0);
