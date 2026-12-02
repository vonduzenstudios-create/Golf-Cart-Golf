// Measures how long a ball takes to settle after a ram, and how far it went.
import { initPhysics, Game } from '../shared/sim.js';
import { COURSES } from '../shared/courses/index.js';
await initPhysics();
const input = (o = {}) => ({ throttle: 0, steer: 0, pitch: 0, roll: 0, jump: false, boost: false, brake: false, reset: false, ...o });
export function run(course, boost, th = 1) {
  const g = new Game(course, { mode: 'solo' });
  const p = g.addPlayer('a', 1);
  let hitAt = null, hitV = 0, slowAt = null, end = null, kind = null;
  const s0 = p.ball.body.translation(); const start = { x: s0.x, z: s0.z };
  for (let i = 0; i < 60 * 60 && end === null; i++) {
    g.setInput('a', input({ throttle: hitAt === null ? th : 0, boost: boost && hitAt === null }));
    g.step();
    if (hitAt !== null && slowAt === null) { const v = p.ball.body.linvel(); if (p.ball.grounded && Math.hypot(v.x, v.y, v.z) < 4) slowAt = i; }
    for (const e of g.events) { if (e.t === 'hit') { hitAt = i; hitV = e.v; } if (e.t === 'rest' || e.t === 'oob' || e.t === 'holed') { end = i; kind = e.t; } }
    g.events.length = 0;
  }
  let ready = end;
  for (let i = end; i < end + 600 && g.rules.turnPhase !== 'aim'; i++) { g.step(); ready = i; }
  const b = p.ball.body.translation();
  const r = { hitV, total: (end - hitAt) / 60, tail: slowAt === null ? 0 : (end - slowAt) / 60, ready: (ready - hitAt) / 60, dist: Math.hypot(b.x - start.x, b.z - start.z), kind };
  g.free();
  return r;
}
let sumT = 0, sumTail = 0, n = 0, worst = 0;
for (const c of COURSES) for (const [boost, th] of [[true, 1], [false, 1], [false, 0.35]]) {
  const r = run(c, boost, th);
  if (r.kind === 'rest') { sumT += r.total; sumTail += r.tail; n++; worst = Math.max(worst, r.tail); }
  console.log(`${c.id.padEnd(8)} ${boost ? 'boost' : th < 1 ? 'tap  ' : 'drive'} v=${r.hitV.toFixed(1).padStart(5)} dist=${r.dist.toFixed(1).padStart(6)}m flight+roll=${r.total.toFixed(2)}s tail(<4m/s)=${r.tail.toFixed(2)}s hit->next shot=${r.ready.toFixed(2)}s ${r.kind}`);
}
console.log(`mean total ${(sumT / n).toFixed(2)}s, mean tail ${(sumTail / n).toFixed(2)}s, worst tail ${worst.toFixed(2)}s over ${n} shots`);
