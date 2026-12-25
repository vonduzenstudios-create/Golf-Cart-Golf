// The line-up button: every hole from the tee, walls, water, moving over a narrow lane, and online prediction.
import { initPhysics, Game } from '../shared/sim.js';
import { COURSES, courseById } from '../shared/courses/index.js';
import { planLineUp, liningUp } from '../shared/lineup.js';
import { aimPoint, qRotate } from '../shared/math.js';
import { encodeInput, decodeInput } from '../shared/match.js';
import { CART } from '../shared/constants.js';

await initPhysics();
let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };
const input = (o = {}) => ({ throttle: 0, steer: 0, pitch: 0, roll: 0, jump: false, boost: false, brake: false, reset: false, horn: false, lineup: false, ...o });
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const take = (g, t) => { const e = g.events.filter((x) => x.t === t); g.events.length = 0; return e; };

/** A solo game that is ready for the first shot, with the cart put `dist` metres from the ball at `angle` from the aim line. */
function setup(course, dist, angle, { mode = 'solo', extra } = {}) {
  const g = new Game(extra ? { ...course, ...extra } : course, { mode });
  const p = g.addPlayer('a', 1);
  while (g.shotPhase('a') !== 'aim') g.step();
  place(g, p, dist, angle);
  return { g, p };
}
function aimOf(g, p) { const b = p.ball.body.translation(), t = aimPoint(g.course, b.x, b.z); return Math.atan2(t.x - b.x, t.z - b.z); }
function place(g, p, dist, angle) {
  const b = p.ball.body.translation(), a = aimOf(g, p) + angle;
  const x = b.x + Math.sin(a) * dist, z = b.z + Math.cos(a) * dist;
  g.teleportCart(p.cart, x, g.course.heightAt(x, z) + CART.rideHeight + 0.1, z, a + 0.7);
  for (let i = 0; i < 40; i++) g.step();
  g.events.length = 0;
}
/** Tap the button and run until the cart is let go. Reports where it ended up. */
function press(g, p, held = {}) {
  let maxStep = 0, last = { ...p.cart.body.translation() }, ticks = 0;
  g.setInput('a', input({ ...held, lineup: true })); g.step();
  const ev = take(g, 'lineup')[0];
  g.setInput('a', input(held));
  while (liningUp(p.cart) && ticks++ < 300) {
    g.step();
    const n = p.cart.body.translation();
    maxStep = Math.max(maxStep, Math.hypot(n.x - last.x, n.y - last.y, n.z - last.z));
    last = { ...n };
  }
  const t = p.cart.body.translation(), b = p.ball.body.translation(), f = qRotate(p.cart.body.rotation(), { x: 0, y: 0, z: 1 });
  const aim = aimOf(g, p);
  return { ev, maxStep, secs: ticks / 60, dist: Math.hypot(b.x - t.x, b.z - t.z),
    offBall: Math.abs(wrap(Math.atan2(b.x - t.x, b.z - t.z) - aim)), offYaw: Math.abs(wrap(Math.atan2(f.x, f.z) - aim)) };
}
const good = (r) => r.ev?.ok && r.offBall < 0.03 && r.offYaw < 0.04 && r.dist > 4.5 && r.dist < 9.5;

console.log('From beside the tee line on every hole');
for (const course of COURSES) {
  const { g, p } = setup(course, 6, 2.8);
  const r = press(g, p);
  let hit = null;
  if (r.ev?.ok) for (let i = 0; i < 180 && !hit; i++) { g.setInput('a', input({ throttle: 1 })); g.step(); hit = take(g, 'hit')[0]; }
  const v = p.ball.body.linvel();
  const off = hit ? Math.abs(wrap(Math.atan2(v.x, v.z) - aimOf(g, p))) : 9;
  check(good(r) && r.maxStep < 0.8 && off < 0.12, `${course.id}: ${JSON.stringify(r.ev)} ${r.dist.toFixed(1)} m behind, ${r.secs.toFixed(2)} s, biggest step ${r.maxStep.toFixed(2)} m, shot ${(off * 57.3).toFixed(1)} deg off the arrows`);
  g.free();
}

console.log('Rules');
const green = courseById('green');
{
  const { g, p } = setup(green, 20, 1);
  const before = { ...p.cart.body.translation() };
  const r = press(g, p), now = p.cart.body.translation();
  check(r.ev?.why === 'far' && Math.hypot(now.x - before.x, now.z - before.z) < 0.1, 'too far away: refused, and the cart stays put');
  place(g, p, 7, 0.1);
  const s = press(g, p, { throttle: 1, boost: true });
  for (let i = 0; i < 90; i++) g.step();
  check(good(s) && !g.rules.strokes.a, 'throttle and boost held through the line-up do not ram the ball');
  g.setInput('a', input()); g.step();
  g.setInput('a', input({ throttle: 1 }));
  for (let i = 0; i < 120; i++) g.step();
  check(g.rules.strokes.a === 1, 'letting go and driving again takes the shot');
  check(planLineUp(g, 'a').why === 'shot', 'no line-up while the ball is moving');
  g.free();
}
{
  // From inside the ball, where a ram would not count until the cart had backed away.
  const { g, p } = setup(green, 0.4, 0.3);
  const r = press(g, p);
  for (let i = 0; i < 3; i++) g.step();
  check(good(r) && p.cart.armed && !g.rules.strokes.a, 'works from on top of the ball, and the shot is live afterwards');
  g.free();
}
{
  const g = new Game(green, { mode: 'chaos' });
  g.addPlayer('a', 1);
  for (let i = 0; i < 240; i++) g.step();
  check(planLineUp(g, 'a').why === 'shot', 'not offered in chaos');
  g.free();
}

