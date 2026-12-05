// Headless checks of the weather physics: every kind changes how carts and balls behave, water is
// playable instead of out of bounds, and a predicting client stays in step with the server.
import { initPhysics, Game } from '../shared/sim.js';
import { COURSES } from '../shared/courses/index.js';
import { Match } from '../shared/match.js';
import { SNAPSHOT_EVERY } from '../shared/constants.js';
import { WEATHER_IDS, resolveWeather, makeWeather, windAt, COURSE_WEATHER } from '../shared/weather.js';

await initPhysics();
let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };
const input = (o = {}) => ({ throttle: 0, steer: 0, pitch: 0, roll: 0, jump: false, boost: false, brake: false, reset: false, ...o });
const green = COURSES[0];
const play = (g) => { while (g.rules.phase !== 'play') g.step(); g.events.length = 0; };
const wx = (id, a = Math.PI / 2, s) => ({ id, a, s: s ?? makeWeather({ id }).wind[1] });

// The same drive in every kind of weather: how far it flies, how far it runs on, how far it drifts sideways.
function drive(id) {
  const g = new Game(green, { mode: 'solo', weather: wx(id) });
  const p = g.addPlayer('a', 1);
  play(g);
  const b = p.ball, start = b.body.translation();
  const x0 = start.x, z0 = start.z;
  g.lockBall(b, false);
  b.body.setLinvel({ x: 0, y: 14, z: 30 }, true);
  let carry = null, air = false;
  for (let i = 0; i < 60 * 30; i++) {
    g.step();
    if (!b.grounded) air = true;
    if (air && b.grounded && carry === null) carry = b.body.translation().z - z0;
    if (b.restT > 0.7) break;
  }
  const t = b.body.translation();
  const out = { carry, total: t.z - z0, drift: t.x - x0, rested: b.restT > 0.7 };
  g.free();
  return out;
}
// A cart at full speed that turns hard: how far it slides and how quickly it stops.
function skid(id) {
  const g = new Game(green, { mode: 'solo', weather: wx(id, 0, 0) });
  const p = g.addPlayer('a', 1);
  play(g);
  p.cart.body.setTranslation({ x: 6, y: p.cart.body.translation().y, z: 4 }, true);
  let top = 0;
  for (let i = 0; i < 60 * 4; i++) { g.setInput('a', input({ throttle: 1 })); g.step(); const v = p.cart.body.linvel(); top = Math.max(top, Math.hypot(v.x, v.z)); }
  const fwdSpeed = () => { const v = p.cart.body.linvel(), q = p.cart.body.rotation(); const fx = 2 * (q.x * q.z + q.w * q.y), fz = 1 - 2 * (q.x * q.x + q.y * q.y); return { vf: v.x * fx + v.z * fz, vr: Math.abs(v.x * fz - v.z * fx) }; };
  let slide = 0;
  for (let i = 0; i < 45; i++) { g.setInput('a', input({ throttle: 1, steer: 1 })); g.step(); slide = Math.max(slide, fwdSpeed().vr); }
  let stopTicks = 0;
  for (; stopTicks < 600; stopTicks++) { g.setInput('a', input({ throttle: -1 })); g.step(); if (fwdSpeed().vf < 0.5) break; }
  g.free();
  return { top, slide, stop: stopTicks / 60 };
}

console.log('Ball flight and roll');
const d = Object.fromEntries(WEATHER_IDS.map((id) => [id, drive(id)]));
for (const id of WEATHER_IDS) console.log(`    ${id.padEnd(6)} carry ${d[id].carry?.toFixed(1)} m, total ${d[id].total.toFixed(1)} m, sideways ${d[id].drift.toFixed(1)} m`);
check(WEATHER_IDS.every((id) => d[id].rested), 'the ball comes to rest in every kind of weather');
check(d.rain.total - d.rain.carry > (d.clear.total - d.clear.carry) * 1.2, 'rain: the ball skids and runs on further after landing');
check(d.snow.total - d.snow.carry < (d.clear.total - d.clear.carry) * 0.75, 'snow: the ball stops short');
check(d.wind.drift > 6 && Math.abs(d.clear.drift) < 2, `wind: a crosswind carries the ball sideways (${d.wind.drift.toFixed(1)} m against ${d.clear.drift.toFixed(1)} m)`);
check(d.fog.carry < d.clear.carry * 0.97 && d.fog.total < d.clear.total, 'fog: heavy air and dew shorten the shot');

