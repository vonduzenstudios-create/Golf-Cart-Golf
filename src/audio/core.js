// Audio graph backbone: context, buses, shared buffers, volume state.
//
//   music ─┐
//          ├─> master ─> muffle ─> limiter ─> analyser ─> speakers
//   sfx ───┘
//
// Nothing here is created until build() runs, which happens on the first
// user gesture, so importing the module never touches the AudioContext.

import * as Tone from 'tone';
import { clamp } from './util.js';

const STORE_KEY = 'gcg.audio.v1';
const DEFAULTS = { master: 0.8, music: 0.6, sfx: 0.85, muted: false };

function loadSettings() {
  try {
    const raw = globalThis.localStorage?.getItem(STORE_KEY);
    if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    /* storage can be blocked; fall through to defaults */
  }
  return { ...DEFAULTS };
}

export class AudioCore {
  constructor() {
    this.ready = false;
    this.settings = loadSettings();
    /** @type {AudioContext} */
    this.ctx = null;
  }

  build() {
    if (this.ready) return;
    const ctx = Tone.getContext().rawContext;
    this.ctx = ctx;

    this.master = ctx.createGain();
    this.musicBus = ctx.createGain();
    this.sfxBus = ctx.createGain();

    // Safety limiter so stacked impacts never clip.
    this.limiter = ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -10;
    this.limiter.knee.value = 8;
    this.limiter.ratio.value = 14;
    this.limiter.attack.value = 0.003;
    this.limiter.release.value = 0.18;

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 2048;

    // Wide open normally; closes down to a dull thud when the camera goes under water.
    this.muffle = ctx.createBiquadFilter();
    this.muffle.type = 'lowpass';
    this.muffle.frequency.value = 20000;
    this.muffle.Q.value = 0.5;

    this.musicBus.connect(this.master);
    this.sfxBus.connect(this.master);
    this.master.connect(this.muffle);
    this.muffle.connect(this.limiter);
    this.limiter.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    // Shared white-noise buffer (2 s, looped by whoever needs it).
    this.noiseBuffer = this.makeNoise(2);

    // One small room reverb shared by all sound effects.
    this.sfxReverb = ctx.createConvolver();
    this.sfxReverb.buffer = this.makeImpulse(1.6, 2.6);
    const wet = ctx.createGain();
    wet.gain.value = 0.9;
    this.sfxReverb.connect(wet);
    wet.connect(this.sfxBus);

    this.ready = true;
    this.applyVolumes(0);
  }

  get now() {
    return this.ctx.currentTime;
  }

  makeNoise(seconds) {
    const ctx = this.ctx;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  /** Synthetic reverb impulse: stereo noise with an exponential tail. */
  makeImpulse(seconds, decay) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        // Darken the tail a little as it decays.
        const white = Math.random() * 2 - 1;
        lp += (white - lp) * (0.75 - 0.5 * t);
        d[i] = lp * Math.pow(1 - t, decay);
      }
    }
    return buf;
  }

  /** 0 = clear air, 1 = head under water. */
  setMuffle(amount) {
    if (!this.ready) return;
    const a = clamp(amount);
    if (a === this._muffle) return;
    this._muffle = a;
    this.muffle.frequency.setTargetAtTime(20000 * Math.pow(650 / 20000, a), this.ctx.currentTime, 0.08);
  }

  /** Looping noise source; caller connects and starts it. */
  noiseSource() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    return src;
  }

  setVolume(bus, value) {
    if (!(bus in DEFAULTS) || bus === 'muted') return;
    this.settings[bus] = clamp(Number(value) || 0);
    this.save();
    this.applyVolumes();
  }

  setMuted(muted) {
    this.settings.muted = !!muted;
    this.save();
    this.applyVolumes();
  }

  applyVolumes(ramp = 0.05) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const s = this.settings;
    // Squared for a more natural-feeling slider.
    const set = (param, v) => {
      if (ramp > 0) param.setTargetAtTime(v, t, ramp);
      else param.setValueAtTime(v, t);
    };
    set(this.master.gain, s.muted ? 0 : s.master * s.master);
    set(this.musicBus.gain, s.music * s.music);
    set(this.sfxBus.gain, s.sfx * s.sfx);
  }

  save() {
    try {
      globalThis.localStorage?.setItem(STORE_KEY, JSON.stringify(this.settings));
    } catch {
      /* ignore */
    }
  }
}
