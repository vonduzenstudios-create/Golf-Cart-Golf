// Pinball Machine: the one table where you want to drain. Ram the ball up the plunger lane on the right and the arch
// carries it over the top and down onto the playfield, where pop bumpers, targets and slingshots knock it about.
// The table tilts back towards the flippers, and the cup sits in the drain just behind them. A glass top keeps
// everything on the table.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { qYaw } from '../math.js';
import { wall, polyLen, DRY } from './fun-kit.js';

const TABLE = { x: -5, r: 36, z0: -18, zc: 52 }; // straight sides up to zc, then a half circle over the top
const X0 = TABLE.x - TABLE.r, X1 = TABLE.x + TABLE.r;
const DIV = { x: -20, z1: 50 }; // wall between the plunger lane and the playfield
const PF = { x: (DIV.x + X1) / 2 }; // middle of the playfield
const tee = { x: (X0 + DIV.x) / 2, z: 0 };
const hole = { x: PF.x, z: -5 };
const TILT = 0.085, FOOT = 14, GLASS = 7;

const onTable = (x, z, pad = 0) => (z <= TABLE.zc
  ? x > X0 - pad && x < X1 + pad && z > TABLE.z0 - pad
  : Math.hypot(x - TABLE.x, z - TABLE.zc) < TABLE.r + pad);
// Flat at the foot of the table (tee and drain), then an even slope.
const heightAt = (x, z) => TILT * (z < FOOT - 6 ? 0 : z > FOOT + 6 ? z - FOOT : ((z - FOOT + 6) ** 2) / 24);
const maskAt = (x, z) => onTable(x, z, 0.8);
function surfaceAt(x, z) {
  if (x < DIV.x && z < TABLE.zc) return z > -18 && z < 8 ? SURF.TEE : SURF.PATH;
  if (Math.hypot(x - hole.x, z - hole.z) < 10) return SURF.GREEN;
  return SURF.FAIRWAY;
}

// ------------------------------------------------------------------ cabinet
const decks = [], posts = [];
// A wall that follows the tilt: tall enough to reach the glass everywhere along it.
const side = (x1, z1, x2, z2, opts = {}) => {
  const lo = Math.min(heightAt(x1, z1), heightAt(x2, z2)), hi = Math.max(heightAt(x1, z1), heightAt(x2, z2));
  wall(decks, x1, z1, x2, z2, { y: lo - 1, h: hi - lo + GLASS + 1, friction: 0, ...opts });
};
const split = (x, z0, z1, opts) => { const n = Math.ceil((z1 - z0) / 8); for (let i = 0; i < n; i++) side(x, z0 + ((z1 - z0) * i) / n, x, z0 + ((z1 - z0) * (i + 1)) / n, opts); };
split(X0, TABLE.z0, TABLE.zc, { kind: 'cabinet' });
split(X1, TABLE.z0, TABLE.zc, { kind: 'cabinet' });
side(X0, TABLE.z0, X1, TABLE.z0, { kind: 'cabinet' });
{
  const n = 44;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI, b = ((i + 1) / n) * Math.PI;
    side(TABLE.x + Math.cos(a) * TABLE.r, TABLE.zc + Math.sin(a) * TABLE.r, TABLE.x + Math.cos(b) * TABLE.r, TABLE.zc + Math.sin(b) * TABLE.r, { kind: 'cabinet', bounce: 0 });
  }
}
split(DIV.x, TABLE.z0, DIV.z1, { kind: 'divider' });
// The glass: one sheet parallel to the tilt (its flat foot sits level with the tee).
{
  const len = 112, zm = FOOT + len / 2, pitch = -Math.atan(TILT), c = Math.cos(pitch);
  decks.push({ x: TABLE.x, y: TILT * (zm - FOOT) + GLASS + 0.5, z: zm, yaw: 0, pitch, hx: TABLE.r + 2, hy: 0.5, hz: len / 2 / c, kind: 'glass', friction: 0, bounce: 0 });
  decks.push({ x: TABLE.x, y: GLASS + 0.5, z: (TABLE.z0 + FOOT) / 2, yaw: 0, pitch: 0, hx: TABLE.r + 2, hy: 0.5, hz: (FOOT - TABLE.z0) / 2 + 2, kind: 'glass', friction: 0, bounce: 0 });
}

