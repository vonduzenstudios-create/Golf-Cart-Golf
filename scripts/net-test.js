// Starts nothing itself: connects two clients to a running server and plays a few seconds of each mode.
import WebSocket from 'ws';
import { WORLDS } from '../shared/worlds/index.js';
const url = process.argv[2] || 'ws://localhost:3000/ws';
const open = () => new Promise((res, rej) => { const ws = new WebSocket(url); ws.msgs = []; ws.on('message', (d) => ws.msgs.push(JSON.parse(d))); ws.on('open', () => res(ws)); ws.on('error', rej); });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (ws, f, ms = 4000) => { const t = Date.now(); for (;;) { const m = ws.msgs.find(f); if (m) return m; if (Date.now() - t > ms) throw new Error('timeout'); await wait(20); } };
let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };
for (const mode of ['classic', 'together', 'chaos']) {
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
  else if (mode === 'together') check(evs.filter((e) => e.t === 'turn').length >= 2 && lastS.s.r.st[ya] >= 1 && lastS.s.r.st[yb] >= 1, `both players shoot at once (strokes ${JSON.stringify(lastS.s.r.st)})`);
  else check(lastS.s.c.length === 2 && lastS.s.r.ph === 'play', 'both carts live in chaos');
  void yb;
  a.close(); b.close();
  await wait(200);
}
{
  console.log('lobby browser');
  const w = await open(), a = await open(), b = await open();
  const latest = () => w.msgs.filter((m) => m.t === 'rooms').pop();
  const listed = async (f, ms = 2000) => { const t = Date.now(); for (;;) { const l = latest(); if (l && f(l.rooms)) return true; if (Date.now() - t > ms) return false; await wait(20); } };
  w.send(JSON.stringify({ t: 'rooms' }));
  await until(w, (m) => m.t === 'rooms');
  a.send(JSON.stringify({ t: 'create', name: 'Ann', cart: {}, mode: 'chaos' }));
  const code = (await until(a, (m) => m.t === 'room')).code;
  const has = (rs) => rs.find((r) => r.code === code);
  check(await listed((rs) => { const r = has(rs); return r && r.host === 'Ann' && r.mode === 'chaos' && r.n === 1 && r.max === 4; }), 'new room is pushed to the browser with host, mode and player count');
  a.send(JSON.stringify({ t: 'private', on: true }));
  check(await listed((rs) => !has(rs)), 'private room is hidden');
  b.send(JSON.stringify({ t: 'join', code, name: 'Bob', cart: {} }));
  await until(b, (m) => m.t === 'room');
  check(true, 'private room can still be joined by code');
  a.send(JSON.stringify({ t: 'private', on: false }));
  check(await listed((rs) => has(rs) && has(rs).n === 2), 'public again, showing 2 players');
  a.send(JSON.stringify({ t: 'start' }));
  check(await listed((rs) => !has(rs)), 'room is hidden once the game starts');
  a.close(); b.close(); w.close();
  await wait(200);
}
{
  console.log('weather');
  const a = await open(), b = await open();
  a.send(JSON.stringify({ t: 'create', name: 'Ann', cart: {}, private: true }));
  const room = await until(a, (m) => m.t === 'room');
  check(room.weather === 'auto', 'rooms start on the course default weather');
  b.send(JSON.stringify({ t: 'join', code: room.code, name: 'Bob', cart: {} }));
  await until(b, (m) => m.t === 'room' && m.players.length === 2);
  b.send(JSON.stringify({ t: 'weather', weather: 'rain' }));
  a.send(JSON.stringify({ t: 'weather', weather: 'tornado' }));
  a.send(JSON.stringify({ t: 'weather', weather: 'fog' }));
  await until(b, (m) => m.t === 'room' && m.weather === 'fog');
  check(!b.msgs.some((m) => m.t === 'room' && (m.weather === 'rain' || m.weather === 'tornado')), 'only the host can change the weather, and only to a real kind');
  a.send(JSON.stringify({ t: 'start' }));
  const hole = await until(b, (m) => m.t === 'hole');
  check(hole.wx && hole.wx.id === 'fog', `every client is told the weather for the hole (${JSON.stringify(hole.wx)})`);
  a.close(); b.close();
  await wait(200);
}
{
  console.log('worlds');
  const a = await open(), b = await open(), w = await open();
  a.send(JSON.stringify({ t: 'create', name: 'Ann', cart: {}, course: 'pirate' }));
  const room = await until(a, (m) => m.t === 'room');
  check(room.course === 'pirate', 'a room can be created in a world');
  b.send(JSON.stringify({ t: 'join', code: room.code, name: 'Bob', cart: {} }));
  await until(b, (m) => m.t === 'room' && m.players.length === 2);
  b.send(JSON.stringify({ t: 'course', course: 'dino' }));
  a.send(JSON.stringify({ t: 'course', course: 'atlantis' }));
  for (const world of WORLDS) {
    a.send(JSON.stringify({ t: 'course', course: world.id }));
    await until(b, (m) => m.t === 'room' && m.course === world.id && b.msgs.indexOf(m) > 1);
  }
  const seen = b.msgs.filter((m) => m.t === 'room').map((m) => m.course);
  check(!seen.includes('atlantis') && seen.filter((c) => c === 'dino').length === 1, 'only the host can change the world, and only to a real one');
  check(WORLDS.every((x) => seen.includes(x.id)), 'every world can be picked, and guests are told');
  a.send(JSON.stringify({ t: 'course', course: 'haunted' }));
  w.send(JSON.stringify({ t: 'rooms' }));
  await until(w, (m) => m.t === 'rooms' && m.rooms.some((r) => r.code === room.code && r.course === 'haunted'));
  check(true, 'the open room list shows the world');
  a.send(JSON.stringify({ t: 'start' }));
  const hole = await until(b, (m) => m.t === 'hole');
  const haunted = WORLDS.find((x) => x.id === 'haunted');
  check(hole.course === haunted.holes[0].id && hole.n === haunted.holes.length, `the round plays that world's holes (${hole.course}, ${hole.n} in all)`);
  a.close(); b.close(); w.close();
  await wait(200);
}
console.log(failed ? `${failed} check(s) failed` : 'All checks passed');
process.exit(failed ? 1 : 0);
