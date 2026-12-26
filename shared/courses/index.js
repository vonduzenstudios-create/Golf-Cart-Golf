import classic from './classic.js';
import sky from './sky.js';
import xmas from './xmas.js';
import { HOLLOW } from './hollow.js';
import neon from './neon.js';
import candy, { candySolids } from './candy.js';
import windmill from './windmill.js';
import volcano from './volcano.js';
import crystal from './crystal.js';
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
import { WORLDS } from '../worlds/index.js';
import { COURSE_WEATHER, SHELTERED_COURSES } from '../weather.js';
import { NATURE } from '../nature-data.js';

// Mini golf holes outside the worlds. A hole in a world is listed in that world's file in shared/worlds/ instead.
const MORE_MINIGOLF = [windmill, neon, candy, volcano, crystal, carnival, pinball, skatepark, waterpark, factory, lab, rooftops, moonbase, mine, dojo];
/** Every mini golf hole, in a world or not. */
export const MINIGOLF = [...WORLDS.flatMap((w) => w.holes), ...MORE_MINIGOLF];

// Every hole in the game. Holes go over the network by id; an index into this list only means something inside one build.
export const COURSES = [classic, sky, xmas, ...HOLLOW, ...MINIGOLF];
export const courseById = (id) => COURSES.find((c) => c.id === id) || COURSES[0];

// A hole can state its own usual `weather`, and `sheltered: true` if it has no open sky (see shared/weather.js).
for (const c of COURSES) {
  if (c.weather) COURSE_WEATHER[c.id] = c.weather;
  if (c.sheltered) SHELTERED_COURSES.add(c.id);
}

// Courses you can pick: a run of holes played in order. Every world is one (`world: true`), under the world's id.
const idx = (list) => list.map((c) => COURSES.indexOf(c));
export const COURSE_SETS = [
  { id: 'hollow', name: 'Hickory Hollow', icon: '⛳', describe: 'Nine parkland holes, par 36: doglegs, creeks, lakes, a quarry and a peninsula green.', swatch: 'linear-gradient(#c4e8ff 45%, #70c651 45% 70%, #4b9a40 70%)', holes: idx(HOLLOW) },
  ...WORLDS.map((w) => ({ ...w, world: true, holes: idx(w.holes) })),
  { id: 'minigolf', name: 'More Mini Golf', icon: '🎡', describe: 'One-off themes: a windmill, space, candy, a volcano, a carnival, a pinball machine, a robot factory, the Moon and more.', swatch: 'linear-gradient(#aee0ff 40%, #2e9fd8 40% 55%, #2fae58 55% 80%, #c4553f 80%)', holes: idx(MORE_MINIGOLF) },
  { id: 'demo', name: 'Fun Park', icon: '🎈', describe: 'The original three: Classic Green, Sky Islands and Christmas Land.', swatch: 'linear-gradient(#9fd6ff 55%, #fff 55% 62%, #78cc55 62%)', holes: idx([classic, sky, xmas]) },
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
