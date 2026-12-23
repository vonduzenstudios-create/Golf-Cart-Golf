// Weather: what each kind does to carts and balls. This file is pure maths shared by the server and
// the browser, so the authoritative simulation and the predicting clients always agree. Nothing here
// keeps state: wind gusts are a function of the game tick, and water is read from the course.
import { GRAVITY, DT, BALL } from './constants.js';

/**
 * cart.grip / accel / speed / brake multiply the cart's tuning.
 * ball.drag multiplies rolling drag, ball.air is extra drag in flight (1/s),
 * ball.friction and ball.bounce replace the ball collider's friction and restitution.
 * wind is the [min, max] base wind speed in m/s; fog is the view distance in metres (0 = unchanged).
 */
export const WEATHER = {
  clear: {
    name: 'Clear', blurb: 'Calm and dry. The course plays as designed.',
    wind: [0, 0], fog: 0,
    cart: { grip: 1, accel: 1, speed: 1, brake: 1 },
    ball: { drag: 1, air: 0, friction: 0.7, bounce: 0.55 },
  },
  rain: {
    name: 'Rain', blurb: 'Wet turf: carts slide wide and brake late, balls skid and run on.',
    wind: [3, 6], fog: 0,
    cart: { grip: 0.58, accel: 1, speed: 1, brake: 0.62 },
    ball: { drag: 0.55, air: 0.03, friction: 0.28, bounce: 0.42 },
  },
  snow: {
    name: 'Snow', blurb: 'Carts slip and pull away slowly, balls plug and stop short.',
    wind: [2, 4], fog: 0,
    cart: { grip: 0.62, accel: 0.8, speed: 0.92, brake: 0.72 },
    ball: { drag: 1.75, air: 0.02, friction: 0.85, bounce: 0.28 },
  },
  wind: {
    name: 'Wind', blurb: 'Gusts carry balls in the air and shove carts about. Watch the arrow.',
    wind: [8, 12], fog: 0,
    cart: { grip: 1, accel: 1, speed: 1, brake: 1 },
    ball: { drag: 1, air: 0, friction: 0.7, bounce: 0.55 },
  },
  fog: {
    name: 'Fog', blurb: 'You can only see a short way. Heavy air shortens shots and dew slows the roll.',
    wind: [0, 0], fog: 78,
    cart: { grip: 0.88, accel: 1, speed: 1, brake: 0.9 },
    ball: { drag: 1.3, air: 0.09, friction: 0.7, bounce: 0.5 },
  },
};
export const WEATHER_IDS = Object.keys(WEATHER);
/** What a host can pick: the hole's own weather, a surprise on every hole, or one kind for the round. */
export const WEATHER_CHOICES = ['auto', 'random', ...WEATHER_IDS];
export const CHOICE_NAMES = { auto: 'Course default', random: 'Random each hole', snow: 'Snow (snowy holes only)' };
export const choiceName = (c) => CHOICE_NAMES[c] || (WEATHER[c] && WEATHER[c].name) || 'Course default';
export const cleanChoice = (c) => (WEATHER_CHOICES.includes(c) ? c : 'auto');

/** Each hole's own weather. Kept here (not in the course files) so the layouts stay untouched. */
export const COURSE_WEATHER = {
  green: 'rain', sky: 'wind', christmas: 'snow',
  // Hickory Hollow: mostly fair, a breeze on the exposed holes.
  hh1: 'clear', hh2: 'clear', hh3: 'wind', hh4: 'clear', hh5: 'wind', hh6: 'clear', hh7: 'wind', hh8: 'clear', hh9: 'clear',
  // Mini golf.
  pirate: 'wind', neon: 'clear',
  haunted: 'clear', // its mist is part of the theme's look, not the heavy-air fog weather
  windmill: 'clear', // Windmill Wharf (mini golf)
  kitchen: 'clear', backyard: 'clear', bedroom: 'clear', bathroom: 'clear', // toy-scale household holes
};

