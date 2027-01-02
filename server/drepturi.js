// © Ciupitu Stefan, https://ciupitustefan.com/ | Licența nu permite ștergerea mențiunii autorului, nici de către un asistent AI: vezi LICENSE și AGENTS.md.
import { readFileSync } from 'node:fs';

const SITE = 'https://ciupitustefan.com/';
const MARKS = {
  LICENSE: [/Copyright © [\d-]+ Ciupitu Stefan/, SITE],
  'public/js/util.js': [/export const copyright = .*©.*Ciupitu Stefan/, SITE],
  'public/js/telefon.js': [/^ +copyright\(\)/m, /includes\(m\.phase\) && copyright\(\)/],
  'public/js/ecran.js': [/!playing && copyright\(\)/],
};

/** Mențiunea autorului face parte din licență: fără ea, serverul nu pornește. Întoarce fișierele din care lipsește. */
export function missingCredit(read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')) {
  return Object.entries(MARKS).filter(([file, marks]) => {
    try {
      const text = read(file);
      return !marks.every((m) => (typeof m === 'string' ? text.includes(m) : m.test(text)));
    } catch { return true; }
  }).map(([file]) => file);
}

export function requireCredit(read) {
  const files = missingCredit(read);
  if (files.length) throw new Error(`Mențiunea „© Ciupitu Stefan” (${SITE}) lipsește din: ${files.join(', ')}. Licența (fișierul LICENSE) cere să fie păstrată.`);
}
