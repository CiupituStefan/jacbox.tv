import { Game } from './game.js';
import { capitalize, clean, hash, pick, shuffle } from '../util.js';
import { exact, find, same } from '../match.js';
import { DOMAINS, KNOWN, QUESTIONS } from '../content/evacuarea.js';

const LEVELS = ['ușor', 'mediu', 'greu'];
const PER_LEVEL = 5; // după atâtea întrebări se trece mai departe chiar dacă nu a ieșit nimeni
const MAX = 40;

/**
 * Cultură generală: fiecare scrie un răspuns corect la care nu s-a mai gândit nimeni.
 * Același răspuns ca altcineva, unul greșit sau niciunul înseamnă un X; la destule X-uri ești evacuat.
 */
export class Evacuarea extends Game {
  static id = 'evacuarea';
  static min = 2;
  static solo = true; // se poate juca doar de pe telefoane, fără ecran mare

  constructor(room) {
    super(room);
    this.limit = room.strikes;
    this.level = 1;
    this.onLevel = this.silent = this.ties = 0;
    this.domains = [];
    this.answers = new Map();
    for (const p of this.players) { p.strikes = 0; p.out = false; }
  }

  get alive() { return this.players.filter((p) => !p.out); }
  get canSkip() { return ['intro', 'verdict'].includes(this.phase); }
  get steps() {
    return [
      'Primiți toți aceeași întrebare și fiecare scrie un răspuns corect. Micile greșeli de scriere se iartă.',
      `Răspuns corect și diferit de al celorlalți: un punct. Răspuns greșit sau identic cu al altcuiva: ${this.limit === 1 ? 'ești evacuat' : 'un X'}.`,
      `${this.limit === 1 ? '' : `La ${this.limit} X ești evacuat. `}Când iese cineva, întrebările devin mai grele. Câștigă ultimul rămas.`,
    ];
  }

  begin() { this.showLevel(); }
  showLevel() {
    this.onLevel = 0;
    this.go('level', 3.5, this.ask);
  }

  ask() {
    const fresh = (list) => list.filter((q) => !this.room.used.has(hash(q.text)));
    const level = QUESTIONS.filter((q) => q.level === this.level);
    if (!fresh(level).length) for (const q of level) this.room.used.delete(hash(q.text));
    if (!this.domains.length) this.domains = shuffle(DOMAINS);
    // Domeniile vin pe rând; dacă unul s-a terminat la nivelul ăsta, îl sărim.
    const at = Math.max(0, this.domains.findIndex((d) => fresh(level).some((q) => q.domain === d)));
    const [domain] = this.domains.splice(at, 1);
    const options = fresh(level).filter((q) => q.domain === domain);
    this.question = pick(options.length ? options : fresh(level));
    this.markUsed(this.question.text);
    this.answers.clear();
    this.votes = new Set();
    this.extra = new Set();
    this.rulings = new Map();
    this.byAi = false;
    this.onLevel++;
    this.go('answer', this.level === 3 ? Math.max(20, 40 - 5 * (this.onLevel - 1)) : 40, this.judge, { input: true });
  }

  pending() { return this.alive.filter((p) => !this.answers.has(p)); }

  submit(member, msg) {
    const text = clean(msg.text, MAX);
    if (!text) return 'Scrie un răspuns.';
    this.answers.set(member, text);
    return null;
  }

  // --- „Skip”: dacă vrea majoritatea celor rămași, se schimbă întrebarea ---

  get voters() { return this.alive.filter((p) => this.room.isActive(p)); }
  get needed() { return Math.floor(this.voters.length / 2) + 1; }
  vote(member) {
    if (this.phase !== 'answer' || !this.alive.includes(member)) return;
    if (!this.votes.delete(member)) this.votes.add(member);
    if (this.voters.filter((p) => this.votes.has(p)).length < this.needed) return;
    this.onLevel--;
    this.go('skipped', 2.5, this.ask);
  }
  actions(member) {
    if (this.phase !== 'answer' || !this.alive.includes(member)) return [];
    const on = this.votes.has(member);
    return [{ c: 'vote', on, label: `${on ? 'Ai votat skip' : 'Skip'} (${this.votes.size} din ${this.needed})` }];
  }

