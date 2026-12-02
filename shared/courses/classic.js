import { makeBowlCourse } from './bowl.js';

export default makeBowlCourse({
  id: 'green', name: 'Classic Green', par: 3, theme: 'green', music: 'green', seed: 11,
  describe: 'A gentle dogleg right. Mind the pond on the left and the bunkers guarding the green.',
  path: [[0, -10], [0, 90], [34, 170], [30, 250]],
  tee: { x: 0, z: 0 },
  hole: { x: 30, z: 250 },
  bounds: { minX: -84, maxX: 116, minZ: -84, maxZ: 330 },
  ponds: [{ x: -30, z: 138, r: 19 }],
  bunkers: [
    { x: 7, z: 240, rx: 7, rz: 6 },
    { x: 54, z: 246, rx: 6.5, rz: 9 },
    { x: 27, z: 120, rx: 8, rz: 6 },
  ],
  // Willows lean over the far bank of the pond; the fairway side stays open.
  props: [[-55, 134, 1.15], [-49, 155, 1.0], [-33, 163, 1.1], [-48, 120, 1.05], [-30, 112, 0.95]].map(([x, z, s], i) => ({ kind: 'willow', x, z, s, rot: i * 1.9, v: i })),
  lilies: 9,
  scatter: [
    { kind: ['tree', 'tree', 'tree', 'birch', 'pine'], count: 90, min: 21, max: 62, pad: 7, s0: 0.85, s1: 1.4 },
    { kind: 'rock', count: 14, min: 19, max: 50, pad: 8, s0: 0.7, s1: 1.5 },
    { kind: ['stump', 'log'], count: 9, min: 22, max: 46, pad: 9, s0: 0.9, s1: 1.2 },
    { kind: 'bush', count: 60, min: 17, max: 50, pad: 3, s0: 0.7, s1: 1.3 },
    { kind: 'plant', count: 45, min: 17, max: 48, pad: 3, s0: 0.8, s1: 1.4 },
    { kind: 'flowers', count: 70, min: 16, max: 44, pad: 2.5, s0: 0.8, s1: 1.2 },
    { kind: 'grass', count: 220, min: 15.5, max: 52, pad: 1.6, s0: 0.7, s1: 1.3 },
  ],
});
