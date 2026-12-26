// The game simulation: Rapier world, arcade cart physics, giant balls, and the rules for both modes.
// It runs authoritatively on the server (and in the browser for solo play) and as a predicting
// copy on online clients, which is why every bit of state can be serialized and restored.
import RAPIER from '@dimforge/rapier3d-compat';
import { DT, GRAVITY, CART, BALL, RULES, SURF_INFO, SURF } from './constants.js';
import { clamp, add, sub, scale, dot, cross, len, norm, addScaled, qRotate, qConj, qYaw, qMul, qFromAxisAngle } from './math.js';
import { buildTerrain } from './terrain.js';
import { propSolids } from './courses/index.js';
import { stepPads } from './pads.js';
import { stepPortals } from './portals.js';
import { stepLineUp, liningUp } from './lineup.js';
import { postCollider, stepKickers } from './posts.js';
import { WATER, makeWeather, windAt, cartEnv, cartFluid, ballFluid, windSpeedScale, windSideKick, waterLevel } from './weather.js';

let ready = null;
export function initPhysics() {
  if (!ready) ready = RAPIER.init();
  return ready;
}

const G_TERRAIN = 1, G_CART = 2, G_BALL = 4, G_GHOST = 8;
const groups = (member, filter) => ((member << 16) | filter) >>> 0;
const RAY_GROUPS = groups(0xffff, G_TERRAIN);
const UP = { x: 0, y: 1, z: 0 };
const ZERO_INPUT = Object.freeze({ throttle: 0, steer: 0, pitch: 0, roll: 0, jump: false, boost: false, brake: false, reset: false, horn: false, lineup: false });
const r3 = (n) => Math.round(n * 1000) / 1000;
const r4 = (n) => Math.round(n * 10000) / 10000;
// Timers count up in ticks and reach clients rounded to three decimals. A limit that falls exactly on a tick
// (0.8 s is tick 48) can then land on either side for the server and for a predicting client, so every timer
// limit below is moved half a tick off the tick: both sides always agree which tick crosses it.
const HALF = DT / 2;

/**
 * Angle of a spinning course part (see course.movers) at a simulation tick. Ticks may be fractional for visuals.
 * A part with a `flick` angle rests at its phase and, once every `period` seconds, whips out to that angle and back
 * within the first `duty` (0..1) of the period: a pinball flipper.
 */
export const moverAngle = (m, tick) => {
  if (!m.flick) return swingAngle(m, tick);
  const u = (((tick * DT) / m.period + (m.offset || 0)) % 1 + 1) % 1;
  return (m.phase || 0) + (u < m.duty ? m.flick * Math.sin((u / m.duty) * Math.PI) : 0);
};
const swingAngle = (m, tick) => (m.swing ? (m.phase || 0) + m.swing * swingWave(m, tick) : (m.phase || 0) + (m.spin || 0) * tick * DT);
// A swing is a sine wave, -1..1. `hold` above 1 makes it dwell at the ends (a drawbridge) and `bias` favours one end.
const swingWave = (m, tick) => clamp(Math.sin((tick * DT * Math.PI * 2) / m.period + (m.offset || 0) * Math.PI * 2) * (m.hold || 1) + (m.bias || 0), -1, 1);
/**
 * Where a course part is at a simulation tick. Parts with `slide: { x, y, z }` travel that far from their home and
 * back every `period` seconds, starting `offset` (0..1) of the way through: smoothly, or as a `piston` that waits,
 * shoots out, holds and draws back slowly. With `loop` they go one way only and start again from home (barrels
 * rolling down a hill), so hide both ends.
 */
export function moverPos(m, tick) {
  if (!m.slide) return { x: m.x, y: m.y, z: m.z };
  const u = (((tick * DT) / m.period + (m.offset || 0)) % 1 + 1) % 1;
  const ease = (k) => k * k * (3 - 2 * k);
  const k = m.loop ? u : !m.piston ? 0.5 - 0.5 * Math.cos(u * Math.PI * 2)
    : u < 0.4 ? 0 : u < 0.5 ? ease((u - 0.4) / 0.1) : u < 0.65 ? 1 : 1 - ease((u - 0.65) / 0.35);
  return { x: m.x + m.slide.x * k, y: m.y + m.slide.y * k, z: m.z + m.slide.z * k };
}
const NO_AXIS = { x: 0, y: 1, z: 0 };

const terrainCache = new Map();
export function terrainFor(course) {
  if (!terrainCache.has(course.id)) terrainCache.set(course.id, buildTerrain(course));
  return terrainCache.get(course.id);
}

