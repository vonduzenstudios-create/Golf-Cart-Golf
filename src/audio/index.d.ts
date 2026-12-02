export type MusicTheme = 'menu' | 'green' | 'sky' | 'christmas';
export type VolumeBus = 'master' | 'music' | 'sfx';
export type HornId =
  | 'beep' | 'aooga' | 'clown' | 'truck' | 'duck' | 'cucaracha' | 'sleigh' | 'laser';
export type SoundName =
  | 'hit' | 'bump' | 'boost' | 'jump' | 'flip' | 'land'
  | 'hole' | 'cheer' | 'splash' | 'thunder' | 'oob' | 'stroke' | 'turn' | 'ready' | 'countdown' | 'win'
  | 'click' | 'hover' | 'confirm' | 'back' | 'error'
  | 'horn';

export interface PlayOptions {
  /** 0..1, scales impact sounds (hit, bump, land, cheer, splash). Default 0.6. */
  intensity?: number;
  /** Extra gain multiplier. Default 1. */
  volume?: number;
  /** -1 (left) .. 1 (right). Default 0. */
  pan?: number;
  /** Seconds to wait before the sound starts. */
  delay?: number;
  /** Horn id, for play('horn'). */
  type?: HornId;
  /** For 'countdown': the long "go" beep. */
  final?: boolean;
}

export interface EngineOptions {
  /** 0..1 pedal position. Defaults to following speed. */
  throttle?: number;
  /** Also drives the held boost roar when provided. */
  boosting?: boolean;
  airborne?: boolean;
  /** Which cart. Default 'local'. */
  id?: string;
  volume?: number;
  pan?: number;
}

export interface LoopOptions {
  id?: string;
  volume?: number;
  pan?: number;
}

export type WeatherSound = 'clear' | 'rain' | 'snow' | 'wind' | 'fog';

export interface WeatherOptions {
  /** 0..1, how hard the wind is blowing right now. */
  wind?: number;
  /** 0..1, muffles the whole mix and adds the lake rumble and bubbles. */
  underwater?: number;
}

export interface AudioManager {
  readonly unlocked: boolean;
  readonly horns: ReadonlyArray<{ id: HornId; name: string }>;
  readonly themes: ReadonlyArray<{ id: MusicTheme; name: string }>;
  readonly sounds: ReadonlyArray<SoundName>;
  readonly weathers: ReadonlyArray<WeatherSound>;
  readonly currentMusic: MusicTheme | null;
  readonly muted: boolean;
  readonly analyser: AnalyserNode | null;

  init(options?: { pauseWhenHidden?: boolean }): this;
  unlock(): Promise<boolean>;
  onUnlock(fn: () => void): void;

  play(name: SoundName, opts?: PlayOptions): number;
  playHorn(id?: HornId, opts?: { volume?: number; pan?: number }): number;

  setEngine(speed: number, opts?: EngineOptions): void;
  stopEngine(id?: string): void;
  setBoost(on: boolean, id?: string, opts?: { volume?: number; pan?: number }): void;
  setBallRoll(speed: number, opts?: LoopOptions): void;
  setWeather(id: WeatherSound, opts?: WeatherOptions): void;
  stopAllLoops(): void;

  playMusic(theme: MusicTheme): void;
  stopMusic(): void;

  setVolume(bus: VolumeBus, value: number): void;
  getVolume(bus: VolumeBus): number;
  setMuted(muted: boolean): void;
  toggleMute(): boolean;
}

export const audio: AudioManager;
export default audio;
