// The garage: a full-screen customizer with a rotating 3D preview.
// Self-contained: its own DOM, canvas, renderer and scene.

import * as THREE from 'three';
import {
  CART_OPTIONS,
  PAINT_SWATCHES,
  DEFAULT_CART_CONFIG,
  sanitizeCartConfig,
  randomCartConfig,
  buildCart,
  setCartConfig,
  updateCart,
  disposeCart,
  createBoostTrail,
  WORLD_SETS,
  playHorn as fallbackHorn,
} from '../cart/index.js';
import { toonRamp, getOutlineMaterial } from '../cart/materials.js';
import { loadCartConfig, saveCartConfig } from './storage.js';
import { injectStyles } from './styles.js';
import { isUnlocked, setProgress, unlockHint } from './unlocks.js';

// What each tab shows. { options: key } is a grid of choices, { color: key }
// a colour picker, { number: key } a stepper, { worlds: true } the sets earned in each world.
// `earned: key` is the grid of that key's world options.
const EARNED = 'Earned in the worlds';
const TABS = [
  { id: 'body', label: 'Body', sections: [{ label: 'Body kit', options: 'body' }, { label: EARNED, earned: 'body' }] },
  // one section per driver group ("Everyday", "Legends", ...), in the order they appear in CART_OPTIONS
  {
    id: 'driver',
    label: 'Driver',
    sections: [...new Set(CART_OPTIONS.driver.map((o) => o.group))].map((group) => ({ label: group, options: 'driver', group })),
  },
  {
    id: 'paint',
    label: 'Paint',
    sections: [
      { label: 'Paint colour', color: 'paint' },
      { label: 'Finish', options: 'finish' },
      { label: 'Seats and trim', color: 'accent' },
    ],
  },
  {
    id: 'decal',
    label: 'Decals',
    sections: [
      { label: 'Decal', options: 'decal' },
      { label: 'Decal colour', color: 'decalColor', when: (c) => c.decal !== 'none' },
      { label: 'Number', number: 'number', when: (c) => c.decal === 'number' },
    ],
  },
  {
    id: 'wheels',
    label: 'Wheels',
    sections: [
      { label: 'Rims', options: 'rims' },
      { label: 'Rim colour', color: 'rimColor' },
      { label: 'Tires', options: 'tires' },
      { label: `Rims: ${EARNED.toLowerCase()}`, earned: 'rims' },
    ],
  },
  {
    id: 'roof',
    label: 'Roof',
    sections: [
      { label: 'Roof', options: 'roof' },
      { label: 'Roof colour', color: 'roofColor', when: (c) => c.roof !== 'none' },
      { label: EARNED, earned: 'roof' },
    ],
  },
  {
    id: 'extras',
    label: 'Extras',
    sections: [
      { label: 'Accessory', options: 'accessory' },
      { label: 'Underglow', options: 'underglow' },
      { label: 'Glow colour', color: 'glowColor', when: (c) => c.underglow === 'on' },
      { label: `Accessories: ${EARNED.toLowerCase()}`, earned: 'accessory' },
    ],
  },
  {
    id: 'boost',
    label: 'Boost',
    sections: [
      { label: 'Boost trail', options: 'trail' },
      { label: 'Trail colour', color: 'trailColor', when: (c) => c.trail !== 'none' },
      { label: EARNED, earned: 'trail' },
    ],
  },
  { id: 'horn', label: 'Horn', sections: [{ label: 'Horn (tap to hear it)', options: 'horn' }] },
  { id: 'worlds', label: 'World sets', sections: [{ worlds: true }] },
];
const KIND = { rims: 'Rims', trail: 'Boost', accessory: 'Extra', roof: 'Roof', body: 'Body kit' };

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

/**
 * @param {object} [options]
 * @param {HTMLElement} [options.container] where to mount (default document.body)
 * @param {object} [options.config] starting cart (default: the saved one)
 * @param {(config: object) => void} [options.onChange] called on every change
 * @param {(config: object) => void} [options.onDone] called when the player presses Done
 * @param {(hornId: string, config: object) => void} [options.playHorn] play a horn (default: built-in synth)
 * @param {(name: 'click'|'confirm'|'back') => void} [options.onSound] hook for UI sounds
 * @param {boolean} [options.autoSave] save to localStorage on every change (default true)
 * @param {string} [options.title]
 */
