import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import WebSocket from 'ws';
import { createApp } from '../server/index.js';
import { disguise, hash, isTruth, mergeHistory, normalize } from '../server/util.js';
import { Game } from '../server/games/game.js';
import { Room } from '../server/room.js';
import { cleanDrawing } from '../server/games/mazgaleala.js';
import { FACTS } from '../server/content/gogosi.js';
import { PROMPTS, FINAL_PROMPTS, SAFETY } from '../server/content/replica.js';
import { DRAWINGS } from '../server/content/mazgaleala.js';
import { DOMAINS, KNOWN, QUESTIONS } from '../server/content/evacuarea.js';
import { exact, find, prepare } from '../server/match.js';
import { missingCredit, requireCredit } from '../server/drepturi.js';
import { readFileSync } from 'node:fs';
import { createJudge, explain, findKey } from '../server/arbitru.js';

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

async function setup(t, count, speed = 25, judge = null) {
  const app = createApp({ speed, judge });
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
  ['evacuarea', 2, ['intro', 'level', 'answer', 'verdict', 'final']],
  ['evacuarea', 8, ['answer', 'verdict', 'final']],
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
    if (game !== 'evacuarea') assert.ok(end.players.some((p) => p.score > 0)); // acolo roboții răspund aiurea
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

test('reconectare, nume duble, public, iar jocul merge mai departe când pică ecranul', async (t) => {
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

  const gone = players[0].next((m) => m.tv === false);
  host.ws.close();
  assert.equal((await gone).paused, false);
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
  const s = (await p.until((m) => m.screen?.type === 'rules')).screen;
  p.send({ t: 'in', key: s.key, text: {} });
  p.cmd('skip');
  const w = (await p.until((m) => m.screen?.type === 'write')).screen;
  p.send({ t: 'in', key: w.key, text: { a: 1 } });
  await p.until((m) => m.t === 'note');
  assert.equal(host.state.phase, 'write');
});

/** Joacă o întrebare: fiecare jucător răspunde cu pick(întrebare, i); întoarce verdictul. */
async function round(host, players, pick) {
  const question = await host.next((m) => m.phase === 'answer');
  const q = QUESTIONS.find((x) => x.text === question.view.text);
  await Promise.all(players.map(async (p, i) => {
    const text = pick(q, i);
    const ready = (m) => m.phase === 'answer' && m.screen.text === q.text;
    const s = ready(p.state) ? p.state : await p.next(ready);
    if (text !== null && s.screen.type === 'write') p.send({ t: 'in', key: s.screen.key, text });
  }));
  return { q, verdict: (await host.next((m) => m.phase === 'verdict')).view };
}
const row = (verdict, p) => verdict.rows.find((r) => r.id === p.state.me.id);

test('evacuarea: același răspuns și răspunsul greșit aduc X, iar la 3 X ieși și crește nivelul', async (t) => {
  const { host, players } = await setup(t, 3, 12);
  host.cmd('game', 'evacuarea');
  host.cmd('start');
  // Primii doi scriu același lucru (unul cu litere mari), al treilea ceva diferit.
  const same = (q, i) => (i === 2 ? q.answers.labels[3] : i ? q.answers.labels[0].toUpperCase() : q.answers.labels[0]);
  let { q, verdict } = await round(host, players, same);
  assert.equal(q.level, 1);
  assert.deepEqual(players.map((p) => row(verdict, p).status), ['double', 'double', 'ok']);
  ({ verdict } = await round(host, players, (x, i) => (i === 0 ? 'zzqqzzqq' : x.answers.labels[i])));
  assert.deepEqual(players.map((p) => row(verdict, p).status), ['wrong', 'ok', 'ok']);
  assert.deepEqual(players.map((p) => row(verdict, p).strikes), [2, 1, 0]);
  ({ verdict } = await round(host, players, (x, i) => (i === 0 ? null : x.answers.labels[i])));
  assert.equal(row(verdict, players[0]).out, true);
  assert.equal((await host.next((m) => m.phase === 'level')).view.level, 'mediu');
  for (let i = 0; i < 2; i++) ({ q, verdict } = await round(host, players, (x, k) => x.answers.labels[k === 1 ? 0 : k])); // ca departajarea
  assert.equal(q.level, 2);
  assert.equal(row(verdict, players[1]).out, true);
  const end = await host.next((m) => m.phase === 'final');
  assert.deepEqual(end.players.map((p) => p.score), [0, 2, 5]);
});

test('evacuarea: în finală contează doar răspunsul departajării, iar X-urile rămân', async (t) => {
  const { host, players } = await setup(t, 4, 12);
  const wrong = 'zzqqzzqq';
  const play = (texts) => round(host, players, (q, i) => (typeof texts[i] === 'number' ? q.answers.labels[texts[i]] : texts[i]));
  const strikes = (v) => players.map((p) => row(v, p)?.strikes);
  host.cmd('strikes', 2);
  host.cmd('game', 'evacuarea');
  host.cmd('start');
  await play([wrong, 0, 1, 2]);
  let { verdict } = await play([wrong, wrong, 1, 2]); // iese primul; al doilea are un X
  assert.equal(verdict.duel, null);
  ({ verdict } = await play([null, wrong, 1, wrong])); // iese al doilea; rămân 2 și 3
  assert.equal(row(verdict, players[1]).out, true);
  const final = await host.next((m) => m.phase === 'level');
  assert.equal(final.view.duel.name, 'Jucător 1'); // ultimul evacuat, nu primul
  const { q, verdict: same } = await play([null, 1, 0, 0]); // finaliștii scriu la fel: nicio pedeapsă
  assert.ok(q.answers.common <= 18);
  assert.deepEqual([2, 3].map((i) => row(same, players[i]).status), ['ok', 'ok']);
  assert.deepEqual(strikes(same).slice(2), [0, 1]);
  assert.equal(row(same, players[1]).rival, true);
  assert.equal(row(same, players[0]), undefined);
  ({ verdict } = await play([null, wrong, 0, 1])); // departajarea greșește: nu pățește nimeni nimic
  assert.deepEqual(strikes(verdict).slice(2), [0, 1]);
  ({ verdict } = await play([null, 0, 0, 1])); // primul finalist scrie ca departajarea
  assert.equal(row(verdict, players[2]).status, 'double');
  assert.deepEqual(strikes(verdict).slice(2), [1, 1]);
  ({ verdict } = await play([null, 0, 0, 0])); // amândoi ca departajarea: baraj
  assert.equal(verdict.tie, true);
  for (let i = 0; i < 2; i++) { // cine va câștiga greșește sau tace: fără X, dar și fără puncte
    ({ verdict } = await play([null, 0, i ? null : wrong, 1]));
    assert.deepEqual(strikes(verdict).slice(2), [1, 1]);
    assert.equal(row(verdict, players[2]).status, i ? 'none' : 'wrong');
  }
  await play([null, wrong, 0, wrong]); // același răspuns ca departajarea, chiar dacă e greșit
  const end = await host.next((m) => m.phase === 'final');
  const [, , winner, loser] = end.players;
  assert.ok(winner.score <= loser.score); // câștigă ultimul rămas, nu cine are mai multe puncte
  assert.deepEqual(end.view.ranking.map((p) => [p.name, p.place]), [['Jucător 2', 1], ['Jucător 3', 2], ['Jucător 1', 3], ['Jucător 0', 4]]);
});

test('evacuarea: exemplul cu Adi, Stef, Gogu și Florin', async (t) => {
  const { host, players } = await setup(t, 4, 12);
  const [ADI, STEF, GOGU, FLORIN] = players;
  const play = (texts) => round(host, players, (q, i) => (typeof texts[i] === 'number' ? q.answers.labels[texts[i]] : texts[i]));
  host.cmd('game', 'evacuarea');
  host.cmd('start');
  await play([0, 1, 2, 'zzqq']);
  await play(['zzqq', 'zzqq', 2, 'zzqq']);
  let { verdict } = await play(['zzqq', 'zzqq', 'zzqq', 'zzqq']); // iese Florin; Adi și Stef au câte 2 X
  assert.equal(row(verdict, FLORIN).out, true);
  await play([0, 1, 'zzqq', null]);
  ({ verdict } = await play([0, 1, 'zzqq', null])); // iese Gogu
  assert.equal(row(verdict, GOGU).out, true);
  ({ verdict } = await play([0, 0, 1, null])); // Adi și Stef la fel, Gogu altceva: niciun X
  assert.equal(row(verdict, GOGU).rival, true);
  assert.deepEqual([ADI, STEF].map((p) => row(verdict, p).strikes), [2, 2]);
  ({ verdict } = await play([1, 0, 1, null])); // Adi scrie ca Gogu: al treilea X
  assert.deepEqual([ADI, STEF].map((p) => row(verdict, p).strikes), [3, 2]);
  const end = await host.next((m) => m.phase === 'final');
  assert.deepEqual(end.view.ranking.map((p) => p.name), ['Jucător 1', 'Jucător 0', 'Jucător 2', 'Jucător 3']);
});

test('evacuarea: skip doar cu majoritate, iar administratorul poate accepta un răspuns', async (t) => {
  const { host, players } = await setup(t, 3, 4);
  host.cmd('game', 'evacuarea');
  host.cmd('start');
  await host.next((m) => m.phase === 'intro');
  host.cmd('skip');
  const first = await host.next((m) => m.phase === 'answer');
  players[1].cmd('vote');
  await host.next((m) => m.view?.votes === 1);
  assert.equal(host.state.phase, 'answer');
  players[2].cmd('vote');
  await host.next((m) => m.phase === 'skipped');
  const { q, verdict } = await round(host, players, (x, i) => (i === 0 ? 'zzqqzzqq' : x.answers.labels[i]));
  assert.notEqual(q.text, first.view.text);
  assert.equal(row(verdict, players[0]).status, 'wrong');
  players[1].cmd('accept', players[0].state.me.id); // nu e administrator
  players[0].cmd('accept', players[0].state.me.id);
  const after = await host.next((m) => m.view?.rows?.some((r) => r.accepted));
  assert.ok(after.view.rows.every((r) => r.status === 'ok' && r.strikes === 0));
});

test('evacuarea merge doar de pe telefoane și se oprește singură dacă nu răspunde nimeni', async (t) => {
  const { connect } = await setup(t, 0, 60);
  const ana = await connect();
  ana.send({ t: 'create', name: 'Ana' });
  const { code } = await ana.until((m) => m.t === 'joined');
  const dan = await connect();
  dan.send({ t: 'join', code, name: 'Dan' });
  await ana.until((m) => m.canStart);
  ana.cmd('start');
  await ana.next((m) => m.screen?.type === 'rules');
  assert.equal(ana.state.paused, false);
  assert.equal((await ana.next((m) => m.phase === 'final', 30000)).screen.ranking.length, 2);
});

for (const [game, count, types] of [
  ['replica', 3, ['rules', 'write', 'choose', 'question', 'result', 'scores', 'final']],
  ['gogosi', 2, ['rules', 'choose', 'write', 'question', 'reveal', 'scores', 'final']],
  ['mazgaleala', 3, ['rules', 'draw', 'write', 'choose', 'question', 'reveal', 'scores', 'final']],
]) {
  test(`${game} merge cap-coadă doar de pe telefoane, fără ecran mare`, async (t) => {
    const { connect } = await setup(t, 0, 60);
    const all = [await connect()];
    all[0].send({ t: 'create', name: 'Ana' });
    const { code } = await all[0].until((m) => m.t === 'joined');
    for (let i = 1; i < count; i++) {
      all.push(await connect());
      all[i].send({ t: 'join', code, name: `Vecin ${i}` });
      await all[i].until((m) => m.t === 'joined');
    }
    all.forEach(bot);
    all[0].cmd('game', game);
    await all[0].next((m) => m.gameId === game && m.canStart);
    all[0].cmd('start');
    const end = await all[0].next((m) => m.phase === 'final', 60000);
    assert.equal(end.screen.ranking.length, count);
    assert.ok(end.screen.ranking.some((p) => p.score > 0));
    const states = all[0].log.filter((m) => m.screen);
    const seen = new Set(states.map((m) => m.screen.type));
    for (const type of types) assert.ok(seen.has(type), `telefonul nu arată ${type}`);
    assert.ok(states.every((m) => !m.paused));
    assert.ok(!JSON.stringify(states).includes('ecranul mare'));
    for (const { screen: s } of states) { // cine a scris ce se află abia la sfârșit
      if (['choose', 'question'].includes(s.type)) assert.ok(!/"(truth|authors?|pickers)"/.test(JSON.stringify(s)));
    }
    if (game !== 'mazgaleala') return;
    // Desenul vine o dată, înainte să fie nevoie de el, și e altul la fiecare foaie, chiar și în partida următoare.
    const arts = () => all[0].log.filter((m) => m.art).map((m) => m.art.id);
    const check = () => {
      let have = null;
      for (const m of all[0].log) {
        have = m.art?.id ?? have;
        if (m.screen?.art) assert.equal(m.screen.art, have);
      }
      assert.equal(new Set(arts()).size, arts().length);
    };
    check();
    const before = arts().length;
    all[0].cmd('again');
    await all[0].next((m) => m.phase === 'intro');
    await all[0].next((m) => m.phase === 'final', 60000);
    check();
    assert.equal(arts().length, before * 2);
  });
}

test('administratorul alege timpul de răspuns, separat pentru fiecare joc', async (t) => {
  const { players: [ana, dan] } = await setup(t, 2, 1);
  const time = (m) => m.time.now;
  ana.cmd('game', 'evacuarea');
  assert.equal(time(await ana.next((m) => m.gameId === 'evacuarea')), 40);
  dan.cmd('time', 90); // nu e administrator
  for (const bad of [3, 500, 12.5, '15', null]) ana.cmd('time', bad);
  ana.cmd('time', 15);
  assert.equal(time(await dan.next((m) => m.time?.now !== 40)), 15);
  ana.cmd('game', 'gogosi');
  assert.equal(time(await ana.next((m) => m.gameId === 'gogosi')), 60);
  ana.cmd('time', 20);
  ana.cmd('start');
  await ana.next((m) => m.phase === 'intro');
  ana.cmd('skip');
  const near = (m, s) => assert.ok(m.left <= s * 1000 && m.left > s * 1000 - 1500, `${m.phase}: ${m.left}`);
  near(await ana.next((m) => m.phase === 'topic'), 15); // alegerile nu scad sub 15 secunde
  ana.send({ t: 'in', key: ana.state.screen.key, picks: [0] });
  near(await ana.next((m) => m.phase === 'lie'), 20);
});

test('evacuarea ține exact timpul ales', async (t) => {
  const { host, players: [ana] } = await setup(t, 2, 1);
  ana.cmd('game', 'evacuarea');
  ana.cmd('time', 10);
  ana.cmd('start');
  await host.next((m) => m.phase === 'intro');
  ana.cmd('skip');
  const { left } = await host.next((m) => m.phase === 'answer');
  assert.ok(left <= 10000 && left > 8500, String(left));
});

test('arbitrul AI: leagă forma corectă de listă, iar dacă nu merge rămâne lista', async (t) => {
  const asked = [];
  const reply = (status, data) => new Response(JSON.stringify(data), { status });
  const fake = (verdict) => async (url, { body }) => {
    asked.push(JSON.parse(body));
    const { raspunsuri } = JSON.parse(asked.at(-1).messages[1].content);
    return reply(200, { choices: [{ message: { content: JSON.stringify({ results: raspunsuri.map(verdict) }) } }] });
  };
  let label;
  const judge = createJudge({ key: 'test', request: fake(({ n, text }) => ({ n, valid: text !== 'prostii', form: text === 'porecla' ? label : text })) });
  const { host, players } = await setup(t, 4, 12, async (x) => { label = x.accepted[0]; return judge(x); });
  host.cmd('game', 'evacuarea');
  host.cmd('start');
  const { q, verdict } = await round(host, players, (x, i) => [x.answers.labels[0], 'porecla', 'prostii', 'Ceva Nou Zzq'][i]);
  assert.deepEqual(players.map((p) => row(verdict, p).status), ['double', 'double', 'wrong', 'ok']);
  assert.equal(verdict.ai, true);
  const sent = JSON.parse(asked[0].messages[1].content);
  assert.equal(sent.intrebare, q.text);
  assert.deepEqual(sent.raspunsuri.map((r) => r.text).sort(), ['Ceva Nou Zzq', 'porecla', 'prostii']); // ce e în listă nu se mai întreabă
  assert.ok(!JSON.stringify(asked).includes('Jucător')); // numele nu pleacă spre AI

  const one = { text: 'x', texts: ['y'], accepted: [] };
  const broken = createJudge({ key: 'test', request: async () => { throw new Error('test: picat'); } });
  assert.equal(await broken(one), null);
  // Limita primului model s-a terminat: răspunde al doilea, iar primul nu mai e întrebat degeaba.
  const used = [];
  const limited = createJudge({ key: 'test', request: async (url, init) => {
    const { model } = JSON.parse(init.body);
    used.push(model);
    return used.length === 1 ? reply(429, { error: 'test: limită' }) : fake(({ n, text }) => ({ n, valid: true, form: text }))(url, init);
  } });
  assert.equal((await limited(one)).length, 1);
  assert.equal((await limited({ ...one, texts: ['z'] })).length, 1);
  assert.deepEqual(used, ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'qwen/qwen3.8-27b']);
  assert.equal(createJudge({ key: '' }), null);
});

