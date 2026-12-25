// Pinball Machine: the one table where you want to drain. Ram the ball up the long plunger lane on the right and the
// arch carries it over the top into the pop bumpers. From there it is three decks down a tilted table:
//   the top deck drains through a pair of flippers in the middle, or down the fast lane along the left wall;
//   the middle deck has a spinner and a sliding bank of targets in front of the JACKPOT scoop, which drops the ball
//   right above the drain. Miss it and the way down is round either end of the wall;
//   the bottom deck is slingshots, the big flippers, and the cup in the drain behind them.
// A glass top keeps everything on the table.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { qYaw } from '../math.js';
import { wall, polyLen, routeAim, DRY } from './fun-kit.js';

const TABLE = { x: -5, r: 36, z0: -18, zc: 150 }; // straight sides up to zc, then a half circle over the top
const X0 = TABLE.x - TABLE.r, X1 = TABLE.x + TABLE.r;
const DIV = { x: -20, z1: 146 }; // wall between the plunger lane and the playfield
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
  const len = TABLE.zc + TABLE.r + 6 - FOOT, zm = FOOT + len / 2, pitch = -Math.atan(TILT), c = Math.cos(pitch);
  decks.push({ x: TABLE.x, y: TILT * (zm - FOOT) + GLASS + 0.5, z: zm, yaw: 0, pitch, hx: TABLE.r + 2, hy: 0.5, hz: len / 2 / c, kind: 'glass', friction: 0, bounce: 0 });
  decks.push({ x: TABLE.x, y: GLASS + 0.5, z: (TABLE.z0 + FOOT) / 2, yaw: 0, pitch: 0, hx: TABLE.r + 2, hy: 0.5, hz: (FOOT - TABLE.z0) / 2 + 2, kind: 'glass', friction: 0, bounce: 0 });
}

// ------------------------------------------------------------------ playfield toys
const kicker = (kind, x, z, r, kick, extra = {}) => posts.push({ kind, x, z, y: heightAt(x, z) - 0.3, r, h: 3.6, kick, ...extra });
for (const [dx, z, color] of [[0, 166, '#ff3d6e'], [-12, 154, '#29d3ff'], [12, 154, '#ffd23f'], [0, 142, '#7be36b']]) kicker('pop', PF.x + dx, z, 3.2, 22, { color });
// A wall that lies on the tilted table, in pieces so it follows the slope.
const fence = (x1, z1, x2, z2, kind = 'guide') => {
  const n = Math.max(1, Math.round(Math.hypot(x2 - x1, z2 - z1) / 6)), at = (i) => [x1 + ((x2 - x1) * i) / n, z1 + ((z2 - z1) * i) / n];
  for (let i = 0; i < n; i++) {
    const a = at(i), b = at(i + 1), lo = Math.min(heightAt(...a), heightAt(...b)), hi = Math.max(heightAt(...a), heightAt(...b));
    wall(decks, ...a, ...b, { kind, y: lo - 0.3, h: hi - lo + 4, slick: true, bounce: 0.55 });
  }
};
// Top deck: a funnel down to the upper flippers. It stops short of the left wall, where the fast lane runs.
const FAST = { x0: X1 - 6.4, x1: X1, z0: 96, z1: 128 };
const UPPER = { z: 106, half: 11 };
fence(DIV.x, 116, PF.x - UPPER.half, UPPER.z);
fence(FAST.x0, FAST.z1 - 6, PF.x + UPPER.half, UPPER.z);
fence(FAST.x0, FAST.z1 - 6, FAST.x0, 98);
// A kicker at the foot of the fast lane throws the ball into the middle.
kicker('sling', X1 - 0.6, 88, 0.6, 16, { x2: X1 - 6, z2: 80, color: '#29f3ff' });
kicker('slingback', X1 - 6, 80, 0.5, 0, { x2: X1 - 0.6, z2: 78 });
// Middle deck: a wall shaped like a roof with the jackpot scoop in the middle, open at both ends.
const SCOOP = { x: PF.x, z: 62, r: 2.7 };
for (const s of [-1, 1]) {
  fence(PF.x + s * 3.4, SCOOP.z, PF.x + s * 18.6, 56, 'mid');
  fence(PF.x + s * 3.4, SCOOP.z, PF.x + s * 3.4, SCOOP.z - 5, 'mid');
}
fence(PF.x - 3.4, SCOOP.z - 5, PF.x + 3.4, SCOOP.z - 5, 'mid');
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
const flipper = (s, half, z, len, offset) => ({
  // Built pointing to local +x (s = -1, pivot on the right) or -x, then turned about y to droop.
  id: 'flipper', side: s, len, x: PF.x + s * half, y: heightAt(PF.x, z) + 1.5, z, axis: { x: 0, y: 1, z: 0 }, phase: -s * FLIP.rest,
  flick: s * FLIP.amp, period: FLIP.T, duty: 0.14, offset: offset + (s < 0 ? 0 : 0.5),
  boxes: [{ x: (-s * len) / 2, y: 0, z: 0, hx: len / 2, hy: 1.3, hz: 0.7, q: qYaw(0) }],
});
const SPINNER = { x: PF.x, z: 88, half: 6.5 };
const BANK = { z: 70, half: 3.2, reach: 11 };
const movers = [
  flipper(-1, 12.2, 8.5, FLIP.len, 0), flipper(1, 12.2, 8.5, FLIP.len, 0),
  flipper(-1, UPPER.half, UPPER.z, 7, 0.25), flipper(1, UPPER.half, UPPER.z, 7, 0.25),
  { id: 'spinner', x: SPINNER.x, y: heightAt(SPINNER.x, SPINNER.z) + 1.7, z: SPINNER.z, axis: { x: 0, y: 1, z: 0 }, spin: 1.1, boxes: [{ x: 0, y: 0, z: 0, hx: SPINNER.half, hy: 1.4, hz: 0.45 }] },
  // Three targets on a carriage that slides across in front of the scoop and back.
  { id: 'bank', x: PF.x - BANK.reach, y: heightAt(PF.x, BANK.z) + 1.7, z: BANK.z, axis: { x: 0, y: 1, z: 0 }, slide: { x: BANK.reach * 2, y: 0, z: 0 }, period: 6, boxes: [{ x: 0, y: 0, z: 0, hx: BANK.half, hy: 1.5, hz: 0.6 }] },
];
const portals = [{ x: SCOOP.x, y: heightAt(SCOOP.x, SCOOP.z - 2.6), z: SCOOP.z - 2.6, yaw: Math.PI, r: SCOOP.r, kind: 'jackpot', to: { x: PF.x, y: heightAt(PF.x, 24), z: 24, yaw: Math.PI } }];

