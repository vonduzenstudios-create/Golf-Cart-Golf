// Checks every Hickory Hollow and Mini Golf hole: playable tee and cup, sensible lengths for the par, water that stays
// in its banks, and a cart that can drive the cart path (over the bridges) from the tee to the green.
import { initPhysics, Game } from '../shared/sim.js';
import { COURSES, COURSE_SETS } from '../shared/courses/index.js';
import { waterLevel } from '../shared/weather.js';
import { pointAlong, pathDist } from '../shared/math.js';

await initPhysics();
let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };
const PAR_LEN = { 3: [130, 200], 4: [270, 360], 5: [460, 520] };
const polyLen = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);

// Drive the cart path from the tee to the green.
function driveCartPath(c) {
  const g = new Game(c, { mode: 'solo' });
  const p = g.addPlayer('a', 1);
  const route = [[c.tee.x, c.tee.z - 11], ...c.cartPath];
  const L = polyLen(route);
  let along = 0, reached = false, respawns = 0, t = 0;
  for (; t < 60 * 240 && !reached; t++) {
    const b = p.cart.body, pos = b.translation(), q = b.rotation();
    const fwd = { x: 2 * (q.x * q.z + q.w * q.y), z: 1 - 2 * (q.x * q.x + q.y * q.y) };
    while (along < L) { const w = pointAlong(route, along); if (Math.hypot(w.x - pos.x, w.z - pos.z) > 9) break; along += 2; }
    const tgt = pointAlong(route, Math.min(L, along));
    const want = Math.atan2(tgt.x - pos.x, tgt.z - pos.z), have = Math.atan2(fwd.x, fwd.z);
    let d = want - have; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    g.setInput('a', { throttle: Math.abs(d) > 0.8 ? 0.4 : 0.85, steer: Math.max(-1, Math.min(1, -d * 2.5)), pitch: 0, roll: 0, jump: false, boost: false, brake: false, reset: false, horn: false });
    g.step();
    for (const e of g.events) {
      if (e.t === 'respawn') respawns++;
      // Through a tunnel or off a jump pad: pick the path up again at the nearest point still to come.
      if ((e.t === 'portal' && e.k === 'cart') || (e.t === 'pad' && e.id === 'a')) {
        const to = e.t === 'portal' ? { x: e.q[0], z: e.q[2] } : b.translation();
        let best = Infinity, at = along;
        for (let s = along; s < L; s += 2) { const w = pointAlong(route, s), d = Math.hypot(w.x - to.x, w.z - to.z); if (d < best) { best = d; at = s; } }
        along = at;
      }
    }
    g.events.length = 0;
    if (along >= L - 1 && Math.hypot(pos.x - route.at(-1)[0], pos.z - route.at(-1)[1]) < 10) reached = true;
  }
  check(reached && respawns === 0, `cart drove the cart path to the green in ${(t / 60).toFixed(0)} s (${respawns} respawns, ${Math.round(along)}/${Math.round(L)} m)`);
  g.free();
}

const set = COURSE_SETS.find((s) => s.id === 'hollow');
check(set.holes.length === 9, `Hickory Hollow has 9 holes (${set.holes.length})`);
check(set.holes.reduce((a, i) => a + COURSES[i].par, 0) === 36, 'par 36');

const mini = COURSE_SETS.find((s) => s.id === 'minigolf');
check(mini && mini.holes.length > 0, `Mini Golf set has holes (${mini?.holes.length})`);
// Name some holes on the command line to check only those: node scripts/course-test.js kitchen backyard
const only = process.argv.slice(2);
for (const i of [...set.holes, ...(mini?.holes || [])]) {
  const c = COURSES[i];
  if (only.length && !only.includes(c.id)) continue;
  console.log(`${c.name} (par ${c.par}, ${c.length} m)`);
  if (set.holes.includes(i)) {
    const [lo, hi] = PAR_LEN[c.par];
    check(c.length >= lo && c.length <= hi, `length suits a par ${c.par}`);
  } else check(c.length >= 60 && c.length <= 1000, `mini golf hole has a sensible length (${c.length} m)`);
  const h = c.hole;
  check(waterLevel(c, h.x, h.z) === null && waterLevel(c, c.tee.x, c.tee.z) === null, 'tee and cup are dry');
  let dev = 0;
  for (let a = 0; a < 8; a++) dev = Math.max(dev, Math.abs(c.heightAt(h.x + Math.cos(a) * 3, h.z + Math.sin(a) * 3) - h.y));
  check(dev < 0.25, `cup sits on a flat spot (${dev.toFixed(2)} m)`);
  let teeDev = 0;
  for (const dx of [-7.8, -2.6, 2.6, 7.8]) for (const dz of [0, -11]) teeDev = Math.max(teeDev, Math.abs(c.heightAt(c.tee.x + dx, c.tee.z + dz) - c.heightAt(c.tee.x, c.tee.z)));
  check(teeDev < 0.3, `tee box is level (${teeDev.toFixed(2)} m)`);
  for (const w of c.waters) {
    // Every point just outside the water must be above its surface, or it would spill.
    let low = Infinity;
    for (let x = w.box.minX; x < w.box.maxX; x += 1.5) for (let z = w.box.minZ; z < w.box.maxZ; z += 1.5) {
      const d = w.dist(x, z);
      // Joined bodies (a creek running into a lake) share a level: their overlap is not a bank.
      if (d > 0.5 && d < 2 && c.maskAt(x, z) && !c.waters.some((o) => o !== w && o.dist(x, z) < 2.5)) low = Math.min(low, c.heightAt(x, z) - w.level);
    }
    check(low > 0, `water at ${w.level.toFixed(1)} m stays in its banks (lowest bank +${low.toFixed(2)} m)`);
  }

  driveCartPath(c);
}
console.log(failed ? `${failed} check(s) failed` : 'All course checks passed');
process.exit(failed ? 1 : 0);
