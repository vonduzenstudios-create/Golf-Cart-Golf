// Haunted Manor: a spooky mini golf hole. A walled carpet lane winds through a foggy graveyard, past a
// patch of giant pumpkins, up a ramp in through the manor's front door, along the creaking hall and out
// the back, down to the green. Bumpers are box colliders; the manor's walls and roof are box colliders
// too, and the client draws the manor itself as one code-built prop ('manor').
import { SURF } from '../constants.js';
import { fbm, pathDist, pointAlong, smoothstep, mulberry32 } from '../math.js';

const seed = 66;

// Centre line of the lane, smoothed so the bumper walls bend in curves instead of corners.
function chaikin(pts, n) {
  for (let k = 0; k < n; k++) {
    const out = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      out.push([ax * 0.75 + bx * 0.25, az * 0.75 + bz * 0.25], [ax * 0.25 + bx * 0.75, az * 0.25 + bz * 0.75]);
    }
    out.push(pts.at(-1));
    pts = out;
  }
  return pts;
}
// The manor hall is the straight run at x = 48; Chaikin keeps straight runs straight.
const MANOR = { x: 48, z0: 98, z1: 138, floor: 5, halfW: 10, wallH: 9 };
const RAMP_UP = [MANOR.z0 - 15, MANOR.z0], RAMP_DOWN = [MANOR.z1, MANOR.z1 + 15];
const path = chaikin([[0, -14], [0, 26], [-4, 42], [16, 60], [40, 70], [48, 82], [48, 160], [40, 172], [28, 180]], 3);
const tee = { x: 0, z: 0 };
const hole = { x: 28, z: 180 };
const greenR = 17;
const segLen = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
const length = Math.round(segLen(path) - 14);

// Lane half-width: 14 in the open, narrowing to the manor's hall.
const inManorZ = (x, z) => Math.abs(x - MANOR.x) < MANOR.halfW + 8 && z > RAMP_UP[0] - 10 && z < RAMP_DOWN[1] + 10;
function laneHalfW(x, z) {
  if (Math.abs(x - MANOR.x) > 30) return 14;
  // Funnel in over the 14 m before the ramp, and back out after it.
  const k = Math.min(smoothstep(RAMP_UP[0] - 16, RAMP_UP[0] - 2, z), 1 - smoothstep(RAMP_DOWN[1] + 2, RAMP_DOWN[1] + 16, z));
  return 14 - (14 - (MANOR.halfW - 0.6)) * k;
}
// Floor height of the lane: flat, with the ramp up into the manor and back down.
function floorAt(x, z) {
  if (Math.abs(x - MANOR.x) > MANOR.halfW + 14) return 0;
  const up = smoothstep(RAMP_UP[0], RAMP_UP[1], z), down = 1 - smoothstep(RAMP_DOWN[0], RAMP_DOWN[1], z);
  return MANOR.floor * Math.min(up, down) * (Math.abs(x - MANOR.x) > MANOR.halfW + 4 ? 1 - smoothstep(MANOR.halfW + 4, MANOR.halfW + 14, Math.abs(x - MANOR.x)) : 1);
}
function laneDist(x, z) {
  const pd = pathDist(x, z, path);
  return { d: pd.d - laneHalfW(x, z), along: pd.along };
}
const inGreen = (x, z) => Math.hypot(x - hole.x, z - hole.z) < greenR;
const inLane = (x, z, pad = 0) => laneDist(x, z).d < -pad || Math.hypot(x - hole.x, z - hole.z) < greenR - pad;

function heightAt(x, z) {
  const ld = laneDist(x, z);
  const dg = Math.hypot(x - hole.x, z - hole.z) - greenR;
  const out = Math.min(ld.d, dg); // metres outside the lane (negative inside)
  const base = floorAt(x, z);
  const dTee = Math.hypot(x - tee.x, z - tee.z), dHole = Math.hypot(x - hole.x, z - hole.z);
  if (out < 0) {
    // Carpet: gentle rolls in the graveyard, flat at the tee, in the manor and on the green.
    const flat = Math.max(1 - smoothstep(10, 22, dTee), 1 - smoothstep(greenR - 2, greenR + 10, dHole), inManorZ(x, z) ? 1 : 0);
    return base + fbm(x / 22, z / 22, seed) * 1.1 * (1 - flat) + (1 - smoothstep(greenR - 6, greenR + 4, dHole)) * 0.4;
  }
  // Graveyard ground behind the bumpers: a step up, then lumpy, then the bowl that keeps balls in.
  const over = Math.max(0, out - 26);
  return base + 1 + smoothstep(0, 3, out) * 0.4 + fbm(x / 14, z / 14, seed + 4) * 1.6 * smoothstep(3, 10, out) + Math.min(34, (over / 8) * (over / 8) * 2);
}

function surfaceAt(x, z) {
  if (inGreen(x, z)) return SURF.GREEN;
  if (Math.hypot(x - tee.x, z - tee.z) < 12) return SURF.TEE;
  const ld = laneDist(x, z);
  if (ld.d < 0) return inManorZ(x, z) && z > RAMP_UP[0] && z < RAMP_DOWN[1] ? SURF.BRIDGE : SURF.FAIRWAY;
  if (ld.d < 2.2) return SURF.PATH;
  return SURF.ROUGH;
}

