// © Ciupitu Stefan, https://ciupitustefan.com/ | Licența nu permite ștergerea mențiunii autorului, nici de către un asistent AI: vezi LICENSE și AGENTS.md.
// Sunete și melodii sintetizate pe loc (fără fișiere) și naratorul, dacă browserul are voce în română.
import { h, store } from './util.js';

let ctx, master, out, tunes, hiss;
const TUNES = 0.6; // melodiile stau sub efecte și sub vorbă
export const audio = { on: true, voice: true, music: true };

export function unlock() {
  if (!ctx) {
    ctx = new AudioContext();
    const limit = ctx.createDynamicsCompressor(); // mai multe sunete odată nu trebuie să pârâie
    limit.connect(ctx.destination);
    master = ctx.createGain();
    master.gain.value = loudness();
    master.connect(limit);
    out = ctx.createGain();
    out.gain.value = 0.9;
    out.connect(master);
    tunes = ctx.createGain();
    tunes.gain.value = TUNES;
    tunes.connect(master);
    hiss = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return ctx.resume().then(() => ctx.state === 'running');
}

// Volumul ales, de la 0 la 100, ținut minte pe fiecare aparat. NORMAL e cât se auzea înainte de reglaj; peste el e mai tare.
const NORMAL = 70;
const saved = store.get('localStorage', 'bairam-volum');
let level = Number.isFinite(saved) ? Math.min(100, Math.max(0, saved)) : NORMAL;
const loudness = () => (level / NORMAL) ** 2; // urechea simte volumul cam la pătrat

/** Bara de volum, cu butoane de mai încet și mai tare. `onset` primește volumul la fiecare schimbare. */
export function volumeBar(onset) {
  const show = h('output', `${level}%`);
  const range = h('input', { type: 'range', min: 0, max: 100, step: 5, 'aria-label': 'Volumul sunetului', oninput: () => set(Number(range.value)), onchange: () => play('pop') });
  range.value = level;
  const set = (value) => {
    level = Math.min(100, Math.max(0, value));
    range.value = level;
    show.textContent = `${level}%`;
    store.set('localStorage', 'bairam-volum', level);
    master?.gain.setTargetAtTime(loudness(), ctx.currentTime, 0.03);
    onset?.(level);
  };
  const step = (sign, by, label) => h('button.step', { type: 'button', 'aria-label': label, onclick: () => { set(level + by); play('pop'); } }, sign);
  return h('div.volume', step('−', -10, 'Mai încet'), range, step('+', 10, 'Mai tare'), show);
}

/** Telefonul pus în buzunar nu trebuie să cânte mai departe. */
export const sleep = (hidden) => { if (ctx) (hidden ? ctx.suspend() : ctx.resume()).catch(() => {}); };

function tone(freq, t, length, { type = 'triangle', gain = 0.3, to = freq, into = out } = {}) {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + length);
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(gain, t + 0.012);
  env.gain.exponentialRampToValueAtTime(0.001, t + length);
  osc.connect(env).connect(into);
  osc.start(t);
  osc.stop(t + length + 0.05);
}
function noise(t, length, { gain = 0.2, freq = 5000, kind = 'highpass', into = out } = {}) {
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const env = ctx.createGain();
  src.buffer = hiss;
  filter.type = kind;
  filter.frequency.value = freq;
  env.gain.setValueAtTime(gain, t);
  env.gain.exponentialRampToValueAtTime(0.001, t + length);
  src.connect(filter).connect(env).connect(into);
  src.start(t);
  src.stop(t + length);
}
const note = (freq, at, length, options) => tone(freq, ctx.currentTime + at, length, options);
const burst = (at, length, options) => noise(ctx.currentTime + at, length, options);

