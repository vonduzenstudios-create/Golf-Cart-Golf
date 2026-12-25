// Carnival, Pinball Machine, Skate Park and Water Park: balls rolled into each hole's toys do what they should, and a
// simple player who rams the ball towards the next bend can finish every hole within the stroke limit.
import { initPhysics, Game, moverPos, moverAngle } from '../shared/sim.js';
import { courseById, COURSES, COURSE_SETS } from '../shared/courses/index.js';
import { aimPoint, pathDist, qFromAxisAngle } from '../shared/math.js';
import { polyLen } from '../shared/courses/fun-kit.js';
import { BALL } from '../shared/constants.js';

await initPhysics();
let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };
const mini = COURSE_SETS.find((s) => s.id === 'minigolf').holes.map((i) => COURSES[i].id);

/** Rolls a free ball from (x, z) and calls each(ball position, events, tick) until it returns true or time runs out. */
function roll(c, x, z, vx, vz, secs, each, tick = 0) {
  const g = new Game(c, { mode: 'chaos' });
  const pl = g.addPlayer('a', 1), b = pl.ball.body;
  g.rules.phase = 'play';
  g.tick = tick;
  b.setTranslation({ x, y: c.heightAt(x, z) + BALL.radius + 0.05, z }, true);
  b.setLinvel({ x: vx, y: 0, z: vz }, true);
  b.setAngvel({ x: vz / BALL.radius, y: 0, z: -vx / BALL.radius }, true);
  let hit = false;
  for (let t = 0; t < 60 * secs && !hit; t++) { g.step(); hit = !!each(b.translation(), g.events, t, pl); g.events.length = 0; }
  const p = { ...b.translation(), holed: pl.ball.holed };
  g.free();
  return { hit, p };
}

/** How far a ball at p still has to go along the route. */
const togo = (c, p) => { const d = pathDist(p.x, p.z, c.path); return polyLen(c.path) - d.along + d.d * 0.5; };

/**
 * Plays a hole the way an attentive player does: before each shot, tries a few directions and strengths around the
 * aim arrow in its head, picks the one that gets furthest, then hits it slightly off in direction, speed and timing.
 */
function play(c, seed) {
  const g = new Game(c, { mode: 'solo' });
  const pl = g.addPlayer('a', 1), ball = pl.ball, b = ball.body;
  g.rules.phase = 'play'; g.rules.turn = 'a';
  let s = seed * 7919 + 1, strokes = 0, oob = 0;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647) - 0.5;
  const shoot = (ang, v) => {
    const loft = (0.1 + 0.34 * Math.min(1, Math.max(0, (v - 8) / 30))) * (c.loft ?? 1);
    g.lockBall(ball, false);
    g.rules.turnPhase = 'flight'; g.flightT = 0; ball.restT = 0; ball.dawdleT = 0;
    b.setLinvel({ x: Math.sin(ang) * v, y: loft * v, z: Math.cos(ang) * v }, true);
    let out = 0;
    for (let t = 0; t < 60 * 16 && g.rules.turnPhase === 'flight' && !ball.holed; t++) {
      g.step();
      for (const e of g.events) if (e.t === 'oob') { out++; if (process.env.V) console.log('      out of bounds at', ...e.p.map(Math.round)); }
      g.events.length = 0;
    }
    return out;
  };
  while (strokes < 15 && !ball.holed) {
    const p = { ...b.translation() }, tick = g.tick, rest = { ...ball.lastRest }, a = aimPoint(c, p.x, p.z), d = Math.hypot(a.x - p.x, a.z - p.z);
    const back = () => {
      if (ball.holed) { ball.holed = false; b.setEnabled(true); g.rules.done = {}; }
      g.rules.phase = 'play'; g.rules.turn = 'a'; g.rules.strokes.a = 0; g.tick = tick; ball.lastRest = { ...rest };
      g.lockBall(ball, true); b.setTranslation(p, true); b.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
      for (const { m, body } of g.movers) { body.setTranslation(moverPos(m, tick), true); body.setRotation(qFromAxisAngle(m.axis || { x: 0, y: 1, z: 0 }, moverAngle(m, tick)), true); }
    };
    let best = { score: Infinity };
    for (const [da, k] of [[0, 1], [0, 1.5], [0, 0.7], [0.12, 1.1], [-0.12, 1.1], [0.35, 1.2], [-0.35, 1.2]]) {
      const ang = Math.atan2(a.x - p.x, a.z - p.z) + da, v = Math.min(46, (7 + d * 0.5) * k);
      const out = shoot(ang, v), score = ball.holed ? -100 : togo(c, b.translation()) + out * 60;
      if (score < best.score) best = { ang, v, score };
      back();
    }
    for (let w = Math.floor((rnd() + 0.5) * 24); w > 0; w--) g.step();
    oob += shoot(best.ang + rnd() * 0.07, best.v * (1 + rnd() * 0.12));
    strokes++;
    if (process.env.V) { const q = b.translation(); console.log(`      ${strokes}: ${best.v.toFixed(0)} m/s ->`, q.x.toFixed(0), q.y.toFixed(1), q.z.toFixed(0), ball.holed ? 'holed' : ''); }
  }
  const holed = ball.holed;
  g.free();
  return { strokes, oob, holed };
}

