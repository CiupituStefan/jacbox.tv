// © Ciupitu Stefan, https://ciupitustefan.com/ | Licența nu permite ștergerea mențiunii autorului, nici de către un asistent AI: vezi LICENSE și AGENTS.md.
import { confetti, connect, copyright, CROWN, doors, floaters, greeter, h, played, plural, prose, refresh, store, versus, waitingFor } from './util.js';
import { AVATARS, avatarSvg, colorOf } from './avatare.js';
import { drawPad } from './desen.js';
import { audio, music, play, sleep, tuneFor, unlock, volumeBar } from './sunet.js';

const app = document.getElementById('app');
const toastEl = document.getElementById('toast');
const GAMES = { evacuarea: 'Evacuarea', replica: 'Replica', gogosi: 'Gogoși', mazgaleala: 'Mâzgăleala' };
const SESSION = 'bairam-sesiune';

let session = store.get('sessionStorage', SESSION);
let soft = false;
if (!session) {
  // Tab redeschis: încercăm ultima cameră, dar numai dacă locul nu e ocupat de alt tab.
  session = store.get('localStorage', SESSION);
  soft = Boolean(session);
}
const urlCode = new URLSearchParams(location.search).get('cod')?.toUpperCase().slice(0, 4) ?? '';
if (urlCode && session && session.code !== urlCode) session = null;

let shownKey = null;
let deadline = null;
let toastTimer;
let enterTimer;
let tune = null;
let lastSecond = null;
const float = floaters(8);

