// Draws a session: entity interpolation, camera, effects and HUD updates. Also runs the menu backdrop.
import * as THREE from 'three';
import { courseById, COURSES } from '../../shared/courses/index.js';
import { BALL, CART, PLAYER_COLORS, RULES } from '../../shared/constants.js';
import { planLineUp, alreadyThere, liningUp, lineUpHeld } from '../../shared/lineup.js';
import { aimPoint } from '../../shared/math.js';
import { CourseView } from './world.js';
import { CartView, BallView, nameTag } from './entities.js';
import { Particles } from './fx.js';
import { WeatherView } from './weather.js';
import { sound } from '../optional.js';

const V = () => new THREE.Vector3();
const tmpV = V(), tmpV2 = V(), tmpQ = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);
const CALM = Object.freeze({ x: 0, z: 0, s: 0 });

export function scoreName(strokes, par) {
  if (strokes === 1) return 'Hole in one!';
  const d = strokes - par;
  if (d <= -3) return 'Albatross!';
  if (d === -2) return 'Eagle!';
  if (d === -1) return 'Birdie!';
  if (d === 0) return 'Par';
  if (d === 1) return 'Bogey';
  if (d === 2) return 'Double bogey';
  return `+${d}`;
}

// Why the line-up button did nothing.
const LINE_UP_NO = {
  room: 'No room to line up here',
  far: 'Drive closer to your ball to line up',
  cart: 'Get your wheels on the ground to line up',
  shot: 'You can line up when it is your shot',
};

class Track {
  constructor() { this.prevP = V(); this.currP = V(); this.prevQ = new THREE.Quaternion(); this.currQ = new THREE.Quaternion(); this.err = V(); this.fresh = true; }
  read(body, corrected) {
    const t = body.translation(), r = body.rotation();
    if (corrected && !this.fresh) {
      tmpV.set(t.x, t.y, t.z);
      const d = tmpV2.copy(tmpV).sub(this.currP);
      if (d.lengthSq() > 25) { this.err.set(0, 0, 0); this.prevP.copy(tmpV); this.prevQ.set(r.x, r.y, r.z, r.w); }
      else { this.err.sub(d); this.prevP.add(d); }
      this.currP.copy(tmpV); this.currQ.set(r.x, r.y, r.z, r.w);
      return;
    }
    this.prevP.copy(this.currP); this.prevQ.copy(this.currQ);
    this.currP.set(t.x, t.y, t.z); this.currQ.set(r.x, r.y, r.z, r.w);
    if (this.fresh || this.prevP.distanceToSquared(this.currP) > 36) { this.prevP.copy(this.currP); this.prevQ.copy(this.currQ); this.err.set(0, 0, 0); this.fresh = false; }
  }
  pose(alpha, dt, outP, outQ) {
    this.err.multiplyScalar(Math.exp(-12 * dt));
    outP.lerpVectors(this.prevP, this.currP, alpha).add(this.err);
    outQ.slerpQuaternions(this.prevQ, this.currQ, alpha);
  }
}

