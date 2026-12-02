// Horn sounds made with raw WebAudio. This is a small fallback so the cart
// module works alone; the game's audio module can take over (same horn ids).

let sharedContext = null;

function getContext() {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedContext) sharedContext = new Ctor();
  if (sharedContext.state === 'suspended') sharedContext.resume().catch(() => {});
  return sharedContext;
}

function tone(ctx, out, { type = 'square', freq = 440, to = null, start = 0, dur = 0.2, gain = 0.2, attack = 0.01, release = 0.05, filter = null, vibrato = 0 }) {
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to) {
    const points = Array.isArray(to) ? to : [to];
    points.forEach((f, i) => osc.frequency.exponentialRampToValueAtTime(f, t0 + (dur * (i + 1)) / points.length));
  }
  if (vibrato) {
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = vibrato;
    depth.gain.value = freq * 0.03;
    lfo.connect(depth).connect(osc.frequency);
    lfo.start(t0);
    lfo.stop(t0 + dur + release);
  }
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + attack);
  amp.gain.setValueAtTime(gain, t0 + Math.max(attack, dur - release));
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + release);
  let node = osc;
  if (filter) {
    const f = ctx.createBiquadFilter();
    f.type = filter.type || 'lowpass';
    f.frequency.setValueAtTime(filter.freq, t0);
    if (filter.to) f.frequency.exponentialRampToValueAtTime(filter.to, t0 + dur);
    f.Q.value = filter.q ?? 1;
    node.connect(f);
    node = f;
  }
  node.connect(amp).connect(out);
  osc.start(t0);
  osc.stop(t0 + dur + release + 0.02);
}

const lp = (freq) => ({ type: 'lowpass', freq });

// Each horn schedules its notes and returns its length in seconds.
const HORNS = {
  beep(ctx, out) {
    for (const start of [0, 0.22]) {
      tone(ctx, out, { type: 'square', freq: 440, start, dur: 0.14, gain: 0.12, filter: lp(2400) });
      tone(ctx, out, { type: 'square', freq: 554, start, dur: 0.14, gain: 0.1, filter: lp(2400) });
    }
    return 0.45;
  },
  aooga(ctx, out) {
    tone(ctx, out, { type: 'sawtooth', freq: 250, to: [520, 500, 300], dur: 0.8, gain: 0.2, attack: 0.04, filter: { type: 'bandpass', freq: 900, q: 1.2 }, vibrato: 28 });
    tone(ctx, out, { type: 'square', freq: 125, to: [260, 250, 150], dur: 0.8, gain: 0.08, filter: lp(1200) });
    return 0.9;
  },
  clown(ctx, out) {
    for (const [start, f] of [[0, 392], [0.24, 330]]) {
      tone(ctx, out, { type: 'sawtooth', freq: f * 1.12, to: f, start, dur: 0.17, gain: 0.2, filter: { type: 'bandpass', freq: 1100, to: 700, q: 2.5 } });
    }
    return 0.5;
  },
  truck(ctx, out) {
    for (const f of [147, 185, 220]) {
      tone(ctx, out, { type: 'sawtooth', freq: f, dur: 0.9, gain: 0.13, attack: 0.05, release: 0.15, filter: lp(1500) });
    }
    return 1.1;
  },
  duck(ctx, out) {
    for (const start of [0, 0.2]) {
      tone(ctx, out, { type: 'sawtooth', freq: 330, to: 230, start, dur: 0.13, gain: 0.25, filter: { type: 'bandpass', freq: 1900, to: 900, q: 5 } });
    }
    return 0.42;
  },
  cucaracha(ctx, out) {
    // a traditional folk tune
    const notes = [[262, 0.1], [262, 0.1], [262, 0.1], [349, 0.3], [440, 0.2], [262, 0.1], [262, 0.1], [262, 0.1], [349, 0.3], [440, 0.3]];
    let t = 0;
    for (const [f, d] of notes) {
      tone(ctx, out, { type: 'square', freq: f, start: t, dur: d * 0.85, gain: 0.11, filter: lp(2600) });
      tone(ctx, out, { type: 'square', freq: f * 1.5, start: t, dur: d * 0.85, gain: 0.05, filter: lp(2600) });
      t += d + 0.02;
    }
    return t + 0.1;
  },
  sleigh(ctx, out) {
    for (let i = 0; i < 6; i++) {
      const start = i * 0.13;
      for (const f of [2637, 3520, 4186, 5274]) {
        tone(ctx, out, { type: 'sine', freq: f * (1 + (i % 2) * 0.012), start, dur: 0.03, gain: 0.05, attack: 0.002, release: 0.12 });
      }
    }
    return 0.95;
  },
  laser(ctx, out) {
    for (const start of [0, 0.16]) {
      tone(ctx, out, { type: 'sawtooth', freq: 1900, to: 180, start, dur: 0.14, gain: 0.13, attack: 0.003, filter: lp(4000) });
    }
    return 0.4;
  },
};

export const HORN_IDS = Object.freeze(Object.keys(HORNS));

/**
 * Plays a horn. Must be called after a user gesture (browser autoplay rule).
 * @param {string|{horn: string}} hornOrConfig horn id or a cart config
 * @param {AudioContext} [audioContext] defaults to a shared one
 * @param {AudioNode} [destination] defaults to the context output
 * @param {number} [volume]
 * @returns {number} duration in seconds, 0 if nothing played
 */
export function playHorn(hornOrConfig, audioContext, destination, volume = 1) {
  const id = typeof hornOrConfig === 'string' ? hornOrConfig : hornOrConfig?.horn;
  const horn = HORNS[id] || HORNS.beep;
  const ctx = audioContext || getContext();
  if (!ctx) return 0;
  const out = ctx.createGain();
  out.gain.value = 0.8 * volume;
  out.connect(destination || ctx.destination);
  const dur = horn(ctx, out);
  setTimeout(() => out.disconnect(), (dur + 0.5) * 1000);
  return dur;
}
