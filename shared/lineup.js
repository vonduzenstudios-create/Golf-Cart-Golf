// The line-up button. Once a player has driven to their ball, it swings the cart round to a spot behind the ball,
// facing the way the aim arrows point. The cart glides there along the ground, or hops over the ball in a lane too
// narrow to drive round it. It is refused when a wall, a drop or water is in the way, so it never replaces driving.
//
// A line-up is worked out once, when the button goes down, and then only depends on the numbers in `cart.line`
// (a flat array, sent in snapshots), so the server and a predicting client follow the same path.
import RAPIER from '@dimforge/rapier3d-compat';
import { DT, GRAVITY, CART, BALL } from './constants.js';
import { clamp, smoothstep, dot, qRotate, qConj, qMul, qYaw, qFromAxisAngle, cross, len, aimPoint } from './math.js';

export const LINEUP = {
  range: 14, // the cart has to be this close to its ball (metres, centre to centre)
  runUps: [9, 7.5, 6, 5], // how far behind the ball to stop: the longest that fits
  contact: BALL.radius + CART.half.z, // cart centre to ball centre when they touch
  speed: 13, minTime: 0.45, maxTime: 1.6, // of the glide
  tuck: 3.6, // how close to the ball's centre a tight turn passes
  hopTime: 0.9, hopHeight: 4.6,
};

const TERRAIN_ONLY = ((0xffff << 16) | 1) >>> 0;
const DOWN = { x: 0, y: -1, z: 0 }, UP = { x: 0, y: 1, z: 0 };
// The cart's outline for clearance checks. It starts a little off the ground, so gentle dips and kerbs don't count.
const BODY = { lift: 0.93, half: { x: CART.half.x + 0.08, y: 0.57, z: CART.half.z + 0.05 } };
const STEP = 0.5; // metres between clearance checks along a path
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const r3 = (n) => Math.round(n * 1000) / 1000;

// Fields of cart.line.
const T = 0, DUR = 1, HOP = 2, BX = 3, BZ = 4, A0 = 5, DA = 6, R0 = 7, R1 = 8, YAW0 = 9, DYAW = 10, G0 = 11, G1 = 12, HELD = 13, TUCK = 14;

/** The ground under a point, looking down from height y. Gives { y, n } or null. */
function groundAt(game, x, y, z, reach) {
  const hit = game.world.castRayAndGetNormal(new RAPIER.Ray({ x, y, z }, DOWN), reach, true, undefined, TERRAIN_ONLY);
  return hit && hit.normal.y > 0.6 ? { y: y - hit.timeOfImpact, n: hit.normal } : null;
}

/** Rotation facing `yaw` on ground with normal n. */
function stand(yaw, n) {
  const ax = cross(UP, n), s = len(ax);
  return s < 1e-4 ? qYaw(yaw) : qMul(qFromAxisAngle({ x: ax.x / s, y: 0, z: ax.z / s }, Math.asin(clamp(s, 0, 1))), qYaw(yaw));
}

const blocked = (game, x, y, z, q) => !!game.world.intersectionWithShape({ x, y, z }, q, new RAPIER.Cuboid(BODY.half.x, BODY.half.y, BODY.half.z), undefined, TERRAIN_ONLY);

/** Can the cart stand on the ground at (x, z)? `y` is the ground height one step back. Gives the ground, or null. */
function roomAt(game, x, y, z, yaw, wetOk) {
  const c = game.course;
  if (!c.maskAt(x, z) || (!wetOk && c.inWater(x, z))) return null;
  if ((c.pads || []).some((p) => Math.hypot(p.x - x, p.z - z) < p.r + CART.half.z)) return null;
  if ((c.portals || []).some((p) => Math.hypot(p.x - x, p.z - z) < p.r + CART.half.z)) return null;
  const g = groundAt(game, x, y + 0.9, z, 1.8);
  if (!g) return null;
  const q = stand(yaw, g.n), up = qRotate(q, UP);
  return blocked(game, x + up.x * BODY.lift, g.y + up.y * BODY.lift, z + up.z * BODY.lift, q) ? null : g;
}

/** Is there room for the cart all the way along a straight run? Gives the ground at the far end, or null. */
function runClear(game, x0, y0, z0, x1, z1, yaw, wetOk) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / STEP));
  let g = { y: y0 };
  for (let i = 0; i <= n && g; i++) g = roomAt(game, x0 + ((x1 - x0) * i) / n, g.y, z0 + ((z1 - z0) * i) / n, yaw, wetOk);
  return g;
}

