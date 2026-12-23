// Round posts and kickers (courses with `posts`). A post is an upright cylinder `{ x, y, z, r, h }` standing on y; with
// `x2, z2` as well it is a straight wall between the two points, r thick either side. Give one a `kick` speed and it
// throws any ball that runs into it straight back off its face, like a pinball bumper or slingshot.
import { DT, BALL } from './constants.js';
import { qYaw, segDist } from './math.js';

export function postCollider(RAPIER, p) {
  const hh = p.h / 2;
  if (p.x2 === undefined) return RAPIER.ColliderDesc.cylinder(hh, p.r).setTranslation(p.x, p.y + hh, p.z);
  const dx = p.x2 - p.x, dz = p.z2 - p.z;
  return RAPIER.ColliderDesc.cuboid(p.r, hh, Math.hypot(dx, dz) / 2).setTranslation(p.x + dx / 2, p.y + hh, p.z + dz / 2).setRotation(qYaw(Math.atan2(dx, dz)));
}

/** Called once per tick after the balls have their velocities and before the physics step. */
export function stepKickers(game) {
  for (const pl of game.players.values()) {
    const b = pl.ball;
    if (b.holed || b.locked) continue;
    const p = b.body.translation(), v = b.body.linvel();
    game.course.posts.forEach((k, i) => {
      if (!k.kick || p.y - BALL.radius > k.y + k.h || p.y + BALL.radius < k.y) return;
      let nx = k.x, nz = k.z;
      if (k.x2 !== undefined) {
        const { t } = segDist(p.x, p.z, k.x, k.z, k.x2, k.z2);
        nx += (k.x2 - k.x) * t; nz += (k.z2 - k.z) * t;
      }
      const dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz);
      if (d < 1e-3) return;
      const ux = dx / d, uz = dz / d, vn = v.x * ux + v.z * uz;
      // Only a ball that is really coming in: one leaning on the post is left to settle.
      if (vn > -1.5 || d > k.r + BALL.radius + 0.05 - vn * DT) return;
      const out = Math.max(k.kick, -vn * 0.8);
      b.body.setLinvel({ x: v.x + ux * (out - vn), y: Math.max(0, Math.min(v.y, 2)), z: v.z + uz * (out - vn) }, true);
      const w = b.body.angvel();
      b.body.setAngvel({ x: (uz * out) / BALL.radius, y: w.y, z: (-ux * out) / BALL.radius }, true);
      const r = (n) => Math.round(n * 10) / 10;
      game.events.push({ t: 'bump', id: pl.id, i, p: [r(nx + ux * k.r), r(p.y), r(nz + uz * k.r)] });
    });
  }
}