console.log('Cart handling');
const k = Object.fromEntries(WEATHER_IDS.map((id) => [id, skid(id)]));
for (const id of WEATHER_IDS) console.log(`    ${id.padEnd(6)} top ${k[id].top.toFixed(1)} m/s, slide ${k[id].slide.toFixed(2)} m/s, stops in ${k[id].stop.toFixed(2)} s`);
check(k.rain.slide > k.clear.slide * 1.3 && k.rain.stop > k.clear.stop * 1.2, 'rain: the cart slides wider and takes longer to stop');
check(k.snow.slide > k.clear.slide * 1.3 && k.snow.top < k.clear.top, 'snow: the cart slides and is slower');
check(k.fog.slide > k.clear.slide, 'fog: dew takes a little grip away');
{
  // Head and tail wind change top speed.
  const run = (a) => { const g = new Game(green, { mode: 'solo', weather: wx('wind', a, 12) }); const p = g.addPlayer('a', 1); play(g); p.cart.body.setTranslation({ x: 6, y: p.cart.body.translation().y, z: 4 }, true); let top = 0; for (let i = 0; i < 300; i++) { g.setInput('a', input({ throttle: 1 })); g.step(); top = Math.max(top, p.cart.body.linvel().z); } g.free(); return top; };
  const tail = run(0), head = run(Math.PI);
  check(tail > k.clear.top + 1 && head < k.clear.top - 1, `wind: tailwind ${tail.toFixed(1)} m/s, headwind ${head.toFixed(1)} m/s, calm ${k.clear.top.toFixed(1)} m/s`);
}

