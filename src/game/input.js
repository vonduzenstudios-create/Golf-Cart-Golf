// Keyboard, mouse and gamepad, merged into one input state per simulation tick.
const DEAD = 0.16;
const dz = (v) => (Math.abs(v) < DEAD ? 0 : (v - Math.sign(v) * DEAD) / (1 - DEAD));

export class Input {
  constructor(target) {
    this.keys = new Set();
    this.mouse = new Set();
    this.pressed = new Set(); // one-shot actions: cam, menu
    this.enabled = true;
    this.padPrev = [];
    this.usingPad = false;
    this.lineUntil = 0;
    const actions = { KeyV: 'cam', Escape: 'menu', KeyP: 'menu' };
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement) return;
      if (['Space', 'Tab', 'AltLeft', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (!e.repeat && e.code === 'KeyG') this.lineUp();
      if (!e.repeat && actions[e.code]) this.pressed.add(actions[e.code]);
      this.keys.add(e.code);
      this.usingPad = false;
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.keys.clear(); this.mouse.clear(); });
    target.addEventListener('mousedown', (e) => { this.mouse.add(e.button); });
    window.addEventListener('mouseup', (e) => this.mouse.delete(e.button));
    target.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  take(action) { const had = this.pressed.has(action); this.pressed.delete(action); return had; }
  /** Press the line-up button. It stays down for a few ticks, so a quick tap always reaches the simulation. */
  lineUp() { this.lineUntil = performance.now() + 120; }
  get scoreboard() { return this.keys.has('Tab') || this.padHeld(8); }
  padHeld(i) { const p = this.pad(); return !!(p && p.buttons[i] && p.buttons[i].pressed); }
  pad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) if (p && p.connected && p.buttons.length >= 10) return p;
    return null;
  }
  // Camera controls, read every render frame rather than every sim tick.
  // orbit: right stick left/right (-1..1). back: R3 pushed in, or X held (keyboard and mouse equivalent).
  camInput() {
    if (!this.enabled) return { orbit: 0, back: false };
    const p = this.pad();
    const orbit = p ? dz(p.axes[2] || 0) : 0;
    const back = this.keys.has('KeyX') || !!(p && p.buttons[11] && p.buttons[11].pressed);
    return { orbit, back };
  }
  // True when the latest sample has the player actually driving (not just stick drift past the pad deadzone).
  driving() {
    const o = this.last;
    if (!o) return false;
    return Math.abs(o.throttle) > 0.3 || Math.abs(o.steer) > 0.3 || Math.abs(o.roll) > 0.3 || o.boost || o.jump || o.brake;
  }
  sample() {
    const k = this.keys, m = this.mouse;
    const down = (...codes) => codes.some((c) => k.has(c));
    const out = {
      throttle: (down('KeyW', 'ArrowUp') ? 1 : 0) - (down('KeyS', 'ArrowDown') ? 1 : 0),
      steer: (down('KeyD', 'ArrowRight') ? 1 : 0) - (down('KeyA', 'ArrowLeft') ? 1 : 0),
      pitch: 0,
      roll: (down('KeyE') ? 1 : 0) - (down('KeyQ') ? 1 : 0),
      jump: down('Space') || m.has(2),
      boost: down('ShiftLeft', 'ShiftRight', 'KeyF') || m.has(0),
      brake: down('KeyC', 'AltLeft') || m.has(1),
      horn: down('KeyH'),
      reset: down('KeyR'),
      lineup: false,
    };
    out.pitch = out.throttle;
    const p = this.pad();
    if (p) {
      const b = (i) => (p.buttons[i] ? p.buttons[i].value || (p.buttons[i].pressed ? 1 : 0) : 0);
      const sx = dz(p.axes[0] || 0), sy = dz(p.axes[1] || 0);
      const th = b(7) - b(6);
      if (Math.abs(sx) > 0 || Math.abs(sy) > 0 || Math.abs(th) > 0.05 || p.buttons.some((x) => x.pressed)) this.usingPad = true;
      if (this.usingPad) {
        out.throttle = Math.abs(th) > 0.05 ? th : out.throttle;
        out.steer = sx || out.steer;
        out.pitch = -sy || out.pitch;
        out.jump ||= b(0) > 0.5; out.boost ||= b(1) > 0.5 || b(5) > 0.5; out.brake ||= b(2) > 0.5 || b(4) > 0.5;
        out.horn ||= b(12) > 0.5 || b(10) > 0.5; out.reset ||= b(13) > 0.5;
      }
      const edge = (i, action) => { const now = b(i) > 0.5; if (now && !this.padPrev[i]) this.pressed.add(action); this.padPrev[i] = now; };
      if (b(14) > 0.5 && !this.padPrev[14]) this.lineUp();
      this.padPrev[14] = b(14) > 0.5;
      edge(3, 'cam'); edge(9, 'menu');
    }
    if (!this.enabled) return (this.last = { throttle: 0, steer: 0, pitch: 0, roll: 0, jump: false, boost: false, brake: false, horn: false, reset: false, lineup: false });
    out.lineup = performance.now() < this.lineUntil;
    return (this.last = out);
  }
}
