// The adventure mini golf holes: Castle Siege, Pharaoh's Tomb, Wild West Mine and Ninja Dojo. Rolls real balls at each
// hole's special parts, then has a robot golfer play the whole hole. `node scripts/adventure-test.js mine` runs one hole.
import { initPhysics, Game, moverAngle, moverPos } from '../shared/sim.js';
import { COURSES, COURSE_SETS } from '../shared/courses/index.js';
import { BALL } from '../shared/constants.js';
import { aimPoint } from '../shared/math.js';
import { alongPath, pathLen } from '../shared/courses/wild.js';

await initPhysics();
let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };
const only = process.argv[2];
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
  const out = { oob: false, holed: false, pad: false, portal: 0, bumps: 0, rest: false, top: -99, maxZ: -999, t: 0 };
  for (; out.t < secs * 60; out.t++) {
    g.step();
    const p = b.body.translation();
    if (!Number.isFinite(p.x)) throw new Error('ball position is not a number');
    for (const e of g.events) { if (e.t === 'oob') out.oob = true; if (e.t === 'holed') out.holed = true; if (e.t === 'rest') out.rest = true; if (e.t === 'pad') out.pad = true; if (e.t === 'portal') out.portal++; if (e.t === 'bump') out.bumps++; }
    g.events.length = 0;
    out.p = { x: p.x, y: p.y, z: p.z };
    if (out.oob || out.holed) break;
    out.top = Math.max(out.top, p.y); out.maxZ = Math.max(out.maxZ, p.z);
    if (until?.(p) || out.rest) break;
  }
  g.free();
  return out;
}
const at = (r) => `(${r.p.x.toFixed(0)}, ${r.p.y.toFixed(1)}, ${r.p.z.toFixed(0)})`;

/** Struck like the robot in wild-test: a cart ram gives a hard shot some lift, less on these putting holes. */
function strike(c, from, yaw, speed, tick, secs = 14) {
  const wet = c.inWater(from.x, from.z) && from.y < (c.waterAt?.(from.x, from.z) ?? -99) + 1.5;
  const v = wet ? Math.max(speed, 27) : speed, loft = wet ? 0.6 : (0.1 + 0.34 * Math.max(0, Math.min(1, (v - 8) / 30))) * (c.loft ?? 1), l = Math.hypot(1, loft);
  return roll(c, from.x, from.z, Math.sin(yaw) / l * v, Math.cos(yaw) / l * v, { tick, secs, vy: loft / l * v, y: from.y === undefined ? 0 : from.y - c.heightAt(from.x, from.z) - BALL.radius - 0.05 });
}
/** Tries a fan of shots each time, then plays the best one with a player's sort of error. Returns strokes, or null. */
function robot(c, limit) {
  const L = pathLen(c.path), left = (p) => { const near = Math.hypot(p.x - c.hole.x, p.z - c.hole.z); if (near < 12 && Math.abs(p.y - BALL.radius - c.hole.y) < 1) return near / 2; const a = alongPath(p.x, p.z, c.path); return L - a.along + a.d * 1.2; };
  let at = { x: c.tee.x, z: c.tee.z }, tick = 200, seed = +(process.env.SEED || 7);
  const rnd = () => (seed = (seed * 16807 + 11) % 2147483647) / 2147483647;
  for (let n = 1; n <= limit; n++, tick += 437) {
    const a = aimPoint(c, at.x, at.z), base = Math.atan2(a.x - at.x, a.z - at.z), d = Math.hypot(c.hole.x - at.x, c.hole.z - at.z);
    let best = null;
    for (const v of d < 28 ? [8, 11, 14, 18] : [18, 30, 46]) for (const da of [0, -0.15, 0.15, -0.4, 0.4]) {
      const r = strike(c, at, base + da, v, tick), score = r.holed ? -99 : r.oob ? 1e4 : left(r.p);
      if (!best || score < best.score) best = { score, v, da };
      if (r.holed) break;
    }
    const r = strike(c, at, base + best.da + (rnd() - 0.5) * 0.08, best.v * (1 + (rnd() - 0.5) * 0.12), tick + Math.round(rnd() * 20));
    if (r.holed) return n;
    if (r.oob) n++; else at = r.p;
    if (process.env.V) console.log("      ", n, `${at.x.toFixed(0)} ${at.y?.toFixed(1)} ${at.z.toFixed(0)}${r.oob ? " OOB" : ""} from aim ${a.x.toFixed(0)},${a.z.toFixed(0)} v${best.v} da${best.da}`);
  }
  return null;
}
function finish(c) {
  const n = robot(c, 15);
  check(n, `a robot golfer finishes in ${n} strokes, inside the 15 limit (par ${c.par}, ${c.length} m)`);
}
const share = (secs, ok) => { let n = 0; for (let t = 0; t < secs * 60; t++) if (ok(t)) n++; return n / (secs * 60); };

