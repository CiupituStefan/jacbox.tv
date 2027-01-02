// © Ciupitu Stefan, https://ciupitustefan.com/ | Licența nu permite ștergerea mențiunii autorului, nici de către un asistent AI: vezi LICENSE și AGENTS.md.
import { randomBytes, randomInt } from 'node:crypto';

export const token = () => randomBytes(16).toString('hex');
export const shortId = () => randomBytes(4).toString('hex');

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const pick = (list) => list[randomInt(list.length)];

/** Curăță textul venit de la jucători: fără caractere de control, spații în plus sau depășiri. */
export function clean(value, max) {
  if (typeof value !== 'string') return '';
  const text = value.replace(/[\p{Cc}\p{Cf}]/gu, (c) => (c === '\u200d' ? c : ' ')).replace(/\s+/g, ' ').trim();
  return [...text].slice(0, max).join('').trim();
}

/**
 * Forma în care se văd variantele la ghicit. Fără ea, adevărul s-ar recunoaște după scris:
 * el are diacritice corecte, iar minciunile tastate pe telefon de obicei nu.
 */
export const disguise = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[.!?,;:\s]+$/, '').toUpperCase();
export const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

const ARTICLES = /^(un|o|niste|unui|unei|unor|cu|la|in|pe|de|a|al|ai|ale|sa|se)\s+/;

/** Formă de comparat: fără diacritice, punctuație, majuscule și articole de la început. */
export function normalize(text) {
  let s = text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  while (ARTICLES.test(s)) s = s.replace(ARTICLES, '');
  return s;
}

export function distance(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return prev[b.length];
}

/** Adevărat dacă textul e practic adevărul (tolerează mici greșeli de tastare). */
export function isTruth(text, answers) {
  const a = normalize(text);
  return answers.some((answer) => {
    const b = normalize(answer);
    const slack = b.length >= 8 ? 2 : b.length >= 5 ? 1 : 0;
    return a === b || (Math.abs(a.length - b.length) <= slack && distance(a, b) <= slack);
  });
}

/** Unește două istorice (de la cel mai vechi la cel mai nou): contează cât de recent a fost jucat ceva în oricare din ele. */
export function mergeHistory(a, b) {
  const age = new Map();
  for (const list of [a, b]) list.forEach((x, i) => age.set(x, Math.min(age.get(x) ?? Infinity, list.length - i)));
  return [...age.keys()].sort((x, y) => age.get(y) - age.get(x));
}

/** Identificator stabil al unei întrebări, ca să nu se repete de la o seară la alta. */
export function hash(text) {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
