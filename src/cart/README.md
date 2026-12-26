# Carts and the garage

Two self-contained modules that only depend on `three` (plus `src/gfx/cel.js`, the player's cel-shading settings, which every toon ramp and ink outline follows):

- `src/cart/` builds a cel-shaded golf cart from a small config object.
- `src/customizer/` is the garage screen where a player edits and saves that config.

Neither creates physics. The collider lives with the simulation; use `CART_DIMENSIONS` to size it.

Try it alone with `npx vite` and open `/customizer.html`.

## The model

Carts are built from `public/models/golf-cart.glb` (CC0, from the Cozy Cars Kit on grab3d.com). At load time the body mesh is split into its connected parts, which are sorted into paint, seats, roof, struts, golf bag, lights and trim, so each can be recoloured or swapped. Everything else (body kits, roofs, rims, tires, accessories, decals, trails, horns) is generated in code.

## Drivers

The driver characters are rigged models in `public/models/drivers/*.glb`. `node scripts/build-drivers.mjs <folder of character .gltf files>` converts the uploaded glTF files: every character shares one rig and is only ever shown seated, so the last frame of `SitDown` is baked into the bones and all animations are dropped, then the mesh is quantised and meshopt-compressed (about 2 MB each becomes 50 to 130 KB). In the cart the steering wheel stays on its stock column. The driver leans forward, the legs bend so the feet rest on the footwell, the arms reach the rim, and the head turns into corners in `updateCart`.

To add a driver: put its file name and id in `SOURCES` in the build script, add an `opt(id, label, group)` line to `CART_OPTIONS.driver` in `config.js` (the group is its heading in the garage), and run the script.

Tall hats need headroom, so any roof is raised (its posts stretch) by just enough to clear the driver. The build script measures each seated driver and writes the heights to `driver-data.js`.

Each driver is fetched only when a cart first uses it and is added to the cart when it arrives, so a cart never waits for its driver and nobody downloads characters they never see. `loadDriverAssets(ids)` preloads specific ones.

## World sets

Each world in `shared/worlds/` has a cart set: rims, a boost trail, an accessory, a roof and a body kit, all cosmetic. They are ordinary options whose id is the world's id (`{ roof: 'pirate' }`) and whose entry in `CART_OPTIONS` carries `world`. Sinking your ball on a world's holes, in any mode, earns the pieces in order, one per new hole in a world of five. `src/customizer/unlocks.js` keeps that in `localStorage` under `gcg.unlocks.v1`. Locked pieces can be tried on in the garage but are never saved. The server accepts any piece from anyone, since nothing depends on it.

To add a set for a new world:

1. Add an entry to `WORLD_SETS` in `world-sets.js`: the world's id, five labels and the set's colours.
2. Add `worlds/<world>.js` with the five looks and list it in `worlds/index.js`. `worlds/kit.js` has the helpers.

`node scripts/unlocks-test.js` checks that both halves are there.

## Conventions

- Y is up, the cart faces +Z, 1 unit is 1 metre.
- The origin is at ground level, midway between the axles.
- Wheels sit at x = ±0.54, z = ±0.73, with radius 0.23.

## Quick start

```js
import { loadCartAssets, buildCart, updateCart, disposeCart, createBoostTrail } from './cart/index.js';

await loadCartAssets();                 // optional, avoids pop-in

const cart = buildCart(player.cartConfig); // THREE.Group, returned at once
scene.add(cart);

const trail = createBoostTrail(player.cartConfig);
scene.add(trail.object3D);              // the scene, not the cart

function frame(dt) {
  cart.position.copy(body.position);
  cart.quaternion.copy(body.quaternion);
  updateCart(cart, { dt, speed, steer }); // m/s, radians at the front wheels
  trail.update(dt, cart, { active: boosting, velocity });
}

// when the player leaves
scene.remove(cart);
disposeCart(cart);
trail.dispose();
```

`buildCart` never blocks. If the model has not loaded yet the group is empty until it arrives; `cart.userData.cart.ready` is a promise for that moment.

## The config

A flat JSON object of about 350 bytes. Send it over the network as is.

| Key | Values |
| --- | --- |
| `body` | (these and `rims`, `roof`, `accessory`, `trail` also take a world id, see World sets) `stock`, `sport`, `offroad`, `hotrod`, `cruiser`, `sleigh` |
| `driver` | `none` or any id in `CART_OPTIONS.driver` (52 characters, e.g. `cow`, `pirate`, `witch`, `pug`) |
| `paint`, `accent` | `#rrggbb` (`paint` is the player's primary colour) |
| `finish` | `gloss`, `matte`, `metallic`, `pearl`, `chrome`, `neon` |
| `decal`, `decalColor`, `number` | `none`, `stripe`, `flames`, `checker`, `stars`, `bolt`, `argyle`, `number`; number is 0 to 99 |
| `rims`, `rimColor` | `stock`, `five`, `turbine`, `star`, `dish`, `wire` |
| `tires` | `standard`, `offroad`, `slick`, `whitewall`, `balloon` |
| `roof`, `roofColor` | `none`, `canopy`, `surrey`, `rollcage`, `safari`, `umbrella` |
| `accessory` | `none`, `golfbag`, `flag`, `cooler`, `wing`, `reindeer` |
| `underglow`, `glowColor` | `off`, `on` |
| `trail`, `trailColor` | `none`, `flame`, `plasma`, `rainbow`, `bubbles`, `confetti`, `snow`, `smoke`, `stars` |
| `horn` | `beep`, `aooga`, `clown`, `truck`, `duck`, `cucaracha`, `sleigh`, `laser` |

`CART_OPTIONS` holds the same lists with display labels.

Always pass configs from other players through `sanitizeCartConfig(untrusted)`. It returns a complete valid config whatever it is given. `src/cart/config.js` imports only plain data, so the Node server can use it too.

## Cart API (`src/cart/index.js`)

| Export | What it does |
| --- | --- |
| `loadCartAssets({ url? })` | Loads and prepares the model once. Returns a promise. |
| `loadDriverAssets(ids?)` | Preloads the given driver models (every one if omitted). Returns a promise. |
| `buildCart(config)` | Returns a `THREE.Group`. `userData.cart` has `config`, `ready`, `loaded`, `wheels` (fl, fr, rl, rr), `exhausts` and `body`. |
| `setCartConfig(cart, config)` | Restyles an existing cart in place. |
| `updateCart(cart, { dt, speed, steer, lean, pitch, wheelSpin })` | Rolls and steers the wheels, turns the steering wheel, leans the body. Visual only. |
| `disposeCart(cart)` | Frees materials and releases shared geometry. |
| `createBoostTrail(config)` | Returns `{ object3D, update(dt, cart, { active, velocity, intensity }), clear(), dispose() }`. Particles live in world space. |
| `playHorn(idOrConfig, audioContext?, destination?, volume?)` | Small WebAudio fallback. Returns the duration in seconds. |
| `DEFAULT_CART_CONFIG`, `CART_OPTIONS`, `CART_DIMENSIONS`, `PAINT_SWATCHES` | Data. |
| `sanitizeCartConfig`, `randomCartConfig(random?, allowed?)`, `seededRandom(seed)`, `cartConfigsEqual` | Config helpers. |
| `setOutlineThickness(metres)` | Ink line width for all carts (default 0.016). |

Carts use `MeshToonMaterial`, so they are lit by whatever lights are in the scene. Paint highlights follow the first directional light. Meshes have `castShadow` set.

Some kits change wheel size for looks (off-road, hot rod). The body is lifted to match, so one collider still fits every cart.

## Customizer API (`src/customizer/index.js`)

```js
import { createCustomizer, loadCartConfig } from './customizer/index.js';

const garage = createCustomizer({
  onDone(config) { player.cartConfig = config; showMenu(); },
  onChange(config) {},                           // optional, every edit
  playHorn: (id) => audio.playHorn(id),          // optional, defaults to the built-in synth
  onSound: (name) => audio.play(name),           // optional: 'click', 'confirm', 'back'
});
garage.open();

const saved = loadCartConfig();                  // valid config, default if nothing saved
```

- Choices are saved to `localStorage` under `gcg.cart.v1` on every change.
- Returns `{ element, open(config?), close(), isOpen, getConfig(), setConfig(config), showTab(id), dispose() }`.
- Mouse or touch: drag the cart to spin it, scroll to zoom.
- Keyboard: arrows move, Enter selects, Q and E change tab, H honks, B boosts, R randomises, Esc is Done.
- Gamepad: d-pad or left stick moves, A selects, bumpers change tab, X honks, Y randomises, right trigger boosts, B or Start is Done.
