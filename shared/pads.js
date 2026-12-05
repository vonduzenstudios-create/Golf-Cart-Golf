// Jump pads (courses with `pads`, such as Neon Nebula). Touch a pad and you are thrown on a slow, low-gravity arc
// that lands on the pad's target. The arc is scripted: horizontal speed is held and the fall follows the reduced
// gravity, so a launch always lands where it should whatever the cart was doing. Players can still spin and flip in
// the air. On touchdown most of the speed is soaked up, so a ball stays on the platform it lands on.
import { DT, GRAVITY, CART, BALL } from './constants.js';

const CATCH = 0.3; // horizontal speed kept on landing

function launch(game, o, body, pad, off, kind, id) {
  const p = body.translation();
  const g = -GRAVITY * game.course.lowG;
  // Land at the same spot relative to the target as we touched the pad, a bit pulled in, so carts do not stack.
  const tx = pad.to.x + (p.x - pad.x) * 0.5, tz = pad.to.z + (p.z - pad.z) * 0.5;
  const dy = pad.to.y + off - p.y;
  o.pad = { vx: (tx - p.x) / pad.T, vz: (tz - p.z) / pad.T, vy: (dy + 0.5 * g * pad.T * pad.T) / pad.T, g, t: 0, T: pad.T, off };
  body.setGravityScale(0, true);
  game.events.push({ t: 'pad', id, k: kind, p: [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10, Math.round(p.z * 10) / 10] });
}

function fly(game, o, body) {
  const f = o.pad, c = game.course;
  f.t += DT;
  const p = body.translation();
  const vy = f.vy - f.g * f.t;
  const ground = c.maskAt(p.x, p.z) ? c.heightAt(p.x, p.z) : -Infinity;
  const landed = f.t > f.T * 0.5 && vy < 0 && p.y - f.off - ground < 0.45;
  if (landed || f.t > f.T + 2) {
    o.pad = null;
    body.setGravityScale(1, true);
    const v = body.linvel();
    body.setLinvel({ x: v.x * CATCH, y: Math.max(v.y, -4), z: v.z * CATCH }, true);
    return;
  }
  body.setLinvel({ x: f.vx, y: vy, z: f.vz }, true);
}

function check(game, o, body, off, reach, kind, id) {
  if (o.pad) return fly(game, o, body);
  const p = body.translation();
  for (const pad of game.course.pads) {
    if (Math.hypot(p.x - pad.x, p.z - pad.z) > pad.r) continue;
    const h = p.y - off - pad.y;
    if (h > -0.5 && h < reach) return launch(game, o, body, pad, off, kind, id);
  }
}

/** Called once per tick, after carts and balls have set their velocities and before the physics step. */
export function stepPads(game) {
  for (const pl of game.players.values()) {
    check(game, pl.cart, pl.cart.body, CART.rideHeight, 1.2, 'cart', pl.id);
    const b = pl.ball;
    if (b.holed || b.locked) { if (b.pad) { b.pad = null; b.body.setGravityScale(1, true); } continue; }
    check(game, b, b.body, BALL.radius, 0.6, 'ball', pl.id);
  }
}
