// Checks the generic course hooks on a small flat test course: sliding and swinging movers, conveyor belts, low
// gravity and teleporters.
import { initPhysics, Game, moverPos, moverAngle } from '../shared/sim.js';
import { aimPoint } from '../shared/math.js';
import { SURF } from '../shared/constants.js';

await initPhysics();
let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };
const idle = { throttle: 0, steer: 0, pitch: 0, roll: 0, jump: false, boost: false, brake: false, reset: false, horn: false };
let n = 0;
const flat = (extra) => ({
  id: 'hooks' + n++, bounds: { minX: -60, maxX: 60, minZ: -60, maxZ: 60 }, cell: 4, tee: { x: 0, z: 0 }, hole: { x: 50, y: 0, z: 50 }, killY: -20,
  waterY: null, props: [], decks: [], heightAt: () => 0, surfaceAt: () => SURF.FAIRWAY, maskAt: () => true, terrainMaskAt: () => true, inWater: () => false, ...extra,
});
const start = (extra) => {
  const g = new Game(flat(extra), { mode: 'chaos' });
  const p = g.addPlayer('a', 1);
  for (let t = 0; t < 200; t++) g.step();
  p.ball.body.setTranslation({ x: 40, y: 1.8, z: -40 }, true);
  g.events.length = 0;
  return { g, p };
};