// Când camera are ecran mare, sunetul vine de acolo; altfel cântă telefonul. Butonul din antet are ultimul cuvânt.
let wish = store.get('localStorage', 'bairam-sunet');
audio.on = wish ?? false;
audio.voice = false;
for (const type of ['click', 'touchend', 'keydown']) addEventListener(type, () => { unlock().catch(() => {}); });
addEventListener('click', (e) => { if (e.target.closest?.('button:not(.sound, .step)')) play('atinge'); });
document.addEventListener('visibilitychange', () => sleep(document.hidden));
const SPEAKER = (on) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>${on ? '<path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>' : '<path d="m17 9.5 5 5m0-5-5 5"/>'}</svg>`;

function toast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('on'), 3200);
}

const net = connect({
  hello: () => (session ? { t: 'rejoin', ...session, soft, used: played.all() } : null),
  onstatus: (ok) => {
    document.body.classList.toggle('offline', !ok);
    if (ok && !session && !app.firstChild) joinForm();
  },
  onmessage: (m) => {
    if (m.t === 'joined') {
      session = { code: m.code, token: m.token };
      soft = false;
      store.set('sessionStorage', SESSION, session);
      store.set('localStorage', SESSION, session);
      if (location.search) history.replaceState(null, '', '/');
    } else if (m.t === 'err') {
      if (session) {
        const quiet = soft;
        forget();
        joinForm(m.code); // camera încă există: codul e deja scris
        if (!quiet) toast(m.text);
      } else {
        toast(m.text);
        app.querySelectorAll('.home button').forEach((b) => { b.disabled = false; });
        app.querySelector('.join')?.dispatchEvent(new Event('input'));
      }
    } else if (m.t === 'gone') {
      forget();
      net.stop();
      app.replaceChildren(message('Ai ieșit din joc', m.reason, h('button.go', { onclick: () => location.reload() }, 'Intră din nou')));
      document.body.removeAttribute('data-game');
      music(null);
    } else if (m.t === 'note') {
      toast(m.text);
      app.querySelectorAll('[data-busy]').forEach((b) => { b.disabled = false; delete b.dataset.busy; });
    } else if (m.t === 'state') render(m);
  },
});

function forget() {
  session = null;
  soft = false;
  shownKey = null;
  deadline = null;
  greet.reset();
  store.del('sessionStorage', SESSION);
  store.del('localStorage', SESSION);
}

// --- intrarea ---

function joinForm(known = urlCode) {
  shownKey = 'join';
  document.body.removeAttribute('data-game');
  const code = h('input', { id: 'cod', value: known, maxLength: 4, autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, required: true, 'aria-describedby': 'cod-ajutor' });
  const name = h('input', { id: 'nume', value: store.get('localStorage', 'bairam-nume') ?? '', maxLength: 12, autocomplete: 'nickname', required: true });
  const button = h('button.go', { type: 'submit' }, 'Sună la interfon');
  const create = (e) => {
    if (!name.value.trim()) { name.focus(); return toast('Scrie-ți întâi numele.'); }
    store.set('localStorage', 'bairam-nume', name.value.trim());
    if (net.send({ t: 'create', name: name.value, used: played.all() })) e.target.disabled = true;
    else toast('Se reface conexiunea. Mai încearcă o dată.');
  };
  const ready = () => { button.disabled = !(code.value.length === 4 && name.value.trim()); };
  code.oninput = () => {
    code.value = code.value.toUpperCase().replace(/[^A-Z]/g, '');
    if (code.value.length === 4 && !name.value) name.focus();
  };
  ready();
  app.replaceChildren(
    h('main.home',
      h('h1.logo', h('span', 'Bairam'), h('small', 'la bloc')),
      h('form.join', {
        oninput: ready,
        onsubmit: (e) => {
          e.preventDefault();
          store.set('localStorage', 'bairam-nume', name.value.trim());
          if (net.send({ t: 'join', code: code.value, name: name.value, used: played.all() })) button.disabled = true;
          else toast('Se reface conexiunea. Mai încearcă o dată.');
        },
      },
      h('div.code', h('label', { htmlFor: 'cod' }, 'Codul camerei'), code, h('p', { id: 'cod-ajutor' }, 'Cele 4 litere primite de la prieteni')),
      h('div.name', h('label', { htmlFor: 'nume' }, 'Numele tău'), name),
      button),
      !known && h('button.go.quiet', { type: 'button', onclick: create }, 'Fă o cameră nouă'),
      h('p.host-link', 'Ai un televizor sau un laptop?', h('a', { href: '/ecran', onclick: (e) => { if (code.value.length === 4) e.currentTarget.href = `/ecran?cod=${code.value}`; } }, 'Deschide ecranul mare')),
      copyright()),
  );
  if (!matchMedia('(pointer: coarse)').matches) (known ? name : code).focus();
}

// --- jocul ---

function message(title, text, ...rest) {
  return h('div.wait', h('h2', title), text && h('p', text), rest);
}

function render(m) {
  latest = m;
  played.add(m.played);
  document.body.dataset.game = m.phase === 'lobby' ? '' : m.gameId;
  deadline = m.timed && m.left !== null && !m.paused ? Date.now() + m.left : null;

  let head = app.querySelector('header');
  if (!head) {
    app.replaceChildren(h('header'), h('main.play'), h('div.turn'), h('footer'));
    head = app.querySelector('header');
    shownKey = null;
  }
  audio.on = wish ?? !m.tv;
  float(document.body.dataset.game);
  refresh(head, [m.me, m.phase === 'lobby', m.code, audio.on], () => [
    h('span.who', { style: { '--c': colorOf(m.me) } }, h('span.face', { html: avatarSvg(m.me.avatar, colorOf(m.me)) }), h('b', m.me.name)),
    h('span.timer', { 'aria-hidden': 'true' }),
    h('span.end', h('span.score', m.me.audience ? 'public' : m.phase === 'lobby' ? m.code : `${m.me.score}`),
      h('button.sound', { type: 'button', 'aria-label': 'Sunet și volum', html: SPEAKER(audio.on), onclick: () => soundPanel(m) })),
  ]);
  tick();

  if (m.phase === 'lobby') greet.see(m.people);
  else greet.clear();

  const turn = app.querySelector('.turn');
  const list = m.turn?.length && !m.paused && m.screen.type !== 'draw' ? m.turn : null; // la desen, foaia are nevoie de tot ecranul
  turn.hidden = !list;
  turn.classList.toggle('small', ['write', 'choose'].includes(m.screen.type)); // cât scrii, lista stă restrânsă
  if (list) {
    const sent = list.filter((p) => p.done).length;
    if (sent > (turn.sent ?? 0) && turn.key === m.screen.key) play('pop');
    Object.assign(turn, { sent, key: m.screen.key });
    refresh(turn, [list, m.me.id], () => [h('p', waitingFor(list)), h('ul', list.map((p) => h(`li${p.done ? '.yes' : ''}${p.online ? '' : '.off'}`, { style: { '--c': colorOf(p) } },
      h('span.seat', face(p), h(`i.state${p.done ? '.yes' : ''}`, p.done ? '✓' : [h('u'), h('u'), h('u')])), h('div', h('b', p.id === m.me.id ? 'Tu' : p.name), h('small', p.done ? 'a trimis' : p.online ? 'se gândește' : 'deconectat')))))]);
  }

  const footer = app.querySelector('footer');
  const blind = m.paused && !m.hostOnline; // jocul cere ecran mare, dar nu mai e niciunul
  const pause = m.paused && (blind ? `Ecranul mare s-a închis. Deschideți-l din nou${m.canClose ? ' sau închide jocul și alege altul' : ''}.` : 'Joc pe pauză');
  refresh(footer, [pause, m.me.vip, m.canSkip, m.canClose, m.actions, m.phase, m.paused], () => [
    !m.paused && m.actions.map((a) => h('button.go.quiet', { type: 'button', 'aria-pressed': String(Boolean(a.on)), onclick: () => net.send({ t: 'cmd', c: a.c }) }, a.label)),
    pause && h('p.paused', pause),
    blind && screenButtons(m.code),
    m.paused && m.hostOnline && m.me.vip && h('button.go', { onclick: () => net.send({ t: 'cmd', c: 'pause', v: false }) }, 'Continuă jocul'),
    m.canSkip && !m.paused && h('button.go.quiet', { onclick: () => net.send({ t: 'cmd', c: 'skip' }) }, m.phase === 'intro' ? 'Sari peste explicații' : 'Mai departe'),
    m.canClose && m.phase !== 'final' && (!m.solo || m.paused || m.phase === 'verdict') && h(blind ? 'button.go.quiet' : 'button.link', { type: 'button', onclick: () => { if (confirm('Închizi jocul și vă întoarceți toți în hol?')) net.send({ t: 'cmd', c: 'lobby' }); } }, 'Închide jocul'),
    ['lobby', 'final'].includes(m.phase) && copyright(),
  ].flat());

  const s = m.screen;
  const main = app.querySelector('main');
  if (m.paused) music(null);
  else if (tune && m.phase !== 'final') music(tune);
  main.inert = Boolean(m.paused);
  // Ecranele cu răspunsuri nu se redesenează cât timp scrii la ele.
  const live = ['lobby', 'final', 'verdict'].includes(s.type);
  if (s.key === shownKey && !live) return;
  const fresh = s.key !== shownKey;
  shownKey = s.key;
  main.className = `play ${s.type}${fresh || main.classList.contains('enter') ? ' enter' : ''}`;
  refresh(main, live ? [s, m.me, m.taken, m.people, m.ai, m.min, m.gameId, m.slow, m.strikes, m.hostOnline, m.canStart, m.tv] : s, () => [SCREENS[s.type](s, m), (s.type === 'wait' || (s.type === 'lobby' && m.tv)) && !m.solo && watchLink(m.code)].flat());
  if (fresh) {
    clearTimeout(enterTimer);
    enterTimer = setTimeout(() => main.classList.remove('enter'), 4500);
    effects(m, s);
    scrollTo(0, 0);
    if (['write', 'choose', 'draw'].includes(s.type)) navigator.vibrate?.(60);
  }
}

/** Panoul de sunet: volum mai încet sau mai tare și pornit/oprit. Se închide când atingi în altă parte. */
let panel = null;
let latest = null;
function soundPanel(m) {
  if (panel) return closePanel();
  latest ??= m;
  const turn = (on) => {
    if (audio.on !== on) { wish = on; store.set('localStorage', 'bairam-sunet', on); render(latest); }
    toggle.textContent = audio.on ? 'Oprește sunetul' : 'Pornește sunetul';
  };
  const toggle = h('button.go.quiet', { type: 'button', onclick: () => turn(!audio.on) });
  panel = h('div.sound-panel', { role: 'group', 'aria-label': 'Sunet' }, h('b', 'Volum'), volumeBar((level) => turn(level > 0)), toggle);
  turn(audio.on);
  document.body.append(panel);
}
function closePanel() { panel?.remove(); panel = null; }
addEventListener('pointerdown', (e) => { if (panel && !panel.contains(e.target) && !e.target.closest?.('.sound')) closePanel(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') closePanel(); });

/** Sunetul și vibrația potrivite pentru ecranul care tocmai a apărut. */
function effects(m, s) {
  const next = tuneFor(m);
  if (next !== undefined) { tune = next; music(next === 'petrecere' ? null : next); }
  if (s.type === 'verdict') {
    play('suspans');
    s.rows.forEach((r, i) => {
      if (r.id !== m.me.id) return play('pop', at(i));
      play(r.out ? 'evacuat' : r.hit ? 'gresit' : r.status === 'ok' && !r.rival ? 'corect' : 'pop', at(i));
      if (r.hit) setTimeout(() => navigator.vibrate?.(r.out ? [120, 60, 300] : 150), at(i));
    });
    if (s.tie) play('baraj', at(s.rows.length));
  } else if (m.phase === 'level') {
    doors();
    play(m.duel ? 'finala' : 'lift');
  } else if (m.phase === 'skipped') play('skip');
  else if (s.type === 'final') {
    doors();
    play('victorie', 500);
    setTimeout(() => { if (shownKey === s.key) music('petrecere'); }, 2600);
  } else if (['write', 'choose', 'draw', 'rules'].includes(s.type)) play('faza');
}
const at = (i) => 600 + i * 380; // răspunsurile se dezvăluie pe rând
const wait = (ms) => ({ '--d': `${ms}ms` });

function answer(key, data, button) {
  if (!net.send({ t: 'in', key, ...data })) return toast('Se reface conexiunea. Mai încearcă o dată.');
  play('trimis');
  if (button) { button.disabled = true; button.dataset.busy = '1'; }
}

/** Trimite un link prin WhatsApp, Messenger etc.; dacă telefonul nu știe, îl copiază. */
async function share(url, text, copied, failed) {
  try {
    if (navigator.share) return await navigator.share({ title: 'Bairam la Bloc', text, url });
    await navigator.clipboard.writeText(`${text} ${url}`);
    toast(copied);
  } catch (e) {
    if (e.name !== 'AbortError') toast(failed);
  }
}
const invite = (code) => share(`${location.origin}/?cod=${code}`, 'Hai la bairam! Intră aici:', 'Invitația e copiată. Trimite-o prietenilor.', `Trimite-le codul: ${code}`);

/** Pornește ecranul mare pentru camera asta: pe alt dispozitiv, cu linkul trimis, sau chiar aici. */
const screenButtons = (code) => [
  h('button.go', { type: 'button', onclick: () => share(`${location.origin}/ecran?cod=${code}`, 'Deschide ecranul mare pe laptop sau televizor:', 'Linkul e copiat. Deschide-l pe laptop sau televizor.', `Pe laptop deschide ${location.host}/ecran?cod=${code}`) }, 'Trimite linkul ecranului mare'),
  h('a.go.quiet', { href: `/ecran?cod=${code}`, target: '_blank', rel: 'noopener' }, 'Deschide-l pe dispozitivul ăsta'),
];

const greet = greeter((p) => [face(p), h('div', h('b', p.name), h('span', `a intrat! E ${AVATARS[p.avatar][0]}.`))], () => { play('interfon'); navigator.vibrate?.(40); });
const face = (p) => h('span.face', { style: { '--c': colorOf(p) }, html: avatarSvg(p.avatar, colorOf(p)) });
/** X-urile strânse, din câte ai voie. */
const marks = (n, limit, hit) => h('span.marks', { 'aria-label': `${n} din ${limit} X` }, Array.from({ length: limit }, (_, i) => h(`i${i < n ? '.on' : ''}${hit && i === n - 1 ? '.hit' : ''}`, '✕')));

/** Pentru cine joacă de la distanță și nu are televizorul în față. */
const watchLink = (code) => h('p.host-link', 'Nu vezi ecranul mare?', h('a', { href: `/ecran?cod=${code}`, target: '_blank', rel: 'noopener' }, 'Deschide-l aici, în alt tab'));

let draftTimer;
function draft(key, data) {
  clearTimeout(draftTimer);
  draftTimer = setTimeout(() => net.send({ t: 'in', key, draft: true, ...data() }), 500);
}

const SCREENS = {
  lobby(s, m) {
    if (m.me.audience) return message('Ești în public', 'Camera are deja 8 jucători. Poți vota de pe margine.');
    const vip = m.me.vip;
    const need = m.min - m.count;
    const blind = !m.hostOnline;
    const canInvite = (navigator.share || navigator.clipboard) && !['localhost', '127.0.0.1'].includes(location.hostname);
    return [
      h('section.invite', h('p', 'Codul camerei'), h('b.sign', m.code), canInvite && h('button.go', { type: 'button', onclick: () => invite(m.code) }, 'Invită prieteni'),
        h('p.hint', m.count === 1 ? 'Deocamdată ești doar tu în cameră.' : `Sunteți ${m.count} în cameră:`),
        h('ul.people', m.people.map((p) => h(`li${p.online ? '' : '.off'}`, { style: { '--c': colorOf(p) } }, face(p), h('div', h('b', p.name), h('small', p.online ? `${AVATARS[p.avatar][0]}${p.id === m.me.id ? ' (tu)' : ''}` : 'deconectat')),
          m.me.vip && !p.online && h('button.kick', { type: 'button', 'aria-label': `Scoate din cameră: ${p.name}`, onclick: () => net.send({ t: 'cmd', c: 'kick', v: p.id, offline: true }) }, 'Scoate'))))),
      h('section', h('h2', 'Alege-ți vecinul'),
        h('div.avatars', AVATARS.map(([name], i) => h('button', {
          type: 'button', disabled: m.taken.includes(i), 'aria-pressed': String(m.me.avatar === i), 'aria-label': name, title: name,
          style: { '--c': colorOf(m.me) }, html: avatarSvg(i, colorOf(m.me)), onclick: () => net.send({ t: 'cmd', c: 'avatar', v: i }),
        })))),
      vip ? h('section.admin',
        h('h2', 'Ești administratorul scării'),
        h('div.games', { role: 'group', 'aria-label': 'Alege jocul' }, Object.entries(GAMES).map(([id, name]) => h('button', {
          type: 'button', 'data-game': id, 'aria-pressed': String(m.gameId === id), onclick: () => net.send({ t: 'cmd', c: 'game', v: id }),
        }, name, h('small', id === 'evacuarea' ? 'pe telefoane' : 'cu ecran mare')))),
        blind && h('div.need', h('p', `${GAMES[m.gameId]} se joacă cu un ecran mare: întrebările și voturile apar pe laptop sau televizor. Deschide acolo linkul ăsta și jocul poate porni.`), screenButtons(m.code)),
        m.solo && h('div.limit', { role: 'group', 'aria-label': 'Câte X-uri până la evacuare' }, h('span', 'Ești evacuat la'), [1, 2, 3].map((n) => h('button', {
          type: 'button', 'aria-pressed': String(m.strikes === n), onclick: () => net.send({ t: 'cmd', c: 'strikes', v: n }),
        }, `${n} X`))),
        h('label.check', h('input', { type: 'checkbox', checked: m.slow, onchange: (e) => net.send({ t: 'cmd', c: 'slow', v: e.target.checked }) }), 'Mai mult timp de gândire'),
        !blind && h('button.go', { type: 'button', disabled: !m.canStart, onclick: () => net.send({ t: 'cmd', c: 'start' }) }, 'Pornește jocul'),
        m.solo && !m.ai && h('p.hint.faint', 'Răspunsurile se verifică doar după listele jocului. ', h('a', { href: '/ai', target: '_blank', rel: 'noopener' }, 'De ce nu merge AI-ul?')),
        h('p.hint', m.canStart ? 'Pornește când au intrat toți.' : need > 0 ? `Mai trebuie ${plural(need, 'jucător', 'jucători')} pentru ${GAMES[m.gameId]}.` : blind ? 'Butonul de pornire apare când se deschide ecranul mare.' : 'Așteptăm să revină cine s-a deconectat.'))
        : h('p.hint', 'Ești înăuntru! Administratorul pornește jocul când sunteți toți.'),
    ];
  },

  wait: (s) => message(s.title, s.text, s.vs && versus(s.vs, face)),

  rules: (s) => [h('h2', s.title), h('ol.steps', s.steps.map((text, i) => h('li', { style: wait(200 + i * 250) }, text)))],

  question: (s) => [h('p.label', s.label), h('p.notice', s.text), h('p.hint', s.note)],

  verdict(s, m) {
    const fate = (r) => (r.rival ? `Departajare${r.status === 'ok' ? '' : ', fără răspuns corect'}` : r.out ? 'Evacuat!' : r.status === 'ok' ? '+1 punct' : r.status === 'double' ? (s.duel ? 'La fel ca departajarea' : 'Același răspuns') : r.status === 'none' ? 'Fără răspuns' : 'Răspuns greșit');
    return [
      h('p.label', s.where), h('p.notice.small', s.text),
      s.tie && h('p.hint', `Ați fi ieșit ${s.duel ? 'amândoi' : 'toți'} odată, așa că nu iese nimeni. Baraj!`),
      h('ul.rows', s.rows.map((r, i) => h(`li.${r.status}${r.out ? '.gone' : ''}${r.rival ? '.rival' : ''}${r.id === m.me.id ? '.mine' : ''}`, { style: wait(at(i)) }, face(r),
        h('div', h('b', r.label || '—'), h('small', `${r.name}: ${fate(r)}`)), !r.rival && marks(r.strikes, s.limit, r.hit),
        r.canAccept && m.me.vip && h('button.link', { type: 'button', onclick: () => net.send({ t: 'cmd', c: 'accept', v: r.id }) }, r.accepted ? 'Nu accepta, e greșit' : 'Acceptă, e corect')))),
      s.hints.length > 0 && h('p.hint', `Mai mergea și: ${s.hints.join(', ')}.`),
      s.ai && h('p.hint.faint', 'Răspunsuri verificate și cu AI.'),
    ];
  },

  final: (s, m) => message(s.title, s.text, /câștigat|Egalitate/.test(s.title) && [confetti(30), h('div.champion', h('span.crown', { html: CROWN }), face(m.me))], s.ranking && h('ol.ranking', s.ranking.map((p, i) => h(`li${p.id === m.me.id ? '.mine' : ''}`, { style: wait(700 + i * 150) }, h('i.sign', String(p.place)), face(p), h('b', p.name), h('strong', plural(p.score, 'punct', 'puncte'))))), m.me.vip && h('div.stack',
    h('button.go', { onclick: () => net.send({ t: 'cmd', c: 'again' }) }, 'Încă o tură'),
    h('button.go.quiet', { onclick: () => net.send({ t: 'cmd', c: 'lobby' }) }, 'Alege alt joc'))),

  write(s) {
    const input = h('textarea', { id: 'raspuns', maxLength: s.max, rows: 2, placeholder: s.placeholder ?? '', autocomplete: 'off', enterKeyHint: 'send' });
    const left = h('span.left', String(s.max));
    const go = h('button.go', { type: 'submit', disabled: true }, 'Trimite');
    const changed = () => {
      input.value = input.value.replace(/\n/g, ' ');
      left.textContent = s.max - input.value.length;
      go.disabled = !input.value.trim();
      draft(s.key, () => ({ text: input.value }));
    };
    input.oninput = changed;
    const send = () => { clearTimeout(draftTimer); answer(s.key, { text: input.value }, go); };
    input.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); if (!go.disabled) send(); } };
    let tip = 0;
    return h('form', { onsubmit: (e) => { e.preventDefault(); send(); } },
      h('label', { htmlFor: 'raspuns' }, s.label),
      s.text && h('p.notice', prose(s.text)),
      h('div.field', input, left), go,
      s.safety && h('button.link', { type: 'button', onclick: (e) => { clearTimeout(draftTimer); answer(s.key, { safety: true }, e.currentTarget); } }, 'Răspuns de avarie (jumătate din puncte)'),
      s.suggestions && h('button.link', { type: 'button', onclick: () => { input.value = s.suggestions[tip++ % s.suggestions.length]; changed(); } }, 'Dă-mi o idee'));
  },

  choose(s) {
    const picked = new Set();
    const go = s.max > 1 && h('button.go', { type: 'button', disabled: true, onclick: () => { answer(s.key, { picks: [...picked] }, go); } }, 'Trimite voturile');
    const buttons = s.options.map((o) => h('button.option', {
      type: 'button', disabled: o.mine, 'aria-pressed': s.max > 1 ? 'false' : undefined,
      onclick: (e) => {
        const b = e.currentTarget;
        if (s.max === 1) {
          if (picked.size) return;
          picked.add(o.id);
          b.classList.add('on');
          if (!net.send({ t: 'in', key: s.key, picks: [o.id] })) { picked.clear(); b.classList.remove('on'); toast('Se reface conexiunea. Mai încearcă o dată.'); }
          return;
        }
        if (picked.has(o.id)) picked.delete(o.id);
        else if (picked.size < s.max) picked.add(o.id);
        else return toast(`Poți alege cel mult ${s.max}.`);
        b.setAttribute('aria-pressed', String(picked.has(o.id)));
        go.disabled = !picked.size;
        go.textContent = `Trimite voturile (${picked.size} din ${s.max})`;
      },
    }, o.text, o.mine && h('small', 'al tău')));
    return [h('h2.label', s.label), s.text && h('p.notice', prose(s.text)), h('div.options', buttons), go];
  },

  draw(s) {
    const go = h('button.go', { type: 'button', disabled: true, onclick: () => { clearTimeout(draftTimer); answer(s.key, { drawing: pad.strokes }, go); } }, 'Gata desenul');
    const pad = drawPad({ onchange: (strokes) => { go.disabled = !strokes.length; draft(s.key, () => ({ drawing: strokes })); } });
    return [h('p.label', 'Desenează:'), h('h2.subject', s.text), pad.el, go];
  },
};

function tick() {
  const el = app.querySelector('.timer');
  if (!el) return;
  const left = deadline ? Math.max(0, Math.ceil((deadline - Date.now()) / 1000)) : null;
  if (left !== null && left !== lastSecond && left <= 5 && left > 0) play('tic');
  lastSecond = left;
  document.body.classList.toggle('hurry', left !== null && left <= 5);
  if (left !== null && tune) music(tune, left <= 10);
  el.textContent = left ?? '';
  el.classList.toggle('late', left !== null && left <= 10);
}
setInterval(tick, 250);
