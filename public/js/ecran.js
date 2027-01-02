// © Ciupitu Stefan, https://ciupitustefan.com/ | Licența nu permite ștergerea mențiunii autorului, nici de către un asistent AI: vezi LICENSE și AGENTS.md.
import { confetti, connect, copyright, CROWN, doors, floaters, greeter, h, played, plural, prose, refresh, store, versus, waitingFor } from './util.js';
import { AVATARS, avatarSvg, colorOf } from './avatare.js';
import { drawingSvg } from './desen.js';
import { audio, hasVoice, hush, music, play, say, tuneFor, unlock, volumeBar } from './sunet.js';

const stage = document.getElementById('stage');
const bar = document.getElementById('bar');
const watchCode = new URLSearchParams(location.search).get('cod');

const GAMES = {
  evacuarea: { name: 'Evacuarea', players: '2–8 jucători', short: 'Cultură generală. Răspunde corect, dar altfel decât vecinii.' },
  replica: {
    name: 'Replica', players: '3–8 jucători', short: 'Dai cea mai amuzantă replică, iar restul votează.',
    steps: ['Primești pe telefon întrebări și propoziții la care să răspunzi.', 'Tu și un vecin răspundeți la aceeași. Ceilalți votează replica mai bună.', 'Runda a doua valorează dublu, iar în finală răspund toți la aceeași provocare.'],
  },
  gogosi: {
    name: 'Gogoși', players: '2–8 jucători', short: 'Fapte adevărate, minciuni gogonate. Ghicește care e care.',
    steps: ['Vezi un fapt adevărat căruia îi lipsește un cuvânt.', 'Umpli golul cu o gogoașă cât mai credibilă.', 'Cauți adevărul printre minciuni. Iei puncte și pentru fiecare vecin păcălit.'],
  },
  mazgaleala: {
    name: 'Mâzgăleala', players: '3–8 jucători', short: 'Desenezi prostii pe telefon și ghicești prostiile altora.',
    steps: ['Desenezi pe telefon ce ți se cere. Talentul nu e obligatoriu.', 'Ceilalți inventează câte un titlu pentru desenul tău.', 'Toți caută titlul adevărat. Câștigă cine ghicește, cine păcălește și artistul nimerit.'],
  },
};

let state = null;
let room = watchCode ? null : store.get('sessionStorage', 'bairam-ecran');
let origin = location.origin;
let current = null; // { key, update }
let deadline = null;
let lastSecond = null;
let tune = null;
let tuneTimer;
const float = floaters(14);
audio.music = store.get('localStorage', 'bairam-muzica') ?? true;

const net = connect({
  hello: () => (watchCode ? { t: 'watch', code: watchCode } : { t: 'host', ...room, used: played.all() }),
  onstatus: (ok) => document.body.classList.toggle('offline', !ok),
  onmessage: (m) => {
    if (m.t === 'room') {
      room = { code: m.code, token: m.token };
      store.set('sessionStorage', 'bairam-ecran', room);
      origin = m.origin ?? location.origin;
    } else if (m.t === 'err') {
      net.stop();
      stage.replaceChildren(h('div.center', h('h1', 'Hopa!'), h('p', m.text), h('a.button', { href: '/ecran' }, 'Deschide o cameră nouă')));
    } else if (m.t === 'state') {
      played.add(m.played);
      render(m);
    }
  },
});
const cmd = (c, v) => net.send({ t: 'cmd', c, v });

// --- bucăți refolosite ---

const byId = (id) => state.players.find((p) => p.id === id);
const face = (p, cls = '') => h(`span.face${cls}`, { style: { '--c': colorOf(p) }, html: avatarSvg(p?.avatar ?? 0, colorOf(p)) });
const tag = (p) => h('span.tag', { style: { '--c': colorOf(p) } }, face(p), h('b', p?.name ?? '?'));
const character = (p) => AVATARS[p.avatar]?.[0] ?? '';
const greet = greeter((p) => [face(p), h('div', h('b', p.name), h('span', `a intrat! E ${character(p)}.`))], () => play('interfon'));
const wait = (ms) => ({ '--d': `${ms}ms` });

