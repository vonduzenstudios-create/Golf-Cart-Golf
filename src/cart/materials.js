// Cel-shading materials for carts. Everything is generated in code: stepped
// gradient ramps for the toon bands, a small shader patch for paint finishes,
// and an inverted-hull material for the ink outline.

import * as THREE from 'three';
import { celRamp, inkMaterial } from '../gfx/cel.js';

export const INK = '#1b1726';

const rampCache = new Map();

/** A 1-pixel-high stepped ramp used as a toon gradient map. Shared, never disposed. */
export function toonRamp(name = 'standard') {
  if (rampCache.has(name)) return rampCache.get(name);
  // Eight texels across N.L from -1 (left) to +1 (right).
  const ramps = {
    standard: [105, 105, 105, 105, 175, 255, 255, 255],
    matte: [140, 140, 140, 150, 200, 232, 232, 232],
    metallic: [45, 45, 70, 70, 140, 210, 255, 255],
    soft: [150, 150, 150, 150, 205, 255, 255, 255],
  };
  // the cel-shading settings re-band it live; 'Classic' is exactly this ramp
  const tex = celRamp(ramps[name] || ramps.standard);
  rampCache.set(name, tex);
  return tex;
}

// Adds hard-edged highlights on top of the standard toon lighting.
function patchFinish(shader, uniforms) {
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vCartPos;\nvarying vec3 vCartNrm;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCartPos = position;\nvCartNrm = normal;');
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      float cartDecalAlpha = 0.0;
      #ifdef CART_DECAL
      {
        vec3 an = abs( normalize( vCartNrm ) );
        if ( an.x > 0.4 && an.x > an.y * 0.75 && abs( vCartPos.x ) > 0.4 ) {
          vec2 duv = ( vCartPos.zy - uDecalSideRect.xy ) / uDecalSideRect.zw;
          if ( uDecalFlip > 0.5 && vCartPos.x > 0.0 ) duv.x = 1.0 - duv.x;
          if ( duv.x >= 0.0 && duv.x <= 1.0 && duv.y >= 0.0 && duv.y <= 1.0 ) {
            vec4 d = texture2D( uDecalSide, duv );
            diffuseColor.rgb = mix( diffuseColor.rgb, d.rgb, d.a );
            cartDecalAlpha = d.a;
          }
        } else if ( an.y > 0.5 && vCartNrm.y > 0.0 && vCartPos.y > 0.5 ) {
          vec2 duv = ( vCartPos.xz - uDecalTopRect.xy ) / uDecalTopRect.zw;
          duv.x = 1.0 - duv.x;
          if ( duv.x >= 0.0 && duv.x <= 1.0 && duv.y >= 0.0 && duv.y <= 1.0 ) {
            vec4 d = texture2D( uDecalTop, duv );
            diffuseColor.rgb = mix( diffuseColor.rgb, d.rgb, d.a );
            cartDecalAlpha = d.a;
          }
        }
      }
      #endif`
    )
    .replace(
      '#include <common>',
      `#include <common>
      uniform vec3 uSpecColor;
      uniform float uSpecEdge;
      uniform float uSpecStrength;
      uniform vec3 uRimColor;
      uniform float uRimEdge;
      uniform float uRimStrength;
      varying vec3 vCartPos;
      varying vec3 vCartNrm;
      #ifdef CART_DECAL
        uniform sampler2D uDecalSide;
        uniform sampler2D uDecalTop;
        uniform vec4 uDecalSideRect;
        uniform vec4 uDecalTopRect;
        uniform float uDecalFlip;
      #endif`
    )
    .replace(
      '#include <opaque_fragment>',
      `{
        vec3 fV = normalize( vViewPosition );
        vec3 fN = normalize( normal );
        float fres = 1.0 - saturate( dot( fV, fN ) );
        #ifdef FINISH_CHROME
          vec3 wr = inverseTransformDirection( reflect( -fV, fN ), viewMatrix );
          float h = wr.y;
          vec3 sky = mix( vec3( 0.62, 0.80, 1.0 ), vec3( 1.0 ), step( 0.55, h ) );
          vec3 ground = mix( vec3( 0.16, 0.14, 0.20 ), vec3( 0.50, 0.42, 0.36 ), step( 0.45, -h ) );
          vec3 env = h > 0.04 ? sky : ground;
          float lum = dot( outgoingLight, vec3( 0.333 ) ) / max( dot( diffuseColor.rgb, vec3( 0.333 ) ), 0.05 );
          outgoingLight = mix( env * mix( vec3( 1.0 ), diffuseColor.rgb, 0.55 ) * mix( 0.75, 1.1, saturate( lum ) ), outgoingLight, cartDecalAlpha );
        #endif
        #if NUM_DIR_LIGHTS > 0
          vec3 fH = normalize( directionalLights[ 0 ].direction + fV );
          float spec = step( uSpecEdge, max( dot( fN, fH ), 0.0 ) );
          outgoingLight = mix( outgoingLight, uSpecColor, spec * uSpecStrength );
        #endif
        float rim = step( uRimEdge, fres );
        outgoingLight = mix( outgoingLight, uRimColor, rim * uRimStrength * ( 1.0 - cartDecalAlpha ) );
      }
      #include <opaque_fragment>`
    );
}