{
  const m = { x: 0, y: 1, z: 0, slide: { x: 8, y: 0, z: 0 }, period: 4, piston: true, boxes: [{ x: 0, y: 0, z: 0, hx: 1, hy: 1, hz: 3 }] };
  check(moverPos(m, 0).x === 0 && moverPos(m, 60 * 2.3).x === 8 && moverPos(m, 60 * 4).x === 0, 'a piston waits, shoots out and comes home');
  const w = { x: 0, y: 0, z: 0, swing: 1, period: 4, boxes: [] };
  check(Math.abs(moverAngle(w, 60) - 1) < 1e-9 && Math.abs(moverAngle(w, 180) + 1) < 1e-9, 'a pendulum swings both ways');
  const { g, p } = start({ movers: [m] });
  p.ball.body.setTranslation({ x: 3, y: 1.8, z: 0 }, true);
  for (let t = 0; t < 240; t++) g.step();
  check(p.ball.body.translation().x > 9, `the piston knocked a ball away (x ${p.ball.body.translation().x.toFixed(1)})`);
  const g2 = new Game(flat({ movers: [m] }), { mode: 'chaos', authoritative: false });
  g2.addPlayer('a', 1); g2.applyState(JSON.parse(JSON.stringify(g.serialize())));
  check(Math.abs(g2.movers[0].body.translation().x - g.movers[0].body.translation().x) < 1e-3, 'a client snapshot puts the piston in the same place');
  g.free(); g2.free();
}
{
  const { g, p } = start({ belt: () => ({ x: 5, z: 0 }) });
  const x0 = p.cart.body.translation().x;
  for (let t = 0; t < 120; t++) { g.setInput('a', idle); g.step(); }
  const d = p.cart.body.translation().x - x0;
  check(d > 8 && d < 11, `a belt carries a parked cart along (${d.toFixed(1)} m in 2 s)`);
  g.free();
}
{
  const peak = (gravity) => {
    const { g, p } = start({ gravity });
    let top = 0;
    for (let t = 0; t < 120; t++) { g.setInput('a', { ...idle, jump: t < 5 }); g.step(); top = Math.max(top, p.cart.body.translation().y); }
    g.free();
    return top;
  };
  const a = peak(1), b = peak(0.5);
  check(b > a * 1.5, `half gravity makes jumps higher (${a.toFixed(1)} m to ${b.toFixed(1)} m)`);
}
{
  const portals = [{ x: 0, y: 0, z: 10, yaw: 0, r: 4, to: { x: -30, y: 0, z: 0, yaw: Math.PI / 2 } }];
  for (const speed of [20, 64]) {
    const { g, p } = start({ portals });
    p.ball.body.setTranslation({ x: 1, y: 1.85, z: 0 }, true); p.ball.body.setLinvel({ x: 0, y: 0, z: speed }, true);
    let ev = null, v = null, was = 0;
    for (let t = 0; t < 240 && !ev; t++) { was = p.ball.body.linvel().z; g.step(); ev = g.events.find((e) => e.t === 'portal'); g.events.length = 0; v = p.ball.body.linvel(); }
    check(!!ev && Math.abs(v.x - was) < 1.5 && Math.abs(v.z) < 1, `a ball at ${speed} m/s went through the teleporter and came out sideways (${v.x.toFixed(1)} m/s)`);
    g.free();
  }
}
{
  // Pipes: balls only, a set exit speed, and exits that take turns.
  const A = { x: 60, y: 0, z: 0, yaw: Math.PI / 2, speed: 9 }, B = { x: -60, y: 0, z: 0, yaw: -Math.PI / 2, speed: 9 };
  const portals = [{ x: 0, y: 0, z: 20, yaw: 0, r: 3, only: 'ball', to: A, cycle: { period: 10, to: [A, B] } }];
  for (const wait of [0, 600]) {
    const { g, p } = start({ portals });
    for (let t = 0; t < wait; t++) g.step();
    g.events.length = 0;
    p.ball.body.setTranslation({ x: 0, y: 1.85, z: 12 }, true); p.ball.body.setLinvel({ x: 0, y: 0, z: 25 }, true);
    g.teleportCart(p.cart, 0, 1, 19, 0); p.cart.body.setLinvel({ x: 0, y: 0, z: 10 }, true);
    let ball = null, cart = false;
    for (let t = 0; t < 120; t++) { g.step(); for (const e of g.events) if (e.t === 'portal') { if (e.k === 'ball') ball = ball || { x: e.q[0], v: p.ball.body.linvel().x }; else cart = true; } g.events.length = 0; }
    check(ball && Math.sign(ball.x) === (wait ? -1 : 1) && Math.abs(Math.abs(ball.v) - 9) < 1 && !cart, `a pipe takes the ball (not the cart) to exit ${wait ? 'two' : 'one'} at its own speed (${ball && ball.v.toFixed(1)} m/s)`);
    g.free();
  }
}
{
  // Long mini golf holes: low shots and their own aim points.
  const rise = (loft) => {
    const g = new Game(flat({ loft }), { mode: 'solo' }), p = g.addPlayer('a', 1);
    g.rules.phase = 'play'; g.rules.turn = 'a'; g.rules.turnPhase = 'aim';
    g.applyHit(p.cart, p.ball, { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: 20 }, 20, { x: 0, y: 1, z: 0 });
    const v = p.ball.body.linvel();
    g.free();
    return v.y / v.z;
  };
  check(rise(0.25) < rise(undefined) * 0.3, `a course can keep shots low (${rise(undefined).toFixed(2)} down to ${rise(0.25).toFixed(2)})`);
  check(aimPoint({ hole: { x: 0, z: 0 }, aimAt: () => ({ x: 3, z: 4 }) }, 1, 1).z === 4, 'a course can choose its own aim points');
}
{
  // True banks off slick walls, and out of play ground.
  const ram = (g, p, vx, vz) => g.applyHit(p.cart, p.ball, { x: vx, y: 0, z: vz }, { x: vx, y: 0, z: vz }, 30 / 1.95, p.ball.body.translation());
  const solo = (extra) => { const g = new Game(flat({ loft: 0.2, ...extra }), { mode: 'solo' }), p = g.addPlayer('a', 1); for (let t = 0; t < 230; t++) g.step(); g.events.length = 0; return { g, p }; };
  const { g, p } = solo({ decks: [{ x: 0, y: 1, z: 20, yaw: 0, pitch: 0, hx: 40, hy: 1.4, hz: 0.5, slick: true, bounce: 1 }] });
  ram(g, p, Math.SQRT1_2, Math.SQRT1_2);
  let v = null, y = 0;
  for (let t = 0; t < 120; t++) { g.step(); y = Math.max(y, p.ball.body.translation().y); if (!v && p.ball.body.linvel().z < -1) v = { ...p.ball.body.linvel() }; }
  check(v && Math.abs(v.x + v.z) < 4 && y < 3, `a slick wall gives a true bank shot (${v && v.x.toFixed(1)}, ${v && v.z.toFixed(1)})`);
  g.free();
  const o = solo({ outOfPlay: (x) => x > 12 });
  ram(o.g, o.p, 1, 0);
  let ev = null;
  for (let t = 0; t < 300 && !ev; t++) { o.g.step(); ev = o.g.events.find((e) => e.t === 'oob'); o.g.events.length = 0; }
  check(ev && ev.p[0] > 12 && o.p.ball.body.translation().x < 12 && o.g.rules.strokes.a === 2, 'a ball that lands out of play goes back for a penalty stroke');
  o.g.free();
}
{
  // Fast carpet, and hazards at any height.
  const run = (extra) => {
    const g = new Game(flat(extra), { mode: 'solo' }), p = g.addPlayer('a', 1);
    for (let t = 0; t < 230; t++) g.step();
    g.applyHit(p.cart, p.ball, { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: 20 }, 20, { x: 0, y: 1, z: 0 });
    let oob = false;
    for (let t = 0; t < 150; t++) { g.step(); oob ||= g.events.some((e) => e.t === 'oob'); g.events.length = 0; }
    const z = p.ball.body.translation().z; g.free();
    return { z, oob };
  };
  const slow = run({ loft: 0.2 }), fast = run({ loft: 0.2, roll: 0.3 });
  check(fast.z > slow.z * 1.15, `a fast carpet lets a ball roll further (${slow.z.toFixed(0)} m, now ${fast.z.toFixed(0)} m)`);
  check(!slow.oob && run({ loft: 0.2, lost: (x, y, z, what) => what === 'ball' && z > 12 }).oob, 'a ball in a marked hazard is lost at any height');
}
{
  // One-way movers, flat drains, and pushes that know how fast the ball is going.
  const solo = (extra) => { const g = new Game(flat({ loft: 0.2, ...extra }), { mode: 'solo' }), p = g.addPlayer('a', 1); for (let t = 0; t < 230; t++) g.step(); g.events.length = 0; return { g, p }; };
  const barrel = { id: 'barrel', x: -20, y: 1.5, z: 0, slide: { x: 50, y: 0, z: 0 }, period: 2, loop: true, boxes: [{ x: 0, y: 0, z: 0, r: 1 }] };
  check(Math.abs(moverPos(barrel, 90).x - 17.5) < 0.1 && Math.abs(moverPos(barrel, 121).x + 19.6) < 0.1, 'a looping part runs one way and starts again');
  // The ball lies beyond where the barrel starts, off its line: jumping back must not sweep it along.
  const b = solo({ movers: [{ ...barrel, z: 40 }] });
  b.p.ball.body.setTranslation({ x: 0, y: 1.8, z: 43.2 }, true);
  let drift = 0;
  for (let t = 0; t < 300; t++) { b.g.step(); drift = Math.max(drift, Math.abs(b.p.ball.body.translation().z - 43.2)); }
  check(drift < 0.5, `a part jumping back to its start leaves a ball beside its track alone (${drift.toFixed(2)} m)`);
  b.g.free();
  const roll = (extra) => { const { g, p } = solo(extra); g.applyHit(p.cart, p.ball, { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: 10 }, 10, { x: 0, y: 1, z: 0 }); let q = null; for (let t = 0; t < 500; t++) { g.step(); q ||= g.events.find((e) => e.t === 'portal'); g.events.length = 0; } const at = { ...p.ball.body.translation() }, v = p.ball.body.linvel(); g.free(); return { q, at, speed: Math.hypot(v.x, v.z) }; };
  const d = roll({ portals: [{ x: 0, z: 10, y: 0, yaw: Math.PI, r: 3, drain: true, to: { x: 40, z: 0, y: 0, yaw: 0, speed: 8 } }] });
  check(d.q && d.at.x > 35 && d.at.z > 3, 'a drain takes a ball from any side and sends it off at its own speed');
  const s = roll({ ballPush: (x, z, tick, y, speed) => (speed > 5 ? { x: 1, z: 0, a: 4, max: 8 } : null) });
  check(s.at.x > 1 && s.speed < 0.1, `a push can move rolling balls and leave them to settle (${s.at.x.toFixed(1)} m across)`);
}
console.log(failed ? `${failed} check(s) failed` : 'All course hook checks passed');
process.exit(failed ? 1 : 0);