/** Where a line-up has got to after u (0..1) of its time: { x, z, yaw }, and for a hop its height above the ground. */
function poseAt(L, u) {
  const k = smoothstep(0, 1, u);
  const yaw = L[YAW0] + L[DYAW] * smoothstep(0, 0.9, u);
  if (L[HOP]) {
    const a1 = L[A0] + L[DA];
    const x0 = Math.sin(L[A0]) * L[R0], z0 = Math.cos(L[A0]) * L[R0];
    return { x: L[BX] + x0 + (Math.sin(a1) * L[R1] - x0) * k, z: L[BZ] + z0 + (Math.cos(a1) * L[R1] - z0) * k, yaw,
      y: L[G0] + (L[G1] - L[G0]) * k + LINEUP.hopHeight * 4 * k * (1 - k) };
  }
  const a = L[A0] + L[DA] * k, r = L[R0] + (L[R1] - L[R0]) * k - L[TUCK] * 4 * k * (1 - k);
  return { x: L[BX] + Math.sin(a) * r, z: L[BZ] + Math.cos(a) * r, yaw };
}

/** Walk the cart along a whole line-up and check it fits. */
function pathClear(game, L, wetOk) {
  const n = Math.max(4, Math.ceil(Math.hypot(L[R1] - L[R0], L[DA] * Math.max(L[R0], L[R1])) / STEP));
  let g = { y: L[G0] };
  for (let i = 1; i <= n; i++) {
    const p = poseAt(L, i / n);
    if (L[HOP]) {
      // The end has been checked already, and the first moments are where the cart stands now.
      if (i < n && blocked(game, p.x, p.y + BODY.lift, p.z, qYaw(p.yaw))) return false;
    } else if (!(g = roomAt(game, p.x, g.y, p.z, p.yaw, wetOk))) return false;
  }
  return true;
}

/**
 * Work out a line-up for a player right now. Gives { line } when there is one, or { why }:
 * 'shot' (not their shot), 'far' (drive closer first), 'cart' (in the air or on its side), 'room' (something is in the way).
 */
export function planLineUp(game, id) {
  const pl = game.players.get(id);
  // Chaos has no turns to line up for: balls are always live and moving.
  if (!pl || !game.turnBased || game.rules.phase !== 'play' || pl.ball.holed || game.shotPhase(id) !== 'aim') return { why: 'shot' };
  const c = pl.cart, cp = c.body.translation(), bp = pl.ball.body.translation();
  const dx = cp.x - bp.x, dz = cp.z - bp.z, r0 = Math.hypot(dx, dz);
  if (r0 > LINEUP.range || Math.abs(cp.y - bp.y) > 8) return { why: 'far' };
  const q = c.body.rotation();
  if (!c.grounded || c.pad || qRotate(q, UP).y < 0.6) return { why: 'cart' };
  const here = groundAt(game, cp.x, cp.y, cp.z, 2);
  if (!here) return { why: 'cart' };

  const course = game.course;
  const wetOk = course.inWater(bp.x, bp.z);
  const to = aimPoint(course, bp.x, bp.z);
  const aim = Math.atan2(to.x - bp.x, to.z - bp.z), back = aim + Math.PI;
  const bx = Math.sin(back), bz = Math.cos(back);

  // Start where the cart would touch the ball and walk backwards: that finds the ground behind the ball and proves
  // the run-up is clear at the same time.
  const from = LINEUP.contact;
  let under = groundAt(game, bp.x, bp.y, bp.z, wetOk ? 12 : BALL.radius + 1.5);
  // Follow the slope out from under the ball a little at a time.
  for (let r = STEP; r < from && under; r += STEP) under = groundAt(game, bp.x + bx * r, under.y + 0.9, bp.z + bz * r, 1.8);
  if (!under) return { why: 'room' };
  let r1 = 0, end = null;
  for (const r of LINEUP.runUps) {
    end = runClear(game, bp.x + bx * from, under.y, bp.z + bz * from, bp.x + bx * r, bp.z + bz * r, aim, wetOk);
    if (end) { r1 = r; break; }
  }
  if (!end) return { why: 'room' };

  const fwd = qRotate(q, { x: 0, y: 0, z: 1 }), yaw0 = Math.atan2(fwd.x, fwd.z);
  const a0 = r0 > 0.05 ? Math.atan2(dx, dz) : back;
  const near = wrap(back - a0), other = near - Math.sign(near || 1) * Math.PI * 2;
  const make = (da, hop, tuck = 0) => {
    const way = Math.hypot(r1 - r0, da * (r0 + r1) / 2);
    const dur = hop ? LINEUP.hopTime : clamp(way / LINEUP.speed, LINEUP.minTime, LINEUP.maxTime);
    return [0, dur, hop, bp.x, bp.z, a0, da, r0, r1, yaw0, wrap(aim - yaw0), here.y, end.y, 1, tuck].map(r3);
  };
  // Round the ball the short way, then the long way. In a lane, a tight turn close to the ball may fit where a wide one won't.
  const tuck = Math.max(0, (r0 + r1) / 2 - LINEUP.tuck);
  for (const da of Math.abs(near) < 0.5 ? [near] : [near, other]) {
    for (const t of tuck > 0.5 ? [0, tuck] : [0]) {
      const line = make(da, 0, t);
      if (pathClear(game, line, wetOk)) return { line };
    }
  }
  // Over the top, but only from a spot that could drive straight at the ball: never over a wall into another lane.
  const k = from / Math.max(r0, from);
  if (runClear(game, cp.x, here.y, cp.z, bp.x + dx * k, bp.z + dz * k, a0 + Math.PI, wetOk)) {
    const line = make(near, 1);
    if (pathClear(game, line, wetOk)) return { line };
  }
  return { why: 'room' };
}

