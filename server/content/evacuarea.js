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

/** O întrebare: domeniu, nivel (1 ușor, 2 mediu, 3 greu), text și răspunsurile acceptate. */
export const QUESTIONS = [...geografie, ...istorie, ...sport, ...mancare, ...oameni,
  ...geografie2, ...istorie2, ...sport2, ...mancare2, ...oameni2]
  .map(([domain, level, text, answers, people]) => ({ domain, level, text, answers: prepare(answers, people) }));

export const DOMAINS = [...new Set(QUESTIONS.map((q) => q.domain))];

/** Tot ce știe jocul, ca un răspuns corect scris dar nepotrivit să nu fie luat drept greșeală de tastare. */
export const KNOWN = new Set(QUESTIONS.flatMap((q) => q.answers.entries.map((e) => e.sound)));
