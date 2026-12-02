// Golf Cart Golf audio. Everything you hear is synthesized in code: there are
// no audio files anywhere in the project.
//
//   import { audio } from './audio/index.js';
//   audio.init();                              // once, at startup
//   audio.playMusic('green');                  // menu | green | sky | christmas
//   audio.play('hit', { intensity: 0.8 });     // one-shot effects
//   audio.setEngine(speed01, { throttle, boosting, airborne });  // every frame
//   audio.setBallRoll(speed01);                // every frame
//   audio.playHorn('aooga');
//   audio.setWeather('rain', { wind: 0.4, underwater: 0 });      // every frame
//   audio.setVolume('music', 0.5);
//
// Browsers only allow sound after a user gesture. init() listens for the
// first click, tap or key press and unlocks then; anything asked for earlier
// (like the menu music) starts at that moment. Calls made while locked are
// safe no-ops, so game code never needs to check.

import * as Tone from 'tone';
import { AudioCore } from './core.js';
import { Music } from './music.js';
import { SFX, MIN_GAP } from './sfx.js';
import { HORNS } from './horns.js';
import { EngineVoice, BoostVoice, RollVoice } from './loops.js';
import { WeatherAmbience, WEATHER_SOUNDS } from './weather.js';
import { THEMES, THEME_IDS } from './themes.js';
import { voice } from './synth.js';
import { clamp } from './util.js';

const GESTURES = ['pointerdown', 'keydown', 'touchend', 'mousedown'];
const LOCAL = 'local';

class AudioManager {
  constructor() {
    this.core = new AudioCore();
    this.music = new Music(this.core);
    this.unlocked = false;

    /** Horns the customizer can offer: [{ id, name }]. */
    this.horns = HORNS.map(({ id, name }) => ({ id, name }));
    /** Music themes: [{ id, name }]. */
    this.themes = THEME_IDS.map((id) => ({ id, name: THEMES[id].name }));
    /** Names accepted by play(). */
    this.sounds = [...Object.keys(SFX), 'horn'];

    this._pendingMusic = null;
    this._unlocking = null;
    this._listening = false;
    this._waiters = [];
    this._lastPlayed = {};
    this._engines = new Map();
    this._boosts = new Map();
    this._rolls = new Map();
    this._weather = null;
    /** Weather ambiences accepted by setWeather(). */
    this.weathers = [...WEATHER_SOUNDS];
    this._onGesture = () => {
      this.unlock();
    };
    this._onVisibility = () => this._handleVisibility();
  }

  // ------------------------------------------------------------- lifecycle

  /**
   * Call once at startup. Hooks the first user gesture to unlock audio and
   * pauses sound while the tab is hidden.
   * @param {{ pauseWhenHidden?: boolean }} [options]
   */
  init({ pauseWhenHidden = true } = {}) {
    if (this._listening || typeof window === 'undefined') return this;
    this._listening = true;
    this._pauseWhenHidden = pauseWhenHidden;
    for (const type of GESTURES) {
      window.addEventListener(type, this._onGesture, { capture: true, passive: true });
    }
    document.addEventListener('visibilitychange', this._onVisibility);
    return this;
  }

  /**
   * Start the audio context. Must run inside a user gesture the first time;
   * init() arranges that, but a "Play" button handler can also await this.
   * @returns {Promise<boolean>} true once sound is available
   */
  unlock() {
    if (this.unlocked) return Promise.resolve(true);
    if (this._unlocking) return this._unlocking;
    this._unlocking = (async () => {
      try {
        await Tone.start();
        this.core.build();
        this.unlocked = true;
        for (const type of GESTURES) {
          window.removeEventListener(type, this._onGesture, { capture: true });
        }
        if (this._pendingMusic) {
          this.music.play(this._pendingMusic);
          this._pendingMusic = null;
        }
        for (const fn of this._waiters.splice(0)) fn();
        return true;
      } catch (err) {
        console.warn('[audio] could not start audio', err);
        this._unlocking = null;
        return false;
      }
    })();
    return this._unlocking;
  }

  /** Run a callback once audio is unlocked (immediately if it already is). */
  onUnlock(fn) {
    if (this.unlocked) fn();
    else this._waiters.push(fn);
  }

  _handleVisibility() {
    if (!this.unlocked) return;
    const ctx = this.core.ctx;
    if (document.hidden) {
      if (this._pauseWhenHidden) ctx.suspend?.();
    } else if (ctx.state !== 'running') {
      ctx.resume?.();
    }
  }

  // ------------------------------------------------------------ one-shots

  /**
   * Play a one-shot sound effect.
   * @param {string} name one of audio.sounds
   * @param {{ intensity?: number, volume?: number, pan?: number, delay?: number,
   *           type?: string, final?: boolean }} [opts]
   *   intensity 0..1 scales impact sounds; pan -1 (left) .. 1 (right);
   *   delay in seconds; type picks the horn for 'horn'.
   * @returns {number} length of the sound in seconds (0 if it did not play)
   */
  play(name, opts = {}) {
    if (!this.unlocked) return 0;
    if (name === 'horn') return this.playHorn(opts.type, opts);
    const fn = SFX[name];
    if (!fn) return 0;
    const now = this.core.now;
    const gap = MIN_GAP[name] ?? 0.02;
    if (now - (this._lastPlayed[name] ?? -1) < gap) return 0;
    this._lastPlayed[name] = now;
    const intensity = clamp(opts.intensity ?? 0.6);
    return fn(this.core, now + 0.005 + (opts.delay ?? 0), intensity, opts);
  }

