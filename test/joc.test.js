import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import WebSocket from 'ws';
import { createApp } from '../server/index.js';
import { disguise, isTruth, normalize } from '../server/util.js';
import { cleanDrawing } from '../server/games/mazgaleala.js';
import { FACTS } from '../server/content/gogosi.js';
import { PROMPTS, FINAL_PROMPTS, SAFETY } from '../server/content/replica.js';
import { DRAWINGS } from '../server/content/mazgaleala.js';

class Client {
  constructor(port) {
    this.ws = new WebSocket(`ws://localhost:${port}/ws`);
    this.log = [];
    this.waiters = [];
    this.ws.on('message', (raw) => {
      const msg = JSON.parse(raw);
      this.log.push(msg);
      if (msg.t === 'state') this.state = msg;
      this.onmsg?.(msg);
      this.waiters = this.waiters.filter((w) => !w(msg));
    });
  }
  async open() { if (this.ws.readyState !== 1) await once(this.ws, 'open'); return this; }
  send(m) { this.ws.send(JSON.stringify(m)); }
  cmd(c, v) { this.send({ t: 'cmd', c, v }); }
  until(test, ms = 15000) {
    const seen = this.log.find(test);
    if (seen) return Promise.resolve(seen);
    return this.next(test, ms);
  }
  next(test, ms = 15000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('timp expirat; faza: ' + this.state?.phase)), ms);
      this.waiters.push((m) => { if (!test(m)) return false; clearTimeout(timer); resolve(m); return true; });
    });
  }
}

/** Un jucător automat care răspunde la orice ecran. */
function bot(client, i) {
  let last = null;
  client.onmsg = (m) => {
    if (m.t === 'note') last = null;
    const s = m.screen;
    if (m.t !== 'state' || m.paused || !s || s.key === last) return;
    if (s.type === 'write') client.send({ t: 'in', key: (last = s.key), text: `răspuns ${i} ${s.key}`, safety: i === 1 && s.safety });
    if (s.type === 'choose') {
      const free = s.options.filter((o) => !o.mine);
      client.send({ t: 'in', key: (last = s.key), picks: free.slice(0, s.max).map((o) => o.id) });
    }
    if (s.type === 'draw') client.send({ t: 'in', key: (last = s.key), drawing: [{ c: 1, w: 0, p: [10, 10, 500, 500] }] });
  };
}

async function setup(t, count, speed = 25) {
  const app = createApp({ speed });
  app.server.listen(0);
  await once(app.server, 'listening');
  const { port } = app.server.address();
  const all = [];
  t.after(() => { all.forEach((c) => c.ws.terminate()); app.rooms.forEach((r) => r.disarm()); app.server.close(); app.server.closeAllConnections(); });
  const connect = async () => { const c = await new Client(port).open(); all.push(c); return c; };
  const host = await connect();
  host.send({ t: 'host' });
  const { code, token } = await host.until((m) => m.t === 'room');
  const players = [];
  for (let i = 0; i < count; i++) {
    const c = await connect();
    c.send({ t: 'join', code: code.toLowerCase(), name: `Jucător ${i}` });
    await c.until((m) => m.t === 'joined');
    players.push(c);
  }
  return { app, connect, host, players, code, token };
}

