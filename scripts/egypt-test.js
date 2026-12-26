// The Egypt holes built on puzzle.js (Nile Crossing, The Unfinished Pyramid, Temple of the Sun, The Pharaoh's Board Game):
// the set pieces do what they should, wild shots never strand a ball, a cart can drive the whole way round, and a robot
// golfer finishes. Pass hole ids to check only those; V=1 lists every shot. Pharaoh's Tomb is covered by adventure-test.
import { initPhysics, Game, moverPos } from '../shared/sim.js';
import { COURSES } from '../shared/courses/index.js';
import { BALL, RULES } from '../shared/constants.js';
import { mulberry32, pathDist, pointAlong } from '../shared/math.js';
import { pathLen } from '../shared/courses/wild.js';

await initPhysics();
let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };
const only = process.argv.slice(2), V = !!process.env.V;

/** Rams a ball lying at (x, z) along `yaw` with the game's own hit, and follows it until it stops. */
function shot(c, x, z, yaw, speed, { tick = 0, secs = 15, until } = {}) {
  const g = new Game(c, { mode: 'solo' }), p = g.addPlayer('a', 1), b = p.ball;
  g.rules.phase = 'play'; g.rules.turn = 'a'; g.rules.turnPhase = 'aim'; g.tick = tick;
  const at = { x, y: c.heightAt(x, z) + BALL.radius + 0.02, z };
  b.body.setTranslation(at, true); b.lastRest = at;
  const d = { x: Math.sin(yaw), y: 0, z: Math.cos(yaw) };
  g.applyHit(p.cart, b, d, d, speed / 1.95, at);
  const r = { holed: false, oob: false, pipe: false, ticks: tick };
  for (let t = 0; t < 60 * secs; t++) {
    g.step(); r.ticks = g.tick;
    let end = false;
    for (const e of g.events) { if (e.t === 'holed') r.holed = end = true; if (e.t === 'oob') { r.oob = end = true; r.at = e.p; } if (e.t === 'portal' && e.k === 'ball') r.pipe = e.q; if (e.t === 'rest') end = true; }
    g.events.length = 0;
    if (end || until?.(b.body.translation())) break;
  }
  const q = b.body.translation();
  Object.assign(r, { x: r.oob ? r.at[0] : q.x, y: q.y, z: r.oob ? r.at[2] : q.z, h: q.y - BALL.radius - c.heightAt(q.x, q.z) });
  g.free();
  return r;
}
const at = (r) => `(${r.x.toFixed(0)}, ${r.z.toFixed(0)}${r.holed ? ', in the cup' : ''}${r.oob ? ', out' : ''})`;
/** How many of n moments through `period` seconds a shot succeeds at. */
const tries = (n, period, fn) => { let k = 0; for (let i = 0; i < n; i++) if (fn(Math.round((i / n) * period * 60))) k++; return k; };

/** Metres still to go from every spot, going round walls, pits and cliffs. Moving parts and pipes are left out. */
function wayToGo(c) {
  const B = c.bounds, W = B.maxX - B.minX + 1, H = B.maxZ - B.minZ + 1, open = new Uint8Array(W * H), dist = new Float32Array(W * H).fill(Infinity);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = B.minX + i, z = B.minZ + j;
    if (c.out(x, z) > -1 || c.inPit(x, z)) continue;
    if (Math.abs(c.heightAt(x + 1, z) - c.heightAt(x - 1, z)) > 1.6 || Math.abs(c.heightAt(x, z + 1) - c.heightAt(x, z - 1)) > 1.6) continue;
    open[j * W + i] = 1;
  }
  const block = (x, z, r) => { for (let j = Math.ceil(z - r); j <= z + r; j++) for (let i = Math.ceil(x - r); i <= x + r; i++) if (Math.hypot(i - x, j - z) <= r) { const k = (j - B.minZ) * W + i - B.minX; if (k >= 0 && k < open.length) open[k] = 0; } };
  for (const s of c.solids) if (s.r) block(s.x, s.z, s.r + 0.9);
  for (const d of c.decks) {
    if (d.kind === 'lanewall' || d.kind === 'bank') continue;
    for (let u = -d.hx; u <= d.hx + 0.01; u += Math.max(0.5, d.hx / 6)) for (let v = -d.hz; v <= d.hz + 0.01; v += Math.max(0.5, d.hz / 16)) block(d.x + Math.cos(d.yaw) * u + Math.sin(d.yaw) * v, d.z - Math.sin(d.yaw) * u + Math.cos(d.yaw) * v, 1.1);
  }
  let ring = [(Math.round(c.hole.z) - B.minZ) * W + Math.round(c.hole.x) - B.minX];
  dist[ring[0]] = 0;
  while (ring.length) {
    const next = [];
    for (const k of ring) for (const [i, j, l] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]]) {
      const m = k + i + j * W;
      if (open[m] && dist[m] > dist[k] + l + 1e-3) { dist[m] = dist[k] + l; next.push(m); }
    }
    ring = next;
  }
  return (x, z) => { let best = Infinity; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const k = (Math.round(z) + j - B.minZ) * W + Math.round(x) + i - B.minX, d = dist[k] + Math.hypot(i, j) * 1.5; if (d < best) best = d; } return best; };
}

