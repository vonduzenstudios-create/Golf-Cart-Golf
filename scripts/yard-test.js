// Checks the Yard world's holes: each puzzle does what it looks like it does, wild shots never get lost, and the robot
// golfer finishes in a fair number of strokes. Name holes to check only those: node scripts/yard-test.js campout
import { initPhysics } from '../shared/sim.js';
import { courseById } from '../shared/courses/index.js';
import { DT } from '../shared/constants.js';
import { shoot, at, play } from './shot-kit.js';

await initPhysics();
let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };
const n0 = (v) => v.toFixed(0), where = (r) => `(${n0(r.x)}, ${n0(r.z)}${r.holed ? ', in' : ''})`;

const PUZZLES = {
  koipond(c, roll) {
    const far = [0, 60, 120, 180, 240, 300, 360].map((tick0) => roll(0, 24, 0, 34, { tick0, seconds: 3 }).z);
    check(Math.min(...far) < c.scarer.z && Math.max(...far) > c.scarer.z + 10, `the deer scarer stops some shots and lets others by (z ${far.map(n0).join(', ')})`);
    const back = roll(0, 62, 0, 10), over = roll(0, 62, 0, 46, { tick0: 40 });
    check(back.z < c.bridge.z0 + 6 && over.z > c.pond.z + 15, `a timid ball rolls back off the bridge and a firm one crosses (z ${n0(back.z)}, ${n0(over.z)})`);
    let bumped = 0;
    for (let k = 0; k < 330; k += 15) if (Math.abs(roll(0, 95, 0, 0.1, { tick0: k, seconds: 1.2 }).x) > 2) bumped++;
    check(bumped > 0 && bumped < 15, `a leaping koi can knock a ball off the bridge (${bumped} of 22 moments)`);
    const drift = roll(-15, 92, 0, 0, { seconds: 14 });
    check(drift.z > 118, `the pond drifts a ball to the far shore ${where(drift)}`);
    const ride = roll(79, 168, 14, 0, { seconds: 14 });
    check(ride.z < 96 && !ride.oob, `the stream carries a ball down to the bamboo ${where(ride)}`);
    for (const x of [130, 170]) { const r = roll(x, 28, 0, 0, { seconds: 14 }), R = Math.hypot(r.x - c.lagoon.x, r.z - c.lagoon.z); check(R < 18 && r.z < c.lagoon.z, `the lagoon washes a ball up on the beach ${where(r)}`); }
  },
  treehouse(c, roll) {
    const hits = Array.from({ length: 16 }, (_, i) => Math.abs(roll(0, 56, 0, 22, { tick0: i * 19, seconds: 1.1 }).x) > 1).filter(Boolean).length;
    check(hits > 0 && hits < 14, `the tyre swing has to be timed (hits ${hits} of 16)`);
    const door = [0, 60, 120, 180, 240, 300].map((tick0) => roll(0, 85, 0, 46, { tick0, seconds: 2.2 }).x);
    check(Math.max(...door) > c.door.x + 1 && Math.min(...door) < c.door.x - 1, `one bank off the crates goes out of the door when it is open (x ${door.map(n0).join(', ')})`);
    const fly = roll(90, 115, 12, 0);
    check(fly.x > 100 && !fly.oob, `the acorn catapult flings a ball to the gutters ${where(fly)}`);
    check(roll(58, 60, 26, 0).oob, 'the bare bough has no sides');
    const safe = roll(80, 80, 0, -14);
    check(!safe.oob && safe.z > c.gates[0].z, 'the plank walk stops a straight shot at its first board');
    const slid = roll(90, -10, 14, 0);
    check(slid.y < c.levels.look + 4, `the gutters run all the way down ${where(slid)}`);
  },
  greenhouse(c, roll) {
    const k = c.cacti[0];
    let back = 0;
    roll(k.x, k.z - 8, 0, 18, { seconds: 1.2, each: (b) => { back = Math.min(back, b.linvel().z); } });
    check(back < -8, `a cactus throws a ball back (${back.toFixed(0)} m/s)`);
    const ends = c.outlets.map((o, i) => roll(65, 88, 20, 0, { tick0: Math.round(((i + 0.2) * c.valve.period) / DT) }));
    check(ends[0].y > c.stage.h && ends[1].x > 90 && ends[1].z > 100 && Math.abs(ends[2].x) < 13, `the valve leads to three places ${ends.map(where).join(' ')}`);
    const line = roll(52, 105, 36, 50, { seconds: 4 });
    check(line.z > 152 || line.x > 100, `there is one straight line through the seed beds ${where(line)}`);
    const on = roll(132, c.fan.z, 0, 0, { tick0: 2 }), off = roll(132, c.fan.z, 0, 0, { tick0: Math.round((c.fan.on + 0.02) * c.fan.period / DT), seconds: 1.5 });
    check(on.oob && Math.abs(off.x - 132) < 0.5, 'the fan blows a ball off the staging, but only while it runs');
    check(roll(115, 30, -6, 0).x < 85, 'the chute runs down to the show bench');
  },
  campout(c, roll) {
    const soft = roll(0, 30, 0, 13), firm = roll(0, 30, 0, 30);
    check(soft.z < 66 && firm.z > 72, `the sleeping bags need a firm shot (z ${n0(soft.z)}, ${n0(firm.z)})`);
    check([0, 60, 120, 180, 240, 300].some((tick0) => roll(0, 130, 0, 34, { tick0 }).oob), 'straight out of the back of the tent is into the fire');
    const flap = [0, 60, 120, 180, 240, 300].map((tick0) => roll(3, 128, 0, 24, { tick0, seconds: 2 }).z);
    check(Math.min(...flap) < c.tent.z1 && Math.max(...flap) > c.tent.z1 + 6, `the back flap has to be timed (z ${flap.map(n0).join(', ')})`);
    const air = roll(106.5, 156, 0, -14);
    check(air.z < c.ditch.z0 - 10, `the airbed bounces a ball over the ditch ${where(air)}`);
    const log = roll(93, 146, 0, -28), miss = roll(101, 146, 0, -10);
    check(log.z < c.ditch.z0 && miss.z > c.ditch.z0, `the log crosses the ditch and a soft shot beside it does not (z ${n0(log.z)}, ${n0(miss.z)})`);
    const weak = roll(100, 48, 0, -11);
    check(weak.z > 30, `a weak putt rolls back off the hill (z ${n0(weak.z)})`);
  },
};

