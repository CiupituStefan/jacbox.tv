// © Ciupitu Stefan, https://ciupitustefan.com/ | Licența nu permite ștergerea mențiunii autorului, nici de către un asistent AI: vezi LICENSE și AGENTS.md.
import { Bluff } from './bluff.js';
import { shuffle } from '../util.js';
import { FACTS } from '../content/gogosi.js';

const PER_ROUND = 3;
const QUESTIONS = PER_ROUND * 2 + 1;

/** Un fapt adevărat cu un cuvânt lipsă; fiecare umple golul cu o gogoașă credibilă. */
export class Gogosi extends Bluff {
  static id = 'gogosi';
  static title = 'Gogoși';
  static min = 2;
  static time = { usual: 60, min: 10, max: 120 };

  get steps() {
    return [
      'Vezi un fapt adevărat căruia îi lipsește un cuvânt.',
      'Umpli golul cu o gogoașă cât mai credibilă.',
      'Cauți adevărul printre minciuni. Iei puncte și pentru fiecare vecin păcălit.',
    ];
  }
  get where() { return `Întrebarea ${this.count} din ${QUESTIONS}${this.mult > 1 ? `, puncte ×${this.mult}` : ''}`; }

  begin() {
    this.count = 0;
    this.shown = new Set(); // subiectele deja oferite la alegere în partida asta
    this.order = shuffle(this.players);
    this.nextQuestion();
  }

  get mult() { return this.count > PER_ROUND * 2 ? 3 : this.count > PER_ROUND ? 2 : 1; }

  nextQuestion() {
    this.count++;
    if (this.count > QUESTIONS) return this.finish();
    if (this.count === QUESTIONS) return this.ask(this.draw(FACTS, 1, (f) => f.text)[0]);
    const active = this.order.filter((p) => this.room.isActive(p));
    const turn = active.length ? active : this.order;
    this.chooser = turn[(this.count - 1) % turn.length];
    this.topics = this.choose(FACTS.filter((f) => !this.shown.has(f)), 4, (f) => f.text); // doar subiectul ales se consideră jucat
    for (const f of this.topics) this.shown.add(f);
    this.topic = null;
    this.go('topic', this.scaled(20), () => this.ask(this.topic ?? this.topics[0]), { input: true });
  }

  ask(fact) {
    this.markUsed(fact.text);
    this.bluff({
      text: fact.text, truth: fact.truth, answers: [fact.truth, ...(fact.also ?? [])], fillers: fact.lies, mult: this.mult,
      suggest: true, lieLabel: 'Umple golul cu o gogoașă', liePlaceholder: 'Minciuna ta', pickLabel: 'Care e adevărul?',
    }, this.nextQuestion, this.room.time);
  }

  pending() {
    if (this.phase === 'topic') return this.topic ? [] : [this.chooser];
    return super.pending();
  }

  submit(member, msg, view) {
    if (this.phase !== 'topic') return super.submit(member, msg, view);
    const topic = Array.isArray(msg.picks) && Number.isInteger(msg.picks[0]) && this.topics[msg.picks[0]];
    if (!topic) return 'Alege un subiect.';
    this.topic = topic;
    return null;
  }

  playerView(m) {
    const common = this.commonPlayerView(m);
    if (common) return common;
    if (this.phase === 'topic') {
      if (m !== this.chooser || this.topic) return this.board(m === this.chooser ? 'Bună alegere! Urmează întrebarea.' : `${this.chooser.name} alege subiectul.`, { options: this.topics.map((f) => f.topic) });
      return {
        type: 'choose', key: `t-${this.seq}`, max: 1, text: '', label: 'E rândul tău: alege subiectul',
        options: this.topics.map((f, id) => ({ id, text: f.topic })),
      };
    }
    return this.bluffPlayerView(m);
  }

  hostView() {
    const base = { where: this.where };
    if (this.phase === 'topic') return { ...base, chooser: this.chooser.id, topics: this.topics.map((f) => f.topic), done: this.topic ? [this.chooser.id] : [] };
    if (['lie', 'pick', 'reveal'].includes(this.phase)) return { ...base, ...this.bluffHostView() };
    return base;
  }
}
