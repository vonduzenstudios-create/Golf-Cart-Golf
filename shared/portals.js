// Teleporters (courses with `portals`). Each one is an upright ring on the ground: { x, z, y, yaw, r, to: { x, z, y, yaw } }.
// Move into it along its heading and you come out at `to`, facing `to.yaw`, with the same speed and the same offset
// across the ring. Place exits clear of any other portal's mouth. Nothing here keeps state, so the server and the
// predicting clients always agree.
// Optional: `only: 'ball'` makes it a pipe that carts cannot use, `to.speed` spits things out at a set speed, and
// `cycle: { period, to: [...] }` moves the exit on to the next in the list every `period` seconds.
// `drain: true` lies flat instead: anything that touches the disc drops in, whichever way it was going (give `to.speed`).
import { DT, CART, BALL } from './constants.js';
import { qYaw, qMul, qRotate } from './math.js';

const DEPTH = 1.1; // half thickness of the trigger, enough that the fastest ball cannot skip it
const OUT = 2.5; // how far in front of the exit things appear
/** Where a portal leads at a simulation tick. */
export const portalExit = (g, tick) => (g.cycle ? g.cycle.to[Math.floor((tick * DT) / g.cycle.period + 1e-6) % g.cycle.to.length] : g.to);
const r1 = (n) => Math.round(n * 10) / 10;

function check(game, body, off, kind, id) {
  const p = body.translation(), v = body.linvel();
  for (const g of game.course.portals) {
    if (g.only && g.only !== kind) continue;
    const s = Math.sin(g.yaw), c = Math.cos(g.yaw);
    const dx = p.x - g.x, dz = p.z - g.z, h = p.y - g.y;
    const along = dx * s + dz * c, across = dx * c - dz * s;
    if (g.drain ? Math.hypot(dx, dz) > g.r || h > off + 0.6 || h < -3 : Math.abs(along) > DEPTH || Math.abs(across) > g.r || h < -1 || h > g.r * 2 || v.x * s + v.z * c < 0.5) continue;
    const to = portalExit(g, game.tick);
    const turn = qYaw(to.yaw - g.yaw);
    const ts = Math.sin(to.yaw), tc = Math.cos(to.yaw), a = across * 0.6;
    const q = { x: to.x + ts * OUT + tc * a, y: to.y + Math.max(off + 0.05, h), z: to.z + tc * OUT - ts * a };
    body.setTranslation(q, true);
    body.setRotation(qMul(turn, body.rotation()), true);
    body.setLinvel(to.speed ? { x: ts * to.speed, y: 0, z: tc * to.speed } : qRotate(turn, v), true);
    body.setAngvel(to.speed ? { x: (tc * to.speed) / BALL.radius, y: 0, z: (-ts * to.speed) / BALL.radius } : qRotate(turn, body.angvel()), true);
    game.events.push({ t: 'portal', id, k: kind, p: [r1(p.x), r1(p.y), r1(p.z)], q: [r1(q.x), r1(q.y), r1(q.z)] });
    return;
  }
}

/** Called once per tick, after carts and balls have set their velocities and before the physics step. */
export function stepPortals(game) {
  for (const pl of game.players.values()) {
    check(game, pl.cart.body, CART.rideHeight, 'cart', pl.id);
    if (!pl.ball.holed && !pl.ball.locked) check(game, pl.ball.body, BALL.radius, 'ball', pl.id);
  }
}
