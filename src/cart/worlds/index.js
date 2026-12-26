// The looks for each world's cart set, by world id. Names and order live in ../world-sets.js.
// Each file exports { rims, accessory, roof, body, trail }:
//   rims(parts, assets)       adds to one wheel, in wheel space (axle along X, outer face at +X)
//   accessory, roof, body     add to the cart, in cart space; body may return { wheelScale, exhausts }
//   trail                     a boost trail style, see STYLES in ../trails.js
import pirate from './pirate.js';
import haunted from './haunted.js';
import house from './house.js';
import yard from './yard.js';
import castle from './castle.js';
import egypt from './egypt.js';
import dino from './dino.js';
import ocean from './ocean.js';

export const WORLD_LOOKS = { pirate, haunted, house, yard, castle, egypt, dino, ocean };
