// The long putt-putt holes (Windmill Wharf, Pirate Cove, Neon Nebula, Candy Land, Haunted Manor): the tee and cup are
// sound, every pipe and jump pad delivers a ball where it should, a cart can drive the whole way round, and a robot
// golfer that only knows how to try shots can finish. Pass hole ids to check only those holes; V=1 lists every shot.
import { initPhysics, Game } from '../shared/sim.js';
import { COURSES } from '../shared/courses/index.js';
import { BALL, RULES } from '../shared/constants.js';
import { aimPoint, mulberry32, pathDist, pointAlong } from '../shared/math.js';
import { pathLen } from '../shared/courses/wild.js';

await initPhysics();
let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };
const IDS = ['windmill', 'pirate', 'neon', 'candy', 'haunted', 'witch', 'catacombs', 'clocktower', 'ghosttrain', 'pirateport', 'smugglers', 'treasuremap', 'broadside'];
const only = process.argv.slice(2);

/** Rams a ball lying at `from` along a heading, with the game's own hit, and follows it until it stops. */
function shot(c, from, yaw, speed, startTick = 0) {
  const g = new Game(c, { mode: 'solo' }), p = g.addPlayer('a', 1), b = p.ball;
  g.rules.phase = 'play'; g.rules.turn = 'a'; g.rules.turnPhase = 'aim'; g.tick = startTick;
  const y = from.y ?? c.heightAt(from.x, from.z) + BALL.radius + 0.02;
  b.body.setTranslation({ x: from.x, y, z: from.z }, true);
  b.lastRest = { x: from.x, y, z: from.z };
  const d = { x: Math.sin(yaw), y: 0, z: Math.cos(yaw) };
  g.applyHit(p.cart, b, d, d, speed / 1.95, { x: from.x, y, z: from.z });
  const r = { holed: false, oob: false, rest: false, pads: 0, pipes: 0, trail: [], ticks: 0 };
  for (let t = 0; t < 60 * 15; t++) {
    g.step();
    const q = b.body.translation();
    if (t % 6 === 0) r.trail.push([q.x, q.y, q.z]);
    for (const e of g.events) { if (e.t === 'holed') r.holed = true; if (e.t === 'oob') { r.oob = true; r.at = e.p; } if (e.t === 'pad' && e.k === 'ball') r.pads++; if (e.t === 'portal' && e.k === 'ball') r.pipes++; if (e.t === 'rest') r.rest = true; }
    g.events.length = 0;
    r.ticks = g.tick;
    if (r.holed || r.oob || r.rest) break;
  }
  const q = b.body.translation();
  Object.assign(r, { x: q.x, y: q.y, z: q.z });
  g.free();
  return r;
}

/** Plays a hole by trying a fan of shots each turn and keeping the one that leaves the least of the route to go. */
function robot(c) {
  const L = pathLen(c.path);
  const left = (p) => { const a = pathDist(p.x, p.z, c.path); return L - a.along + a.d * 0.8; };
  let at = { ...c.tee }, strokes = 0, tick = 200, shots = 0;
  const log = [];
  while (strokes < RULES.maxStrokes) {
    const d = Math.hypot(c.hole.x - at.x, c.hole.z - at.z), aim = aimPoint(c, at.x, at.z);
    const base = Math.atan2(aim.x - at.x, aim.z - at.z);
    let best = null;
    const speeds = d < 25 ? [8, 12, 17, 24] : [14, 22, 32, 44, 56];
    for (const da of [0, -0.1, 0.1, -0.22, 0.22, -0.45, 0.45, Math.PI]) {
      for (const sp of speeds) {
        const r = shot(c, at, base + da, sp, tick);
        shots++;
        const score = r.holed ? -100 : r.oob ? 1e4 : left(r);
        if (!best || score < best.score) best = { ...r, score, sp, da };
        if (r.holed) break;
      }
      if (best.holed || (Math.abs(da) >= 0.22 && best.score < left(at) - 25)) break;
    }
    strokes += best.oob ? 2 : 1;
    log.push(best.holed ? 'in' : `${best.x.toFixed(0)},${best.z.toFixed(0)}`);
    if (process.env.V) console.log(`    ${strokes}: from ${at.x.toFixed(0)},${at.z.toFixed(0)} at ${best.sp} m/s (${best.da}) to ${log.at(-1)}, ${best.score.toFixed(0)} m to go, height ${(best.y - BALL.radius - c.heightAt(best.x, best.z)).toFixed(2)}${best.pipes ? ', pipe' : ''}${best.pads ? ', pad' : ''}${best.oob ? ', OUT ' + best.at : ''}`);
    if (best.holed) break;
    if (!best.oob) at = { x: best.x, z: best.z, y: best.y };
    tick = best.ticks + 400;
  }
  check(log.at(-1) === 'in' && strokes <= c.par + 3 && strokes >= c.par - 3, `the robot golfer holes out in ${strokes} (par ${c.par}, ${shots} shots tried): ${log.join(' > ')}`);
}

