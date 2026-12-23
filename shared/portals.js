// Teleporters (courses with `portals`). Each one is an upright ring on the ground: { x, z, y, yaw, r, to: { x, z, y, yaw } }.
// Move into it along its heading and you come out at `to`, facing `to.yaw`, with the same speed and the same offset
// across the ring. Place exits clear of any other portal's mouth. Nothing here keeps state, so the server and the
// predicting clients always agree.
import { CART, BALL } from './constants.js';
import { qYaw, qMul, qRotate } from './math.js';

const DEPTH = 1.1; // half thickness of the trigger, enough that the fastest ball cannot skip it
const OUT = 2.5; // how far in front of the exit things appear
const r1 = (n) => Math.round(n * 10) / 10;

function check(game, body, off, kind, id) {
  const p = body.translation(), v = body.linvel();
  for (const g of game.course.portals) {
    const s = Math.sin(g.yaw), c = Math.cos(g.yaw);
    const dx = p.x - g.x, dz = p.z - g.z, h = p.y - g.y;
    const along = dx * s + dz * c, across = dx * c - dz * s;
    if (Math.abs(along) > DEPTH || Math.abs(across) > g.r || h < -1 || h > g.r * 2 || v.x * s + v.z * c < 0.5) continue;
    const turn = qYaw(g.to.yaw - g.yaw);
    const ts = Math.sin(g.to.yaw), tc = Math.cos(g.to.yaw), a = across * 0.6;
    const q = { x: g.to.x + ts * OUT + tc * a, y: g.to.y + Math.max(off + 0.05, h), z: g.to.z + tc * OUT - ts * a };
    body.setTranslation(q, true);
    body.setRotation(qMul(turn, body.rotation()), true);
    body.setLinvel(qRotate(turn, v), true);
    body.setAngvel(qRotate(turn, body.angvel()), true);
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