/** Plays a hole by trying shots all round and keeping the one that leaves the least way to go. */
function robot(c) {
  const left = wayToGo(c), spots = [];
  let x = c.tee.x, z = c.tee.z, strokes = 0, tick = 200, shots = 0, done = false;
  while (strokes < RULES.maxStrokes && !done) {
    let best = null;
    const near = Math.hypot(c.hole.x - x, c.hole.z - z) < 25, now = left(x, z), aim = Math.atan2(c.hole.x - x, c.hole.z - z);
    const heads = near ? [0, 0.08, -0.08, 0.2, -0.2, 0.5, -0.5].map((a) => aim + a) : [];
    for (let k = 0; k < 24; k++) heads.push((k / 24) * Math.PI * 2);
    for (const yaw of heads) {
      // Only ways that start out clear.
      if (left(x + Math.sin(yaw) * 7, z + Math.cos(yaw) * 7) > now + 9) continue;
      for (const sp of near ? [9, 13, 18, 26] : [20, 34, 52]) {
        const r = shot(c, x, z, yaw, sp, { tick }); shots++;
        const score = r.holed ? -100 : r.oob ? 1e4 : left(r.x, r.z);
        if (!best || score < best.score) best = { ...r, score, sp, yaw };
        if (r.holed) break;
      }
      if (best?.holed) break;
    }
    strokes += best.oob ? 2 : 1;
    if (V) console.log(`    ${strokes}: ${x.toFixed(0)},${z.toFixed(0)} heading ${best.yaw.toFixed(2)} at ${best.sp} m/s ${at(best)}, ${best.score.toFixed(0)} m to go${best.pipe ? ', by pipe' : ''}`);
    spots.push(at(best)); done = best.holed; tick = best.ticks + 437;
    if (!best.oob) ({ x, z } = best);
  }
  check(done && strokes <= c.par + 3 && strokes >= 3, `the robot golfer holes out in ${strokes} (par ${c.par}, ${shots} shots tried): ${spots.join(' ')}`);
}

/** Wherever a shot goes, the ball ends up on the ground inside the lanes, or out of bounds. */
function wild(c, n = 70) {
  const rnd = mulberry32(11), L = pathLen(c.path), lost = [];
  let out = 0;
  for (let k = 0; k < n;) {
    const w = pointAlong(c.path, rnd() * L), x = w.x + (rnd() - 0.5) * 6, z = w.z + (rnd() - 0.5) * 6;
    if (c.out(x, z) > -2.2 || c.inPit(x, z)) continue;
    k++;
    const r = shot(c, x, z, rnd() * Math.PI * 2, 15 + rnd() * 49, { tick: Math.floor(rnd() * 900) });
    if (r.oob) out++;
    else if (!r.holed && (c.out(r.x, r.z) > 0 || r.h > 0.6)) lost.push(`${r.x.toFixed(0)},${r.h.toFixed(1)},${r.z.toFixed(0)}`);
  }
  check(!lost.length && out < n * 0.3, `${n} wild shots all end up playable (${out} out of bounds${lost.length ? `, stranded at ${lost.join(' ')}` : ''})`);
}

