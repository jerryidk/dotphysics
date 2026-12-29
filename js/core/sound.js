import { store } from './store.js';
let ac;
function note(f, at, len = .16, type = 'sine', vol = .09) {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.value = f; o.connect(g).connect(ac.destination);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.start(t); o.stop(t + len + .02);
}
const TUNES = {
  right: () => { note(659, 0); note(988, .08, .26); },
  wrong: () => note(196, 0, .22, 'triangle'),
  goal: () => { note(523, 0); note(784, .07, .24); },
  done: () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * .1, .34)),
};
export function play(name) {
  if (!store.data.sound) return;
  try { ac ??= new AudioContext(); ac.resume(); TUNES[name](); } catch { /* no audio here */ }
}