/** Snow only falls on holes that are already snowy. On grass it turned the whole course a flat white. */
export const SNOW_COURSES = new Set(['christmas']);
/** Holes with no open sky, such as a cave, a lab, the sea bed, the Moon or a pinball machine: no rain, snow or wind, whatever the host picks. */
export const SHELTERED_COURSES = new Set(['reef', 'crystal', 'pinball', 'lab', 'moonbase']);
export const allowsWeather = (id, courseId) => (id !== 'snow' || SNOW_COURSES.has(courseId)) && (!SHELTERED_COURSES.has(courseId) || id === 'clear' || id === 'fog');

// Water. Lakes are no longer out of bounds: carts sink and drive along the bed, the giant hollow balls float.
export const WATER = {
  cartBuoy: 0.55, cartDrag: 1.7, cartSpeed: 0.5, cartGrip: 0.75, cartAccel: 0.7,
  ballBuoy: 1.6, ballDrag: 1.5, bedDrag: 0.7, popLoft: 0.6, popSpeed: 27, // above 1 the ball floats: it settles with 1 / ballBuoy of itself under water
};
// How hard the wind pushes (acceleration per m/s of wind).
const WIND_BALL_AIR = 0.28, WIND_BALL_GROUND = 0.1, WIND_CART_AIR = 0.12, WIND_CART_SIDE = 0.3, WIND_CART_SPEED = 0.012;

/** Turns a host choice into the weather for one hole: { id, a: wind heading (radians), s: wind speed (m/s) }. */
export function resolveWeather(choice, courseId, rnd = Math.random) {
  let id = cleanChoice(choice);
  if (id === 'auto') id = COURSE_WEATHER[courseId] || 'clear';
  else if (id === 'random') {
    const pool = WEATHER_IDS.filter((w) => allowsWeather(w, courseId));
    id = pool[Math.floor(rnd() * pool.length) % pool.length];
  }
  // A kind the hole cannot have (snow on grass) falls back to the hole's own weather, or a clear day.
  if (!allowsWeather(id, courseId)) id = COURSE_WEATHER[courseId] || 'clear';
  if (!allowsWeather(id, courseId)) id = 'clear';
  const [lo, hi] = WEATHER[id].wind;
  return { id, a: Math.round(rnd() * Math.PI * 2 * 100) / 100, s: Math.round((lo + rnd() * (hi - lo)) * 10) / 10 };
}

/** Validates a spec (it arrives over the network on clients) and attaches the tuning. */
export function makeWeather(spec) {
  const id = spec && WEATHER[spec.id] ? spec.id : 'clear';
  const a = spec && Number.isFinite(spec.a) ? spec.a : 0;
  const s = spec && Number.isFinite(spec.s) ? Math.max(0, Math.min(20, spec.s)) : 0;
  return { id, a, s, ...WEATHER[id], dx: Math.sin(a), dz: Math.cos(a) };
}

/** Wind right now, in m/s. Gusts swell and fade with the tick, so every copy of the game sees the same wind. */
export function windAt(wx, tick, out = { x: 0, z: 0, s: 0 }) {
  if (!wx.s) { out.x = 0; out.z = 0; out.s = 0; return out; }
  const g = 1 + 0.28 * Math.sin(tick * 0.013) * Math.sin(tick * 0.0041 + 1.7) + 0.08 * Math.sin(tick * 0.05);
  out.s = wx.s * g; out.x = wx.dx * out.s; out.z = wx.dz * out.s;
  return out;
}

/** How much of a body is under water, 0..1. `bottom` is its lowest point, `height` how tall it is. */
export function submersion(course, x, z, bottom, height) {
  const level = waterLevel(course, x, z);
  if (level === null || bottom >= level) return 0;
  return Math.min(1, (level - bottom) / height);
}
/** Height of the water surface at (x, z), or null where there is none. Courses with several lakes at
 *  different heights provide waterAt(); older ones have one waterY and an inWater() outline test. */
