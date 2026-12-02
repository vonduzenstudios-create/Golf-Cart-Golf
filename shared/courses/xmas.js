import { makeBowlCourse } from './bowl.js';
import { SURF } from '../constants.js';

const gifts = [
  [-14, 52, 1.6], [-34, 96, 2.0], [-6, 70, 1.3], [26, 176, 1.8], [8, 196, 1.4], [-2, 222, 2.1], [22, 150, 1.2], [-30, 64, 1.2],
].map(([x, z, s], i) => ({ kind: 'gift', x, z, s, rot: i * 0.9, v: i }));
const canes = [
  [-24, 26], [14, 24], [-36, 70], [-12, 62], [-44, 108], [34, 150], [6, 172], [30, 206], [-6, 204], [8, 236], [-28, 236],
].map(([x, z], i) => ({ kind: 'candy', x, z, s: 1, rot: i * 1.3, v: i }));
const snowmen = [[-20, 36], [-46, 86], [36, 184], [14, 214]].map(([x, z], i) => ({ kind: 'snowman', x, z, s: 1, rot: i * 2.1 + 0.6, v: i }));
const lamps = [[-15, 8], [15, 8], [-24, 250], [4, 250], [-26, 280], [6, 280]].map(([x, z], i) => ({ kind: 'lamp', x, z, s: 1, rot: 0, v: i }));

export default makeBowlCourse({
  id: 'christmas', name: 'Christmas Land', par: 4, theme: 'christmas', music: 'christmas', seed: 29,
  describe: 'An S-bend through the snow. Cut across the frozen lake if you dare; carts slide and balls never stop.',
  path: [[0, -10], [-30, 80], [22, 165], [-10, 240], [-10, 268]],
  tee: { x: 0, z: 0 },
  hole: { x: -10, z: 266 },
  bounds: { minX: -112, maxX: 104, minZ: -84, maxZ: 348 },
  lakes: [{ x: -4, z: 122, r: 27 }],
  fairwaySurf: SURF.SNOW, roughSurf: SURF.DEEPSNOW,
  hillAmp: 3.4, fairwayW: 16,
  props: [...gifts, ...canes, ...snowmen, ...lamps, { kind: 'bigtree', x: -44, z: 262, s: 1, rot: 0, v: 0 }],
  scatter: [
    { kind: ['snowpine', 'snowpine', 'snowpine', 'snowtree'], count: 100, min: 22, max: 64, pad: 7, s0: 0.85, s1: 1.5 },
    { kind: 'deadtree', count: 12, min: 24, max: 60, pad: 8, s0: 0.9, s1: 1.3 },
    { kind: 'snowrock', count: 14, min: 20, max: 50, pad: 8, s0: 0.7, s1: 1.5 },
    { kind: ['snowstump', 'snowlog'], count: 8, min: 23, max: 46, pad: 9, s0: 0.9, s1: 1.2 },
    { kind: 'snowbush', count: 45, min: 19, max: 52, pad: 3, s0: 0.7, s1: 1.3 },
  ],
});
