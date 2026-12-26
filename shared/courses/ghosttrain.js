// Phantom Express: a putt-putt hole across an abandoned railway. The lanes zigzag over one track, and a ghost train runs up
// and down it, so all three crossings have to be timed. Between them: spinning turnstiles, a carriage to roll through with
// steam jets either side of it, and a set of points that sends the ball to one of two tunnels.
import { SURF, DT } from '../constants.js';
import { fbm, mulberry32, smoothstep } from '../math.js';
import { scatter } from './wild.js';
import { obstacles, pipe, puzzleHole, R } from './puzzle.js';

const seed = 77;
const o = obstacles();
const Y = { x: 0, y: 1, z: 0 };
// The track, and how far the middle of the train goes along it.
const TRACK = { x: 42, z0: 8, z1: 248, half: 19, period: 20 };

// 2. Luggage left on the platform.
const luggage = [R(60, 64, 48.6, 59), R(72, 76, 63, 71.4)];
for (const b of luggage) o.box(b.x0, b.x1, 0, 3, b.z0, b.z1, 'luggage');

// 3. The carriage: straight through the middle if the door is open, or round either side past the steam.
const CAR = { x: 84, half: 4.4, z0: 78, z1: 112, door: 96 };
for (const s of [-1, 1]) o.wall(CAR.x + s * CAR.half, CAR.z0, CAR.x + s * CAR.half, CAR.z1, 'carriage', { t: 1, h: 3 });
const JETS = [{ side: -1, z: 90, offset: 0 }, { side: -1, z: 104, offset: 0.5 }, { side: 1, z: 90, offset: 0.5 }, { side: 1, z: 104, offset: 0 }];
const JET_T = 3;
/** Is a steam jet blowing at this tick? */
const blowing = (j, tick) => (((tick * DT) / JET_T + j.offset) % 1) < 0.45;

// 4. Springy milk churns.
const churns = [[22, 122.5], [15, 132], [25, 134.5]];
// 5. The points and the tunnels.
const POINTS = { x: -3.5, z: 150, len: 11 };
const HILL = R(-11.4, 3.6, 174, 182);
o.box(HILL.x0, HILL.x1, 0, 7, HILL.z0, HILL.z1, 'hill');

// 6. The roundhouse, with buffers round the cup.
const hole = { x: 86, z: 196 };
const buffers = Array.from({ length: 6 }, (_, k) => { const a = ((k + 0.5) / 6) * Math.PI * 2; return { x: hole.x + Math.cos(a) * 12, z: hole.z + Math.sin(a) * 12, a }; });
const posts = [...churns.map(([x, z], i) => ({ x, y: 0, z, r: 1.6, h: 3, kick: 12, v: i })), ...buffers.map((b, i) => ({ x: b.x, y: 0, z: b.z, r: 1.4, h: 2.6, kick: 8, v: i, buffer: true }))];

const cross = [{ x: 0, y: 0, z: 0, hx: 4.7, hy: 0.9, hz: 0.35 }, { x: 0, y: 0, z: 0, hx: 0.35, hy: 0.9, hz: 4.7 }];
const movers = [
  { id: 'turnstile', x: -5.6, y: 1.6, z: 24, axis: Y, spin: 0.9, phase: 0, boxes: cross }, { id: 'turnstile', x: 5.6, y: 1.6, z: 24, axis: Y, spin: -0.9, phase: Math.PI / 4, boxes: cross },
  { id: 'trolley', x: -7, y: 1.5, z: 41, slide: { x: 14, y: 0, z: 0 }, period: 5, boxes: [{ x: 0, y: 0, z: 0, hx: 2.6, hy: 1.4, hz: 1.5 }] },
  { id: 'train', x: TRACK.x, y: 2.4, z: TRACK.z0, slide: { x: 0, y: 0, z: TRACK.z1 - TRACK.z0 }, period: TRACK.period, offset: 0, boxes: [{ x: 0, y: 0, z: 0, hx: 2.5, hy: 2.3, hz: TRACK.half }] },
  { id: 'door', x: CAR.x, y: 1.7, z: CAR.door, slide: { x: 7.4, y: 0, z: 0 }, piston: true, period: 5, offset: 0.2, boxes: [{ x: 0, y: 0, z: 0, hx: 3.6, hy: 1.6, hz: 0.3 }] },
  { id: 'points', x: POINTS.x, y: 1, z: POINTS.z, axis: Y, swing: 0.36, hold: 3, period: 7, offset: 0, boxes: [{ x: 0, y: 0, z: POINTS.len / 2, hx: 0.35, hy: 1, hz: POINTS.len / 2 }] },
];

const onTrack = (x) => 1 - smoothstep(5, 12, Math.abs(x - TRACK.x));
const land = (x, z, d) => {
  const h = 0.8 + fbm(x / 15, z / 15, seed) * 2.6 * smoothstep(3, 10, d) + smoothstep(16, 36, d) * 6 + Math.max(0, d - 31) ** 2 * 0.09;
  // A flat bed for the railway.
  return h * (1 - onTrack(x)) + 0.05 * onTrack(x);
};

