// The Castle world's newer holes: Royal Garden, Dragon's Hoard, Wizard's Tower and Dungeon Escape. Rolls real balls at
// each hole's set pieces, then has a robot golfer play the whole hole. `node scripts/castle-test.js dungeon` runs one.
import { initPhysics, moverAngle, moverPos } from '../shared/sim.js';
import { courseById } from '../shared/courses/index.js';
import { BALL } from '../shared/constants.js';
import { roll, at, robot } from './robot-golfer.js';

await initPhysics();
let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };
/** Share of the ticks in a period (seconds) for which something holds. */
const share = (secs, ok) => { let n = 0; for (let t = 0; t < secs * 60; t++) if (ok(t)) n++; return n / (secs * 60); };
const pct = (k) => `${Math.round(k * 100)}%`;
/** How many of n shots, started at even moments through a period, do what they should. */
const tries = (n, period, shot) => { let k = 0; for (let i = 0; i < n; i++) if (shot(Math.round((i * period * 60) / n))) k++; return k; };

const holes = {
  royalgarden(c) {
    const [h] = c.hoops;
    const fast = roll(c, h.x, h.z - 5, 0, 16, { secs: 1.6 }), slow = roll(c, h.x - 5.5, h.z - 8, 0, 16, { secs: 1.6 });
    check(fast.p.z > slow.p.z + 8, `a hoop speeds a ball on, a flower bed holds it back (${fast.p.z.toFixed(0)} m against ${slow.p.z.toFixed(0)} m)`);
    const stile = tries(12, Math.PI / 0.9, (tick) => roll(c, 4.4, 88, 0, 32, { tick, secs: 5, until: (p) => p.z > 111 }).p.z > 109);
    check(stile >= 2 && stile <= 10, `the turnstile lets ${stile} of 12 straight shots into the middle of the maze`);
    const arch = tries(8, 5, (tick) => roll(c, 8, 94, 26, 0, { tick, secs: 4 }).portal);
    check(arch >= 2 && arch <= 7, `the topiary guards the secret arch: ${arch} of 8 shots get through`);
    const [p] = c.portals, out = roll(c, p.x - 4, p.z, 12, 0);
    check(out.portal && !out.oob && out.p.x > 95, `the secret arch leads past the fountain ${at(out)}`);
    for (const [x, z] of [[70, 150], [92, 150], [68, 114], [90, 112], [80, 146]]) { const r = roll(c, x, z, 0, 0, { secs: 25 }); check(!r.oob && r.p.x < c.pool.x0 + 4, `the pool's current brings a ball at ${x}, ${z} back to the near side ${at(r)}`); }
    const isle = roll(c, 50, 136.6, 23, 0);
    check(!isle.oob && Math.hypot(isle.p.x - c.pool.isle.x, isle.p.z - c.pool.isle.z) < c.pool.isle.r, `a measured putt stops on the fountain island ${at(isle)}`);
    const ring = tries(10, Math.PI / 0.3, (tick) => roll(c, 8, 173, -22, 0, { tick, secs: 5, until: (q) => Math.hypot(q.x - c.hole.x, q.z - c.hole.z) < 9 }).p.x < -13);
    check(ring >= 2 && ring <= 8, `the turning hedge lets ${ring} of 10 shots in to the cup`);
  },
  dragonhoard(c) {
    const across = roll(c, 7.5, 62, -8.5, 34, { until: (p) => p.z > 109 });
    check(!across.oob && across.p.z > 104, `one diagonal shot crosses the broken causeway ${at(across)}`);
    check(roll(c, 0, 62, 0, 25).oob, 'a straight one falls through the gap');
    const inn = (z, tick) => roll(c, -25, z, -14, 0, { tick });
    const a = inn(122, 0), b = inn(138, 0), a2 = inn(122, c.swap * 60), b2 = inn(138, c.swap * 60);
    check([a, b, a2, b2].every((r) => r.portal === 1 && !r.oob) && a.p.z > 240 && b.p.z < 170 && a2.p.z < 170 && b2.p.z > 240, `the chests take turns: one leads to the vault ${at(a)}, the mimic spits the ball back ${at(b)}`);
    const hall = tries(13, c.fire.period, (tick) => roll(c, 50, 166, 0, 46, { tick, secs: 6, until: (p) => p.z > 214 }).p.z > 212);
    check(hall >= 3 && hall <= 11, `${hall} of 13 firm shots get past the fire`);
    const t = c.movers.find((m) => m.id === 'tail'), hit = tries(10, t.period, (tick) => roll(c, 2, 118, 26, 6, { tick, secs: 4, until: (p) => p.x > 38 }).p.x > 37);
    check(hit >= 2 && hit <= 9, `the tail lets ${hit} of 10 shots slip by`);
    const her = roll(c, c.dragon.x + 2, c.dragon.z - 1, 0, 0, { y: 12 });
    check(!her.oob && her.p.y < 4, `a ball dropped on the dragon rolls off her ${at(her)}`);
    const nest = roll(c, -14, 260, -19, 0);
    check(!nest.oob, `a ball climbs the gold to the nest ${at(nest)}`);
  },
  wizardtower(c) {
    const { exits, period } = c.runes, want = [[100, 60], [0, 0], [60, -10], [0, 0]];
    exits.forEach((e, i) => { const r = roll(c, 6.4, 100, 0, 16, { tick: Math.round((i + 0.1) * period * 60) % (4 * period * 60), secs: 1.4 }); check(r.portal === 1 && !r.oob && Math.hypot(r.p.x - e.x, r.p.z - e.z) < 24, `rune ${e.color} leads to ${want[i]} ${at(r)}`); });
    const books = tries(12, 5, (tick) => roll(c, 0, 4, 0, 40, { tick, secs: 5, until: (p) => p.z > 60 }).p.z > 58);
    check(books >= 2 && books <= 10, `${books} of 12 straight shots get past the books`);
    const up = [roll(c, 0, 54, 0, 30), roll(c, 52, 99, 30, 0), roll(c, 95, 50, 0, -30)].map((r, i) => r.p.y > c.floors[i + 1] + 1);
    check(up.every(Boolean), 'a firm shot climbs each of the three ramps');
    const lift = roll(c, 86, -12, -10, 0);
    check(lift.pad && !lift.oob && lift.p.x < 52 && lift.p.y > 10, `the levitation rune carries a ball over the gap ${at(lift)}`);
    const fall = roll(c, 74, -14, -8, 0, { y: 0 }); check(fall.oob, 'a ball that misses it falls through');
    const ledge = roll(c, 86, -2.6, -30, 0); check(!ledge.oob && ledge.p.x < 52, `the ledge is a safe way round ${at(ledge)}`);
    const pop = roll(c, 10, 95, 14, 0, { secs: 3 }); check(pop.bumps, 'a potion pops a ball away');
    const cup = tries(10, 20, (tick) => roll(c, 30, 50, 17, 0, { tick, secs: 6 }).holed);
    check(cup >= 1, `${cup} of 10 putts from 20 m roll in between the planets`);
  },
  dungeon(c) {
    const P = c.movers.filter((m) => m.id === 'portcullis');
    const open = share(c.gate.period, (t) => P.every((m) => moverPos(m, t).y - 2.5 > BALL.radius * 2 + 0.1));
    const run = tries(15, c.gate.period, (tick) => roll(c, 0, 8, 0, 46, { tick, secs: 5, until: (p) => p.z > 72 }).p.z > 70);
    check(run >= 2 && run <= 11, `one firm shot runs under all three portcullises ${run} times in 15 (all open together ${pct(open)})`);
    const H = c.movers.filter((m) => m.id === 'hatch'), shut = H.map((m) => share(m.period, (t) => moverAngle(m, t) > -0.03));
    check(shut.every((k) => k > 0.3 && k < 0.6), `the trapdoors are shut ${shut.map(pct).join(' and ')} of the time`);
    const over = tries(16, 8, (tick) => { const r = roll(c, 0, 86, 27, 20, { tick, secs: 6, until: (p) => p.x > 44 }); return !r.oob && r.p.x > 42; });
    check(over >= 2 && over <= 12, `${over} of 16 shots straight over the trapdoors reach the door`);
    const ram = tries(10, 5, (tick) => roll(c, 56, 122, 0, 44, { tick, secs: 5, until: (p) => p.z > 176 }).p.z > 172);
    check(ram >= 2 && ram <= 9, `${ram} of 10 shots get past the stone rams`);
    for (const x of [38, 20, 0]) { const r = roll(c, x, 196, 0, 0, { secs: 20 }); check(!r.oob && r.p.x < c.river.x0, `the river carries a ball from x ${x} out of the sewer ${at(r)}`); }
    const top = roll(c, -34, 203, 0, 40);
    check(top.p.y > c.top && !top.oob, `a firm shot climbs the stairs to the yard ${at(top)}`);
    const ledge = roll(c, 40, 204, -14, 0); check(!ledge.oob, `a ball can sit on the ledge ${at(ledge)}`);
  },
};
const only = process.argv[2];
for (const [id, test] of Object.entries(holes)) {
  if (only && only !== id) continue;
  const c = courseById(id);
  console.log(`${c.name} (par ${c.par}, ${c.length} m)`);
  test(c);
  const n = robot(c, 15);
  check(n, `a robot golfer finishes in ${n} strokes, inside the 15 limit`);
}
console.log(failed ? `${failed} check(s) failed` : 'All castle hole checks passed');
process.exit(failed ? 1 : 0);
