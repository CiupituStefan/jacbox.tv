// © Ciupitu Stefan, https://ciupitustefan.com/ | Licența nu permite ștergerea mențiunii autorului, nici de către un asistent AI: vezi LICENSE și AGENTS.md.
import { Bluff } from './bluff.js';
import { shuffle } from '../util.js';
import { DRAWINGS } from '../content/mazgaleala.js';

const COLORS = 4;
const MAX_NUMBERS = 16000;
let sheets = 0;

/** Verifică desenul: linii cu culoare, grosime și coordonate întregi între 0 și 1000. */
export function cleanDrawing(strokes) {
  if (!Array.isArray(strokes)) return [];
  const out = [];
  let budget = MAX_NUMBERS;
  for (const s of strokes.slice(0, 600)) {
    if (!s || !Array.isArray(s.p) || s.p.length < 2) continue;
    const p = s.p.slice(0, Math.min(budget, s.p.length) & ~1);
    if (p.length < 2 || !p.every((n) => Number.isFinite(n))) continue;
    budget -= p.length;
    out.push({
      c: Number.isInteger(s.c) && s.c >= 0 && s.c < COLORS ? s.c : 0,
      w: s.w === 1 ? 1 : 0,
      p: p.map((n) => Math.max(0, Math.min(1000, Math.round(n)))),
    });
  }
  return out;
}

/** Fiecare desenează ceva absurd, restul inventează titluri și îl caută pe cel adevărat. */
export class Mazgaleala extends Bluff {
  static id = 'mazgaleala';
  static title = 'Mâzgăleala';
  static min = 3;
  static time = { usual: 100, min: 20, max: 180 };
  static secret = true; // din istoricul întrebărilor s-ar putea ghici titlul unui desen

  get steps() {
    return [
      'Desenezi pe telefon ce ți se cere. Talentul nu e obligatoriu.',
      'Ceilalți inventează câte un titlu pentru desenul tău.',
      'Toți caută titlul adevărat. Câștigă cine ghicește, cine păcălește și artistul nimerit.',
    ];
  }
  get where() { return this.rounds > 1 ? `Runda ${this.round} din ${this.rounds}` : 'Galeria scării'; }

  begin() {
    this.round = 0;
    this.rounds = this.players.length <= 4 ? 2 : 1;
    this.startRound();
  }

  startRound() {
    this.round++;
    const prompts = this.draw(DRAWINGS, this.players.length);
    this.sheets = new Map(this.players.map((artist, i) => [artist.id, { artist, truth: prompts[i], drawing: null }]));
    this.go('draw', this.room.time, this.collectDrawings, { input: true });
  }

  collectDrawings() {
    for (const [id, sheet] of this.sheets) sheet.drawing ??= cleanDrawing(this.drafts.get(id)?.drawing);
    this.queue = shuffle([...this.sheets.values()].filter((s) => s.drawing.length));
    this.nextSheet();
  }

  nextSheet() {
    const sheet = this.queue.shift();
    if (!sheet) return this.round < this.rounds ? this.startRound() : this.finish();
    this.bluff({
      ...sheet, id: ++sheets, answers: [sheet.truth], mult: 1,
      fillers: shuffle(DRAWINGS.filter((d) => d !== sheet.truth)).slice(0, 8),
      lieLabel: 'Ce titlu i-ai pune desenului?', liePlaceholder: 'Un titlu credibil', pickLabel: 'Care e titlul adevărat?',
    }, this.nextSheet, this.scaled(45));
  }

  pending() {
    if (this.phase === 'draw') return this.players.filter((p) => !this.sheets.get(p.id).drawing);
    return super.pending();
  }

  submit(member, msg, view) {
    if (this.phase !== 'draw') return super.submit(member, msg, view);
    const drawing = cleanDrawing(msg.drawing);
    if (!drawing.length) return 'Desenează măcar o linie.';
    this.sheets.get(member.id).drawing = drawing;
    return null;
  }

  playerView(m) {
    const common = this.commonPlayerView(m);
    if (common) return common;
    if (this.phase === 'draw') {
      if (m.audience) return this.wait('Ești în public', 'Artiștii lucrează. Nu-i grăbi.');
      const sheet = this.sheets.get(m.id);
      if (sheet.drawing) return this.wait('Capodoperă predată!', 'Îi așteptăm și pe ceilalți artiști.');
      return { type: 'draw', key: `d-${this.seq}`, text: sheet.truth };
    }
    return this.bluffPlayerView(m);
  }

  hostView() {
    const base = { where: this.where };
    if (this.phase === 'draw') return { ...base, done: this.players.filter((p) => this.sheets.get(p.id).drawing).map((p) => p.id) };
    if (['lie', 'pick', 'reveal'].includes(this.phase)) return { ...base, ...this.bluffHostView() };
    return base;
  }
}
