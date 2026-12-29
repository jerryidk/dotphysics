# Brief for physics reviewers

You review ONE finished subject of Dotphysics in `subjects/<id>/`. You did not write it. Assume it contains mistakes and find them. Learners will trust every line, and hope to read graduate textbooks afterwards.

Read `docs/authoring.md` for the format, then every lesson, the glossary, all sims, `challenges/index.js` and `challenges/attacks.js`. Skip `outline.md` until the end, so that its reasoning doesn't steer you.

Check, by your own calculation:
1. Every physical claim, number, unit, sign, factor of 2 or π, limit and date. Recompute with node where numbers are involved.
2. Every derivation line, and the reason given for it. Is each wrong option really wrong, and the marked one the only right one? Same for `ask`, `read` and `guess` options (the first option is the right one).
3. Sims: is the implemented physics what the text says? Do axis labels, units and readouts match the code? Are simplifications admitted to the learner?
4. Challenges: is each brief complete enough to solve without reading the code? Do conventions (signs, angle ranges, units) leave one answer only? Does the tolerance accept a correct method and reject the slips? Can a hidden value be read off without doing the physics? Does the write-up hold?
5. Notation: is every symbol in each `passage` taught or tappable (`\g{}`)? Does one letter mean two things without warning?
6. Books, papers and attributions: check by web search the ones that name a paper, a year or a chapter. Correct or soften what you can't confirm.
7. Wording that is misleading, unclear or patronising. Leave style alone otherwise.

Fix what you are sure of, directly, with small edits. Never rename step, lesson, challenge or flag ids. Edit only `subjects/<id>/` and `test/<id>.test.js`; temporary files go in `.work/<id>-review/`. No git changes, no installs, no further agents. List, but don't change, anything that is a matter of judgement.

Then run, from the repo root inside `nix develop`: `node tools/check.js <id>`, `node --test test/<id>.test.js`, and once `flock .work/chrome.lock env TABS=4 timeout 170 node tools/playtest.js <id> --out .work/<id>-review/shots` (other agents may share the lock, so run it in the background with a generous timeout). Look at the screenshots of whatever you changed on stage.

Report in under 350 words: errors found and fixed (each in one line: where, what was wrong, what it says now), open judgement calls, final results of the three commands, and your honest verdict on whether a physicist would sign this off.

After the physics review, a second fresh agent edits for clarity with `docs/clarity.md`.