export class Game {
  /**
   * mode: 'classic' | 'chaos' | 'together' | 'solo' (solo = classic rules, one player, no shot clock;
   * together = classic stroke play, but everyone plays their own ball at the same time and nobody collides)
   * weather: { id, a, s } from resolveWeather(); leave it out for a clear, calm day.
   */
  constructor(course, { mode = 'solo', authoritative = true, weather = null } = {}) {
    this.course = course;
    this.wx = makeWeather(weather);
    this.wind = windAt(this.wx, 0);
    this.mode = mode;
    this.turnBased = mode !== 'chaos';
    // Together: each player has their own shot phase (rules.pp) and shot clock (rules.pc) instead of a shared turn.
    this.together = mode === 'together';
    this.authoritative = authoritative;
    this.tick = 0;
    this.events = [];
    this.players = new Map();
    this.rules = { phase: 'countdown', clock: RULES.countdown, turn: null, turnPhase: 'wait', turnClock: 0, time: 0, strokes: {}, done: {}, winner: null, pp: {}, pc: {} };
    this.waitT = 0;
    this.flightT = 0;
    this.dawdleT = 0;

    const world = (this.world = new RAPIER.World({ x: 0, y: GRAVITY * (course.gravity ?? 1), z: 0 }));
    world.timestep = DT;
    // In weak gravity the springs sag less. Shorten their reach to match, so carts still ride with their wheels on the ground.
    this.suspLen = CART.suspLen + (((course.gravity ?? 1) - 1) * CART.mass * -GRAVITY) / (CART.wheels.length * CART.suspK);
    const terrain = terrainFor(course);
    const tb = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    const tg = groups(G_TERRAIN, 0xffff);
    world.createCollider(
      RAPIER.ColliderDesc.trimesh(terrain.positions, terrain.indices, RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES)
        .setFriction(0.9).setRestitution(0.35).setCollisionGroups(tg), tb);
    // A `slick` deck has no friction at all, so a rolling ball comes off it at the angle it went in, with no climb or
    // spin from the wall: true bank shots.
    for (const d of course.decks) {
      const q = d.q || qMul(qYaw(d.yaw), qFromAxisAngle({ x: 1, y: 0, z: 0 }, d.pitch));
      world.createCollider(RAPIER.ColliderDesc.cuboid(d.hx, d.hy, d.hz).setTranslation(d.x, d.y, d.z).setRotation(q)
        .setFrictionCombineRule(d.slick ? RAPIER.CoefficientCombineRule.Min : RAPIER.CoefficientCombineRule.Average)
        .setFriction(d.slick ? 0 : d.friction ?? 0.9).setRestitution(d.bounce ?? 0.3).setCollisionGroups(tg), tb);
    }
    // Props carry their own colliders. `course.solids` adds free-standing ones in the same format (or a convex `hull` of `points`), with optional
    // `bounce` and `friction` (a springy gnome, a slippery bar of soap).
    const solids = [...course.props.flatMap(propSolids), ...(course.solids || [])];
    for (const s of solids) {
      let desc;
      if (s.shape === 'cyl') desc = RAPIER.ColliderDesc.cylinder(s.hh, s.r);
      else if (s.shape === 'ball') desc = RAPIER.ColliderDesc.ball(s.r);
      else if (s.shape === 'hull') desc = RAPIER.ColliderDesc.convexHull(new Float32Array(s.points.flat()));
      else desc = RAPIER.ColliderDesc.cuboid(s.hx, s.hy, s.hz).setRotation(qYaw(s.yaw || 0));
      world.createCollider(desc.setTranslation(s.x, s.y, s.z).setFriction(s.friction ?? 0.5).setRestitution(s.bounce ?? 0.5).setCollisionGroups(tg), tb);
    }
    for (const p of course.posts || []) world.createCollider(postCollider(RAPIER, p).setFriction(0.3).setRestitution(0.5).setCollisionGroups(tg), tb);
    // Moving parts (e.g. windmill sails): kinematic bodies posed from the tick, so every side agrees.
    this.movers = (course.movers || []).map((m) => {
      const at = moverPos(m, 0);
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(at.x, at.y, at.z).setRotation(qFromAxisAngle(m.axis || NO_AXIS, moverAngle(m, 0))));
      for (const b of m.boxes) {
        // A box, or a ball when it has a radius (rolling boulders). `slick` and `bounce` work as they do on decks (a turning mirror).
        world.createCollider((b.r ? RAPIER.ColliderDesc.ball(b.r) : RAPIER.ColliderDesc.cuboid(b.hx, b.hy, b.hz)).setTranslation(b.x, b.y, b.z).setRotation(b.q || { x: 0, y: 0, z: 0, w: 1 })
          .setFrictionCombineRule(b.slick ? RAPIER.CoefficientCombineRule.Min : RAPIER.CoefficientCombineRule.Average)
          .setFriction(b.slick ? 0 : 0.6).setRestitution(b.bounce ?? 0.45).setCollisionGroups(tg), body);
      }
      return { m, body };
    });
    this.solids = solids.map((s) => ({ x: s.x, z: s.z, r: (s.r || Math.max(s.hx, s.hz)) + 1.5 }));
    for (const p of course.posts || []) if (p.x2 === undefined) this.solids.push({ x: p.x, z: p.z, r: p.r + 1.5 });
  }

  free() { this.world.free(); }

  // ---------------------------------------------------------------- players

  teeSpot(slot) {
    const { tee } = this.course;
    const x = tee.x + (slot - 1.5) * 5.2;
    return { x, z: tee.z };
  }

  addPlayer(id, slot) {
    if (this.players.has(id)) return this.players.get(id);
    const { world, course } = this;
    const spot = this.teeSpot(slot);
    const cy = course.heightAt(spot.x, spot.z - 11) + CART.rideHeight + 0.1;
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(spot.x, cy, spot.z - 11).setCanSleep(false).setCcdEnabled(true));
    const solid = !this.turnBased;
    const collider = world.createCollider(
      RAPIER.ColliderDesc.cuboid(CART.half.x, CART.half.y, CART.half.z).setMass(CART.mass).setFriction(0.05).setRestitution(0.25)
        .setCollisionGroups(solid ? groups(G_CART, G_TERRAIN | G_CART | G_BALL) : groups(G_GHOST, G_TERRAIN)), body);
    // A roof bar keeps a flipped cart from resting flat on its back and gives it roughly the cart's silhouette.
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(CART.half.x * 0.85, 0.3, CART.half.z * 0.6).setTranslation(0, CART.half.y + 0.45, -0.1).setMass(1).setFriction(0.05).setRestitution(0.25)
        .setCollisionGroups(solid ? groups(G_CART, G_TERRAIN | G_CART | G_BALL) : groups(G_GHOST, G_TERRAIN)), body);
    const cart = {
      id, body, collider, input: { ...ZERO_INPUT }, prevJump: false, prevReset: false,
      boost: 100, boosting: false, grounded: false, wheels: 0, airTime: 0, jumps: 0, jumpTimer: 0,
      flipT: 0, flipX: 0, flipZ: 0, hitCd: 0, upsideT: 0, resetCd: 0, steerVis: 0, armed: true, line: null, prevLine: false,
      safe: { x: spot.x, y: cy, z: spot.z - 11, yaw: 0 },
    };
    const by = course.heightAt(spot.x, spot.z) + BALL.radius;
    const bbody = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic().setTranslation(spot.x, by, spot.z).setLinearDamping(0.1).setAngularDamping(0.45).setCcdEnabled(true));
    world.createCollider(
      RAPIER.ColliderDesc.ball(BALL.radius).setMass(BALL.mass).setFriction(this.wx.ball.friction).setRestitution(this.wx.ball.bounce)
        .setCollisionGroups(groups(G_BALL, this.together ? G_TERRAIN : G_TERRAIN | G_BALL | G_CART)), bbody);
    const ball = { id, body: bbody, locked: false, holed: false, restT: 0, grounded: true, lastRest: { x: spot.x, y: by, z: spot.z }, safe: { x: spot.x, y: by, z: spot.z } };
    const player = { id, slot, cart, ball, flightT: 0, dawdleT: 0, waitT: 0 };
    this.players.set(id, player);
    this.rules.strokes[id] = this.rules.strokes[id] || 0;
    if (this.turnBased) this.lockBall(ball, true);
    return player;
  }

  removePlayer(id) {
    const p = this.players.get(id);
    if (!p) return;
    this.world.removeRigidBody(p.cart.body);
    this.world.removeRigidBody(p.ball.body);
    this.players.delete(id);
    if (this.authoritative && this.rules.turn === id && this.rules.phase === 'play') this.endTurn();
    if (this.together) { delete this.rules.pp[id]; delete this.rules.pc[id]; if (this.authoritative && this.rules.phase === 'play') this.checkAllDone(); }
  }

  /**
   * Where a player's own shot stands: 'aim' (may ram), 'flight' (ball moving), 'wait' (ball about to be live),
   * 'off' (classic: someone else's turn) or null (chaos: no shots, every ball is always live).
   */
  shotPhase(id) {
    if (!this.turnBased) return null;
    if (this.together) return this.rules.pp[id] || 'wait';
    return this.rules.turn === id ? this.rules.turnPhase : 'off';
  }

  setInput(id, input) {
    const p = this.players.get(id);
    if (p) p.cart.input = input;
  }

  sorted() { return [...this.players.values()].sort((a, b) => a.slot - b.slot); }

  // ---------------------------------------------------------------- helpers

  lockBall(ball, locked) {
    if (ball.locked === locked) return;
    ball.locked = locked;
    ball.body.setBodyType(locked ? RAPIER.RigidBodyType.Fixed : RAPIER.RigidBodyType.Dynamic, true);
    if (locked) { ball.body.setLinvel({ x: 0, y: 0, z: 0 }, false); ball.body.setAngvel({ x: 0, y: 0, z: 0 }, false); }
  }

  teleportCart(cart, x, y, z, yaw) {
    cart.body.setTranslation({ x, y, z }, true);
    cart.body.setRotation(qYaw(yaw), true);
    cart.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    cart.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    cart.line = null;
    cart.flipT = 0; cart.jumps = 0; cart.upsideT = 0; cart.airTime = 0;
  }

  spotFree(x, z) {
    const c = this.course;
    if (!c.maskAt(x, z) || c.inWater(x, z) || c.inPit?.(x, z)) return false;
    if (!c.maskAt(x + 1.5, z) || !c.maskAt(x - 1.5, z) || !c.maskAt(x, z + 1.5) || !c.maskAt(x, z - 1.5)) return false;
    return !this.solids.some((s) => Math.hypot(s.x - x, s.z - z) < s.r);
  }

  respawnCart(cart) {
    // Back to the last safe ground the cart drove on. Carts are never moved to their ball: driving there is the game.
    this.teleportCart(cart, cart.safe.x, cart.safe.y + 0.4, cart.safe.z, cart.safe.yaw);
    this.events.push({ t: 'respawn', id: cart.id });
  }

  distToHole(ball) {
    const p = ball.body.translation();
    return Math.hypot(p.x - this.course.hole.x, p.z - this.course.hole.z);
  }

  // ---------------------------------------------------------------- step

  step() {
    this.tick++;
    windAt(this.wx, this.tick, this.wind);
    const frozen = this.rules.phase === 'countdown';
    for (const p of this.players.values()) this.stepCart(p.cart, frozen);
    if (this.rules.phase === 'play') { this.detectHits(); if (this.turnBased && !this.together) this.detectKnocks(); }
    for (const p of this.players.values()) this.preBall(p.ball);
    for (const { m, body } of this.movers) {
      body.setNextKinematicRotation(qFromAxisAngle(m.axis || NO_AXIS, moverAngle(m, this.tick)));
      if (!m.slide) continue;
      const to = moverPos(m, this.tick);
      // Back to the start of a loop in one jump, without sweeping up everything on the way.
      if (m.loop && (to.x - body.translation().x) * m.slide.x + (to.y - body.translation().y) * m.slide.y + (to.z - body.translation().z) * m.slide.z < 0) body.setTranslation(to, true);
      else body.setNextKinematicTranslation(to);
    }
    if (this.course.pads) stepPads(this);
    if (this.course.portals) stepPortals(this);
    if (this.course.posts) stepKickers(this);
    this.world.step();
    for (const p of this.players.values()) this.postBall(p.ball);
    if (this.authoritative) this.stepRules();
  }

  stepCart(c, frozen) {
    const body = c.body;
    // The line-up button drives the cart itself for a moment (see lineup.js).
    const inp = stepLineUp(this, c, frozen ? ZERO_INPUT : c.input);
    if (!inp) return;
    const course = this.course;
    const p = body.translation(), q = body.rotation();
    const up = qRotate(q, UP), fwd = qRotate(q, { x: 0, y: 0, z: 1 });
    const world = this.world;

    // Suspension: four spring rays. They hold the chassis up and tell us if we are grounded.
    let wheels = 0;
    let n = { x: 0, y: 0, z: 0 };
    const down = scale(up, -1);
    for (const [wx, wz] of CART.wheels) {
      const origin = add(p, qRotate(q, { x: wx, y: 0, z: wz }));
      const hit = world.castRayAndGetNormal(new RAPIER.Ray(origin, down), CART.suspLen, true, undefined, RAY_GROUPS);
      if (!hit) continue;
      const nrm = hit.normal;
      if (dot(nrm, up) < 0.45) continue;
      const comp = this.suspLen - hit.timeOfImpact;
      const vp = body.velocityAtPoint(origin);
      const f = clamp(CART.suspK * comp - CART.suspC * dot(vp, up), 0, CART.suspK * 1.2);
      body.applyImpulseAtPoint(scale(up, f * DT), origin, true);
      wheels++;
      n = add(n, nrm);
    }
    const wasGrounded = c.grounded;
    const grounded = wheels >= 2;
    c.wheels = wheels;
    c.grounded = grounded;
    if (grounded && !wasGrounded && c.airTime > 0.35 - HALF) this.events.push({ t: 'land', id: c.id, v: r3(c.airTime) });
    c.airTime = grounded ? 0 : c.airTime + DT;
    if (c.jumps > 0) c.jumpTimer += DT;
    if (grounded && (c.jumps === 0 || c.jumpTimer > 0.15 - HALF) && c.flipT <= HALF) { c.jumps = 0; c.jumpTimer = 0; }
    c.hitCd = Math.max(0, c.hitCd - DT);
    c.resetCd = Math.max(0, c.resetCd - DT);

    let v = { ...body.linvel() };
    let w = { ...body.angvel() };
    // Surface, weather and water rolled into one set of multipliers.
    const surf = cartEnv(this.wx, course, p, SURF_INFO[course.surfaceAt(p.x, p.z)] || SURF_INFO[SURF.ROUGH], this.wind);
    const accel = CART.accel * surf.accel, brake = CART.brake * surf.brake;
    const wantBoost = inp.boost && c.boost > 0 && !frozen;
    c.boosting = wantBoost;
    if (wantBoost) c.boost = Math.max(0, c.boost - CART.boostDrain * DT);
    else c.boost = Math.min(100, c.boost + CART.boostRegen * DT);

    if (grounded) {
      n = norm(n);
      // On a conveyor belt the wheels grip a moving floor: drive relative to it, then add its speed back.
      const belt = course.belt ? course.belt(p.x, p.z) : null;
      if (belt) { v.x -= belt.x; v.z -= belt.z; }
      const f = norm(sub(fwd, scale(n, dot(fwd, n))));
      const r = cross(f, n);
      let vf = dot(v, f), vr = dot(v, r);
      const vn = dot(v, n);
      const windK = windSpeedScale(this.wind, f);
      const maxF = CART.maxSpeed * surf.speed * windK, maxR = CART.maxReverse * surf.speed;
      const th = inp.throttle;
      if (frozen) { vf *= 0.8; }
      else if (th > 0.05) {
        if (vf < -0.5) vf = Math.min(0, vf + brake * DT);
        else if (vf < maxF) vf = Math.min(maxF, vf + th * accel * (1 - 0.6 * (vf / maxF) ** 2) * DT);
      } else if (th < -0.05) {
        if (vf > 0.5) vf = Math.max(0, vf - brake * DT);
        else if (vf > -maxR) vf = Math.max(-maxR, vf + th * accel * 0.8 * DT);
      } else {
        const dec = CART.coast * DT;
        vf = Math.abs(vf) <= dec ? 0 : vf - Math.sign(vf) * dec;
        if (Math.abs(vf) < 1.5) vf *= 0.9;
      }
      if (wantBoost) vf = Math.min(Math.max(vf, 0) + CART.boostAccel * surf.accel * DT, Math.max(vf, CART.boostSpeed * surf.speed * windK));
      else if (vf > maxF) vf = Math.max(maxF, vf - 9 * DT);
      const grip = (inp.brake ? CART.driftGrip : CART.grip) * surf.grip;
      vr = (vr + windSideKick(this.wind, r)) * (1 - Math.min(1, grip));
      if (frozen) vr *= 0.8;
      v = add(add(scale(f, vf), scale(r, vr)), scale(n, vn));
      if (belt) { v.x += belt.x; v.z += belt.z; }

      const sp = Math.abs(vf);
      const rate = (CART.turnLow + (CART.turnHigh - CART.turnLow) * clamp(sp / CART.boostSpeed, 0, 1)) * (inp.brake ? 1.45 : 1);
      const target = -inp.steer * rate * clamp(sp / 5, 0, 1) * (vf < -0.3 ? -1 : 1);
      const wn = dot(w, n);
      w = addScaled(w, n, (target - wn) * (0.3 * (0.35 + 0.65 * surf.grip)));
      // settle pitch and roll
      const wt = sub(w, scale(n, dot(w, n)));
      w = sub(w, scale(wt, 0.08));
    } else {
      let wl = qRotate(qConj(q), w);
      if (c.flipT > HALF) {
        const rate = (Math.PI * 2) / CART.flipTime;
        wl = { x: c.flipX * rate, y: wl.y * 0.9, z: c.flipZ * rate };
        c.flipT -= DT;
        if (c.flipT <= HALF) wl = scale(wl, 0.2);
        if (v.y < 0) v.y *= 0.92;
      } else {
        const a = CART.airAccel * DT;
        wl.x += inp.pitch * a;
        if (inp.brake) wl.z += inp.steer * a; else wl.y -= inp.steer * a;
        wl.z += inp.roll * a;
        wl = scale(wl, 1 / (1 + CART.airDamp * DT));
      }
      w = qRotate(q, wl);
      if (wantBoost && len(v) < CART.boostSpeed + 4) v = addScaled(v, fwd, CART.boostAccel * 0.85 * DT);
    }

    // Jump, double jump and dodge flips.
    const jumpPressed = inp.jump && !c.prevJump && !frozen;
    c.prevJump = !!inp.jump;
    if (jumpPressed) {
      if (grounded || (c.airTime < 0.12 && c.jumps === 0 && wheels > 0)) {
        v = addScaled(v, up, CART.jumpV);
        c.jumps = 1; c.jumpTimer = 0;
        this.events.push({ t: 'jump', id: c.id });
      } else if (c.jumps < 2 && (c.jumps === 0 || c.jumpTimer < 1.5 - HALF)) {
        const dz = Math.abs(inp.pitch) > 0.35 ? Math.sign(inp.pitch) : 0;
        const dx = Math.abs(inp.steer) > 0.35 ? Math.sign(inp.steer) : 0;
        if (dz || dx) {
          const l = Math.hypot(dx, dz);
          const yaw = Math.atan2(fwd.x, fwd.z);
          const hf = { x: Math.sin(yaw), y: 0, z: Math.cos(yaw) };
          const hr = { x: -Math.cos(yaw), y: 0, z: Math.sin(yaw) };
          v = add(v, add(scale(hf, (dz / l) * CART.dodgeV), scale(hr, (dx / l) * CART.dodgeV)));
          if (v.y < 0) v.y *= 0.3;
          c.flipT = CART.flipTime; c.flipX = dz / l; c.flipZ = dx / l;
          this.events.push({ t: 'flip', id: c.id });
        } else {
          v = addScaled(v, up, CART.doubleJumpV);
          this.events.push({ t: 'jump', id: c.id });
        }
        c.jumps = 2;
      }
    }

    cartFluid(surf, v, grounded);
    if (surf.sub > 0) w = scale(w, 1 / (1 + 1.2 * surf.sub * DT));
    const sp = len(v);
    if (sp > 46) v = scale(v, 46 / sp);
    body.setLinvel(v, true);
    body.setAngvel(w, true);

    // Flip the cart back onto its wheels if it is stuck on its roof or side.
    const gh = course.heightAt(p.x, p.z);
    if (!grounded && up.y < 0.4 && p.y - gh < 2.2 && sp < 5 && course.maskAt(p.x, p.z)) c.upsideT += DT; else c.upsideT = 0;
    if (c.upsideT > 0.8 - HALF) {
      const yaw = Math.atan2(fwd.x, fwd.z);
      body.setTranslation({ x: p.x, y: Math.max(p.y, gh + CART.rideHeight + 0.5), z: p.z }, true);
      body.setRotation(qYaw(yaw), true);
      body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      c.upsideT = 0;
    }

    if (!this.authoritative) return;
    // Remember the last safe spot, and respawn when lost.
    if (grounded && wheels >= 3 && this.tick % 20 === 0 && this.spotFree(p.x, p.z) && sp < 30) {
      c.safe = { x: p.x, y: p.y, z: p.z, yaw: Math.atan2(fwd.x, fwd.z) };
    }
    if (inp.horn && !c.prevHorn && !frozen) this.events.push({ t: 'horn', id: c.id });
    c.prevHorn = !!inp.horn;
    const resetPressed = inp.reset && !c.prevReset;
    c.prevReset = !!inp.reset;
    // Water is not out of bounds: the cart sinks and drives along the bed. Announce the splash going in.
    const wet = surf.sub > 0.3;
    if (wet && !c.wet && sp > 3) this.events.push({ t: 'splash', id: c.id, k: 'cart', v: r3(sp), p: [r3(p.x), r3(waterLevel(course, p.x, p.z) ?? course.waterY), r3(p.z)] });
    if (wet || surf.sub === 0) c.wet = wet;
    if (p.y < course.killY || course.lost?.(p.x, p.y, p.z, 'cart') || (resetPressed && c.resetCd <= 0 && !frozen)) {
      c.resetCd = 2;
      this.respawnCart(c);
    }
  }

  /** Cart-into-ball rams. In turn-based modes this is the whole collision; in chaos it adds punch to the physical contact. */
  detectHits() {
    const R = BALL.radius;
    const H = CART.half;
    for (const pc of this.players.values()) {
      const c = pc.cart;
      if (c.hitCd > 0 || liningUp(c)) continue;
      if (this.turnBased && this.shotPhase(c.id) !== 'aim') continue;
      const cp = c.body.translation(), cq = c.body.rotation();
      for (const pb of this.players.values()) {
        const b = pb.ball;
        if (b.holed) continue;
        if (this.turnBased && pb.id !== c.id) continue;
        const bp = b.body.translation();
        const dW = sub(bp, cp);
        if (dot(dW, dW) > 36) { c.armed = true; continue; }
        const d = qRotate(qConj(cq), dW);
        const cl = { x: clamp(d.x, -H.x, H.x), y: clamp(d.y, -H.y, H.y + 0.7), z: clamp(d.z, -H.z, H.z) };
        const diff = sub(d, cl);
        const dist = len(diff);
        if (dist > R + 0.12) { if (dist > R + 0.6) c.armed = true; continue; }
        // A cart that was already inside its ball when the turn began has to back out before a ram counts.
        if (this.turnBased && !c.armed) continue;
        const nl = dist > 1e-4 ? scale(diff, 1 / dist) : norm(d);
        const nrm = qRotate(cq, nl);
        const point = add(cp, qRotate(cq, cl));
        const vc = c.body.velocityAtPoint(point);
        const vb = b.body.linvel();
        const approach = dot(sub(vc, vb), nrm);
        if (approach < 0.6) continue;
        this.applyHit(c, b, nrm, vc, approach, point);
        break;
      }
    }
  }

  /**
   * Ball-into-ball knocks in turn-based modes. Waiting balls are fixed bodies, so a moving ball would bounce off them
   * like a wall. Just before a moving ball reaches one, wake it up so the physics step pushes it away.
   */
  detectKnocks() {
    const reach = BALL.radius * 2 + 0.15;
    for (const pa of this.players.values()) {
      const a = pa.ball;
      if (a.holed || a.locked) continue;
      const ap = a.body.translation(), av = a.body.linvel();
      const look = reach + len(av) * DT * 1.5;
      for (const pb of this.players.values()) {
        const b = pb.ball;
        if (b === a || b.holed || !b.locked) continue;
        const d = sub(b.body.translation(), ap);
        const dist = len(d);
        if (dist > look) continue;
        // Only when it is heading into the waiting ball, not resting against it or rolling away.
        if (dist > 1e-4 && dot(av, d) / dist < 0.3) continue;
        this.lockBall(b, false);
        b.restT = 0; b.dawdleT = 0;
        this.events.push({ t: 'knock', id: pa.id, ball: pb.id, v: r3(len(av)), p: [r3(ap.x + d.x / 2), r3(ap.y + d.y / 2), r3(ap.z + d.z / 2)] });
      }
    }
  }

  applyHit(c, b, nrm, vc, approach, point) {
    const hv = { x: vc.x, y: 0, z: vc.z };
    const hs = len(hv);
    let dir = hs > 1 ? norm(add(scale(nrm, 0.55), scale(hv, 0.45 / hs))) : nrm;
    const wet = b.sub > 0.3;
    const dv = Math.max(Math.min(BALL.maxSpeed, approach * (this.turnBased ? 1.95 : 0.85)), wet ? WATER.popSpeed : 0);
    // A floating ball pops up and out of the water when it is rammed, so a lake costs strokes but is never a trap.
    // Mini golf holes can set `loft` below 1 to keep shots down on the carpet, so walls and obstacles have to be solved, not flown over.
    const loft = Math.max((0.1 + 0.34 * clamp((dv - 8) / 30, 0, 1)) * (this.course.loft ?? 1), wet ? WATER.popLoft : 0);
    dir = norm({ x: dir.x, y: Math.max(dir.y, -0.2) + loft, z: dir.z });
    if (this.turnBased) {
      this.lockBall(b, false);
      b.body.setLinvel(scale(dir, dv), true);
    } else {
      const vb = b.body.linvel();
      let nv = addScaled(vb, dir, dv);
      const s = len(nv);
      if (s > BALL.maxSpeed) nv = scale(nv, BALL.maxSpeed / s);
      b.body.setLinvel(nv, true);
    }
    const side = cross(UP, dir);
    b.body.setAngvel(scale(side, dv / BALL.radius * 0.6), true);
    b.restT = 0;
    c.hitCd = 0.4;
    const r = this.rules;
    r.strokes[c.id] = (r.strokes[c.id] || 0) + 1;
    if (this.together) { r.pp[c.id] = 'flight'; const pl = this.players.get(c.id); if (pl) { pl.flightT = 0; pl.dawdleT = 0; } }
    else if (this.turnBased) { r.turnPhase = 'flight'; this.flightT = 0; b.dawdleT = 0; }
    this.events.push({ t: 'hit', id: c.id, ball: b.id, v: r3(dv), p: [r3(point.x), r3(point.y), r3(point.z)], n: r.strokes[c.id] });
  }

  preBall(b) {
    if (b.holed || b.locked) return;
    const body = b.body, p = body.translation();
    const c = this.course;
    const onLand = c.maskAt(p.x, p.z);
    b.grounded = onLand && p.y - BALL.radius - c.heightAt(p.x, p.z) < 0.35;
    const drag = b.grounded ? (SURF_INFO[c.surfaceAt(p.x, p.z)] || SURF_INFO[SURF.ROUGH]).ballDrag : 0;
    // `course.roll` below 1 is a fast carpet: balls keep their speed for longer on smooth ground (not in sand
    // or rough) and off the walls.
    const carpet = drag < 1 ? drag * (c.roll ?? 1) : drag;
    const v = { ...body.linvel() };
    let { sub, spin } = ballFluid(this.wx, c, p, v, b.grounded, carpet, this.wind);
    b.sub = sub;
    if (!b.grounded && !sub && !this.wind.s && !this.wx.ball.air) return;
    let pushed = false;
    if ((b.grounded || sub > 0.3) && c.ballPush) {
      // Speed strips (e.g. the run-up to a loop) and currents under a floating ball: push the ball along up to a target
      // speed. The tick lets a push move about (a turning sprinkler) while every side still agrees on it, and the
      // ball's speed lets a push leave slow balls alone, so they can settle (a rolling ship).
      const push = c.ballPush(p.x, p.z, this.tick, p.y, Math.hypot(v.x, v.z));
      if (push) {
        const along = v.x * push.x + v.z * push.z;
        if (along < push.max) { pushed = true; v.x += push.x * push.a * DT; v.z += push.z * push.a * DT; }
      }
    }
    if (b.grounded) {
      // Rolling resistance for the last few metres: see BALL.settleSpeed. Ice keeps most of its slide, and a belt
      // that is dragging the ball along would otherwise fail to get it started.
      const sp = Math.hypot(v.x, v.z);
      if (sp < BALL.settleSpeed && !pushed) {
        const cut = BALL.settleDecel * clamp(drag / 0.4, 0.25, 1) * (1 - sp / BALL.settleSpeed) * DT;
        const k = sp > cut ? (sp - cut) / sp : 0;
        v.x *= k; v.z *= k; spin *= k;
      }
    }
    body.setLinvel(v, false);
    // On a fast carpet the spin always matches the roll, so a ball keeps its pace off the cushions, like a snooker ball.
    if (c.roll && b.grounded) body.setAngvel({ x: v.z / BALL.radius, y: body.angvel().y, z: -v.x / BALL.radius }, false);
    else if (spin !== 1) { const w = body.angvel(); body.setAngvel({ x: w.x * spin, y: w.y * spin, z: w.z * spin }, false); }
  }

  postBall(b) {
    if (b.holed || b.locked) return;
    const body = b.body;
    const v = body.linvel();
    const s = len(v);
    if (s > BALL.maxSpeed) body.setLinvel(scale(v, BALL.maxSpeed / s), true);
    // A ball bobbing in a lake counts as stopped once it is still, the same as one on the ground.
    if ((b.grounded || b.sub > 0.3) && s < BALL.restSpeed) b.restT += DT; else b.restT = 0;
    if (b.restT > BALL.restTime - HALF) { body.setLinvel({ x: 0, y: 0, z: 0 }, false); body.setAngvel({ x: 0, y: 0, z: 0 }, false); }
    if (this.authoritative && b.grounded && this.tick % 15 === 0) {
      const p = body.translation();
      if (!this.course.inWater(p.x, p.z) && this.course.maskAt(p.x, p.z) && !this.course.outOfPlay?.(p.x, p.z)) b.safe = { x: p.x, y: p.y, z: p.z };
    }
  }

  // ---------------------------------------------------------------- rules (authoritative only)

  stepRules() {
    const r = this.rules, c = this.course;
    if (r.phase === 'countdown') {
      r.clock -= DT;
      if (r.clock <= 0) {
        r.phase = 'play'; r.clock = 0;
        this.events.push({ t: 'go' });
        if (this.together) for (const pl of this.sorted()) this.startShot(pl);
        else if (this.turnBased) { r.turnPhase = 'wait'; this.waitT = 0; this.nextTurn(true); }
      }
      return;
    }
    if (r.phase !== 'play') return;
    r.time += DT;

    for (const pl of this.sorted()) {
      const b = pl.ball;
      if (b.holed || b.locked) continue;
      const p = b.body.translation();
      const sp = len(b.body.linvel());
      // In the cup?
      if (Math.hypot(p.x - c.hole.x, p.z - c.hole.z) < BALL.cupRadius && sp < BALL.cupMaxSpeed && p.y - BALL.radius < c.hole.y + 0.9) {
        b.holed = true;
        b.body.setEnabled(false);
        r.done[pl.id] = 1;
        this.events.push({ t: 'holed', id: pl.id, n: r.strokes[pl.id] || 0 });
        if (!this.turnBased) { r.winner = pl.id; this.finish(); return; }
        if (this.together) { delete r.pp[pl.id]; this.checkAllDone(); if (r.phase !== 'play') return; }
        // In classic, the flight check below ends the turn once any balls the shot knocked have stopped too.
        continue;
      }
      // Into the water? No penalty: it sinks, slows down and is played from where it stops.
      const wet = (b.sub || 0) > 0.3;
      if (wet && !b.wet) this.events.push({ t: 'splash', id: pl.id, k: 'ball', v: r3(sp), p: [r3(p.x), r3(waterLevel(c, p.x, p.z) ?? c.waterY), r3(p.z)] });
      if (wet || !b.sub) b.wet = wet;
      // Out of bounds?
      // Fell off the course, or came down outside the walls of a hole that keeps play inside them (`course.outOfPlay`).
      // `course.lost(x, y, z, 'ball' | 'cart')` marks a hazard at any height, such as the lava in a crater.
      if (p.y < c.killY || (!b.pad && c.lost?.(p.x, p.y, p.z, 'ball')) || (c.outOfPlay?.(p.x, p.z) && (b.grounded || sp < 0.5))) {
        this.events.push({ t: 'oob', id: pl.id, water: 0, p: [r3(p.x), r3(p.y), r3(p.z)] });
        if (this.turnBased) {
          // Only the shooter pays a stroke. A ball knocked off the course by someone else just goes back where it was.
          if (this.together || r.turn === pl.id) r.strokes[pl.id] = (r.strokes[pl.id] || 0) + 1;
          b.body.setTranslation(b.lastRest, true);
          this.lockBall(b, true);
          if (this.together) this.endShot(pl);
        } else {
          b.body.setTranslation({ x: b.safe.x, y: b.safe.y + 0.5, z: b.safe.z }, true);
          b.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
          b.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
        }
      }
    }

    if (!this.turnBased) {
      if (r.time > RULES.chaosTimeLimit) this.finish();
      return;
    }

    if (this.together) { this.stepTogether(); return; }

    if (r.turnPhase === 'wait') {
      this.waitT -= DT;
      if (this.waitT <= 0) this.nextTurn(false);
    } else if (r.turnPhase === 'aim') {
      if (this.mode !== 'solo') {
        r.turnClock -= DT;
        if (r.turnClock <= 0) {
          r.strokes[r.turn] = (r.strokes[r.turn] || 0) + 1;
          this.events.push({ t: 'timeout', id: r.turn });
          this.endTurn();
        }
      }
    } else if (r.turnPhase === 'flight') {
      this.flightT += DT;
      const pl = this.players.get(r.turn);
      if (!pl) { this.endTurn(); return; }
      // Every moving ball has to stop: the shot itself, and any ball it knocked (or that one knocked on).
      // A ball that stops is locked where it lies, and the turn ends once the shooter's ball and all knocked balls are still.
      for (const q of this.sorted()) {
        const b = q.ball;
        if (b.holed || b.locked) continue;
        // Rolling back and forth in a hollow, or trickling down a long slope, also counts as stopped after a moment.
        const slow = (b.grounded || b.sub > 0.3) && len(b.body.linvel()) < BALL.dawdleSpeed;
        b.dawdleT = slow ? (b.dawdleT || 0) + DT : 0;
        if (b.restT > BALL.restTime + 0.1 - HALF || b.dawdleT > BALL.dawdleTime || this.flightT > RULES.flightTimeout) {
          const p = b.body.translation();
          b.lastRest = { x: p.x, y: p.y, z: p.z };
          this.lockBall(b, true);
          this.events.push({ t: 'rest', id: q.id, d: r3(this.distToHole(b)), knocked: q.id !== pl.id ? 1 : 0 });
        }
      }
      if (r.phase === 'play' && r.turnPhase === 'flight' && this.sorted().every((q) => q.ball.holed || q.ball.locked)) this.endTurn();
    }
  }

  /** Together mode: every player runs their own aim, flight, wait loop at the same time. */
  stepTogether() {
    const r = this.rules;
    for (const pl of this.sorted()) {
      if (r.done[pl.id]) continue;
      const ph = r.pp[pl.id];
      if (ph === 'wait') {
        pl.waitT -= DT;
        if (pl.waitT <= 0) this.startShot(pl);
      } else if (ph === 'aim') {
        r.pc[pl.id] -= DT;
        if (r.pc[pl.id] <= 0) {
          r.strokes[pl.id] = (r.strokes[pl.id] || 0) + 1;
          this.events.push({ t: 'timeout', id: pl.id });
          this.endShot(pl);
        }
      } else if (ph === 'flight') {
        pl.flightT += DT;
        const b = pl.ball;
        const slow = (b.grounded || b.sub > 0.3) && len(b.body.linvel()) < BALL.dawdleSpeed;
        pl.dawdleT = slow ? pl.dawdleT + DT : 0;
        if (!b.holed && !b.locked && (b.restT > BALL.restTime + 0.1 - HALF || pl.dawdleT > BALL.dawdleTime || pl.flightT > RULES.flightTimeout)) {
          const p = b.body.translation();
          b.lastRest = { x: p.x, y: p.y, z: p.z };
          this.lockBall(b, true);
          this.events.push({ t: 'rest', id: pl.id, d: r3(this.distToHole(b)) });
          this.endShot(pl);
        }
      }
      if (r.phase !== 'play') return;
    }
  }

  startShot(pl) {
    const r = this.rules;
    if (r.done[pl.id]) return;
    r.pp[pl.id] = 'aim';
    r.pc[pl.id] = RULES.shotClock;
    pl.cart.armed = false;
    this.events.push({ t: 'turn', id: pl.id });
  }

  endShot(pl) {
    const r = this.rules;
    this.pickupIfMaxed(pl.id);
    if (r.done[pl.id]) { delete r.pp[pl.id]; this.checkAllDone(); return; }
    r.pp[pl.id] = 'wait';
    pl.waitT = RULES.soloBetweenShots;
  }

  checkAllDone() {
    if (this.rules.phase !== 'play') return;
    if (![...this.players.values()].some((p) => !this.rules.done[p.id])) this.finish();
  }

  pickupIfMaxed(id) {
    const r = this.rules;
    if (id !== null && !r.done[id] && (r.strokes[id] || 0) >= RULES.maxStrokes && this.players.has(id)) {
      r.done[id] = 2; // picked up at the stroke limit
      const b = this.players.get(id).ball;
      b.holed = true; b.body.setEnabled(false);
      this.events.push({ t: 'pickup', id });
    }
  }

  endTurn() {
    const r = this.rules;
    this.pickupIfMaxed(r.turn);
    r.turnPhase = 'wait';
    this.waitT = this.mode === 'solo' ? RULES.soloBetweenShots : RULES.betweenTurns;
  }

  nextTurn(first) {
    const r = this.rules;
    const live = this.sorted().filter((p) => !r.done[p.id]);
    if (!live.length) { this.finish(); return; }
    let next;
    if (first) next = live[0];
    else {
      // Farthest from the hole plays next. Ties go to whoever has played fewer strokes.
      next = live.reduce((a, b) => {
        const da = this.distToHole(a.ball), db = this.distToHole(b.ball);
        if (Math.abs(da - db) < 0.5) return (r.strokes[a.id] || 0) <= (r.strokes[b.id] || 0) ? a : b;
        return da > db ? a : b;
      });
    }
    r.turn = next.id;
    r.turnPhase = 'aim';
    r.turnClock = RULES.shotClock;
    // The cart stays wherever its driver left it. It only has to be clear of the ball before it can ram it.
    next.cart.armed = false;
    this.events.push({ t: 'turn', id: next.id });
  }

  finish() {
    const r = this.rules;
    if (r.phase === 'done') return;
    r.phase = 'done';
    r.turn = null;
    this.events.push({ t: 'holeDone', winner: r.winner });
  }

  // ---------------------------------------------------------------- snapshots

  serialize() {
    const c = [], b = [];
    for (const p of this.sorted()) {
      const k = p.cart, t = k.body.translation(), q = k.body.rotation(), v = k.body.linvel(), w = k.body.angvel();
      const i = k.input;
      const flags = (k.grounded ? 1 : 0) | (k.prevJump ? 2 : 0) | (k.boosting ? 4 : 0) | (i.jump ? 8 : 0) | (i.boost ? 16 : 0) | (i.brake ? 32 : 0) | (k.armed ? 64 : 0) | (k.prevLine ? 128 : 0);
      c.push([p.id, r3(t.x), r3(t.y), r3(t.z), r4(q.x), r4(q.y), r4(q.z), r4(q.w), r3(v.x), r3(v.y), r3(v.z), r3(w.x), r3(w.y), r3(w.z),
        r3(k.boost), flags, k.jumps, r3(k.jumpTimer), r3(k.flipT), r3(k.flipX), r3(k.flipZ), r3(k.hitCd), r3(k.airTime), r3(k.upsideT),
        r3(i.throttle), r3(i.steer), r3(i.pitch), r3(i.roll), ...(k.line ? [k.line] : [])]);
      const bl = p.ball, bt = bl.body.translation(), bq = bl.body.rotation(), bv = bl.body.linvel(), bw = bl.body.angvel();
      b.push([p.id, r3(bt.x), r3(bt.y), r3(bt.z), r4(bq.x), r4(bq.y), r4(bq.z), r4(bq.w), r3(bv.x), r3(bv.y), r3(bv.z), r3(bw.x), r3(bw.y), r3(bw.z),
        (bl.locked ? 1 : 0) | (bl.holed ? 2 : 0), r3(bl.restT)]);
    }
    const r = this.rules;
    return { k: this.tick, c, b, r: { ph: r.phase, ck: r3(r.clock), tn: r.turn, tp: r.turnPhase, tc: Math.round(r.turnClock * 10) / 10, tm: Math.round(r.time), st: r.strokes, dn: r.done, w: r.winner, ...(this.together ? { pp: r.pp, pc: Object.fromEntries(Object.entries(r.pc).map(([k, v]) => [k, Math.round(v * 10) / 10])) } : {}) } };
  }

  applyState(s) {
    this.tick = s.k;
    for (const { m, body } of this.movers) {
      body.setRotation(qFromAxisAngle(m.axis || NO_AXIS, moverAngle(m, this.tick)), false);
      if (m.slide) body.setTranslation(moverPos(m, this.tick), false);
    }
    for (const a of s.c) {
      const p = this.players.get(a[0]);
      if (!p) continue;
      const k = p.cart;
      k.body.setTranslation({ x: a[1], y: a[2], z: a[3] }, true);
      k.body.setRotation({ x: a[4], y: a[5], z: a[6], w: a[7] }, true);
      k.body.setLinvel({ x: a[8], y: a[9], z: a[10] }, true);
      k.body.setAngvel({ x: a[11], y: a[12], z: a[13] }, true);
      k.boost = a[14];
      const f = a[15];
      k.grounded = !!(f & 1); k.prevJump = !!(f & 2); k.boosting = !!(f & 4); k.armed = !!(f & 64); k.prevLine = !!(f & 128); k.line = a[28] ? [...a[28]] : null;
      k.jumps = a[16]; k.jumpTimer = a[17]; k.flipT = a[18]; k.flipX = a[19]; k.flipZ = a[20]; k.hitCd = a[21]; k.airTime = a[22]; k.upsideT = a[23];
      k.netInput = { throttle: a[24], steer: a[25], pitch: a[26], roll: a[27], jump: !!(f & 8), boost: !!(f & 16), brake: !!(f & 32), reset: false };
    }
    for (const a of s.b) {
      const p = this.players.get(a[0]);
      if (!p) continue;
      const bl = p.ball;
      const holed = !!(a[14] & 2);
      if (holed !== bl.holed) { bl.holed = holed; bl.body.setEnabled(!holed); }
      this.lockBall(bl, !!(a[14] & 1));
      bl.body.setTranslation({ x: a[1], y: a[2], z: a[3] }, true);
      bl.body.setRotation({ x: a[4], y: a[5], z: a[6], w: a[7] }, true);
      if (!bl.locked) {
        bl.body.setLinvel({ x: a[8], y: a[9], z: a[10] }, true);
        bl.body.setAngvel({ x: a[11], y: a[12], z: a[13] }, true);
      }
      bl.restT = a[15];
    }
    const r = this.rules, n = s.r;
    r.phase = n.ph; r.clock = n.ck; r.turn = n.tn; r.turnPhase = n.tp; r.turnClock = n.tc; r.time = n.tm; r.strokes = { ...n.st }; r.done = { ...n.dn }; r.winner = n.w;
    if (n.pp) { r.pp = { ...n.pp }; r.pc = { ...n.pc }; }
  }
}