// ------------------------------------------------------------------ playfield toys
const kicker = (kind, x, z, r, kick, extra = {}) => posts.push({ kind, x, z, y: heightAt(x, z) - 0.3, r, h: 3.6, kick, ...extra });
kicker('pop', PF.x, 66, 3.2, 24, { color: '#ff3d6e' });
kicker('pop', PF.x - 11, 53, 3.2, 24, { color: '#29d3ff' });
kicker('pop', PF.x + 11, 53, 3.2, 24, { color: '#ffd23f' });
// Slingshots: a kicking face over each flipper, with solid backs.
for (const s of [-1, 1]) {
  const x1 = PF.x + s * 17, x2 = PF.x + s * 10.5;
  kicker('sling', x1, 32, 0.6, 18, { x2, z2: 20, color: s < 0 ? '#ff9f1c' : '#b04cff' });
  kicker('slingback', x1, 32, 0.5, 0, { x2: x1, z2: 24 });
  kicker('slingback', x1, 24, 0.5, 0, { x2, z2: 20 });
  // Guides from the side walls down to the flipper pivots.
  const edgeX = s < 0 ? DIV.x : X1;
  wall(decks, edgeX, 19, PF.x + s * 12.2, 8.5, { kind: 'guide', h: 4 });
  wall(decks, PF.x + s * 12.2, 8.5, PF.x + s * 12.2, TABLE.z0, { kind: 'guide', h: 4 });
}
// Stand-up targets on the left wall and on the divider.
for (const z of [36, 41, 46]) {
  kicker('target', X1 - 0.9, z - 1.6, 0.5, 16, { x2: X1 - 0.9, z2: z + 1.6, color: '#7be36b' });
  kicker('target', DIV.x + 0.9, z - 1.6, 0.5, 16, { x2: DIV.x + 0.9, z2: z + 1.6, color: '#ff7a3d' });
}

// Flippers rest pointing down at the drain and flick up in turn. Between flicks there is a ball-and-a-bit gap.
const FLIP = { len: 8.4, rest: 0.42, amp: 0.95, T: 3.6 };
const movers = [-1, 1].map((s) => {
  // Built pointing to local +x (s = -1, pivot on the right) or -x, then turned about y to droop.
  const cx = -s * FLIP.len / 2;
  return {
    id: 'flipper', side: s, x: PF.x + s * 12.2, y: 1.5, z: 8.5, axis: { x: 0, y: 1, z: 0 }, phase: -s * FLIP.rest,
    flick: s * FLIP.amp, period: FLIP.T, duty: 0.14, offset: s < 0 ? 0 : 0.5,
    boxes: [{ x: cx, y: 0, z: 0, hx: FLIP.len / 2, hy: 1.3, hz: 0.7, q: qYaw(0) }],
  };
});

// The plunger: a rail of light in the shooter lane that brings any decent hit up to arch speed.
const PLUNGE = { z0: 14, z1: 46, max: 40 };
// The orbit does the same along the first half of the arch, so the ball comes off the top with speed to spare.
const ORBIT = { r0: 24, x1: 8, max: 30 };
function ballPush(x, z) {
  if (x < DIV.x && z > PLUNGE.z0 && z < PLUNGE.z1) return { x: 0, z: 1, a: 46, max: PLUNGE.max };
  const dx = x - TABLE.x, dz = z - TABLE.zc, d = Math.hypot(dx, dz);
  if (dz > 0 && d > ORBIT.r0 && x < ORBIT.x1) return { x: dz / d, z: -dx / d, a: 55, max: ORBIT.max };
  return null;
}

const arch = [];
for (let i = 0; i <= 8; i++) { const a = Math.PI * (0.95 - (i / 8) * 0.55); arch.push([TABLE.x + Math.cos(a) * 28, TABLE.zc + Math.sin(a) * 28]); }
const path = [[tee.x, -11], [tee.x, 48], ...arch, [PF.x + 5, 66], [PF.x + 4.5, 50], [PF.x, 38], [PF.x, -4]];

const look = {
  sky: ['#0a0618', '#26104a', '#6a1f6e'], fog: ['#1e0f3a', 220, 900], sun: '#ffe6ff', sunDir: [0.3, 0.9, -0.25], hemi: ['#c8b4ff', '#4a2a6e', 1.35], sunI: 1.7,
  cliff: '#3a2a55', clouds: { n: 0 }, night: true, sea: true,
  surf: { [SURF.FAIRWAY]: '#2b3f9e', [SURF.PATH]: '#4a3a8a', [SURF.TEE]: '#c23a6a', [SURF.GREEN]: '#2fae7a' },
  flag: '#ffd23f',
  swatch: 'radial-gradient(circle at 50% 35%, #ff3d6e 14%, transparent 15%), radial-gradient(circle at 28% 60%, #29d3ff 12%, transparent 13%), radial-gradient(circle at 72% 60%, #ffd23f 12%, transparent 13%), #2b3f9e',
};

export default {
  id: 'pinball', name: 'Pinball Machine', par: 3, theme: 'pinball', music: 'sky', decor: 'pinball', look,
  describe: 'Plunge up the lane, over the arch and into the bumpers. For once you want to drain: the cup is behind the flippers.',
  length: Math.round(polyLen(path) - 12), bounds: { minX: X0 - 3, maxX: X1 + 3, minZ: TABLE.z0 - 4, maxZ: TABLE.zc + TABLE.r + 4 }, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, killY: -25, ...DRY, aimNear: 25,
  path, cartPath: path.slice(1),
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, ballPush,
  props: [], decks, posts, movers,
  table: TABLE, divider: DIV, flip: FLIP, plunge: PLUNGE, orbit: ORBIT, glass: GLASS, tilt: TILT, playfield: PF, onTable,
};