console.log('Water');
{
  const pond = green.ponds[0];
  const g = new Game(green, { mode: 'solo' });
  const p = g.addPlayer('a', 1);
  play(g);
  const b = p.ball;
  g.lockBall(b, false);
  b.body.setTranslation({ x: pond.x, y: green.waterY + 8, z: pond.z - 6 }, true);
  b.body.setLinvel({ x: 0, y: -4, z: 6 }, true);
  g.rules.turnPhase = 'flight'; g.flightT = 0;
  let ev = [];
  for (let i = 0; i < 60 * 14 && !ev.some((e) => e.t === 'rest'); i++) { g.step(); ev.push(...g.events.splice(0)); }
  const bt = b.body.translation();
  check(ev.some((e) => e.t === 'splash' && e.k === 'ball'), 'the ball splashes into the lake');
  check(!ev.some((e) => e.t === 'oob') && g.rules.strokes.a === 0, 'no out of bounds and no penalty stroke');
  check(ev.some((e) => e.t === 'rest') && green.inWater(bt.x, bt.z) && bt.y - 1.8 < green.waterY - 1 && bt.y > green.waterY - 1.8, `the ball comes to rest floating in the lake (${(green.waterY - (bt.y - 1.8)).toFixed(1)} m of it under water)`);
  // Drive in after it and ram it back out.
  const c = p.cart;
  g.teleportCart(c, pond.x - 13, green.heightAt(pond.x - 13, pond.z) + 1, pond.z, Math.PI / 2); // on the lake bed, facing the fairway
  let strokes = 0, out = false, respawned = false, minY = Infinity, wetSpeed = 0;
  for (let i = 0; i < 60 * 120 && !out; i++) {
    const t = c.body.translation(), q = c.body.rotation(), bp = b.body.translation();
    const fx = 2 * (q.x * q.z + q.w * q.y), fz = 1 - 2 * (q.x * q.x + q.y * q.y);
    // Line up on the far side of the ball from the fairway, then charge through it.
    const aim = { x: 0, z: pond.z };
    let tx = bp.x, tz = bp.z;
    const ax = bp.x - aim.x, az = bp.z - aim.z, al = Math.hypot(ax, az) || 1;
    const behind = { x: bp.x + (ax / al) * 9, z: bp.z + (az / al) * 9 };
    const lined = (bp.x - t.x) * (-ax / al) + (bp.z - t.z) * (-az / al) > 4 && Math.abs((bp.x - t.x) * (-az / al) - (bp.z - t.z) * (-ax / al)) < 2.5;
    if (!lined) { tx = behind.x; tz = behind.z; }
    const dx = tx - t.x, dz = tz - t.z;
    const cross = fx * dz - fz * dx, dotp = fx * dx + fz * dz;
    const aiming = g.rules.turnPhase === 'aim';
    g.setInput('a', input({ throttle: aiming ? 1 : 0, steer: dotp < 0 ? 1 : Math.max(-1, Math.min(1, cross * 0.4)) }));
    g.step();
    if (process.env.DBG && i % 10 === 0 && i < 240) console.log(i, g.rules.turnPhase, t.x.toFixed(1), t.y.toFixed(1), t.z.toFixed(1), 'ball', bp.x.toFixed(1), bp.y.toFixed(1), bp.z.toFixed(1), lined);
    if (green.inWater(t.x, t.z) && t.y < green.waterY) minY = Math.min(minY, t.y);
    for (const e of g.events.splice(0)) {
      if (e.t === 'respawn') respawned = true;
      if (e.t === 'hit') { strokes++; if (process.env.DBG) console.log('hit', e.v, b.sub, JSON.stringify(b.body.linvel())); }
      if (e.t === 'rest') { const r = b.body.translation(); if (!(green.inWater(r.x, r.z) && r.y - 1.8 < green.waterY - 0.3)) out = true; }
    }
  }
  check(!respawned && minY < green.waterY - 0.5, `the cart drives along the lake bed without being reset (${(green.waterY - minY).toFixed(1)} m under)`);
  check(out && strokes <= 3, `the ball can be rammed back out of the lake (${strokes} stroke${strokes === 1 ? '' : 's'})`);
  g.free();
  // Flat out along the lake bed from a standing start.
  const g2 = new Game(green, { mode: 'solo' });
  const p2 = g2.addPlayer('a', 1);
  play(g2);
  g2.teleportCart(p2.cart, pond.x - 8, green.heightAt(pond.x - 8, pond.z) + 0.8, pond.z, Math.PI / 2);
  let floaty = 0;
  for (let i = 0; i < 150; i++) { g2.setInput('a', input({ throttle: 1, jump: i === 100 })); g2.step(); const v = p2.cart.body.linvel(); wetSpeed = Math.max(wetSpeed, Math.hypot(v.x, v.z)); if (i > 100 && !p2.cart.grounded) floaty++; }
  check(wetSpeed > 5 && wetSpeed < 24 * 0.6, `the cart is slowed by the water (${wetSpeed.toFixed(1)} m/s flat out, 24 on land)`);
  check(floaty > 40, `jumps are floaty under water (${(floaty / 60).toFixed(2)} s off the bed)`);
  g2.free();
}