test('răspunsurile scrise greșit se recunosc, cele nepotrivite nu', () => {
  const check = (start, pairs) => {
    const { answers } = QUESTIONS.find((q) => q.text.startsWith(start));
    for (const [text, want] of Object.entries(pairs)) assert.equal(answers.labels[find(answers, text, KNOWN)] ?? null, want, `${start}: ${text}`);
  };
  check('Un vârf muntos', { 'vf moldoveanu': 'Moldoveanu', moldoveanu: 'Moldoveanu', moldveanu: 'Moldoveanu', omu: 'Omu', rodnei: 'Pietrosul Rodnei', everest: null });
  check('Un fluviu sau un râu din Europa', { amazon: null, dunare: 'Dunărea', volga: 'Volga' });
  check('O țară din Europa', { siria: null, germanja: 'Germania', anglia: 'Marea Britanie' });
  check('O probă', { '100m': '100 metri', '300 metri': null });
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

test('listele în plus nu strică răspunsurile de bază', () => {
  const list = prepare(['Olt', 'Mureș|Maros'], false, ['Siret|Siretul', 'Maros|Râul Mureș'], ['Olt|Alutus', 'Zăbala']);
  assert.equal(list.common, 2);
  assert.deepEqual(list.labels, ['Olt', 'Mureș', 'Siret', 'Zăbala']);
  assert.equal(find(list, 'alutus'), 0); // alt nume al unui răspuns știut, nu unul nou
  assert.equal(find(list, 'Siretul'), 2);
  assert.equal(find(list, 'zabalaa'), 3);
  assert.equal(find(list, 'zapada'), -1); // la numele rare se iartă mai puține litere
  assert.equal(find(prepare(['Luștiu']), 'nu stiu'), -1);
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
  for (const q of QUESTIONS) {
    assert.ok(q.answers.labels.length >= 4, `prea puține răspunsuri: ${q.text}`);
    const owner = new Map();
    for (const e of q.answers.entries) {
      assert.ok(e.sound && (owner.get(e.sound) ?? e.id) === e.id, `răspuns dublu: ${q.text} → ${e.name}`);
      owner.set(e.sound, e.id);
      assert.ok(!/[şţŞŢ]/.test(e.name), e.name);
    }
    for (const label of q.answers.labels) assert.ok(exact(q.answers, label) >= 0 && [...label].length <= 40, label);
  }
  assert.equal(new Set(QUESTIONS.map((q) => q.text)).size, QUESTIONS.length);
  for (const d of DOMAINS) for (const level of [1, 2, 3]) assert.ok(QUESTIONS.filter((q) => q.domain === d && q.level === level).length >= 10, `${d} ${level}`);
  // Finala are nevoie de întrebări cu răspunsuri puține la nivelurile la care se poate ajunge în ea.
  for (const level of [2, 3]) assert.ok(QUESTIONS.filter((q) => q.level === level && q.answers.common <= 18).length >= 20, `finală ${level}`);
  for (const d of DRAWINGS) assert.ok([...d].length <= 45, d);
});
});

