// Checks the toy-scale household holes: each one's special hazard does its job, balls stay on the course, and a
// simple bot that only ever hits sensible rams can finish every hole in a fair number of strokes.
import { initPhysics, Game, moverAngle, moverPos } from '../shared/sim.js';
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
  for (const { m, body } of g.movers) { body.setRotation(qFromAxisAngle(m.axis || { x: 0, y: 1, z: 0 }, moverAngle(m, tick0)), true); body.setTranslation(moverPos(m, tick0), true); } // no jump from tick 0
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
function play(c, max = 12) {
  const L = polyLen(c.path);
  let from = at(c, c.tee.x, c.tee.z), strokes = 0;
  const log = [];
  while (strokes < max) {
    const pd = pathDist(from.x, from.z, c.path);
    let best = null, k = 0;
    for (const ahead of [14, 34]) {
      const aim = pointAlong(c.path, Math.min(L, pd.along + ahead));
      for (const off of [0, -0.12, 0.12, -0.3, 0.3]) for (const sp of [14, 28, 44, 60]) {
        const a = Math.atan2(aim.x - from.x, aim.z - from.z) + off;
        const loft = (0.1 + 0.34 * Math.max(0, Math.min(1, (sp - 8) / 30))) * (c.loft ?? 1), n = Math.hypot(1, loft);
        const r = shoot(c, from, { x: (Math.sin(a) * sp) / n, y: (loft * sp) / n, z: (Math.cos(a) * sp) / n }, { tick0: strokes * 700 + k++ * 131 });
        const p = pathDist(r.x, r.z, c.path), score = r.holed ? 1e6 : r.oob ? -1e6 : p.along - p.d;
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

const only = process.argv.slice(2);
for (const id of ['kitchen', 'backyard', 'bedroom', 'bathroom']) {
  if (only.length && !only.includes(id)) continue;
  const c = courseById(id);
  console.log(c.name);
  check(c.id === id && mini.holes.includes(COURSES.indexOf(c)), 'is in the Mini Golf set');

  const roll = (x, z, vx, vz, opts) => shoot(c, at(c, x, z), { x: vx, y: 0, z: vz }, opts);
  if (id === 'kitchen') {
    // The same roll over a clean counter, the milk and the syrup.
    const far = (x, z) => z - roll(x, z, 0, -16, { seconds: 0.6 }).z;
    const dry = far(-180, 128), milk = far(-166, 45), syrup = far(-198, 85);
    check(c.surfaceAt(-166, 40) === SURF.MILK && c.surfaceAt(-198, 80) === SURF.SYRUP, 'milk and syrup are where they look');
    check(milk < dry * 0.92 && syrup < milk * 0.9, `spills slow a ball: ${dry.toFixed(1)} m dry, ${milk.toFixed(1)} m in milk, ${syrup.toFixed(1)} m in syrup`);
    const hot = roll(-50, c.toaster.hot, -12, 0);
    check(!hot.oob && hot.x < c.hob.x0 - 10, `the hot toaster slot pops a ball over the hob (to x ${hot.x.toFixed(0)})`);
    const cold = roll(-50, c.toaster.cold, -14, 0);
    check(cold.x < c.toaster.x0 - 4 && !cold.oob, `the cold slot leads through (to x ${cold.x.toFixed(0)})`);
    // A lit burner blows a resting ball off, and a cold one leaves it alone.
    const b = c.burners[0], lit = [0, 1].map((want) => { let k = 0; while (c.burnerLit(b, k) !== !!want || c.burnerLit(b, k + 40) !== !!want) k += 10; return Math.abs(roll(b.x + 4, b.z, 0, 0, { tick0: k, seconds: 0.6 }).x - b.x - 4); });
    check(lit[0] < 0.5 && lit[1] > 1.5, `a burner pushes a ball only while it is lit (${lit[0].toFixed(1)} m and ${lit[1].toFixed(1)} m)`);
    const wet = roll(17, 110, 0, 0);
    check(!wet.oob && wet.y > -4, `a ball in the sink floats and stays in play (y ${wet.y.toFixed(1)})`);
    check(roll(-115, 156, 0, -30).oob, 'a ball through the gap in the spoons is out of bounds');
  }
  if (id === 'backyard') {
    // Rolled past the sprinkler at different moments, the ball ends up in different places.
    const ends = [0, 60, 120, 180].map((tick0) => roll(6, 20, 0, 15, { tick0, seconds: 3 }));
    const spread = Math.max(...ends.map((e) => Math.hypot(e.x - ends[0].x, e.z - ends[0].z)));
    check(spread > 4, `the sprinkler's timing changes a shot (by up to ${spread.toFixed(1)} m)`);
    let back = 0;
    const n = c.gnomes[0], out = Math.sign(n.x);
    roll(n.x - out * 6, n.z, out * 20, 0, { seconds: 1.2, each: (b) => { back = Math.min(back, b.linvel().x * out); } });
    check(back < -5, `a gnome bounces a ball back (${back.toFixed(1)} m/s)`);
    const [up, on, ret] = c.moles.holes.map((h) => roll(35.5, h.z, 14, 0));
    check(up.y > c.deck.h && up.z < 140, `the first mole hole comes up on the decking (${up.x.toFixed(0)}, ${up.z.toFixed(0)})`);
    check(on.x > c.moles.x1, `the second one goes through the bank (x ${on.x.toFixed(0)})`);
    check(Math.abs(ret.x) < 13 && ret.z < 175, `the third one sends the ball back (${ret.x.toFixed(0)}, ${ret.z.toFixed(0)})`);
    const slid = roll(104, 116, 8, 0);
    check(slid.x > c.slide.x1 && slid.y < 3, `a tap on to the slide goes all the way down (x ${slid.x.toFixed(0)})`);
  }
  if (id === 'bedroom') {
    // A free ball sitting on the rails gets carried off by the train.
    const r = roll(c.rail.x + c.rail.r, c.rail.z, 0, 0, { tick0: 300, seconds: 14, each: (b, t, g) => { g.rules.turnPhase = 'aim'; } });
    check(Math.hypot(r.x - c.rail.x - c.rail.r, r.z - c.rail.z) > 4, `the train shunts a ball off the track (to ${r.x.toFixed(0)}, ${r.z.toFixed(0)})`);
    const glove = roll(0, c.jack.z, 0, 0, { seconds: 6, each: (b, t, g) => { g.rules.turnPhase = 'aim'; } });
    check(Math.hypot(glove.x, glove.z - c.jack.z) > 2, `the jack-in-the-box punches a ball aside (${glove.x.toFixed(0)}, ${glove.z.toFixed(0)})`);
    const up = roll(128, 86, 0, -12);
    check(up.y > c.bed.h, `the glow stars carry a gentle shot up on to the bed (y ${up.y.toFixed(1)})`);
    const [tx, tz] = c.track.at(4, 0), fly = roll(tx, tz, 8, -8);
    check(fly.y > c.bed.h && fly.x > c.bed.x0, `the race track fires a ball on to the bed (${fly.x.toFixed(0)}, ${fly.z.toFixed(0)})`);
    const ends = [0, 90, 200, 290].map((tick0) => roll(74, 98, 20, 0, { tick0, seconds: 4 }).x);
    check(Math.min(...ends) < c.castle.x && Math.max(...ends) > c.castle.x + 6, `the portcullis stops some shots and lets others by (x ${ends.map((x) => x.toFixed(0)).join(', ')})`);
  }
  if (id === 'bathroom') {
    let holed = 0;
    for (let i = 0; i < 6; i++) { const a = i * 1.05; if (roll(c.hole.x + Math.cos(a) * 13, c.hole.z + Math.sin(a) * 13, Math.sin(a * 3) * 5, Math.cos(a * 2) * 5).holed) holed++; }
    check(holed === 6, `the whirlpool takes a ball down the drain from every side (${holed}/6)`);
    const down = roll(0, 18, 0, 3);
    check(down.z > 52, `a nudge on to the wet towel slides all the way down (z ${down.z.toFixed(0)})`);
    const r = roll(6, c.brush.z, 0, 0, { seconds: 6, each: (b, t, g) => { g.rules.turnPhase = 'aim'; } });
    check(Math.hypot(r.x - 6, r.z - c.brush.z) > 3, 'the toothbrush sweeps a ball away');
    const [short, bath, back] = c.pipes.map((p) => roll(-78, p.z, -14, 0, { seconds: 30 }));
    check(short.z < 30, `the yellow pipe comes out by the shower (${short.x.toFixed(0)}, ${short.z.toFixed(0)}${short.holed ? ', in' : ''})`);
    check(bath.z < 0 && !bath.oob, `the blue pipe floats a ball down the bath (${bath.x.toFixed(0)}, ${bath.z.toFixed(0)}${bath.holed ? ', in' : ''})`);
    check(back.z > 50 && back.x > -20, `the red pipe flushes it back to the towel (${back.x.toFixed(0)}, ${back.z.toFixed(0)})`);
  }
  const bot = play(c);
  check(bot.strokes >= 2 && bot.strokes <= c.par + 2, `a simple bot holes out in ${bot.strokes} (par ${c.par}): ${bot.log.join(' > ')}`);
}
console.log(failed ? `${failed} check(s) failed` : 'All household checks passed');
process.exit(failed ? 1 : 0);