/** Is the cart already where this line-up would put it, or further back on the same line? */
export const alreadyThere = (L) => Math.abs(L[DA]) < 0.05 && Math.abs(L[DYAW]) < 0.05 && L[R0] > L[R1] - 0.5;

/** True while a line-up is moving the cart. */
export const liningUp = (cart) => !!cart.line && cart.line[T] < cart.line[DUR];
/** True once a line-up is finished but the player still has the throttle or boost down from before it. */
export const lineUpHeld = (cart) => !!cart.line && !liningUp(cart) && !!cart.line[HELD];

/**
 * Called first thing for every cart, every tick. Starts a line-up on a fresh press and moves the cart along it.
 * Returns the input the cart should drive with, or null when the line-up has moved the cart itself this tick.
 */
export function stepLineUp(game, c, inp) {
  const pressed = inp.lineup && !c.prevLine;
  c.prevLine = !!inp.lineup;
  if (pressed && !liningUp(c)) {
    const { line, why } = planLineUp(game, c.id);
    if (line) c.line = line;
    game.events.push(line ? { t: 'lineup', id: c.id, ok: 1 } : { t: 'lineup', id: c.id, ok: 0, why });
  }
  if (!c.line) return inp;
  // Throttle held from before the line-up would ram the ball straight away. It counts again once it has been let go.
  if (!(inp.throttle > 0.1 || inp.boost)) c.line[HELD] = 0;
  if (!liningUp(c)) {
    if (c.line[HELD]) return { ...inp, throttle: Math.min(0, inp.throttle), pitch: 0, boost: false };
    c.line = null;
    return inp;
  }

  const L = c.line, body = c.body, p = body.translation();
  L[T] = r3(L[T] + DT);
  const at = poseAt(L, clamp(L[T] / L[DUR], 0, 1));
  const g = L[HOP] ? { y: at.y, n: UP } : groundAt(game, at.x, p.y + 0.5, at.z, 3);
  // Thrown by a jump pad, or shoved aside by a moving part of the course: let go.
  if (!g || c.pad || Math.hypot(p.x - at.x, p.z - at.z) > 2.5) { c.line = null; return inp; }
  const up = L[HOP] ? CART.rideHeight : CART.rideHeight / g.n.y;
  // Aim the physics step at the next pose, taking off the fall it is about to add.
  const fall = GRAVITY * (game.course.gravity ?? 1) * DT;
  body.setLinvel({ x: (at.x - p.x) / DT, y: (g.y + up - p.y) / DT - fall, z: (at.z - p.z) / DT }, true);
  let d = qMul(stand(at.yaw, g.n), qConj(body.rotation()));
  if (d.w < 0) d = { x: -d.x, y: -d.y, z: -d.z, w: -d.w };
  const s = Math.sqrt(dot(d, d)), rate = s > 1e-5 ? (2 * Math.atan2(s, d.w) / s) * (0.35 / DT) : 0;
  body.setAngvel({ x: d.x * rate, y: d.y * rate, z: d.z * rate }, true);
  c.grounded = !L[HOP]; c.wheels = L[HOP] ? 0 : 4;
  c.airTime = 0; c.jumps = 0; c.jumpTimer = 0; c.flipT = 0; c.upsideT = 0; c.boosting = false;
  c.boost = Math.min(100, c.boost + CART.boostRegen * DT);
  c.hitCd = Math.max(0, c.hitCd - DT); c.resetCd = Math.max(0, c.resetCd - DT);
  // Buttons already down do nothing until they are pressed again.
  c.prevJump = !!inp.jump; c.prevReset = !!inp.reset; c.prevHorn = !!inp.horn;
  return null;
}
