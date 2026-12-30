import './seed.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, migrate, schedule, streak } from '../js/core/store.js';
import { close, evaluate as parse } from '../js/core/calc.js';
import { randomFor } from '../js/core/ctf.js';
import { derive } from '../js/steps/derive.js';

const T = '2026-03-02', days = (...ago) => Object.fromEntries(ago.map(n => [addDays(T, -n), 20]));
test('streaks', () => {
  assert.equal(streak({}, T), 0);
  assert.equal(streak(days(0, 1, 2), T), 3);
  assert.equal(streak(days(1, 2), T), 2, 'today is not over yet');
  assert.equal(streak(days(0, 2, 3), T), 3, 'one rest day is free');
  assert.equal(streak(days(0, 2, 4), T), 2, 'a second rest day in a week is not');
  assert.equal(streak(days(0, 3), T), 1, 'two missed days end it');
});
test('spaced review', () => {
  const a = schedule(undefined, true, T), b = schedule(a, true, T);
  assert.equal(a.due, addDays(T, 1)); assert.equal(b.due, addDays(T, 3));
  assert.deepEqual(schedule(b, false, T), { box: 0, due: T });
});
test('progress from the first version is kept', () => {
  const d = migrate({ done: { 'one-dot': T }, cards: { 'one-dot.dark': { box: 1, due: T } }, days: days(0), resume: { lesson: 'wall' } });
  assert.deepEqual(d.done, { 'quantum/one-dot': T }); assert.ok(d.cards['quantum/one-dot.dark']); assert.equal(Object.keys(d.days).length, 1);
  assert.equal(migrate(d), d);
});
test('typed answers', () => {
  for (const [s, v] of [['12', 12], ['0,5', .5], ['1/2', .5], ['1,200', 1200], ['5.8e2', 580], ['5.8 × 10^2', 580], ['−3', -3], ['.5', .5], ['2*sqrt(2)', 2 * Math.SQRT2], ['2√2', 2 * Math.SQRT2], ['pi^2/4', Math.PI ** 2 / 4], ['-2^2', -4], ['3cos(60 deg)', 1.5], ['cos(9°)^20', Math.cos(Math.PI / 20) ** 20], ['1-exp(-1)', 1 - Math.exp(-1)], ['2(3+4)', 14], ['1/3', 1 / 3], ['12,000.5', 12000.5]]) assert.ok(Math.abs(parse(s) - v) < 1e-9, `${s} gave ${parse(s)}`);
  for (const s of ['', 'abc', '1/0', '2+', '(1', '1 2', 'constructor', 'sqrt', 'alert(1)']) assert.ok(Number.isNaN(parse(s)), s);
  assert.ok(close(579, 580, { tol: .03 })); assert.ok(!close(500, 580, { tol: .03 }));
});
test('a wrong derivation is caught', () => {
  const p = []; derive.check({ start: 'a', done: 'x', lines: [{ options: ['a', 'b'], why: 'w' }], equal: [x => Math.sin(2 * x), x => 2 * Math.sin(x)] }, p);
  assert.equal(p.length, 1);
});
test('hidden values are fixed for a player and differ between players', () => {
  const a = randomFor(1, 'x'), b = randomFor(1, 'x'), c = randomFor(2, 'x'), v = [a(), a(), a()];
  assert.deepEqual(v, [b(), b(), b()]); assert.notEqual(v[0], c()); assert.ok(v.every(x => x >= 0 && x < 1));
});
