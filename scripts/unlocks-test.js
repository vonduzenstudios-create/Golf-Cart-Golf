// Checks the world cart sets: the data, the looks behind it and how pieces are earned. Run: node scripts/unlocks-test.js
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };

const { WORLD_SETS, WORLD_SET_KEYS } = await import('../src/cart/world-sets.js');
const { CART_OPTIONS, sanitizeCartConfig, randomCartConfig, seededRandom } = await import('../src/cart/config.js');
const { WORLD_LOOKS } = await import('../src/cart/worlds/index.js');
const { WORLD_SIZE, worldById } = await import('../shared/worlds/index.js');
const { recordHole, setProgress, isUnlocked, holesNeeded, reloadUnlocks, UNLOCKS_STORAGE_KEY } = await import('../src/customizer/unlocks.js');

// every set belongs to a real world, has all five looks, and survives the check the server runs
assert.deepEqual(WORLD_SETS.map((s) => s.world).sort(), Object.keys(WORLD_LOOKS).sort());
for (const s of WORLD_SETS) {
  assert.ok(worldById(s.world)?.holes.length, `${s.world} is a world with holes`);
  const look = Object.fromEntries(s.items.map((i) => [i.key, i.id]));
  const clean = sanitizeCartConfig({ ...look, ...s.colors });
  for (const [k, v] of Object.entries({ ...look, ...s.colors })) assert.equal(clean[k], v, `${s.world} ${k}`);
  for (const key of WORLD_SET_KEYS) {
    assert.ok(WORLD_LOOKS[s.world][key], `${s.world} has a look for ${key}`);
    assert.equal(CART_OPTIONS[key].filter((o) => o.id === s.world).length, 1, `${s.world} ${key} id is unique`);
  }
}

// the ladder: one piece per hole in a world of five, everything reachable at any size
assert.deepEqual([0, 1, 2, 3, 4].map((i) => holesNeeded(i, 5, 5)), [1, 2, 3, 4, 5]);
for (let n = 1; n < 12; n++) assert.equal(holesNeeded(4, 5, n), n);

// what was always in the garage still is, and Random never hands out a locked piece
for (const key of Object.keys(CART_OPTIONS)) for (const o of CART_OPTIONS[key]) assert.equal(isUnlocked(key, o), !o.world);
for (let i = 0; i < 200; i++) {
  const c = randomCartConfig(seededRandom(i));
  for (const key of WORLD_SET_KEYS) assert.ok(!WORLD_LOOKS[c[key]], 'random leaves world pieces out');
}

// play each world through
assert.deepEqual(recordHole('classic'), [], 'a hole outside the worlds earns nothing');
for (const { world } of WORLD_SETS) {
  const holes = worldById(world).holes;
  let got = 0;
  holes.forEach((c, k) => {
    const fresh = recordHole(c.id);
    got += fresh.length;
    if (holes.length <= WORLD_SIZE) assert.equal(fresh.length, 1, `${world} hole ${k + 1} earns one piece`);
    assert.deepEqual(recordHole(c.id), [], 'the same hole again earns nothing');
  });
  // a world still waiting for some of its holes stops short of the whole set
  assert.equal(got, Math.min(5, holes.length), `${world} hands out what its holes are worth`);
  assert.equal(setProgress(world).items.filter((i) => i.unlocked).length, got);
}
reloadUnlocks();
assert.ok(WORLD_SETS.every((s) => setProgress(s.world).items[0].unlocked), 'it is all still there after a reload');

// a piece is kept whatever the hole list says
store.set(UNLOCKS_STORAGE_KEY, JSON.stringify({ holed: {}, got: ['pirate.body'] }));
reloadUnlocks();
assert.ok(isUnlocked('body', CART_OPTIONS.body.find((o) => o.id === 'pirate')));
// and damaged storage is survivable
store.set(UNLOCKS_STORAGE_KEY, '{"got":7,"holed":[');
reloadUnlocks();
assert.equal(setProgress('pirate').done, 0);

console.log(`Cart sets: ${WORLD_SETS.length} worlds, ${WORLD_SETS.length * 5} pieces OK`);