console.log('Walls');
// Walls stood round the ball on the first tee: [along the aim line, across it, half width, half length].
const walled = (dist, angle, walls) => {
  const probe = setup(green, 6, 0), b = { ...probe.p.ball.body.translation() }, a = aimOf(probe.g, probe.p);
  probe.g.free();
  const solids = walls.map(([along, across, hx, hz]) => ({ shape: 'box', x: b.x + Math.sin(a) * along + Math.cos(a) * across, y: b.y, z: b.z + Math.cos(a) * along - Math.sin(a) * across, hx, hy: 3, hz, yaw: a }));
  return setup(green, dist, angle, { extra: { solids: [...(green.solids || []), ...solids] } });
};
{
  const { g, p } = walled(6, 0.3, [[-3.5, 0, 12, 0.5]]);
  const before = { ...p.cart.body.translation() };
  const r = press(g, p), now = p.cart.body.translation();
  check(r.ev?.ok === 0 && r.ev.why === 'room' && Math.hypot(now.x - before.x, now.z - before.z) < 0.1, 'ball against a wall: refused, and the cart stays put');
  g.free();
}
{
  const { g, p } = walled(6, 0.3, [[-8, 0, 12, 0.5]]);
  const r = press(g, p);
  check(good(r) && r.dist < 6.5, `wall a little way back: stops short of it (${r.dist.toFixed(1)} m behind)`);
  g.free();
}
{
  // Cart ahead and to one side, with a wall across that side: it has to go the long way round.
  const { g, p } = walled(7, Math.PI / 2, [[-5, 9.5, 7, 0.4]]);
  const da = planLineUp(g, 'a').line?.[6];
  const r = press(g, p);
  check(good(r) && Math.abs(da) > Math.PI, 'wall on the short way: goes round the other side');
  g.free();
}
{
  const { g, p } = walled(6, 0, [[0, 3.2, 0.4, 14], [0, -3.2, 0.4, 14]]);
  const hop = planLineUp(g, 'a').line?.[2];
  let top = 0;
  const y0 = p.ball.body.translation().y, step = g.step.bind(g);
  g.step = () => { step(); const t = p.cart.body.translation(), b = p.ball.body.translation(); if (Math.hypot(t.x - b.x, t.z - b.z) < 1) top = t.y - y0; };
  const r = press(g, p);
  check(good(r) && hop === 1 && top > 1.8 + 0.3, `narrow lane: hops over the ball (${top.toFixed(1)} m above its middle)`);
  g.free();
}
{
  // A lane wide enough to turn in close to the ball, but not at the cart's distance from it.
  const { g, p } = walled(9, 0, [[0, 6.6, 0.4, 20], [0, -6.6, 0.4, 20]]);
  const line = planLineUp(g, 'a').line;
  const r = press(g, p);
  check(good(r) && line[2] === 0 && line[14] > 0, 'wider lane: drives round close to the ball');
  g.free();
}
{
  // On a slope the ground behind the ball is well below it.
  const valley = courseById('dino'), x = 4, z = 82;
  const { g, p } = setup(valley, 6, 0.5);
  p.ball.body.setTranslation({ x, y: g.course.heightAt(x, z) + 1.8, z }, true);
  place(g, p, 6, 2.6);
  check(good(press(g, p)), 'works on a ramp');
  g.free();
}
{
  // Another lane, on the far side of a wall.
  const { g, p } = walled(6, Math.PI / 2, [[0, 3.2, 0.4, 20], [0, -3.2, 0.4, 20]]);
  const r = press(g, p);
  check(r.ev?.why === 'room', 'a wall between the cart and its ball: refused');
  g.free();
}

console.log('Online');
{
  // Server and predicting client, with the client 8 ticks ahead and corrected by snapshots, as in NetSession.
  const { g: srv, p } = setup(green, 7, 2.2, { mode: 'together' });
  const cli = new Game(green, { mode: 'together', authoritative: false });
  const cp = cli.addPlayer('a', 1);
  cli.applyState(JSON.parse(JSON.stringify(srv.serialize())));
  const pending = [];
  let worst = 0, sent = 0;
  for (let i = 0; i < 180; i++) {
    const inp = decodeInput(encodeInput(input({ lineup: i > 10 && i < 18, throttle: i < 120 ? 0 : 1 })));
    pending.push({ s: i, i: inp });
    cli.setInput('a', inp); cli.step();
    if (i < 8) continue;
    const ack = i - 8;
    srv.setInput('a', pending.find((x) => x.s === ack).i); srv.step(); sent++;
    if (sent % 2) continue;
    const before = { ...cp.cart.body.translation() };
    cli.applyState(JSON.parse(JSON.stringify(srv.serialize())));
    while (pending.length && pending[0].s <= ack) pending.shift();
    for (const x of pending) { cli.setInput('a', x.i); cli.step(); }
    const t = cp.cart.body.translation();
    worst = Math.max(worst, Math.hypot(t.x - before.x, t.y - before.y, t.z - before.z));
  }
  check(worst < 0.05, `prediction matches the server (largest correction ${(worst * 100).toFixed(1)} cm)`);
  check(srv.rules.strokes.a === 1 && !p.cart.line, 'server lined the cart up and counted the shot after it');
  srv.free(); cli.free();
}
console.log(failed ? `${failed} check(s) failed` : 'All checks passed');
process.exit(failed ? 1 : 0);
