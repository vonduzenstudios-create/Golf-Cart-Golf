// Midnight Clock Tower: a putt-putt hole that winds up inside a haunted clock, high above the clouds. Everything runs on
// time: pendulums, meshing gears, cuckoos that burst out of the walls, a rocking escapement and, at the top, a clock face
// whose hands sweep round the cup. A mouse hole in the first wall is a short way up for a shot played off the angle.
import { SURF } from '../constants.js';
import { smoothstep } from '../math.js';
import { obstacles, pipe, puzzleHole, R } from './puzzle.js';

const o = obstacles();
const Y = { x: 0, y: 1, z: 0 };
const LEVEL = [0, 4, 8, 11];
const hole = { x: 52, z: 66 };
const FACE = { x: hole.x, z: hole.z, r: 23 };

function floor(x, z) {
  if (z > 103) return LEVEL[1] + (LEVEL[2] - LEVEL[1]) * smoothstep(60, 80, x);
  if (x > 91) return LEVEL[3] - (LEVEL[3] - LEVEL[2]) * smoothstep(36, 54, z);
  if (x < 14) return LEVEL[1] * smoothstep(58, 78, z);
  return LEVEL[3];
}

// Bells at the end of the gear lane: they ring and throw the ball back.
const bells = [[86, 110], [86, 122]];
const posts = bells.map(([x, z], i) => ({ x, y: LEVEL[2], z, r: 2, h: 3.4, kick: 11, v: i }));

const PEND = { h: 15, len: 12.6 };
const pendulum = (z, offset) => ({ id: 'pendulum', x: 0, y: PEND.h, z, axis: { x: 0, y: 0, z: 1 }, swing: 0.66, period: 4.2, offset, boxes: [{ x: 0, y: -PEND.len, z: 0, r: 2.1 }] });
const GEAR = { r: 5.4, teeth: 8 };
const gear = (x, z, dir, phase) => ({ id: 'gear', x, y: LEVEL[1] + 1.25, z, axis: Y, spin: 0.8 * dir, phase, boxes: [0, 1, 2, 3].map((k) => ({ x: 0, y: 0, z: 0, hx: GEAR.r, hy: 1.2, hz: 0.95, q: { x: 0, y: Math.sin((k * Math.PI) / 8), z: 0, w: Math.cos((k * Math.PI) / 8) } })) });
const cuckoo = (z, side, offset) => ({ id: 'cuckoo', side, x: 104 + side * 16.4, y: LEVEL[2] + 1.9, z, slide: { x: -side * 12, y: 0, z: 0 }, piston: true, period: 4, offset, boxes: [{ x: 0, y: 0, z: 0, hx: 5, hy: 1.7, hz: 1.7 }] });
const hand = (id, r0, r1, w, spin, phase) => ({ id, r0, r1, w, x: hole.x, y: LEVEL[3] + 0.9, z: hole.z, axis: Y, spin, phase, boxes: [{ x: 0, y: 0, z: (r0 + r1) / 2, hx: w, hy: 0.7, hz: (r1 - r0) / 2 }] });
const ANCHOR = { x: 76, z: 14, half: 8 };
const movers = [
  pendulum(26, 0), pendulum(44, 0.5),
  gear(28, 110.6, 1, 0), gear(46, 121.4, -1, Math.PI / 8),
  cuckoo(92, 1, 0), cuckoo(78, -1, 0.5),
  { id: 'anchor', x: ANCHOR.x, y: LEVEL[3] + 1.6, z: ANCHOR.z, axis: Y, swing: 0.62, hold: 1.6, period: 5, offset: 0, boxes: [{ x: 0, y: 0, z: 0, hx: 0.7, hy: 1.4, hz: ANCHOR.half }] },
  // Seen from above the hands go round the right way.
  hand('minute', 4.6, 19.5, 0.6, -0.42, 0), hand('hour', 4.6, 13, 0.9, -0.11, 2),
];

const MOUSE = { x: 9.4, z: 94 };
const course = puzzleHole({
  id: 'clocktower', name: 'Midnight Clock Tower', par: 7, theme: 'haunted', music: 'haunted', decor: 'clocktower',
  describe: 'Wind your way up through the works of a haunted clock. Time the pendulums, gears and cuckoos, look for the mouse hole, and mind the hands that sweep round the cup.',
  tee: { x: 0, z: 0 }, hole, o, movers, posts, floor, pitY: -30,
  lanes: [R(-11, 11, -21, 127), R(-11, 115, 105, 127), R(93, 115, 3, 127), R(41, 115, 3, 25), R(41, 63, 3, 60), FACE],
  corners: [{ x: 0, z: 116, nx: -1, nz: 1 }, { x: 104, z: 116, nx: 1, nz: 1 }, { x: 104, z: 14, nx: 1, nz: -1 }, { x: 52, z: 14, nx: -1, nz: -1 }],
  greens: [FACE],
  pipes: [pipe(MOUSE.x, MOUSE.z, Math.PI / 2, { x: 104, z: 72, yaw: Math.PI }, '#ffb347')],
  path: [[0, 0], [0, 116], [22, 119], [36, 116], [52, 113], [86, 116], [104, 116], [104, 14], [84, 14], [76, 20], [66, 14], [52, 14], [hole.x, hole.z]],
  cartPath: [[0, 10], [0, 100], [6, 112], [20, 121], [34, 121], [40, 110], [54, 110], [70, 116], [92, 116], [103, 108], [104, 90], [104, 26], [96, 15], [86, 14], [78, 22.6], [70, 20], [58, 15], [52, 22], [52, 50]],
  aimNear: 20, face: FACE, gear: GEAR, pend: PEND, bells, mouse: MOUSE, anchor: ANCHOR, levels: LEVEL,
  look: {
    sky: ['#050918', '#16244f', '#c98a5a'], fog: ['#2a3563', 90, 460], sun: '#ffe9bd', sunDir: [-0.35, 0.8, -0.4], hemi: ['#b9b8e6', '#4a3a3a', 1.2], sunI: 1.5,
    cliff: '#4a3428', clouds: { n: 0 }, night: true, sea: true, aurora: false,
    surf: { [SURF.ROUGH]: '#4a3428', [SURF.FAIRWAY]: '#8a5a3a', [SURF.GREEN]: '#f0e4c4', [SURF.TEE]: '#a8743e', [SURF.PATH]: '#5a4030', [SURF.BRIDGE]: '#8a5a3a', [SURF.ROCK]: '#4a3428' },
    flag: '#e5484d', swatch: 'linear-gradient(#16244f 45%, #d9a441 45% 55%, #8a5a3a 55%)',
  },
});
export default course;