function drive(c) {
  const bad = [], jumps = [...(c.portals || [])];
  for (let a = 0; a < pathLen(c.cartPath); a++) { const w = pointAlong(c.cartPath, a); if ((c.out(w.x, w.z) > -1 || c.inPit(w.x, w.z)) && !jumps.length) bad.push(w); }
  const g = new Game(c, { mode: 'solo' }), p = g.addPlayer('a', 1), route = [[c.tee.x, c.tee.z - 11], ...c.cartPath], L = pathLen(route);
  p.ball.body.setTranslation({ x: c.hole.x, y: 90, z: c.hole.z }, true);
  let along = 0, respawns = 0, t = 0, stuck = 0, back = 0, reached = false;
  for (; t < 60 * 90 && !reached; t++) {
    const pos = p.cart.body.translation(), q = p.cart.body.rotation(), v = p.cart.body.linvel();
    while (along < L) { const w = pointAlong(route, along); if (Math.hypot(w.x - pos.x, w.z - pos.z) > 7) break; along++; }
    const w = pointAlong(route, Math.min(L, along));
    const d = Math.atan2(w.x - pos.x, w.z - pos.z) - Math.atan2(2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y)), turn = Math.atan2(Math.sin(d), Math.cos(d));
    stuck = Math.hypot(v.x, v.z) < 1 && t > 240 ? stuck + 1 : 0;
    if (stuck > 30) { back = 40; stuck = 0; }
    g.setInput('a', { throttle: back-- > 0 ? -1 : Math.abs(turn) > 0.8 ? 0.4 : 0.8, steer: Math.max(-1, Math.min(1, -turn * 2.5)), pitch: 0, roll: 0, jump: false, boost: false, brake: false, reset: false, horn: false });
    g.step();
    for (const e of g.events) { if (e.t === 'respawn') { respawns++; if (V) console.log('    respawn from', pos.x.toFixed(1), pos.z.toFixed(1)); } if (e.t === 'portal') along = Math.max(along, pathDist(e.q[0], e.q[2], route).along); }
    g.events.length = 0;
    reached = along >= L - 1 && Math.hypot(pos.x - route.at(-1)[0], pos.z - route.at(-1)[1]) < 10;
  }
  const pos = p.cart.body.translation();
  check(!bad.length && reached && !respawns, `a cart drives the whole way round in ${(t / 60).toFixed(0)} s (${respawns} respawns, ${Math.round(along)} of ${Math.round(L)} m, at ${pos.x.toFixed(0)}, ${pos.z.toFixed(0)})`);
  g.free();
}

