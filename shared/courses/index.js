import classic from './classic.js';
import sky from './sky.js';
import xmas from './xmas.js';

export const COURSES = [classic, sky, xmas];
export const courseById = (id) => COURSES.find((c) => c.id === id) || COURSES[0];

// Static collider primitives for a prop. Decorative kinds return nothing.
export function propSolids(p) {
  const s = p.s || 1;
  switch (p.kind) {
    case 'tree': return [{ shape: 'cyl', x: p.x, y: p.y + 3, z: p.z, r: 0.55 * s, hh: 3.2 }];
    case 'pine': case 'snowpine': return [{ shape: 'cyl', x: p.x, y: p.y + 3, z: p.z, r: 0.6 * s, hh: 3.2 }];
    case 'bigtree': return [{ shape: 'cyl', x: p.x, y: p.y + 5, z: p.z, r: 2.6, hh: 5.5 }];
    case 'rock': case 'snowrock': return [{ shape: 'ball', x: p.x, y: p.y + 0.2 * s, z: p.z, r: 1.5 * s }];
    case 'gift': return [{ shape: 'box', x: p.x, y: p.y + s * 0.9, z: p.z, hx: s, hy: s, hz: s, yaw: p.rot }];
    case 'candy': return [{ shape: 'cyl', x: p.x, y: p.y + 3, z: p.z, r: 0.45, hh: 3.4 }];
    case 'snowman': return [{ shape: 'cyl', x: p.x, y: p.y + 2, z: p.z, r: 1.5, hh: 2.4 }];
    case 'lamp': return [{ shape: 'cyl', x: p.x, y: p.y + 3, z: p.z, r: 0.25, hh: 3.2 }];
    default: return [];
  }
}
