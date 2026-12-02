// Builder for "bowl" courses: a fairway that winds along a path, ringed by hills so nothing rolls out.
import { SURF } from '../constants.js';
import { fbm, noise2, pathDist, smoothstep, mulberry32, clamp } from '../math.js';

export function makeBowlCourse(def) {
  const { path, tee, hole, seed } = def;
  const ponds = def.ponds || [];
  const lakes = def.lakes || []; // frozen, flat, drivable
  const bunkers = def.bunkers || [];
  const fairwayW = def.fairwayW || 15;
  const greenR = def.greenR || 17;
  const hillAmp = def.hillAmp ?? 3;
  const waterDrop = 1.3;

  const ell = (b, x, z) => Math.hypot((x - b.x) / b.rx, (z - b.z) / b.rz);

  function heightAt(x, z) {
    const pd = pathDist(x, z, path);
    const dHole = Math.hypot(x - hole.x, z - hole.z);
    const dTee = Math.hypot(x - tee.x, z - tee.z);
    let amp = 0.4 + 0.6 * smoothstep(8, 30, pd.d);
    let flat = Math.max(1 - smoothstep(greenR - 5, greenR + 14, dHole), 1 - smoothstep(13, 24, dTee));
    for (const p of ponds) flat = Math.max(flat, 1 - smoothstep(p.r, p.r + 16, Math.hypot(x - p.x, z - p.z)));
    for (const p of lakes) flat = Math.max(flat, 1 - smoothstep(p.r - 2, p.r + 10, Math.hypot(x - p.x, z - p.z)));
    let h = (fbm(x / 55, z / 55, seed) * hillAmp + fbm(x / 17, z / 17, seed + 3) * 0.5) * amp * (1 - flat);
    h += (1 - smoothstep(greenR - 4, greenR + 14, dHole)) * (def.greenLift ?? 1.2);
    const over = Math.max(0, pd.d - (def.bowlStart || 42));
    h += Math.min(36, (over / 10) * (over / 10) * 2.2);
    for (const p of ponds) h -= 4.6 * (1 - smoothstep(p.r * 0.5, p.r + 3, Math.hypot(x - p.x, z - p.z)));
    for (const b of bunkers) h -= 1.1 * (1 - smoothstep(0.45, 1.05, ell(b, x, z)));
    return h;
  }

  function surfaceAt(x, z) {
    for (const b of bunkers) if (ell(b, x, z) < 0.92) return def.bunkerSurf ?? SURF.SAND;
    for (const p of ponds) if (Math.hypot(x - p.x, z - p.z) < p.r + 1) return SURF.SAND;
    for (const p of lakes) if (Math.hypot(x - p.x, z - p.z) < p.r) return SURF.ICE;
    if (Math.hypot(x - hole.x, z - hole.z) < greenR) return SURF.GREEN;
    if (Math.hypot(x - tee.x, z - tee.z) < 12) return SURF.TEE;
    const pd = pathDist(x, z, path);
    if (pd.d < fairwayW + noise2(x / 9, z / 9, seed + 5) * 2.5) return def.fairwaySurf ?? SURF.FAIRWAY;
    return def.roughSurf ?? SURF.ROUGH;
  }

  const B = def.bounds;
  const maskAt = (x, z) => x > B.minX && x < B.maxX && z > B.minZ && z < B.maxZ && pathDist(x, z, path).d < (def.maskDist || 78);
  const inWater = (x, z) => ponds.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + 6);

  // Scatter props deterministically.
  const rng = mulberry32(seed * 7919);
  const props = [...(def.props || [])];
  const blocked = (x, z, pad) =>
    props.some((p) => Math.hypot(p.x - x, p.z - z) < pad) ||
    ponds.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + 6) ||
    lakes.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + 4) ||
    Math.hypot(x - hole.x, z - hole.z) < greenR + 8 || Math.hypot(x - tee.x, z - tee.z) < 22;
  for (const sc of def.scatter || []) {
    let placed = 0;
    for (let i = 0; i < sc.count * 12 && placed < sc.count; i++) {
      const x = B.minX + rng() * (B.maxX - B.minX), z = B.minZ + rng() * (B.maxZ - B.minZ);
      const d = pathDist(x, z, path).d;
      if (d < sc.min || d > sc.max || blocked(x, z, sc.pad || 5)) continue;
      const kind = Array.isArray(sc.kind) ? sc.kind[Math.floor(rng() * sc.kind.length)] : sc.kind;
      props.push({ kind, x, z, s: sc.s0 + rng() * (sc.s1 - sc.s0), rot: rng() * Math.PI * 2, v: Math.floor(rng() * 1000) });
      placed++;
    }
  }
  for (const p of props) if (p.y === undefined) p.y = heightAt(p.x, p.z);
  // Lily pads float on the ponds.
  const waterY = ponds.length ? heightAt(ponds[0].x + ponds[0].r + 14, ponds[0].z) - waterDrop : null;
  for (const pond of ponds) for (let i = 0; i < (def.lilies || 0); i++) {
    const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * pond.r * 0.62;
    props.push({ kind: 'lilypad', x: pond.x + Math.cos(a) * r, z: pond.z + Math.sin(a) * r, y: waterY + 0.1, s: 0.7 + rng() * 0.6, rot: rng() * Math.PI * 2, v: 0 });
  }

  return {
    id: def.id, name: def.name, par: def.par, theme: def.theme, music: def.music,
    bounds: B, cell: def.cell || 2.5,
    tee, hole: { ...hole, y: heightAt(hole.x, hole.z) },
    killY: -30,
    waterY,
    ponds, lakes, path,
    heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, inWater,
    props, decks: [],
    describe: def.describe,
  };
}

export { clamp };