// Partidele stau mai mult în cronometre decât în calcule, așa că rulează toate odată.
describe('bairam', { concurrency: true }, () => {
for (const [game, count, phases] of [
  ['replica', 3, ['intro', 'write', 'vote', 'result', 'scores', 'final']],
  ['replica', 8, ['write', 'vote', 'result', 'final']],
  ['gogosi', 2, ['intro', 'topic', 'lie', 'pick', 'reveal', 'scores', 'final']],
  ['gogosi', 6, ['topic', 'lie', 'pick', 'reveal', 'final']],
  ['mazgaleala', 3, ['intro', 'draw', 'lie', 'pick', 'reveal', 'final']],
  ['mazgaleala', 7, ['draw', 'lie', 'final']],
]) {
  test(`${game} merge cap-coadă cu ${count} jucători`, async (t) => {
    const { host, players } = await setup(t, count, 60);
    const seen = new Set();
    host.onmsg = (m) => { if (m.t === 'state') seen.add(m.phase); };
    players.forEach(bot);
    players[0].cmd('game', game);
    players[0].cmd('start');
    const end = await host.until((m) => m.phase === 'final', 60000);
    for (const p of phases) assert.ok(seen.has(p), `lipsește faza ${p}`);
    assert.ok(end.players.some((p) => p.score > 0));
    players[0].cmd('again');
    await host.next((m) => m.phase === 'intro');
  });
}

test('jocul se termină și dacă nu răspunde nimeni', async (t) => {
  const { host } = await setup(t, 3, 400);
  for (const game of ['replica', 'gogosi', 'mazgaleala']) {
    host.cmd('game', game);
    host.cmd('start');
    await host.next((m) => m.phase === 'final', 30000);
    host.cmd('lobby');
    await host.next((m) => m.phase === 'lobby');
  }
});

test('adevărul nu ajunge la clienți înainte de dezvăluire', async (t) => {
  const { host, players } = await setup(t, 3, 5);
  host.cmd('game', 'gogosi');
  host.cmd('start');
  await host.next((m) => m.phase === 'intro');
  host.cmd('skip');
  await host.next((m) => m.phase === 'topic');
  const chooser = await Promise.any(players.map((p) => p.until((m) => m.screen?.type === 'choose').then((m) => [p, m])));
  chooser[0].send({ t: 'in', key: chooser[1].screen.key, picks: [0] });
  const lie = await host.next((m) => m.phase === 'lie');
  const { truth } = FACTS.find((x) => x.text === lie.view.text);
  assert.ok(!JSON.stringify(lie.view).includes(truth));
  const s = (await players[0].until((m) => m.screen?.type === 'write')).screen;
  players[0].send({ t: 'in', key: s.key, text: truth.toUpperCase() });
  assert.match((await players[0].next((m) => m.t === 'note')).text, /adevărul/);
});

test('reconectare, nume duble, public și pauză când pică ecranul', async (t) => {
  const { host, players, code, token, connect } = await setup(t, 3, 1);
  const dup = await connect();
  dup.send({ t: 'join', code, name: 'jucator 0' });
  assert.match((await dup.until((m) => m.t === 'err')).text, /deja luat/);
  dup.send({ t: 'join', code: 'AAAA', name: 'X' });
  assert.ok((await dup.until((m) => m.noRoom)));

  players[1].cmd('start'); // nu e administrator
  players[0].cmd('start');
  await host.next((m) => m.phase === 'intro');
  players[0].cmd('skip');
  await host.next((m) => m.phase === 'write');

  dup.send({ t: 'join', code, name: 'Târziu' });
  assert.equal((await dup.until((m) => m.me)).me.audience, true);

  const session = players[2].log.find((m) => m.t === 'joined');
  players[2].ws.close();
  await host.next((m) => m.players?.some((p) => !p.online));
  const back = await connect();
  back.send({ t: 'rejoin', code, token: session.token });
  assert.equal((await back.until((m) => m.me)).me.name, 'Jucător 2');

  const gone = players[0].next((m) => m.paused);
  host.ws.close();
  await gone;
  const host2 = await connect();
  host2.send({ t: 'host', code, token });
  const state = await host2.until((m) => m.t === 'state');
  assert.equal(state.phase, 'write');
  assert.equal(state.paused, false);
});

test('mesajele stricate nu dărâmă serverul', async (t) => {
  const { host, players } = await setup(t, 3, 1);
  const p = players[0];
  p.ws.send('nu e json');
  for (const m of [null, 5, {}, { t: 'in' }, { t: 'cmd', c: 'game', v: '__proto__' }, { t: 'cmd', c: 'avatar', v: 'x' }]) p.send(m);
  p.cmd('start');
  const s = (await p.until((m) => m.screen?.type === 'wait')).screen;
  p.send({ t: 'in', key: s.key, text: {} });
  p.cmd('skip');
  const w = (await p.until((m) => m.screen?.type === 'write')).screen;
  p.send({ t: 'in', key: w.key, text: { a: 1 } });
  await p.until((m) => m.t === 'note');
  assert.equal(host.state.phase, 'write');
});

test('normalizare și detectarea adevărului', () => {
  assert.equal(normalize('  O  Pisică! '), 'pisica');
  assert.ok(isTruth('unicorn', ['unicornul']));
  assert.ok(isTruth('pinguim', ['pinguin']));
  assert.ok(!isTruth('mere', ['bere']));
  assert.equal(disguise('țap'), disguise('Tap.'));
});

test('desenele sunt curățate', () => {
  assert.deepEqual(cleanDrawing('x'), []);
  assert.deepEqual(cleanDrawing([null, { p: ['a', 1] }, { c: 99, w: 7, p: [-5, 2000.4, 3] }]), [{ c: 0, w: 0, p: [0, 1000] }]);
});

test('conținutul e valid', () => {
  for (const x of FACTS) {
    assert.equal(x.text.split('____').length, 2, x.text);
    assert.ok([...x.truth].length <= 45, x.text);
    assert.equal(x.lies.length, 5, x.text);
    for (const lie of x.lies) assert.ok(!isTruth(lie, [x.truth, ...x.also]), `${x.text} → ${lie}`);
  }
  for (const list of [FACTS.map((x) => x.text), PROMPTS, FINAL_PROMPTS, SAFETY, DRAWINGS]) {
    assert.equal(new Set(list).size, list.length);
    for (const text of list) assert.ok(!/[şţŞŢ]/.test(text), `sedilă în loc de virgulă: ${text}`);
  }
  for (const d of DRAWINGS) assert.ok([...d].length <= 45, d);
});
});
