// Rules of the challenges: hidden values, points, hints, ranks.
import { store } from './store.js';

export const LEVELS = { 100: 'Warm-up', 200: 'Solid', 300: 'Hard', 400: 'Harder', 500: 'Brutal' };
export const HINT_COST = .2;

/** Random numbers that are always the same for one player and one challenge. */
export function randomFor(seed, key) {
  let h = seed >>> 0; for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return () => { h = (h + 0x6d2b79f5) >>> 0; let x = Math.imul(h ^ (h >>> 15), 1 | h); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 2 ** 32; };
}
export function secretOf(c) {
  if (!store.data.seed) { store.data.seed = 1 + Math.floor(Math.random() * 2 ** 31); store.save(); }
  return c.make?.(randomFor(store.data.seed, c.key)) ?? {};
}

/** got: points by flag id. hints: how many were opened. gave: the solution was shown. */
export const record = c => store.data.flags[c.key] ?? { got: {}, hints: 0, gave: false, notes: '' };
export const pointsOf = c => Object.values(record(c).got).reduce((a, b) => a + b, 0);
export const solved = c => c.flags.every(f => f.id in record(c).got);
export const worth = c => Math.round(c.points / c.flags.length * Math.max(.2, 1 - HINT_COST * record(c).hints));
export function change(c, patch) { store.data.flags[c.key] = { ...record(c), ...patch }; store.save(); }

export function score(subject) {
  const all = subject.challenges, points = all.reduce((a, c) => a + pointsOf(c), 0), flags = all.flatMap(c => c.flags).length;
  const got = all.reduce((a, c) => a + Object.keys(record(c).got).length, 0), share = flags ? got / flags : 0;
  return { points, max: all.reduce((a, c) => a + c.points, 0), got, flags, rank: share >= 1 ? 'Professor' : share >= .6 ? 'Theorist' : share >= .25 ? 'Experimenter' : share > 0 ? 'Observer' : 'Newcomer' };
}
/** The easiest unsolved challenge whose lessons are done, or else the easiest unsolved one. */
export function suggest(subject) {
  const open = subject.challenges.filter(c => !solved(c) && !record(c).gave).sort((a, b) => a.points - b.points);
  const ready = c => c.needs.every(id => store.data.done[`${subject.id}/${id}:math`]);
  return open.find(ready) ?? null;
}
