// Starts nothing itself: connects two clients to a running server and plays a few seconds of each mode.
import WebSocket from 'ws';
const url = process.argv[2] || 'ws://localhost:3000/ws';
const open = () => new Promise((res, rej) => { const ws = new WebSocket(url); ws.msgs = []; ws.on('message', (d) => ws.msgs.push(JSON.parse(d))); ws.on('open', () => res(ws)); ws.on('error', rej); });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (ws, f, ms = 4000) => { const t = Date.now(); for (;;) { const m = ws.msgs.find(f); if (m) return m; if (Date.now() - t > ms) throw new Error('timeout'); await wait(20); } };
let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };
for (const mode of ['classic', 'chaos']) {
  console.log(mode);
  const a = await open(), b = await open();
  a.send(JSON.stringify({ t: 'create', name: 'Ann', cart: {}, mode }));
  const room = await until(a, (m) => m.t === 'room');
  const ya = (await until(a, (m) => m.t === 'you')).id;
  b.send(JSON.stringify({ t: 'join', code: room.code, name: 'Bob <b>', cart: {} }));
  const yb = (await until(b, (m) => m.t === 'you')).id;
  await until(a, (m) => m.t === 'room' && m.players.length === 2);
  check(true, `room ${room.code} has two players`);
  a.send(JSON.stringify({ t: 'start' }));
  await until(b, (m) => m.t === 'hole');
  let seq = 0;
  const iv = setInterval(() => { seq++; for (const ws of [a, b]) ws.send(JSON.stringify({ t: 'in', s: seq, i: [1, 0, 1, 0, 2] })); }, 1000 / 60);
  await wait(7000);
  clearInterval(iv);
  const snaps = b.msgs.filter((m) => m.t === 's');
  const lastS = snaps[snaps.length - 1];
  check(snaps.length > 150, `snapshots flowing (${snaps.length} in 7 s, ${Math.round(JSON.stringify(lastS).length)} bytes each)`);
  check(lastS.a > seq - 30, `inputs acknowledged (ack ${lastS.a} of ${seq})`);
  const evs = a.msgs.filter((m) => m.t === 'ev').flatMap((m) => m.e);
  check(evs.some((e) => e.t === 'hit'), `hit events: ${evs.filter((e) => e.t === 'hit').length}, strokes ${JSON.stringify(lastS.s.r.st)}`);
  if (mode === 'classic') check(evs.some((e) => e.t === 'turn' && e.id === ya), 'turn order started with the host');
  else check(lastS.s.c.length === 2 && lastS.s.r.ph === 'play', 'both carts live in chaos');
  void yb;
  a.close(); b.close();
  await wait(200);
}
console.log(failed ? `${failed} check(s) failed` : 'All checks passed');
process.exit(failed ? 1 : 0);
