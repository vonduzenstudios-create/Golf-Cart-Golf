// Shot helpers for the mini golf tests: send a ball off from anywhere, and a simple robot golfer.
import { Game, moverAngle, moverPos } from '../shared/sim.js';
import { pathDist, pointAlong, qFromAxisAngle } from '../shared/math.js';
import { polyLen } from '../shared/courses/household.js';

const R = 1.8;

/** A solo game past its countdown, with the ball free and the cart parked out of the way. */
export function open(c, tick0 = 0) {
  const g = new Game(c, { mode: 'solo' });
  const p = g.addPlayer('a', 1);
  g.rules.phase = 'play'; g.rules.turn = 'a'; g.rules.turnPhase = 'flight';
  g.tick = tick0;
  for (const { m, body } of g.movers) { body.setRotation(qFromAxisAngle(m.axis || { x: 0, y: 1, z: 0 }, moverAngle(m, tick0)), true); body.setTranslation(moverPos(m, tick0), true); } // no jump from tick 0
  g.lockBall(p.ball, false);
  return { g, p, b: p.ball.body };
}
/** Sends a ball off and runs until it stops, drops in the cup or time runs out. */
export function shoot(c, from, v, { tick0 = 0, seconds = 14, each } = {}) {
  const { g, p, b } = open(c, tick0);
  g.flightT = 0;
  p.ball.lastRest = { ...from };
  b.setTranslation(from, true);
  b.setLinvel(v, true);
  b.setAngvel({ x: v.z / R, y: 0, z: -v.x / R }, true);
  let oob = false, t = 0;
  for (; t < seconds * 60; t++) {
    g.step();
    for (const e of g.events) if (e.t === 'oob') oob = true;
    g.events.length = 0;
    each?.(b, t, g);
    if (oob || p.ball.holed || p.ball.locked) break;
  }
  const q = b.translation(), out = { x: q.x, y: q.y, z: q.z, holed: p.ball.holed, oob, t: t / 60, stopped: p.ball.locked };
  g.free();
  return out;
}
export const at = (c, x, z) => ({ x, y: c.heightAt(x, z) + R + 0.02, z });

/** Greedy bot: tries a fan of rams (speeds and lofts a cart really produces) and keeps the one that gets furthest. */
export function play(c, max = 12) {
  const L = polyLen(c.path);
  let from = at(c, c.tee.x, c.tee.z), strokes = 0;
  const log = [];
  while (strokes < max) {
    const pd = pathDist(from.x, from.z, c.path);
    let best = null, k = 0;
    for (const ahead of [14, 34]) {
      const aim = pointAlong(c.path, Math.min(L, pd.along + ahead));
      for (const off of [0, -0.12, 0.12, -0.3, 0.3]) for (const sp of [14, 28, 44, 60]) {
        const a = Math.atan2(aim.x - from.x, aim.z - from.z) + off;
        const loft = (0.1 + 0.34 * Math.max(0, Math.min(1, (sp - 8) / 30))) * (c.loft ?? 1), n = Math.hypot(1, loft);
        const r = shoot(c, from, { x: (Math.sin(a) * sp) / n, y: (loft * sp) / n, z: (Math.cos(a) * sp) / n }, { tick0: strokes * 700 + k++ * 131 });
        const p = pathDist(r.x, r.z, c.path), score = r.holed ? 1e6 : r.oob ? -1e6 : p.along - p.d;
        if (!best || score > best.score) best = { ...r, score };
        if (r.holed) break;
      }
      if (best.holed) break;
    }
    strokes++;
    log.push(best.holed ? 'in' : `${best.x.toFixed(0)},${best.z.toFixed(0)}`);
    if (best.holed) return { strokes, log };
    from = { x: best.x, y: best.y, z: best.z };
  }
  return { strokes: Infinity, log };
}
