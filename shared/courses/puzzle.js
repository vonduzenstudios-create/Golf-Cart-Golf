// Long putt-putt holes in the style of a real mini golf course (Windmill Wharf, Pirate Cove, Neon Nebula, Candy Land,
// Haunted Manor): walled lanes, true bank corners, pits to cross, pipes that choose where you come out and moving
// obstacles to time. A hole lists its lanes as rectangles and discs; puzzleHole() turns them into a whole course.
//
// Shots stay low (`loft`), so the way round is along the lanes. In game you look down +z, so +x is on your left.
// Lane edges sit on odd metres and pits on even ones, which lines them up with the 2 m terrain grid.
import { SURF } from '../constants.js';
import { lerp, smoothstep, pathDist } from '../math.js';
import { rect, disc, alongPath, pathLen, contourWalls } from './wild.js';
import { collector } from './adventure-kit.js';

export const WALL = { h: 2.6, slick: true, bounce: 0.8 };
const BANK = { h: 3.4, slick: true, bounce: 1.02 };

// A lane is a rectangle { x0, x1, z0, z1 }, a disc { x, z, r } or a winding way { pts: [[x, z], ...], w } that is w metres to either side.
const shape = (s, x, z) => (s.pts ? alongPath(x, z, s.pts).d - s.w : s.r ? disc(x, z, s.x, s.z, s.r) : rect(x, z, s.x0, s.x1, s.z0, s.z1));
/** Is (x, z) inside a rectangle or disc, `pad` metres in from its edge? */
export const within = (s, x, z, pad = 0) => shape(s, x, z) < -pad;
export const R = (x0, x1, z0, z1, rest = {}) => ({ x0, x1, z0, z1, ...rest });

/** Colliders in play: collector() boxes and posts whose walls are slick and lively by default. */
export function obstacles() {
  const c = collector();
  return {
    ...c,
    wall: (x0, z0, x1, z1, kind, o = {}) => c.wall(x0, z0, x1, z1, kind, { h: WALL.h, t: 1, slick: true, bounce: WALL.bounce, ...o }),
    box: (x0, x1, y0, y1, z0, z1, kind, o = {}) => c.box(x0, x1, y0, y1, z0, z1, kind, { slick: true, bounce: 0.7, ...o }),
  };
}

/** A pipe: roll in heading `yaw` and come out at `to` heading `to.yaw`, just as fast. Carts fit too. */
export const pipe = (x, z, yaw, to, color, rest = {}) => ({ x, z, yaw, r: 2.3, to, color, ...rest });
/** A strip that pushes balls: heading (x, z), acceleration a, up to a speed of max. */
export const strip = (x0, x1, z0, z1, x, z, a, max, rest = {}) => ({ x0, x1, z0, z1, x, z, a, max, ...rest });

/**
 * spec: lanes, corners [{ x, z, nx, nz }] (45 degree banks facing the turn, `w` half the lane's width), pits, floor(x, z),
 * land(x, z, o) for the ground `o` metres outside the lanes (leave out for a pier or a platform over nothing),
 * greens [{ x, z, r }], surf(x, z), obstacles o, pipes, strips, push(x, z, tick), path, cartPath, and any course field.
 */
