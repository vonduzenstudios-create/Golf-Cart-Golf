// Windmill Wharf: a classic putt-putt hole blown up to cart size. A carpet lane runs to a giant windmill whose
// spinning sails sweep the tunnel through its base. Past it the course splits around a divider: the left lane
// has a loop-the-loop for a hard, fast shot, the right lane runs through a covered tunnel. Both meet on an
// octagonal green with a shallow cup funnel. Brick walls keep the ball in, just like the real thing.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { fbm, smoothstep, mulberry32, qFromAxisAngle, qMul } from '../math.js';

const tee = { x: 0, z: 0 };
const hole = { x: 0, z: 230 };
const WALL_H = 2.4;

// The playable carpet: the entry lane, then the wide split section, then the green (corners cut at the far end).
const LANE = { hw: 12, z0: -24, z1: 92 };
const WIDE = { hw: 26, z0: 92, z1: 226 };
const FAR = { z1: 246, cut: 12 };
const farHalfW = (z) => WIDE.hw - (Math.max(0, z - WIDE.z1) / (FAR.z1 - WIDE.z1)) * FAR.cut;
function onCarpet(x, z) {
  if (z > LANE.z0 && z <= LANE.z1) return Math.abs(x) < LANE.hw;
  if (z > WIDE.z0 && z < FAR.z1) return Math.abs(x) < farHalfW(z);
  return false;
}
const rectDist = (x, z, x0, x1, z0, z1) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
const carpetDist = (x, z) => (onCarpet(x, z) ? 0 : Math.min(rectDist(x, z, -LANE.hw, LANE.hw, LANE.z0, LANE.z1), rectDist(x, z, -WIDE.hw, WIDE.hw, WIDE.z0, FAR.z1)));

function heightAt(x, z) {
  const d = carpetDist(x, z);
  if (d <= 0) {
    // Shallow funnel around the cup, flat for the last 3.5 m so the ball can drop.
    const dh = Math.hypot(x - hole.x, z - hole.z);
    return -0.6 * (1 - smoothstep(3.5, 13, dh));
  }
  // The park around the course: flat by the walls, then gentle lawns and hills.
  const k = smoothstep(4, 26, d);
  return (fbm(x / 40, z / 40, 31) * 4 + d * 0.06) * k;
}

function surfaceAt(x, z) {
  if (!onCarpet(x, z)) return carpetDist(x, z) < 3 ? SURF.PATH : SURF.ROUGH;
  if (z > 198) return SURF.GREEN;
  if (Math.abs(x - tee.x) < 8 && z > tee.z - 16 && z < tee.z + 6) return SURF.TEE;
  return SURF.FAIRWAY;
}

// The course is a pier over the sea: only the carpet and its walls are solid ground. A ball that clears the
// wall drops into the water and is out of bounds (back to its last spot, plus a stroke), like real putt-putt.
const B = { minX: -32, maxX: 32, minZ: -30, maxZ: 252 };
const SEA_Y = -5;
const maskAt = (x, z) => carpetDist(x, z) < 1.6;

// ------------------------------------------------------------------ static colliders (decks)
// Decks are fixed boxes: { x, y, z, yaw, pitch, hx, hy, hz, kind }. Kinds other than 'deck'/'rail' are drawn by
// the windmill decor module (src/game/decor/windmill.js), not the generic plank renderer.
const decks = [];
function wall(x1, z1, x2, z2, kind = 'wall', h = WALL_H, t = 0.9, y0 = 0) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  decks.push({ x: (x1 + x2) / 2, y: y0 + h / 2, z: (z1 + z2) / 2, yaw: Math.atan2(x2 - x1, z2 - z1), pitch: 0, hx: t / 2, hy: h / 2, hz: len / 2 + t / 2, kind });
}
const box = (x0, x1, y0, y1, z0, z1, kind) => decks.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, yaw: 0, pitch: 0, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, kind });

