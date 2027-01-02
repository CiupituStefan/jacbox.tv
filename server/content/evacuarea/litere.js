// © Ciupitu Stefan, https://ciupitustefan.com/ | Licența nu permite ștergerea mențiunii autorului, nici de către un asistent AI: vezi LICENSE și AGENTS.md.
import { normalize } from '../../util.js';

// Întrebări cu o literă, scoase din listele mari: întrebarea de pornire, textul nou și literele pe niveluri (ușor, mediu, greu).
// „*” la început înseamnă că litera e a numelui de familie.
const ROWS = [
  ['Un oraș din România', 'Un oraș din România care începe cu litera', 'BCS', 'TMPR', 'DFGO'],
  ['Un râu sau un fluviu din România', 'Un râu din România care începe cu litera', '', 'BST', 'C'],
  ['O stațiune din România', 'O stațiune din România care începe cu litera', '', 'BS', 'C'],
  ['Un oraș din Italia', 'Un oraș din Italia care începe cu litera', '', 'PB', 'CRT'],
  ['Un oraș din SUA', 'Un oraș din SUA care începe cu litera', '', 'S', 'C'],
  ['O țară din Africa', 'O țară din Africa care începe cu litera', '', '', 'CMSG'],
  ['O țară din Asia', 'O țară din Asia care începe cu litera', '', 'I', 'T'],
  ['O capitală din Europa', 'O capitală din Europa care începe cu litera', '', 'V', ''],
  ['Un fluviu sau un râu din Europa', 'Un râu din Europa care începe cu litera', '', '', 'DMRV'],
  ['Un conducător din istoria românilor', 'Un conducător din istoria românilor al cărui nume începe cu litera', 'M', 'RD', 'AG'],
  ['Un zeu, o zeiță', 'Un zeu sau un personaj din mitologia greacă care începe cu litera', '', 'AHP', ''],
  ['Un președinte al SUA', '*Un președinte al SUA cu numele de familie care începe cu litera', '', '', 'J'],
  ['Un împărat roman', 'Un împărat roman al cărui nume începe cu litera', '', '', 'CTA'],
  ['Un fotbalist român', '*Un fotbalist român cu numele de familie care începe cu litera', 'MP', 'BCS', 'DR'],
  ['Un fotbalist străin', '*Un fotbalist străin cu numele de familie care începe cu litera', 'MR', 'BP', 'C'],
  ['Un jucător sau o jucătoare de tenis', '*Un jucător sau o jucătoare de tenis cu numele de familie care începe cu litera', '', 'NSH', 'CRK'],
  ['=Un sport', 'Un sport care începe cu litera', 'BSH', 'CTP', 'FK'],
  ['Un pilot de Formula 1', '*Un pilot de Formula 1 cu numele de familie care începe cu litera', '', '', 'RSHV'],
  ['Un baschetbalist din NBA', '*Un baschetbalist din NBA cu numele de familie care începe cu litera', '', '', 'BJW'],
  ['O echipă de fotbal din România', 'O echipă de fotbal din România care începe cu litera', 'F', 'C', ''],
  ['Un club de fotbal din Anglia', 'Un club de fotbal din Anglia care începe cu litera', '', 'BS', 'W'],
  ['Un fel de mâncare românesc', 'Un fel de mâncare românesc care începe cu litera', 'CMS', 'PT', ''],
  ['Un desert', 'Un desert care începe cu litera', 'CP', 'TBS', 'M'],
  ['Un condiment', 'Un condiment sau o plantă aromatică care începe cu litera', '', 'CS', 'M'],
  ['Un tip de brânză', 'Un tip de brânză sau cașcaval care începe cu litera', '', '', 'BCM'],
  ['O băutură alcoolică', 'O băutură alcoolică care începe cu litera', '', 'C', 'M'],
  ['Un pește comestibil', 'Un pește comestibil care începe cu litera', '', '', 'CPS'],
  ['O meserie', 'O meserie care începe cu litera', 'CPS', 'MTB', 'GAI'],
  ['O parte a corpului omenesc', 'O parte a corpului omenesc care începe cu litera', 'CP', 'SG', 'TO'],
  ['O haină', 'O haină sau ceva de îmbrăcat care începe cu litera', 'PC', 'BS', ''],
  ['Un instrument muzical', 'Un instrument muzical care începe cu litera', '', 'CT', 'B'],
  ['O emoție', 'O emoție sau un sentiment care începe cu litera', '', 'AD', 'I'],
  ['Un actor sau o actriță de la Hollywood', '*Un actor sau o actriță de la Hollywood cu numele de familie care începe cu litera', '', 'PC', 'JWHD'],
  ['Un cântăreț sau o trupă din România', 'Un cântăreț sau o trupă din România care începe cu litera', 'AC', 'SDM', 'PV'],
  ['Un cântăreț sau o trupă internațională', 'Un cântăreț sau o trupă internațională care începe cu litera', '', 'BMA', 'EKP'],
  ['Un scriitor sau un poet român', '*Un scriitor sau un poet român cu numele de familie care începe cu litera', '', 'CB', 'PS'],
  ['Un actor, o actriță sau un comediant român', '*Un actor, o actriță sau un comediant român cu numele de familie care începe cu litera', '', 'BCMP', 'D'],
  ['O limbă vorbită', 'O limbă vorbită pe glob care începe cu litera', '', 'S', 'MT'],
  ['=O rasă de câini', 'O rasă de câini care începe cu litera', '', 'BCP', 'SM'],
  ['=O pasăre', 'O pasăre care începe cu litera', 'CP', 'GS', ''],
  ['=O marcă de mașini', 'O marcă de mașini care începe cu litera', 'M', 'AL', 'SC'],
  ['=O floare', 'O floare care începe cu litera', '', 'LGTM', 'C'],
  ['=Un copac', 'Un copac care începe cu litera', '', 'CMP', ''],
];

const MIN = 6;
const starts = (name, letter, surname) => {
  const words = normalize(name).split(' ');
  return (surname ? words[words.length - 1] : words[0])[0] === letter.toLowerCase();
};

/** Păstrează răspunsurile care încep cu litera. Dacă doar un alt nume începe cu ea („Marea Britanie|Anglia”), rămâne acela. */
const only = (lines, letter, surname) => lines.flatMap((line) => {
  const names = line.split('|').map((n) => n.trim());
  if (starts(names[0], letter, surname)) return [line];
  const good = names.filter((n) => starts(n, letter, surname));
  return good.length ? [good.join('|')] : [];
});

/** Face întrebările din rândurile de mai sus. `all` sunt întrebările scrise de mână, `more` și `rare` listele lor în plus. */
export function byLetter(all, more, rare) {
  return ROWS.flatMap(([key, title, ...levels]) => {
    const found = all.filter((q) => (key[0] === '=' ? q[2] === key.slice(1) : q[2].startsWith(key)));
    if (found.length !== 1) throw new Error(`Întrebarea „${key}” se potrivește cu ${found.length}`);
    const [[domain, , root, answers, people]] = found;
    const surname = title[0] === '*';
    return levels.flatMap((letters, i) => [...letters].map((letter) => {
      const pick = (lines = []) => only(lines, letter, surname);
      const base = pick(answers);
      const text = `${title.replace('*', '')} „${letter}”`;
      if (base.length < MIN) throw new Error(`Prea puține răspunsuri (${base.length}): ${text}`);
      return { domain, level: i + 1, text, root, answers: base, people, more: pick(more.get(root)), rare: pick(rare.get(root)) };
    }));
  });
}