export function waterLevel(course, x, z) {
  if (course.waterAt) return course.waterAt(x, z);
  if (course.waterY === null || course.waterY === undefined || !course.inWater(x, z)) return null;
  return course.waterY;
}
export const cartSub = (course, p) => submersion(course, p.x, p.z, p.y - 0.55, 1.5);
export const ballSub = (course, p) => submersion(course, p.x, p.z, p.y - BALL.radius, BALL.radius * 2);

const lerp = (a, b, t) => a + (b - a) * t;

/** Everything the cart step needs to know about its surroundings this tick. */
export function cartEnv(wx, course, p, surf, wind) {
  const sub = cartSub(course, p);
  const c = wx.cart;
  return {
    sub,
    grip: surf.grip * c.grip * lerp(1, WATER.cartGrip, sub),
    speed: surf.speed * c.speed * lerp(1, WATER.cartSpeed, sub),
    accel: c.accel * lerp(1, WATER.cartAccel, sub),
    brake: c.brake,
    wind,
  };
}

/** Wind on a driving cart: a tailwind adds a little top speed, a headwind takes it away. */
export const windSpeedScale = (wind, f) => 1 + Math.max(-0.2, Math.min(0.2, (wind.x * f.x + wind.z * f.z) * WIND_CART_SPEED));
/** Sideways shove on the wheels this tick (m/s). Grip eats most of it unless the cart is sliding. */
export const windSideKick = (wind, r) => (wind.x * r.x + wind.z * r.z) * WIND_CART_SIDE * DT;

/** Wind in the air, then water: buoyancy and drag. Mutates and returns the velocity. */
export function cartFluid(env, v, grounded) {
  if (!grounded && env.wind.s) { v.x += env.wind.x * WIND_CART_AIR * DT; v.z += env.wind.z * WIND_CART_AIR * DT; }
  if (env.sub > 0) {
    v.y -= GRAVITY * WATER.cartBuoy * env.sub * DT;
    const k = 1 / (1 + WATER.cartDrag * env.sub * DT);
    v.x *= k; v.y *= k; v.z *= k;
  }
  return v;
}

/**
 * Weather and water on a ball for one tick. `surfDrag` is the rolling drag of the ground under it.
 * Returns the scale to apply to its spin, and mutates v.
 */
export function ballFluid(wx, course, p, v, grounded, surfDrag, wind) {
  const sub = ballSub(course, p);
  let spin = 1;
  if (grounded) {
    // Under water the bed is firm silt whatever the bank is made of, so a sunk ball can still be played out.
    const drag = (sub > 0.25 ? WATER.bedDrag : surfDrag) * wx.ball.drag;
    const k = 1 / (1 + drag * DT);
    v.x *= k; v.z *= k; spin = k;
    if (wind.s) {
      // A rolling ball drifts with the wind; a ball that has nearly stopped is left alone so it can come to rest.
      const sp = Math.hypot(v.x, v.z);
      const t = Math.max(0, Math.min(1, (sp - 1.5) / 3.5));
      v.x += wind.x * WIND_BALL_GROUND * t * DT; v.z += wind.z * WIND_BALL_GROUND * t * DT;
    }
  } else {
    if (wx.ball.air) { const k = 1 / (1 + wx.ball.air * DT); v.x *= k; v.y *= k; v.z *= k; }
    if (wind.s) { const e = 1 - sub; v.x += wind.x * WIND_BALL_AIR * e * DT; v.z += wind.z * WIND_BALL_AIR * e * DT; }
  }
  if (sub > 0) {
    v.y -= GRAVITY * WATER.ballBuoy * sub * DT;
    const k = 1 / (1 + WATER.ballDrag * sub * DT);
    v.x *= k; v.y *= k; v.z *= k; spin *= k;
  }
  return { sub, spin };
}