function finishMaterial(params, defines, u) {
  const mat = new THREE.MeshToonMaterial(params);
  const uniforms = {
    uSpecColor: { value: new THREE.Color(u.specColor ?? '#ffffff') },
    uSpecEdge: { value: u.specEdge ?? 0.97 },
    uSpecStrength: { value: u.specStrength ?? 0 },
    uRimColor: { value: new THREE.Color(u.rimColor ?? '#ffffff') },
    uRimEdge: { value: u.rimEdge ?? 0.8 },
    uRimStrength: { value: u.rimStrength ?? 0 },
    uDecalSide: { value: null },
    uDecalTop: { value: null },
    // z0, y0, length, height of the side decal area, and x0, z0, width, length of the hood area
    uDecalSideRect: { value: new THREE.Vector4(-1.15, 0.22, 2.3, 0.64) },
    uDecalTopRect: { value: new THREE.Vector4(-0.6, 0.35, 1.2, 0.85) },
    uDecalFlip: { value: 0 },
  };
  mat.defines = { ...(mat.defines || {}), ...defines, CART_FINISH: '' };
  mat.onBeforeCompile = (shader) => patchFinish(shader, uniforms);
  mat.userData.finishUniforms = uniforms;
  return mat;
}

/** Plain flat-shaded toon material for non-paint parts. */
export function toonMaterial(color, opts = {}) {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: toonRamp(opts.ramp || 'standard'),
    ...opts.params,
  });
}

function shiftHue(hex, amount, lightness = 0) {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL((hsl.h + amount + 1) % 1, Math.min(1, hsl.s + 0.1), Math.min(0.9, Math.max(0.1, hsl.l + lightness)));
  return c;
}

/**
 * Body paint in one of the finishes from CART_OPTIONS.finish.
 * @param {string} color #rrggbb
 * @param {string} finish
 */
export function paintMaterial(color, finish, decal) {
  const mat = paintBase(color, finish);
  if (decal && (decal.side || decal.top)) {
    const u = mat.userData.finishUniforms;
    mat.defines.CART_DECAL = '';
    u.uDecalSide.value = decal.side || decal.blank;
    u.uDecalTop.value = decal.top || decal.blank;
    u.uDecalFlip.value = decal.unmirror ? 1 : 0;
  }
  return mat;
}

function paintBase(color, finish) {
  const base = { color };
  switch (finish) {
    case 'matte':
      return finishMaterial({ ...base, gradientMap: toonRamp('matte') }, {}, {});
    case 'metallic':
      return finishMaterial(
        { ...base, gradientMap: toonRamp('metallic') },
        {},
        {
          specColor: shiftHue(color, 0, 0.35),
          specEdge: 0.9,
          specStrength: 0.85,
          rimColor: shiftHue(color, 0, 0.25),
          rimEdge: 0.8,
          rimStrength: 0.4,
        }
      );
    case 'pearl':
      return finishMaterial(
        { ...base, gradientMap: toonRamp('soft') },
        {},
        {
          specColor: '#ffffff',
          specEdge: 0.965,
          specStrength: 0.8,
          rimColor: shiftHue(color, 0.42, 0.12),
          rimEdge: 0.74,
          rimStrength: 0.55,
        }
      );
    case 'chrome':
      return finishMaterial(
        { ...base, gradientMap: toonRamp('standard') },
        { FINISH_CHROME: '' },
        { specColor: '#ffffff', specEdge: 0.975, specStrength: 1 }
      );
    case 'neon': {
      const glow = new THREE.Color(color);
      return finishMaterial(
        { ...base, gradientMap: toonRamp('soft'), emissive: glow, emissiveIntensity: 0.75 },
        {},
        { rimColor: '#ffffff', rimEdge: 0.78, rimStrength: 0.55 }
      );
    }
    case 'gloss':
    default:
      return finishMaterial(
        { ...base, gradientMap: toonRamp('standard') },
        {},
        { specColor: '#ffffff', specEdge: 0.955, specStrength: 0.9 }
      );
  }
}