const only = process.argv.slice(2);
for (const id of Object.keys(PUZZLES)) {
  if (only.length && !only.includes(id)) continue;
  const c = courseById(id);
  console.log(c.name);
  PUZZLES[id](c, (x, z, vx, vz, opts) => shoot(c, at(c, x, z), { x: vx, y: 0, z: vz }, opts));

  // Hard shots in every direction from all along the route: each one ends somewhere it can be played from, in the cup,
  // or out of bounds and back where it was.
  let bad = [], out = 0, n = 0;
  c.path.slice(0, -1).forEach(([x, z], i) => {
    const [u, w] = c.path[i + 1], mx = (x + u) / 2, mz = (z + w) / 2;
    for (let k = 0; k < 4; k++) {
      const a = k * 1.57 + i * 0.6 + 0.3, r = shoot(c, at(c, mx, mz), { x: Math.sin(a) * 45, y: 9, z: Math.cos(a) * 45 }, { tick0: i * 97 + k * 41 });
      n++;
      if (r.oob) out++;
      else if (!r.holed && (!c.maskAt(r.x, r.z) || r.y > c.heightAt(r.x, r.z) + 5 || c.outOfPlay?.(r.x, r.z))) bad.push(where(r));
    }
  });
  check(!bad.length, `${n} wild shots all end somewhere playable (${out} out of bounds)${bad.length ? ': ' + bad.join(' ') : ''}`);
  const bot = play(c);
  check(bot.strokes >= 2 && bot.strokes <= c.par + 2, `the robot golfer holes out in ${bot.strokes} (par ${c.par}): ${bot.log.join(' > ')}`);
}
console.log(failed ? `${failed} check(s) failed` : 'All yard checks passed');
process.exit(failed ? 1 : 0);