// Border walls.
wall(-LANE.hw, LANE.z0, LANE.hw, LANE.z0);
wall(LANE.hw, LANE.z0, LANE.hw, 79);
wall(-LANE.hw, LANE.z0, -LANE.hw, 79);
wall(15, WIDE.z0, WIDE.hw, WIDE.z0);
wall(-15, WIDE.z0, -WIDE.hw, WIDE.z0);
wall(WIDE.hw, WIDE.z0, WIDE.hw, WIDE.z1);
wall(-WIDE.hw, WIDE.z0, -WIDE.hw, WIDE.z1);
wall(WIDE.hw, WIDE.z1, WIDE.hw - FAR.cut, FAR.z1);
wall(-WIDE.hw, WIDE.z1, -(WIDE.hw - FAR.cut), FAR.z1);
wall(WIDE.hw - FAR.cut, FAR.z1, -(WIDE.hw - FAR.cut), FAR.z1);
// The divider between the loop lane (left, +x) and the tunnel lane (right, -x), with a wedge nose that splits
// shots coming out of the windmill.
const DIV = { z0: 114, z1: 190 };
wall(0, DIV.z0, 0, DIV.z1, 'wall', WALL_H, 1.6);
wall(0, DIV.z0 - 6, 3.2, DIV.z0 + 1, 'wall', WALL_H, 0.9);
wall(0, DIV.z0 - 6, -3.2, DIV.z0 + 1, 'wall', WALL_H, 0.9);

// The windmill: a brick base the full width of the lane with a tunnel through it, then the tower and cap above.
const MILL = { z0: 78, z1: 92, hw: 15, tunnelHW: 4.6, tunnelH: 7.6, top: 20 };
box(MILL.tunnelHW, MILL.hw, 0, MILL.top, MILL.z0, MILL.z1, 'mill');
box(-MILL.hw, -MILL.tunnelHW, 0, MILL.top, MILL.z0, MILL.z1, 'mill');
box(-MILL.tunnelHW, MILL.tunnelHW, MILL.tunnelH, MILL.top, MILL.z0, MILL.z1, 'mill');

// The covered tunnel on the right lane: portals with an opening, side walls and a roof.
const TUN = { x0: -20, x1: -6, z0: 130, z1: 172, h: 8 };
for (const z of [TUN.z0, TUN.z1]) {
  box(-WIDE.hw, TUN.x0, 0, TUN.h + 2, z - 0.6, z + 0.6, 'portal');
  box(TUN.x1, -0.8, 0, TUN.h + 2, z - 0.6, z + 0.6, 'portal');
  box(TUN.x0, TUN.x1, TUN.h, TUN.h + 2, z - 0.6, z + 0.6, 'portal');
}
box(TUN.x0 - 0.8, TUN.x0, 0, TUN.h, TUN.z0, TUN.z1, 'tunnelwall');
box(TUN.x1, TUN.x1 + 0.8, 0, TUN.h, TUN.z0, TUN.z1, 'tunnelwall');
box(TUN.x0 - 0.8, TUN.x1 + 0.8, TUN.h, TUN.h + 0.8, TUN.z0, TUN.z1, 'tunnelroof');

// The loop-the-loop on the left lane. The track climbs at x = entry, goes over the top and lands one track
// width to the side, so the ball comes out beside the way it went in (a corkscrew loop).
const LOOP = { z: 152, R: 6.5, x0: 8, x1: 15, w: 5.2, n: 48, t: 0.5 };
// Sideways shift happens only while the track is high overhead, so neither lane is blocked at ball height.
const loopX = (a) => LOOP.x0 + (LOOP.x1 - LOOP.x0) * Math.min(1, Math.max(0, (a - 0.4 * Math.PI) / (1.2 * Math.PI)));
for (let i = 0; i < LOOP.n; i++) {
  const a0 = (i / LOOP.n) * Math.PI * 2, a1 = ((i + 1) / LOOP.n) * Math.PI * 2, am = (a0 + a1) / 2;
  const r = LOOP.R + LOOP.t / 2;
  const x = (loopX(a0) + loopX(a1)) / 2, dx = loopX(a1) - loopX(a0);
  const chord = 2 * r * Math.sin((a1 - a0) / 2);
  // Each piece is pitched to follow the circle, then turned about its own normal to follow the sideways drift,
  // so the rails form one smooth guide instead of a staircase.
  const skew = Math.atan2(dx, chord);
  const q = qMul(qFromAxisAngle({ x: 1, y: 0, z: 0 }, -am), qFromAxisAngle({ x: 0, y: 1, z: 0 }, skew));
  const segLen = Math.hypot(chord, dx);
  const y = LOOP.R - r * Math.cos(am), z = LOOP.z + r * Math.sin(am);
  decks.push({ x, y, z, yaw: 0, pitch: -am, q, hx: LOOP.w / 2, hy: LOOP.t / 2, hz: segLen / 2 + 0.1, kind: 'loop' });
  for (const side of [-1, 1]) {
    const rr = LOOP.R - 0.6, off = side * (LOOP.w / 2 + 0.2) / Math.cos(skew);
    decks.push({ x: x + off, y: LOOP.R - rr * Math.cos(am), z: LOOP.z + rr * Math.sin(am), yaw: 0, pitch: -am, q, hx: 0.2, hy: 0.6, hz: segLen / 2 + 0.1, kind: 'looprail', friction: 0, bounce: 0 });
  }
}

