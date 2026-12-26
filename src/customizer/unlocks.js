// Earning the world cart sets. Sinking your ball on a world's holes unlocks that world's set, one piece at a time.
// Kept in this browser only. It is all cosmetic, so nothing checks it online.

import { WORLD_SETS, worldSetById } from '../cart/world-sets.js';
import { WORLD_SIZE, worldById } from '../../shared/worlds/index.js';

export const UNLOCKS_STORAGE_KEY = 'gcg.unlocks.v1';

// holed: world id -> ids of its holes finished at least once. got: earned pieces, as 'pirate.rims'.
// Earned pieces are written down rather than worked out from the holes, so a world that gains holes later takes nothing back.
let memory = null;

function read() {
  if (memory) return memory;
  let saved = null;
  try {
    saved = JSON.parse(globalThis.localStorage?.getItem(UNLOCKS_STORAGE_KEY) || 'null');
  } catch {
    /* blocked storage or bad JSON: start afresh */
  }
  const strings = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
  memory = { holed: {}, got: strings(saved?.got) };
  for (const { world } of WORLD_SETS) memory.holed[world] = strings(saved?.holed?.[world]);
  return memory;
}

function write() {
  try {
    globalThis.localStorage?.setItem(UNLOCKS_STORAGE_KEY, JSON.stringify(memory));
  } catch {
    /* storage unavailable: it lasts until the page closes */
  }
}

// A world counts as full size even before all its holes are in, so the first one never hands out the whole set.
const holesOf = (world) => worldById(world)?.holes.map((c) => c.id) || [];

/** Holes needed for piece `i` of `pieces`: one more each time in a world of five, spread evenly over any other number. */
export const holesNeeded = (i, pieces, holes) => Math.max(1, Math.ceil(((i + 1) * holes) / pieces));

/** Is this option (an entry of CART_OPTIONS[key]) available in the garage? */
export const isUnlocked = (key, option) => !option?.world || read().got.includes(`${option.world}.${key}`);

/** One world's set: { world, name, title, icon, colors, done, total, items: [{ key, id, label, need, unlocked }] }. */
export function setProgress(world) {
  const set = worldSetById(world);
  if (!set) return null;
  const holes = holesOf(world);
  const done = holes.filter((id) => read().holed[world].includes(id)).length;
  const total = Math.max(WORLD_SIZE, holes.length);
  return {
    ...set,
    title: worldById(world)?.name || set.name,
    icon: worldById(world)?.icon || '',
    done,
    total,
    items: set.items.map((item, i) => ({
      ...item,
      need: holesNeeded(i, set.items.length, total),
      unlocked: read().got.includes(`${world}.${item.key}`),
    })),
  };
}

/** What a locked option asks for, such as "Sink your ball on 3 holes in Pirate Cove". */
export function unlockHint(key, option) {
  const p = setProgress(option.world);
  const need = p.items.find((i) => i.key === key).need;
  return `Sink your ball on ${need === 1 ? 'any hole' : `${need} holes`} in ${p.title}`;
}

/**
 * Call when the player's ball drops. Returns the pieces that just unlocked, each with its set's `name`.
 * @param {string} courseId id of the hole
 */
export function recordHole(courseId) {
  const state = read();
  const fresh = [];
  let changed = false;
  for (const { world } of WORLD_SETS) {
    if (!holesOf(world).includes(courseId)) continue;
    if (!state.holed[world].includes(courseId)) {
      state.holed[world].push(courseId);
      changed = true;
    }
    const p = setProgress(world);
    for (const item of p.items) {
      if (item.unlocked || p.done < item.need) continue;
      state.got.push(`${world}.${item.key}`);
      fresh.push({ ...item, world, name: p.name, unlocked: true });
      changed = true;
    }
  }
  if (changed) write();
  return fresh;
}

/** Forget what was read, so the next call reads storage again (for tests). */
export function reloadUnlocks() {
  memory = null;
}