  // --- verificarea răspunsurilor ---

  judge() {
    for (const p of this.alive) {
      const draft = !this.answers.has(p) && clean(this.drafts.get(p.id)?.text, MAX);
      if (draft) this.answers.set(p, draft);
    }
    const list = this.question.answers;
    const unsure = [];
    for (const [p, text] of this.answers) {
      const id = exact(list, text);
      if (id >= 0) this.rulings.set(p, { valid: true, id, label: list.labels[id] });
      else unsure.push(p);
    }
    const local = (p) => {
      const text = this.answers.get(p);
      const id = find(list, text, KNOWN);
      this.rulings.set(p, id >= 0 ? { valid: true, id, label: list.labels[id] } : { valid: false, id: -1, label: text });
    };
    if (!unsure.length || !this.room.judge) {
      unsure.forEach(local);
      return this.showVerdict();
    }
    // Întâi pornește cererea către AI; dacă nu vine la timp, hotărăște lista jocului.
    const accepted = [...new Set([...this.rulings.values()].map((r) => r.label))];
    const texts = unsure.map((p) => this.answers.get(p));
    this.go('check', 8, () => { unsure.forEach(local); this.showVerdict(); });
    const { seq } = this;
    this.room.judge({ text: this.question.text, texts, accepted }).then((results) => {
      if (this.room.game !== this || this.seq !== seq) return;
      if (results) {
        this.byAi = true;
        this.next = () => {
          unsure.forEach((p, i) => {
            const { valid, form } = results[i];
            const id = valid ? exact(list, form) : -1;
            this.rulings.set(p, { valid, id, label: id >= 0 ? list.labels[id] : valid ? form : texts[i] });
          });
          this.showVerdict();
        };
      }
      this.room.arm(50, () => this.advance()); // respectă pauza
    });
  }

  /** Calculează rezultatul rundei fără să schimbe nimic: administratorul mai poate accepta un răspuns. */
  evaluate() {
    const rows = this.alive.map((p) => {
      const r = this.rulings.get(p);
      if (!r) return { p, status: 'none', label: '' };
      const ok = r.valid || this.extra.has(p);
      return { p, r, status: ok ? 'ok' : 'wrong', label: r.label, text: this.answers.get(p) };
    });
    const ok = rows.filter((x) => x.status === 'ok');
    const twins = (a, b) => (a.r.id >= 0 && b.r.id >= 0 ? a.r.id === b.r.id : same(a.label, b.label));
    for (const x of ok) if (ok.some((y) => y !== x && twins(x, y))) x.status = 'double';
    for (const x of rows) {
      x.strikes = x.p.strikes + (x.status === 'ok' ? 0 : 1);
      x.out = x.strikes >= this.limit;
    }
    // Dacă ar ieși toți odată, nu iese nimeni: se joacă baraj.
    const tie = rows.every((x) => x.out);
    if (tie) for (const x of rows) { x.out = false; x.strikes = this.limit - 1; }
    const order = { ok: 0, double: 1, wrong: 2, none: 3 };
    rows.sort((a, b) => order[a.status] - order[b.status] || a.label.localeCompare(b.label, 'ro'));
    return { rows, tie };
  }

  showVerdict() {
    const taken = [...this.rulings.values()].map((r) => r.id);
    this.hints = shuffle(this.question.answers.labels.filter((_, i) => !taken.includes(i))).slice(0, 3);
    this.go('verdict', 12, this.commit);
  }

  accept(id) {
    const player = this.alive.find((p) => p.id === id);
    const ruling = player && this.rulings.get(player);
    if (this.phase !== 'verdict' || !ruling || ruling.valid) return;
    if (!this.extra.delete(player)) this.extra.add(player);
    this.room.arm(8000, () => this.advance());
  }