export class GameView {
  constructor(canvas, input, hud) {
    this.input = input;
    this.hud = hud;
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }));
    r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.3, 2400);
    this.camLook = V();
    this.camYaw = 0;
    this.orbit = 0; // right stick swing around the cart, radians; eases back to 0 when released
    this.backT = 0; // 0..1 blend towards looking behind the cart
    this.ballCam = false;
    this.watchBall = true; // during my ball's flight: follow the ball (true) or stay with the cart
    this.shotState = 'none';
    this.session = null;
    this.world = null;
    this.ents = new Map();
    this.shake = 0;
    this.time = 0;
    this.lastCount = 0;
    this.backdropT = 0;
    window.addEventListener('resize', () => this.resize());
    this.resize();
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.fx) this.fx.setViewport(h);
    if (this.weather) this.weather.setViewport(h);
  }

  loadCourse(course, wx = null, night = false) {
    this.clearEnts();
    this.night = night;
    if (this.weather) this.weather.dispose();
    if (this.world) this.world.dispose();
    this.world = new CourseView(course, this.renderer, night);
    this.fx = new Particles(this.world.scene);
    this.fx.setViewport(window.innerHeight);
    this.weather = new WeatherView(this.world, wx, this.fx);
    this.weather.setViewport(window.innerHeight);
    const arrow = new THREE.Shape();
    arrow.moveTo(-0.9, 0); arrow.lineTo(0, 1.1); arrow.lineTo(0.9, 0); arrow.lineTo(0.9, 0.7); arrow.lineTo(0, 1.8); arrow.lineTo(-0.9, 0.7); arrow.closePath();
    const ag = new THREE.ShapeGeometry(arrow); ag.rotateX(Math.PI / 2);
    this.aim = new THREE.Group();
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(ag, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 - i * 0.15, depthWrite: false, side: THREE.DoubleSide })); m.position.z = 3.2 + i * 2.6; this.aim.add(m); }
    this.aim.visible = false;
    this.world.scene.add(this.aim);
    this.snapCam = true;
  }

  setSession(session) {
    this.session = session;
    this.clearEnts();
    if (!session) return;
    session.on('hole', (m) => this.onHole(m));
    session.on('tick', () => this.capture(false));
    session.on('corrected', () => this.capture(true));
    session.on('event', (e) => this.onEvent(e));
  }

  showBackdrop(index = 0) {
    this.session = null;
    this.loadCourse(COURSES[index]);
    this.backdrop = true;
    sound.stopEngine('local'); sound.boost(false, 'local'); sound.ballRoll(0, { id: 'local' }); sound.stopLoops();
  }

  onHole(m) {
    this.backdrop = false;
    const course = courseById(m.course);
    this.loadCourse(course, m.wx, !!m.night);
    this.lastCount = 0;
    const wx = this.weather.wx;
    this.hud.setHole({ index: m.i, total: m.n, course, mode: m.mode, wx });
    if (wx.id !== 'clear') this.hud.toast(`${wx.name}: ${wx.blurb}`, 'small long');
    sound.music(course.music);
  }

  clearEnts() {
    for (const e of this.ents.values()) { e.cartView.dispose(); e.ballView.dispose(); e.tag.removeFromParent(); }
    this.ents.clear();
  }

  syncEnts() {
    const s = this.session, g = s.game, scene = this.world.scene;
    for (const [id, e] of this.ents) if (!g.players.has(id)) { e.cartView.dispose(); e.ballView.dispose(); e.tag.removeFromParent(); this.ents.delete(id); }
    for (const p of g.players.values()) {
      if (this.ents.has(p.id)) continue;
      const info = s.players.find((x) => x.id === p.id) || { name: '?', cart: {}, slot: p.slot };
      const color = PLAYER_COLORS[p.slot % 4];
      const e = { id: p.id, info, color, cart: new Track(), ball: new Track(), cartView: new CartView(info.cart, this.night), ballView: new BallView(color, this.night), tag: nameTag(info.name, color), sink: 0, holedShown: false };
      scene.add(e.cartView.root, e.ballView.root, e.ballView.marker, e.ballView.status, e.tag);
      if (e.cartView.trail) scene.add(e.cartView.trail.object3D);
      e.cart.read(p.cart.body, false); e.ball.read(p.ball.body, false);
      this.ents.set(p.id, e);
    }
  }

  capture(corrected) {
    const g = this.session && this.session.game;
    if (!g || this.backdrop) return;
    for (const p of g.players.values()) {
      const e = this.ents.get(p.id);
      if (!e) continue;
      e.cart.read(p.cart.body, corrected);
      if (!p.ball.holed) e.ball.read(p.ball.body, corrected);
    }
  }

  nameOf(id) { const p = this.session.players.find((x) => x.id === id); return p ? p.name : 'Someone'; }

  onEvent(e) {
    const s = this.session, g = s && s.game;
    if (!g || !this.world || this.backdrop) return;
    const mine = e.id === s.myId;
    const turnBased = g.turnBased;
    switch (e.t) {
      case 'hit': {
        if (!e.quiet) {
          const p = { x: e.p[0], y: e.p[1], z: e.p[2] };
          this.fx.hit(p, e.v);
          sound.play('hit', { intensity: Math.min(1, e.v / 55) });
          if (mine) this.shake = Math.min(0.7, e.v / 70);
        }
        if (mine && turnBased && !e.predicted) this.hud.toast(e.v > 50 ? 'Fore!' : `Stroke ${e.n}`, 'small');
        break;
      }
      case 'holed': {
        const h = g.course.hole;
        this.fx.confetti({ x: h.x, y: h.y + 1, z: h.z });
        sound.play('hole'); sound.play('cheer');
        const ent = this.ents.get(e.id);
        if (ent) ent.sink = 0.001;
        if (turnBased) this.hud.toast(`${mine ? 'You' : this.nameOf(e.id)} holed out in ${e.n}. ${scoreName(e.n, g.course.par)}`, 'big');
        else this.hud.toast(mine ? 'You win the hole!' : `${this.nameOf(e.id)} wins the hole!`, 'big');
        break;
      }
      case 'splash': {
        const p = { x: e.p[0], y: e.p[1], z: e.p[2] };
        this.weather.splash(p, e.v);
        sound.play('splash', { intensity: Math.min(1, 0.35 + e.v / 40) });
        if (mine && e.k === 'ball') this.hud.toast(turnBased ? 'In the water! No penalty: ram it back out' : 'In the water!', 'warn');
        break;
      }
      case 'oob': {
        const p = { x: e.p[0], y: e.water ? g.course.waterY : e.p[1], z: e.p[2] };
        if (e.water) { this.fx.splash(p); sound.play('splash'); } else sound.play('oob');
        if (mine) this.hud.toast(turnBased ? (e.water ? 'In the water! +1 stroke' : 'Out of bounds! +1 stroke') : 'Ball reset', 'warn');
        break;
      }
      case 'turn':
        // Together: every ball comes back to life on its own; the ready cue and the shot pill say so.
        if (g.together) break;
        if (mine) { if (g.mode !== 'solo') this.hud.toast('Your turn! Drive to your ball', 'big'); }
        else this.hud.toast(`${this.nameOf(e.id)}'s turn`, 'small');
        break;
      case 'knock': {
        sound.play('hit', { intensity: Math.min(0.6, 0.15 + e.v / 80) });
        this.fx.hit({ x: e.p[0], y: e.p[1], z: e.p[2] }, e.v * 0.5);
        if (e.ball === s.myId) this.hud.toast(`${this.nameOf(e.id)} knocked your ball!`, 'warn');
        else if (mine) this.hud.toast(`You knocked ${this.nameOf(e.ball)}'s ball!`, 'small');
        break;
      }
      case 'rest': if (mine) this.hud.toast(e.knocked ? `Your ball stopped ${Math.round(e.d)} m from the hole` : `${Math.round(e.d)} m to the hole`, 'small'); break;
      case 'timeout': this.hud.toast(mine ? 'Out of time! +1 stroke' : `${this.nameOf(e.id)} ran out of time`, 'warn'); break;
      case 'pickup': this.hud.toast(mine ? 'Stroke limit reached. Picked up.' : `${this.nameOf(e.id)} picked up`, 'warn'); break;
      case 'go': sound.play('countdown', { intensity: 1, final: true }); this.hud.countdown('GO!'); break;
      case 'jump': if (mine) sound.play('jump'); break;
      case 'flip': if (mine) sound.play('flip'); break;
      case 'lineup':
        if (!mine) break;
        if (e.ok) sound.play('confirm');
        else {
          sound.play('error');
          this.hud.toast(LINE_UP_NO[e.why] || LINE_UP_NO.room, 'small');
        }
        break;
      case 'land': {
        const ent = this.ents.get(e.id);
        if (ent) this.fx.dust({ x: ent.cart.currP.x, y: ent.cart.currP.y - 0.5, z: ent.cart.currP.z }, this.world.theme.snow ? '#ffffff' : '#d9d2b8');
        if (mine) sound.play('land', { intensity: Math.min(1, e.v) });
        break;
      }
      case 'pad': {
        // A jump pad launch (Neon Nebula).
        const p = { x: e.p[0], y: e.p[1], z: e.p[2] };
        this.fx.dust(p, e.k === 'ball' ? '#ff3df2' : '#29f3ff');
        sound.play('boost', { intensity: mine ? 1 : 0.6 });
        break;
      }
      case 'portal': {
        // Through a teleporter: a flash where it went in and where it came out.
        const col = e.k === 'ball' ? '#9dff3a' : '#29f3ff';
        this.fx.dust({ x: e.p[0], y: e.p[1], z: e.p[2] }, col);
        this.fx.dust({ x: e.q[0], y: e.q[1], z: e.q[2] }, col);
        sound.play('flip', { intensity: mine ? 1 : 0.5 });
        break;
      }
      case 'bump': {
        // A kicker (pinball bumper, slingshot) threw a ball.
        this.fx.dust({ x: e.p[0], y: e.p[1], z: e.p[2] }, '#ffe45c');
        this.world.decor?.onBump?.(e.i);
        sound.play('bump', { intensity: mine ? 1 : 0.6 });
        break;
      }
      case 'horn': { const ent = this.ents.get(e.id); sound.horn((ent && ent.info.cart && ent.info.cart.horn) || 'beep'); break; }
      default: break;
    }
  }

  frame(dt) {
    this.time += dt;
    if (!this.world) return;
    if (this.backdrop || !this.session || !this.session.game) this.frameBackdrop(dt);
    else this.frameGame(dt);
    this.fx.update(dt);
    const live = !this.backdrop && this.session && this.session.game;
    this.world.update(dt, this.camLook, this.camera, live ? live.tick : undefined);
    this.weather.update(dt, this.camera, this.camLook, live ? live.wind : CALM);
    this.renderer.render(this.world.scene, this.camera);
  }

  frameBackdrop(dt) {
    const c = this.world.course;
    this.backdropT += dt * 0.07;
    const cx = (c.tee.x + c.hole.x) / 2, cz = (c.tee.z + c.hole.z) / 2;
    const a = this.backdropT, r = 90;
    const t = 0.5 + Math.sin(a * 0.7) * 0.4;
    const fx = c.tee.x + (c.hole.x - c.tee.x) * t, fz = c.tee.z + (c.hole.z - c.tee.z) * t;
    this.camLook.set(fx, c.heightAt(fx, fz) + 4, fz);
    this.camera.position.set(cx + Math.cos(a) * r, 48 + Math.sin(a * 1.3) * 8 + (c.islands ? 20 : 0), cz + Math.sin(a) * r * 1.6);
    this.camera.lookAt(this.camLook);
  }

  frameGame(dt) {
    const s = this.session, g = s.game, input = this.input;
    this.syncEnts();
    const me = this.ents.get(s.myId);
    const mine = g.players.get(s.myId);
    const alpha = s.alpha;
    const rules = g.rules;
    const myPhase = g.shotPhase(s.myId);
    const playing = rules.phase === 'play';
    // My ball is in the air or rolling after my hit. The camera follows it by default; the cam button flips
    // between the ball and the cart at any time, in flight or not.
    const flight = !!(myPhase === 'flight' && playing && mine && !mine.ball.holed);
    // Driving while the camera follows the ball glides it back to the cart. The hit itself is a ram, so the
    // controls held through it don't count: the player has to let go first, then any new input brings the cart
    // back. If they pick the ball again with the cam button, that choice sticks for the rest of the flight.
    const driving = input.driving();
    if (flight && !this.inFlight) { this.watchBall = true; this.ballPicked = false; this.driveArmed = !driving; }
    this.inFlight = flight;
    if (flight && !driving) this.driveArmed = true;
    if (flight && this.watchBall && !this.ballPicked && this.driveArmed && driving) this.watchBall = false;
    if (input.take('cam')) {
      if (flight) {
        this.watchBall = !this.watchBall;
        if (this.watchBall) this.ballPicked = true;
        this.hud.toast(this.watchBall ? 'Following the ball' : 'Back to the cart', 'small');
      }
      else { this.ballCam = !this.ballCam; this.hud.toast(this.ballCam ? 'Ball cam on' : 'Ball cam off', 'small'); }
    }

    for (const e of this.ents.values()) {
      const p = g.players.get(e.id);
      if (!p) continue;
      const cv = e.cartView;
      e.cart.pose(alpha, dt, cv.root.position, tmpQ);
      cv.root.quaternion.slerp(tmpQ, 1 - Math.exp(-28 * dt));
      const v = p.cart.body.linvel();
      cv.velocity.set(v.x, v.y, v.z);
      const fwd = tmpV.set(0, 0, 1).applyQuaternion(cv.root.quaternion);
      const speed = cv.velocity.dot(fwd);
      const inp = e.id === s.myId ? p.cart.input : p.cart.netInput || p.cart.input;
      cv.steerVis = (cv.steerVis || 0) + ((inp.steer || 0) - (cv.steerVis || 0)) * Math.min(1, dt * 12);
      cv.update(dt, speed, cv.steerVis, p.cart.boosting);
      const depth = this.weather.cartDepth(cv.root.position);
      if (depth > 0.3) this.weather.bubbles(cv.root.position, dt, 0.3 + Math.abs(speed) / 9 + (p.cart.boosting ? 1.6 : 0));
      if (p.cart.boosting && !cv.trail) {
        const back = tmpV2.copy(cv.root.position).addScaledVector(fwd, -1.3);
        for (let i = 0; i < 2; i++) this.fx.emit(back.x + (Math.random() - 0.5) * 0.5, back.y - 0.1 + Math.random() * 0.3, back.z + (Math.random() - 0.5) * 0.5,
          v.x * 0.3 - fwd.x * 6, 1 + Math.random() * 2, v.z * 0.3 - fwd.z * 6, ['#ffe45c', '#ff9f1c', '#ff5a4f'][Math.floor(Math.random() * 3)], 0.55, 0.35, 2, 1);
      }
      // ball
      const bv = e.ballView;
      if (p.ball.holed) {
        if (e.sink === 0) e.sink = 0.001;
        e.sink += dt;
        const k = Math.max(0, 1 - e.sink / 0.7);
        bv.root.visible = k > 0;
        bv.root.scale.setScalar(0.25 + 0.75 * k);
        bv.root.position.lerp(tmpV.set(g.course.hole.x, g.course.hole.y - BALL.radius * 0.6, g.course.hole.z), Math.min(1, dt * 8));
        bv.marker.visible = false;
      } else {
        e.sink = 0;
        bv.root.visible = true; bv.root.scale.setScalar(1);
        e.ball.pose(alpha, dt, bv.root.position, tmpQ);
        bv.root.quaternion.slerp(tmpQ, 1 - Math.exp(-28 * dt));
        bv.marker.visible = true;
        bv.marker.position.copy(bv.root.position); bv.marker.position.y += BALL.radius + 1.6 + Math.sin(this.time * 4) * 0.25;
        bv.marker.rotation.y = this.time * 2;
        const active = g.shotPhase(e.id) !== 'off';
        bv.marker.scale.setScalar(e.id === s.myId ? 1.3 : active ? 0.9 : 0.6);
      }
      // Shot status ring, halo and beam. Chaos has no turns, so every ball is always live and gets none.
      let state = 'none';
      if (g.turnBased && playing && !p.ball.holed) {
        const ph = g.shotPhase(e.id);
        if (!g.together && rules.turnPhase === 'flight' && !p.ball.locked) state = 'moving'; // the shot, or a ball it knocked
        else if (ph === 'off' || ph === 'wait') state = 'locked';
        else if (ph === 'flight') state = 'moving';
        else state = p.cart.armed ? 'ready' : 'blocked';
      }
      if (state !== 'none' && state !== 'moving') {
        const c = g.course, bp = bv.root.position;
        tmpV2.set(c.heightAt(bp.x - 1, bp.z) - c.heightAt(bp.x + 1, bp.z), 2, c.heightAt(bp.x, bp.z - 1) - c.heightAt(bp.x, bp.z + 1)).normalize();
        if (!c.maskAt(bp.x, bp.z) || tmpV2.y < 0.6) tmpV2.set(0, 1, 0);
      }
      bv.setState(state, e.id === s.myId, dt, this.time, bv.root.position, tmpV2);
      if (e.id === s.myId) this.setShotState(state, g, rules, flight, p.cart, dt);
      e.tag.visible = e.id !== s.myId;
      e.tag.position.copy(cv.root.position); e.tag.position.y += 2.6;
    }

    // Aim chevrons: on my turn, point from my ball to the hole.
    this.aim.visible = !!(myPhase === 'aim' && playing && me && mine && !mine.ball.holed);
    if (this.aim.visible) {
      const bp = me.ballView.root.position;
      this.aim.position.set(bp.x, bp.y - BALL.radius + 0.25, bp.z);
      const ap = aimPoint(g.course, bp.x, bp.z);
      this.aim.rotation.y = Math.atan2(ap.x - bp.x, ap.z - bp.z);
      this.aim.children.forEach((m, i) => { m.position.y = Math.sin(this.time * 5 - i * 0.8) * 0.12; });
    }

    if (me && mine) this.updateCamera(dt, me, mine, g, flight && this.watchBall);

    // Countdown beeps.
    if (rules.phase === 'countdown') {
      const n = Math.ceil(rules.clock);
      if (n !== this.lastCount && n > 0) { this.lastCount = n; this.hud.countdown(String(n)); sound.play('countdown', { intensity: 0.6 }); }
    }

    // Audio beds.
    if (mine) {
      const v = mine.cart.body.linvel(), sp = Math.hypot(v.x, v.y, v.z);
      sound.engine(Math.min(1, sp / CART.boostSpeed), { throttle: Math.abs(mine.cart.input.throttle || 0), boosting: mine.cart.boosting, airborne: !mine.cart.grounded, id: 'local' });
      sound.boost(mine.cart.boosting, 'local');
      const bvl = mine.ball.body.linvel();
      sound.ballRoll(mine.ball.holed || !mine.ball.grounded ? 0 : Math.min(1, Math.hypot(bvl.x, bvl.z) / 30), { id: 'local' });
    }

    // HUD.
    if (g.wind.s > 0) {
      // The wind arrow is drawn relative to where the camera is looking: up the screen is straight ahead.
      const cd = tmpV.copy(this.camLook).sub(this.camera.position);
      this.hud.setWind(Math.atan2(cd.x, cd.z) - Math.atan2(g.wind.x, g.wind.z), g.wind.s);
    }
    if (mine) {
      const v = mine.cart.body.linvel();
      const bp = mine.ball.body.translation();
      this.hud.update({
        boost: mine.cart.boost, speed: Math.hypot(v.x, v.y, v.z),
        dist: mine.ball.holed ? null : Math.hypot(bp.x - g.course.hole.x, bp.z - g.course.hole.z),
        rules, myId: s.myId, players: s.players, card: s.card, mode: g.mode, par: g.course.par,
        showScores: input.scoreboard, time: Math.max(0, RULES.chaosTimeLimit - rules.time),
      });
    }
  }

  /** The HUD prompt and sound cue for my own ball: can I hit it yet? */
  setShotState(state, g, rules, flight, cart, dt) {
    const pad = this.input.usingPad;
    const camKey = pad ? 'Y' : 'V';
    let text = '';
    if (liningUp(cart)) text = 'Lining up…';
    else if (lineUpHeld(cart)) text = 'Lined up! Let go, then ram your ball';
    else if (state === 'ready') text = 'Your shot! Ram your ball';
    else if (state === 'blocked') text = 'Back away from your ball to line up';
    else if (state === 'moving') text = flight && !this.watchBall ? `Ball in motion · ${camKey}: watch it` : `Ball in motion · ${camKey}: back to your cart`;
    else if (state === 'locked') {
      const other = !g.together && rules.turn !== this.session.myId && rules.turnPhase !== 'wait';
      text = other ? `Wait for ${this.nameOf(rules.turn)} to play` : 'Ball stopped. Get ready…';
    }
    this.hud.setShot(state, text);
    // The line-up button shows once the cart is near its ball. Whether it fits is checked a few times a second.
    this.lineCheckT = (this.lineCheckT || 0) - dt;
    if ((state !== 'ready' && state !== 'blocked') || cart.line) { this.lineState = 'none'; this.lineCheckT = 0; }
    else if (this.lineCheckT <= 0) {
      this.lineCheckT = 0.2;
      const { line, why } = planLineUp(g, this.session.myId);
      // In the air for a moment (a jump, a bump): leave the button as it was.
      if (why !== 'cart') this.lineState = line ? (alreadyThere(line) ? 'none' : 'yes') : why === 'room' ? 'no' : 'none';
    }
    this.hud.setLineUp(this.lineState, pad ? 'D-pad ◀' : 'G');
    if (state !== this.shotState) {
      // The cue only sounds when the ball actually becomes playable, never for the other states.
      if (state === 'ready') sound.play('ready');
      this.shotState = state;
    }
  }

  updateCamera(dt, me, mine, g, follow) {
    const cam = this.camera;
    const cp = me.cartView.root.position;
    const fwd = tmpV.set(0, 0, 1).applyQuaternion(me.cartView.root.quaternion);
    const v = mine.cart.body.linvel();
    const speed = Math.hypot(v.x, v.z);
    const target = V(), look = V();
    let k = 7;
    const bp = me.ballView.root.position;

    // Right stick orbits the chase camera; release eases it back behind the cart. Look-back blends in 180 degrees.
    const ci = this.input.camInput();
    if (ci.orbit) this.orbit -= ci.orbit * 2.6 * dt; // stick right swings the camera to the cart's left, so the view turns right
    else this.orbit *= Math.exp(-3 * dt);
    this.orbit = Math.atan2(Math.sin(this.orbit), Math.cos(this.orbit));
    this.backT += ((ci.back ? 1 : 0) - this.backT) * (1 - Math.exp(-10 * dt));
    if (follow) {
      const bv = mine.ball.body.linvel();
      const bs = Math.hypot(bv.x, bv.z);
      if (bs > 2) this.flightDir = (this.flightDir || V()).set(bv.x / bs, 0, bv.z / bs);
      const d = this.flightDir || V().set(g.course.hole.x - bp.x, 0, g.course.hole.z - bp.z).normalize();
      target.copy(bp).addScaledVector(d, -15).add(tmpV2.set(0, 7.5, 0));
      look.copy(bp);
      k = 3.5;
    } else if (this.ballCam && !mine.ball.holed && !this.pan) {
      const d = tmpV2.copy(bp).sub(cp); d.y = 0;
      const dist = d.length() || 1; d.multiplyScalar(1 / dist);
      target.copy(cp).addScaledVector(d, -8.5); target.y += 3.6;
      look.copy(cp).addScaledVector(d, Math.min(dist, 16) * 0.6); look.y += 1.6 + Math.max(0, bp.y - cp.y) * 0.4;
    } else {
      // Chase: follow the heading, lean a little towards where the cart is actually moving.
      let yaw = Math.atan2(fwd.x, fwd.z);
      if (speed > 6 && fwd.x * v.x + fwd.z * v.z > 0) yaw = Math.atan2(fwd.x * 0.65 + (v.x / speed) * 0.35, fwd.z * 0.65 + (v.z / speed) * 0.35);
      let dy = yaw - this.camYaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      this.camYaw += dy * Math.min(1, dt * (mine.cart.grounded ? 5.5 : 2));
      const swing = this.camYaw + this.orbit + Math.PI * this.backT;
      const d = tmpV2.set(Math.sin(swing), 0, Math.cos(swing));
      // Driving along a lake bed, the camera comes down under the surface with the cart.
      const dive = this.weather.cartDepth(cp);
      target.copy(cp).addScaledVector(d, -8.2 + 2 * dive); target.y += 3.5 - 2.4 * dive;
      look.copy(cp).addScaledVector(d, 5); look.y += 1.5 - 0.4 * dive;
      k = 9;
    }
    if (!this.inFlight) this.flightDir = null;
    const c = g.course;
    if (c.maskAt(target.x, target.z)) target.y = Math.max(target.y, c.heightAt(target.x, target.z) + 1.6);
    // Switching between the ball and the cart is always a glide, never a cut: when the ball stops (or drops,
    // or goes out) and when the player flips the camera mid-flight, in either direction.
    if (!!this.wasFollow !== follow && !this.snapCam) {
      const dist = cam.position.distanceTo(target);
      const quick = this.inFlight; // a mid-flight flip should feel snappy
      this.pan = { t: 0, dur: Math.min(quick ? 1.4 : 2.6, Math.max(quick ? 0.7 : 1.1, dist / (quick ? 90 : 55))), lift: Math.min(22, dist * 0.1), fromP: cam.position.clone(), fromL: this.camLook.clone() };
    }
    if (this.snapCam) this.pan = null;
    this.wasFollow = follow;
    if (this.pan) {
      const pan = this.pan;
      pan.t += dt;
      const u = Math.min(1, pan.t / pan.dur);
      const e = u * u * u * (u * (u * 6 - 15) + 10);
      cam.position.lerpVectors(pan.fromP, target, e);
      cam.position.y += Math.sin(Math.PI * e) * pan.lift;
      if (c.maskAt(cam.position.x, cam.position.z)) cam.position.y = Math.max(cam.position.y, c.heightAt(cam.position.x, cam.position.z) + 1.6);
      this.camLook.lerpVectors(pan.fromL, look, e);
      if (u >= 1) this.pan = null;
    } else {
      // A respawn moves the cart a long way in one step; cut rather than swoop. Never cut while watching the ball.
      if (this.snapCam || (!follow && cam.position.distanceToSquared(target) > 90 * 90)) { cam.position.copy(target); this.camLook.copy(look); this.snapCam = false; this.camYaw = Math.atan2(fwd.x, fwd.z); }
      cam.position.lerp(target, 1 - Math.exp(-k * dt));
      this.camLook.lerp(look, 1 - Math.exp(-12 * dt));
    }
    cam.lookAt(this.camLook);
    if (this.shake > 0.01) {
      cam.position.x += (Math.random() - 0.5) * this.shake; cam.position.y += (Math.random() - 0.5) * this.shake;
      this.shake *= Math.exp(-9 * dt);
    }
    const fov = 62 + Math.min(1, speed / CART.boostSpeed) * 12 + (mine.cart.boosting ? 4 : 0);
    cam.fov += (fov - cam.fov) * Math.min(1, dt * 4);
    cam.updateProjectionMatrix();
  }
}
void UP;
