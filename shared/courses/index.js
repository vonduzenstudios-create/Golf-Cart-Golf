import classic from './classic.js';
import sky from './sky.js';
import xmas from './xmas.js';
import { HOLLOW } from './hollow.js';
import pirate from './pirate.js';
import neon from './neon.js';
import candy, { candySolids } from './candy.js';
import haunted from './haunted.js';
import windmill from './windmill.js';
import volcano from './volcano.js';
import reef from './reef.js';
import crystal from './crystal.js';
import dino from './dino.js';
import castle from './castle.js';
import tomb from './tomb.js';
import mine from './mine.js';
import dojo from './dojo.js';
import carnival from './carnival.js';
import pinball from './pinball.js';
import skatepark from './skatepark.js';
import waterpark from './waterpark.js';
import factory from './factory.js';
import lab from './lab.js';
import rooftops from './rooftops.js';
import moonbase from './moonbase.js';
import kitchen from './kitchen.js';
import backyard from './backyard.js';
import bedroom from './bedroom.js';
import bathroom from './bathroom.js';
import { NATURE } from '../nature-data.js';

// Every hole in the game. Matches refer to holes by their index here, so only append.
export const COURSES = [classic, sky, xmas, ...HOLLOW, pirate, neon, candy, haunted, windmill, volcano, reef, crystal, dino, carnival, pinball, skatepark, waterpark, factory, lab, rooftops, moonbase,
  kitchen, backyard, bedroom, bathroom, castle, tomb, mine, dojo];
// Mini golf holes, one file each.
const MINIGOLF = [windmill, pirate, neon, candy, haunted, volcano, reef, crystal, dino, carnival, pinball, skatepark, waterpark, factory, lab, rooftops, moonbase,
  kitchen, backyard, bedroom, bathroom, castle, tomb, mine, dojo];
export const courseById = (id) => COURSES.find((c) => c.id === id) || COURSES[0];

// Courses you can pick: a run of holes played in order.
const idx = (list) => list.map((c) => COURSES.indexOf(c));
export const COURSE_SETS = [
  { id: 'hollow', name: 'Hickory Hollow', describe: 'Nine parkland holes, par 36: doglegs, creeks, lakes, a quarry and a peninsula green.', holes: idx(HOLLOW) },
  { id: 'minigolf', name: 'Mini Golf', describe: 'Themed mini golf holes with bumpers, ramps, bridges, a windmill, a loop-the-loop, a volcano, a coral reef, a crystal cave and dinosaurs.', holes: idx(MINIGOLF) },
  { id: 'demo', name: 'Fun Park', describe: 'The original three: Classic Green, Sky Islands and Christmas Land.', holes: idx([classic, sky, xmas]) },
];
export const courseSetById = (id) => COURSE_SETS.find((s) => s.id === id) || COURSE_SETS[0];

// Static collider primitives for a prop. Decorative kinds return nothing.
export function propSolids(p) {
  const s = p.s || 1;
  // A prop can carry its own collider (world position, already scaled).
  if (p.solid) return [p.solid];
  const candyOwn = candySolids(p);
  if (candyOwn) return candyOwn;
  // Nature models: the collider was measured from the mesh when the pack was converted.
  const list = NATURE[p.kind];
  if (list) {
    const c = list[(p.v || 0) % list.length].c;
    if (!c) return [];
    if (c.hz) return [{ shape: 'box', x: p.x, y: p.y + c.hy * s, z: p.z, hx: c.hx * s, hy: c.hy * s, hz: c.hz * s, yaw: p.rot || 0 }];
    if (c.hh) return [{ shape: 'cyl', x: p.x, y: p.y + c.hh * s, z: p.z, r: c.r * s, hh: c.hh * s }];
    if (c.cy !== undefined) return [{ shape: 'ball', x: p.x, y: p.y + c.cy * s, z: p.z, r: c.r * s }];
    return [{ shape: 'cyl', x: p.x, y: p.y + 3, z: p.z, r: c.r * s, hh: 3.2 }];
  }
  switch (p.kind) {
    case 'bigtree': return [{ shape: 'cyl', x: p.x, y: p.y + 5, z: p.z, r: 2.6, hh: 5.5 }];
    case 'gift': return [{ shape: 'box', x: p.x, y: p.y + s * 0.9, z: p.z, hx: s, hy: s, hz: s, yaw: p.rot }];
    case 'candy': return [{ shape: 'cyl', x: p.x, y: p.y + 3, z: p.z, r: 0.45, hh: 3.4 }];
    case 'snowman': return [{ shape: 'cyl', x: p.x, y: p.y + 2, z: p.z, r: 1.5, hh: 2.4 }];
    // Pirate Cove
    case 'shipwreck': return [
      { shape: 'box', x: p.x, y: p.y + 2.6 * s, z: p.z, hx: 3.6 * s, hy: 2.6 * s, hz: 10 * s, yaw: p.rot || 0 },
    ];
    case 'chest': return [{ shape: 'box', x: p.x, y: p.y + 1 * s, z: p.z, hx: 1.6 * s, hy: 1.1 * s, hz: 1.1 * s, yaw: p.rot || 0 }];
    case 'barrel': return [{ shape: 'cyl', x: p.x, y: p.y + 1.1 * s, z: p.z, r: 0.9 * s, hh: 1.1 * s }];
    case 'skull': return [{ shape: 'ball', x: p.x, y: p.y + 2.2 * s, z: p.z, r: 2.6 * s }];
    case 'pumpkin': return [{ shape: 'ball', x: p.x, y: p.y + 1.9 * s, z: p.z, r: 2.4 * s }];
    case 'lamp': return [{ shape: 'cyl', x: p.x, y: p.y + 3, z: p.z, r: 0.25, hh: 3.2 }];
    default: return [];
  }
}
