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
