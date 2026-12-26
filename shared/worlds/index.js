// Worlds: themed runs of five mini golf holes. Each world has its own file listing its holes, so holes can be added
// to different worlds at the same time without touching the same lines. A world still being built may have fewer.
import pirate from './pirate.js';
import haunted from './haunted.js';
import house from './house.js';
import yard from './yard.js';
import castle from './castle.js';
import egypt from './egypt.js';
import dino from './dino.js';
import ocean from './ocean.js';

export const WORLD_SIZE = 5;
/** In the order the picker shows them: { id, name, icon, describe, swatch, holes: [course, ...] }. */
export const WORLDS = [pirate, haunted, house, yard, castle, egypt, dino, ocean];
export const worldById = (id) => WORLDS.find((w) => w.id === id) || null;
/** The world a hole belongs to, or null for holes outside the worlds. */
export const worldOfCourse = (courseId) => WORLDS.find((w) => w.holes.some((c) => c.id === courseId)) || null;