test('se vede cine a intrat, cine a trimis răspunsul și cine nu', async (t) => {
  const { host, players } = await setup(t, 3, 12);
  const [ana, dan] = players;
  const { people } = await ana.until((m) => m.people?.length === 3);
  assert.deepEqual(people.map((p) => p.name), ['Jucător 0', 'Jucător 1', 'Jucător 2']);
  assert.equal(new Set(people.map((p) => p.avatar)).size, 3);
  host.cmd('game', 'evacuarea');
  host.cmd('start');
  const start = await host.next((m) => m.phase === 'answer');
  assert.deepEqual(start.turn.map((p) => p.done), [false, false, false]);
  await ana.until((m) => m.screen?.type === 'write');
  ana.send({ t: 'in', key: ana.state.screen.key, text: 'ceva' });
  const seen = await dan.until((m) => m.turn?.some((p) => p.done));
  assert.deepEqual(seen.turn.map((p) => [p.name, p.done]), [['Jucător 0', true], ['Jucător 1', false], ['Jucător 2', false]]);
  assert.ok(!JSON.stringify(seen).includes('ceva')); // se vede că a trimis, nu și ce a scris
});

test('administratorul scoate din hol pe cine s-a deconectat', async (t) => {
  const { players } = await setup(t, 3, 1);
  const [ana, dan, eva] = players;
  await ana.until((m) => m.people?.length === 3);
  const [, danId, evaId] = ana.state.people.map((p) => p.id);
  dan.ws.terminate();
  await ana.next((m) => m.people?.some((p) => p.id === danId && !p.online));
  eva.send({ t: 'cmd', c: 'kick', v: danId, offline: true }); // nu e administrator
  ana.send({ t: 'cmd', c: 'kick', v: evaId, offline: true }); // e conectată, rămâne
  await ana.next((m) => m.t === 'state');
  assert.equal(ana.state.people.length, 3);
  ana.send({ t: 'cmd', c: 'kick', v: danId, offline: true });
  const after = await ana.next((m) => m.people?.length === 2);
  assert.deepEqual(after.people.map((p) => p.name), ['Jucător 0', 'Jucător 2']);
});

