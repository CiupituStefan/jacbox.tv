import { prepare } from '../match.js';
import geografie from './evacuarea/geografie.js';
import geografie2 from './evacuarea/geografie-2.js';
import istorie from './evacuarea/istorie.js';
import istorie2 from './evacuarea/istorie-2.js';
import mancare from './evacuarea/mancare.js';
import mancare2 from './evacuarea/mancare-2.js';
import oameni from './evacuarea/oameni.js';
import oameni2 from './evacuarea/oameni-2.js';
import sport from './evacuarea/sport.js';
import sport2 from './evacuarea/sport-2.js';
import { list } from './evacuarea/liste.js';
import plus from './evacuarea/plus.js';
import plus2 from './evacuarea/plus-2.js';
import plus3 from './evacuarea/plus-3.js';
import plus4 from './evacuarea/plus-4.js';
import wikidata from './evacuarea/wikidata.js';
import nou from './evacuarea/nou.js';
import { byLetter } from './evacuarea/litere.js';

const ALL = [...geografie, ...istorie, ...sport, ...mancare, ...oameni, ...geografie2, ...istorie2, ...sport2, ...mancare2, ...oameni2, ...nou];

/** Listele în plus, pe textul întrebării. Cheia e începutul textului („=” înseamnă exact textul) și trebuie să fie al unei singure întrebări. */
function spread(...files) {
  const extra = new Map();
  for (const [key, text] of files.flatMap((f) => Object.entries(f))) {
    const found = ALL.filter((q) => (key[0] === '=' ? q[2] === key.slice(1) : q[2].startsWith(key)));
    if (found.length !== 1) throw new Error(`Lista „${key}” se potrivește cu ${found.length} întrebări`);
    extra.set(found[0][2], [...(extra.get(found[0][2]) ?? []), ...list(text)]);
  }
  return extra;
}
const more = spread(plus, plus2, plus3, plus4);
const rare = spread(wikidata);

/** O întrebare: domeniu, nivel (1 ușor, 2 mediu, 3 greu), text, răspunsurile acceptate și tema (aceeași la variantele cu literă). */
const question = ({ domain, level, text, root = text, answers, people, more, rare }) => ({ domain, level, text, root, answers: prepare(answers, people, more, rare) });
export const QUESTIONS = [
  ...ALL.map(([domain, level, text, answers, people]) => question({ domain, level, text, answers, people, more: more.get(text), rare: rare.get(text) })),
  ...byLetter(ALL, more, rare).map(question),
];

export const DOMAINS = [...new Set(QUESTIONS.map((q) => q.domain))];

/** Tot ce știe jocul, ca un răspuns corect scris dar nepotrivit să nu fie luat drept greșeală de tastare. */
export const KNOWN = new Set(QUESTIONS.flatMap((q) => q.answers.entries.filter((e) => !e.rare).map((e) => e.sound)));
