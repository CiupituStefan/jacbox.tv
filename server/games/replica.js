// © Ciupitu Stefan, https://ciupitustefan.com/ | Licența nu permite ștergerea mențiunii autorului, nici de către un asistent AI: vezi LICENSE și AGENTS.md.
import { Game, look } from './game.js';
import { clean, normalize, pick, shuffle } from '../util.js';
import { PROMPTS, FINAL_PROMPTS, SAFETY } from '../content/replica.js';

const MAX = 60;

/** Doi jucători răspund la aceeași provocare, restul votează replica mai bună. */
export class Replica extends Game {
  static id = 'replica';
  static title = 'Replica';
  static min = 3;
  static time = { usual: 95, min: 20, max: 170 };

  get steps() {
    return [
      'Primești pe telefon întrebări și propoziții la care să răspunzi.',
      'Tu și un vecin răspundeți la aceeași. Ceilalți votează replica mai bună.',
      'Runda a doua valorează dublu, iar în finală răspund toți la aceeași provocare.',
    ];
  }
  get where() { return this.round === 3 ? 'Finala' : `Runda ${this.round}${this.round === 2 ? ', puncte duble' : ''}`; }

  begin() { this.startRound(1); }

  startRound(round) {
    this.round = round;
    const everyone = shuffle(this.players);
    if (round === 3) {
      this.duels = [{ text: this.fill(this.draw(FINAL_PROMPTS, 1)[0], []), authors: everyone }];
    } else {
      this.duels = this.draw(PROMPTS, everyone.length).map((text, i) => {
        const authors = [everyone[i], everyone[(i + 1) % everyone.length]];
        return { text: this.fill(text, authors), authors };
      });
    }
    this.duels.forEach((d, i) => {
      d.id = `${round}-${i}`;
      d.entries = d.authors.map((author) => ({ author, text: null, safety: false, votes: [], points: 0 }));
    });
    this.go('write', round === 3 ? this.scaled(60) : this.room.time, this.collect, { input: true });
  }

  /** {nume} devine un jucător din cameră, de preferat unul care nu răspunde la întrebare. */
  fill(text, authors) {
    const others = this.players.filter((p) => !authors.includes(p));
    return text.replaceAll('{nume}', pick(others.length ? others : this.players).name);
  }

  todo(player) {
    return this.duels.flatMap((d) => d.entries.filter((e) => e.author === player && e.text === null).map((e) => ({ d, e })));
  }

  collect() {
    for (const p of this.players) {
      const draft = this.drafts.get(p.id);
      const next = this.todo(p)[0];
      const text = clean(draft?.text, MAX);
      if (next && text) next.e.text = text;
    }
    this.queue = shuffle(this.duels);
    this.nextDuel();
  }

  nextDuel() {
    const duel = this.queue.shift();
    if (!duel) return this.scores(this.round < 3 ? () => this.startRound(this.round + 1) : this.finish);
    this.duel = duel;
    duel.entries = shuffle(duel.entries.filter((e) => e.text));
    duel.votes = new Map();
    if (!duel.entries.length) return this.nextDuel();
    duel.jinx = this.round < 3 && duel.entries.length === 2
      && normalize(duel.entries[0].text) === normalize(duel.entries[1].text);
    if (duel.entries.length === 1 || duel.jinx) return this.tally();
    this.go('vote', this.scaled(this.round === 3 ? 35 : 20), this.tally, { input: true });
  }

  /** Câte voturi are de dat fiecare: unul la dueluri, până la trei în finală. */
  picks(member) {
    if (this.round < 3) return 1;
    return Math.min(3, this.duel.entries.filter((e) => e.author !== member).length);
  }

  canVote(member) {
    if (this.round < 3) return !this.duel.entries.some((e) => e.author === member);
    return this.picks(member) > 0;
  }

  tally() {
    const { entries, votes, jinx } = this.duel;
    const crowd = this.audience.filter((m) => votes.has(m.id));
    const crowdVotes = crowd.reduce((n, m) => n + votes.get(m.id).length, 0);
    for (const e of entries) {
      e.votes = this.players.filter((p) => votes.get(p.id)?.includes(entries.indexOf(e)));
      const fromCrowd = crowd.filter((m) => votes.get(m.id).includes(entries.indexOf(e))).length;
      // Tot publicul la un loc cântărește cât un singur jucător.
      e.crowd = crowdVotes ? fromCrowd / crowdVotes : 0;
      e.weight = e.votes.length + e.crowd * (this.round === 3 ? 3 : 1);
    }
    const total = entries.reduce((n, e) => n + e.weight, 0);
    const pool = this.round === 3 ? 1500 * this.players.length : 1000 * this.round;
    for (const e of entries) {
      const share = entries.length === 1 ? 1 : total ? e.weight / total : 0;
      e.percent = Math.round(share * 100);
      e.sweep = !jinx && entries.length === 2 && this.round < 3 && share === 1 && e.votes.length >= 2;
      e.points = jinx ? 0 : Math.round((pool * share * (e.safety ? 0.5 : 1)) / 10) * 10 + (e.sweep ? 250 * this.round : 0);
      // În finală, cine a rămas singur cu un răspuns nu ia toată oala.
      if (this.round === 3 && entries.length === 1) e.points = 1500;
      this.award(e.author, e.points);
    }
    if (this.round === 3) entries.sort((a, b) => b.points - a.points);
    this.go('result', this.round === 3 ? 14 : 8, this.nextDuel);
  }