export function puzzleHole(spec) {
  const { lanes, corners = [], pits = [], floor = () => 0, land = null, greens = [], surf, o, pipes = [], strips = [], push, wallStyle, landSurf = SURF.ROUGH, pitY = -16, margin = 44, dish = 0.4, ...rest } = spec;
  const { tee, hole } = spec;
  const mirror = (c, x, z) => ((x - c.x) * c.nx + (z - c.z) * c.nz) * Math.SQRT1_2 - 1.8;
  function out(x, z) {
    let d = Infinity;
    for (const s of lanes) d = Math.min(d, shape(s, x, z));
    // A bank stands one ball radius back from where the centre lines cross, so a ball played down the middle leaves down the middle.
    for (const c of corners) { const w = (c.w || 11) + 5; if (Math.abs(x - c.x) < w && Math.abs(z - c.z) < w) d = Math.max(d, mirror(c, x, z)); }
    return d;
  }
  const inPit = (x, z) => pits.some((p) => within(p, x, z) && !(p.keep || []).some((k) => shape(k, x, z) <= 0));
  const base = (x, z) => floor(x, z) - dish * (1 - smoothstep(3.6, 12, Math.hypot(x - hole.x, z - hole.z)));
  function heightAt(x, z) {
    const d = out(x, z);
    if (d < 1.3) return inPit(x, z) ? pitY : base(x, z);
    return land ? lerp(base(x, z), land(x, z, d), smoothstep(1.3, 4, d)) : base(x, z);
  }
  function surfaceAt(x, z) {
    const d = out(x, z);
    const own = surf?.(x, z, d);
    if (own !== undefined && own !== null) return own;
    if (d > 1.2) return typeof landSurf === 'function' ? landSurf(x, z, d) : landSurf;
    if (d > 1 || inPit(x, z)) return SURF.ROCK;
    if (greens.some((g) => within(g, x, z))) return SURF.GREEN;
    if (Math.abs(x - tee.x) < 13 && z > tee.z - 14 && z < tee.z + 6) return SURF.TEE;
    return SURF.FAIRWAY;
  }
  const B = spec.bounds || (() => {
    const pad = land ? margin + 4 : 6, ends = (s, i, c, a, b) => (s.pts ? s.pts.flatMap((p) => [p[i] - s.w, p[i] + s.w]) : s.r ? [s[c] - s.r, s[c] + s.r] : [s[a], s[b]]);
    const xs = lanes.flatMap((s) => ends(s, 0, 'x', 'x0', 'x1')), zs = lanes.flatMap((s) => ends(s, 1, 'z', 'z0', 'z1'));
    const even = (v) => Math.round(v / 2) * 2;
    return { minX: even(Math.min(...xs) - pad), maxX: even(Math.max(...xs) + pad), minZ: even(Math.min(...zs) - pad), maxZ: even(Math.max(...zs) + pad) };
  })();
  const reach = land ? margin : 1.6;
  const maskAt = (x, z) => x > B.minX && x < B.maxX && z > B.minZ && z < B.maxZ && out(x, z) < reach;
  const onBank = (x, z) => corners.some((c) => Math.abs(x - c.x) < (c.w || 11) + 2 && Math.abs(z - c.z) < (c.w || 11) + 2 && Math.abs(mirror(c, x, z) - 0.5) < 0.35);
  const decks = contourWalls({
    out, bounds: B, heightAt: floor, step: 2.8,
    skip: spec.wallSkip, style: (x, z) => ({ kind: 'lanewall', ...WALL, ...(onBank(x, z) ? { kind: 'bank', ...BANK } : null), ...wallStyle?.(x, z) }),
  });
  if (o) decks.push(...o.decks);
  const portals = pipes.map((p) => ({ ...p, y: floor(p.x, p.z), to: { ...p.to, y: floor(p.to.x, p.to.z) } }));
  const pads = (spec.pads || []).map((p) => ({ ...p, y: floor(p.x, p.z), to: { ...p.to, y: floor(p.to.x, p.to.z) } }));
  const ballPush = strips.length || push ? (x, z, tick, y, speed) => {
    for (const s of strips) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) return s;
    return push ? push(x, z, tick, y, speed) : null;
  } : undefined;
  const path = spec.path;
  return {
    loft: 0.22, cell: 2, killY: pitY + 6, waterY: null, ponds: [], lakes: [], waters: [], inWater: () => false, props: [],
    ...rest,
    bounds: B, length: Math.round(pathLen(path)), hole: { ...hole, y: base(hole.x, hole.z) },
    heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, out, floor, inPit, pits, corners, lanes, strips,
    decks, solids: o ? o.solids : [], ...(portals.length ? { portals } : null), ...(pads.length ? { pads } : null), ...(ballPush ? { ballPush } : null),
    // `deepPits: y` calls a ball or cart lost once it has dropped below the rim of a pit at that height, so nothing can wedge in it.
    ...(spec.deepPits !== undefined ? { lost: (x, y, z, kind) => y < spec.deepPits - (kind === 'ball' ? -0.6 : 0.8) && inPit(x, z) } : null),
    // Outside the walls is out of play, as at a real putt-putt.
    outOfPlay: (x, z) => out(x, z) > 1.4,
    // Aim at the next bend of the route, or at the cup from the last straight.
    aimAt(x, z) {
      const L = pathLen(path), a = pathDist(x, z, path).along;
      let acc = 0;
      for (let i = 1; i < path.length; i++) {
        acc += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
        if (acc > a + 7) return { x: path[i][0], z: path[i][1] };
      }
      return { x: hole.x, z: hole.z };
    },
  };
}
