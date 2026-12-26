// The Midnight Zone: down the side of an ocean trench, where nothing glows but the animals. Five puzzles:
//   1. A ledge that runs downhill with bites out of its open side.
//   2. The anglerfish. Get past the lure swinging in front of its mouth and it swallows the ball and spits it out on the
//      far side of the chasm. Otherwise it is the long ledge round, where giant isopods roll out to push you off.
//   3. The vent field: three smoking vents throw a ball over the Abyss. The middle one is good, the one hidden in the
//      tube worms is better, and the red one drops you on a shelf with a walk back.
//   4. A terrace of jellyfish that bounce the ball about.
//   5. The cup is at the bottom of a crater: roll in at a sensible pace and it does the rest.
// In game you look down +z, so +x is on your left.
import { SURF } from '../constants.js';
import { lerp, smoothstep, clamp } from '../math.js';
import { rect, disc, alongPath, pathLen, rounded, contourWalls, post, inGate, cutCorners, onCut } from './wild.js';
import { UNDERWATER, seaBed, plant, oceanLook } from './ocean.js';

const seed = 163;
const tee = { x: 0, z: 0 };
const DEN = { x: 0, z: 74, r: 18 };
const LEDGE = { x: -62, hw: 7 };
const VENTS = { x: 0, z: 152, r: 21 };
const TERRACE = { hw: 15, z0: 214, z1: 264 };
const SHELF = { x: 48, z: 206, r: 10 };
const LAST = { z: 254, hw: 8 };
const CRATER = { x: -66, z: 254, r: 23, flat: 4.6, depth: 4 };
const hole = { x: CRATER.x, z: CRATER.z };
const corners = [{ x: LEDGE.x, z: DEN.z, nx: -1, nz: -1 }, { x: LEDGE.x, z: VENTS.z, nx: -1, nz: 1 }];
const back = rounded([[SHELF.x, SHELF.z], [SHELF.x, 240], [10, 240]], 2);
const bounds = { minX: -140, maxX: 106, minZ: -62, maxZ: 326 };

const out = (x, z) => cutCorners(Math.min(
  rect(x, z, -11, 11, -20, 16), rect(x, z, -8, 8, 10, 64), disc(x, z, DEN.x, DEN.z, DEN.r),
  rect(x, z, LEDGE.x - LEDGE.hw, 0, DEN.z - LEDGE.hw, DEN.z + LEDGE.hw), rect(x, z, LEDGE.x - LEDGE.hw, LEDGE.x + LEDGE.hw, DEN.z - LEDGE.hw, VENTS.z + LEDGE.hw), rect(x, z, LEDGE.x - LEDGE.hw, 0, VENTS.z - LEDGE.hw, VENTS.z + LEDGE.hw),
  disc(x, z, VENTS.x, VENTS.z, VENTS.r), rect(x, z, -TERRACE.hw, TERRACE.hw, TERRACE.z0, TERRACE.z1),
  disc(x, z, SHELF.x, SHELF.z, SHELF.r), alongPath(x, z, back).d - 6,
  rect(x, z, CRATER.x, 0, LAST.z - LAST.hw, LAST.z + LAST.hw), disc(x, z, CRATER.x, CRATER.z, CRATER.r),
), corners, LEDGE.hw, x, z);

// Metres out over a drop (positive over it): two bites from the first lane, the chasm behind the anglerfish, the Abyss.
const drop = (x, z) => Math.max(
  Math.min(x - 2, 44 - x, z - 24, 36 - z), Math.min(x - 2, 44 - x, z - 44, 54 - z), Math.min(x - 9, 44 - x, z - 20, 56 - z),
  Math.min(x - (LEDGE.x + LEDGE.hw - 1), 20 - x, z - 97, 127 - z),
  Math.min(x + 92, 36 - x, z - 176, 211 - z),
);

