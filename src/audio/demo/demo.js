// Dev page for auditioning the audio module: open /audio-demo.html while
// `npm run dev` is running.

import { audio } from '../index.js';

audio.init();
window.audio = audio; // handy from the console

const $ = (id) => document.getElementById(id);
const UI_SOUNDS = ['click', 'hover', 'confirm', 'back', 'error'];
const LABELS = {
  hit: 'Ball hit', bump: 'Cart bump', boost: 'Boost', jump: 'Jump', flip: 'Flip', land: 'Landing',
  hole: 'Ball in hole', cheer: 'Cheer', splash: 'Splash', oob: 'Out of bounds', stroke: 'Stroke',
  turn: 'Your turn', ready: 'Ball ready', countdown: 'Countdown', win: 'Win',
  click: 'Click', hover: 'Hover', confirm: 'Confirm', back: 'Back', error: 'Error',
};

const button = (parent, label, onClick, cls = '') => {
  const b = document.createElement('button');
  b.textContent = label;
  if (cls) b.className = cls;
  b.addEventListener('click', onClick);
  parent.appendChild(b);
  return b;
};

const shotOpts = () => ({ intensity: Number($('intensity').value), pan: Number($('pan').value) });

// ---- unlock banner
audio.onUnlock(() => {
  $('lock').textContent = 'Sound is on';
  $('lock').classList.add('ready');
  drawScope();
});

// ---- music
const themeButtons = new Map();
const refreshMusic = () => {
  const current = audio.currentMusic;
  for (const [id, b] of themeButtons) b.classList.toggle('on', id === current);
  const theme = audio.themes.find((t) => t.id === current);
  $('nowPlaying').textContent = theme ? `Now playing: ${theme.name}` : 'Nothing playing';
};
for (const { id, name } of audio.themes) {
  themeButtons.set(id, button($('themes'), name, () => {
    audio.playMusic(id);
    refreshMusic();
  }));
}
button($('themes'), 'Stop', () => {
  audio.stopMusic();
  refreshMusic();
}, 'ghost');

// ---- mix
for (const bus of ['master', 'music', 'sfx']) {
  const el = $(`vol-${bus}`);
  el.value = audio.getVolume(bus);
  el.addEventListener('input', () => audio.setVolume(bus, Number(el.value)));
}
const muteBtn = $('mute');
const refreshMute = () => {
  muteBtn.textContent = audio.muted ? 'Unmute' : 'Mute';
  muteBtn.classList.toggle('on', audio.muted);
};
muteBtn.addEventListener('click', () => {
  audio.toggleMute();
  refreshMute();
});
refreshMute();

// ---- one-shots
for (const name of audio.sounds) {
  if (name === 'horn') continue;
  const parent = UI_SOUNDS.includes(name) ? $('sfx-ui') : $('sfx-game');
  button(parent, LABELS[name] ?? name, () => audio.play(name, shotOpts()));
  if (name === 'countdown') {
    button(parent, 'Countdown (go)', () => audio.play('countdown', { ...shotOpts(), final: true }));
  }
}
for (const { id, name } of audio.horns) {
  button($('horns'), name, () => audio.playHorn(id, { pan: Number($('pan').value) }));
}

// ---- cart and ball
let engineOn = false;
let boosting = false;
let auto = null;
const engineBtn = $('engine');
const boostBtn = $('boost');

engineBtn.addEventListener('click', () => {
  engineOn = !engineOn;
  engineBtn.textContent = engineOn ? 'Stop engine' : 'Start engine';
  engineBtn.classList.toggle('on', engineOn);
  if (!engineOn) audio.stopEngine();
});
const setBoosting = (on) => {
  boosting = on;
  boostBtn.classList.toggle('on', on);
};
boostBtn.addEventListener('pointerdown', () => setBoosting(true));
for (const type of ['pointerup', 'pointerleave', 'pointercancel']) {
  boostBtn.addEventListener(type, () => setBoosting(false));
}
boostBtn.addEventListener('keydown', (e) => {
  if (e.key === ' ' || e.key === 'Enter') setBoosting(true);
});
boostBtn.addEventListener('keyup', () => setBoosting(false));

// A scripted shot: drive off, boost, hop, ram the ball, watch it roll in.
function startAutoDrive() {
  const t0 = performance.now();
  const fired = new Set();
  const once = (key, fn) => {
    if (!fired.has(key)) {
      fired.add(key);
      fn();
    }
  };
  auto = { speed: 0, throttle: 0, boosting: false, airborne: false, roll: 0 };
  $('autodrive').classList.add('on');
  if (!engineOn) engineBtn.click();

  auto.tick = () => {
    const t = (performance.now() - t0) / 1000;
    auto.throttle = t < 4.6 ? 1 : 0;
    auto.boosting = t > 1.6 && t < 3.6;
    auto.airborne = t > 2.6 && t < 3.3;
    const target = t < 4.6 ? (auto.boosting ? 1.25 : 0.8) : 0;
    auto.speed += (target - auto.speed) * (t < 4.6 ? 0.035 : 0.06);
    if (t > 2.6) once('jump', () => audio.play('jump'));
    if (t > 3.3) once('land', () => audio.play('land', { intensity: 0.7 }));
    if (t > 4.6) once('hit', () => {
      audio.play('hit', { intensity: 0.95 });
      auto.roll = 1;
    });
    if (t > 4.6 && t < 8) auto.roll *= 0.985;
    if (t > 8) once('hole', () => {
      auto.roll = 0;
      audio.play('hole');
      audio.play('cheer', { intensity: 0.9, delay: 0.5 });
    });
    if (t > 12) {
      auto = null;
      $('autodrive').classList.remove('on');
      if (engineOn) engineBtn.click();
    }
  };
}
$('autodrive').addEventListener('click', () => {
  if (!auto) startAutoDrive();
});

function frame() {
  if (auto) {
    auto.tick?.();
    if (auto) {
      $('speed').value = auto.speed;
      $('throttle').value = auto.throttle;
      $('roll').value = auto.roll;
      $('airborne').checked = auto.airborne;
      setBoosting(auto.boosting);
    }
  }
  if (engineOn) {
    audio.setEngine(Number($('speed').value), {
      throttle: Number($('throttle').value),
      boosting,
      airborne: $('airborne').checked,
    });
  }
  audio.setBallRoll(Number($('roll').value), { pan: Number($('pan').value) });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- scope
function drawScope() {
  const canvas = $('scope');
  const g = canvas.getContext('2d');
  const analyser = audio.analyser;
  const data = new Float32Array(analyser.fftSize);
  const draw = () => {
    analyser.getFloatTimeDomainData(data);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.strokeStyle = '#f2b56b';
    g.lineWidth = 2;
    g.beginPath();
    const step = canvas.width / data.length;
    for (let i = 0; i < data.length; i++) {
      const y = canvas.height / 2 - data[i] * canvas.height * 0.48;
      if (i === 0) g.moveTo(0, y);
      else g.lineTo(i * step, y);
    }
    g.stroke();
    requestAnimationFrame(draw);
  };
  draw();
}