  /**
   * Sound a cart horn.
   * @param {string} [id] one of audio.horns; defaults to 'beep'
   * @param {{ volume?: number, pan?: number }} [opts]
   * @returns {number} length in seconds (0 if it did not play)
   */
  playHorn(id = 'beep', { volume = 1, pan = 0 } = {}) {
    if (!this.unlocked) return 0;
    const horn = HORNS.find((h) => h.id === id);
    if (!horn) return 0;
    const now = this.core.now;
    const key = `horn:${id}`;
    if (now - (this._lastPlayed[key] ?? -1) < 0.12) return 0;
    this._lastPlayed[key] = now;
    const out = voice(this.core, { volume: volume * 0.9, pan, reverb: 0.12 }, 2.2);
    return horn.play(this.core, out, now + 0.005);
  }

  // ----------------------------------------------------- continuous voices

  /**
   * Drive a cart's motor sound. Call every frame.
   * @param {number} speed 0 (stopped) .. 1 (top speed); boost may push past 1
   * @param {{ throttle?: number, boosting?: boolean, airborne?: boolean,
   *           id?: string, volume?: number, pan?: number }} [opts]
   *   id separates carts (default 'local'); use volume/pan to place remote
   *   carts by distance and direction.
   */
  setEngine(speed, opts = {}) {
    if (!this.unlocked) return;
    const id = opts.id ?? LOCAL;
    let engine = this._engines.get(id);
    if (!engine) {
      engine = new EngineVoice(this.core);
      this._engines.set(id, engine);
    }
    engine.set(speed, opts);
    if (opts.boosting !== undefined) this.setBoost(opts.boosting, id, opts);
  }

  /** Silence and free a cart's motor (and its boost). Omit id for the local cart. */
  stopEngine(id = LOCAL) {
    this._engines.get(id)?.stop();
    this._engines.delete(id);
    this._boosts.get(id)?.stop();
    this._boosts.delete(id);
  }

  /**
   * Held boost roar. The first frame it turns on also fires the 'boost'
   * ignition whoosh. setEngine({ boosting }) calls this for you.
   */
  setBoost(on, id = LOCAL, { volume = 1, pan = 0 } = {}) {
    if (!this.unlocked) return;
    let boost = this._boosts.get(id);
    if (!boost) {
      if (!on) return;
      boost = new BoostVoice(this.core);
      this._boosts.set(id, boost);
    }
    if (on && !boost.on) this.play('boost', { volume, pan });
    boost.set(on, { volume, pan });
  }

  /**
   * Rolling rumble for a ball. Call every frame with 0 when it is airborne
   * or at rest.
   * @param {number} speed 0..1
   * @param {{ id?: string, volume?: number, pan?: number }} [opts]
   */
  setBallRoll(speed, opts = {}) {
    if (!this.unlocked) return;
    const id = opts.id ?? 'ball';
    let roll = this._rolls.get(id);
    if (!roll) {
      if (!(speed > 0)) return;
      roll = new RollVoice(this.core);
      this._rolls.set(id, roll);
    }
    roll.set(speed, opts);
  }

  /**
   * Weather ambience bed. Call every frame; it crossfades when the id changes.
   * @param {'clear'|'rain'|'snow'|'wind'|'fog'} id
   * @param {{ wind?: number, underwater?: number }} [opts]
   *   wind 0..1 is how hard it is blowing right now (gusts included);
   *   underwater 0..1 muffles the whole mix and adds the lake rumble and bubbles.
   */
  setWeather(id, opts = {}) {
    if (!this.unlocked) return;
    if (!this._weather) this._weather = new WeatherAmbience(this.core);
    this._weather.set(WEATHER_SOUNDS.includes(id) ? id : 'clear', opts);
  }

  /** Stop every engine, boost, ball rumble and the weather (e.g. when leaving a hole). */
  stopAllLoops() {
    this._weather?.stop();
    for (const map of [this._engines, this._boosts, this._rolls]) {
      for (const v of map.values()) v.stop();
      map.clear();
    }
  }

  // ----------------------------------------------------------------- music

  /**
   * Start a music theme, crossfading from whatever is playing.
   * @param {'menu'|'green'|'sky'|'christmas'} theme
   */
  playMusic(theme) {
    if (!THEMES[theme]) {
      console.warn(`[audio] unknown music theme "${theme}"`);
      return;
    }
    if (!this.unlocked) {
      this._pendingMusic = theme;
      return;
    }
    this.music.play(theme);
  }

  stopMusic() {
    this._pendingMusic = null;
    if (this.unlocked) this.music.stop();
  }

  /** Id of the theme playing (or queued for unlock), else null. */
  get currentMusic() {
    return this.music.themeId ?? this._pendingMusic;
  }

  // ---------------------------------------------------------------- volume

  /**
   * @param {'master'|'music'|'sfx'} bus
   * @param {number} value 0..1. Saved to localStorage.
   */
  setVolume(bus, value) {
    this.core.setVolume(bus, value);
  }

  /** @param {'master'|'music'|'sfx'} bus */
  getVolume(bus) {
    return this.core.settings[bus];
  }

  setMuted(muted) {
    this.core.setMuted(muted);
  }

  get muted() {
    return this.core.settings.muted;
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  /** AnalyserNode on the final mix (for meters and visualizers), or null. */
  get analyser() {
    return this.core.analyser ?? null;
  }
}

export const audio = new AudioManager();
export default audio;