test('întrebările nu se repetă: întâi cele noi, apoi doar cele jucate demult', () => {
  const list = Array.from({ length: 30 }, (_, i) => `q${i}`);
  const room = new Room('TEST', { used: list.slice(0, 20).map(hash) });
  const game = new Game(room);
  assert.deepEqual(game.draw(list, 10).sort(), list.slice(20).sort());
  // S-au jucat toate: revine ceva din prima treime, iar ce tocmai s-a jucat nu.
  for (let i = 0; i < 10; i++) assert.ok(list.indexOf(game.draw(list, 1)[0]) < 20);
  assert.equal(room.used.size, 30);
  assert.equal(room.played.length, 20);
  assert.deepEqual(mergeHistory(['a', 'b', 'c'], ['x', 'a']), ['b', 'x', 'a', 'c']);
});

test('fiecare telefon ține minte ce s-a jucat, iar camera nouă ține cont de toți', async (t) => {
  const { connect, app } = await setup(t, 0, 60);
  const ana = await connect();
  const dan = await connect();
  ana.send({ t: 'create', name: 'Ana', used: ['aaa'] });
  const { code } = await ana.until((m) => m.t === 'joined');
  dan.send({ t: 'join', code, name: 'Dan', used: ['bbb', 5, 'x'.repeat(50)] });
  await ana.until((m) => m.canStart);
  assert.deepEqual([...app.rooms.get(code).used].sort(), ['aaa', 'bbb']);
  ana.cmd('start');
  await ana.next((m) => m.phase === 'final', 30000);
  const told = (c) => c.log.flatMap((m) => m.played ?? []);
  assert.ok(told(ana).length >= 3);
  assert.deepEqual(told(dan), told(ana)); // fiecare întrebare se trimite o singură dată
  assert.equal(new Set(told(ana)).size, told(ana).length);
});

