// A match is a run of holes with a scorecard. The server runs one per room; solo play runs one in the browser.
import { Game } from './sim.js';
import { COURSES } from './courses/index.js';
import { RULES, DT, IN } from './constants.js';
import { resolveWeather, cleanChoice } from './weather.js';
import { isNight } from './lighting.js';

export const decodeInput = (a) => ({
  throttle: clampN(a[0]), steer: clampN(a[1]), pitch: clampN(a[2]), roll: clampN(a[3]),
  jump: !!(a[4] & IN.JUMP), boost: !!(a[4] & IN.BOOST), brake: !!(a[4] & IN.BRAKE), horn: !!(a[4] & IN.HORN), reset: !!(a[4] & IN.RESET), lineup: !!(a[4] & IN.LINEUP),
});
export const encodeInput = (i) => [
  Math.round(i.throttle * 100) / 100, Math.round(i.steer * 100) / 100, Math.round(i.pitch * 100) / 100, Math.round(i.roll * 100) / 100,
  (i.jump ? IN.JUMP : 0) | (i.boost ? IN.BOOST : 0) | (i.brake ? IN.BRAKE : 0) | (i.horn ? IN.HORN : 0) | (i.reset ? IN.RESET : 0) | (i.lineup ? IN.LINEUP : 0),
];
function clampN(v) { v = Number(v); return Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0; }

export class Match {
  /** players: [{ id, slot }], holes: course indices, weather: a WEATHER_CHOICES entry, emit(msg): receives protocol messages. */
  constructor({ mode, players, holes, weather, lighting, emit }) {
    this.mode = mode;
    this.weather = cleanChoice(weather);
    this.night = isNight(lighting);
    this.players = players.map((p) => ({ ...p }));
    this.holes = holes && holes.length ? holes.filter((i) => COURSES[i]) : COURSES.map((_, i) => i);
    this.emit = emit;
    this.index = -1;
    this.card = {}; // id -> per-hole score (strokes in classic/solo, 1 or 0 hole wins in chaos)
    for (const p of this.players) this.card[p.id] = [];
    this.game = null;
    this.over = false;
    this.intermission = 0;
  }

  start() { this.startHole(0); }

  startHole(i) {
    if (this.game) this.game.free();
    this.index = i;
    const course = COURSES[this.holes[i]];
    const wx = resolveWeather(this.weather, course.id);
    this.game = new Game(course, { mode: this.mode, authoritative: true, weather: wx });
    for (const p of this.players) this.game.addPlayer(p.id, p.slot);
    this.intermission = 0;
    this.emit({ t: 'hole', i, n: this.holes.length, course: course.id, mode: this.mode, wx, night: this.night, card: this.card });
  }

  removePlayer(id) {
    this.players = this.players.filter((p) => p.id !== id);
    if (this.game) this.game.removePlayer(id);
    if (!this.players.length) this.over = true;
  }

  step() {
    if (this.over || !this.game) return;
    const g = this.game;
    g.step();
    if (g.events.length) {
      const ev = g.events.splice(0);
      this.emit({ t: 'ev', e: ev });
      if (ev.some((e) => e.t === 'holeDone')) this.finishHole();
    }
    if (this.intermission > 0) {
      this.intermission -= DT;
      if (this.intermission <= 0) {
        if (this.index + 1 < this.holes.length) this.startHole(this.index + 1);
        else { this.over = true; this.emit({ t: 'matchEnd', card: this.card, mode: this.mode }); }
      }
    }
  }

  finishHole() {
    const r = this.game.rules;
    for (const p of this.players) {
      const col = this.card[p.id];
      if (this.mode === 'chaos') col[this.index] = r.winner === p.id ? 1 : 0;
      else col[this.index] = r.done[p.id] === 1 ? r.strokes[p.id] || 0 : RULES.maxStrokes + 1;
    }
    this.intermission = RULES.holeEndDelay;
    this.emit({ t: 'holeEnd', i: this.index, winner: r.winner, card: this.card, last: this.index + 1 >= this.holes.length });
  }
}
