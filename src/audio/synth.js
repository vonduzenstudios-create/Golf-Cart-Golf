// Tiny one-shot building blocks on raw Web Audio nodes. Sound effects are
// short and fire constantly, so they avoid Tone's heavier wrappers.

import { clamp } from './util.js';

/**
 * Per-play output chain: gain -> pan -> sfx bus, with an optional reverb send.
 * Disconnects itself once the sound is over.
 */
export function voice(core, { volume = 1, pan = 0, reverb = 0 } = {}, seconds = 1) {
  const ctx = core.ctx;
  const out = ctx.createGain();
  out.gain.value = volume;
  let tail = out;
  if (pan) {
    const p = ctx.createStereoPanner();
    p.pan.value = clamp(pan, -1, 1);
    out.connect(p);
    tail = p;
  }
  tail.connect(core.sfxBus);
  let send = null;
  if (reverb > 0) {
    send = ctx.createGain();
    send.gain.value = reverb;
    tail.connect(send);
    send.connect(core.sfxReverb);
  }
  setTimeout(() => {
    out.disconnect();
    tail.disconnect();
    send?.disconnect();
  }, (seconds + 0.4) * 1000);
  return out;
}

/** Enveloped oscillator with an optional pitch glide. */
export function blip(ctx, dest, {
  type = 'sine', f0, f1 = 0, t, dur, glide = dur, peak = 0.5, attack = 0.004, detune = 0, hold = 0,
}) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.detune.value = detune;
  o.frequency.setValueAtTime(f0, t);
  if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + glide);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  if (hold) g.gain.setValueAtTime(peak, t + attack + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(dest);
  o.start(t);
  o.stop(t + dur + 0.03);
  return o;
}

/** Enveloped noise burst through one filter, with an optional cutoff sweep. */
export function burst(core, dest, {
  t, dur, peak = 0.5, attack = 0.003, type = 'bandpass', f0 = 1000, f1 = 0, Q = 1, hold = 0,
}) {
  const ctx = core.ctx;
  const src = core.noiseSource();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  f.type = type;
  f.Q.value = Q;
  f.frequency.setValueAtTime(f0, t);
  if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  if (hold) g.gain.setValueAtTime(peak, t + attack + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f);
  f.connect(g);
  g.connect(dest);
  // Random offset so repeated bursts never sound identical.
  src.start(t, Math.random() * 1.5);
  src.stop(t + dur + 0.03);
  return src;
}

/** A filter inserted in front of `dest`; returns the node to connect into. */
export function filter(ctx, dest, type, frequency, Q = 0.7) {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = frequency;
  f.Q.value = Q;
  f.connect(dest);
  return f;
}
