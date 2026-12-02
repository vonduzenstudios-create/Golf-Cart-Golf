// Selectable cart horns for the customizer. Ids match the `horn` field of the
// cart config. Each horn is (core, out, t) => seconds.

import { blip, burst, filter } from './synth.js';

/** Sustained horn tone: quick attack, held, quick release. */
function honk(ctx, dest, { type = 'sawtooth', f, t, dur, peak = 0.2, detune = 0, attack = 0.012 }) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.detune.value = detune;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.setValueAtTime(peak, t + dur - 0.04);
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(dest);
  o.start(t);
  o.stop(t + dur + 0.02);
  return o;
}

export const HORNS = [
  {
    id: 'beep',
    name: 'Classic Beep',
    play(core, out, t) {
      const lp = filter(core.ctx, out, 'lowpass', 2400, 0.8);
      for (const st of [t, t + 0.19]) {
        honk(core.ctx, lp, { type: 'square', f: 440, t: st, dur: 0.15, peak: 0.16 });
        honk(core.ctx, lp, { type: 'square', f: 554, t: st, dur: 0.15, peak: 0.13 });
      }
      return 0.36;
    },
  },
  {
    id: 'aooga',
    name: 'Aooga',
    play(core, out, t) {
      const ctx = core.ctx;
      const formant = filter(ctx, out, 'bandpass', 950, 1.1);
      const am = ctx.createGain();
      am.gain.value = 0.7;
      am.connect(formant);
      // Motor-driven growl.
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.type = 'square';
      lfo.frequency.setValueAtTime(22, t);
      lfo.frequency.linearRampToValueAtTime(38, t + 0.25);
      lfo.frequency.linearRampToValueAtTime(20, t + 0.9);
      depth.gain.value = 0.3;
      lfo.connect(depth);
      depth.connect(am.gain);
      lfo.start(t);
      lfo.stop(t + 1);
      for (const [type, peak, detune] of [['sawtooth', 0.4, 0], ['square', 0.18, -8]]) {
        const o = honk(ctx, am, { type, f: 180, t, dur: 0.9, peak, detune, attack: 0.03 });
        o.frequency.exponentialRampToValueAtTime(400, t + 0.2); // "ah-OO"
        o.frequency.setValueAtTime(400, t + 0.5);
        o.frequency.exponentialRampToValueAtTime(215, t + 0.86); // "-ga"
      }
      setTimeout(() => {
        depth.disconnect();
        am.disconnect();
      }, 1500);
      return 0.92;
    },
  },
  {
    id: 'clown',
    name: 'Clown Honk',
    play(core, out, t) {
      const ctx = core.ctx;
      for (const [st, f] of [[t, 330], [t + 0.2, 262]]) {
        const formant = filter(ctx, out, 'bandpass', 1050, 2.2);
        formant.frequency.setValueAtTime(1250, st);
        formant.frequency.exponentialRampToValueAtTime(700, st + 0.15);
        blip(ctx, formant, { type: 'sawtooth', f0: f, f1: f * 0.8, t: st, dur: 0.17, peak: 0.6, attack: 0.008, hold: 0.06 });
        blip(ctx, formant, { type: 'square', f0: f * 2, f1: f * 1.6, t: st, dur: 0.15, peak: 0.2, hold: 0.05 });
      }
      return 0.4;
    },
  },
  {
    id: 'truck',
    name: 'Big Rig',
    play(core, out, t) {
      const lp = filter(core.ctx, out, 'lowpass', 1500, 0.9);
      [[155.6, 0], [185, 6], [233.1, -5], [311.1, 4]].forEach(([f, detune], n) => {
        honk(core.ctx, lp, { f, t, dur: 0.95, peak: n === 3 ? 0.06 : 0.13, detune, attack: 0.06 });
      });
      burst(core, out, { t, dur: 0.25, peak: 0.05, attack: 0.03, f0: 1800, Q: 0.6 });
      return 0.95;
    },
  },
  {
    id: 'duck',
    name: 'Rubber Duck',
    play(core, out, t) {
      const ctx = core.ctx;
      for (const st of [t, t + 0.19]) {
        const formant = filter(ctx, out, 'bandpass', 1500, 5);
        formant.frequency.setValueAtTime(1100, st);
        formant.frequency.linearRampToValueAtTime(2100, st + 0.04);
        formant.frequency.exponentialRampToValueAtTime(1000, st + 0.15);
        blip(ctx, formant, { type: 'sawtooth', f0: 520, f1: 330, t: st, dur: 0.15, peak: 0.9, attack: 0.01, hold: 0.04 });
      }
      return 0.36;
    },
  },
  {
    id: 'cucaracha',
    name: 'La Cucaracha',
    play(core, out, t) {
      // The traditional tune's opening phrase, on a three-trumpet air horn.
      const lp = filter(core.ctx, out, 'lowpass', 2800, 0.8);
      const C = 523.25, F = 698.46, A = 880;
      const e = 0.115;
      const tune = [[C, 0, 0.8], [C, 1, 0.8], [C, 2, 0.8], [F, 3, 2.6], [A, 6, 1.8],
        [C, 8, 0.8], [C, 9, 0.8], [C, 10, 0.8], [F, 11, 2.6], [A, 14, 3]];
      for (const [f, at, len] of tune) {
        honk(core.ctx, lp, { type: 'sawtooth', f, t: t + at * e, dur: len * e, peak: 0.14 });
        honk(core.ctx, lp, { type: 'square', f: f / 2, t: t + at * e, dur: len * e, peak: 0.06 });
      }
      return 17 * e;
    },
  },
  {
    id: 'sleigh',
    name: 'Sleigh Bells',
    play(core, out, t) {
      const ctx = core.ctx;
      [0, 0.14, 0.28, 0.42, 0.56, 0.63].forEach((dt, n) => {
        const st = t + dt;
        const p = n % 2 ? 0.6 : 1;
        for (const f of [2150, 3320, 4710, 6240, 7900]) {
          blip(ctx, out, { f0: f * (1 + (Math.random() - 0.5) * 0.02), t: st, dur: 0.16, peak: 0.05 * p, attack: 0.001 });
        }
        burst(core, out, { t: st, dur: 0.09, peak: 0.22 * p, attack: 0.001, f0: 8200, Q: 4 });
      });
      return 0.85;
    },
  },
  {
    id: 'laser',
    name: 'Laser',
    play(core, out, t) {
      const ctx = core.ctx;
      for (const st of [t, t + 0.13]) {
        blip(ctx, out, { type: 'sawtooth', f0: 2200, f1: 180, t: st, dur: 0.2, glide: 0.18, peak: 0.16 });
        blip(ctx, out, { type: 'square', f0: 2260, f1: 190, t: st, dur: 0.2, glide: 0.18, peak: 0.08 });
      }
      return 0.35;
    },
  },
];

export const HORN_IDS = HORNS.map((h) => h.id);
