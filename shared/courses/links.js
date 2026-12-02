// Builder for realistic parkland holes: a tee box, a mown fairway that follows the line of play,
// first-cut rough, shaped greens with collars and tiers, bunkers, lakes and creeks with real water
// volumes, cart paths with bridges, and tree-lined corridors. Everything is deterministic so the
// server and every client build the same hole.
//
// A hole is described in metres along its line of play (`path`, tee first, green last), which is how
// golf course architects think about it: "fairway bunker at 160 on the right", "creek at 300".
import { SURF } from '../constants.js';
import { fbm, noise2, pathDist, segDist, smoothstep, mulberry32, clamp, lerp } from '../math.js';

/** Piecewise curve through [[along, value], ...] keys, eased between keys. */
function curve(keys) {
  return (a) => {
    if (a <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [a1, v1] = keys[i];
      if (a <= a1) {
        const [a0, v0] = keys[i - 1];
        const t = (a - a0) / (a1 - a0);
        return lerp(v0, v1, t * t * (3 - 2 * t));
      }
    }
    return keys[keys.length - 1][1];
  };
}
const polyLen = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
const rotXZ = (dx, dz, rot) => { const c = Math.cos(rot), s = Math.sin(rot); return [dx * c - dz * s, dx * s + dz * c]; };

/**
 * Signed-distance-ish shape helper. Shapes are ellipses {x, z, rx, rz, rot} or capsule chains
 * {pts: [[x,z],...], w}. Returns roughly metres outside the edge (negative inside).
 */
function shapeDist(sh, x, z, wobble = 0, seed = 0) {
  let d;
  if (sh.pts) {
    let best = Infinity;
    for (let i = 0; i < sh.pts.length - 1; i++) {
      const a = sh.pts[i], b = sh.pts[i + 1];
      best = Math.min(best, segDist(x, z, a[0], a[1], b[0], b[1]).d);
    }
    d = best - sh.w;
  } else {
    const [lx, lz] = rotXZ(x - sh.x, z - sh.z, -(sh.rot || 0));
    const e = Math.hypot(lx / sh.rx, lz / sh.rz);
    d = (e - 1) * Math.min(sh.rx, sh.rz);
  }
  if (wobble) d += noise2(x / 11, z / 11, seed) * wobble;
  return d;
}
const shapeBox = (sh, pad) => {
  if (sh.pts) {
    const xs = sh.pts.map((p) => p[0]), zs = sh.pts.map((p) => p[1]);
    return { minX: Math.min(...xs) - sh.w - pad, maxX: Math.max(...xs) + sh.w + pad, minZ: Math.min(...zs) - sh.w - pad, maxZ: Math.max(...zs) + sh.w + pad };
  }
  const r = Math.max(sh.rx, sh.rz) + pad;
  return { minX: sh.x - r, maxX: sh.x + r, minZ: sh.z - r, maxZ: sh.z + r };
};
const inBox = (b, x, z) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ;

