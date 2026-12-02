// Player-tunable cel shading. Client-only and purely visual: nothing here touches physics or netcode.
//
// Everything cel-shaded draws from a few shared resources, so a setting change is applied in place,
// live, without rebuilding any mesh:
// - toon ramps (the gradient maps of every MeshToonMaterial) are rewritten texel by texel for the band count,
// - every ink-outline material reads shared uniforms for thickness, colour and on/off,
// - registered sun lights get their shadow softness and strength,
// - a CSS filter on the canvases handles saturation and brightness.
import * as THREE from 'three';

const KEY = 'gcg.cel.v1';
const RAMP_W = 256; // every ramp texture is this wide, so the band count can change without reallocating

export const BAND_CHOICES = [
  { id: 'classic', name: 'Classic' },
  { id: '2', name: '2 bands' },
  { id: '3', name: '3 bands' },
  { id: '4', name: '4 bands' },
  { id: '5', name: '5 bands' },
  { id: 'smooth', name: 'Smooth' },
  { id: 'flat', name: 'Flat' },
];

export const CEL_DEFAULTS = Object.freeze({
  bands: 'classic',
  contrast: 1, // how dark the shaded bands are, 0 = none, 1 = as designed, 1.5 = deeper
  outline: true,
  outlineWidth: 1, // multiplier on each model's designed ink thickness
  outlineColor: '#1b1726',
  shadowSoftness: 0, // 0 = crisp edges (as designed), 1 = very soft
  shadowStrength: 1, // 0 = no cast shadows visible, 1 = full
  saturation: 1,
  brightness: 1,
});

const RANGES = {
  contrast: [0, 1.5], outlineWidth: [0.25, 3], shadowSoftness: [0, 1], shadowStrength: [0, 1], saturation: [0, 2], brightness: [0.6, 1.4],
};