export function createCustomizer(options = {}) {
  injectStyles();
  const container = options.container || document.body;
  const autoSave = options.autoSave !== false;
  let config = sanitizeCartConfig(options.config || loadCartConfig());
  // Locked options being tried on: shown on the turntable, never saved.
  let trying = {};
  const shown = () => ({ ...config, ...trying });
  let activeTab = TABS[0].id;
  let isOpen = false;
  let disposed = false;

  // ------------------------------------------------------------- DOM ----
  const root = el('div', 'gcg-cz');
  root.hidden = true;
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', 'Cart customizer');

  const stage = el('div', 'gcg-cz-stage');
  const canvas = el('canvas');
  canvas.setAttribute('aria-label', 'Cart preview. Drag to rotate.');
  const title = el('h1', 'gcg-cz-title', options.title || 'Garage');
  const hint = el('p', 'gcg-cz-hint', 'Drag to spin · scroll to zoom');
  const actions = el('div', 'gcg-cz-actions');
  const hornBtn = el('button', 'gcg-cz-btn', 'Honk');
  const boostBtn = el('button', 'gcg-cz-btn', 'Boost');
  hornBtn.type = boostBtn.type = 'button';
  actions.append(hornBtn, boostBtn);
  const tryNote = el('p', 'gcg-cz-try');
  tryNote.setAttribute('role', 'status');
  tryNote.hidden = true;
  stage.append(canvas, title, hint, actions, tryNote);

  const panel = el('div', 'gcg-cz-panel');
  const tabsEl = el('div', 'gcg-cz-tabs');
  tabsEl.setAttribute('role', 'tablist');
  const bodyEl = el('div', 'gcg-cz-body');
  bodyEl.setAttribute('role', 'tabpanel');
  const foot = el('div', 'gcg-cz-foot');
  const randomBtn = el('button', 'gcg-cz-btn', 'Random');
  const resetBtn = el('button', 'gcg-cz-btn', 'Reset');
  const doneBtn = el('button', 'gcg-cz-btn gcg-cz-btn--go', 'Done');
  randomBtn.type = resetBtn.type = doneBtn.type = 'button';
  foot.append(randomBtn, resetBtn, doneBtn);
  panel.append(tabsEl, bodyEl, foot);
  root.append(stage, panel);
  container.appendChild(root);

  const tabButtons = new Map();
  for (const tab of TABS) {
    const b = el('button', 'gcg-cz-tab', tab.label);
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.addEventListener('click', () => {
      sound('click');
      showTab(tab.id);
    });
    tabsEl.appendChild(b);
    tabButtons.set(tab.id, b);
  }

  const sound = (name) => {
    try {
      options.onSound?.(name);
    } catch {
      /* a sound hook must never break the UI */
    }
  };

  const honk = () => {
    if (options.playHorn) options.playHorn(config.horn, config);
    else fallbackHorn(config.horn);
  };

  // ---------------------------------------------------------- panel ----
  function optionButton(key, o, kind) {
    const b = el('button', 'gcg-cz-opt', o.label);
    b.type = 'button';
    b.dataset.key = key;
    b.dataset.value = o.id;
    b.setAttribute('aria-pressed', String(shown()[key] === o.id));
    if (kind) b.prepend(el('small', '', kind));
    const locked = !isUnlocked(key, o);
    if (locked) {
      b.classList.add('is-locked');
      b.title = unlockHint(key, o);
      b.setAttribute('aria-label', `${o.label}, locked. ${b.title}. Press to try it on.`);
    }
    b.addEventListener('click', () => {
      if (locked) tryOn(key, o.id);
      else set(key, o.id);
      if (key === 'horn') honk();
      else sound('click');
    });
    return b;
  }

  function optionGrid(key, { group, earned = false } = {}) {
    const grid = el('div', 'gcg-cz-grid');
    for (const o of CART_OPTIONS[key]) {
      if ((group && o.group !== group) || !!o.world !== earned) continue;
      grid.appendChild(optionButton(key, o, earned ? setProgress(o.world).name : ''));
    }
    return grid;
  }

  function worldSets() {
    const wrap = el('div', 'gcg-cz-worlds');
    wrap.appendChild(el('p', 'gcg-cz-note', "Sink your ball on a world's holes, solo or online, to earn its cart set. Press a locked piece to try it on."));
    for (const { world } of WORLD_SETS) {
      const p = setProgress(world);
      const box = el('section', 'gcg-cz-world');
      const head = el('div', 'gcg-cz-worldhead');
      head.append(el('h2', '', `${p.icon} ${p.title}`.trim()), el('span', '', `${p.done} of ${p.total} holes`));
      const bar = el('div', 'gcg-cz-bar');
      bar.appendChild(el('i')).style.width = `${(100 * p.done) / p.total}%`;
      const grid = el('div', 'gcg-cz-grid');
      for (const item of p.items) grid.appendChild(optionButton(item.key, { ...item, world }, KIND[item.key]));
      const all = p.items.every((i) => i.unlocked);
      const wear = el('button', 'gcg-cz-btn', all ? 'Wear the set' : 'Try on the set');
      wear.type = 'button';
      wear.dataset.key = 'set';
      wear.dataset.value = world;
      wear.addEventListener('click', () => {
        sound('click');
        wearSet(p);
      });
      box.append(head, bar, grid, wear);
      wrap.appendChild(box);
    }
    return wrap;
  }

  function colorPicker(key) {
    const wrap = el('div', 'gcg-cz-swatches');
    const current = shown()[key];
    for (const c of PAINT_SWATCHES) {
      const b = el('button', 'gcg-cz-swatch');
      b.type = 'button';
      b.style.setProperty('--c', c);
      b.title = c;
      b.setAttribute('aria-label', `Colour ${c}`);
      b.setAttribute('aria-pressed', String(current === c));
      b.addEventListener('click', () => {
        sound('click');
        set(key, c);
      });
      wrap.appendChild(b);
    }
    const isCustom = !PAINT_SWATCHES.includes(current);
    const custom = el('label', 'gcg-cz-swatch gcg-cz-swatch--custom');
    custom.title = 'Pick any colour';
    custom.style.setProperty('--c', current);
    custom.setAttribute('aria-pressed', String(isCustom));
    const input = el('input');
    input.type = 'color';
    input.value = current;
    input.setAttribute('aria-label', 'Custom colour');
    input.addEventListener('input', () => {
      custom.style.setProperty('--c', input.value);
      custom.setAttribute('aria-pressed', 'true');
      wrap.querySelectorAll('button[aria-pressed="true"]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
      set(key, input.value, { rerender: false });
    });
    custom.appendChild(input);
    wrap.appendChild(custom);
    return wrap;
  }

  function stepper(key) {
    const wrap = el('div', 'gcg-cz-stepper');
    const minus = el('button', 'gcg-cz-btn', '−');
    const plus = el('button', 'gcg-cz-btn', '+');
    const out = el('output', '', String(config[key]));
    minus.type = plus.type = 'button';
    minus.setAttribute('aria-label', 'Lower number');
    plus.setAttribute('aria-label', 'Higher number');
    const step = (d) => {
      sound('click');
      const next = (config[key] + d + 100) % 100;
      out.textContent = String(next);
      set(key, next, { rerender: false });
    };
    minus.addEventListener('click', () => step(-1));
    plus.addEventListener('click', () => step(1));
    wrap.append(minus, out, plus);
    return wrap;
  }

  function renderBody(keepFocus) {
    const focusKey = keepFocus && document.activeElement?.dataset?.key;
    const focusValue = keepFocus && document.activeElement?.dataset?.value;
    const scroll = bodyEl.scrollTop;
    bodyEl.replaceChildren();
    const tab = TABS.find((t) => t.id === activeTab);
    for (const section of tab.sections) {
      if (section.when && !section.when(shown())) continue;
      const box = el('section', 'gcg-cz-section');
      if (section.label) box.appendChild(el('h2', 'gcg-cz-label', section.label));
      if (section.options) box.appendChild(optionGrid(section.options, { group: section.group }));
      else if (section.earned) box.appendChild(optionGrid(section.earned, { earned: true }));
      else if (section.worlds) box.appendChild(worldSets());
      else if (section.color) box.appendChild(colorPicker(section.color));
      else if (section.number) box.appendChild(stepper(section.number));
      bodyEl.appendChild(box);
    }
    bodyEl.scrollTop = scroll;
    if (focusKey) {
      bodyEl.querySelector(`[data-key="${focusKey}"][data-value="${focusValue}"]`)?.focus({ preventScroll: true });
    }
  }

  function showTab(id) {
    activeTab = id;
    for (const [tabId, b] of tabButtons) b.setAttribute('aria-selected', String(tabId === id));
    bodyEl.scrollTop = 0;
    renderBody(false);
  }

  // ---------------------------------------------------------- state ----
  function commit({ rerender = true, trail = false } = {}) {
    if (autoSave) saveCartConfig(config);
    setCartConfig(cart, shown());
    if (trail) rebuildTrail();
    showTrying();
    if (rerender) renderBody(true);
    options.onChange?.({ ...config });
  }

  /** The banner over the cart that says which pieces are only being tried on. */
  function showTrying() {
    const list = Object.entries(trying)
      .map(([key, id]) => [key, CART_OPTIONS[key]?.find((o) => o.id === id)])
      .filter(([key, o]) => o && !isUnlocked(key, o));
    tryNote.hidden = !list.length;
    if (list.length === 1) tryNote.textContent = `Trying on: ${list[0][1].label}. ${unlockHint(...list[0])} to keep it.`;
    else if (list.length) tryNote.textContent = 'Trying on locked pieces. They come off when you leave the garage.';
  }

  function tryOn(key, id) {
    if (trying[key] === id) delete trying[key]; // press again to take it off
    else trying[key] = id;
    if (key === 'trail') boostUntil = performance.now() + 1800;
    commit({ trail: key === 'trail' });
  }

  /** Puts a whole set on in its own colours. If any of it is locked it is all a try-on, colours too. */
  function wearSet(p) {
    const look = { ...p.colors, ...Object.fromEntries(p.items.map((i) => [i.key, i.id])) };
    if (p.items.every((i) => i.unlocked)) {
      config = sanitizeCartConfig({ ...config, ...look });
      trying = {};
    } else trying = look;
    boostUntil = performance.now() + 1800;
    commit({ trail: true });
  }

  function set(key, value, opts = {}) {
    const wasTrying = key in trying;
    delete trying[key];
    if (config[key] === value && !wasTrying) return;
    config = sanitizeCartConfig({ ...config, [key]: value });
    const trail = key === 'trail' || key === 'trailColor';
    if (trail) boostUntil = performance.now() + 1800;
    commit({ ...opts, trail });
  }

  function setConfig(next) {
    config = sanitizeCartConfig(next);
    trying = {};
    commit({ trail: true });
  }

  // ------------------------------------------------------ 3D preview ----
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  scene.add(new THREE.HemisphereLight('#ffffff', '#a9b4d0', 1.7));
  const sun = new THREE.DirectionalLight('#fff4dc', 1.9);
  sun.position.set(2.5, 5, 6);
  scene.add(sun);

  const turntable = new THREE.Group();
  scene.add(turntable);
  const padMaterials = [
    new THREE.MeshToonMaterial({ color: '#f6efd8', gradientMap: toonRamp('soft') }),
    new THREE.MeshToonMaterial({ color: '#ffc93c', gradientMap: toonRamp('soft') }),
  ];
  const padGeometries = [new THREE.CylinderGeometry(1.75, 1.85, 0.16, 40), new THREE.CylinderGeometry(1.9, 2.0, 0.1, 40)];
  const pad = new THREE.Mesh(padGeometries[0], padMaterials[0]);
  pad.position.y = -0.08;
  const padRing = new THREE.Mesh(padGeometries[1], padMaterials[1]);
  padRing.position.y = -0.13;
  const padInk = new THREE.Mesh(padGeometries[1], getOutlineMaterial());
  padInk.position.y = -0.13;
  padInk.scale.set(1.012, 1.3, 1.012);
  turntable.add(pad, padRing, padInk);

  const cart = buildCart(config);
  turntable.add(cart);
  let trail = createBoostTrail(config);
  scene.add(trail.object3D);

  function rebuildTrail() {
    trail.dispose();
    trail = createBoostTrail(shown());
    scene.add(trail.object3D);
  }

  const view = { yaw: -0.65, pitch: 0.2, dist: 6.4, auto: true, idleAt: 0 };
  const _vel = new THREE.Vector3();
  let boostHeld = false;
  let boostUntil = 0;
  let raf = 0;
  let last = 0;
  let wobble = 0;

  function resize() {
    const w = stage.clientWidth || 1;
    const h = stage.clientHeight || 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  // the world roofs are tall, so step back a little for them
  const roofRoom = () => (CART_OPTIONS.roof.find((o) => o.id === shown().roof)?.world ? 1.14 : 1);

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000 || 0.016, 0.05);
    last = now;
    pollGamepad(now);
    if (view.auto && now > view.idleAt) view.yaw += dt * 0.35;
    turntable.rotation.y = view.yaw;
    // keep the whole cart in frame whatever the shape of the stage
    const fit = camera.aspect < 1.25 ? 1.25 / camera.aspect : 1;
    const dist = view.dist * Math.min(fit, 2.2) * roofRoom();
    camera.position.set(0, 0.95 + Math.sin(view.pitch) * dist, Math.cos(view.pitch) * dist);
    camera.lookAt(0, 0.9, 0);

    const boosting = boostHeld || now < boostUntil;
    wobble += dt;
    updateCart(cart, {
      dt,
      speed: boosting ? 9 : 1.4,
      steer: Math.sin(wobble * 0.8) * 0.22,
      pitch: boosting ? -0.035 : 0,
    });
    cart.updateMatrixWorld(true);
    cart.getWorldDirection(_vel).multiplyScalar(-2.5);
    trail.update(dt, cart, { active: boosting, velocity: _vel });
    renderer.render(scene, camera);
  }

  // drag to orbit, wheel to zoom
  let drag = null;
  const onDown = (e) => {
    drag = { x: e.clientX, y: e.clientY, yaw: view.yaw, pitch: view.pitch };
    canvas.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e) => {
    if (!drag) return;
    view.yaw = drag.yaw + (e.clientX - drag.x) * 0.01;
    view.pitch = Math.min(1.1, Math.max(-0.02, drag.pitch + (e.clientY - drag.y) * 0.006));
    view.idleAt = performance.now() + 4000;
  };
  const onUp = () => {
    drag = null;
  };
  const onWheel = (e) => {
    e.preventDefault();
    view.dist = Math.min(11, Math.max(4.6, view.dist * (1 + Math.sign(e.deltaY) * 0.08)));
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });

  // ------------------------------------------------------- controls ----
  const holdBoost = (on) => {
    boostHeld = on;
    boostBtn.classList.toggle('is-held', on);
  };
  boostBtn.addEventListener('pointerdown', () => holdBoost(true));
  boostBtn.addEventListener('pointerup', () => holdBoost(false));
  boostBtn.addEventListener('pointerleave', () => holdBoost(false));
  boostBtn.addEventListener('click', () => {
    boostUntil = performance.now() + 1500; // keyboard and gamepad activation
  });
  hornBtn.addEventListener('click', honk);
  randomBtn.addEventListener('click', () => {
    sound('click');
    setConfig(randomCartConfig(Math.random, (o, key) => isUnlocked(key, o)));
    boostUntil = performance.now() + 900;
  });
  resetBtn.addEventListener('click', () => {
    sound('back');
    setConfig(DEFAULT_CART_CONFIG);
  });
  doneBtn.addEventListener('click', () => done());

  function done() {
    sound('confirm');
    if (autoSave) saveCartConfig(config);
    close();
    options.onDone?.({ ...config });
  }

  function cycleTab(dir) {
    const i = TABS.findIndex((t) => t.id === activeTab);
    showTab(TABS[(i + dir + TABS.length) % TABS.length].id);
    sound('click');
  }

  // Move focus to the nearest control in a direction (arrow keys, d-pad).
  function moveFocus(dx, dy) {
    const items = [...panel.querySelectorAll('button, label.gcg-cz-swatch')].filter((n) => n.offsetParent);
    const current = items.includes(document.activeElement) ? document.activeElement : null;
    if (!current) {
      (bodyEl.querySelector('[aria-pressed="true"]') || items[0])?.focus();
      return;
    }
    const a = current.getBoundingClientRect();
    const ax = a.left + a.width / 2;
    const ay = a.top + a.height / 2;
    let best = null;
    let bestScore = Infinity;
    for (const item of items) {
      if (item === current) continue;
      const b = item.getBoundingClientRect();
      const ox = b.left + b.width / 2 - ax;
      const oy = b.top + b.height / 2 - ay;
      const along = ox * dx + oy * dy;
      if (along < 4) continue;
      const across = Math.abs(ox * dy) + Math.abs(oy * dx);
      const score = along + across * 2.5;
      if (score < bestScore) {
        bestScore = score;
        best = item;
      }
    }
    if (best) {
      best.focus();
      best.scrollIntoView({ block: 'nearest' });
    }
  }

  const onKey = (e) => {
    if (!isOpen || e.altKey || e.ctrlKey || e.metaKey) return;
    const typing = e.target instanceof HTMLInputElement && e.target.type !== 'color';
    if (typing) return;
    const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (arrows[e.key]) {
      e.preventDefault();
      moveFocus(...arrows[e.key]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      done();
    } else if (e.key === 'q' || e.key === 'Q' || e.key === '[') cycleTab(-1);
    else if (e.key === 'e' || e.key === 'E' || e.key === ']') cycleTab(1);
    else if (e.key === 'h' || e.key === 'H') honk();
    else if (e.key === 'r' || e.key === 'R') randomBtn.click();
    else if (e.key === 'b' || e.key === 'B') boostUntil = performance.now() + 1500;
  };
  window.addEventListener('keydown', onKey);

  // Gamepad: d-pad / left stick moves, A selects, B or Start is Done,
  // X honks, Y randomises, bumpers change tab, right trigger boosts.
  const padState = { buttons: [], repeatAt: 0, dir: '' };
  function pollGamepad(now) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = [...pads].find((p) => p && p.connected);
    if (!gp) return;
    const pressed = (i) => !!gp.buttons[i]?.pressed;
    const tapped = (i) => pressed(i) && !padState.buttons[i];
    if (tapped(0)) document.activeElement instanceof HTMLElement && panel.contains(document.activeElement) ? document.activeElement.click() : moveFocus(0, 1);
    if (tapped(1) || tapped(9)) done();
    if (tapped(2)) honk();
    if (tapped(3)) randomBtn.click();
    if (tapped(4)) cycleTab(-1);
    if (tapped(5)) cycleTab(1);
    holdBoostPad = pressed(7);
    const x = (pressed(15) ? 1 : 0) - (pressed(14) ? 1 : 0) || (Math.abs(gp.axes[0]) > 0.55 ? Math.sign(gp.axes[0]) : 0);
    const y = (pressed(13) ? 1 : 0) - (pressed(12) ? 1 : 0) || (Math.abs(gp.axes[1]) > 0.55 ? Math.sign(gp.axes[1]) : 0);
    const dir = `${x},${y}`;
    if (x || y) {
      if (dir !== padState.dir || now > padState.repeatAt) {
        moveFocus(x, x ? 0 : y);
        padState.repeatAt = now + (dir !== padState.dir ? 380 : 140);
      }
    }
    padState.dir = dir;
    if (Math.abs(gp.axes[2] || 0) > 0.2) {
      view.yaw += gp.axes[2] * 0.04;
      view.idleAt = now + 4000;
    }
    padState.buttons = gp.buttons.map((b) => b.pressed);
    if (holdBoostPad) boostUntil = now + 120;
  }
  let holdBoostPad = false;

  const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  resizeObserver?.observe(stage);
  window.addEventListener('resize', resize);

  // ------------------------------------------------------------ API ----
  function open(nextConfig) {
    if (disposed) return;
    if (nextConfig) {
      config = sanitizeCartConfig(nextConfig);
      trying = {};
      setCartConfig(cart, config);
      rebuildTrail();
    }
    if (isOpen) return;
    isOpen = true;
    root.hidden = false;
    showTab(activeTab);
    resize();
    last = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
    tabButtons.get(activeTab)?.focus({ preventScroll: true });
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    root.hidden = true;
    if (Object.keys(trying).length) {
      trying = {};
      setCartConfig(cart, config);
      rebuildTrail();
      showTrying();
    }
    cancelAnimationFrame(raf);
    trail.clear();
    holdBoost(false);
  }

  function dispose() {
    if (disposed) return;
    close();
    disposed = true;
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', resize);
    resizeObserver?.disconnect();
    trail.dispose();
    disposeCart(cart);
    padGeometries.forEach((g) => g.dispose());
    padMaterials.forEach((m) => m.dispose());
    renderer.dispose();
    root.remove();
  }

  showTab(activeTab);

  return {
    /** The overlay element. */
    element: root,
    /** Show the customizer. Optionally start from a given config. */
    open,
    /** Hide it without calling onDone. */
    close,
    get isOpen() {
      return isOpen;
    },
    /** The current (always valid) config. */
    getConfig: () => ({ ...config }),
    setConfig,
    /** Jump to a tab: body, driver, paint, decal, wheels, roof, extras, boost, horn, worlds. */
    showTab,
    dispose,
  };
}
