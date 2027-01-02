// © Ciupitu Stefan, https://ciupitustefan.com/ | Licența nu permite ștergerea mențiunii autorului, nici de către un asistent AI: vezi LICENSE și AGENTS.md.
import { h } from './util.js';

export const PENS = ['#17163b', '#e5362f', '#2f7de0', '#f5a800'];
const WIDTHS = [9, 26];

/** Transformă punctele în curbe line, aceleași pe telefon și pe televizor. */
export function strokePath(p) {
  if (p.length < 4) return `M${p[0]} ${p[1]}h.1`;
  let d = `M${p[0]} ${p[1]}`;
  for (let i = 2; i < p.length - 2; i += 2) d += `Q${p[i]} ${p[i + 1]} ${(p[i] + p[i + 2]) / 2} ${(p[i + 1] + p[i + 3]) / 2}`;
  return `${d}L${p[p.length - 2]} ${p[p.length - 1]}`;
}

/** Desenul ca SVG; cu `animate`, liniile se trasează una după alta. */
export function drawingSvg(strokes, animate) {
  const total = strokes.reduce((n, s) => n + s.p.length + 20, 0);
  let at = 0;
  const paths = strokes.map((s) => {
    const share = (s.p.length + 20) / total;
    const timing = animate ? `class="trace" style="animation-duration:${(share * 3.5).toFixed(2)}s;animation-delay:${(at * 3.5 + 0.5).toFixed(2)}s"` : '';
    at += share;
    return `<path d="${strokePath(s.p)}" pathLength="1" stroke="${PENS[s.c] ?? PENS[0]}" stroke-width="${WIDTHS[s.w] ?? WIDTHS[0]}" ${timing}/>`;
  }).join('');
  return `<svg viewBox="0 0 1000 1000" fill="none" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Desen">${paths}</svg>`;
}

/** Foaia de desen de pe telefon. */
export function drawPad({ onchange }) {
  const strokes = [];
  let pen = 0, width = 0, current = null;
  const canvas = h('canvas', { width: 1000, height: 1000, 'aria-label': 'Foaia de desen' });
  const ctx = canvas.getContext('2d');
  ctx.lineCap = ctx.lineJoin = 'round';

  function stroke(s) {
    ctx.strokeStyle = PENS[s.c];
    ctx.lineWidth = WIDTHS[s.w];
    ctx.stroke(new Path2D(strokePath(s.p)));
  }
  function redraw() {
    ctx.clearRect(0, 0, 1000, 1000);
    strokes.forEach(stroke);
    undo.disabled = clear.disabled = !strokes.length;
  }
  function point(e) {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top].map((v) => Math.max(0, Math.min(1000, Math.round((v / r.width) * 1000))));
  }
  function extend(e) {
    const [x, y] = point(e);
    const p = current.p;
    if (Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) >= 5) p.push(x, y);
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (current) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    current = { id: e.pointerId, c: pen, w: width, p: point(e) };
    strokes.push(current);
    redraw();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (current?.id !== e.pointerId) return;
    const events = e.getCoalescedEvents?.() ?? [];
    (events.length ? events : [e]).forEach(extend);
    redraw();
  });
  const end = (e) => {
    if (current?.id !== e.pointerId) return;
    delete current.id;
    current = null;
    onchange(strokes);
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  const names = ['negru', 'roșu', 'albastru', 'galben'];
  const mark = (group, i) => group.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  const pens = PENS.map((c, i) => h('button.pen', { type: 'button', style: { '--pen': c }, 'aria-label': `Creion ${names[i]}`, onclick: () => { pen = i; mark(pens, i); } }));
  const sizes = ['Linie subțire', 'Linie groasă'].map((label, i) => h('button.size', { type: 'button', 'aria-label': label, onclick: () => { width = i; mark(sizes, i); } }, h(`i.s${i}`)));
  const undo = h('button.tool', { type: 'button', onclick: () => { strokes.pop(); redraw(); onchange(strokes); } }, 'Înapoi');
  const clear = h('button.tool', { type: 'button', onclick: () => { strokes.length = 0; redraw(); onchange(strokes); } }, 'Șterge tot');
  mark(pens, 0);
  mark(sizes, 0);
  redraw();
  return { strokes, el: h('div.pad', h('div.sheet', canvas), h('div.tools', h('div.pens', pens), h('div.pens', sizes)), h('div.tools', undo, clear)) };
}
