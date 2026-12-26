// Worlds: every world is well formed and playable from start to finish, and no hole is lost or listed twice.
import { initPhysics } from '../shared/sim.js';
import { Match } from '../shared/match.js';
import { COURSES, COURSE_SETS, MINIGOLF, courseById, courseSetById } from '../shared/courses/index.js';
import { WORLDS, WORLD_SIZE, worldById, worldOfCourse } from '../shared/worlds/index.js';

await initPhysics();
let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };

const ids = ['pirate', 'haunted', 'house', 'yard', 'castle', 'egypt', 'dino', 'ocean'];
check(ids.every((id) => worldById(id)?.id === id), `the world ids are ${ids.join(', ')}`);
check(new Set(COURSE_SETS.map((s) => s.id)).size === COURSE_SETS.length, 'course set ids are unique');
check(new Set(COURSES.map((c) => c.id)).size === COURSES.length, `all ${COURSES.length} hole ids are unique`);
check(COURSES.every((c) => c && courseById(c.id) === c), 'every hole can be found by its id');
const uses = (c) => COURSE_SETS.filter((s) => s.holes.includes(COURSES.indexOf(c))).length;
check(COURSES.every((c) => uses(c) === 1), 'every hole is in exactly one course set');
check(MINIGOLF.every((c) => COURSES.includes(c)), 'every mini golf hole is in the game');

for (const w of WORLDS) {
  console.log(`${w.name} (${w.holes.length} of ${WORLD_SIZE} holes)`);
  check(!!(w.name && w.icon && w.describe && w.swatch), 'has a name, icon, description and swatch');
  check(w.holes.length >= 1 && w.holes.length <= WORLD_SIZE, `has 1 to ${WORLD_SIZE} holes`);
  check(w.holes.every((c) => worldOfCourse(c.id) === w), 'its holes point back to it');
  const set = courseSetById(w.id);
  check(set.id === w.id && set.world && set.holes.every((i, k) => COURSES[i] === w.holes[k]), 'can be picked as a course, in order');
  // A round visits each hole once, in order, and then ends.
  const seen = [];
  let ended = false;
  const m = new Match({ mode: 'solo', players: [{ id: 'a', slot: 1 }], holes: set.holes, emit: (e) => { if (e.t === 'hole') seen.push(e.course); if (e.t === 'matchEnd') ended = true; } });
  m.start();
  for (let i = 0; i < w.holes.length; i++) { m.finishHole(); m.intermission = 1e-6; m.step(); }
  check(ended && seen.join() === w.holes.map((c) => c.id).join(), `a round plays ${seen.join(', ')}`);
  m.game?.free();
}
console.log(failed ? `${failed} check(s) failed` : 'All world checks passed');
process.exit(failed ? 1 : 0);