console.log('Sync and selection');
{
  // A predicting client given the same weather stays with the server between snapshots.
  const spec = { id: 'wind', a: 1.1, s: 11 };
  const srv = new Game(green, { mode: 'solo', weather: spec });
  const cli = new Game(green, { mode: 'solo', authoritative: false, weather: JSON.parse(JSON.stringify(spec)) });
  const sp = srv.addPlayer('a', 1); cli.addPlayer('a', 1);
  // Driving, jumping and tumbling with snapshots at the real rate: the client only ever predicts a tick or two.
  let worst = 0;
  for (let i = 0; i < 60 * 12; i++) {
    const inp = input({ throttle: 1, steer: Math.sin(i / 40) * 0.5, boost: i % 200 < 60, jump: i % 150 === 5 });
    srv.setInput('a', inp); cli.setInput('a', inp);
    srv.step();
    if (i % SNAPSHOT_EVERY === 0) cli.applyState(JSON.parse(JSON.stringify(srv.serialize()))); else cli.step();
    const c1 = sp.cart.body.translation(), c2 = cli.players.get('a').cart.body.translation();
    worst = Math.max(worst, Math.hypot(c1.x - c2.x, c1.y - c2.y, c1.z - c2.z));
  }
  check(worst < 0.1, `client prediction follows the server's cart in gusty wind (largest gap ${worst.toFixed(3)} m)`);
  // A ball in the air touches nothing, so the only thing moving it is gravity and the wind. One snapshot at
  // launch, then a second and a half with no help from the server: both copies must fly the same path.
  srv.lockBall(sp.ball, false);
  sp.ball.body.setTranslation({ x: 0, y: 30, z: 60 }, true);
  sp.ball.body.setLinvel({ x: 4, y: 16, z: 22 }, true);
  srv.step();
  cli.applyState(JSON.parse(JSON.stringify(srv.serialize())));
  let drift = 0;
  const from = sp.ball.body.translation().x;
  for (let i = 0; i < 90; i++) {
    srv.step(); cli.step();
    const a = sp.ball.body.translation(), b = cli.players.get('a').ball.body.translation();
    drift = Math.max(drift, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z));
  }
  const blown = sp.ball.body.translation().x - from - 4 * 1.5;
  check(drift < 0.02 && blown > 1.5, `a ball in flight is blown the same way on client and server (${blown.toFixed(1)} m downwind, copies ${drift.toFixed(4)} m apart)`);
  const w1 = windAt(makeWeather(spec), 777), w2 = windAt(makeWeather(spec), 777);
  check(w1.x === w2.x && w1.z === w2.z && w1.s > 0, 'wind gusts are the same for everyone at a given tick');
  srv.free(); cli.free();

  for (const c of COURSES) { const want = COURSE_WEATHER[c.id] || 'clear'; check(resolveWeather('auto', c.id).id === want, `${c.name} defaults to ${want}`); }
  check(resolveWeather('fog', 'green').id === 'fog' && resolveWeather('nonsense', 'green').id === 'rain', 'a host pick overrides the default; junk falls back to it');
  const seen = new Set(); for (let i = 0; i < 200; i++) seen.add(resolveWeather('random', 'green').id);
  check(seen.size === WEATHER_IDS.length - 1 && !seen.has('snow'), `random on a grass hole rolls every kind except snow (${[...seen].join(', ')})`);
  const seenX = new Set(); for (let i = 0; i < 300; i++) seenX.add(resolveWeather('random', 'christmas').id);
  check(seenX.size === WEATHER_IDS.length, `random on Christmas Land can roll every kind (${[...seenX].join(', ')})`);
  check(resolveWeather('snow', 'christmas').id === 'snow', 'a host can still pick snow on Christmas Land');
  check(COURSES.filter((c) => c.id !== 'christmas').every((c) => { for (let i = 0; i < 40; i++) for (const ch of ['snow', 'random', 'auto']) if (resolveWeather(ch, c.id).id === 'snow') return false; return true; }),
    'no grass hole ever gets snow, whatever the host picks');
  check(resolveWeather('snow', 'green').id === 'rain' && resolveWeather('snow', 'hh1').id === 'clear', 'picking snow on a grass hole gives that hole its own weather instead');
  const msgs = [];
  const m = new Match({ mode: 'solo', players: [{ id: 'a', slot: 1 }], holes: [2], weather: 'wind', emit: (x) => msgs.push(x) });
  m.start();
  const hole = msgs.find((x) => x.t === 'hole');
  check(hole.wx.id === 'wind' && hole.wx.s >= 8 && m.game.wx.id === 'wind', `the hole message carries the weather to clients (${JSON.stringify(hole.wx)})`);
  m.game.free();
}
console.log(failed ? `${failed} check(s) failed` : 'All checks passed');
process.exit(failed ? 1 : 0);