/** Drives the cart path. Pipes and pads throw the cart ahead, so progress is picked up again from where it lands. */
function drive(c) {
  const g = new Game(c, { mode: 'solo' }), p = g.addPlayer('a', 1);
  p.ball.body.setTranslation({ x: c.hole.x, y: 80, z: c.hole.z }, true);
  const route = [[c.tee.x, c.tee.z - 11], ...c.cartPath], L = pathLen(route);
  let along = 0, reached = false, respawns = 0, t = 0, stuck = 0, back = 0;
  for (; t < 60 * 150 && !reached; t++) {
    const b = p.cart.body, pos = b.translation(), q = b.rotation(), v = b.linvel();
    const fwd = { x: 2 * (q.x * q.z + q.w * q.y), z: 1 - 2 * (q.x * q.x + q.y * q.y) };
    while (along < L) { const w = pointAlong(route, along); if (Math.hypot(w.x - pos.x, w.z - pos.z) > 8) break; along += 1; }
    const w = pointAlong(route, Math.min(L, along));
    let d = Math.atan2(w.x - pos.x, w.z - pos.z) - Math.atan2(fwd.x, fwd.z);
    while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    // Back off and try again when something is in the way, as a player would.
    stuck = Math.hypot(v.x, v.z) < 1 && t > 240 ? stuck + 1 : 0;
    if (stuck > 30) { back = 40; stuck = 0; }
    g.setInput('a', { throttle: back-- > 0 ? -1 : Math.abs(d) > 0.8 ? 0.4 : 0.8, steer: Math.max(-1, Math.min(1, -d * 2.5)), pitch: 0, roll: 0, jump: false, boost: false, brake: false, reset: false, horn: false });
    g.step();
    for (const e of g.events) { if (e.t === 'respawn') { respawns++; if (process.env.V) console.log('    respawn from', pos); } if (e.t === 'portal' && e.k === 'cart') along = Math.max(along, pathDist(e.q[0], e.q[2], route).along); }
    g.events.length = 0;
    if (along >= L - 1 && Math.hypot(pos.x - route.at(-1)[0], pos.z - route.at(-1)[1]) < 10) reached = true;
  }
  const pos = p.cart.body.translation();
  check(reached && respawns === 0, `a cart drives the whole way round in ${(t / 60).toFixed(0)} s (${respawns} respawns, ${Math.round(along)} of ${Math.round(L)} m, at ${pos.x.toFixed(0)},${pos.y.toFixed(1)},${pos.z.toFixed(0)})`);
  g.free();
}