const mini = COURSE_SETS.find((s) => s.id === 'minigolf');
const holes = {
  castle(c) {
    const bridge = c.movers.find((m) => m.id === 'drawbridge');
    const down = share(bridge.period, (t) => moverAngle(bridge, t) < 0.02), up = share(bridge.period, (t) => moverAngle(bridge, t) > 0.7);
    check(down > 0.35 && up > 0.12, `the drawbridge is flat ${Math.round(down * 100)}% of the time and raised ${Math.round(up * 100)}%`);
    let flat = 0, high = 0;
    while (moverAngle(bridge, flat) >= 0.02 || moverAngle(bridge, flat + 200) >= 0.02) flat++;
    while (moverAngle(bridge, high) < 0.7) high++;
    const over = roll(c, 0, 66, 0, 34, { tick: flat, until: (p) => p.z > 104 });
    check(over.p.z > 104, `a ball crosses the lowered bridge into the castle ${at(over)}`);
    const shut = roll(c, 0, 62, 0, 20, { tick: high - 20 });
    check(!shut.oob && shut.p.z < 80, `a ball that meets the raised bridge comes back to the camp ${at(shut)}`);
    for (const [x, z] of [[-18, 90], [4, 92], [19, 97]]) { const r = roll(c, x, z, 0, 0, { secs: 25 }); check(!r.oob && r.p.z < 78, `the moat's current carries a ball at ${x}, ${z} back to the lawn ${at(r)}`); }
    const fly = roll(c, c.trebuchet.x, c.trebuchet.z, 0, 4);
    check(fly.pad && !fly.oob && fly.p.z > 107, `the trebuchet throws a ball over the walls ${at(fly)}`);
    const ways = Object.fromEntries(c.portals.map((p) => [p.sign, roll(c, p.x, p.z - 6, 0, 16)]));
    check(ways.crown.portal && ways.crown.p.z > 150 && ways.crown.p.x < 32 && !ways.crown.oob, `the crown tunnel comes out by the keep ${at(ways.crown)}`);
    check(ways.sword.portal && ways.sword.p.z > 192, `the sword tunnel comes out in the gallery ${at(ways.sword)}`);
    check(ways.dragon.portal && ways.dragon.p.z < 107, `the dragon tunnel drops a ball in the moat ${at(ways.dragon)}`);
  },
  tomb(c) {
    const turn = roll(c, 0, 78, 0, 30);
    check(turn.p.x > 12 && !turn.portal, `the golden wall turns a straight putt away from the doors ${at(turn)}`);
    const by = Object.fromEntries(c.portals.map((p) => [p.sign, roll(c, p.x + (p.sign === 'eye' ? 5 : 0), p.z - 6, p.sign === 'eye' ? -10 : 0, 14, { secs: 1.5 })]));
    check(by.scarab.portal && by.scarab.p.z > 150, `the scarab door leads on to the axes ${at(by.scarab)}`);
    check(by.eye.portal && by.eye.p.z < 40, `the eye door leads back to the start ${at(by.eye)}`);
    check(by.cobra.portal && c.surfaceAt(by.cobra.p.x, by.cobra.p.z) === c.surfaceAt(120, 112), `the cobra door leads into the quicksand ${at(by.cobra)}`);
    const bend = roll(c, 100, 90, 46, 0);
    check(bend.p.z > 104 && !bend.oob, `a firm putt banks round the golden corner ${at(bend)}`);
    const B = c.movers.filter((m) => m.id === 'boulder');
    const free = share(B[0].period, (t) => B.every((m) => Math.abs(moverPos(m, t).x - 71) > 8));
    check(free > 0.3, `both boulders are clear of the middle of the passage ${Math.round(free * 100)}% of the time`);
    const firm = roll(c, 109, 104, 0, 24), sunk = roll(c, 120, 104, 0, 24);
    check(firm.p.z > sunk.p.z + 6, `quicksand stops a ball that misses the stone path (${firm.p.z.toFixed(0)} m against ${sunk.p.z.toFixed(0)} m)`);
    const up = roll(c, c.pyramid.x + 3, c.pyramid.z + 2, 0, 0, { y: 45, secs: 20 });
    check(!up.oob && Math.max(Math.abs(up.p.x - c.pyramid.x), Math.abs(up.p.z - c.pyramid.z)) > 13, `a ball dropped on the pyramid rolls off it ${at(up)}`);
  },
  mine(c) {
    for (const [x, v] of [[78, 12], [76, 24], [80, 20]]) {
      const r = roll(c, x, 193, 0, v);
      check(!r.oob && (r.holed || r.p.z > c.far.z0), `a ball at ${v} m/s takes the powder ramp over the canyon ${at(r)}`);
    }
    const slow = roll(c, c.trestle.x, 203, 0, 46);
    check(!slow.oob && slow.p.z > c.far.z0, `a ball can be rolled along the trestle ${at(slow)}`);
    // Fire through the turntable at every moment of half a turn: sometimes straight down the chute, sometimes not.
    const table = c.movers.find((m) => m.id === 'turntable'), n = 16, half = (Math.PI / table.spin) * 60;
    let through = 0;
    for (let i = 0; i < n; i++) if (roll(c, 0, 100, 0, 34, { tick: Math.round((i * half) / n), secs: 6, until: (p) => p.z > 180 }).portal) through++;
    check(through >= 2 && through <= 10, `a straight shot gets through the turntable to the ore chute ${through} times in ${n}`);
    const chute = roll(c, 0, 136, 0, 20);
    check(chute.portal && !chute.oob && chute.p.z > 189, `the ore chute feeds the powder ramp ${at(chute)}`);
    const cross = c.movers.filter((m) => m.id === 'orecart').map((m) => share(m.period, (t) => { const z = moverPos(m, t).z; return z < 106 || z > 134; }));
    check(cross.every((k) => k > 0.2), `the ore carts leave the gallery clear ${cross.map((k) => Math.round(k * 100) + '%').join(' and ')} of the time`);
    const water = roll(c, 100, 138, 0, 2, { secs: 20 });
    check(!water.oob && water.p.z > 176, `the flume carries a ball down past the water wheel ${at(water)}`);
    const roof = roll(c, 17, 0, 0, 0, { y: -2 + 8 });
    check(Math.abs(roof.p.x) < 13, `a ball on a town roof rolls back into the street ${at(roof)}`);
    const [kx, kz] = c.kegs[0], boom = roll(c, kx + 8, kz, -8, 0);
    check(boom.bumps && !boom.oob, `a TNT keg throws a ball back ${at(boom)}`);
  },
  dojo(c) {
    const side = share(c.movers.find((m) => m.id === 'shoji').period, (t) => c.movers.filter((m) => m.id === 'shoji').some((d) => c.doors.every((z) => Math.abs(moverPos(d, t).z - z) < c.bay / 2 + BALL.radius)));
    check(side < 0.75, `every row of screens has a clear doorway at least ${Math.round((1 - side) * 100)}% of the time`);
    const drum = roll(c, -6, 66, 0, 34);
    check(drum.bumps && !drum.oob && drum.p.x > 4, `the first drum throws a ball towards the bridge ${at(drum)}`);
    const arch = roll(c, 12, 90, 40, 0);
    check(!arch.oob && arch.p.x > 70, `a ball rolls over the arched bridge ${at(arch)}`);
    for (const [x, z] of [[45, 82], [56, 98]]) { const r = roll(c, x, z, 0, 0, { secs: 25 }); check(!r.oob && r.p.x < 30 && r.p.y > c.pondY, `the pond's current returns a ball at ${x}, ${z} ${at(r)}`); }
    const moon = roll(c, 7.5, 90, 0, 15);
    check(moon.portal && moon.p.z > 145, `the moon gate leads up to the temple ${at(moon)}`);
    const steps = roll(c, 96, 124, 0, 30);
    check(steps.p.z > c.steps.z1 && steps.p.y > c.high, `a firm shot climbs the temple steps ${at(steps)}`);
    const cup = roll(c, c.hole.x + 5, c.hole.z, -6, 0);
    check(cup.holed, 'a short putt inside the sumo ring drops');
  },
};
for (const [id, test] of Object.entries(holes)) {
  if (only && only !== id) continue;
  const c = course(id);
  console.log(c.name);
  check(mini.holes.includes(COURSES.indexOf(c)), 'is in the Mini Golf set');
  test(c);
  finish(c);
}
console.log(failed ? `${failed} check(s) failed` : 'All adventure hole checks passed');
process.exit(failed ? 1 : 0);