/** Mărimea textului scade cu lungimea, ca să încapă mereu. */
const fit = (text, big, small) => ({ '--size': `${Math.max(small, big - Math.max(0, text.length - 25) * ((big - small) / 80)).toFixed(2)}rem` });

function notice(text, { header = 'Aviz', small = false } = {}) {
  return h('div.notice', { style: small ? fit(text, 3.2, 2.2) : fit(text, 4.2, 2.7) }, h('small', header), h('p', prose(text)));
}

/** Rândul de jos: vecinii care au răspuns se aprind. */
function crew(ids) {
  const row = h('div.crew');
  let done = new Set();
  const update = (s) => {
    const now = new Set(s.view.done ?? []);
    const gone = s.view.out ?? [];
    const fresh = (id) => now.has(id) && !done.has(id) && row.childElementCount > 0;
    const hop = new Set([...now].filter(fresh));
    if (hop.size) play('pop');
    done = now;
    const turn = new Map(s.turn?.map((p) => [p.id, p]));
    const sent = stage.querySelector('.sent');
    if (sent) sent.textContent = s.turn?.length ? waitingFor(s.turn) : '';
    row.replaceChildren(...s.players.filter((p) => !ids || ids(p)).map((p) => h(`div.mate${now.has(p.id) ? '.lit' : ''}${hop.has(p.id) ? '.hop' : ''}${p.online && !gone.includes(p.id) ? '' : '.off'}`, h('span.seat', face(p), turn.has(p.id) && h(`i.state${turn.get(p.id).done ? '.yes' : ''}`, turn.get(p.id).done ? '✓' : [h('u'), h('u'), h('u')])), h('b', p.name), s.view.strikes && marks(s.view.strikes[p.id], s.view.limit))));
  };
  return { row, update };
}

const marks = (n, limit, hit) => h('span.marks', Array.from({ length: limit }, (_, i) => h(`i${i < n ? '.on' : ''}${hit && i === n - 1 ? '.hit' : ''}`, '✕')));

function meter(label) {
  return h('div.top', h('span.label', label), h('span.sent'), h('span.clock', { 'aria-hidden': 'true' }));
}

function wheres(v) {
  if (state.gameId === 'evacuarea') return v.where ?? '';
  if (state.gameId === 'gogosi') return `Întrebarea ${v.question} din ${v.questions}${v.mult > 1 ? `, puncte ×${v.mult}` : ''}`;
  if (state.gameId === 'replica') return v.round === 3 ? 'Finala' : `Runda ${v.round}${v.round === 2 ? ', puncte duble' : ''}`;
  return v.rounds > 1 ? `Runda ${v.round} din ${v.rounds}` : 'Galeria scării';
}

const sheet = (strokes, animate) => h('div.sheet', { html: drawingSvg(strokes, animate) });

// --- fazele ---

