# Golf Cart Golf

Rocket League-style golf in the browser. Drive a golf cart into a giant golf ball and get it in the hole. Three courses: **Hickory Hollow**, a nine-hole par-36 parkland course laid out like a real front nine, **Mini Golf**, themed putt-putt holes with moving obstacles (windmill, pirate cove, carnival, pinball machine, skate park, water park and more), and **Fun Park**, the original three holes (Classic Green, Sky Islands, Christmas Land). Solo play, and online multiplayer for 2 to 4 players; the host picks the course in the lobby.

- **Classic:** take turns. Every ram is a stroke, the farthest ball plays next once the last one has stopped, and the fewest strokes wins.
- **Together:** classic stroke play, but everyone plays their own ball at the same time. Carts and balls pass straight through each other, each player has their own shot clock, and the hole ends once everyone has holed out.
- **Chaos:** everyone drives at once, carts and balls all collide, and the first ball in the hole wins the hole.

Built with Three.js, Vite, Rapier physics and a Node WebSocket server. Courses, themed props, effects and UI are generated in code. The golf ball model (`public/models/golf-ball.glb`) is a CC0 asset by Innerscene. Trees, rocks and plants (`public/models/nature.glb`) come from the CC0 [Ultimate Nature Pack](https://quaternius.com) by Quaternius; `node scripts/build-nature.mjs <FBX folder>` rebuilds that file and the collider table in `shared/nature-data.js` from the pack's FBX files, and its `KINDS` table is where to add more models.

## Weather

Every hole has weather, and it changes how both the carts and the balls behave. The physics run on the server, so everyone in a room gets the same conditions.

| Weather | Carts | Balls |
| --- | --- | --- |
| Rain | Less grip, longer braking | Skid and run on further after landing, softer bounce |
| Snow | Slide, pull away slower, lower top speed | Plug on landing and stop short |
| Wind | Tailwind adds top speed, headwind takes it away, pushed about in the air | Carried sideways in flight and nudged while rolling. The HUD arrow shows where it is blowing |
| Fog | A little less grip | Shorter flight in the heavy air, slower roll on the dew. You can only see about 80 m |
| Water (any weather) | Sink and drive along the lake bed at half speed with floaty jumps | Float. No penalty stroke: ram it back out and it pops into the air |

Defaults are rain on Classic Green, wind on Sky Islands and snow in Christmas Land. The host of a room (or you, in solo play) can keep the course default, pick one kind for the whole round, or have it rolled at random on every hole. The tuning lives in `shared/weather.js`, the visuals in `src/game/weather.js` and the sounds in `src/audio/weather.js`.

## Run it locally

You need Node 18 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5173. That starts the game server on port 3000 and the Vite dev server on 5173. To try multiplayer on one machine, open the page in two windows, create a room in one and join with its code in the other.

To run the production build the way a host does:

```bash
npm run build
npm start        # serves the game and the WebSocket on http://localhost:3000
```

`npm test` runs every headless check in `scripts/*-test.js` (physics, rules, weather and each hole); name some to run only those, such as `npm test worlds course`. `node scripts/net-test.js` plays two simulated clients against a running server.

## Controls

| Action | Keyboard and mouse | Gamepad |
| --- | --- | --- |
| Drive, reverse | W, S (or arrows) | Right trigger, left trigger |
| Steer | A, D | Left stick |
| Boost | Shift or left click | B or RB |
| Jump, double jump, flip | Space or right click (again in the air, with a direction to flip) | A |
| Drift, air roll | C (hold with A/D in the air), or Q/E | X or LB |
| Ball cam: switch the camera between your ball and your cart, also while the ball is flying | V | Y |
| Line up your shot: near your ball, swings the cart round behind it, facing the aim arrows (needs room behind the ball) | G, or click the button | D-pad left |
| Reset cart | R | D-pad down |
| Horn | H | D-pad up |
| Scorecard | Tab | Back |
| Pause | Esc | Start |

## Deploying

### Option A: everything on Render (simplest)

One free web service serves the game page and the multiplayer server from the same URL.

1. On [dashboard.render.com](https://dashboard.render.com) choose **New**, then **Web Service**, and pick this repository.
2. Branch `main`, runtime **Node**.
3. Build command `npm install && npm run build`, start command `npm start`.
4. Instance type **Free**, health check path `/healthz`.
5. Create it. The game is at the `https://<name>.onrender.com` address Render shows.

`render.yaml` describes the same service if you prefer **New > Blueprint**.

Free services sleep after about 15 minutes without traffic, so the first visit can take up to a minute. Rooms live in memory, so a restart ends games in progress.

### Option B: client on GitHub Pages, server on Render

GitHub Pages can only host the static client, so online play still needs the Render service from option A.

1. Deploy the server on Render as above.
2. In the GitHub repository, open **Settings > Pages** and set **Source** to **GitHub Actions**.
3. Open **Settings > Secrets and variables > Actions > Variables** and add a repository variable `VITE_SERVER_URL` with your Render address, for example `wss://golf-cart-golf.onrender.com/ws`.
4. Push to `main` (or run the **Deploy to GitHub Pages** workflow by hand). The game appears at `https://<user>.github.io/Golf-Cart-Golf/`.

Solo play works on Pages without a server. You can also point any build at a server for one visit with `?server=wss://host/ws`.

## How it is put together

- `shared/` runs on both sides: `sim.js` (cart and ball physics, rules for both modes, snapshots), `match.js` (hole sequence and scorecard), `courses/` (every hole as code; `links.js` builds realistic parkland holes from a yardage-book style description and `hollow.js` lays out the nine Hickory Hollow holes), `terrain.js` (the grid mesh used for physics and drawing).
- `server/index.js` runs rooms with an authoritative simulation at 60 Hz and sends snapshots at 30 Hz.
- `src/` is the client: `game/` (rendering, camera, effects, input, sessions), `ui/` (menus and HUD). Online clients predict their own cart and roll back to each server snapshot.
- `src/cart/`, `src/customizer/` and `src/audio/` are optional modules. The game loads them when they are present and falls back to a simple cart and silence when they are not.
