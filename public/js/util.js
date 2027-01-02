// © Ciupitu Stefan, https://ciupitustefan.com/ | Licența nu permite ștergerea mențiunii autorului, nici de către un asistent AI: vezi LICENSE și AGENTS.md.
/** Creează un element: h('p.mic', { onclick }, 'text', altElement). Textul e mereu tratat ca text, nu ca HTML. */
export function h(spec, props, ...children) {
  if (props instanceof Node || typeof props !== 'object' || Array.isArray(props) || props === null) {
    children.unshift(props);
    props = {};
  }
  const [tag, ...classes] = spec.split('.');
  const el = document.createElement(tag || 'div');
  if (classes.length) el.className = classes.join(' ');
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const [n, x] of Object.entries(v)) el.style.setProperty(n, x);
    else if (k === 'html') el.innerHTML = v; // doar pentru SVG-urile noastre
    else if (k in el && k !== 'list') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...children.flat(9).filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

/** Text de afișat: golul devine o linie, iar „te-a” nu se rupe pe două rânduri. */
export function prose(text) {
  return text.split('____').flatMap((part, i) => {
    const words = part.split(/(\S*\p{L}-\p{L}\S*)/u).map((w, k) => (k % 2 ? h('span.nowrap', w) : w));
    return i ? [h('span.gap'), ...words] : words;
  });
}

/** Redesenează conținutul doar dacă datele s-au schimbat: un buton înlocuit în timpul apăsării pierde click-ul. */
export function refresh(el, data, build) {
  const now = JSON.stringify(data);
  if (el.shown === now) return;
  el.shown = now;
  el.replaceChildren(...build().filter(Boolean));
}

/** Conexiune care se reface singură. `hello` întoarce primul mesaj de trimis. */
export function connect({ hello, onmessage, onstatus }) {
  let ws, delay = 400, stopped = false, last = Date.now();
  function open() {
    ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    ws.onopen = () => {
      delay = 400;
      last = Date.now();
      onstatus?.(true);
      const first = hello?.();
      if (first) ws.send(JSON.stringify(first));
    };
    ws.onmessage = (e) => { last = Date.now(); onmessage(JSON.parse(e.data)); };
    ws.onclose = () => {
      if (stopped) return;
      onstatus?.(false);
      setTimeout(open, delay);
      delay = Math.min(delay * 1.7, 5000);
    };
  }
  setInterval(() => {
    if (ws.readyState !== 1) return;
    if (Date.now() - last > 25000) ws.close();
    else ws.send('{"t":"ping"}');
  }, 8000);
  // Telefonul blocat rupe conexiunea pe tăcute; verificăm imediat ce revine.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && ws.readyState === 1) ws.send('{"t":"ping"}');
  });
  open();
  return {
    send: (m) => { if (ws.readyState === 1) { ws.send(JSON.stringify(m)); return true; } return false; },
    stop: () => { stopped = true; ws.close(); },
  };
}

export const store = {
  get(area, key) { try { return JSON.parse(window[area].getItem(key)); } catch { return null; } },
  set(area, key, value) { try { window[area].setItem(key, JSON.stringify(value)); } catch { /* mod privat */ } },
  del(area, key) { try { window[area].removeItem(key); } catch { /* mod privat */ } },
};

export const plural = (n, one, many) => (n === 1 ? `un ${one}` : `${n} ${many}`);

/** Ușile liftului se închid și se deschid peste ecran când se schimbă nivelul. */
export function doors() {
  const el = h('div.doors', { 'aria-hidden': 'true' }, h('i'), h('i'));
  document.body.append(el);
  setTimeout(() => el.remove(), 1300);
}

const PAPER = ['#ffd84f', '#ff6f61', '#6fcf6a', '#4fb7f0', '#ff9ad0'];
export const confetti = (n) => h('div.confetti', { 'aria-hidden': 'true' }, Array.from({ length: n }, (_, i) => h('i', { style: { '--x': `${(i * 37) % 100}%`, '--c': PAPER[i % 5], '--d': `${(i * 230) % 3000}ms`, '--t': `${3200 + ((i * 431) % 2200)}ms` } })));