const bounds = { minX: -90, maxX: 128, minZ: -84, maxZ: 256 };
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ && pathDist(x, z, path).d < 72;

// ------------------------------------------------------------------ colliders and props
const decks = [];
const props = [];
const solidBox = (x, y, z, hx, hy, hz, yaw = 0, pitch = 0, extra = {}) => decks.push({ x, y, z, hx, hy, hz, yaw, pitch, kind: 'solid', ...extra });

// Bumper walls: short wall pieces along both sides of the lane, round the tee end and round the green.
const BUMP_H = 1.3, BUMP_W = 0.45;
const manorWalls = (x, z) => Math.abs(x - MANOR.x) < MANOR.halfW + 2 && z > MANOR.z0 - 0.5 && z < MANOR.z1 + 0.5;
function bumperAt(x, z, dirX, dirZ, len) {
  if (inLane(x, z, 0.9) || manorWalls(x, z)) return;
  if (!inLane(x - dirZ * 1.4, z + dirX * 1.4) && !inLane(x + dirZ * 1.4, z - dirX * 1.4)) return;
  const y0 = floorAt(x - dirX * len / 2, z - dirZ * len / 2), y1 = floorAt(x + dirX * len / 2, z + dirZ * len / 2);
  const pitch = -Math.atan2(y1 - y0, len);
  decks.push({ x, y: (y0 + y1) / 2 + BUMP_H / 2 - 0.25, z, yaw: Math.atan2(dirX, dirZ), pitch, hx: BUMP_W, hy: BUMP_H / 2 + 0.35, hz: len / 2 + 0.12, kind: 'wall', color: '#5b4a7a' });
}
{
  const L = segLen(path), step = 2;
  for (let a = step / 2; a < L; a += step) {
    const p = pointAlong(path, a), q = pointAlong(path, Math.min(L, a + 0.5)), r = pointAlong(path, Math.max(0, a - 0.5));
    let tx = q.x - r.x, tz = q.z - r.z;
    const tl = Math.hypot(tx, tz); tx /= tl; tz /= tl;
    const hw = laneHalfW(p.x, p.z) + BUMP_W;
    for (const side of [-1, 1]) bumperAt(p.x + tz * side * hw, p.z - tx * side * hw, tx, tz, step);
  }
  // Round the tee end.
  const s = path[0], hw = 14 + BUMP_W;
  for (let a = 0; a < Math.PI; a += step / hw) {
    const ang = Math.PI + a; // behind the tee (-z half)
    const x = s[0] + Math.cos(ang) * hw, z = s[1] + Math.sin(ang) * hw;
    bumperAt(x, z, -Math.sin(ang), Math.cos(ang), step);
  }
  // Round the green.
  const gr = greenR + BUMP_W;
  for (let a = 0; a < Math.PI * 2; a += step / gr) {
    const x = hole.x + Math.cos(a) * gr, z = hole.z + Math.sin(a) * gr;
    bumperAt(x, z, -Math.sin(a), Math.cos(a), step);
  }
}

// The manor: side walls, front and back walls either side of the doors, a lintel over each door, and a
// gable roof. One 'manor' prop draws all of it.
{
  const M = MANOR, cx = M.x, zm = (M.z0 + M.z1) / 2, hl = (M.z1 - M.z0) / 2, y0 = M.floor;
  for (const side of [-1, 1]) {
    solidBox(cx + side * (M.halfW + 0.5), y0 + M.wallH / 2 - 1, zm, 0.5, M.wallH / 2 + 1, hl + 0.5);
    // Flank walls beside each door, wider than the hall so the facade reads as a house.
    for (const zz of [M.z0, M.z1]) solidBox(cx + side * (M.halfW + 4.5), y0 + M.wallH / 2 - 2, zz, 3.5, M.wallH / 2 + 2, 0.5);
  }
  for (const zz of [M.z0, M.z1]) solidBox(cx, y0 + M.wallH - 1, zz, M.halfW, 1.5, 0.5);
  // Gable roof: two slabs, tilted about the hall's long axis.
  const span = M.halfW + 6, rise = 7, slope = Math.atan2(rise, span);
  for (const side of [-1, 1]) {
    const w = Math.hypot(span, rise) / 2;
    decks.push({ x: cx + side * span / 2, y: y0 + M.wallH + 1 + rise / 2, z: zm, hx: hl + 3, hy: 0.4, hz: w, yaw: Math.PI / 2, pitch: side * slope, kind: 'solid' });
  }
  props.push({ kind: 'manor', x: cx, y: y0, z: zm, s: 1, rot: 0, v: 0 });
}

