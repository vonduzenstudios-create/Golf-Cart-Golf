# Audio

All sound in Golf Cart Golf is synthesized in code with Tone.js and the Web Audio API. There are no audio files.

To audition everything, run `npm run dev` and open `/audio-demo.html`.

## Use

```js
import { audio } from './audio/index.js';

audio.init();              // once at startup; unlocks on the first click, tap or key press
audio.playMusic('menu');   // queued until unlocked, then starts
```

Calls made before the browser allows sound are safe no-ops (music is remembered and starts on unlock), so game code never has to check.

### Music

```js
audio.playMusic('green');  // 'menu' | 'green' | 'sky' | 'christmas', crossfades
audio.stopMusic();
```

### One-shot effects

```js
audio.play('hit', { intensity: 0.8 });           // intensity 0..1
audio.play('bump', { intensity: 0.4, pan: -0.5 }); // pan -1 (left) .. 1 (right)
audio.play('countdown', { final: true });
audio.playHorn('aooga');                           // or audio.play('horn', { type: 'aooga' })
```

| Group | Names |
| --- | --- |
| Cart | `hit` `bump` `boost` `jump` `flip` `land` |
| Course | `hole` `cheer` `splash` `oob` |
| Match | `stroke` `turn` `ready` `countdown` `win` |
| Interface | `click` `hover` `confirm` `back` `error` |
| Horns | `beep` `aooga` `clown` `truck` `duck` `cucaracha` `sleigh` `laser` |

`intensity` shapes `hit`, `bump`, `land`, `cheer` and `splash`. A good mapping for impacts is `clamp(impactSpeed / topSpeed, 0, 1)`. Repeats of the same sound within a few hundredths of a second are dropped, so it is fine to call `play('hit')` from every physics contact.

Unknown names return 0 and do nothing.

### Per-frame voices

```js
// every frame, for the local cart
audio.setEngine(speed / topSpeed, { throttle, boosting, airborne });

// remote carts: give each an id and place it with volume and pan
audio.setEngine(s, { id: playerId, volume: 0.5, pan: 0.3 });
audio.stopEngine(playerId);       // when a cart leaves

// every frame per ball; pass 0 when it is in the air or at rest
audio.setBallRoll(ballSpeed / maxBallSpeed, { id: ballId });

// every frame: weather bed. wind is how hard it is blowing right now (0..1);
// underwater (0..1) muffles the whole mix and adds a lake rumble with bubbles
audio.setWeather('rain', { wind: 0.4, underwater: 0 });   // clear | rain | snow | wind | fog
audio.play('thunder', { intensity: 0.7, delay: 1.2 });

audio.stopAllLoops();             // leaving a hole (also stops the weather)
```

`boosting` drives the held boost roar and fires the ignition whoosh on the frame it turns on. `setBoost(on, id)` does the same without touching the engine.

### Volume

```js
audio.setVolume('music', 0.5);    // 'master' | 'music' | 'sfx', 0..1, saved to localStorage
audio.getVolume('sfx');
audio.setMuted(true);
audio.toggleMute();
```

## Files

| File | What it holds |
| --- | --- |
| `index.js` | The public `audio` object |
| `core.js` | Context, buses, limiter, volume settings |
| `music.js` | The generative lo-fi player |
| `themes.js` | Chords, drum feels, forms and voices for each theme |
| `sfx.js` | One-shot effects |
| `horns.js` | Customizer horns |
| `loops.js` | Engine, boost and ball-roll voices |
| `synth.js` | Small oscillator and noise helpers |
| `demo/` | The sound booth page |

## Adding things

A new music theme is one entry in `THEMES` in `themes.js`: key, tempo, swing, chord sections, a form, a drum feel and a lead voice. A new effect is one function in `SFX` in `sfx.js`. A new horn is one entry in `HORNS` in `horns.js`.
