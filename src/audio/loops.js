// Continuous voices that follow game state every frame: cart motor, held
// boost, and the rumble of a rolling ball. Parameters glide to their targets
// so jittery per-frame values never click.

import { clamp } from './util.js';

const GLIDE = 0.07;

export class LoopVoice {
  constructor(core) {
    this.core = core;
    const ctx = core.ctx;
    this.nodes = [];
    this.sources = [];
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.pan = ctx.createStereoPanner();
    this.out.connect(this.pan);
    this.pan.connect(core.sfxBus);
    this.nodes.push(this.out, this.pan);
    this.dead = false;
  }

  node(n) {
    this.nodes.push(n);
    return n;
  }

  osc(type, frequency) {
    const o = this.core.ctx.createOscillator();
    o.type = type;
    o.frequency.value = frequency;
    o.start();
    this.sources.push(o);
    return this.node(o);
  }

  noise() {
    const src = this.core.noiseSource();
    src.start(0, Math.random() * 1.5);
    this.sources.push(src);
    return this.node(src);
  }

  gain(value) {
    const g = this.core.ctx.createGain();
    g.gain.value = value;
    return this.node(g);
  }

  biquad(type, frequency, Q = 0.7) {
    const f = this.core.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = Q;
    return this.node(f);
  }

  to(param, value, glide = GLIDE) {
    param.setTargetAtTime(value, this.core.ctx.currentTime, glide);
  }

  stop() {
    if (this.dead) return;
    this.dead = true;
    this.to(this.out.gain, 0, 0.06);
    setTimeout(() => {
      for (const s of this.sources) s.stop();
      for (const n of this.nodes) n.disconnect();
    }, 500);
  }
}

/**
 * Golf cart motor: an electric hum with a slight putter at idle that smooths
 * into a whine at speed, plus tyre noise while the wheels are on the ground.
 */
export class EngineVoice extends LoopVoice {
  constructor(core) {
    super(core);
    this.lp = this.biquad('lowpass', 400, 1.2);
    this.am = this.gain(1);
    this.motor = this.gain(0);
    this.lp.connect(this.am);
    this.am.connect(this.motor);
    this.motor.connect(this.out);

    this.saw = this.osc('sawtooth', 50);
    this.sub = this.osc('square', 25);
    const subGain = this.gain(0.45);
    this.saw.connect(this.lp);
    this.sub.connect(subGain);
    subGain.connect(this.lp);

    // Putter: amplitude wobble, strongest at idle.
    this.lfo = this.osc('sine', 10);
    this.lfoDepth = this.gain(0.3);
    this.lfo.connect(this.lfoDepth);
    this.lfoDepth.connect(this.am.gain);

    // Electric whine that appears with speed.
    this.whine = this.osc('sine', 250);
    this.whineGain = this.gain(0);
    this.whine.connect(this.whineGain);
    this.whineGain.connect(this.out);

    // Tyres on turf.
    this.roadLP = this.biquad('lowpass', 500, 0.5);
    this.roadGain = this.gain(0);
    this.noise().connect(this.roadLP);
    this.roadLP.connect(this.roadGain);
    this.roadGain.connect(this.out);
  }

  set(speed, { throttle, boosting = false, airborne = false, volume = 1, pan = 0 } = {}) {
    if (this.dead) return;
    const s = clamp(Math.abs(speed), 0, 1.4);
    const th = clamp(throttle ?? Math.min(1, s * 1.2), 0, 1);
    const f = 46 + s * 105 + (boosting ? 22 : 0) + (airborne ? 10 : 0) + th * 8;
    this.to(this.saw.frequency, f);
    this.to(this.sub.frequency, f / 2);
    this.to(this.whine.frequency, f * 5.02);
    this.to(this.lp.frequency, 260 + th * 650 + s * 600);
    this.to(this.motor.gain, 0.018 + th * 0.018 + s * 0.016);
    this.to(this.whineGain.gain, s * 0.007 + (boosting ? 0.003 : 0));
    this.to(this.lfo.frequency, 9 + s * 24);
    this.to(this.lfoDepth.gain, 0.32 * (1 - clamp(s) * 0.75));
    this.to(this.roadLP.frequency, 350 + s * 900);
    this.to(this.roadGain.gain, airborne ? 0 : s * 0.02, 0.05);
    this.to(this.out.gain, clamp(volume, 0, 1.5), 0.1);
    this.to(this.pan.pan, clamp(pan, -1, 1));
  }
}

/** Held boost: roaring jet of filtered noise with a fluttering low burn. */
export class BoostVoice extends LoopVoice {
  constructor(core) {
    super(core);
    const bp = this.biquad('bandpass', 1300, 0.7);
    const hiss = this.gain(0.5);
    this.noise().connect(bp);
    bp.connect(hiss);
    hiss.connect(this.out);

    const lp = this.biquad('lowpass', 420, 1);
    const burn = this.gain(0.4);
    this.osc('sawtooth', 73).connect(lp);
    this.osc('sawtooth', 110.5).connect(lp);
    lp.connect(burn);
    burn.connect(this.out);

    const flutter = this.osc('sawtooth', 31);
    const depth = this.gain(0.18);
    flutter.connect(depth);
    depth.connect(hiss.gain);
    this.on = false;
  }

  set(on, { volume = 1, pan = 0 } = {}) {
    if (this.dead) return;
    this.on = !!on;
    this.to(this.out.gain, on ? 0.11 * clamp(volume, 0, 1.5) : 0, on ? 0.05 : 0.12);
    this.to(this.pan.pan, clamp(pan, -1, 1));
  }
}

/** A giant ball rolling over grass: low rumble whose wobble speeds up. */
export class RollVoice extends LoopVoice {
  constructor(core) {
    super(core);
    this.lp = this.biquad('lowpass', 200, 0.8);
    this.am = this.gain(1);
    this.noise().connect(this.lp);
    this.lp.connect(this.am);
    this.am.connect(this.out);

    this.lfo = this.osc('sine', 5);
    const depth = this.gain(0.4);
    this.lfo.connect(depth);
    depth.connect(this.am.gain);

    this.thrum = this.osc('sine', 55);
    this.thrumGain = this.gain(0.3);
    this.thrum.connect(this.thrumGain);
    this.thrumGain.connect(this.am);
  }

  set(speed, { volume = 1, pan = 0 } = {}) {
    if (this.dead) return;
    const s = clamp(Math.abs(speed), 0, 1.3);
    this.to(this.lp.frequency, 140 + s * 800);
    this.to(this.lfo.frequency, 3 + s * 16);
    this.to(this.thrum.frequency, 48 + s * 34);
    // Slight curve so slow rolls stay subtle.
    this.to(this.out.gain, Math.pow(s, 1.3) * 0.15 * clamp(volume, 0, 1.5), 0.09);
    this.to(this.pan.pan, clamp(pan, -1, 1));
  }
}