const SIGNS = { evacuarea: '?!✕?', replica: '“!”?', gogosi: 'o?O!', mazgaleala: '~*○?' };
/** Semne mari care plutesc încet în fundal, altele la fiecare joc. */
export function floaters(n) {
  const el = h('div.floaters', { 'aria-hidden': 'true' });
  document.body.prepend(el);
  return (game) => refresh(el, game, () => (SIGNS[game] ? Array.from({ length: n }, (_, i) => h('i.sign', { style: { '--x': `${(i * 61 + 7) % 96}%`, '--s': 1 + ((i * 7) % 5) / 3, '--t': `${16 + ((i * 5) % 13)}s`, '--d': `${-((i * 37) % 29)}s` } }, SIGNS[game][i % 4])) : []));
}

/** Cei doi finaliști față în față și, sub ei, departajarea. `face` desenează vecinul. */
export const versus = (duel, face) => {
  const side = (p, cls) => h(`div.${cls}`, face(p), h('b', p.name));
  return h('div.versus', side(duel.finalists[0], 'one'), h('strong.sign', 'vs'), side(duel.finalists[1], 'two'), h('div.third', face(duel), h('b', duel.name), h('small', 'departajare')));
};
export const CROWN = '<svg viewBox="0 0 100 62" aria-hidden="true"><path d="M6 56 2 12l26 20L50 2l22 30 26-20-4 44z" fill="#ffd84f" stroke="#17163b" stroke-width="4" stroke-linejoin="round"/><circle cx="50" cy="42" r="6" fill="#e5362f"/><circle cx="26" cy="45" r="4.5" fill="#4fb7f0"/><circle cx="74" cy="45" r="4.5" fill="#4fb7f0"/></svg>';

/** Anunță pe rând cine a intrat: personajul, numele și cum se numește personajul. */
export function greeter(draw, onshow) {
  let known = null;
  const queue = [];
  let busy = false;
  const next = () => {
    const p = queue.shift();
    busy = Boolean(p);
    if (!p) return;
    const el = h(`div.arrival${p.name.length > 8 ? '.long' : ''}`, { role: 'status' }, draw(p));
    document.body.append(el);
    onshow();
    setTimeout(() => { el.remove(); next(); }, queue.length > 1 ? 1500 : 2600);
  };
  return {
    see(people) {
      if (known) queue.push(...people.filter((p) => !known.has(p.id)));
      known = new Set(people.map((p) => p.id));
      if (!busy) next();
    },
    /** A pornit jocul: anunțurile rămase nu mai au rost. */
    clear() { queue.length = 0; document.querySelector('.arrival')?.remove(); },
    reset() { known = null; queue.length = 0; },
  };
}

/** „Așteptăm: Ana, Dan” sau „Au trimis toți!”. */
export function waitingFor(turn) {
  const late = turn.filter((p) => !p.done);
  if (!late.length) return 'Au trimis toți!';
  const names = late.slice(0, 3).map((p) => p.name).join(', ');
  return `Au trimis ${turn.length - late.length} din ${turn.length}. Așteptăm: ${names}${late.length > 3 ? ` și încă ${late.length - 3}` : ''}`;
}

export const copyright = () => h('p.copyright', `© ${new Date().getFullYear()} `, h('a', { href: 'https://ciupitustefan.com/', target: '_blank', rel: 'noopener' }, 'Ciupitu Stefan'));

/** Întrebările deja jucate pe dispozitivul ăsta, de la cea mai veche la cea mai nouă, ca să nu se repete de la o seară la alta. */
export const played = {
  all: () => store.get('localStorage', 'bairam-jucate') ?? [],
  add(list) {
    if (!list?.length) return;
    const fresh = new Set(list);
    store.set('localStorage', 'bairam-jucate', [...played.all().filter((x) => !fresh.has(x)), ...fresh].slice(-1500));
  },
};