// The plunger: a rail of light in the shooter lane that brings any decent hit up to arch speed.
const PLUNGE = { z0: 14, z1: 140, max: 40 };
// The orbit does the same along the first half of the arch, so the ball comes off the top with speed to spare.
const ORBIT = { r0: 24, x1: 8, max: 30 };
function ballPush(x, z) {
  if (x < DIV.x && z > PLUNGE.z0 && z < PLUNGE.z1) return { x: 0, z: 1, a: 46, max: PLUNGE.max };
  if (x > FAST.x0 && z > FAST.z0 && z < FAST.z1) return { x: 0, z: -1, a: 30, max: 20 };
  const dx = x - TABLE.x, dz = z - TABLE.zc, d = Math.hypot(dx, dz);
  if (dz > 0 && d > ORBIT.r0 && x < ORBIT.x1) return { x: dz / d, z: -dx / d, a: 55, max: ORBIT.max };
  return null;
}

const arch = [];
for (let i = 0; i <= 8; i++) { const a = Math.PI * (0.95 - (i / 8) * 0.55); arch.push([TABLE.x + Math.cos(a) * 28, TABLE.zc + Math.sin(a) * 28]); }
const up = [[tee.x, -11], [tee.x, 146], ...arch];
const down = [[PF.x + 5.5, 166], [PF.x + 5.5, 142], [PF.x, 116], [PF.x, UPPER.z - 4], [PF.x + 9, 88], [PF.x + 4, 76], [SCOOP.x, SCOOP.z - 14]];
const drain = [[PF.x, 34], [PF.x, -4]];
const path = [...up, ...down.slice(0, -1), [SCOOP.x, SCOOP.z - 2], ...drain];
// Round either end of the middle wall, and down the fast lane.
const round = [-1, 1].map((s) => [[PF.x + s * 22, 72], [PF.x + s * 22, 48], [PF.x, 32], [PF.x, -4]]);
const fast = [[FAST.x0 + 3.2, 130], [FAST.x0 + 3.2, 98], [PF.x + 10, 78]];

const look = {
  sky: ['#0a0618', '#26104a', '#6a1f6e'], fog: ['#1e0f3a', 220, 900], sun: '#ffe6ff', sunDir: [0.3, 0.9, -0.25], hemi: ['#c8b4ff', '#4a2a6e', 1.35], sunI: 1.7,
  cliff: '#3a2a55', clouds: { n: 0 }, night: true, sea: true,
  surf: { [SURF.FAIRWAY]: '#2b3f9e', [SURF.PATH]: '#4a3a8a', [SURF.TEE]: '#c23a6a', [SURF.GREEN]: '#2fae7a' },
  flag: '#ffd23f',
  swatch: 'radial-gradient(circle at 50% 35%, #ff3d6e 14%, transparent 15%), radial-gradient(circle at 28% 60%, #29d3ff 12%, transparent 13%), radial-gradient(circle at 72% 60%, #ffd23f 12%, transparent 13%), #2b3f9e',
};

export default {
  id: 'pinball', name: 'Pinball Machine', par: 6, theme: 'pinball', music: 'sky', decor: 'pinball', look,
  describe: 'Plunge up the lane into the bumpers, then work down three decks. Shoot the jackpot scoop to skip one. For once you want to drain.',
  length: Math.round(polyLen(path) - 12 - 29), bounds: { minX: X0 - 3, maxX: X1 + 3, minZ: TABLE.z0 - 4, maxZ: TABLE.zc + TABLE.r + 4 }, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, cupLift: 0.12, killY: -25, ...DRY, loft: 0.4,
  path, aimAt: routeAim(hole, [up, down, drain, ...round, fast]), cartPath: [...up.slice(1), ...down.slice(0, 5), ...round[1]],
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, ballPush,
  props: [], decks, posts, movers, portals,
  table: TABLE, divider: DIV, flip: FLIP, plunge: PLUNGE, orbit: ORBIT, glass: GLASS, tilt: TILT, playfield: PF, fast: FAST, scoop: SCOOP, spinner: SPINNER, bank: BANK, onTable,
};