  pending() {
    if (this.phase === 'write') return this.players.filter((p) => this.todo(p).length);
    if (this.phase === 'vote') return this.players.filter((p) => this.canVote(p) && !this.duel.votes.has(p.id));
    return [];
  }

  submit(member, msg) {
    if (this.phase === 'write') {
      const { e } = this.todo(member)[0];
      const text = msg.safety ? this.draw(SAFETY, 1)[0] : clean(msg.text, MAX);
      if (!text) return 'Scrie ceva mai întâi.';
      e.text = text;
      e.safety = Boolean(msg.safety);
      return null;
    }
    const own = this.duel.entries.findIndex((e) => e.author === member);
    const picks = [...new Set(Array.isArray(msg.picks) ? msg.picks : [])]
      .filter((i) => Number.isInteger(i) && this.duel.entries[i] && i !== own)
      .slice(0, this.picks(member));
    if (!picks.length) return 'Alege un răspuns.';
    this.duel.votes.set(member.id, picks);
    return null;
  }

  playerView(m) {
    const common = this.commonPlayerView(m);
    if (common) return common;
    if (this.phase === 'write') {
      if (m.audience) return this.wait('Ești în public', 'Jucătorii scriu acum. Tu votezi imediat.');
      const todo = this.todo(m);
      if (!todo.length) return this.wait('Gata, ai răspuns!', 'Îi așteptăm și pe ceilalți.');
      const total = this.duels.filter((d) => d.authors.includes(m)).length;
      return {
        type: 'write', key: `w-${todo[0].d.id}`, max: MAX, text: todo[0].d.text, safety: true,
        label: total > 1 ? `Provocarea ${total - todo.length + 1} din ${total}` : 'Ultima provocare',
        placeholder: 'Replica ta',
      };
    }
    if (this.phase === 'vote') {
      const theme = { text: this.duel.text, options: this.duel.entries.map((e) => e.text) };
      if (!this.canVote(m)) return this.board('E provocarea ta: votează ceilalți. Fă-te că nu știi nimic.', theme);
      if (this.duel.votes.has(m.id)) return this.board('Ai votat! Îi așteptăm și pe ceilalți.', theme);
      const picks = this.picks(m);
      return {
        type: 'choose', key: `v-${this.duel.id}`, max: picks, text: this.duel.text,
        label: picks > 1 ? `Alege cele mai bune ${picks} replici` : 'Care replică e mai bună?',
        options: this.duel.entries.map((e, id) => ({ id, text: e.text, mine: e.author === m })),
      };
    }
    return {
      type: 'result', key: `r-${this.seq}`, label: this.where, text: this.duel.text, jinx: this.duel.jinx,
      entries: this.duel.entries.map((e) => ({
        ...look(e.author), text: e.text, votes: e.votes.map(look), crowd: Math.round(e.crowd * 100), percent: e.percent, points: e.points, sweep: e.sweep, safety: e.safety,
      })),
    };
  }

  hostView() {
    const base = { where: this.where };
    if (this.phase === 'write') {
      const left = new Set(this.pending());
      return { ...base, last: this.round === 3 ? this.duels[0].text : null, done: this.players.filter((p) => !left.has(p)).map((p) => p.id) };
    }
    if (this.phase === 'vote') {
      return { ...base, text: this.duel.text, options: this.duel.entries.map((e) => e.text), done: [...this.duel.votes.keys()] };
    }
    if (this.phase === 'result') {
      return {
        ...base, text: this.duel.text, jinx: this.duel.jinx,
        entries: this.duel.entries.map((e) => ({
          text: e.text, author: e.author.id, votes: e.votes.map((p) => p.id), crowd: Math.round(e.crowd * 100),
          percent: e.percent, points: e.points, sweep: e.sweep, safety: e.safety,
        })),
      };
    }
    return base;
  }
}
