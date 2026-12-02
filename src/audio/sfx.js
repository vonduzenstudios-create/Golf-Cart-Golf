// One-shot sound effects, all synthesized. Each entry is
//   (core, t, intensity, opts) => seconds
// and builds its own little node graph that cleans itself up.

import { voice, blip, burst, filter } from './synth.js';
import { clamp, lerp, rand } from './util.js';

const bell = (ctx, out, f, t, dur, peak) => {
  blip(ctx, out, { type: 'sine', f0: f, t, dur, peak });
  blip(ctx, out, { type: 'triangle', f0: f * 2.01, t, dur: dur * 0.5, peak: peak * 0.3 });
  blip(ctx, out, { type: 'sine', f0: f * 3.98, t, dur: dur * 0.25, peak: peak * 0.12 });
};

export const SFX = {
  /** Cart rams a ball: rubbery thump, golf "tock", and a ring on big hits. */
  hit(core, t, i, opts) {
    const ctx = core.ctx;
    const dur = lerp(0.3, 0.75, i);
    const out = voice(core, { ...opts, volume: (opts.volume ?? 1) * lerp(0.3, 1, i), reverb: i * 0.35 }, dur);
    // Low body of the giant ball.
    blip(ctx, out, { f0: lerp(150, 210, i), f1: lerp(70, 48, i), t, dur, glide: 0.12, peak: 0.62 });
    // The crisp club-on-ball click.
    burst(core, out, { t, dur: 0.035, peak: lerp(0.3, 0.7, i), f0: lerp(1800, 3200, i), Q: 1.2 });
    blip(ctx, out, { type: 'triangle', f0: lerp(700, 980, i), f1: 420, t, dur: 0.07, peak: lerp(0.25, 0.5, i) });
    if (i > 0.45) {
      // Hollow "boing" overtone and a sub push for the really big ones.
      const k = (i - 0.45) / 0.55;
      blip(ctx, out, { type: 'sine', f0: 392, f1: 370, t: t + 0.01, dur: 0.5, peak: 0.16 * k });
      blip(ctx, out, { type: 'sine', f0: 587, f1: 560, t: t + 0.01, dur: 0.32, peak: 0.08 * k });
      blip(ctx, out, { f0: 60, f1: 34, t, dur: 0.5, peak: 0.3 * k, attack: 0.01 });
      burst(core, out, { t, dur: 0.25, peak: 0.12 * k, type: 'lowpass', f0: 2400, f1: 300 });
    }
    return dur;
  },

  /** Cart on cart: hollow fibreglass-and-metal clunk. */
  bump(core, t, i, opts) {
    const ctx = core.ctx;
    const out = voice(core, { ...opts, volume: (opts.volume ?? 1) * lerp(0.3, 0.9, i), reverb: 0.1 }, 0.4);
    const body = filter(ctx, out, 'bandpass', lerp(420, 620, i), 2.5);
    blip(ctx, body, { type: 'square', f0: 196, f1: 150, t, dur: 0.12, peak: 0.6 });
    blip(ctx, body, { type: 'square', f0: 293, f1: 240, t, dur: 0.09, peak: 0.4, detune: 14 });
    blip(ctx, out, { f0: 120, f1: 60, t, dur: 0.16, peak: 0.6 });
    burst(core, out, { t, dur: 0.05, peak: lerp(0.2, 0.5, i), type: 'lowpass', f0: 2600, f1: 700 });
    // Loose rattle afterwards on harder knocks.
    if (i > 0.5) {
      for (let n = 0; n < 3; n++) {
        burst(core, out, { t: t + 0.06 + n * rand(0.035, 0.05), dur: 0.03, peak: 0.12 * i, f0: 3200, Q: 3 });
      }
    }
    return 0.35;
  },

  /** Boost kick-in: rising whoosh with a little ignition pop. */
  boost(core, t, i, opts) {
    const ctx = core.ctx;
    const out = voice(core, { ...opts, volume: (opts.volume ?? 1) * 0.8, reverb: 0.15 }, 0.8);
    burst(core, out, { t, dur: 0.7, peak: 0.42, attack: 0.08, f0: 350, f1: 3600, Q: 1.4 });
    const lp = filter(ctx, out, 'lowpass', 900);
    blip(ctx, lp, { type: 'sawtooth', f0: 70, f1: 260, t, dur: 0.55, glide: 0.35, peak: 0.3, attack: 0.03 });
    blip(ctx, out, { f0: 160, f1: 50, t, dur: 0.14, peak: 0.5 });
    return 0.7;
  },

  /** Jump: springy upward chirp. */
  jump(core, t, i, opts) {
    const ctx = core.ctx;
    const out = voice(core, { ...opts, volume: (opts.volume ?? 1) * 0.7 }, 0.35);
    blip(ctx, out, { type: 'triangle', f0: 190, f1: 560, t, dur: 0.2, glide: 0.13, peak: 0.42, attack: 0.008 });
    blip(ctx, out, { type: 'sine', f0: 380, f1: 1120, t, dur: 0.14, glide: 0.11, peak: 0.12 });
    burst(core, out, { t, dur: 0.12, peak: 0.16, type: 'highpass', f0: 1500, f1: 4000 });
    return 0.25;
  },

  /** Double jump / flip: a quicker, brighter chirp. */
  flip(core, t, i, opts) {
    const ctx = core.ctx;
    const out = voice(core, { ...opts, volume: (opts.volume ?? 1) * 0.6 }, 0.4);
    blip(ctx, out, { type: 'triangle', f0: 320, f1: 880, t, dur: 0.16, glide: 0.1, peak: 0.36 });
    burst(core, out, { t, dur: 0.28, peak: 0.2, attack: 0.05, f0: 900, f1: 2800, Q: 2 });
    return 0.3;
  },

  /** Landing: suspension thud, heavier with intensity. */
  land(core, t, i, opts) {
    const ctx = core.ctx;
    const out = voice(core, { ...opts, volume: (opts.volume ?? 1) * lerp(0.25, 0.8, i) }, 0.45);
    blip(ctx, out, { f0: lerp(110, 140, i), f1: 42, t, dur: lerp(0.16, 0.3, i), glide: 0.09, peak: 0.85 });
    burst(core, out, { t, dur: 0.11, peak: 0.4, type: 'lowpass', f0: lerp(700, 1500, i), f1: 200 });
    if (i > 0.55) {
      // Springs complaining.
      blip(ctx, out, { type: 'triangle', f0: 620, f1: 480, t: t + 0.05, dur: 0.12, peak: 0.07 });
      blip(ctx, out, { type: 'triangle', f0: 540, f1: 610, t: t + 0.15, dur: 0.1, peak: 0.05 });
    }
    return 0.35;
  },

  /** Ball drops in the cup: rattle, then a rising chime. */
  hole(core, t, i, opts) {
    const ctx = core.ctx;
    const out = voice(core, { ...opts, reverb: 0.5 }, 2.2);
    const cup = filter(ctx, out, 'bandpass', 880, 6);
    [0, 0.1, 0.17, 0.22, 0.255].forEach((dt, n) => {
      const p = 0.9 * Math.pow(0.68, n);
      burst(core, cup, { t: t + dt, dur: 0.05, peak: p * 1.6, f0: 900, Q: 0.8 });
      blip(ctx, out, { type: 'triangle', f0: 500 - n * 22, f1: 300, t: t + dt, dur: 0.06, peak: p * 0.35 });
    });
    [523.25, 659.25, 783.99, 1046.5].forEach((f, n) => {
      bell(ctx, out, f, t + 0.36 + n * 0.085, 0.9, 0.2);
    });
    bell(ctx, out, 1318.5, t + 0.36 + 4 * 0.085, 1.2, 0.16);
    return 2;
  },

  /** A small happy crowd: roar, whoops and scattered clapping. */
  cheer(core, t, i, opts) {
    const ctx = core.ctx;
    const k = clamp(i, 0.2, 1);
    const dur = lerp(1.6, 3.4, k);
    const out = voice(core, { ...opts, volume: (opts.volume ?? 1) * lerp(0.5, 1, k), reverb: 0.3 }, dur);
    // Roar: two bands of noise that swell and die away.
    burst(core, out, { t, dur, peak: 0.26, attack: 0.3, hold: dur * 0.3, f0: 900, Q: 0.6 });
    burst(core, out, { t, dur: dur * 0.9, peak: 0.14, attack: 0.4, hold: dur * 0.25, f0: 2300, Q: 0.9 });
    // Whoops: voices sliding up through a vowel-ish formant.
    const whoops = Math.round(lerp(3, 8, k));
    for (let n = 0; n < whoops; n++) {
      const st = t + rand(0.05, dur * 0.45);
      const f = rand(300, 620);
      const len = rand(0.3, 0.55);
      const formant = filter(ctx, out, 'bandpass', rand(900, 1500), 3);
      const o = blip(ctx, formant, { type: 'sawtooth', f0: f, f1: f * rand(1.4, 1.9), t: st, dur: len, glide: len * 0.6, peak: rand(0.05, 0.1), attack: 0.05 });
      o.frequency.exponentialRampToValueAtTime(f * 1.1, st + len);
    }
    // Clapping: lots of tiny bright bursts, thinning out towards the end.
    const claps = Math.round(lerp(25, 70, k));
    for (let n = 0; n < claps; n++) {
      const st = t + 0.1 + Math.pow(Math.random(), 1.4) * (dur - 0.4);
      burst(core, out, { t: st, dur: 0.018, peak: rand(0.05, 0.14), attack: 0.001, f0: rand(1500, 2800), Q: 1.5 });
    }
    return dur;
  },

  /** Ball lands in water. */
  splash(core, t, i, opts) {
    const ctx = core.ctx;
    const out = voice(core, { ...opts, volume: (opts.volume ?? 1) * lerp(0.5, 1, i), reverb: 0.3 }, 1.2);
    blip(ctx, out, { f0: 240, f1: 60, t, dur: 0.22, peak: 0.6 });
    burst(core, out, { t, dur: 0.9, peak: 0.4, attack: 0.02, type: 'bandpass', f0: 3200, f1: 700, Q: 0.6 });
    burst(core, out, { t: t + 0.03, dur: 0.5, peak: 0.25, attack: 0.04, type: 'highpass', f0: 4500 });
    // Bubbles.
    for (let n = 0; n < 6; n++) {
      const st = t + 0.18 + n * rand(0.05, 0.1);
      const f = rand(420, 900);
      blip(ctx, out, { f0: f, f1: f * 1.9, t: st, dur: 0.06, peak: 0.12 });
    }
    return 1;
  },

  /** Out of bounds / penalty: a sagging "womp womp". */
  oob(core, t, i, opts) {
    const ctx = core.ctx;
    const out = voice(core, { ...opts, volume: (opts.volume ?? 1) * 0.75, reverb: 0.15 }, 1);
    const lp = filter(ctx, out, 'lowpass', 1100, 2);
    blip(ctx, lp, { type: 'sawtooth', f0: 233, f1: 208, t, dur: 0.3, peak: 0.3, attack: 0.02, hold: 0.12 });
    blip(ctx, lp, { type: 'sawtooth', f0: 196, f1: 130, t: t + 0.32, dur: 0.55, glide: 0.5, peak: 0.3, attack: 0.02, hold: 0.15 });
    return 0.9;
  },

  /** Stroke counter tick. */
  stroke(core, t, i, opts) {
    const out = voice(core, { ...opts, volume: (opts.volume ?? 1) * 0.5 }, 0.2);
    blip(core.ctx, out, { type: 'triangle', f0: 1175, t, dur: 0.07, peak: 0.3 });
    blip(core.ctx, out, { type: 'sine', f0: 1760, t: t + 0.05, dur: 0.1, peak: 0.2 });
    return 0.15;
  },

  /** "Your turn" chime. */
  turn(core, t, i, opts) {
    const out = voice(core, { ...opts, volume: (opts.volume ?? 1) * 0.8, reverb: 0.4 }, 1.4);
    [659.25, 880, 1108.7].forEach((f, n) => bell(core.ctx, out, f, t + n * 0.11, 0.8, 0.17));
    return 1.1;
  },

  /** "Your ball can be hit now": a quick, bright two-note ding that cuts through engine noise. */
  ready(core, t, i, opts) {
    const out = voice(core, { ...opts, volume: (opts.volume ?? 1) * 0.9, reverb: 0.25 }, 1.1);
    bell(core.ctx, out, 783.99, t, 0.35, 0.2);
    bell(core.ctx, out, 1174.7, t + 0.12, 0.7, 0.24);
    blip(core.ctx, out, { type: 'triangle', f0: 1174.7, t: t + 0.12, dur: 0.12, peak: 0.16 });
    return 0.85;
  },

  /** Countdown beep. Pass { final: true } for the "go" beep. */
  countdown(core, t, i, opts) {
    const out = voice(core, { ...opts, volume: (opts.volume ?? 1) * 0.7, reverb: 0.15 }, 0.8);
    if (opts.final) {
      blip(core.ctx, out, { type: 'triangle', f0: 1046.5, t, dur: 0.55, peak: 0.35, hold: 0.2 });
      blip(core.ctx, out, { type: 'sine', f0: 1568, t, dur: 0.5, peak: 0.14, hold: 0.2 });
    } else {
      blip(core.ctx, out, { type: 'triangle', f0: 523.25, t, dur: 0.16, peak: 0.35, hold: 0.06 });
    }
    return opts.final ? 0.55 : 0.16;
  },

  /** Round or match won: a short, mellow fanfare. */
  win(core, t, i, opts) {
    const out = voice(core, { ...opts, reverb: 0.45 }, 2.6);
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1174.7, 1318.5];
    const times = [0, 0.13, 0.26, 0.39, 0.62, 0.75, 0.92];
    notes.forEach((f, n) => bell(core.ctx, out, f, t + times[n], n === notes.length - 1 ? 1.5 : 0.7, 0.19));
    blip(core.ctx, out, { type: 'triangle', f0: 130.8, t, dur: 0.6, peak: 0.25, attack: 0.02, hold: 0.3 });
    blip(core.ctx, out, { type: 'triangle', f0: 196, t: t + 0.62, dur: 1.2, peak: 0.25, attack: 0.02, hold: 0.5 });
    return 2.4;
  },

  // ------------------------------------------------------------------ UI

  click(core, t, i, opts) {
    const out = voice(core, { ...opts, volume: (opts.volume ?? 1) * 0.5 }, 0.15);
    blip(core.ctx, out, { type: 'triangle', f0: 920, f1: 620, t, dur: 0.06, peak: 0.4, attack: 0.002 });
    burst(core, out, { t, dur: 0.012, peak: 0.15, attack: 0.001, type: 'highpass', f0: 3000 });
    return 0.06;
  },

  hover(core, t, i, opts) {
    const out = voice(core, { ...opts, volume: (opts.volume ?? 1) * 0.3 }, 0.1);
    blip(core.ctx, out, { type: 'sine', f0: 1320, t, dur: 0.045, peak: 0.25, attack: 0.003 });
    return 0.045;
  },

  confirm(core, t, i, opts) {
    const out = voice(core, { ...opts, volume: (opts.volume ?? 1) * 0.55, reverb: 0.2 }, 0.5);
    blip(core.ctx, out, { type: 'triangle', f0: 659.25, t, dur: 0.1, peak: 0.35 });
    blip(core.ctx, out, { type: 'triangle', f0: 987.77, t: t + 0.08, dur: 0.22, peak: 0.35 });
    return 0.3;
  },

  back(core, t, i, opts) {
    const out = voice(core, { ...opts, volume: (opts.volume ?? 1) * 0.5 }, 0.4);
    blip(core.ctx, out, { type: 'triangle', f0: 740, t, dur: 0.09, peak: 0.32 });
    blip(core.ctx, out, { type: 'triangle', f0: 494, t: t + 0.07, dur: 0.18, peak: 0.32 });
    return 0.25;
  },

  error(core, t, i, opts) {
    const out = voice(core, { ...opts, volume: (opts.volume ?? 1) * 0.5 }, 0.4);
    const lp = filter(core.ctx, out, 'lowpass', 1400);
    blip(core.ctx, lp, { type: 'square', f0: 196, t, dur: 0.1, peak: 0.25, hold: 0.05 });
    blip(core.ctx, lp, { type: 'square', f0: 185, t: t + 0.13, dur: 0.16, peak: 0.25, hold: 0.08 });
    return 0.3;
  },

  /** Distant thunder: a crack, then a long rolling rumble. intensity = how close. */
  thunder(core, t, i, opts) {
    const ctx = core.ctx;
    const dur = lerp(2.4, 3.6, i);
    const out = voice(core, { ...opts, volume: (opts.volume ?? 1) * lerp(0.35, 0.9, i), reverb: 0.5 }, dur);
    burst(core, out, { t, dur: 0.18, peak: lerp(0.1, 0.5, i), type: 'bandpass', f0: 1400, f1: 300, Q: 0.6 });
    burst(core, out, { t: t + 0.03, dur, peak: 0.7, attack: 0.08, type: 'lowpass', f0: 420, f1: 55, Q: 0.8 });
    for (let k = 0; k < 4; k++) burst(core, out, { t: t + 0.35 + k * 0.42 + rand(-0.1, 0.1), dur: 0.7, peak: 0.3 / (k + 1), attack: 0.05, type: 'lowpass', f0: 240, f1: 70 });
    blip(ctx, out, { f0: 52, f1: 30, t, dur: dur * 0.7, peak: 0.35, attack: 0.05 });
    return dur;
  },
};

/** Shortest gap, in seconds, between two plays of the same sound. Stops
 *  multi-frame physics contacts from machine-gunning an effect. */
export const MIN_GAP = {
  hit: 0.07,
  bump: 0.08,
  land: 0.1,
  jump: 0.08,
  flip: 0.08,
  boost: 0.15,
  cheer: 0.5,
  hole: 0.5,
  splash: 0.2,
  thunder: 3,
  ready: 0.6,
  hover: 0.03,
};