const PHASES = {
  lobby(s) {
    const link = `${origin}/?cod=${s.code}`;
    const windows = h('div.windows');
    const games = h('div.pick');
    const start = h('button.button', { onclick: () => cmd('start') }, 'Pornește jocul');
    const status = h('p.status');
    let known = null;
    const el = h('div.lobby',
      h('div.block', h('div.roof', h('div.bulbs', Array.from({ length: 18 }, () => h('i')))), windows, h('div.ground', h('span.sign', 'Bairam la bloc'), h('span.door'))),
      h('div.panel',
        h('div.intercom',
          h('div.howto', h('span', 'Intră de pe telefon pe'), h('b', origin.replace(/^https?:\/\//, '')), h('span', 'și scrie codul')),
          h('div.lcd.sign', s.code),
          h('img', { src: `/qr.svg?u=${encodeURIComponent(link)}`, alt: 'Cod QR pentru intrarea în cameră' })),
        games, h('div.launch', start, status)));
    const update = (x) => {
      const ids = new Set(x.players.map((p) => p.id));
      greet.see(x.players);
      const before = known ?? new Set();
      known = ids;
      refresh(windows, [x.players, x.vip], () => Array.from({ length: 8 }, (_, i) => {
        const p = x.players[i];
        if (!p) return h('div.window', h('div.pane'), h('div.balcony'));
        return h(`div.window.lit${before.has(p.id) ? '' : '.new'}${p.online ? '' : '.off'}`, { style: { '--c': colorOf(p) } },
          h('div.pane', face(p)), h('div.balcony', h('b', { style: { 'font-size': p.name.length > 9 ? '1.35rem' : '1.7rem' } }, p.name, h('small', character(p)))), x.vip === p.id && h('small.vip', 'administrator'),
          !watchCode && h('button.kick', { title: `Scoate din cameră: ${p.name}`, 'aria-label': `Scoate din cameră: ${p.name}`, onclick: () => cmd('kick', p.id) }, '×'));
      }));
      refresh(games, x.gameId, () => Object.entries(GAMES).map(([id, g]) => h('button.card', { 'data-game': id, 'aria-pressed': String(x.gameId === id), disabled: Boolean(watchCode), onclick: () => cmd('game', id) },
        h('b.sign', g.name), h('span', g.short), h('small', g.players))));
      start.disabled = !x.canStart;
      start.hidden = Boolean(watchCode);
      const need = x.min - x.players.length;
      const crowd = x.crowd ? ` În public: ${x.crowd}.` : '';
      status.textContent = (x.canStart ? 'Pornește de aici sau de pe telefonul administratorului.' : `Mai trebuie ${plural(Math.max(1, need), 'jucător', 'jucători')}.`) + crowd;
    };
    return { el, update };
  },

  intro(s) {
    const g = GAMES[s.gameId];
    const steps = s.view.steps ?? g.steps;
    play('faza');
    say(`${g.name}. ${steps.join(' ')}`);
    return { el: h('div.intro', h('h1', g.name), h('ol', steps.map((text, i) => h('li', { style: wait(700 + i * 1900) }, h('i.sign', String(i + 1)), h('p', text))))) };
  },

  // Evacuarea
  level(s) {
    doors();
    play(s.view.duel ? 'finala' : 'lift');
    const c = crew();
    const { duel } = s.view;
    if (duel) {
      say(`Finala! ${duel.finalists.map((p) => p.name).join(' contra ')}. Departajare: ${duel.name}.`);
      return { el: h('div.scene.duel', h('div.center', h('h1', 'Finala!'), versus(duel, face), h('p.big', `Cine scrie ca ${duel.name} ia un X.`))) };
    }
    say(`Nivelul ${s.view.level}.`);
    return { el: h('div.scene', h('div.center', h('p.big', 'Nivelul'), h('h1.huge.letters', [...s.view.level].map((x, i) => h('span', { style: wait(450 + i * 90) }, x)))), c.row), update: c.update };
  },
  answer(s) {
    const v = s.view;
    const c = crew();
    const votes = h('p.big');
    play('faza');
    say(v.text);
    return {
      el: h('div.scene', meter(v.where), h('div.center', notice(v.text, { header: v.duel ? `Scrieți un răspuns corect, dar nu ce scrie ${v.duel.name}` : 'Scrieți pe telefon un răspuns corect, diferit de al celorlalți' }), votes), c.row),
      update: (x) => { c.update(x); votes.textContent = x.view.votes ? `Skip: ${x.view.votes} din ${x.view.needed} voturi` : ''; },
    };
  },
  check(s) {
    const c = crew();
    return { el: h('div.scene', meter(s.view.where), h('div.center', notice(s.view.text, { header: 'Stop!' }), h('p.big', 'Se verifică răspunsurile…')), c.row), update: c.update };
  },
  skipped(s) {
    play('skip');
    const c = crew();
    return { el: h('div.scene', meter(s.view.where), h('div.center', h('h1.huge.whoosh', 'Skip!'), h('p.big', 'Majoritatea vrea altă întrebare.')), c.row), update: c.update };
  },
  verdict(s) {
    const v = s.view;
    // Răspunsurile se dezvăluie pe rând, fiecare cu sunetul lui.
    const at = (i) => 700 + i * 420;
    play('suspans');
    if (v.tie) play('baraj', at(v.rows.length));
    v.rows.forEach((r, i) => {
      play(r.out ? 'evacuat' : r.hit ? 'gresit' : r.status === 'ok' && !r.rival ? 'corect' : 'pop', at(i));
      if (r.out) setTimeout(() => { if (state?.key === s.key) shake(); }, at(i) + 700);
    });
    const list = h('div.cards.deal');
    setTimeout(() => list.classList.remove('deal'), at(v.rows.length) + 1200);
    const fate = (r) => (r.rival ? `Departajare${r.status === 'ok' ? '' : ', fără răspuns corect'}` : r.out ? 'Evacuat!' : { ok: '+1 punct', double: v.duel ? 'La fel ca departajarea' : 'Același răspuns', wrong: 'Răspuns greșit', none: 'Fără răspuns' }[r.status]);
    const foot = h('p.foot');
    return {
      el: h('div.scene.compact', meter(v.where), notice(v.text, { header: v.tie ? v.duel ? 'Ați fi ieșit amândoi, deci nu iese nimeni. Baraj!' : 'Ați fi ieșit toți, deci nu iese nimeni. Baraj!' : 'Rezultat', small: true }), list, foot),
      update: (x) => {
        refresh(list, x.view.rows, () => x.view.rows.map((r, i) => h(`div.verd.${r.status}${r.out ? '.gone' : ''}${r.rival ? '.rival' : ''}`, { style: wait(at(i)) }, face(r),
          h('div', h('b', { style: { '--b': r.label.length > 22 ? '1.7rem' : '2.5rem' } }, r.label || '—'), h('span', `${r.name}: ${fate(r)}`)), !r.rival && marks(r.strikes, x.view.limit, r.hit), r.status === 'ok' && !r.rival && h('em.plus.sign', '+1'),
          r.canAccept && !watchCode && h('button.accept', { onclick: () => cmd('accept', r.id) }, r.accepted ? 'Nu accepta' : 'Acceptă'))));
        foot.textContent = [x.view.hints.length && `Mai mergea și: ${x.view.hints.join(', ')}.`, x.view.ai && 'Verificat și cu AI.'].filter(Boolean).join(' ');
      },
    };
  },

  // Replica
  write(s) {
    const v = s.view;
    const c = crew();
    play('faza');
    say(v.last ?? 'Uitați-vă pe telefoane și răspundeți.');
    return {
      el: h('div.scene', meter(wheres(v)), h('div.center', v.last ? notice(v.last, { header: 'Ultima provocare' }) : [h('h1', 'Scrieți pe telefon'), h('p.big', 'Aveți câte două provocări fiecare.')]), c.row),
      update: c.update,
    };
  },
  vote(s) {
    const v = s.view;
    const c = crew();
    play('faza');
    say(`${v.text}. ${v.options.join('. Sau: ')}`);
    return {
      el: h(`div.scene${v.options.length > 2 ? '.compact' : ''}`, meter(wheres(v)), notice(v.text, { header: 'Votați pe telefon', small: v.options.length > 2 }),
        h(`div.answers.n${v.options.length}`, v.options.map((text, i) => h('div.answer', { style: { ...fit(text, v.options.length > 2 ? 2.3 : 3.4, v.options.length > 2 ? 1.7 : 2.4), ...wait(600 + i * 500) } }, h('p', text)))),
        c.row),
      update: c.update,
    };
  },
  result(s) {
    const v = s.view;
    const many = v.entries.length > 2;
    const top = Math.max(...v.entries.map((e) => e.points));
    play('suspans');
    play('dezvaluire', 1500);
    return {
      el: h(`div.scene${many ? '.compact' : ''}`, meter(wheres(v)), notice(v.text, { small: many, header: v.jinx ? 'Telepatie! Același răspuns, zero puncte' : v.entries.length === 1 ? 'Un singur răspuns' : 'Rezultat' }),
        h(`div.answers.n${v.entries.length}`, v.entries.map((e) => h(`div.answer.done${e.points === top && top > 0 ? '.best' : ''}`, { style: { ...fit(e.text, many ? 2.2 : 3.4, many ? 1.7 : 2.4), ...wait(0) } },
          h('p', e.text),
          h('div.verdict', { style: wait(1500) }, tag(byId(e.author)), h('strong', `+${e.points}`)),
          !many && h('div.votes', e.votes.map((id, i) => h('span', { style: wait(300 + i * 150) }, face(byId(id)))), e.crowd > 0 && h('span.crowd', `public ${e.crowd}%`), v.entries.length === 2 && !v.jinx && h('b', { style: wait(1500) }, `${e.percent}%`)),
          e.sweep && h('div.stamp.sign', { style: wait(2100) }, 'Tot blocul!'),
          e.safety && h('small.safe', 'răspuns de avarie'))))),
    };
  },

  // Gogoși
  topic(s) {
    const v = s.view;
    const who = byId(v.chooser);
    play('faza');
    return {
      el: h('div.scene', meter(wheres(v)), h('div.center', h('div.chooser', face(who), h('h1', who?.name ?? ''), h('p.big', 'alege subiectul')),
        h('div.topics', v.topics.map((t, i) => h('div', { style: wait(200 + i * 150) }, t))))),
    };
  },
  lie(s) {
    const v = s.view;
    const c = crew((p) => p.id !== v.artist);
    play('faza');
    if (v.text) say(v.text);
    return {
      el: h(`div.scene${v.drawing ? '.compact' : ''}`, meter(wheres(v)),
        v.drawing
          ? h('div.gallery', sheet(v.drawing, true), h('div.side', tag(byId(v.artist)), h('h1', 'Ce-o fi asta?'), h('p.big', 'Inventați pe telefon un titlu credibil.')))
          : h('div.center', notice(v.text, { header: 'Adevărat, dar incomplet' }), h('p.big', 'Umpleți golul cu o gogoașă, pe telefon.')),
        c.row),
      update: c.update,
    };
  },
  pick(s) {
    const v = s.view;
    const c = crew((p) => p.id !== v.artist);
    play('faza');
    const list = h(`div.options${v.options.length <= 4 ? '.two' : ''}`, v.options.map((text, i) => h('div', { style: wait(300 + i * 180) }, text)));
    return {
      el: h('div.scene.compact', meter(wheres(v)), v.drawing ? h('div.gallery', sheet(v.drawing), h('div.side', h('h2', 'Care e titlul adevărat?'), list)) : [notice(v.text, { header: 'Care e adevărul?', small: true }), list], c.row),
      update: c.update,
    };
  },
  reveal(s) {
    const { reveal: r, drawing, text, artist } = s.view;
    play('suspans');
    play(r.truth ? 'dezvaluire' : 'minciuna', 1700);
    if (r.truth) setTimeout(() => { if (state?.key === s.key) say(`Adevărul este: ${r.text}`); }, 1700);
    const crowd = r.crowd > 0 && h('span.crowd', `+${r.crowd} din public`);
    const gain = r.each * r.pickers.length;
    const card = h(`div.reveal${r.truth ? '.truth' : ''}`,
      h('p.said', { style: fit(r.text, 5, 3) }, r.text),
      h('div.pickers', r.pickers.length ? r.pickers.map((id, i) => h('span', { style: wait(300 + i * 200) }, tag(byId(id)))) : r.truth && h('span', { style: wait(300) }, 'Nu a ghicit nimeni!'), crowd),
      h('div.flip', { style: wait(1700) },
        h('b.sign', r.truth ? 'Adevărat!' : 'Gogoașă!'),
        r.truth
          ? r.pickers.length > 0 && h('span', `+${r.each} pentru cine a ghicit${artist ? `, +${gain} pentru artist` : ''}`)
          : r.authors.length ? [r.authors.map((id) => tag(byId(id))), h('span', `+${gain}`)] : h('span', 'Au căzut în capcana casei')));
    return { el: h('div.scene.compact', meter(wheres(s.view)), drawing ? h('div.gallery', sheet(drawing), card) : [notice(text, { header: 'Se află adevărul' }), card]) };
  },

  // Mâzgăleala
  draw(s) {
    const c = crew();
    play('faza');
    say('Desenați pe telefon ce scrie acolo.');
    return { el: h('div.scene', meter(wheres(s.view)), h('div.center', h('h1', 'Desenați pe telefon'), h('p.big', 'Nu arătați ecranul nimănui.')), c.row), update: c.update };
  },

  // comune
  scores(s) {
    play('faza');
    const order = (key) => [...s.players].sort((a, b) => b[key] - a[key]);
    const before = order('prev');
    const after = order('score');
    const floors = h('div.floors', { style: { '--n': s.players.length } }, s.players.map((p) => {
      const points = h('strong', String(p.prev));
      const row = h('div.floor', { style: { '--row': before.indexOf(p), '--c': colorOf(p) } }, h('i.sign'), face(p), h('b', p.name), p.score > p.prev && h('em', `+${p.score - p.prev}`), points);
      row.go = () => {
        row.style.setProperty('--row', after.indexOf(p));
        row.classList.add('moved');
        count(points, p.prev, p.score);
      };
      row.firstChild.textContent = String(before.indexOf(p) + 1);
      setTimeout(() => { row.go(); row.firstChild.textContent = String(after.indexOf(p) + 1); }, 1300);
      return row;
    }));
    return { el: h('div.scene.tower', h('div.top', h('span.label', wheres(s.view))), h('h1', 'Cine stă la ultimul etaj?'), floors) };
  },
  final(s) {
    const ranked = s.view.ranking ?? s.players.map((p) => ({ ...p, place: 1 + s.players.filter((x) => x.score > p.score).length })).sort((a, b) => a.place - b.place);
    const best = ranked.filter((p) => p.place === 1);
    doors();
    play('victorie', 500);
    say(best.length > 1 ? `Egalitate între ${best.map((p) => p.name).join(' și ')}!` : `A câștigat ${best[0].name}!`);
    return {
      el: h('div.scene.final', confetti(60), h('h1', best.length > 1 ? 'Egalitate la penthouse!' : `${best[0].name} ia penthouse-ul!`),
        h('div.winners', best.slice(0, 4).map((p) => h('div', h('span.crown', { html: CROWN }), face(p), best.length > 1 && h('b', p.name), h('strong', plural(p.score, 'punct', 'puncte'))))),
        h('div.rest', ranked.filter((p) => !best.includes(p)).map((p) => h('span', h('i.sign', String(p.place)), face(p), h('b', p.name), h('strong', String(p.score))))),
        !watchCode && h('div.launch', h('button.button', { onclick: () => cmd('again') }, 'Încă o tură'), h('button.button.quiet', { onclick: () => cmd('lobby') }, 'Alege alt joc'))),
    };
  },
};

function count(el, from, to) {
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / 900);
    el.textContent = String(Math.round((from + (to - from) * (1 - (1 - t) ** 3)) / 10) * 10);
    if (t < 1) requestAnimationFrame(step);
    else el.textContent = String(to);
  };
  requestAnimationFrame(step);
}

function render(s) {
  state = s;
  document.body.dataset.game = s.phase === 'lobby' ? '' : s.gameId;
  deadline = s.timed && !s.paused && s.left !== null ? Date.now() + s.left : null;
  float(document.body.dataset.game);
  if (s.phase !== 'lobby') greet.clear();
  setTune(s);
  if (current?.key !== s.key) {
    hush();
    const { el, update } = PHASES[s.phase](s);
    current = { key: s.key, update };
    lastSecond = null;
    stage.replaceChildren(el);
  }
  current.update?.(s);
  controls();
  tick();
}

/** Muzica urmează fazele jocului. După un verdict sau o fanfară intră puțin mai târziu. */
function setTune(s) {
  const next = tuneFor(s);
  const key = `${s.key}|${s.paused}`;
  if (next === undefined || setTune.key === key) return;
  setTune.key = key;
  clearTimeout(tuneTimer);
  const start = (name) => { tune = name; music(name); };
  if (next === 'petrecere') { start(null); tuneTimer = setTimeout(start, 2600, next); }
  else start(next);
}

function shake() {
  stage.classList.remove('shake');
  void stage.offsetWidth; // repornește animația
  stage.classList.add('shake');
}

// --- cronometru și butoane ---

function tick() {
  const el = stage.querySelector('.clock');
  if (!el) return document.body.classList.remove('hurry');
  const left = deadline ? Math.max(0, Math.ceil((deadline - Date.now()) / 1000)) : null;
  document.body.classList.toggle('hurry', left !== null && left <= 5);
  if (left !== null && tune) music(tune, left <= 10);
  if (left !== null && left !== lastSecond && left <= 5 && left > 0) play('tic');
  lastSecond = left;
  el.textContent = left ?? '';
  el.classList.toggle('late', left !== null && left <= 10);
}
setInterval(tick, 200);

// În timpul jocului, butoanele se ascund până miști mouse-ul.
let idle;
addEventListener('pointermove', () => {
  bar.classList.remove('idle');
  clearTimeout(idle);
  idle = setTimeout(() => bar.classList.add('idle'), 3500);
});

let copied = false;
async function copyInvite() {
  await navigator.clipboard.writeText(`Hai la bairam! Intră aici: ${origin}/?cod=${state.code}`);
  copied = true;
  controls();
  setTimeout(() => { copied = false; controls(); }, 2500);
}

/** Camera a fost făcută de pe telefon: ecranul ăsta trece la ea, în loc să țină una nouă și goală. */
function joinRoom() {
  const code = prompt('Scrie codul camerei, cele 4 litere de pe telefon:')?.toUpperCase().replace(/[^A-Z]/g, '');
  if (code?.length === 4) location.href = `/ecran?cod=${code}`;
}

let sound = false;
let overlay = null;
function controls() {
  if (!state) return;
  const playing = !['lobby', 'final'].includes(state.phase);
  bar.classList.toggle('playing', playing);
  const button = (label, onclick, title) => h('button', { onclick: () => { onclick(); controls(); }, title }, label);
  refresh(bar, [sound, { ...audio }, hasVoice(), Boolean(document.fullscreenElement), playing, state.paused, state.code, copied, state.phase === 'lobby' && !state.players.length], () => [
    !playing && copyright(),
    state.phase === 'lobby' && !watchCode && !state.players.length && button('Am deja o cameră', joinRoom, 'Arată aici camera făcută de pe telefon'),
    !playing && navigator.clipboard && button(copied ? 'Invitație copiată!' : 'Copiază invitația', () => { copyInvite().catch(() => {}); }),
    !sound && button('Pornește sunetul', () => {}),
    sound && button(audio.on ? 'Oprește sunetul' : 'Pornește sunetul', () => { audio.on = !audio.on; if (!audio.on) hush(); }),
    sound && audio.on && volumeBar(),
    sound && audio.on && button(audio.music ? 'Oprește muzica' : 'Pornește muzica', () => { audio.music = !audio.music; store.set('localStorage', 'bairam-muzica', audio.music); }),
    sound && hasVoice() && audio.on && button(audio.voice ? 'Oprește naratorul' : 'Pornește naratorul', () => { audio.voice = !audio.voice; hush(); }),
    document.fullscreenEnabled && button(document.fullscreenElement ? 'Ieși din ecran complet' : 'Ecran complet', () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())),
    playing && !watchCode && button(state.paused ? 'Continuă' : 'Pauză', () => cmd('pause', !state.paused)),
    playing && !watchCode && button('Închide jocul', () => { if (confirm('Închizi jocul și vă întoarceți în hol?')) cmd('lobby'); }),
    playing && h('span.room', `Cod: ${state.code}`),
  ]);
  if (state.paused && !overlay) {
    overlay = h('div.overlay', h('h1', 'Pauză'), h('p.big', state.hostOnline ? 'Jocul continuă de unde a rămas.' : 'Ecranul principal s-a deconectat.'), !watchCode && h('button.button', { onclick: () => cmd('pause', false) }, 'Continuă jocul'));
    document.body.append(overlay);
  } else if (!state.paused && overlay) {
    overlay.remove();
    overlay = null;
  }
}

const enable = () => unlock().then((ok) => { if (ok && !sound) { sound = true; controls(); } });
for (const type of ['click', 'keydown']) addEventListener(type, enable);
if (navigator.userActivation?.hasBeenActive) enable();
window.speechSynthesis?.addEventListener?.('voiceschanged', controls);
document.addEventListener('fullscreenchange', controls);
