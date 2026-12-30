import './seed.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { SUBJECTS, loadSubject, prepare } from '../subjects/index.js';
import { tryChallenges, tryGoals, validate } from '../js/core/validate.js';
import { loadMath } from '../js/core/math.js';

const katex = await loadMath();
const template = prepare((await import('../templates/subject/subject.js')).default);
test('the template is a valid subject', () => assert.deepEqual([...validate(template, katex), ...tryGoals(template)], []));
test('mistakes are reported', () => {
  const l = template.lessons[0], broken = { ...template, lessons: [{ ...l, math: { ...l.math, steps: l.math.steps.slice(0, -1).map((s, i) => (i !== 1 ? s : { ...s, tex: String.raw`\g{nope}{x}\frac{1`, words: ['gone'] })) } }] };
  const p = validate(broken, katex).join('\n');
  for (const m of ['bad TeX', 'nope', '"gone"', 'must end with a passage']) assert.ok(p.includes(m), `${m} in: ${p}`);
});

test('a question needs a matching picture, and maths must open from the lab', () => {
  const l = template.lessons[0], bare = { ...l, play: { ...l.play, steps: l.play.steps.map(s => (s.t === 'ask' ? { ...s, set: undefined } : s)) }, math: { ...l.math, steps: l.math.steps.slice(1) } };
  const p = validate({ ...template, lessons: [bare] }, katex).join('\n');
  for (const m of ['needs `set`', 'must open with a bridge']) assert.ok(p.includes(m), `${m} in: ${p}`);
});

for (const { id, title } of SUBJECTS) {
  const s = await loadSubject(id);
  test(`${title}: content is well formed`, () => assert.deepEqual(validate(s, katex), []));
  test(`${title}: every goal is unmet at first and can be reached`, () => assert.deepEqual(tryGoals(s), []));
  if (s.challenges.length) test(`${title}: every challenge can be solved from measurements`, async () => assert.deepEqual(tryChallenges(s, (await import(`../subjects/${id}/challenges/attacks.js`)).default), []));
}
