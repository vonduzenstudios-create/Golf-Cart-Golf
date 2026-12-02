// Headless checks of the night lighting option: the setting cleans up, and every hole gets sensible lamp posts.
import { COURSES } from '../shared/courses/index.js';
import { LIGHTING_CHOICES, cleanLighting, isNight, lampSpots } from '../shared/lighting.js';
import { waterLevel } from '../shared/weather.js';

let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };

check(cleanLighting('night') === 'night' && cleanLighting('day') === 'day', 'known lighting choices are kept');
check(cleanLighting('dusk') === 'day' && cleanLighting(undefined) === 'day', 'unknown lighting falls back to day');
check(isNight('night') && !isNight('day') && LIGHTING_CHOICES.length === 2, 'only day and night exist');

for (const c of COURSES) {
  const spots = lampSpots(c);
  check(spots.length <= 12, `${c.id}: at most 12 lamp posts (${spots.length})`);
  const ok = spots.every((s) => Number.isFinite(s.x) && Number.isFinite(s.y) && Number.isFinite(s.z) && waterLevel(c, s.x, s.z) === null);
  check(ok, `${c.id}: every lamp stands on dry course`);
  if (c.path && c.path.length > 1) check(spots.length > 0, `${c.id}: a hole with a cart path gets lamps`);
}

if (failed) { console.log(`${failed} lighting check(s) failed`); process.exit(1); }
console.log('lighting checks passed');