for (const id of IDS) {
  if (only.length && !only.includes(id)) continue;
  const c = COURSES.find((k) => k.id === id);
  if (!c.outOfPlay) continue;
  console.log(`${c.name} (par ${c.par}, ${c.length} m, ${c.decks.length} walls, ${c.props.length} props)`);
  // The route itself never leaves the lanes or crosses a pit.
  const jumps = [...(c.portals || []), ...(c.pads || []), ...(c.leap ? [c.leap] : [])];
  let bad = null;
  for (let a = 0; a < pathLen(c.cartPath); a += 1) {
    const w = pointAlong(c.cartPath, a);
    if ((c.out(w.x, w.z) > -1 || c.inPit(w.x, w.z)) && !jumps.some((j) => { const s = pathDist(w.x, w.z, [[j.x, j.z], [j.to.x, j.to.z]]); return s.d < 8; })) bad = bad || w;
  }
  check(!bad, `the cart route stays on the course${bad ? ` (off at ${bad.x.toFixed(0)}, ${bad.z.toFixed(0)})` : ''}`);
  for (const [k, p] of (c.portals || []).entries()) {
    // Some have a door that opens and shuts, so try a few moments.
    // A pipe that changes its mind (`cycle`) is right when the ball comes out at any of its ends.
    const ends = p.cycle ? p.cycle.to : [p.to];
    let r;
    for (let k0 = 0; k0 < 8 && !(r?.pipes > 0); k0++) r = shot(c, { x: p.x - Math.sin(p.yaw) * 6, z: p.z - Math.cos(p.yaw) * 6 }, p.yaw, 18, k0 * 50);
    const gone = Math.min(...ends.map((e) => Math.hypot((r.at?.[0] ?? r.x) - e.x, (r.at?.[2] ?? r.z) - e.z)));
    check(r.pipes > 0 && !r.oob && gone < 45, `pipe ${k + 1} takes a ball to its other end (${r.x.toFixed(0)}, ${r.z.toFixed(0)}${r.holed ? ', in the cup' : ''}${r.oob ? ', out' : ''})`);
  }
  for (const [k, p] of (c.pads || []).entries()) {
    const l = Math.hypot(p.to.x - p.x, p.to.z - p.z), ux = (p.to.x - p.x) / l, uz = (p.to.z - p.z) / l;
    // A pad may name the heading it is reached on (`from`), when the straight line to it is not open.
    const yaw = p.from ?? Math.atan2(ux, uz);
    const r = shot(c, { x: p.x - Math.sin(yaw) * 9, z: p.z - Math.cos(yaw) * 9 }, yaw, 16);
    check(r.pads > 0 && !r.oob && c.out(r.x, r.z) < 0, `pad ${k + 1} throws a ball to the next part (${r.x.toFixed(0)}, ${r.z.toFixed(0)})`);
  }
  // Wherever a shot goes, the ball ends up somewhere a cart can reach it: on the ground inside the lanes.
  const rnd = mulberry32(7), lost = [];
  let out = 0, n = 0;
  while (n < 60) {
    const w = pointAlong(c.path, rnd() * pathLen(c.path)), at = { x: w.x + (rnd() - 0.5) * 6, z: w.z + (rnd() - 0.5) * 6 };
    if (c.out(at.x, at.z) > -2.2 || c.inPit(at.x, at.z)) continue;
    n++;
    const r = shot(c, at, rnd() * Math.PI * 2, 15 + rnd() * 49, Math.floor(rnd() * 600));
    if (r.oob) out++;
    else if (!r.holed && (c.out(r.x, r.z) > 0 || r.y - BALL.radius - c.heightAt(r.x, r.z) > 0.6)) lost.push(`${r.x.toFixed(0)},${(r.y - BALL.radius).toFixed(1)},${r.z.toFixed(0)}`);
  }
  check(!lost.length && out < n * 0.3, `${n} wild shots all end up playable (${out} out of bounds${lost.length ? `, stranded at ${lost.join(' ')}` : ''})`);
  drive(c);
  robot(c);
}
console.log(failed ? `${failed} check(s) failed` : 'All putt-putt hole checks passed');
process.exit(failed ? 1 : 0);
