// Shared tuning constants. Used by the browser client and the Node server.
export const TICK_RATE = 60;
export const DT = 1 / TICK_RATE;
export const SNAPSHOT_EVERY = 2; // server sends a snapshot every N ticks (30 Hz)
export const GRAVITY = -26;

// Cart. Matches CART_DIMENSIONS of the cart models: ~2.4 long, 1.25 wide. Forward is +Z, up is +Y.
export const CART = {
  half: { x: 0.62, y: 0.38, z: 1.2 },
  rideHeight: 0.68, // body centre above the ground at rest
  mass: 100,
  wheels: [
    [0.5, 0.78], [-0.5, 0.78], [0.5, -0.78], [-0.5, -0.78],
  ],
  suspLen: 0.95,
  suspK: 2500,
  suspC: 300,
  maxSpeed: 24,
  maxReverse: 11,
  boostSpeed: 38,
  accel: 22,
  boostAccel: 28,
  brake: 42,
  coast: 6,
  grip: 0.22,
  driftGrip: 0.035,
  turnLow: 2.9,
  turnHigh: 1.55,
  jumpV: 10.5,
  doubleJumpV: 8,
  dodgeV: 8.5,
  flipTime: 0.6,
  airAccel: 13,
  airDamp: 2.6,
  boostDrain: 32, // per second out of 100
  boostRegen: 14,
};

export const BALL = {
  radius: 1.8,
  mass: 14,
  maxSpeed: 64,
  cupRadius: 2.5,
  cupMaxSpeed: 20,
  // Settling. Surface drag is proportional to speed, so on its own a slow ball creeps for seconds. Below
  // settleSpeed a rolling ball also gets a flat braking force that grows to settleDecel (m/s^2) as it slows,
  // which stops it promptly and holds it on gentle slopes. Fast balls are untouched, so shots carry as before.
  settleSpeed: 6,
  settleDecel: 8,
  restSpeed: 1.1, // slower than this on the ground counts towards being at rest
  restTime: 0.3, // seconds below restSpeed before the ball is stopped and can be played again
  dawdleSpeed: 3, // a ball that stays under this for dawdleTime is called at rest even if it never quite stops
  dawdleTime: 2,
};

export const RULES = {
  countdown: 3,
  shotClock: 75, // includes the drive to the ball
  flightTimeout: 14,
  maxStrokes: 15, // picked up after this many; the long mini golf holes are par 5 to 7
  betweenTurns: 0.9,
  soloBetweenShots: 0.35, // solo play: the pause between the ball stopping and it being live again
  chaosTimeLimit: 300,
  holeEndDelay: 6,
  maxPlayers: 4,
};

// Surface types painted on the terrain grid.
export const SURF = { ROUGH: 0, FAIRWAY: 1, GREEN: 2, SAND: 3, TEE: 4, ICE: 5, SNOW: 6, PATH: 7, BRIDGE: 8, ROCK: 9, DEEPSNOW: 10, MILK: 20, SYRUP: 21, MAT: 22 };
// ballDrag: extra linear drag (1/s) on a rolling ball. grip / speed: multipliers for carts.
export const SURF_INFO = {
  [SURF.ROUGH]: { ballDrag: 1.5, grip: 0.9, speed: 0.85 },
  [SURF.FAIRWAY]: { ballDrag: 0.55, grip: 1, speed: 1 },
  [SURF.GREEN]: { ballDrag: 0.4, grip: 1, speed: 1 },
  [SURF.SAND]: { ballDrag: 4.5, grip: 0.7, speed: 0.6 },
  [SURF.TEE]: { ballDrag: 0.55, grip: 1, speed: 1 },
  [SURF.ICE]: { ballDrag: 0.08, grip: 0.16, speed: 1 },
  [SURF.SNOW]: { ballDrag: 0.7, grip: 0.8, speed: 1 },
  [SURF.PATH]: { ballDrag: 0.5, grip: 1, speed: 1 },
  [SURF.BRIDGE]: { ballDrag: 0.6, grip: 1, speed: 1 },
  [SURF.ROCK]: { ballDrag: 0.8, grip: 1, speed: 0.9 },
  // Putting mat: a fast indoor carpet, for long mini golf lanes.
  [SURF.MAT]: { ballDrag: 0.34, grip: 1, speed: 1 },
  // Kitchen spills: milk drags a little and is slippery, syrup all but glues a ball down.
  [SURF.MILK]: { ballDrag: 1.9, grip: 0.45, speed: 0.85 },
  [SURF.SYRUP]: { ballDrag: 6, grip: 0.9, speed: 0.4 },
  [SURF.DEEPSNOW]: { ballDrag: 2.2, grip: 0.7, speed: 0.8 },
};

export const PLAYER_COLORS = ['#ff5a4f', '#3fa7ff', '#ffd23f', '#7be36b'];

// Input bit flags.
export const IN = { JUMP: 1, BOOST: 2, BRAKE: 4, HORN: 8, RESET: 16, LINEUP: 32 };
