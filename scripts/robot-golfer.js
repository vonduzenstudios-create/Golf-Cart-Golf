// Test helpers for the castle and adventure holes: roll a real ball at something, or have a robot golfer play the hole.
import { Game } from '../shared/sim.js';
import { BALL } from '../shared/constants.js';
import { aimPoint } from '../shared/math.js';
import { alongPath, pathLen } from '../shared/courses/wild.js';

/** Rolls a ball from (x, z) at (vx, vz) and reports where it ends up and what happened on the way. */
export function roll(c, x, z, vx, vz, { tick = 0, secs = 14, y = 0, vy = 0, until } = {}) {
  const g = new Game(c, { mode: 'solo' });
  const b = g.addPlayer('a', 1).ball;
  g.rules.phase = 'play'; g.rules.turn = 'a'; g.rules.turnPhase = 'flight';
  g.tick = tick;
  g.lockBall(b, false);
  b.body.setTranslation({ x, y: c.heightAt(x, z) + BALL.radius + 0.05 + y, z }, true);
  b.body.setLinvel({ x: vx, y: vy, z: vz }, true);
  b.body.setAngvel({ x: vz / BALL.radius, y: 0, z: -vx / BALL.radius }, true);
  const out = { oob: false, holed: false, pad: false, portal: 0, bumps: 0, rest: false, top: -99, maxZ: -999, t: 0 };
  for (; out.t < secs * 60; out.t++) {
    g.step();
    const p = b.body.translation();
    if (!Number.isFinite(p.x)) throw new Error('ball position is not a number');
    for (const e of g.events) { if (e.t === 'oob') out.oob = true; if (e.t === 'holed') out.holed = true; if (e.t === 'rest') out.rest = true; if (e.t === 'pad') out.pad = true; if (e.t === 'portal') out.portal++; if (e.t === 'bump') out.bumps++; }
    g.events.length = 0;
    out.p = { x: p.x, y: p.y, z: p.z };
    if (out.oob || out.holed) break;
    out.top = Math.max(out.top, p.y); out.maxZ = Math.max(out.maxZ, p.z);
    if (until?.(p) || out.rest) break;
  }
  g.free();
  return out;
}
export const at = (r) => `(${r.p.x.toFixed(0)}, ${r.p.y.toFixed(1)}, ${r.p.z.toFixed(0)})`;

/** Struck like the robot in wild-test: a cart ram gives a hard shot some lift, less on these putting holes. */
export function strike(c, from, yaw, speed, tick, secs = 14) {
  const wet = c.inWater(from.x, from.z) && from.y < (c.waterAt?.(from.x, from.z) ?? -99) + 1.5;
  const v = wet ? Math.max(speed, 27) : speed, loft = wet ? 0.6 : (0.1 + 0.34 * Math.max(0, Math.min(1, (v - 8) / 30))) * (c.loft ?? 1), l = Math.hypot(1, loft);
  return roll(c, from.x, from.z, Math.sin(yaw) / l * v, Math.cos(yaw) / l * v, { tick, secs, vy: loft / l * v, y: from.y === undefined ? 0 : from.y - c.heightAt(from.x, from.z) - BALL.radius - 0.05 });
}
/** Tries a fan of shots each time, then plays the best one with a player's sort of error. Returns strokes, or null. */
export function robot(c, limit) {
  const L = pathLen(c.path), left = (p) => { const near = Math.hypot(p.x - c.hole.x, p.z - c.hole.z); if (near < 12 && Math.abs(p.y - BALL.radius - c.hole.y) < 1) return near / 2; const a = alongPath(p.x, p.z, c.path); return L - a.along + a.d * 1.2; };
  let at = { x: c.tee.x, z: c.tee.z }, tick = 200, seed = +(process.env.SEED || 7);
  const rnd = () => (seed = (seed * 16807 + 11) % 2147483647) / 2147483647;
  for (let n = 1; n <= limit; n++, tick += 437) {
    const a = aimPoint(c, at.x, at.z), base = Math.atan2(a.x - at.x, a.z - at.z), d = Math.hypot(c.hole.x - at.x, c.hole.z - at.z);
    let best = null;
    for (const v of d < 28 ? [8, 11, 14, 18] : [18, 30, 46]) for (const da of [0, -0.15, 0.15, -0.4, 0.4]) {
      const r = strike(c, at, base + da, v, tick), score = r.holed ? -99 : r.oob ? 1e4 : left(r.p);
      if (!best || score < best.score) best = { score, v, da };
      if (r.holed) break;
    }
    const r = strike(c, at, base + best.da + (rnd() - 0.5) * 0.08, best.v * (1 + (rnd() - 0.5) * 0.12), tick + Math.round(rnd() * 20));
    if (r.holed) return n;
    if (r.oob) n++; else at = r.p;
    if (process.env.V) console.log("      ", n, `${at.x.toFixed(0)} ${at.y?.toFixed(1)} ${at.z.toFixed(0)}${r.oob ? " OOB" : ""} from aim ${a.x.toFixed(0)},${a.z.toFixed(0)} v${best.v} da${best.da}`);
  }
  return null;
}
