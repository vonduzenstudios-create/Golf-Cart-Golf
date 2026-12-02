// Generative lo-fi music. No samples, no fixed score: each theme supplies a
// key, chord sections, a drum feel and a lead voice, and this file improvises
// an endless track from them one bar at a time.
//
// Signal flow:
//   keys/bass/pad/lead -> duck (sidechain on the kick) -> tape wow -> lowpass -> out
//   drums ------------------------------------------------------------> lowpass -> out
//   vinyl crackle + ambience -----------------------------------------------> out

import * as Tone from 'tone';
import { THEMES, DRUMS, RHYTHMS, parseBar } from './themes.js';
import { clamp, mtof, mulberry32, pick, chance, rand } from './util.js';

const KEY_PATTERNS = [[0], [0], [0, 10], [0, 6], [0, 7, 12], [0, 11]];
const FADE = 0.9;

export class Music {
  constructor(core) {
    this.core = core;
    this.built = false;
    this.themeId = null;
    this.theme = null;
    this.playing = false;
    this._token = 0;
    this._ambient = [];
    this._lead = null;
  }

  // ---------------------------------------------------------------- build

  _build() {
    if (this.built) return;
    const { core } = this;
    const ctx = core.ctx;

    this.out = new Tone.Gain(0);
    this.out.connect(core.musicBus);

    this.lofi = new Tone.Filter({ frequency: 3200, type: 'lowpass', rolloff: -12, Q: 0.6 });
    this.lofi.connect(this.out);

    // Slow pitch drift, like a slightly warped tape.
    this.wow = new Tone.Vibrato({ frequency: 0.45, depth: 0.07 });
    this.wow.connect(this.lofi);

    this.duck = new Tone.Gain(1);
    this.duck.connect(this.wow);

    // Reverb: generated impulse, fed by a send, returned before the lowpass.
    this.verb = ctx.createConvolver();
    this.verb.buffer = core.makeImpulse(3.2, 2.2);
    Tone.connect(this.verb, this.lofi);
    this.send = new Tone.Gain(0.3);
    this.send.connect(this.verb);

    // Electric piano: soft FM tine through a stereo tremolo.
    this.keys = new Tone.PolySynth({
      voice: Tone.FMSynth,
      maxPolyphony: 24,
      options: {
        harmonicity: 1,
        modulationIndex: 1.5,
        oscillator: { type: 'sine' },
        modulation: { type: 'sine' },
        envelope: { attack: 0.005, decay: 1.8, sustain: 0.12, release: 1.3 },
        modulationEnvelope: { attack: 0.002, decay: 0.4, sustain: 0.08, release: 0.6 },
      },
    });
    this.trem = new Tone.Tremolo({ frequency: 3.1, depth: 0.4, spread: 120 }).start();
    this.keysGain = new Tone.Gain(0.2);
    this.keys.chain(this.trem, this.keysGain, this.duck);
    this.keysGain.connect(this.send);

    this.bass = new Tone.MonoSynth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.012, decay: 0.3, sustain: 0.65, release: 0.22 },
      filter: { type: 'lowpass', Q: 1, rolloff: -24 },
      filterEnvelope: {
        attack: 0.006, decay: 0.22, sustain: 0.35, release: 0.3, baseFrequency: 110, octaves: 2.4,
      },
    });
    this.bassGain = new Tone.Gain(0.42);
    this.bass.chain(this.bassGain, this.duck);

    this.pad = new Tone.PolySynth({
      voice: Tone.Synth,
      maxPolyphony: 14,
      options: {
        oscillator: { type: 'fatsawtooth', count: 3, spread: 22 },
        envelope: { attack: 1.1, decay: 0.6, sustain: 0.8, release: 1.8 },
      },
    });
    this.padFilter = new Tone.Filter({ frequency: 900, type: 'lowpass', rolloff: -24, Q: 0.4 });
    this.padGain = new Tone.Gain(0.05);
    this.pad.chain(this.padFilter, this.padGain, this.duck);
    this.padGain.connect(this.send);

    // Drums: soft and dusty, kept under their own gentler lowpass.
    this.drumLP = new Tone.Filter({ frequency: 5200, type: 'lowpass', rolloff: -12 });
    this.drumLP.connect(this.out);
    this.drumBus = new Tone.Gain(0.9);
    this.drumBus.connect(this.drumLP);

    this.kick = new Tone.MembraneSynth({
      pitchDecay: 0.05,
      octaves: 4.5,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.001, decay: 0.36, sustain: 0, release: 0.2 },
    });
    this.kickGain = new Tone.Gain(0.6);
    this.kick.chain(this.kickGain, this.drumBus);

    this.snare = new Tone.NoiseSynth({
      noise: { type: 'pink' },
      envelope: { attack: 0.001, decay: 0.17, sustain: 0, release: 0.05 },
    });
    this.snareBP = new Tone.Filter({ frequency: 1700, type: 'bandpass', Q: 0.7 });
    this.snareGain = new Tone.Gain(0.55);
    this.snare.chain(this.snareBP, this.snareGain, this.drumBus);
    this.snareGain.connect(this.send);
    this.snareBody = new Tone.MembraneSynth({
      pitchDecay: 0.02,
      octaves: 1.5,
      envelope: { attack: 0.001, decay: 0.11, sustain: 0, release: 0.05 },
    });
    this.snareBodyGain = new Tone.Gain(0.16);
    this.snareBody.chain(this.snareBodyGain, this.drumBus);

    this.hat = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.045, sustain: 0, release: 0.02 },
    });
    this.hatHP = new Tone.Filter({ frequency: 7000, type: 'highpass' });
    this.hatGain = new Tone.Gain(0.11);
    this.hat.chain(this.hatHP, this.hatGain, this.drumBus);

    this.sleigh = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.1, sustain: 0, release: 0.04 },
    });
    this.sleighBP = new Tone.Filter({ frequency: 8200, type: 'bandpass', Q: 5 });
    this.sleighGain = new Tone.Gain(0.55);
    this.sleigh.chain(this.sleighBP, this.sleighGain);
    // Sleigh bells skip the dusty drum lowpass so they keep their sparkle.
    this.sleighGain.connect(this.out);
    this.sleighGain.connect(this.send);

    this.loop = null;
    this.built = true;
  }

  _buildLead(kind) {
    const make = (voice, options, gain, delayWet) => {
      const synth = new Tone.PolySynth({ voice, maxPolyphony: 10, options });
      const g = new Tone.Gain(gain);
      const delay = new Tone.FeedbackDelay({ delayTime: '8n.', feedback: 0.32, wet: delayWet });
      synth.chain(g, delay, this.duck);
      delay.connect(this.send);
      return {
        synth,
        dispose() {
          synth.releaseAll();
          setTimeout(() => {
            synth.dispose();
            g.dispose();
            delay.dispose();
          }, 2500);
        },
      };
    };
    switch (kind) {
      case 'pluck': // muted guitar-ish pluck
        return make(Tone.Synth, {
          oscillator: { type: 'triangle' },
          envelope: { attack: 0.004, decay: 0.28, sustain: 0.06, release: 0.5 },
        }, 0.2, 0.22);
      case 'bell': // glassy bell that hangs in the air
        return make(Tone.FMSynth, {
          harmonicity: 3.5,
          modulationIndex: 4,
          envelope: { attack: 0.003, decay: 1.6, sustain: 0, release: 1.8 },
          modulationEnvelope: { attack: 0.002, decay: 0.5, sustain: 0, release: 0.5 },
        }, 0.1, 0.35);
      case 'celesta': // music-box / celesta
        return make(Tone.FMSynth, {
          harmonicity: 4,
          modulationIndex: 2.2,
          envelope: { attack: 0.002, decay: 0.7, sustain: 0, release: 0.8 },
          modulationEnvelope: { attack: 0.001, decay: 0.12, sustain: 0, release: 0.2 },
        }, 0.13, 0.18);
      default: // 'soft': rounded whistle-like sine
        return make(Tone.Synth, {
          oscillator: { type: 'sine' },
          envelope: { attack: 0.03, decay: 0.5, sustain: 0.25, release: 0.7 },
        }, 0.17, 0.28);
    }
  }

  // ------------------------------------------------------------- control

  /** Start (or crossfade to) a theme. Safe to call repeatedly. */
  play(themeId) {
    if (!THEMES[themeId]) {
      console.warn(`[audio] unknown music theme "${themeId}"`);
      return;
    }
    if (this.playing && themeId === this.themeId) return;
    this._build();
    const token = ++this._token;
    const wasPlaying = this.playing;
    this.playing = true;
    this.themeId = themeId;

    const begin = () => {
      if (token !== this._token) return;
      this._startTheme(themeId);
    };
    if (wasPlaying) {
      this._fade(0, FADE * 0.6);
      setTimeout(begin, FADE * 600 + 60);
    } else {
      begin();
    }
  }

  stop(fade = FADE) {
    if (!this.built || !this.playing) {
      this.playing = false;
      this.themeId = null;
      return;
    }
    const token = ++this._token;
    this.playing = false;
    this.themeId = null;
    this._fade(0, fade);
    setTimeout(() => {
      if (token !== this._token) return;
      this._halt();
    }, fade * 1000 + 80);
  }

  _fade(to, seconds) {
    const g = this.out.gain;
    const now = Tone.now();
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(to, now + seconds);
  }

  _halt() {
    const transport = Tone.getTransport();
    if (this.loop) {
      this.loop.dispose();
      this.loop = null;
    }
    transport.stop();
    transport.position = 0;
    this.keys.releaseAll();
    this.pad.releaseAll();
    this._stopAmbience();
  }

  _startTheme(themeId) {
    const theme = THEMES[themeId];
    this._halt();
    this.theme = theme;

    const transport = Tone.getTransport();
    transport.bpm.value = theme.bpm;
    transport.timeSignature = 4;

    if (this._lead) this._lead.dispose();
    this._lead = this._buildLead(theme.lead);
    this.lofi.frequency.value = theme.lowpass;
    this.send.gain.value = theme.reverb;
    this.padGain.gain.value = 0.05 * theme.padLevel;

    // Pre-parse the chord charts once per theme.
    this._charts = {};
    for (const [name, bars] of Object.entries(theme.sections)) {
      this._charts[name] = bars.map(parseBar);
    }
    this._rng = mulberry32((Math.random() * 2 ** 32) >>> 0);
    this._motifs = {};
    this._formIndex = 0;
    this._barInSection = 0;
    this._stepIndex = 0;
    this._queue = null;
    this._section = null;

    this._startAmbience(theme);
    this.loop = new Tone.Loop((time) => this._step(time), '16n');
    this.loop.start(0);
    transport.start('+0.08');
    this._fade(1, FADE);
  }

  // ---------------------------------------------------------- composing

  _nextSection() {
    const { theme } = this;
    const rng = this._rng;
    const slot = theme.form[this._formIndex];
    this._formIndex += 1;
    if (this._formIndex >= theme.form.length) {
      this._formIndex = theme.loopFrom;
      this._motifs = {}; // fresh melodies each time round the form
    }
    const bars = this._charts[slot.s];
    const drums = DRUMS[theme.drums];

    // One motif per section letter, so A sounds like A when it comes back.
    if (!this._motifs[slot.s]) this._motifs[slot.s] = this._makeMotif(rng);

    this._section = {
      bars,
      layers: slot.L,
      keyPattern: pick(rng, KEY_PATTERNS),
      bassBusy: chance(rng, 0.5),
      kick: chance(rng, 0.3) ? [...drums.kick, 14] : drums.kick,
      ghostHats: chance(rng, 0.6),
      melody: slot.L.includes('l') ? this._makeMelody(bars, this._motifs[slot.s], rng) : [],
    };
  }

  _makeMotif(rng) {
    const rhythm = pick(rng, RHYTHMS[this.theme.rhythm]);
    let walk = 0;
    return {
      start: 0.35 + rng() * 0.3,
      notes: rhythm.map(([step, len]) => {
        walk += pick(rng, [-2, -1, -1, 0, 1, 1, 2]);
        walk = clamp(walk, -4, 4);
        return { step, len, walk };
      }),
    };
  }

  /** Turn a motif into concrete notes that agree with the chords under them. */
  _makeMelody(bars, motif, rng) {
    const { theme } = this;
    const [lo, hi] = theme.leadRange;
    const pool = [];
    for (let m = lo; m <= hi; m++) {
      if (theme.scale.includes((m - theme.tonic + 120) % 12)) pool.push(m);
    }
    const base = Math.floor(pool.length * motif.start);
    const out = [];
    const phrases = Math.ceil(bars.length / 2);
    for (let p = 0; p < phrases; p++) {
      motif.notes.forEach((n, i) => {
        const bar = p * 2 + Math.floor(n.step / 16);
        if (bar >= bars.length) return;
        const step = n.step % 16;
        let idx = base + n.walk;
        // Answer phrases bend the tail of the motif instead of repeating it.
        if (p % 2 === 1 && i >= motif.notes.length - 2) idx += pick(rng, [-2, -1, 1, 2]);
        let midi = pool[clamp(idx, 0, pool.length - 1)];

        const slot = bars[bar].find((c) => step >= c.start && step < c.start + c.span);
        const tones = slot.chord.tones;
        const pc = (x) => ((x % 12) + 12) % 12;
        const isTone = tones.has(pc(midi));
        const rubs = tones.has(pc(midi + 1)) || tones.has(pc(midi - 1));
        // Land on chord tones on strong beats, and never sit a semitone off one.
        if (!isTone && (step % 4 === 0 || rubs)) {
          for (const d of [1, -1, 2, -2, 3, -3]) {
            if (tones.has(pc(midi + d))) {
              midi += d;
              break;
            }
          }
        }
        out.push({ bar, step, len: n.len, midi, vel: 0.45 + rng() * 0.3 });
      });
    }
    return out;
  }

  // ---------------------------------------------------------- performing

  /** Runs every sixteenth: composes a bar on the downbeat, then plays it
   *  step by step so nothing is ever scheduled far ahead of the music. */
  _step(time) {
    if (!this.theme) return;
    if (this._stepIndex === 0) this._queue = this._composeBar();
    const events = this._queue[this._stepIndex];
    this._stepIndex = (this._stepIndex + 1) % 16;
    // After a long frame hitch the clock replays the steps it missed, all
    // overdue. Skip those: late notes would pile up on the same instant.
    if (time < this.core.ctx.currentTime - 0.01) return;
    for (const fn of events) {
      try {
        fn(time);
      } catch (err) {
        // One bad note must never take the game down with it.
        if (!this._warned) console.warn('[audio] music step skipped', err);
        this._warned = true;
      }
    }
  }

  _composeBar() {
    const { theme } = this;
    if (this._barInSection === 0) this._nextSection();
    const sec = this._section;
    const barIndex = this._barInSection;
    const bar = sec.bars[barIndex];
    const nextBar = sec.bars[(barIndex + 1) % sec.bars.length];
    const lastBar = barIndex === sec.bars.length - 1;
    const s16 = 60 / theme.bpm / 4;
    const L = sec.layers;

    // Swing delays the off sixteenths; a touch of jitter keeps it human.
    const queue = Array.from({ length: 16 }, () => []);
    const on = (step, fn, loose = 0.006) => {
      const late = (step % 2 ? theme.swing * s16 : 0) + Math.random() * loose;
      queue[step].push((t) => fn(t + late));
    };

    for (const { chord, start, span } of bar) {
      if (L.includes('k')) {
        const hits = span === 16 ? sec.keyPattern : [0];
        hits.forEach((h, i) => {
          const until = i + 1 < hits.length ? hits[i + 1] : span;
          const dur = Math.max(0.25, (until - h) * s16 * 0.95);
          const vel = (i === 0 ? 0.62 : 0.42) + Math.random() * 0.12;
          // Roll the chord from the bottom up like a lazy hand.
          on(start + h, (t) => {
            chord.voicing.forEach((midi, n) => {
              this.keys.triggerAttackRelease(mtof(midi), dur, t + n * rand(0.012, 0.026), vel - n * 0.03);
            });
          }, 0.004);
        });
      }

      if (L.includes('p')) {
        const notes = chord.voicing.slice(0, 4).map((m) => mtof(m + 12));
        on(start, (t) => this.pad.triggerAttackRelease(notes, span * s16 * 0.9, t, 0.5), 0);
      }

      if (L.includes('b')) {
        const root = mtof(chord.bass);
        const bass = (step, freq, len, vel) =>
          on(step, (t) => this.bass.triggerAttackRelease(freq, s16 * len, t, vel), 0);
        if (span === 16) {
          bass(0, root, 5.5, 0.8);
          if (sec.bassBusy) {
            bass(7, root, 1.6, 0.55);
            bass(10, mtof(chord.bass + 7), 3, 0.65);
          } else {
            bass(10, root, 3.5, 0.68);
          }
          // Walk up into the next chord.
          const target = nextBar[0].chord.bass;
          if (target !== chord.bass) bass(14, mtof(target - 2), 1.4, 0.5);
        } else {
          bass(start, root, span - 2.5, 0.75);
        }
      }
    }

    if (L.includes('l') && this._lead) {
      const lead = this._lead.synth;
      for (const n of sec.melody) {
        if (n.bar !== barIndex) continue;
        on(n.step, (t) => lead.triggerAttackRelease(mtof(n.midi), n.len * s16 * 0.9, t, n.vel), 0.012);
      }
    }

    if (L.includes('d')) {
      const grid = DRUMS[theme.drums];
      for (const step of sec.kick) {
        const soft = step === 14 ? 0.55 : 1;
        on(step, (t) => {
          this.kick.triggerAttackRelease(50, 0.3, t, 0.85 * soft);
          // Sidechain pump: dip the music under each kick.
          const g = this.duck.gain;
          g.setValueAtTime(1, t);
          g.linearRampToValueAtTime(0.62, t + 0.012);
          g.linearRampToValueAtTime(1, t + 0.24);
        }, 0.003);
      }
      for (const step of grid.snare) {
        const vel = 0.7 + Math.random() * 0.15;
        on(step, (t) => {
          // The snare drags slightly behind the beat.
          this.snare.triggerAttackRelease(0.16, t + 0.012, vel);
          this.snareBody.triggerAttackRelease(185, 0.1, t + 0.012, 0.6);
        }, 0.004);
      }
      if (lastBar && Math.random() < 0.6) {
        on(15, (t) => this.snare.triggerAttackRelease(0.08, t, 0.28));
      }
      for (const [step, vel] of grid.hat) {
        const v = vel * (0.8 + Math.random() * 0.3);
        on(step, (t) => this.hat.triggerAttackRelease(0.04, t, v));
        if (sec.ghostHats && Math.random() < 0.22) {
          on(step + 1, (t) => this.hat.triggerAttackRelease(0.03, t, vel * 0.4));
        }
      }
      if (grid.sleigh) {
        for (const [step, vel] of grid.sleigh) {
          on(step, (t) => {
            this.sleigh.triggerAttackRelease(0.09, t, vel * 0.8);
            this.sleigh.triggerAttackRelease(0.06, t + 0.034, vel * 0.45);
          }, 0.004);
        }
      }
    } else if (theme.drums === 'sleigh' && L.includes('k')) {
      // Christmas keeps a quiet jingle going even in the drumless sections.
      for (const step of [0, 4, 8, 12]) {
        on(step, (t) => this.sleigh.triggerAttackRelease(0.09, t, 0.4), 0.004);
      }
    }

    if (theme.ambience === 'birds' && Math.random() < 0.35) {
      on(Math.floor(Math.random() * 14), (t) => this._chirp(t), 0.1);
    }

    this._barInSection = (barIndex + 1) % sec.bars.length;
    return queue;
  }

  // ------------------------------------------------------------ ambience

  _startAmbience(theme) {
    const { core } = this;
    const ctx = core.ctx;
    const track = (...nodes) => this._ambient.push(...nodes);

    // Vinyl crackle: a looped buffer of hiss with random little pops.
    const seconds = 7;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const d = buf.getChannelData(0);
    const popRate = (theme.ambience === 'fire' ? 26 : 12) / ctx.sampleRate;
    let pop = 0;
    for (let i = 0; i < d.length; i++) {
      if (Math.random() < popRate) pop = (Math.random() * 2 - 1) * (0.15 + Math.random() ** 3 * 0.85);
      d[i] = (Math.random() * 2 - 1) * 0.012 + pop;
      pop *= 0.82;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = theme.ambience === 'fire' ? 500 : 1100;
    const g = ctx.createGain();
    g.gain.value = 0.11 * theme.crackle;
    src.connect(hp);
    hp.connect(g);
    Tone.connect(g, this.out);
    src.start();
    track(src, hp, g);

    if (theme.ambience === 'wind') {
      // High-altitude wind: band-passed noise that slowly swells and shifts.
      const wind = core.noiseSource();
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 520;
      bp.Q.value = 0.9;
      const wg = ctx.createGain();
      wg.gain.value = 0.035;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.11;
      const lfoToFreq = ctx.createGain();
      lfoToFreq.gain.value = 260;
      const lfoToGain = ctx.createGain();
      lfoToGain.gain.value = 0.02;
      lfo.connect(lfoToFreq);
      lfoToFreq.connect(bp.frequency);
      lfo.connect(lfoToGain);
      lfoToGain.connect(wg.gain);
      wind.connect(bp);
      bp.connect(wg);
      Tone.connect(wg, this.out);
      wind.start();
      lfo.start();
      track(wind, bp, wg, lfo, lfoToFreq, lfoToGain);
    }
  }

  _stopAmbience() {
    for (const node of this._ambient) {
      try {
        node.stop?.();
      } catch {
        /* never started */
      }
      node.disconnect();
    }
    this._ambient = [];
  }

  /** A couple of distant songbird tweets (Classic Green). */
  _chirp(time) {
    const ctx = this.core.ctx;
    const g = ctx.createGain();
    g.gain.value = 0.028;
    const pan = ctx.createStereoPanner();
    pan.pan.value = rand(-0.8, 0.8);
    g.connect(pan);
    Tone.connect(pan, this.out);
    const base = rand(2600, 4200);
    const count = 2 + Math.floor(Math.random() * 3);
    let t = time;
    for (let i = 0; i < count; i++) {
      const o = ctx.createOscillator();
      const e = ctx.createGain();
      const f = base * rand(0.9, 1.15);
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f * rand(1.15, 1.5), t + 0.05);
      e.gain.setValueAtTime(0.0001, t);
      e.gain.linearRampToValueAtTime(1, t + 0.012);
      e.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      o.connect(e);
      e.connect(g);
      o.start(t);
      o.stop(t + 0.09);
      t += rand(0.09, 0.16);
    }
    setTimeout(() => {
      g.disconnect();
      pan.disconnect();
    }, (t - ctx.currentTime + 0.5) * 1000);
  }
}