let outlineMaterial = null;

/** A new ink-hull material. `thickness` is in the mesh's own units. */
export function createOutlineMaterial(thickness = 0.016) {
  // colour, on/off and a width multiplier come from the cel-shading settings
  const mat = inkMaterial(thickness);
  mat.userData.shared = true;
  return mat;
}

/** Back-face hull pushed out along the normals: the classic toon ink line. Shared. */
export function getOutlineMaterial() {
  if (!outlineMaterial) outlineMaterial = createOutlineMaterial(0.016);
  return outlineMaterial;
}

/** Sets the outline thickness (metres) for every cart. */
export function setOutlineThickness(metres) {
  getOutlineMaterial().userData.uniforms.uOutline.value = metres;
}

/**
 * The full named material set for one cart.
 * `outlined` lists which of them get an ink outline.
 */
export function createCartMaterials(config, decal) {
  const m = {
    paint: paintMaterial(config.paint, config.finish, decal),
    accent: toonMaterial(config.accent),
    roof: toonMaterial(config.roofColor),
    rim: finishMaterial(
      { color: config.rimColor, gradientMap: toonRamp('metallic') },
      {},
      { specColor: '#ffffff', specEdge: 0.93, specStrength: 0.8 }
    ),
    tire: toonMaterial('#2a2a33', { ramp: 'matte' }),
    dark: toonMaterial('#33333f', { ramp: 'matte' }),
    metal: finishMaterial(
      { color: '#c9ced8', gradientMap: toonRamp('metallic') },
      {},
      { specColor: '#ffffff', specEdge: 0.93, specStrength: 0.8 }
    ),
    white: toonMaterial('#f6f3ea', { ramp: 'soft' }),
    wood: toonMaterial('#9a6a3f'),
    gold: finishMaterial(
      { color: '#f2b632', gradientMap: toonRamp('metallic') },
      {},
      { specColor: '#fff6c8', specEdge: 0.92, specStrength: 0.85 }
    ),
    red: toonMaterial('#d8323c'),
    // used by the world sets (src/cart/worlds)
    stone: toonMaterial('#a9adb8', { ramp: 'matte' }),
    sand: toonMaterial('#e2b76a'),
    bone: toonMaterial('#efe3c4', { ramp: 'soft' }),
    leaf: toonMaterial('#4fae48'),
    orange: toonMaterial('#ff8a24'),
    coral: toonMaterial('#f2664e'),
    pink: toonMaterial('#ff8fbd', { ramp: 'soft' }),
    aqua: toonMaterial('#38a9dc'),
    skin: toonMaterial('#f2b48c'),
    crust: toonMaterial('#b8702f'),
    choc: toonMaterial('#4a2c1d'),
    spook: toonMaterial('#8dff7a', { ramp: 'soft', params: { emissive: '#4dff3a', emissiveIntensity: 0.6 } }),
    glass: new THREE.MeshToonMaterial({
      color: '#bfe9ff',
      gradientMap: toonRamp('soft'),
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    headlight: new THREE.MeshToonMaterial({
      color: '#ffd45e',
      emissive: '#ffb81f',
      emissiveIntensity: 0.45,
      gradientMap: toonRamp('soft'),
      side: THREE.DoubleSide,
    }),
    taillight: new THREE.MeshToonMaterial({
      color: '#ff3b3b',
      emissive: '#ff2020',
      emissiveIntensity: 0.7,
      gradientMap: toonRamp('soft'),
      side: THREE.DoubleSide,
    }),
  };
  return m;
}

export const NO_OUTLINE = new Set(['glass']);