const only = process.argv.slice(2); // course ids to play, or all four
for (const id of ['carnival', 'pinball', 'skatepark', 'waterpark'].filter((k) => !only.length || only.includes(k))) {
  const c = courseById(id);
  console.log(c.name);
  check(c.id === id && mini.includes(id), 'is in the Mini Golf set');
  const N = 6, rounds = Array.from({ length: N }, (_, i) => play(c, i + 1 + (+process.env.SEED || 0)));
  const avg = rounds.reduce((a, r) => a + r.strokes, 0) / N;
  check(rounds.every((r) => r.holed), `an attentive player always holes out (${rounds.map((r) => r.strokes).join(' ')}, average ${avg.toFixed(1)})`);
  const lost = rounds.reduce((a, r) => a + r.oob, 0);
  check(lost <= avg * N * 0.05, `and hardly ever leaves the course (${lost} out of bounds)`);
}
if (process.env.PLAY) process.exit(failed ? 1 : 0);

console.log('Toys');
{
  const c = courseById('carnival');
  const duck = c.movers.find((m) => m.id === 'duck');
  let back = 0, through = 0;
  for (let k = 0; k < 10; k++) {
    const r = roll(c, duck.x > 0 ? 5.6 : -5.6, 18, 0, 30, 3, (p) => p.z > 40, k * 30);
    if (r.hit) through++; else back++;
  }
  check(back > 0 && through > 0, `ducks block some shots and let others by (${through} through, ${back} blocked)`);
  const q = roll(c, 30, 86, 30, 0, 4, (p) => p.x > 60);
  check(q.hit, 'a firm putt rides over the funhouse floor');
}
{
  const c = courseById('pinball');
  for (const v of [12, 25, 45]) {
    const r = roll(c, c.tee.x, 8, 0, v, 12, (p) => p.x > c.divider.x + 8 && p.z > 20);
    check(r.hit, `a ${v} m/s plunge goes over the arch onto the playfield (${r.p.x.toFixed(0)}, ${r.p.z.toFixed(0)})`);
  }
  let bumps = 0;
  roll(c, c.playfield.x, 40, 0, 25, 4, (p, ev) => { bumps += ev.filter((e) => e.t === 'bump').length; });
  check(bumps > 0, `the pop bumpers kick (${bumps} bumps)`);
  let top = -Infinity;
  for (let k = 0; k < 8; k++) roll(c, c.playfield.x + 6, 11.5, 0, -1, 3.7, (p) => { top = Math.max(top, p.z); }, k * 27);
  check(top > 20, `a flipper bats a ball back up the table (to z = ${top.toFixed(0)})`);
  const d = roll(c, c.playfield.x, 24, 0, -22, 5, (p, e, t, pl) => pl.ball.holed);
  check(d.hit, 'a ball down the middle drains into the cup');
}
{
  const c = courseById('skatepark');
  const r = roll(c, c.bowl.x - 17, c.bowl.z, 4, 14, 14, (p, e, t, pl) => pl.ball.holed || (t > 100 && Math.hypot(p.x - c.bowl.x, p.z - c.bowl.z) < c.bowl.r));
  check(r.hit, 'the bowl brings a ball down to the bottom');
  let far = 0;
  roll(c, 0, 45, 18, 0, 5, (p) => { far = Math.max(far, p.x); });
  check(far > 15 && far < 24, `a quarter pipe turns a ball back (reached x = ${far.toFixed(0)})`);
}
{
  const c = courseById('waterpark');
  for (const s of c.slides) {
    const [x, z] = s.pts[0];
    const [x2, z2] = s.pts[1], l = Math.hypot(x2 - x, z2 - z);
    let y = Infinity, wet = false;
    const r = roll(c, x + (x2 - x) * 0.3, z + (z2 - z) * 0.3, ((x2 - x) / l) * 10, ((z2 - z) / l) * 10, 25, (p, e) => { y = Math.min(y, p.y); wet ||= e.some((k) => k.t === 'splash' && k.k === 'ball'); return p.z > 133; });
    check(r.hit, `${s.id} slide: a ball reaches the beach${wet ? ' by water' : ' in the air'} (${r.p.x.toFixed(0)}, ${r.p.z.toFixed(0)})`);
  }
}
console.log(failed ? `${failed} check(s) failed` : 'All Carnival, Pinball, Skate Park and Water Park checks passed');
process.exit(failed ? 1 : 0);