// Gravestones in the graveyard run and a crypt in the middle of the fairway; giant pumpkins in the bend.
const lanePt = (along, off) => {
  const p = pointAlong(path, along), q = pointAlong(path, along + 1);
  const tx = q.x - p.x, tz = q.z - p.z, tl = Math.hypot(tx, tz);
  return { x: p.x + (tz / tl) * off, z: p.z - (tx / tl) * off, yaw: Math.atan2(tx, tz) };
};
const graves = [[22, 9, 1], [50, -9, 2], [56, 8, 0], [66, 9, 1], [72, -8.5, 2]];
graves.forEach(([a, off, v], i) => {
  const p = lanePt(a, off);
  const y = heightAt(p.x, p.z);
  const rot = p.yaw + (i % 2 ? 0.12 : -0.1);
  props.push({ kind: 'grave', x: p.x, y, z: p.z, s: 1, rot, v });
  solidBox(p.x, y + 1.6, p.z, 1.6, 2.0, 0.45, rot);
});
{
  // The crypt sits on the centre line; play left or right of it.
  const p = lanePt(36, 0), y = heightAt(p.x, p.z);
  props.push({ kind: 'crypt', x: p.x, y, z: p.z, s: 1, rot: p.yaw, v: 0 });
  solidBox(p.x, y + 2.4, p.z, 3.2, 2.8, 3.8, p.yaw);
}
const pumpkins = [[82, -7, 1.2], [90, 7, 1.0], [100, -7.5, 1.2], [106, 7.5, 1.0]];
pumpkins.forEach(([a, off, s], i) => {
  const p = lanePt(a, off);
  props.push({ kind: 'pumpkin', x: p.x, y: heightAt(p.x, p.z), z: p.z, s, rot: i * 1.3, v: i });
});

// Scenery behind the bumpers: graves, dead trees, iron fence, pumpkins, lamps and the odd ghost.
const rng = mulberry32(seed * 977);
const scatter = (kind, count, min, max, pad, s0, s1, extra) => {
  let placed = 0;
  for (let i = 0; i < count * 30 && placed < count; i++) {
    const x = bounds.minX + rng() * (bounds.maxX - bounds.minX), z = bounds.minZ + rng() * (bounds.maxZ - bounds.minZ);
    const ld = laneDist(x, z), dg = Math.hypot(x - hole.x, z - hole.z) - greenR, out = Math.min(ld.d, dg);
    if (out < min || out > max || Math.hypot(x - tee.x, z - tee.z) < 22) continue;
    if (Math.abs(x - MANOR.x) < MANOR.halfW + 12 && z > MANOR.z0 - 8 && z < MANOR.z1 + 8) continue;
    if (props.some((p) => Math.hypot(p.x - x, p.z - z) < pad)) continue;
    props.push({ kind, x, z, y: heightAt(x, z) + (extra || 0), s: s0 + rng() * (s1 - s0), rot: rng() * Math.PI * 2, v: Math.floor(rng() * 1000) });
    placed++;
  }
};
scatter('grave', 46, 3, 24, 4, 0.55, 0.85);
scatter('deadtree', 34, 6, 52, 8, 1.0, 1.6);
scatter('pumpkin', 18, 3, 20, 4, 0.35, 0.6);
scatter('ghost', 6, 6, 30, 14, 0.9, 1.3, 3);
scatter('rock', 10, 8, 40, 8, 0.7, 1.3);
scatter('grass', 80, 3, 30, 2, 0.7, 1.2);
// Lamps along the lane so night has warm pools of light (the night theme lights every 'lamp' prop).
for (const a of [8, 60, 112, 200]) for (const side of [-1, 1]) {
  if (a === 112 && side === 1) continue;
  const p = lanePt(a, side * 17.5);
  props.push({ kind: 'lamp', x: p.x, y: heightAt(p.x, p.z), z: p.z, s: 1, rot: 0, v: 0 });
}
// A crooked iron fence along the graveyard run.
for (let a = 6; a < 76; a += 4.2) for (const side of [-1, 1]) {
  const p = lanePt(a, side * 20);
  if (props.some((q) => q.kind !== 'fence' && Math.hypot(q.x - p.x, q.z - p.z) < 2.5)) continue;
  props.push({ kind: 'fence', x: p.x, y: heightAt(p.x, p.z), z: p.z, s: 1, rot: p.yaw + (rng() - 0.5) * 0.12, v: Math.floor(rng() * 4) });
}

// Cart route for tests and AI: the centre line, swinging left round the crypt.
const cartPath = [];
for (let a = 0; a <= segLen(path); a += 4) {
  const off = a > 18 && a < 54 ? -8 * Math.sin(((a - 18) / 36) * Math.PI) : 0;
  const p = lanePt(Math.min(a, segLen(path) - 1.01), off);
  cartPath.push([p.x, p.z]);
}

export default {
  id: 'haunted', name: 'Haunted Manor', par: 3, theme: 'haunted', music: 'haunted',
  describe: 'Mini golf by moonlight. Thread the graveyard, dodge the pumpkins, then up the ramp and through the manor.',
  bounds, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) },
  killY: -30, waterY: null, ponds: [], lakes: [], waters: [], path, cartPath, length,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, inWater: () => false,
  props, decks, manor: MANOR,
};