  commit() {
    const { rows, tie } = this.evaluate();
    for (const x of rows) {
      x.p.strikes = x.strikes;
      x.p.out = x.out;
      if (x.status === 'ok') this.award(x.p, 1);
    }
    this.silent = rows.every((x) => x.status === 'none') ? this.silent + 1 : 0;
    this.ties = tie ? this.ties + 1 : 0;
    // Trei baraje la rând înseamnă egalitate; trei întrebări fără niciun răspuns, că nu mai joacă nimeni.
    if (this.alive.length < 2 || this.silent >= 3 || this.ties >= 3) return this.finish();
    if (this.level < 3 && (rows.some((x) => x.out) || this.onLevel >= PER_LEVEL)) {
      this.level++;
      return this.showLevel();
    }
    this.ask();
  }

  // --- ce se vede ---

  get where() { return `${this.question.domain}, nivel ${LEVELS[this.level - 1]}`; }

  publicView() {
    const base = { level: LEVELS[this.level - 1], limit: this.limit, strikes: Object.fromEntries(this.players.map((p) => [p.id, p.strikes])), out: this.players.filter((p) => p.out).map((p) => p.id) };
    if (this.phase === 'intro') return { ...base, steps: this.steps };
    if (['answer', 'check', 'skipped'].includes(this.phase)) {
      return { ...base, where: this.where, text: this.question.text, done: [...this.answers.keys()].map((p) => p.id), votes: this.votes.size, needed: this.needed };
    }
    if (this.phase === 'verdict') {
      const { rows, tie } = this.evaluate();
      return {
        ...base, where: this.where, text: this.question.text, hints: this.hints.map(capitalize), ai: this.byAi, tie,
        rows: rows.map((x) => ({ id: x.p.id, name: x.p.name, avatar: x.p.avatar, color: x.p.color, status: x.status, label: capitalize(x.label), text: x.text, strikes: x.strikes, out: x.out, canAccept: Boolean(x.r && !x.r.valid), accepted: this.extra.has(x.p) })),
      };
    }
    return base;
  }
  hostView() { return this.publicView(); }

  playerView(m) {
    const key = `${this.phase}-${this.seq}`;
    const out = m.out && !m.audience;
    const v = this.publicView();
    if (this.phase === 'intro') return { type: 'rules', key, title: 'Evacuarea', steps: this.steps };
    if (this.phase === 'level') return this.wait(`Nivelul ${v.level}`, out ? 'Ești evacuat, dar poți urmări jocul.' : 'Pregătește-te!');
    if (this.phase === 'skipped') return this.wait('Skip!', 'Majoritatea vrea altă întrebare.');
    if (this.phase === 'check') return { type: 'question', key, label: v.where, text: v.text, note: 'Se verifică răspunsurile…' };
    if (this.phase === 'answer') {
      if (this.alive.includes(m) && !this.answers.has(m)) {
        return { type: 'write', key: `a-${this.seq}`, label: v.where, text: v.text, max: MAX, placeholder: 'Un răspuns la care nu se gândesc ceilalți' };
      }
      const note = m.audience ? 'Privești din public.' : out ? 'Ești evacuat, dar poți urmări jocul.' : `Ai răspuns: ${this.answers.get(m)}. Îi așteptăm pe ceilalți.`;
      return { type: 'question', key: `${key}-gata`, label: v.where, text: v.text, note };
    }
    if (this.phase === 'verdict') return { type: 'verdict', key, ...v };
    const ranking = [...this.players].sort((a, b) => b.score - a.score || a.strikes - b.strikes);
    const place = this.rank(m);
    return {
      type: 'final', key, title: m.audience ? 'S-a terminat!' : place === 1 ? (this.players.some((p) => p !== m && this.rank(p) === 1) ? 'Egalitate!' : 'Ai câștigat!') : `Locul ${place}`, text: '',
      ranking: ranking.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, color: p.color, score: p.score, place: this.rank(p), strikes: p.strikes, out: p.out })),
    };
  }
}