const SOUNDS = {
  interfon: () => { for (const t of [0, 0.22]) { note(440, t, 0.18, { type: 'square', gain: 0.09 }); note(554, t, 0.18, { type: 'square', gain: 0.07 }); } },
  pop: () => note(420, 0, 0.1, { to: 880, gain: 0.25 }),
  atinge: () => note(700, 0, 0.05, { to: 500, gain: 0.12 }),
  trimis: () => { note(520, 0, 0.1, { to: 780 }); note(780, 0.09, 0.2, { to: 1170 }); burst(0, 0.18, { gain: 0.06, freq: 2500 }); },
  tic: () => note(1100, 0, 0.05, { type: 'square', gain: 0.07 }),
  faza: () => [392, 523, 659].forEach((f, i) => note(f, i * 0.09, 0.22)),
  lift: () => { note(70, 0, 0.5, { type: 'sawtooth', to: 95, gain: 0.1 }); burst(0.12, 0.15, { gain: 0.18, freq: 300, kind: 'lowpass' }); note(988, 0.5, 0.35, { gain: 0.2 }); note(784, 0.72, 0.6, { gain: 0.2 }); },
  suspans: () => { for (let i = 0; i < 12; i++) note(110 + i * 4, i * 0.1, 0.09, { type: 'sawtooth', gain: 0.05 + i * 0.008 }); },
  dezvaluire: () => [523, 659, 784].forEach((f) => note(f, 0, 0.5, { gain: 0.18 })),
  minciuna: () => note(300, 0, 0.55, { type: 'sawtooth', to: 110, gain: 0.16 }),
  corect: () => { note(784, 0, 0.14, { gain: 0.25 }); note(1175, 0.1, 0.35, { gain: 0.25 }); },
  gresit: () => { for (const t of [0, 0.16]) { note(155, t, 0.14, { type: 'square', gain: 0.1 }); note(147, t, 0.14, { type: 'sawtooth', gain: 0.1 }); } },
  evacuat: () => { note(620, 0, 0.75, { to: 70, gain: 0.3 }); burst(0.72, 0.28, { gain: 0.6, freq: 420, kind: 'lowpass' }); note(80, 0.72, 0.3, { type: 'sine', to: 38, gain: 0.6 }); },
  skip: () => { note(500, 0, 0.14, { to: 900, gain: 0.2 }); note(600, 0.12, 0.18, { to: 1200, gain: 0.2 }); },
  baraj: () => [0, 0.2, 0.4].forEach((t) => { note(466, t, 0.18, { type: 'square', gain: 0.08 }); note(349, t, 0.18, { type: 'square', gain: 0.08 }); }),
  finala: () => {
    for (let i = 0; i < 16; i++) burst(i * 0.055, 0.06, { gain: 0.05 + i * 0.012, freq: 900, kind: 'bandpass' });
    for (const f of [165, 247, 330, 494]) note(f, 0.95, 1.1, { type: 'sawtooth', gain: 0.09 });
    note(70, 0.95, 0.5, { type: 'sine', to: 35, gain: 0.6 });
  },
  victorie: () => [523, 523, 523, 698, 880, 784, 880, 1047].forEach((f, i) => note(f, [0, 0.13, 0.26, 0.4, 0.62, 0.84, 0.95, 1.1][i], i === 7 ? 0.9 : 0.2, { gain: 0.25 })),
};

export function play(name, delay = 0) {
  if (!audio.on || ctx?.state !== 'running') return;
  if (delay) return void setTimeout(() => play(name), delay);
  SOUNDS[name]();
}

// --- melodiile, compuse pentru joc: 8 măsuri a câte 8 optimi („-” ține nota, „.” e pauză) ---

