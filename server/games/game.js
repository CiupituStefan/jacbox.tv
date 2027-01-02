// © Ciupitu Stefan, https://ciupitustefan.com/ | Licența nu permite ștergerea mențiunii autorului, nici de către un asistent AI: vezi LICENSE și AGENTS.md.
import { hash, shuffle } from '../util.js';

/** Cât se arată despre un jucător lângă un răspuns sau în clasament. */
export const look = ({ id, name, avatar, color }) => ({ id, name, avatar, color });

/**
 * Baza tuturor jocurilor: faze cu cronometru, terminare mai devreme când au răspuns toți
 * și ciorne, ca un răspuns început să nu se piardă dacă expiră timpul.
 *
 * Fiecare joc definește hostView() și playerView(player). Cheia din playerView identifică
 * ecranul curent: un răspuns trimis pentru alt ecran e ignorat. Telefoanele arată tot ce trebuie
 * ca să se poată juca; ecranul mare (hostView) e doar în plus. `steps` sunt regulile de la început,
 * iar `time` arată între ce limite se poate alege timpul de răspuns, în secunde.
 */
export class Game {
  constructor(room) {
    this.room = room;
    this.players = room.members.filter((m) => !m.audience);
    this.seq = 0;
    this.drafts = new Map();
    for (const p of this.players) p.score = p.prev = 0;
  }

  get audience() { return this.room.members.filter((m) => m.audience); }

  go(phase, seconds, next, { input = false } = {}) {
    this.phase = phase;
    this.seq++;
    this.next = next;
    this.input = input;
    this.closing = false;
    this.drafts.clear();
    this.asked = input ? this.pending().filter((p) => !p.audience) : []; // cei de la care așteptăm răspuns
    this.room.arm(seconds * 1000, () => this.advance());
    this.room.push();
    if (input) this.check();
  }

  /** Votul și alegerile urmează timpul ales de administrator, dar rămân destul de lungi cât să citești variantele. */
  scaled(seconds) { return Math.max(Math.min(seconds, 15), (seconds * this.room.time) / this.constructor.time.usual); }

  advance() {
    const next = this.next;
    this.next = null;
    next?.call(this);
  }

  /** Cine mai trebuie să răspundă în faza curentă. */
  pending() { return []; }

  check() {
    if (!this.input || this.closing) return;
    if (this.pending().some((p) => this.room.isActive(p))) return;
    this.closing = true;
    this.room.arm(900, () => this.advance());
    this.room.push();
  }

  get canSkip() { return ['intro', 'result', 'scores'].includes(this.phase); }
  skip() { if (this.canSkip) this.advance(); }

  receive(member, msg) {
    const view = this.playerView(member);
    if (!view || msg.key !== view.key || !['write', 'choose', 'draw'].includes(view.type)) return null;
    if (msg.draft) {
      this.drafts.set(member.id, msg);
      return null;
    }
    const problem = this.submit(member, msg, view);
    if (problem) return problem;
    this.drafts.delete(member.id);
    this.room.push();
    this.check();
    return null;
  }

  intro() { this.go('intro', 16, this.begin); }

  award(player, points) { player.score += points; }

  /** Clasamentul arată urcarea de la `prev` la `score`. */
  scores(next, seconds = 9) {
    this.go('scores', seconds, () => {
      for (const p of this.players) p.prev = p.score;
      next.call(this);
    });
  }

  finish() {
    this.phase = 'final';
    this.seq++;
    this.next = null;
    this.input = false;
    this.room.disarm();
    this.room.push();
  }

  /** Alege `count` elemente nejucate încă. Când nu mai ajung, revin cele jucate cel mai demult, niciodată cele recente. */
  choose(list, count, textOf = (x) => x) {
    const order = new Map([...this.room.used].map((id, i) => [id, i]));
    const when = (x) => order.get(hash(textOf(x))) ?? -1;
    const fresh = shuffle(list.filter((x) => when(x) < 0));
    if (fresh.length >= count) return fresh.slice(0, count);
    const old = list.filter((x) => when(x) >= 0).sort((a, b) => when(a) - when(b));
    const missing = count - fresh.length;
    return [...fresh, ...shuffle(old.slice(0, Math.max(missing, Math.ceil(list.length / 3)))).slice(0, missing)];
  }
  draw(list, count, textOf = (x) => x) {
    const chosen = this.choose(list, count, textOf);
    for (const x of chosen) this.markUsed(textOf(x));
    return chosen;
  }
  markUsed(text) { this.room.markUsed(hash(text)); }

  /** Cine nu are nimic de trimis vede totuși întrebarea și variantele. */
  board(note, { label = this.where, ...rest }) {
    return { type: 'question', key: `b-${this.seq}-${note}`, label, note, ...rest };
  }

  wait(title, text = '') {
    return { type: 'wait', key: `wait-${this.seq}-${title}`, title, text };
  }

  commonPlayerView(member) {
    const key = `${this.phase}-${this.seq}`;
    if (this.phase === 'intro') return { type: 'rules', key, title: this.constructor.title, steps: this.steps };
    if (this.phase === 'scores') return { type: 'scores', key, label: this.where, ranking: this.ranking() };
    if (this.phase === 'final') {
      const rank = this.rank(member);
      return {
        type: 'final', key, ranking: this.ranking(),
        title: member.audience ? 'S-a terminat!' : rank > 1 ? `Locul ${rank}` : this.players.some((p) => p !== member && this.rank(p) === 1) ? 'Egalitate!' : 'Ai câștigat!',
        text: member.audience ? 'Dacă e loc, data viitoare intri și tu în joc.' : '',
      };
    }
    return null;
  }

  ranking() {
    return this.players.map((p) => ({ ...look(p), score: p.score, gain: p.score - p.prev, place: this.rank(p) })).sort((a, b) => a.place - b.place);
  }
  rank(player) { return 1 + this.players.filter((p) => p.score > player.score).length; }
}