// A funnel on the floor feeds the left lane into the loop's narrow track.
wall(1.6, 128, LOOP.x0 - LOOP.w / 2 - 0.5, 147);
wall(25.4, 124, LOOP.x0 + LOOP.w / 2 + 0.5, 147);
wall(LOOP.x0 - LOOP.w / 2 - 0.5, 147, LOOP.x0 - LOOP.w / 2 - 0.5, 152.5, 'wall', 1.6, 0.6);
wall(LOOP.x0 + LOOP.w / 2 + 0.5, 147, LOOP.x0 + LOOP.w / 2 + 0.5, 152.5, 'wall', 1.6, 0.6);

// Speed strip in the funnel throat: rolls a ball up to loop speed. Direction (x, z), accel a, top speed max.
const STRIP = { x0: LOOP.x0 - 2.4, x1: LOOP.x0 + 2.4, z0: 134, z1: 151 };
const ballPush = (x, z) => (x > STRIP.x0 && x < STRIP.x1 && z > STRIP.z0 && z < STRIP.z1 ? { x: 0, z: 1, a: 90, max: 42 } : null);

// ------------------------------------------------------------------ moving parts
// Movers are kinematic bodies that spin about an axis at a fixed rate. The angle is a pure function of the
// simulation tick (see moverAngle in shared/sim.js), so server, predicting clients and visuals all agree.
const SAIL = { len: 14.2, inner: 1.2, w: 3.4, t: 0.7 };
const sailBoxes = [];
for (let k = 0; k < 4; k++) {
  const a = (k * Math.PI) / 2, rc = (SAIL.inner + SAIL.len) / 2;
  sailBoxes.push({ x: -Math.sin(a) * rc, y: Math.cos(a) * rc, z: 0, hx: SAIL.w / 2, hy: (SAIL.len - SAIL.inner) / 2, hz: SAIL.t / 2, q: qFromAxisAngle({ x: 0, y: 0, z: 1 }, a) });
}
const movers = [
  { id: 'sails', x: 0, y: 15.3, z: MILL.z0 - 1.4, axis: { x: 0, y: 0, z: 1 }, spin: -0.42, phase: 0.3, boxes: sailBoxes, sail: SAIL },
];

// ------------------------------------------------------------------ seaside scenery
// Little sandy islands with palms out in the water. They are scenery only, well clear of the pier.
const rng = mulberry32(4242);
const islets = [[-62, 40, 13], [58, 10, 10], [70, 120, 15], [-66, 170, 12], [52, 250, 11], [-40, 290, 14], [-90, 90, 9]].map(([x, z, r]) => ({ x, z, r }));
const props = [];
for (const I of islets) {
  const n = 2 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2, rr = rng() * I.r * 0.45;
    props.push({ kind: 'palm', x: I.x + Math.cos(a) * rr, z: I.z + Math.sin(a) * rr, y: SEA_Y + 1.6, s: 0.9 + rng() * 0.4, rot: rng() * Math.PI * 2, v: Math.floor(rng() * 1000) });
  }
  props.push({ kind: 'rock', x: I.x + I.r * 0.5, z: I.z - I.r * 0.3, y: SEA_Y + 1.2, s: 0.8 + rng() * 0.5, rot: rng() * 6, v: Math.floor(rng() * 1000) });
}

// The way a cart goes: through the windmill, the right lane's tunnel, then onto the green.
const cartPath = [[0, 0], [0, 60], [0, 100], [-8, 112], [-13, 124], [-13, 178], [-8, 196], [0, 214], [0, 226]];
const path = [[0, -10], [0, 100], [-13, 124], [-13, 178], [0, 214], [0, 232]];
const polyLen = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);

export default {
  id: 'windmill', name: 'Windmill Wharf', par: 3, theme: 'putt', music: 'green', decor: 'windmill',
  describe: 'Putt-putt, cart sized. Time your ram through the spinning windmill, then take the loop-the-loop or the tunnel to the green.',
  length: Math.round(polyLen(path)),
  bounds: B, cell: 2,
  tee, hole: { ...hole, y: heightAt(hole.x, hole.z) },
  killY: SEA_Y - 2.5, seaY: SEA_Y, islets, waterY: null, waters: [], ponds: [], lakes: [], path, cartPath,
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, inWater: () => false,
  props, decks, movers, ballPush,
  mill: MILL, strip: STRIP, tunnel: TUN, loop: LOOP, divider: DIV, onCarpet,
};
