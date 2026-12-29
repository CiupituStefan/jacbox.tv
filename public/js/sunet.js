// Sunete sintetizate pe loc (fără fișiere) și naratorul, dacă browserul are voce în română.
let ctx, out;
export const audio = { on: true, voice: true };

export function unlock() {
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = 0.5;
    out.connect(ctx.destination);
  }
  return ctx.resume().then(() => ctx.state === 'running');
}

function note(freq, at, length, { type = 'triangle', gain = 0.3, to = freq } = {}) {
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + length);
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(gain, t + 0.012);
  env.gain.exponentialRampToValueAtTime(0.001, t + length);
  osc.connect(env).connect(out);
  osc.start(t);
  osc.stop(t + length + 0.05);
}

const SOUNDS = {
  interfon: () => { for (const t of [0, 0.22]) { note(440, t, 0.18, { type: 'square', gain: 0.09 }); note(554, t, 0.18, { type: 'square', gain: 0.07 }); } },
  pop: () => note(420, 0, 0.1, { to: 880, gain: 0.25 }),
  tic: () => note(1100, 0, 0.05, { type: 'square', gain: 0.07 }),
  faza: () => [392, 523, 659].forEach((f, i) => note(f, i * 0.09, 0.22)),
  suspans: () => { for (let i = 0; i < 12; i++) note(110 + i * 4, i * 0.1, 0.09, { type: 'sawtooth', gain: 0.05 + i * 0.008 }); },
  dezvaluire: () => [523, 659, 784].forEach((f) => note(f, 0, 0.5, { gain: 0.18 })),
  minciuna: () => note(300, 0, 0.55, { type: 'sawtooth', to: 110, gain: 0.16 }),
  victorie: () => [523, 523, 523, 698, 880, 784, 880, 1047].forEach((f, i) => note(f, [0, 0.13, 0.26, 0.4, 0.62, 0.84, 0.95, 1.1][i], i === 7 ? 0.9 : 0.2, { gain: 0.25 })),
};

export function play(name, delay = 0) {
  if (!audio.on || ctx?.state !== 'running') return;
  if (delay) return void setTimeout(() => play(name), delay);
  SOUNDS[name]();
}

export const hasVoice = () => Boolean(romanian());
function romanian() {
  const voices = window.speechSynthesis?.getVoices().filter((v) => v.lang.toLowerCase().startsWith('ro')) ?? [];
  return voices.find((v) => /natural|online/i.test(v.name)) ?? voices[0];
}

export function say(text) {
  const voice = romanian();
  if (!voice || !audio.voice || !audio.on) return;
  speechSynthesis.cancel();
  const line = new SpeechSynthesisUtterance(text.replaceAll('____', '… hmm …'));
  line.voice = voice;
  line.lang = voice.lang;
  speechSynthesis.speak(line);
}
export const hush = () => window.speechSynthesis?.cancel();
