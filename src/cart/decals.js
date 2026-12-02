// Decals are drawn on a canvas in code and projected onto the paint by the
// paint shader: one texture for both flanks and one for the hood.
// Side canvas: right edge = front of the cart. Top canvas: top edge = front.

import * as THREE from 'three';

const SIDE_W = 1024;
const SIDE_H = 288; // matches the 2.3 m x 0.64 m side area
const TOP_W = 384;
const TOP_H = 272; // 1.2 m x 0.85 m hood area

const cache = new Map();
let blank = null;

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function texture(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.anisotropy = 4;
  return t;
}

function star(ctx, x, y, r, rot = -Math.PI / 2, points = 5, inner = 0.45) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = rot + (i * Math.PI) / points;
    const rr = i % 2 ? r * inner : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

function shade(hex, amount) {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.min(0.95, Math.max(0.05, hsl.l + amount)));
  return `#${c.getHexString()}`;
}

function warm(hex) {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL((hsl.h + 0.06) % 1, hsl.s, Math.min(0.8, hsl.l + 0.1));
  return `#${c.getHexString()}`;
}

function bolt(ctx, pts, color, ink) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ink;
  ctx.stroke();
}

// Each painter gets (sideCtx, topCtx, colour, config).
const PAINTERS = {
  stripe(s, t, color) {
    const light = shade(color, 0.28);
    s.fillStyle = color;
    s.fillRect(0, SIDE_H * 0.36, SIDE_W, SIDE_H * 0.13);
    s.fillStyle = light;
    s.fillRect(0, SIDE_H * 0.53, SIDE_W, SIDE_H * 0.05);
    t.fillStyle = color;
    t.fillRect(TOP_W * 0.36, 0, TOP_W * 0.11, TOP_H);
    t.fillRect(TOP_W * 0.53, 0, TOP_W * 0.11, TOP_H);
  },

  flames(s, t, color) {
    const tongue = (ctx, w, h, col, k) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(w, h * 0.02);
      ctx.lineTo(w, h * 0.98);
      const tips = [0.9, 0.7, 0.5, 0.3, 0.12];
      tips.forEach((y, i) => {
        const reach = w * (1 - k * (0.5 + 0.22 * ((i * 7) % 3)));
        ctx.bezierCurveTo(w * 0.8, h * (y + 0.1), w * 0.72, h * (y - 0.02), reach, h * (y - 0.04));
        ctx.bezierCurveTo(w * 0.74, h * (y - 0.1), w * 0.84, h * (y - 0.07), w * (0.93 - 0.02 * i), h * (y - 0.14));
      });
      ctx.closePath();
      ctx.fill();
    };
    tongue(s, SIDE_W, SIDE_H, color, 1);
    tongue(s, SIDE_W, SIDE_H, warm(color), 0.45);
    // hood: flames run from the nose back toward the windshield
    t.save();
    t.translate(0, TOP_H);
    t.rotate(-Math.PI / 2);
    tongue(t, TOP_H, TOP_W, color, 0.62);
    tongue(t, TOP_H, TOP_W, warm(color), 0.3);
    t.restore();
  },

  checker(s, t, color) {
    const size = SIDE_H / 6;
    for (let x = 0; x < SIDE_W / size; x++) {
      for (let y = 0; y < 2; y++) {
        s.fillStyle = (x + y) % 2 ? color : '#f6f3ea';
        s.fillRect(SIDE_W - (x + 1) * size, SIDE_H * 0.36 + y * size, size + 1, size + 1);
      }
    }
    const q = TOP_W / 8;
    for (let x = 0; x < 8; x++) {
      for (let y = 0; y < 2; y++) {
        t.fillStyle = (x + y) % 2 ? color : '#f6f3ea';
        t.fillRect(x * q, TOP_H * 0.3 + y * q, q + 1, q + 1);
      }
    }
  },

  stars(s, t, color) {
    const light = shade(color, 0.25);
    const spots = [
      [0.9, 0.42, 0.14], [0.8, 0.26, 0.07], [0.72, 0.5, 0.09], [0.62, 0.3, 0.05], [0.3, 0.42, 0.11],
      [0.2, 0.28, 0.06], [0.12, 0.5, 0.08], [0.4, 0.3, 0.05], [0.05, 0.3, 0.05], [0.97, 0.22, 0.05],
    ];
    spots.forEach(([x, y, r], i) => {
      s.fillStyle = i % 3 === 1 ? light : color;
      star(s, x * SIDE_W, y * SIDE_H, r * SIDE_H * 1.6, -Math.PI / 2 + i);
    });
    t.fillStyle = color;
    star(t, TOP_W / 2, TOP_H * 0.5, TOP_H * 0.3);
    t.fillStyle = light;
    star(t, TOP_W * 0.2, TOP_H * 0.3, TOP_H * 0.09, 0.3);
    star(t, TOP_W * 0.8, TOP_H * 0.3, TOP_H * 0.09, -0.3);
  },

  bolt(s, t, color) {
    const ink = shade(color, -0.3);
    const w = SIDE_W;
    const h = SIDE_H;
    bolt(
      s,
      [
        [w * 0.99, h * 0.3], [w * 0.62, h * 0.36], [w * 0.68, h * 0.47], [w * 0.3, h * 0.44], [w * 0.36, h * 0.55],
        [w * 0.02, h * 0.5], [w * 0.42, h * 0.66], [w * 0.36, h * 0.56], [w * 0.74, h * 0.6], [w * 0.68, h * 0.48],
      ],
      color,
      ink
    );
    bolt(
      t,
      [
        [TOP_W * 0.6, TOP_H * 0.04], [TOP_W * 0.3, TOP_H * 0.52], [TOP_W * 0.48, TOP_H * 0.52], [TOP_W * 0.36, TOP_H * 0.96],
        [TOP_W * 0.72, TOP_H * 0.4], [TOP_W * 0.53, TOP_H * 0.4], [TOP_W * 0.68, TOP_H * 0.04],
      ],
      color,
      ink
    );
  },

  argyle(s, t, color) {
    const light = shade(color, 0.22);
    const dw = SIDE_H * 0.2;
    const dh = SIDE_H * 0.15;
    const cy = SIDE_H * 0.46;
    for (let i = 0, x = SIDE_W; x > -dw; x -= dw * 2, i++) {
      s.fillStyle = i % 2 ? light : color;
      s.beginPath();
      s.moveTo(x, cy - dh);
      s.lineTo(x + dw, cy);
      s.lineTo(x, cy + dh);
      s.lineTo(x - dw, cy);
      s.closePath();
      s.fill();
    }
    s.strokeStyle = '#f6f3ea';
    s.lineWidth = 3;
    s.setLineDash([10, 8]);
    for (let x = SIDE_W + dw; x > -dw * 2; x -= dw * 2) {
      s.beginPath();
      s.moveTo(x - dw * 2, cy - dh);
      s.lineTo(x, cy + dh);
      s.moveTo(x - dw * 2, cy + dh);
      s.lineTo(x, cy - dh);
      s.stroke();
    }
    const tw = TOP_W / 6;
    for (let i = 0; i < 6; i++) {
      t.fillStyle = i % 2 ? light : color;
      t.beginPath();
      t.moveTo(tw * (i + 0.5), TOP_H * 0.2);
      t.lineTo(tw * (i + 1), TOP_H * 0.45);
      t.lineTo(tw * (i + 0.5), TOP_H * 0.7);
      t.lineTo(tw * i, TOP_H * 0.45);
      t.closePath();
      t.fill();
    }
  },

  number(s, t, color, config) {
    const label = String(config.number);
    const ink = '#1b1726';
    const roundel = (ctx, x, y, r) => {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f6f3ea';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ink;
      ctx.font = `900 ${r * (label.length > 1 ? 1.15 : 1.5)}px system-ui, "Segoe UI", Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x, y + r * 0.07);
    };
    // a colour band with a number roundel on the rear quarter and the front wing
    s.fillStyle = color;
    s.fillRect(0, SIDE_H * 0.38, SIDE_W, SIDE_H * 0.07);
    roundel(s, SIDE_W * 0.21, SIDE_H * 0.42, SIDE_H * 0.17);
    roundel(s, SIDE_W * 0.79, SIDE_H * 0.42, SIDE_H * 0.17);
    t.fillStyle = color;
    t.fillRect(0, TOP_H * 0.44, TOP_W, TOP_H * 0.1);
    roundel(t, TOP_W / 2, TOP_H * 0.5, TOP_H * 0.3);
  },
};

/**
 * Textures for a config's decal. Cached, so carts with the same decal share.
 * @returns {{ side: THREE.Texture|null, top: THREE.Texture|null, blank: THREE.Texture, unmirror: boolean }|null}
 */
export function decalTextures(config) {
  const painter = PAINTERS[config.decal];
  if (!painter || typeof document === 'undefined') return null;
  const key = `${config.decal}|${config.decalColor}|${config.decal === 'number' ? config.number : ''}`;
  if (cache.has(key)) return cache.get(key);
  if (!blank) blank = texture(canvas(2, 2));
  const side = canvas(SIDE_W, SIDE_H);
  const top = canvas(TOP_W, TOP_H);
  painter(side.getContext('2d'), top.getContext('2d'), config.decalColor, config);
  const entry = { side: texture(side), top: texture(top), blank, unmirror: config.decal === 'number' };
  cache.set(key, entry);
  if (cache.size > 48) {
    const oldest = cache.keys().next().value;
    const old = cache.get(oldest);
    old.side.dispose();
    old.top.dispose();
    cache.delete(oldest);
  }
  return entry;
}
