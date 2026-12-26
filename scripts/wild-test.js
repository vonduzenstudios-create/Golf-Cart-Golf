// Wild nature mini golf holes (Magma Mountain, Coral Reef, Crystal Cavern, Dinosaur Valley): the set piece of each hole
// does what it is there for, and a simple robot golfer can get round every one of them in a sensible number of strokes.
// Pass a hole id to check only that hole. The generic checks (flat cup, level tee, cart path) are in course-test.js.
import { initPhysics } from '../shared/sim.js';
import { courseById } from '../shared/courses/index.js';
import { DEG, check, robot, runHoles, shot, some, timed } from './hole-checks.js';

await initPhysics();
runHoles({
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
}, courseById);
