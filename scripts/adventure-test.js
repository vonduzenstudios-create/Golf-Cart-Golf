// The adventure mini golf holes: Castle Siege, Pharaoh's Tomb, Wild West Mine and Ninja Dojo. Rolls real balls at each
// hole's special parts: the drawbridge and trebuchet, the golden bank corners, the powder ramp, and the sliding doors.
import { initPhysics, Game, moverAngle, moverPos } from '../shared/sim.js';
import { COURSES, COURSE_SETS } from '../shared/courses/index.js';
import { BALL } from '../shared/constants.js';

await initPhysics();
let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };
const course = (id) => COURSES.find((c) => c.id === id);

/** Rolls a ball from (x, z) at (vx, vz) and reports where it ends up and what happened on the way. */
function roll(c, x, z, vx, vz, { tick = 0, secs = 14, y = 0, vy = 0, until } = {}) {
  const g = new Game(c, { mode: 'solo' });
  const b = g.addPlayer('a', 1).ball;
  g.rules.phase = 'play'; g.rules.turn = 'a'; g.rules.turnPhase = 'flight';
  g.tick = tick;
  g.lockBall(b, false);
  b.body.setTranslation({ x, y: c.heightAt(x, z) + BALL.radius + 0.05 + y, z }, true);
  b.body.setLinvel({ x: vx, y: vy, z: vz }, true);
  b.body.setAngvel({ x: vz / BALL.radius, y: 0, z: -vx / BALL.radius }, true);
  const out = { oob: false, holed: false, pad: false, top: -99, maxZ: -999, t: 0 };
  for (; out.t < secs * 60; out.t++) {
    g.step();
    const p = b.body.translation();
    if (!Number.isFinite(p.x)) throw new Error('ball position is not a number');
    for (const e of g.events) { if (e.t === 'oob') out.oob = true; if (e.t === 'holed') out.holed = true; if (e.t === 'pad') out.pad = true; }
    g.events.length = 0;
    if (out.oob || out.holed) break;
    out.top = Math.max(out.top, p.y); out.maxZ = Math.max(out.maxZ, p.z);
    out.p = { x: p.x, y: p.y, z: p.z };
    if (until?.(p) || b.locked) break;
  }
  g.free();
  return out;
}
const at = (r) => `(${r.p.x.toFixed(0)}, ${r.p.y.toFixed(1)}, ${r.p.z.toFixed(0)})`;

const mini = COURSE_SETS.find((s) => s.id === 'minigolf');
for (const id of ['castle', 'tomb', 'mine', 'dojo']) check(mini.holes.includes(COURSES.indexOf(course(id))), `${id} is in the Mini Golf set`);

console.log('Castle Siege');
{
  const c = course('castle'), bridge = c.movers.find((m) => m.id === 'drawbridge');
  let down = 0, up = 0, n = bridge.period * 60, downTick = null, upTick = null;
  for (let t = 0; t < n; t++) {
    const a = moverAngle(bridge, t);
    if (a < 0.02) { down++; downTick ??= t; }
    if (a > 0.7) { up++; upTick ??= t; }
  }
  check(down / n > 0.35 && up / n > 0.12, `drawbridge is flat ${Math.round(down / n * 100)}% of the time and raised ${Math.round(up / n * 100)}%`);
  const over = roll(c, 0, 48, 0, 30, { tick: downTick, until: (p) => p.z > 90 });
  check(over.maxZ > 90, `a ball crosses the lowered bridge into the castle ${at(over)}`);
  const wet = roll(c, 0, 48, 0, 18, { tick: upTick - 20 });
  check(!wet.oob && wet.p.z < 80, `a ball that meets the raised bridge stays outside and in play ${at(wet)}`);
  const fly = roll(c, 9, 38, 0, 14);
  check(fly.pad && !fly.oob && (fly.holed || fly.p.z > 120), `the trebuchet throws a ball over the walls ${at(fly)}`);
}

console.log("Pharaoh's Tomb");
{
  const c = course('tomb');
  const bend = roll(c, -2, 30, 0, 42, { tick: 60 });
  check(bend.p.x > 14 && bend.p.y < 3, `a firm putt banks round the first golden corner ${at(bend)}`);
  const bend2 = roll(c, 30, 46, 40, 0, { tick: 0 });
  check(bend2.p.z > 62 || bend2.p.x > 45, `and another round the second ${at(bend2)}`);
  const up = roll(c, -2, 75, 0, 0, { y: 26 });
  check(Math.hypot(up.p.x - c.pyramid.x, up.p.z - c.pyramid.z) > 13, `a ball dropped on the pyramid rolls off it ${at(up)}`);
}

console.log('Wild West Mine');
{
  const c = course('mine');
  for (const [x, v] of [[24, 14], [22, 25], [26, 20]]) {
    const r = roll(c, x, 128, 0, v);
    check(!r.oob && (r.holed || r.p.z > 180), `a ball at ${v} m/s takes the powder ramp over the canyon ${at(r)}`);
  }
  const slow = roll(c, 43, 140, 0, 24);
  check(!slow.oob && slow.p.z > 165, `a ball can be rolled along the trestle ${at(slow)}`);
  const roof = roll(c, 15, 0, 0, 0, { y: 1 });
  check(Math.abs(roof.p.x) < 13, `a ball on a town roof rolls back into the street ${at(roof)}`);
}

console.log('Ninja Dojo');
{
  const c = course('dojo'), doors = c.movers.filter((m) => m.id === 'shoji');
  let shut = 0;
  for (let t = 0; t < doors[0].period * 60; t++) {
    const open = c.bays.some((x) => doors.every((d) => Math.abs(moverPos(d, t).x - x) > c.bay / 2 + BALL.radius - 0.5));
    if (!open) shut++;
  }
  const pct = Math.round((shut / (doors[0].period * 60)) * 100);
  check(pct > 0 && pct < 35, `the dojo screens leave a doorway open most of the time (all shut ${pct}%)`);
  const arch = roll(c, 10, 47, 26, 0);
  check(!arch.oob && arch.p.x > 44, `a ball rolls over the arched bridge ${at(arch)}`);
  const pond = roll(c, 6, 10, 14, 0);
  check(!pond.oob, `a ball in the koi pond stays in play ${at(pond)}`);
}
console.log(failed ? `${failed} check(s) failed` : 'All adventure hole checks passed');
process.exit(failed ? 1 : 0);