export function makeLinksHole(def) {
  const seed = def.seed;
  const path = def.path;
  const L = polyLen(path);
  const corridor = def.corridor ?? 62;
  const wallW = 44;
  const profile = curve(def.profile || [[0, 0], [L, 0]]);
  const fwW = curve(def.fairway); // half width; 0 means no fairway there
  const tee = { x: path[0][0], z: path[0][1] };
  const teeLift = def.teeLift ?? 1.2;
  const G = { rx: 16, rz: 19, lift: 0.8, ramp: 11, ...def.green };
  G.tilt = G.tilt || [0, 0];
  if (G.rot === undefined) {
    const a = path[path.length - 2], b = path[path.length - 1];
    G.rot = -Math.atan2(b[0] - a[0], b[1] - a[1]);
  }
  const pin = def.pin || { x: G.x, z: G.z };
  const bunkers = (def.bunkers || []).map((b) => ({ depth: 1.3, rot: 0, ...b }));
  const mounds = def.mounds || [];
  const cartPath = def.cartPath || null;
  const cartW = 2.2;

  // --- line-of-play helpers
  const teeBox = (x, z) => { // signed distance to the tee rectangle (carts park 11 m behind the tee markers)
    const dx = Math.abs(x - tee.x) - 13, dz = Math.abs(z - (tee.z - 6)) - 14;
    return Math.max(dx, dz);
  };
  const greenE = (x, z) => {
    const [lx, lz] = rotXZ(x - G.x, z - G.z, -G.rot);
    return Math.hypot(lx / G.rx, lz / G.rz) + noise2(x / 7, z / 7, seed + 21) * 0.06;
  };
  const greenEdgeDist = (x, z) => (greenE(x, z) - 1) * Math.min(G.rx, G.rz);
  const bunkerE = (b, x, z) => {
    const [lx, lz] = rotXZ(x - b.x, z - b.z, -b.rot);
    return Math.hypot(lx / b.rx, lz / b.rz) + noise2(x / 4.5, z / 4.5, seed + 31) * 0.09;
  };

  // --- base terrain before water is carved
  const gAlong = pathDist(G.x, G.z, path).along;
  const greenBase = profile(gAlong) + G.lift;
  const teeH = profile(0) + teeLift;
  function greenSurface(x, z) {
    const dx = x - G.x, dz = z - G.z;
    let h = greenBase + dx * G.tilt[0] + dz * G.tilt[1] + fbm(x / 13, z / 13, seed + 4) * 0.35;
    if (G.tier) { // a step across the green, perpendicular to tier.dir
      const t = (dx * G.tier.dir[0] + dz * G.tier.dir[1]) - (G.tier.at || 0);
      h += smoothstep(-3, 3, t) * G.tier.h;
    }
    return h;
  }
  const pinH = greenSurface(pin.x, pin.z);

  function baseHeight(x, z) {
    const pd = pathDist(x, z, path);
    const fw = Math.max(fwW(pd.along), 14);
    let h = profile(pd.along);
    // Gentle roll on the fairway, bigger rumples in the rough, framing mounds just off the fairway.
    const rough = smoothstep(fw, fw + 24, pd.d);
    h += fbm(x / 46, z / 46, seed) * (0.9 + rough * 2.6) + fbm(x / 15, z / 15, seed + 3) * 0.35 * rough;
    h += (def.sideMounds ?? 1.6) * Math.exp(-(((pd.d - fw - 9) / 7) ** 2)) * (0.6 + 0.4 * noise2(pd.along / 30, 0, seed + 8));
    for (const m of mounds) h += m.h * Math.exp(-((x - m.x) ** 2 + (z - m.z) ** 2) / (m.r * m.r));
    // The hole sits in a valley: past the corridor the land climbs into wooded hills.
    const over = Math.max(0, pd.d - corridor);
    h += Math.min(38, (over / 10) * (over / 10) * 2.2);
    // Tee box: a flat raised platform.
    const tb = teeBox(x, z);
    h = lerp(h, teeH, 1 - smoothstep(0, 9, tb));
    // Green: shaped surface with a collar, blended into its surrounds (a false front when lifted).
    const ge = greenEdgeDist(x, z);
    if (ge < G.ramp + 4) {
      let gh = greenSurface(x, z);
      const dp = Math.hypot(x - pin.x, z - pin.z);
      gh = lerp(pinH, gh, smoothstep(2.5, 6.5, dp)); // the cup sits on a flat spot
      h = lerp(h, gh, 1 - smoothstep(2, G.ramp + 2, ge));
    }
    for (const b of bunkers) {
      const e = bunkerE(b, x, z);
      if (e < 1.5) h += -b.depth * (1 - smoothstep(0.5, 1.0, e)) + (b.lip ?? 0.35) * Math.exp(-(((e - 1.08) / 0.12) ** 2));
    }
    return h;
  }

  // --- water: lakes (ellipses) and creeks (capsule chains) with their own flat surface level
  const lakes = (def.lakes || []).map((lk, i) => {
    const w = { depth: 3.6, wobble: lk.pts ? 1.5 : 3.5, shore: 9, ...lk, seed: seed + 50 + i };
    w.keep = (lk.keep || []); // land kept dry inside the lake outline (peninsulas, causeways)
    w.box = shapeBox(w, w.shore + 4);
    return w;
  });
  const lakeDist = (w, x, z) => {
    let d = shapeDist(w, x, z, w.wobble, w.seed);
    for (const k of w.keep) d = Math.max(d, -shapeDist(k, x, z, 1, w.seed + 9));
    return d;
  };
  for (const w of lakes) {
    if (w.level !== undefined) continue;
    // Water sits a little below the lowest point of its banks, so it can never spill.
    let lo = Infinity;
    for (let x = w.box.minX; x <= w.box.maxX; x += 2) for (let z = w.box.minZ; z <= w.box.maxZ; z += 2) {
      const d = lakeDist(w, x, z);
      if (d > 0.5 && d < 3) lo = Math.min(lo, baseHeight(x, z));
    }
    w.level = lo - 0.9;
  }

  function heightAt(x, z) {
    let h = baseHeight(x, z);
    for (const w of lakes) {
      if (!inBox(w.box, x, z)) continue;
      const d = lakeDist(w, x, z);
      if (d < 0) h = Math.min(h, w.level - 0.35 - w.depth * smoothstep(0, 9, -d));
      else if (d < w.shore) {
        // Banks slope down to the water, except where a green or tee sits right on the edge.
        const keep = Math.max(1 - smoothstep(0.5, 4, greenEdgeDist(x, z)), 1 - smoothstep(0, 4, teeBox(x, z)));
        h = lerp(lerp(w.level + 0.35, Math.max(h, w.level + 0.35), smoothstep(0, w.shore, d)), Math.max(h, w.level + 0.35), keep);
      }
    }
    return h;
  }
  /** Water surface height at (x, z), or null when there is no water there. */
  function waterAt(x, z) {
    for (const w of lakes) if (inBox(w.box, x, z) && lakeDist(w, x, z) < 0.4) return w.level;
    return null;
  }
  const inWater = (x, z) => lakes.some((w) => inBox(w.box, x, z) && lakeDist(w, x, z) < 3);
  const cartPathD = (x, z) => (cartPath ? pathDist(x, z, cartPath).d : Infinity);

  function surfaceAt(x, z) {
    for (const w of lakes) if (inBox(w.box, x, z) && lakeDist(w, x, z) < 0) return SURF.ROCK;
    for (const b of bunkers) if (bunkerE(b, x, z) < 0.93) return SURF.SAND;
    const ge = greenE(x, z);
    if (ge < 1) return SURF.GREEN;
    if (cartPathD(x, z) < cartW) return SURF.PATH;
    if (ge < 1 + 3.2 / Math.min(G.rx, G.rz)) return SURF.FAIRWAY; // collar
    if (teeBox(x, z) < 0) return SURF.TEE;
    const pd = pathDist(x, z, path);
    const fw = fwW(pd.along);
    if (fw > 0.5 && pd.d < fw + noise2(x / 13, z / 13, seed + 5) * 2.2) return SURF.FAIRWAY;
    return SURF.ROUGH;
  }

  // --- bounds and mask
  const pad = corridor + wallW + 4;
  const xs = path.map((p) => p[0]), zs = path.map((p) => p[1]);
  const bounds = {
    minX: Math.floor(Math.min(...xs) - pad), maxX: Math.ceil(Math.max(...xs) + pad),
    minZ: Math.floor(Math.min(...zs) - pad), maxZ: Math.ceil(Math.max(...zs) + pad),
  };
  const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ && pathDist(x, z, path).d < corridor + wallW;

  // --- bridges: wherever the cart path crosses water, lay a plank deck across it
  const decks = [];
  if (cartPath) {
    const step = 1;
    const samples = [];
    let acc = 0;
    for (let i = 0; i < cartPath.length - 1; i++) {
      const a = cartPath[i], b = cartPath[i + 1];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let s = 0; s < l; s += step) {
        const t = s / l, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
        samples.push({ x, z, along: acc + s, dir: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], wet: lakes.some((w) => inBox(w.box, x, z) && lakeDist(w, x, z) < 1.5) });
      }
      acc += l;
    }
    for (let i = 0; i < samples.length; i++) {
      if (!samples[i].wet) continue;
      let j = i;
      while (j + 1 < samples.length && samples[j + 1].wet) j++;
      const level = Math.max(...lakes.map((w) => w.level));
      const top = level + 1.1;
      // Walk out to where the bank is as high as the deck so the ends meet the ground.
      let a = i, b = j;
      while (a > 0 && i - a < 14 && heightAt(samples[a].x, samples[a].z) < top - 0.1) a--;
      while (b < samples.length - 1 && b - j < 14 && heightAt(samples[b].x, samples[b].z) < top - 0.1) b++;
      const segLen = 2;
      for (let k = a; k < b; k += segLen) {
        const s0 = samples[k], s1 = samples[Math.min(b, k + segLen)];
        const h0 = Math.max(top, heightAt(s0.x, s0.z) + 0.12), h1 = Math.max(top, heightAt(s1.x, s1.z) + 0.12);
        const x = (s0.x + s1.x) / 2, z = (s0.z + s1.z) / 2;
        const len = Math.hypot(s1.x - s0.x, s1.z - s0.z);
        if (len < 0.5) continue;
        const yaw = Math.atan2(s1.x - s0.x, s1.z - s0.z);
        const pitch = -Math.atan2(h1 - h0, len);
        const hw = 3.6;
        decks.push({ x, y: (h0 + h1) / 2 - 0.35, z, yaw, pitch, hx: hw, hy: 0.35, hz: Math.hypot(len, h1 - h0) / 2 + 0.06, kind: 'deck' });
        const wet = s0.wet || s1.wet;
        if (!wet) continue;
        const dx = Math.sin(yaw), dz = Math.cos(yaw);
        for (const side of [-1, 1]) {
          const ox = dz * side * (hw - 0.25), oz = -dx * side * (hw - 0.25);
          decks.push({ x: x + ox, y: (h0 + h1) / 2 + 0.7, z: z + oz, yaw, pitch, hx: 0.22, hy: 0.7, hz: Math.hypot(len, h1 - h0) / 2 + 0.06, kind: 'rail' });
        }
      }
      i = b;
    }
  }

  // --- props: hand placed ones first, then scatter by zone
  const rng = mulberry32(seed * 7919 + 13);
  const props = (def.props || []).map((p) => ({ s: 1, rot: rng() * Math.PI * 2, v: Math.floor(rng() * 1000), ...p }));
  const deckPts = decks.filter((d) => d.kind === 'deck');
  // Space a prop must keep clear of: the playing surfaces, water, paths, bridges and other props.
  function clearOf(x, z, pad, zone) {
    if (!maskAt(x, z)) return false;
    if (props.some((p) => Math.abs(p.x - x) < pad && Math.abs(p.z - z) < pad && Math.hypot(p.x - x, p.z - z) < pad)) return false;
    if (zone === 'water') return !props.some((p) => Math.hypot(p.x - x, p.z - z) < pad) && !deckPts.some((d) => Math.hypot(d.x - x, d.z - z) < 6);
    if (zone !== 'shore' && lakes.some((w) => inBox(w.box, x, z) && lakeDist(w, x, z) < 4)) return false;
    if (zone === 'shore' && lakes.some((w) => inBox(w.box, x, z) && lakeDist(w, x, z) < -1.2)) return false;
    if (cartPathD(x, z) < cartW + 2.5) return false;
    if (deckPts.some((d) => Math.hypot(d.x - x, d.z - z) < 6)) return false;
    if (greenEdgeDist(x, z) < (zone === 'deco' ? 3 : 12)) return false;
    if (teeBox(x, z) < (zone === 'deco' ? 2 : 8)) return false;
    if (bunkers.some((b) => bunkerE(b, x, z) < (zone === 'deco' ? 1.1 : 1.6))) return false;
    if (Math.hypot(x - tee.x, z - (tee.z - 11)) < 16) return false;
    return true;
  }
  // Zones in metres from the line of play: `edge` is measured from the fairway edge.
  for (const sc of def.scatter || []) {
    let placed = 0;
    const kinds = Array.isArray(sc.kind) ? sc.kind : [sc.kind];
    for (let i = 0; i < sc.count * 25 && placed < sc.count; i++) {
      let x, z;
      if (sc.near) { // around a point (e.g. a grove behind the green)
        const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * sc.near.r;
        x = sc.near.x + Math.cos(a) * r; z = sc.near.z + Math.sin(a) * r;
      } else {
        x = bounds.minX + rng() * (bounds.maxX - bounds.minX); z = bounds.minZ + rng() * (bounds.maxZ - bounds.minZ);
      }
      const pd = pathDist(x, z, path);
      if (sc.along && (pd.along < sc.along[0] || pd.along > sc.along[1])) continue;
      if (sc.zone === 'shore' || sc.zone === 'water') {
        const sd = Math.min(...lakes.map((w) => (inBox(w.box, x, z) ? lakeDist(w, x, z) : Infinity)));
        if (!(sd > (sc.min ?? -1) && sd < (sc.max ?? 2))) continue;
      } else if (!sc.near) {
        const edge = pd.d - Math.max(fwW(pd.along), 6);
        if (edge < sc.min || edge > sc.max) continue;
      }
      if (!clearOf(x, z, sc.pad ?? 5, sc.zone)) continue;
      const p = { kind: kinds[Math.floor(rng() * kinds.length)], x, z, s: sc.s0 + rng() * (sc.s1 - sc.s0), rot: rng() * Math.PI * 2, v: Math.floor(rng() * 1000) };
      if (sc.zone === 'water') p.y = waterAt(x, z) + 0.06; // floats (lily pads)
      props.push(p);
      placed++;
    }
  }
  for (const p of props) {
    if (p.y === undefined) p.y = heightAt(p.x, p.z) - (p.sink ?? 0.15);
  }

  const mainLake = lakes[0];
  return {
    id: def.id, name: def.name, par: def.par, theme: def.theme || 'parkland', music: def.music || 'green',
    describe: def.describe, length: Math.round(L), course: def.course,
    bounds, cell: def.cell || 2.5,
    tee, hole: { x: pin.x, z: pin.z, y: heightAt(pin.x, pin.z) },
    killY: Math.min(-30, profile(0) - 40),
    // Water volumes. `waterAt` gives the surface height at a point (null when dry); `waters` lists each body
    // of water with its outline test for effects such as underwater tinting.
    waterY: mainLake ? mainLake.level : null,
    waterAt,
    waters: lakes.map((w) => ({ level: w.level, depth: w.depth + 0.35, box: w.box, contains: (x, z) => lakeDist(w, x, z) < 0, dist: (x, z) => lakeDist(w, x, z) })),
    ponds: [], lakes: [], path, cartPath,
    heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, inWater,
    props, decks,
  };
}
