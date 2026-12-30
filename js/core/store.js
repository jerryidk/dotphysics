// Progress lives in this browser only.
const KEY = 'dotphysics.v1', OLD = 'duoscience.v1'; // OLD: the app's first name
export const GOAL = 20;
const GAPS = [0, 1, 3, 7, 16, 35]; // days until a question returns

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function addDays(key, n) { const [y, m, d] = key.split('-').map(Number); return dayKey(new Date(y, m - 1, d + n)); }

/**
 * Days in a row up to today. An unfinished today never breaks it, and one missed
 * day in any seven is forgiven, because adults have lives.
 */
export function streak(xpByDay, today = dayKey()) {
  let n = 0, rest = -Infinity;
  const on = i => (xpByDay[addDays(today, -i)] ?? 0) > 0;
  for (let i = on(0) ? 0 : 1; ; i++) {
    if (on(i)) n++;
    else if (on(i + 1) && i - rest >= 7) rest = i;
    else return n;
  }
}

/** Spaced repetition: right answers move a question further away, a miss brings it back. */
export function schedule(card, right, today = dayKey()) {
  const box = right ? Math.min((card?.box ?? 0) + 1, GAPS.length - 1) : 0;
  return { box, due: addDays(today, GAPS[box]) };
}

/** Version 1 had one subject and no maths. Qualify its lesson ids so nothing is lost. */
export function migrate(d) {
  if (d.v === 2) return d;
  const q = o => Object.fromEntries(Object.entries(o ?? {}).map(([k, v]) => [k.includes('/') ? k : `quantum/${k}`, v]));
  return { ...d, v: 2, done: q(d.done), cards: q(d.cards), resume: null };
}

/** Done keys: `subject/lesson` for the play part, `subject/lesson:math` for the maths. */
export const partKey = (lessonKey, part) => (part === 'math' ? `${lessonKey}:math` : lessonKey);

const blank = () => ({ v: 2, done: {}, days: {}, cards: {}, sound: true, resume: null, flags: {}, seed: 0 });
let data = blank();
try { data = { ...blank(), ...migrate(JSON.parse(localStorage.getItem(KEY) ?? localStorage.getItem(OLD)) ?? {}) }; } catch { /* first visit or storage blocked */ }

export const store = {
  get data() { return data; },
  save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* keep going in memory */ } },
  reset() { data = blank(); this.save(); try { localStorage.removeItem(OLD); } catch { /* storage blocked */ } },
  get xp() { return Object.values(data.days).reduce((a, b) => a + b, 0); },
  get today() { return data.days[dayKey()] ?? 0; },
  get streak() { return streak(data.days); },
  earn(xp) { const k = dayKey(); data.days[k] = (data.days[k] ?? 0) + xp; this.save(); },
  answer(id, right) { data.cards[id] = schedule(data.cards[id], right); this.save(); },
  isDone(l, part) { return !!data.done[partKey(l.key, part)]; },
  due(subject) { const t = dayKey(); return Object.keys(data.cards).filter(k => subject.questions[k] && data.cards[k].due <= t).sort((a, b) => data.cards[a].box - data.cards[b].box); },
  finish(l, part) { data.done[partKey(l.key, part)] ??= dayKey(); data.resume = null; this.save(); },
};