function clean(raw) {
  const s = { ...CEL_DEFAULTS };
  if (!raw || typeof raw !== 'object') return s;
  if (BAND_CHOICES.some((b) => b.id === raw.bands)) s.bands = raw.bands;
  if (typeof raw.outline === 'boolean') s.outline = raw.outline;
  if (typeof raw.outlineColor === 'string' && /^#[0-9a-f]{6}$/i.test(raw.outlineColor)) s.outlineColor = raw.outlineColor;
  for (const [k, [lo, hi]] of Object.entries(RANGES)) {
    const v = Number(raw[k]);
    if (raw[k] !== undefined && Number.isFinite(v)) s[k] = Math.min(hi, Math.max(lo, v));
  }
  return s;
}

function load() {
  try { return clean(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { return { ...CEL_DEFAULTS }; }
}

let settings = load();
const listeners = new Set();

export const getCel = () => ({ ...settings });
export const celRange = (key) => RANGES[key];

/** Changes some settings, applies them everywhere at once and saves them. */
export function setCel(patch) {
  settings = clean({ ...settings, ...patch });
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* storage unavailable */ }
  applyAll();
}
export function resetCel() {
  settings = { ...CEL_DEFAULTS };
  try { localStorage.removeItem(KEY); } catch { /* storage unavailable */ }
  applyAll();
}
export function onCelChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

// ------------------------------------------------------------------ toon ramps

const ramps = new Set();

// The designed ramp, sampled at x in [0, 1] (N·L from -1 to +1), as a 0..255 level.
const sampleBase = (base, x) => base[Math.min(base.length - 1, Math.floor(x * base.length))];

function fillRamp(tex) {
  const { base } = tex.userData.cel;
  const data = tex.image.data;
  const stride = data.length / RAMP_W;
  let lo = 255, hi = 0, first = -1, last = -1;
  for (let i = 0; i < base.length; i++) { lo = Math.min(lo, base[i]); hi = Math.max(hi, base[i]); }
  for (let i = 1; i < base.length; i++) if (base[i] !== base[i - 1]) { if (first < 0) first = i / base.length; last = i / base.length; }
  if (first < 0) first = last = 0.5;
  // Bands spread over at least this much of the lit side so extra bands stay visible.
  const t0 = first, t1 = Math.max(last, first + 0.3);
  const k = settings.contrast;
  const shade = (v) => Math.round(hi - (hi - v) * k);
  const mode = settings.bands;
  for (let i = 0; i < RAMP_W; i++) {
    const x = (i + 0.5) / RAMP_W;
    let v;
    if (mode === 'classic') v = sampleBase(base, x);
    else if (mode === 'flat') v = hi;
    else if (mode === 'smooth') { const u = THREE.MathUtils.smoothstep(x, t0 - 0.12, t1); v = lo + (hi - lo) * u; }
    else {
      const n = Number(mode);
      const step = Math.min(n - 1, Math.max(0, Math.floor(((x - t0) / (t1 - t0)) * (n - 1) + 1)));
      v = lo + ((hi - lo) * step) / (n - 1);
    }
    v = Math.min(255, Math.max(0, shade(v)));
    for (let c = 0; c < stride; c++) data[i * stride + c] = c === 3 ? 255 : v;
  }
  tex.needsUpdate = true;
}

/**
 * A toon gradient map that follows the band settings. `base` is the designed ramp as 0..255 levels,
 * left (unlit) to right (lit); the Classic setting reproduces it exactly.
 */
export function celRamp(base) {
  const tex = new THREE.DataTexture(new Uint8Array(RAMP_W), RAMP_W, 1, THREE.RedFormat);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.userData.cel = { base: Array.from(base) };
  ramps.add(tex);
  fillRamp(tex);
  return tex;
}

// ------------------------------------------------------------------ ink outlines

// Shared by every outline material, so they all follow the settings without being tracked.
const ink = {
  uInkScale: { value: 1 },
  uInkOn: { value: 1 },
  uInkColor: { value: new THREE.Color() },
};

/**
 * Inverted-hull ink material: back faces pushed out along the `normal` attribute by `thickness`
 * (in the mesh's own units) times the outline-width setting. Works for skinned meshes too.
 */
export function inkMaterial(thickness) {
  const own = { uOutline: { value: thickness } };
  const mat = new THREE.MeshBasicMaterial({ color: CEL_DEFAULTS.outlineColor, side: THREE.BackSide });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, ink, own);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uOutline;\nuniform float uInkScale;\nuniform float uInkOn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize( normal ) * uOutline * uInkScale;')
      // Outlines off: move every vertex outside the clip volume so nothing is drawn.
      .replace('#include <project_vertex>', '#include <project_vertex>\nif ( uInkOn < 0.5 ) gl_Position = vec4( 0.0, 0.0, 2.0, 1.0 );');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uInkColor;')
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( uInkColor, opacity );');
  };
  mat.userData.uniforms = own;
  mat.userData.ink = true;
  return mat;
}

// ------------------------------------------------------------------ shadows

const suns = new Set();

/** Keeps a shadow-casting light in step with the shadow settings until the returned function is called. */
export function trackSun(light) {
  suns.add(light);
  applySun(light);
  return () => suns.delete(light);
}
function applySun(light) {
  light.shadow.radius = 1 + settings.shadowSoftness * 4.5;
  light.shadow.intensity = settings.shadowStrength;
}

// ------------------------------------------------------------------ colour grade

function applyGrade() {
  if (typeof document === 'undefined') return;
  const { saturation: s, brightness: b } = settings;
  const f = s === 1 && b === 1 ? 'none' : `saturate(${s}) brightness(${b})`;
  document.documentElement.style.setProperty('--gcg-grade', f);
}

function applyAll() {
  for (const t of ramps) fillRamp(t);
  ink.uInkScale.value = settings.outlineWidth;
  ink.uInkOn.value = settings.outline ? 1 : 0;
  ink.uInkColor.value.set(settings.outlineColor);
  for (const l of suns) applySun(l);
  applyGrade();
  for (const fn of listeners) { try { fn(getCel()); } catch (e) { console.warn('[cel]', e); } }
}
applyAll();