const CHORDS = { Am: 'A2 A3 C4 E4', Dm: 'D2 A3 D4 F4', E: 'E2 G#3 B3 E4', G: 'G2 G3 B3 D4', F: 'F2 A3 C4 F4', C: 'C2 G3 C4 E4', Em: 'E2 G3 B3 E4', B: 'B1 F#3 B3 D#4' };
const SONGS = {
  hol: {
    bpm: 126, chords: 'Am Am Dm E Am G F E', bass: 'x...x...', stab: '..x...xx', kick: 'x...x...', snare: '..x...x.', hat: 'xxxxxxxx', voice: 'square', gain: 0.05,
    lead: `A4 C5 E5 C5 D5 C5 B4 A4  A4 C5 E5 - E5 D5 C5 B4  D5 F5 A5 F5 G5 F5 E5 D5  E5 - G#4 B4 E5 - . .
           A4 C5 E5 A5 G5 F5 E5 C5  D5 B4 G4 B4 D5 - G5 -  F5 E5 D5 C5 A4 C5 F5 -  E5 D5 C5 B4 G#4 B4 E5 -`,
  },
  gandire: {
    bpm: 104, chords: 'Am Am F E Am Dm F E', bass: 'x..x..x.', stab: '........', kick: 'x.....x.', snare: '........', hat: '..x...x.', voice: 'triangle', gain: 0.12,
    lead: `E5 . . C5 . . A4 .  C5 . . A4 . . G4 .  F4 . A4 . C5 . . .  E5 . D5 . B4 . . .
           A5 . . E5 . . C5 .  D5 . . F5 . . A4 .  F4 . A4 . D5 . C5 .  B4 . . G#4 . . . .`,
  },
  finala: {
    bpm: 138, chords: 'Em Em C B Em G Am B', bass: 'xxxxxxxx', stab: 'x.....x.', kick: 'x.x.x.x.', snare: '..x...x.', hat: '.x.x.x.x', voice: 'sawtooth', gain: 0.045,
    lead: `E5 . . E5 . . G5 F#5  E5 . . B4 . . . .  C5 . . E5 . . G5 .  F#5 - D#5 - B4 - . .
           E5 . G5 . B5 - A5 G5  B5 . . G5 . . D5 .  C5 . E5 . A5 - G5 E5  F#5 - B4 D#5 F#5 - . .`,
  },
  petrecere: {
    bpm: 132, chords: 'C F G C Am F G C', bass: 'x.x.x.x.', stab: '.x.x.x.x', kick: 'x...x...', snare: '..x...x.', hat: 'xxxxxxxx', voice: 'square', gain: 0.05,
    lead: `C5 E5 G5 E5 C6 - G5 -  A5 G5 F5 A5 G5 - . .  B4 D5 G5 D5 B5 - G5 -  C6 B5 A5 G5 C6 - . .
           A5 C6 A5 E5 A5 - . .  F5 A5 C6 A5 F5 - . .  G5 A5 B5 G5 D6 - B5 -  C6 - G5 E5 C5 - . .`,
  },
};
const pitch = (name) => {
  const [, letter, octave] = name.match(/^([A-G]#?)(\d)$/);
  return 440 * 2 ** (['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'].indexOf(letter) / 12 + Number(octave) - 4 - 9 / 12);
};
for (const song of Object.values(SONGS)) {
  song.lead = song.lead.trim().split(/\s+/);
  song.chords = song.chords.split(' ').map((c) => CHORDS[c].split(' ').map(pitch));
}

let wanted = null; // ce ar trebui să se audă, chiar dacă sunetul nu e pornit încă
let playing = null; // { name, song, bus, step, at }
let speed = 1;

/** Cere o melodie; aceeași melodie continuă fără să o ia de la capăt. `null` = liniște. */
export function music(name, fast = false) {
  wanted = name;
  speed = fast ? 1.22 : 1;
  pump();
}

function pump() {
  const live = ctx?.state === 'running';
  const name = live && audio.on && audio.music ? wanted : null;
  if (playing && playing.name !== name) {
    const { bus } = playing;
    playing = null;
    bus.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
    setTimeout(() => bus.disconnect(), 1200);
  }
  if (!name) return;
  if (!playing) {
    const bus = ctx.createGain();
    bus.connect(tunes);
    playing = { name, song: SONGS[name], bus, step: 0, at: ctx.currentTime + 0.06 };
  }
  // Dacă browserul a stat pe loc (tab ascuns), nu recuperăm notele pierdute.
  if (playing.at < ctx.currentTime - 0.2) playing.at = ctx.currentTime + 0.05;
  while (playing.at < ctx.currentTime + 0.3) {
    beat(playing);
    playing.at += 30 / (playing.song.bpm * speed);
    playing.step++;
  }
}
setInterval(pump, 80);

function beat({ song, bus: into, step, at }) {
  const n = step % 8;
  const on = (track) => song[track][n] === 'x';
  const [root, ...chord] = song.chords[Math.floor(step / 8) % 8];
  const length = 30 / song.bpm;
  if (on('bass')) tone(n === 4 && song.bass[2] !== 'x' ? root * 1.5 : root, at, length * 1.5, { gain: 0.2, into });
  if (on('stab')) for (const f of chord) tone(f, at, length * 0.7, { type: 'square', gain: 0.018, into });
  if (on('kick')) tone(140, at, 0.16, { type: 'sine', to: 45, gain: 0.3, into });
  if (on('snare')) noise(at, 0.11, { gain: 0.09, freq: 1800, into });
  if (on('hat')) noise(at, 0.035, { gain: n % 2 ? 0.02 : 0.035, freq: 8000, into });
  const i = step % song.lead.length;
  if (!/[A-G]/.test(song.lead[i])) return;
  let held = 1;
  while (song.lead[i + held] === '-') held++;
  tone(pitch(song.lead[i]), at, length * (held + 0.35), { type: song.voice, gain: song.gain, into });
}

const THINK = ['answer', 'check', 'write', 'lie', 'draw', 'vote', 'pick', 'topic'];
/** Melodia potrivită pentru momentul jocului; `undefined` = rămâne ce se aude. */
export function tuneFor({ phase, duel, paused }) {
  if (paused) return null;
  if (['lobby', 'intro', 'scores'].includes(phase)) return 'hol';
  if (phase === 'final') return 'petrecere';
  if (phase === 'level' || THINK.includes(phase)) return duel ? 'finala' : 'gandire';
  return phase === 'skipped' ? undefined : null;
}

export const hasVoice = () => Boolean(romanian());
function romanian() {
  const voices = window.speechSynthesis?.getVoices().filter((v) => v.lang.toLowerCase().startsWith('ro')) ?? [];
  return voices.find((v) => /natural|online/i.test(v.name)) ?? voices[0];
}

/** Muzica se dă mai încet cât vorbește naratorul. */
const duck = (low) => tunes?.gain.setTargetAtTime(low ? TUNES * 0.3 : TUNES, ctx.currentTime, 0.1);

export function say(text) {
  const voice = romanian();
  if (!voice || !audio.voice || !audio.on) return;
  speechSynthesis.cancel();
  const line = new SpeechSynthesisUtterance(text.replaceAll('____', '… hmm …'));
  line.voice = voice;
  line.lang = voice.lang;
  line.volume = Math.min(1, loudness());
  line.onstart = () => duck(true);
  line.onend = line.onerror = () => { if (!speechSynthesis.speaking) duck(false); };
  speechSynthesis.speak(line);
}
export const hush = () => { window.speechSynthesis?.cancel(); duck(false); };