function floorAt(x, z) {
  const down = 13 - 5 * clamp((z - 16) / 42, 0, 1);
  const ledge = 8 - 4 * clamp((z - 90) / 48, 0, 1);
  return z < 80 ? down : z < 172 ? ledge : 4 - 2 * smoothstep(176, 206, z);
}
function heightAt(x, z) {
  const c = Math.hypot(x - CRATER.x, z - CRATER.z);
  const bowl = CRATER.depth * (1 - clamp((c - CRATER.flat) / (CRATER.r - 3 - CRATER.flat), 0, 1));
  return lerp(floorAt(x, z) - bowl + seaBed(x, z, out(x, z), seed, 46), -34, smoothstep(0, 2, drop(x, z)));
}
function surfaceAt(x, z) {
  if (drop(x, z) > 0) return SURF.ROCK;
  if (Math.hypot(x - CRATER.x, z - CRATER.z) < CRATER.r) return SURF.GREEN;
  if (Math.abs(x) < 11.5 && z > -20 && z < 7) return SURF.TEE;
  return out(x, z) < 0.2 ? SURF.FAIRWAY : SURF.ROUGH;
}
const maskAt = (x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ && out(x, z) < 56;

const cartGates = [{ x: -11, z: 8, r: 2.4 }];
const rails = [];
const decks = contourWalls({
  out, bounds, heightAt, rails, skip: (x, z) => inGate(cartGates, x, z) || drop(x, z) > -2.4,
  style: (x, z) => (onCut(corners, LEDGE.hw, x, z) >= 0 ? { kind: 'glassbank', h: 4, bounce: 1.3, slick: true } : null),
});

// The anglerfish lies at the far side of its den with its mouth wide open. The lure swings in front.
const ANGLER = { x: 0, z: 92, mouth: 88.6, y: floorAt(0, 74) };
const portals = [{ id: 'angler', x: 0, z: ANGLER.mouth, y: ANGLER.y, yaw: 0, r: 4, to: { x: 0, z: 136, y: floorAt(0, 138), yaw: 0, speed: 9 } }];
const solids = [-1, 1].map((s) => ({ shape: 'box', kind: 'jaw', x: s * 6.6, y: ANGLER.y + 3, z: 90, hx: 2, hy: 4, hz: 3.4, yaw: s * 0.35, friction: 0.2 }));
const LURE = { z: 80, y: ANGLER.y + 15, len: 12.9 };
const movers = [{ id: 'lure', x: 0, y: LURE.y, z: LURE.z, axis: { x: 0, y: 0, z: 1 }, swing: 0.62, period: 4.2, boxes: [{ x: 0, y: -LURE.len, z: 0, r: 1.6 }] }];
// Giant isopods, curled into balls, roll out from the wall towards the drop.
for (const [z, offset] of [[105, 0], [120, 0.18]]) movers.push({
  id: 'isopod', x: LEDGE.x - LEDGE.hw - 3, y: floorAt(LEDGE.x, z) + 1.9, z, slide: { x: 13, y: 0, z: 0 }, piston: true, period: 5.4, offset, boxes: [{ x: 0, y: 0, z: 0, r: 1.9 }],
});

const top = (x, z) => ({ x, z, y: heightAt(x, z) });
const pads = [
  { id: 'good', ...top(0, 164), r: 2.8, T: 2.7, color: '#54e8ff', to: top(0, 224) },
  { id: 'best', ...top(-12, 159), r: 2.6, T: 3, color: '#b6ff6a', to: top(-6, 250) },
  { id: 'red', ...top(12, 159), r: 2.8, T: 2.7, color: '#ff5a4a', to: top(SHELF.x, SHELF.z) },
];
const JELLIES = [[-7, 228, 1.6], [6, 230, 1.6], [0, 238, 1.8], [-9, 241, 1.5], [9, 243, 1.5], [3, 251, 1.6]];
const posts = JELLIES.map(([x, z, r], i) => ({ x, z, y: heightAt(x, z), r, h: 4, kick: 13, kind: 'jelly', v: i }));

const props = [];
for (const [x, z, r] of [[-1, 56, 1.2], [-10, 151, 1.2], [-6.4, 161.6, 1.1], [-34, 151, 1.3], [-36, 77, 1.3], [-26, 71, 1.3], [-24, 257, 1.3], [-36, 250, 1.3], [-58.8, 254, 1], [-69.6, 260.2, 1], [-69.6, 247.8, 1]]) props.push(post('tubeworms', x, z, heightAt(x, z), r, { high: 3, v: props.length }));
const clear = (x, z) => drop(x, z) < -4 && !(Math.abs(x) < 14 && z > 86 && z < 122);
plant(props, seed, { bounds, heightAt, out, maskAt }, clear, [
  ['smoker', 26, 12, 0.8, 1.5, 6, 40], ['glowcoral', 120, 4.5, 0.8, 1.9, 2.8, 30], ['seapen', 110, 3, 0.8, 1.7, 2.6, 26], ['reefrock', 50, 7, 1.2, 3.2, 5, 48],
]);

const path = [[0, 0], [0, DEN.z], [LEDGE.x, DEN.z], [LEDGE.x, VENTS.z], [0, VENTS.z], [0, LAST.z], [hole.x, hole.z]];
export default {
  ...UNDERWATER,
  id: 'trench', name: 'The Midnight Zone', par: 7, theme: 'trench', music: 'christmas', decor: 'trench', lowG: 0.5,
  describe: 'Down in the dark: feed your ball to an anglerfish or edge round the ledge past rolling isopods, ride a vent over the Abyss, and bounce through the jellyfish into a crater.',
  length: Math.round(pathLen(path)), bounds, tee, hole: { ...hole, y: heightAt(hole.x, hole.z) }, killY: -16,
  outOfPlay: (x, z) => out(x, z) > 2.5 && drop(x, z) < 0, inWater: (x, z) => drop(x, z) > -1,
  path, cartPath: [[0, 14], [-4, 24], [-4.6, 56], [-8, 72], [-20, 77], [-30, 73], [-54, 74], [LEDGE.x, 82], [LEDGE.x - 1, 144], [-52, 152], [-34, 156], [-20, 154], [-4, 154], [0, 164], [0, 226], [-4, 233], [-3.5, 246], [-10, 254], [-30, 253], [-44, 254], [-58, 260], [hole.x, hole.z]],
  heightAt, surfaceAt, maskAt, terrainMaskAt: maskAt, props, decks, rails, solids, movers, portals, pads, posts,
  out, drop, den: DEN, ledge: LEDGE, angler: ANGLER, lure: LURE, vents: VENTS, terrace: TERRACE, shelf: SHELF, crater: CRATER, last: LAST,
  look: oceanLook({
    sky: ['#0f3a63', '#0b2c50', '#061a33'], fog: ['#051a30', 35, 260], sun: '#a9d4ff', hemi: ['#7fb4e8', '#1c3a66', 1.35], sunI: 1.1, cliff: '#22384f', night: true, stars: false,
    surf: { [SURF.ROUGH]: '#2b4460', [SURF.FAIRWAY]: '#4a7390', [SURF.GREEN]: '#2f9c94', [SURF.TEE]: '#8a63d8', [SURF.ROCK]: '#1a2c42' }, flag: '#7dfbff',
    swatch: 'radial-gradient(circle at 30% 40%, #7dfbff 0 9%, transparent 10%), radial-gradient(circle at 70% 62%, #ff6ae0 0 7%, transparent 8%), linear-gradient(#0b2a4a, #020814)',
  }),
};
