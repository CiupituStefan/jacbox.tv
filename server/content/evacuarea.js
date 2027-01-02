import { prepare } from '../match.js';
import geografie from './evacuarea/geografie.js';
import istorie from './evacuarea/istorie.js';
import mancare from './evacuarea/mancare.js';
import oameni from './evacuarea/oameni.js';
import sport from './evacuarea/sport.js';

/** O întrebare: domeniu, nivel (1 ușor, 2 mediu, 3 greu), text și răspunsurile acceptate. */
export const QUESTIONS = [...geografie, ...istorie, ...sport, ...mancare, ...oameni]
  .map(([domain, level, text, answers, people]) => ({ domain, level, text, answers: prepare(answers, people) }));

export const DOMAINS = [...new Set(QUESTIONS.map((q) => q.domain))];

/** Tot ce știe jocul, ca un răspuns corect scris dar nepotrivit să nu fie luat drept greșeală de tastare. */
export const KNOWN = new Set(QUESTIONS.flatMap((q) => q.answers.entries.map((e) => e.sound)));
