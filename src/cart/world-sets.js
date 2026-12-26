// The cart upgrades you earn in each world: names, order and colours. Data only, with no imports, because the Node server reads it through config.js.
//
// To add a set for a new world:
//   1. add an entry here, with `world` equal to the world's id in shared/courses;
//   2. add src/cart/worlds/<world>.js with the five looks, and list it in src/cart/worlds/index.js.
// The garage, the unlocks and the server all pick it up from there.

/**
 * What each step of a set unlocks, first to last. Every world has the same five kinds, so a world of five holes
 * hands out one per hole. The option's id is the world's id, for example { rims: 'pirate' }.
 */
export const WORLD_SET_KEYS = Object.freeze(['rims', 'trail', 'accessory', 'roof', 'body']);

const set = (world, name, labels, colors) => Object.freeze({
  world,
  name,
  items: Object.freeze(WORLD_SET_KEYS.map((key, i) => Object.freeze({ key, id: world, label: labels[i] }))),
  colors: Object.freeze(colors), // used by "Wear the set"
});

/** Labels are in WORLD_SET_KEYS order: rims, boost trail, accessory, roof, body kit. */
export const WORLD_SETS = Object.freeze([
  set('pirate', 'Pirate', ["Ship's Wheels", 'Doubloons', 'Treasure Chest', 'Jolly Roger', 'Galleon'],
    { paint: '#8a4b2a', accent: '#b3122d', rimColor: '#b9773f', roofColor: '#f4f1e8', trailColor: '#ffc93c' }),
  set('haunted', 'Haunted', ['Cobwebs', 'Little Ghosts', "Jack-o'-lantern", 'Manor Roof', 'Bat Hearse'],
    { paint: '#3a2a5c', accent: '#ff7b1c', rimColor: '#d9dde3', roofColor: '#56407f', trailColor: '#c9f7e6' }),
  set('house', 'House', ['Cookies', 'Popcorn', 'Toaster', 'Lampshade', 'Bathtub'],
    { paint: '#f4f1e8', accent: '#2ec4e6', rimColor: '#d79a56', roofColor: '#ffd98a', trailColor: '#ffe9a8' }),
  set('yard', 'Yard', ['Daisies', 'Butterflies', 'Garden Gnome', 'Rose Arbour', 'Lawn Mower'],
    { paint: '#e63946', accent: '#7bd389', rimColor: '#ffffff', roofColor: '#f4f1e8', trailColor: '#ff9f1c' }),
  set('castle', 'Castle', ['Round Shields', 'Crown Jewels', 'Catapult', 'Battlements', 'Battering Ram'],
    { paint: '#3a5fb8', accent: '#e63946', rimColor: '#3a6ff7', roofColor: '#e63946', trailColor: '#e63946' }),
  set('egypt', 'Egypt', ['Sun Discs', 'Scarabs', 'Temple Cat', 'Pyramid', 'Sun Chariot'],
    { paint: '#1f4fa3', accent: '#12c7b5', rimColor: '#ffc93c', roofColor: '#e8c27a', trailColor: '#12c7b5' }),
  set('dino', 'Dinosaur', ['Fossils', 'Old Bones', 'Hatchling', 'Spiny Plates', 'T. Rex'],
    { paint: '#4f9d45', accent: '#ff8a3c', rimColor: '#e8d9b5', roofColor: '#7fbf4d', trailColor: '#f4ecd8' }),
  set('ocean', 'Ocean', ['Scallop Shells', 'Fish School', 'Octopus', 'Jellyfish', 'Submarine'],
    { paint: '#ffc93c', accent: '#12889e', rimColor: '#ff9e8a', roofColor: '#ff7fb5', trailColor: '#ff9f1c' }),
]);

export const worldSetById = (world) => WORLD_SETS.find((s) => s.world === world) || null;
