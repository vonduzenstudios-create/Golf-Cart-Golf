// Weather ambience, all synthesized: rain patter, wind, the hush of snowfall, the
// stillness of fog, and the muffled rumble of being under water. One voice per
// kind; the manager crossfades between them as the weather (or your depth) changes.

import { LoopVoice } from './loops.js';
import { clamp } from './util.js';

/** Steady rain: a bright hiss, a darker wash underneath, and a patter that shimmers. */
class RainVoice extends LoopVoice {
  constructor(core) {
    super(core);
    const hp = this.biquad('highpass', 2600, 0.5);
    this.hiss = this.gain(0.5);
    this.noise().connect(hp);
    hp.connect(this.hiss);
    this.hiss.connect(this.out);

    const bp = this.biquad('bandpass', 620, 0.6);
    const wash = this.gain(0.55);
    this.noise().connect(bp);
    bp.connect(wash);
    wash.connect(this.out);

    // Patter: two slow, unrelated wobbles on the hiss so it never sounds like plain static.
    for (const [f, d] of [[7.3, 0.16], [0.31, 0.14]]) {
      const lfo = this.osc('sine', f);
      const depth = this.gain(d);
      lfo.connect(depth);
      depth.connect(this.hiss.gain);
    }
  }

  set(level, { wind = 0 } = {}) {
    if (this.dead) return;
    this.to(this.out.gain, 0.085 * clamp(level) * (1 + wind * 0.3), 0.6);
  }
}

/** Wind: band-passed noise whose pitch and loudness swell with the gusts. */
class WindVoice extends LoopVoice {
  constructor(core, { soft = false } = {}) {
    super(core);
    this.soft = soft;
    this.bp = this.biquad('bandpass', 420, soft ? 0.9 : 1.6);
    this.body = this.gain(1);
    this.noise().connect(this.bp);
    this.bp.connect(this.body);
    this.body.connect(this.out);

    this.low = this.biquad('lowpass', 150, 0.7);
    this.lowGain = this.gain(soft ? 0.5 : 0.9);
    this.noise().connect(this.low);
    this.low.connect(this.lowGain);
    this.lowGain.connect(this.out);

    // The whistle wanders on its own between gusts.
    const lfo = this.osc('sine', 0.17);
    const depth = this.gain(soft ? 60 : 160);
    lfo.connect(depth);
    depth.connect(this.bp.frequency);
  }

  set(level, { wind = 0 } = {}) {
    if (this.dead) return;
    const w = clamp(wind, 0, 1.4);
    this.to(this.bp.frequency, (this.soft ? 260 : 330) + w * (this.soft ? 180 : 520), 0.5);
    this.to(this.out.gain, clamp(level) * (this.soft ? 0.03 + w * 0.04 : 0.035 + w * 0.11), 0.4);
  }
}

/** Fog: almost nothing. A low, close hush so the world feels wrapped in wool. */
class FogVoice extends LoopVoice {
  constructor(core) {
    super(core);
    const lp = this.biquad('lowpass', 210, 0.4);
    this.noise().connect(lp);
    lp.connect(this.out);
    const drone = this.osc('sine', 61);
    const g = this.gain(0.25);
    drone.connect(g);
    g.connect(this.out);
    const lfo = this.osc('sine', 0.09);
    const depth = this.gain(0.012);
    lfo.connect(depth);
    depth.connect(this.out.gain);
  }

  set(level) {
    if (this.dead) return;
    this.to(this.out.gain, 0.045 * clamp(level), 0.8);
  }
}

/** Under water: a deep rumble with bubbles glugging past. */
class UnderwaterVoice extends LoopVoice {
  constructor(core) {
    super(core);
    const lp = this.biquad('lowpass', 260, 1.4);
    this.noise().connect(lp);
    lp.connect(this.out);
    const hum = this.osc('sine', 47);
    const g = this.gain(0.5);
    hum.connect(g);
    g.connect(this.out);
    this.level = 0;
    this.timer = setInterval(() => this.bubble(), 170);
  }

  bubble() {
    if (this.dead || this.level < 0.3 || Math.random() > 0.45) return;
    const ctx = this.core.ctx, t = ctx.currentTime + 0.01;
    const f = 280 + Math.random() * 520;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 1.9, t + 0.09);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.05 + Math.random() * 0.06, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    o.connect(g);
    g.connect(this.core.sfxBus); // not through the muffle: bubbles are right at your ears
    o.start(t);
    o.stop(t + 0.14);
    o.onended = () => { o.disconnect(); g.disconnect(); };
  }

  set(level) {
    if (this.dead) return;
    this.level = clamp(level);
    this.to(this.out.gain, 0.16 * this.level, 0.12);
  }

  stop() {
    clearInterval(this.timer);
    super.stop();
  }
}

const VOICES = {
  rain: (core) => new RainVoice(core),
  wind: (core) => new WindVoice(core),
  snow: (core) => new WindVoice(core, { soft: true }),
  fog: (core) => new FogVoice(core),
};

export const WEATHER_SOUNDS = ['clear', ...Object.keys(VOICES)];

/** Owns the ambience voices and the "head under water" muffle on the whole mix. */
export class WeatherAmbience {
  constructor(core) {
    this.core = core;
    this.id = 'clear';
    this.voice = null;
    this.under = null;
  }

  /**
   * @param {string} id clear | rain | snow | wind | fog
   * @param {{ wind?: number, underwater?: number }} [opts] both 0..1
   */
  set(id, { wind = 0, underwater = 0 } = {}) {
    if (id !== this.id) {
      this.voice?.stop();
      this.voice = VOICES[id] ? VOICES[id](this.core) : null;
      this.id = id;
    }
    const u = clamp(underwater);
    // Sinking under the surface hushes the weather above and closes a low-pass over everything.
    this.voice?.set(1 - u * 0.85, { wind });
    if (u > 0.02 && !this.under) this.under = new UnderwaterVoice(this.core);
    this.under?.set(u);
    this.core.setMuffle(u);
  }

  stop() {
    this.voice?.stop();
    this.under?.stop();
    this.voice = this.under = null;
    this.id = 'clear';
    this.core.setMuffle(0);
  }
}