const N = 0, S = Math.PI, LEFT = Math.PI / 2, RIGHT = -Math.PI / 2; // headings: +z, -z, +x, -x
const sets = {
  nile(c) {
    const under = tries(10, 5, (t) => { const r = shot(c, c.gate.x, 34, N, 30, { tick: t, secs: 5, until: (p) => p.z > 103 }); return r.pipe; });
    check(under >= 2 && under <= 8, `the sluice gate lets a ball through to the culvert ${under} times in 10`);
    const slow = shot(c, 0, 30, N, 22), fast = shot(c, -7.3, 30, N, 10, { tick: 300, secs: 4, until: (p) => p.z > 80 });
    check(slow.z < 45 && fast.z > 70, `the middle canal runs against you ${at(slow)}, the right one with you ${at(fast)}`);
    const over = tries(12, 9, (t) => { const r = shot(c, -6.6, 70, N, 40, { tick: t }); return !r.oob && r.z > 98; });
    check(over >= 3 && over <= 9, `the ferry is in for a firm ball ${over} times in 12`);
    const cause = shot(c, 6, 70, N, 40);
    check(!cause.oob && cause.z > 98, `the causeway takes a straight ball ${at(cause)}`);
    for (const x of [77, 87]) { const k = tries(10, 4.6, (t) => { const r = shot(c, x, 104, S, 40, { tick: t }); return !r.oob && r.z < 84; }); check(k >= 3 && k <= 9, `the crocodile at ${x} lets a ball past ${k} times in 10`); }
    const straight = shot(c, 142, 74, N, 34), aims = [0.08, 0.12, 0.16, 0.2, 0.24].map((a) => shot(c, 142, 74, a, 40));
    check(straight.z < 100 && aims.some((r) => r.z > 103), `the current sweeps a straight ball away ${at(straight)}; ${aims.filter((r) => r.z > 103).length} of 5 aimed upstream reach the island`);
  },
  pyramid(c) {
    const shaft = tries(10, 5, (t) => shot(c, c.shaft.x, 34, N, 30, { tick: t, secs: 4 }).pipe);
    check(shaft >= 2 && shaft <= 8, `the slab is up for a ball to the shaft ${shaft} times in 10`);
    const fall = shot(c, -14, 96, RIGHT, 40), plank = shot(c, -14, 92, RIGHT, 40);
    check(fall.oob && !plank.oob && plank.x < -38, `down the middle falls in the gap ${at(fall)}, a plank carries it over ${at(plank)}`);
    const edge = shot(c, -88, 40, -2.2, 30);
    check(edge.oob, `a ball over the open edge is gone ${at(edge)}`);
    const up = shot(c, -32.5, 12, N, 44), gutter = shot(c, -24, 14, N, 44);
    check(up.z > 45 && up.y > 17, `the grand gallery can be climbed in one ${at(up)}`);
    check(gutter.z < 24, `the gutter brings a ball back down ${at(gutter)}`);
    const zig = shot(c, -80, 4, LEFT, 50);
    check(!zig.oob, `a straight ball into the zigzag stays in play ${at(zig)}`);
  },
  suntemple(c) {
    const T = 9, on = [], side = [];
    for (let k = 0; k < 12; k++) { const r = shot(c, 0, 55, N, 60, { tick: Math.round((k / 12) * T * 60), secs: 6 }); if (r.x < -30 && r.z > 118) on.push(k); else if (r.pipe) side.push(k); }
    check(on.length >= 3 && side.length >= 2, `along the beam, the turning mirror sends a ball on ${on.length} times in 12 and to the sundial ${side.length} times`);
    const ends = new Set();
    for (let k = 0; k < 3; k++) { const r = shot(c, 24, 104, N, 18, { tick: k * c.dial.period * 60 }); if (r.pipe) ends.add(r.pipe.map((v) => Math.round(v / 10)).join()); }
    check(ends.size === 3, `the sundial door leads to ${ends.size} places in turn`);
    const lake = shot(c, -8, 158, LEFT, 50);
    check(!lake.oob && lake.x > 37 , `the two lake mirrors pass a ball from one bridge to the other ${at(lake)}`);
    const miss = shot(c, -8, 153, LEFT, 28);
    check(miss.oob, `a ball down the middle of the lake sinks ${at(miss)}`);
    const doors = tries(10, 5.5, (t) => shot(c, 62, 72, LEFT, 17, { tick: t }).x > 71);
    check(doors >= 3 && doors <= 9, `the bronze doors are open for a putt ${doors} times in 10`);
  },
  senet(c) {
    const by = [-1, 0, 1, 2].map((x) => shot(c, x, 80, N, 40, { secs: 5 }));
    check(by.some((r) => r.pipe && r.pipe[0] < -20), `the ivory bar banks a ball into the ankh door from x = ${[-1, 0, 1, 2].filter((x, i) => by[i].pipe).join(', ')}`);
    const s = c.square(16), good = shot(c, s.x - 5.5, s.z + 6, S, 14), bad = shot(c, s.x + 5.5, s.z + 6, S, 14);
    check(good.z < bad.z - 8, `the arrow squares help on one side ${at(good)} and hinder on the other ${at(bad)}`);
    const water = shot(c, -52, 48, N, 20), dry = shot(c, -60, 50, N, 44, { tick: 290, until: (p) => p.z > 80 });
    check(water.oob, `the House of Happiness runs straight into the House of Water ${at(water)}`);
    check(!dry.oob && dry.z > 78, `the edge of the House of Water is dry ${at(dry)}`);
    const cat = tries(10, 4.5, (t) => { const r = shot(c, -57, 24, N, 24, { tick: t, secs: 4 }); return Math.abs(r.x + 57) > 2; });
    check(cat >= 2 && cat <= 9, `the cat gets the ball ${cat} times in 10`);
    for (const m of c.movers.filter((k) => k.id === 'truth')) { let k = 0; for (let t = 0; t < m.period * 60; t += 6) if (moverPos(m, t).y < -1.2) k++; check(k > 8, `the gate at ${m.x} is down ${Math.round((k * 600) / (m.period * 60))}% of the time`); }
  },
};

for (const [id, set] of Object.entries(sets)) {
  if (only.length && !only.includes(id)) continue;
  const c = COURSES.find((k) => k.id === id);
  console.log(`${c.name} (par ${c.par}, ${c.length} m)`);
  set(c); wild(c); drive(c); robot(c);
}
console.log(failed ? `${failed} check(s) failed` : 'All Egypt hole checks passed');
process.exit(failed ? 1 : 0);