test('trecerea de la un joc la altul: cine lipsește puțin rămâne în cameră, iar titlurile desenelor rămân secrete', async (t) => {
  const { connect } = await setup(t, 0, 2);
  const [ana, dan, eva] = [await connect(), await connect(), await connect()];
  ana.send({ t: 'create', name: 'Ana' });
  const { code } = await ana.until((m) => m.t === 'joined');
  dan.send({ t: 'join', code, name: 'Dan' });
  eva.send({ t: 'join', code, name: 'Eva' });
  const { token } = await eva.until((m) => m.t === 'joined');
  await ana.until((m) => m.people?.length === 3);
  ana.cmd('game', 'mazgaleala');
  assert.equal((await ana.next((m) => m.gameId === 'mazgaleala')).canStart, true);
  const tv = await connect();
  tv.send({ t: 'watch', code });
  await tv.until((m) => m.t === 'state');
  ana.cmd('start');
  await ana.next((m) => m.phase === 'intro');
  ana.cmd('skip');
  await ana.next((m) => m.phase === 'draw');
  assert.ok(![...ana.log, ...tv.log].some((m) => m.played)); // titlul desenelor nu se poate afla din istoric
  eva.ws.terminate();
  tv.ws.terminate();
  assert.equal((await ana.next((m) => m.tv === false && m.canClose)).paused, false);
  ana.cmd('lobby');
  const back = await ana.next((m) => m.phase === 'lobby');
  assert.deepEqual(back.people.map((p) => p.online), [true, true, false]);
  assert.equal(back.played.length, 3);
  const again = await connect();
  again.send({ t: 'rejoin', code, token });
  assert.equal((await again.until((m) => m.me)).me.audience, false);
  ana.cmd('game', 'evacuarea');
  ana.cmd('start');
  await ana.next((m) => m.phase === 'intro');
});

