// Dinosaur world holes (Dinosaur Valley is in wild-test.js): the set pieces do what they are there for, and a simple robot
// golfer can get round every hole. Pass a hole id to check only that hole.
import { initPhysics } from '../shared/sim.js';
import { courseById } from '../shared/courses/index.js';
import { DEG, check, robot, runHoles, shot, some, timed } from './hole-checks.js';

await initPhysics();
runHoles({
  fossil(c) {
    const B = c.belts, ride = (z, tick) => shot(c, { x: B.x0 - 4, z }, 90 * DEG, 14, { startTick: tick }), swap = B.swap * 60;
    const withIt = ride(68.4, 20), against = ride(75.6, 20), later = ride(75.6, swap + 20);
    check(withIt.x > B.x1 && against.x < withIt.x - 12, `one belt carries a ball on, the other holds it back (${withIt.x.toFixed(0)} and ${against.x.toFixed(0)})`);
    check(later.x > against.x + 12, `the belts swap over (${later.x.toFixed(0)})`);
    const bite = Array.from({ length: 10 }, (_, k) => shot(c, { x: 66, z: 118 }, 0, 26, { startTick: k * 42 }));
    some(bite.filter((r) => r.portal).length, 10, 'the T. rex skull');
    check(bite.filter((r) => r.portal).every((r) => !r.oob && r.z > 160), 'a swallowed ball comes out at the ammonite');
    check(shot(c, { x: 50, z: 122 }, -90 * DEG, 45).x > 9, 'no straight way through the baffles');
    some(timed(c, 9, 29, { x: -10, z: 128 }, 0, 26, (r) => r.z > 160), 9, 'the swinging thigh bone');
    const curl = [24, 30, 36, 42, 48].map((s) => [s, shot(c, { x: 6, z: 166.6 }, 90 * DEG, s)]);
    check(curl.some(([, r]) => r.holed || Math.hypot(r.x - c.hole.x, r.z - c.hole.z) < 11), `a firm shot curls into the ammonite (${curl.map(([s, r]) => `${s}: ${r.holed ? 'in' : Math.hypot(r.x - c.hole.x, r.z - c.hole.z).toFixed(0) + ' m'}`).join(', ')})`);
    robot(c);
  },
  ptero(c) {
    for (const [i, name] of [[0, 'left'], [1, 'middle'], [2, 'right'], [3, 'hidden']]) {
      const p = c.pads[i], yaw = i === 3 ? 180 * DEG : 0, r = shot(c, { x: p.x, z: p.z - Math.cos(yaw) * 5 }, yaw, 12);
      check(r.pads === 1 && !r.oob && Math.hypot(r.x - p.to.x, r.z - p.to.z) < 16, `the ${name} thermal lands on its stack (${r.x.toFixed(0)}, ${r.z.toFixed(0)})`);
    }
    const [a, b] = c.bridge.slice(4, 6), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
    const roll = [16, 22, 28, 34, 40].map((s) => [s, shot(c, { x: 48, z: 114 }, yaw, s)]);
    check(roll.some(([, r]) => !r.oob && r.z > 150), `the backbone carries a ball round (${roll.map(([s, r]) => `${s}: ${r.oob ? 'lost' : `${r.x.toFixed(0)},${r.z.toFixed(0)}`}`).join('; ')})`);
    const leap = [16, 24, 32, 40, 47].map((s) => [s, shot(c, { x: c.ramp.x, z: 112 }, 0, s)]);
    check(leap[0][1].z < 150 && leap.some(([, r]) => !r.oob && r.z > 158), `the long jump wants a hard shot (${leap.map(([s, r]) => `${s}: ${r.oob ? 'lost' : r.z.toFixed(0)}`).join(', ')})`);
    some(timed(c, 9, 37, { x: 0, z: 120 }, 0, 26, (r) => !r.oob && r.z > 172), 9, 'the swooping pterosaurs');
    some(timed(c, 9, 37, { x: 14, z: 196 }, 90 * DEG, 30, (r) => !r.oob && r.x > 62), 9, 'the gusts');
    const up = [12, 18, 24, 30, 36].map((s) => [s, shot(c, { x: 78.5, z: 202 }, 0, s)]);
    check(up[0][1].z < 216 && up.some(([, r]) => r.holed || r.z > 234), `the climb wants a firm shot (${up.map(([s, r]) => `${s}: ${r.holed ? 'in' : r.z.toFixed(0)}`).join(', ')})`);
    robot(c);
  },
  swamp(c) {
    some(timed(c, 9, 31, { x: 0, z: 16 }, 0, 30, (r) => !r.oob && r.z > 58), 9, 'the crocodiles');
    const mud = shot(c, { x: 0, z: 84 }, 0, 24), hops = [6, 8, 10, 12].map((s) => shot(c, { x: 0, z: 74 }, Math.atan2(-12, 11), s)), hop = hops.find((r) => c.lilyD(r.x, r.z) < 0 && r.z > 81) || hops[0];
    check(mud.z < 124, `the bog stops a ball played straight across (${mud.z.toFixed(0)})`);
    check(c.lilyD(hop.x, hop.z) < 0 && hop.z > 81, `a gentle shot sits on the next lily pad (${hop.x.toFixed(0)}, ${hop.z.toFixed(0)})`);
    const sail = [30, 38, 45].map((s) => [s, shot(c, { x: 0, z: 150 }, 0, s)]);
    check(sail.some(([, r]) => !r.oob && r.x < -36), `the sail carries a hard shot round the bend (${sail.map(([s, r]) => `${s}: ${r.x.toFixed(0)},${r.z.toFixed(0)}`).join('; ')})`);
    const drift = shot(c, { x: c.riverX - 8, z: 134 }, 180 * DEG, 8);
    check(drift.z < 90, `the creek carries a gentle shot along (${drift.x.toFixed(0)}, ${drift.z.toFixed(0)})`);
    const log = shot(c, { x: c.portals[0].x, z: 108 }, 180 * DEG, 14);
    check(log.portal === 1 && log.x < -86, `the hollow log comes out past the frogs (${log.x.toFixed(0)}, ${log.z.toFixed(0)})`);
    some(timed(c, 9, 23, { x: -56, z: 50 }, -90 * DEG, 24, (r) => r.x < -92), 9, 'the frogs');
    robot(c);
  },
  meteor(c) {
    const break_ = [14, 20, 28].map((s) => [s, shot(c, { x: 0, z: 14 }, 0, s)]);
    check(break_.some(([, r]) => Math.abs(r.x) > 2), `the small craters bend a straight shot (${break_.map(([s, r]) => `${s}: ${r.x.toFixed(0)},${r.z.toFixed(0)}`).join('; ')})`);
    some(timed(c, 9, 61, { x: 0, z: 78 }, 0, 24, (r) => !r.oob && r.z > 98), 9, 'the stampede');
    const s = c.strikes[1];
    some(timed(c, 10, 30, { x: s.x - 14, z: s.z }, 90 * DEG, 20, (r) => !r.oob && r.x > s.x + 8), 10, 'a falling meteor');
    const wall = [16, 24, 32, 40, 47].map((v) => [v, shot(c, { x: 78, z: 174 }, 90 * DEG, v)]);
    check(wall[0][1].z < 214 && wall.some(([, r]) => !r.oob && r.z > 224), `the great crater wants a hard shot round the wall (${wall.map(([v, r]) => `${v}: ${r.x.toFixed(0)},${r.z.toFixed(0)}`).join('; ')})`);
    some(timed(c, 9, 53, { x: c.hole.x, z: c.hole.z - 22 }, 0, 16, (r) => r.holed || Math.hypot(r.x - c.hole.x, r.z - c.hole.z) < 9), 9, 'the triceratops guard');
    robot(c);
  },
}, courseById);
