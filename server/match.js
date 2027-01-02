// © Ciupitu Stefan, https://ciupitustefan.com/ | Licența nu permite ștergerea mențiunii autorului, nici de către un asistent AI: vezi LICENSE și AGENTS.md.
import { distance, normalize } from './util.js';

// Cuvinte care nu schimbă răspunsul: „Vârful Omu” = „Omu”, „râul Olt” = „Olt”.
const GENERIC = /^(varful|varf|vf|raul|rau|fluviul|fluviu|lacul|lac|orasul|oras|municipiul|muntele|muntii|munte|masivul|judetul|tara|statul|insula|regele|regina|imparatul|imperiul|presedintele|domnitorul|voievodul|zeul|zeita|batalia|desertul|vulcanul|sos|branza|ciorba|supa|carne|suc)\s+/;

/** Aduce textul la o formă „după ureche”: shaorma/saorma, Kiev/Chiev, litere dublate, ph/f. */
export function sound(text) {
  let s = normalize(text);
  for (let t; (t = normalize(s.replace(GENERIC, ''))) !== s;) s = t;
  return s.replace(/ /g, '').replace(/ph/g, 'f').replace(/th/g, 't').replace(/sh/g, 's').replace(/tz/g, 't')
    .replace(/ck|ch(?=[ei])|q|k/g, 'c').replace(/w/g, 'v').replace(/y/g, 'i').replace(/x/g, 'cs').replace(/([a-hj-z])\1+/g, '$1');
}
// „Nu știu” nu e un răspuns scris greșit.
const NOTHING = /^(nu (stiu|am idee|ma pricep)|n am idee|habar|hz|idk)\b/;
const sorted = (text) => normalize(text).split(' ').sort().join(' ');
const digits = (s) => s.replace(/\D/g, '');
const slack = (length) => (length >= 9 ? 3 : length >= 6 ? 2 : length >= 4 ? 1 : 0);

/**
 * Pregătește lista de răspunsuri a unei întrebări. Fiecare răspuns e „Formă corectă|altă formă|…”.
 * La oameni se acceptă și numele de familie singur.
 * `more` și `rare` sunt răspunsuri în plus: ce se potrivește cu unul de dinainte i se adaugă acestuia.
 * La cele rare greșelile de scriere se iartă mai puțin, ca să nu treacă orice cuvânt drept un nume obscur.
 */
export function prepare(answers, people, more = [], rare = []) {
  const common = answers.length;
  const entries = [];
  const add = (id, name, few) => entries.push({ id, name, sound: sound(name), sorted: sorted(name), rare: few });
  answers = [...answers];
  answers.forEach((line, id) => line.split('|').forEach((name) => add(id, name.trim())));
  const owner = new Map();
  for (const e of entries) for (const key of [e.sound, e.sorted]) if (!owner.has(key)) owner.set(key, e.id);
  for (const [lines, few] of [[more, false], [rare, true]]) {
    for (const line of lines) {
      const names = line.split('|').map((n) => n.trim()).filter((n) => sound(n));
      if (!names.length) continue;
      // Ce are deja stăpân nu se mai adaugă; dacă prima formă e cunoscută, restul sunt alte nume ale ei.
      const known = names.map((n) => owner.get(sound(n)) ?? owner.get(sorted(n)));
      const id = known[0] ?? (few ? undefined : known.find((k) => k !== undefined)) ?? answers.length;
      const fresh = names.filter((_, i) => known[i] === undefined);
      if (!fresh.length) continue;
      if (id === answers.length) answers.push(fresh[0]);
      for (const name of fresh) {
        if (owner.has(sound(name))) continue;
        add(id, name, few);
        owner.set(sound(name), id);
        if (!owner.has(sorted(name))) owner.set(sorted(name), id);
      }
    }
  }
  if (people) {
    const taken = new Set(entries.map((e) => e.sound));
    answers.forEach((line, id) => {
      const words = line.split('|')[0].split(' ');
      const last = words[words.length - 1];
      if (words.length < 2 || last.length < 3 || taken.has(sound(last))) return;
      taken.add(sound(last));
      add(id, last, entries.find((e) => e.id === id).rare);
    });
  }
  return { labels: answers.map((a) => a.split('|')[0].trim()), entries, common };
}

/** Indexul răspunsului scris corect (diacriticele, „vf.” și literele duble nu contează) sau -1. */
export function exact(prepared, text) {
  const s = sound(text);
  const words = sorted(text);
  return s ? prepared.entries.find((e) => e.sound === s || e.sorted === words)?.id ?? -1 : -1;
}

/**
 * Caută răspunsul în listă, iertând greșelile de scriere. Întoarce indexul sau -1.
 * `known` conține toate răspunsurile din joc: dacă ai scris corect altceva care există
 * (Siria la „țară din Europa”), nu e Serbia scrisă greșit, ci un răspuns greșit.
 */
export function find(prepared, text, known) {
  const sure = exact(prepared, text);
  const s = sound(text);
  if (sure >= 0 || !s || known?.has(s) || NOTHING.test(normalize(text))) return sure;
  let best = null;
  for (const e of prepared.entries) {
    const limit = slack(Math.min(s.length, e.sound.length)) - (e.rare ? 1 : 0);
    if (limit < 1 || Math.abs(s.length - e.sound.length) > limit || digits(s) !== digits(e.sound)) continue;
    const d = distance(s, e.sound);
    if (d <= limit && (!best || d < best.d)) best = { d, id: e.id };
  }
  return best ? best.id : -1;
}

/** Două răspunsuri din afara listei, acceptate de administrator, sunt același lucru? */
export function same(a, b) {
  const [x, y] = [sound(a), sound(b)];
  return x === y || (digits(x) === digits(y) && distance(x, y) <= slack(Math.min(x.length, y.length)));
}