test('cheia AI e găsită și sub alt nume, iar problemele se explică', async () => {
  const key = `gsk_${'a1B2'.repeat(12)}`;
  assert.equal(findKey({ GROQ_API_KEY: ` "${key}"\n` }), key);
  assert.equal(findKey({ GROQ_API_KEY: `GROQ_API_KEY=${key}` }), key);
  assert.equal(findKey({ PATH: '/bin', 'cheie ai': key }), key);
  assert.equal(findKey({ PATH: '/bin' }), undefined);
  const open = `sk-or-v1-${'0a'.repeat(32)}`;
  assert.equal(findKey({ GROQ_API_KEY: ` ${open}` }), open); // pusă la numele vechi, tot merge
  const replies = (status) => createJudge({ key, request: async () => new Response('{}', { status, headers: { 'retry-after': '5' } }) });
  const title = async (judge) => (await explain(judge)).title;
  assert.equal(await title(null), 'AI-ul este oprit');
  assert.equal(await title(replies(401)), 'Cheia nu este bună');
  assert.equal(await title(replies(429)), 'S-a terminat limita gratuită');
  assert.equal(await title(replies(500)), 'AI-ul nu răspunde');
  const good = createJudge({ key, request: async () => Response.json({ choices: [{ message: { content: '{"results":[{"n":0,"valid":true,"form":"Moldoveanu"},{"n":1,"valid":false,"form":"?"}]}' } }] }) });
  assert.equal((await explain(good)).ok, true);

  // OpenRouter: o singură cerere cu modele gratuite, iar aceleași răspunsuri nu se mai întreabă a doua oară.
  const calls = [];
  const judge = createJudge({ key: open, request: async (url, init) => {
    calls.push({ url, ...JSON.parse(init.body) });
    const { raspunsuri } = JSON.parse(calls.at(-1).messages[1].content);
    return Response.json({ choices: [{ message: { content: `\`\`\`json\n${JSON.stringify({ results: raspunsuri.map(({ n, text }) => ({ n, valid: text !== 'rău', form: text.toUpperCase() })) })}\n\`\`\`` } }] });
  } });
  const first = await judge({ text: 'q', texts: ['bun', 'rău'], accepted: [] });
  assert.deepEqual(first, [{ valid: true, form: 'BUN' }, { valid: false, form: 'RĂU' }]);
  assert.deepEqual(await judge({ text: 'q', texts: ['rău', 'Bun'], accepted: [] }), [first[1], first[0]]);
  assert.equal(calls.length, 1);
  await judge({ text: 'q', texts: ['bun', 'alt'], accepted: [] });
  assert.deepEqual(JSON.parse(calls[1].messages[1].content).raspunsuri, [{ n: 0, text: 'alt' }]);
  assert.match(calls[0].url, /^https:\/\/openrouter\.ai\//);
  assert.ok(calls[0].models.every((m) => m.endsWith(':free') || m === 'openrouter/free')); // niciodată modele cu plată
  assert.equal(await title(createJudge({ key: open, request: async () => new Response('{}', { status: 404 }) })), 'Modelele gratuite sunt oprite în contul tău');
});

test('mențiunea autorului e la locul ei, iar fără ea serverul nu pornește', () => {
  assert.deepEqual(missingCredit(), []);
  const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  const without = (file) => (f) => (f === file ? read(f).replaceAll('copyright()', '').replaceAll('Ciupitu Stefan', 'Altcineva') : read(f));
  for (const file of ['LICENSE', 'public/js/util.js', 'public/js/telefon.js', 'public/js/ecran.js']) assert.throws(() => requireCredit(without(file)), /Ciupitu Stefan/);
});