const course = puzzleHole({
  id: 'ghosttrain', name: 'Phantom Express', par: 8, theme: 'haunted', music: 'haunted', decor: 'ghosttrain',
  describe: 'The ghost train still runs. Three level crossings to time, a carriage to roll through and a set of points that picks your tunnel: one goes on to the roundhouse, the other back down the line.',
  tee: { x: 0, z: 0 }, hole, o, movers, posts, land,
  landSurf: (x, z, d) => (Math.abs(x - TRACK.x) < 5 ? SURF.ROCK : d < 3 ? SURF.PATH : SURF.ROUGH),
  lanes: [R(-11, 11, -21, 71), R(-11, 95, 49, 71), R(73, 95, 49, 139), R(-11, 95, 117, 139), R(-11, 11, 117, 207), R(-11, 86, 185, 207), { x: hole.x, z: hole.z, r: 21 }],
  corners: [{ x: 0, z: 60, nx: -1, nz: 1 }, { x: 84, z: 60, nx: 1, nz: -1 }, { x: 84, z: 128, nx: 1, nz: 1 }, { x: 0, z: 128, nx: -1, nz: -1 }, { x: 0, z: 196, nx: -1, nz: 1 }],
  greens: [{ x: hole.x, z: hole.z, r: 21 }],
  push: (x, z, tick) => { for (const j of JETS) if (Math.abs(z - j.z) < 4 && (x - CAR.x) * j.side > CAR.half && blowing(j, tick)) return { x: 0, z: -1, a: 45, max: 13 }; return null; },
  pipes: [
    pipe(-7.4, HILL.z0 - 1.7, 0, { x: 54, z: 196, yaw: Math.PI / 2 }, '#6fe0ff', { good: true }),
    pipe(-0.4, HILL.z0 - 1.7, 0, { x: 66, z: 128, yaw: -Math.PI / 2 }, '#ff7a6b'),
  ],
  // The rails are set into the lanes, so the walls there are only gates: the train goes straight through them.
  wallStyle: (x) => (Math.abs(x - TRACK.x) < 5 ? { kind: 'crossgate' } : null),
  path: [[0, 0], [0, 60], [42, 60], [68, 63], [84, 62], [84, 128], [42, 128], [20, 128], [0, 128], [6, 150], [7, 184], [2, 196], [42, 196], [hole.x, hole.z]],
  cartPath: [[0, 14], [0, 34], [0, 50], [10, 60], [52, 60], [58, 64], [68, 62], [76, 58], [84, 66], [84, 118], [74, 128], [34, 128], [18, 127], [8, 134], [6, 146], [7.6, 170], [7.6, 186], [14, 196], [72, 196]],
  aimNear: 20, track: TRACK, luggage, car: CAR, jets: JETS, blowing, churns, points: POINTS, hill: HILL, buffers,
  look: {
    sky: ['#040a1a', '#17345c', '#6b93a8'], fog: ['#29485f', 50, 330], sun: '#cfe9ff', sunDir: [0.45, 0.7, -0.4], hemi: ['#9cc4e6', '#30394a', 1.2], sunI: 1.35,
    cliff: '#4a5560', clouds: { n: 14, y: [50, 90], color: '#34546e' }, night: true, aurora: false,
    surf: { [SURF.ROUGH]: '#3f5650', [SURF.FAIRWAY]: '#4f7f8c', [SURF.GREEN]: '#5fa58a', [SURF.TEE]: '#6a94a0', [SURF.PATH]: '#4a4f58', [SURF.BRIDGE]: '#6b5442', [SURF.ROCK]: '#5a5f68' },
    flag: '#ff7a6b', swatch: 'linear-gradient(#17345c 45%, #6fe0ff 45% 55%, #4f7f8c 55%)',
  },
});

const rng = mulberry32(seed * 977);
const ok = (min, max) => (x, z) => { const d = course.out(x, z); return d > min && d < max && course.maskAt(x, z) && Math.abs(x - TRACK.x) > 10 && !(x < -12 && x > -34 && z > -16 && z < 52); };
const put = (kind, count, pad, s0, s1, min, max) => scatter(course.props, rng, course.bounds, course.heightAt, { kind, count, pad, s0, s1, ok: ok(min, max) });
put('deadtree', 44, 8, 0.9, 1.7, 6, 40); put('pine', 40, 8, 0.8, 1.4, 14, 42); put('rock', 22, 7, 0.6, 1.5, 5, 36); put('grass', 110, 2.4, 0.7, 1.3, 3.4, 30);
for (const [x, z] of [[-13.6, 14], [13.6, 40], [30, 73.6], [71, 76], [97.6, 116], [30, 114.6], [-13.6, 168], [30, 183]]) course.props.push({ kind: 'lamp', x, z, y: course.heightAt(x, z), s: 1, rot: 0, v: 0 });
export default course;
