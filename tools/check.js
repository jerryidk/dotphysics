// node tools/check.js [subject]   Checks lesson files and tries every goal.
import { SUBJECTS, loadSubject } from '../subjects/index.js';
import { tryChallenges, tryGoals, validate } from '../js/core/validate.js';
import { loadMath } from '../js/core/math.js';

const only = process.argv[2], katex = await loadMath(); let bad = 0;
if (only && !SUBJECTS.some(s => s.id === only)) { console.error(`No subject "${only}" in subjects/index.js`); process.exit(1); }
for (const { id } of SUBJECTS.filter(s => !only || s.id === only)) {
  const s = await loadSubject(id), problems = [...validate(s, katex), ...tryGoals(s), ...(s.challenges.length ? tryChallenges(s, (await import(`../subjects/${id}/challenges/attacks.js`)).default) : [])];
  bad += problems.length;
  console.log(`${id}: ${s.lessons.length} lessons, ${Object.keys(s.questions).length} questions, ${s.challenges.length} challenges, ${problems.length} problems`);
  problems.forEach(p => console.log(`  ${p}`));
}
process.exit(bad ? 1 : 0);
