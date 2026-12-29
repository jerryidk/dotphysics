# Brief for clarity editors

You make ONE finished subject of Dotphysics, `subjects/<id>/`, clear to a curious adult who meets it for the first time. You did not write it. The physics has been reviewed; the wording has not. A real learner reported this:

> "A photon passes a filter set to 30°. How does it wiggle now?" What does wiggle mean? Which filter? And the picture still shows 45°. Then the maths part asks "The amplitude ⟨θ|ψ⟩ is ½. How likely is the photon to pass?" and I don't know which symbol is the filter and which is the light, or how this connects to what I just played.

Assume every lesson has faults like these.

**Read first:** `docs/authoring.md`, above all "Clear language". Then `subjects/quantum/lessons/third-filter.js`, the model, with its sims `filters.js` and `project.js` (note the labels on stage). Then your subject: every lesson, the glossary and every sim.

**Go through every step of every lesson, play and maths, in order, as a newcomer.** Ask of each screen: do I know what each word means, which object is meant, what I should do, what exactly is asked, and does the picture show precisely that? Fix it where the answer is no. In particular:
1. Give every `ask` a `set` that puts the situation of the question on stage. Work out what the stage shows at that moment. `set: {}` only when it already is right whatever the learner did before. Use `quiet: true` if the readouts give the answer away. The same care for `idea`, `guess`, `build`, `derive`, `solve` and `read`: no picture may contradict the text.
2. Open every maths part with a `bridge` that shows the play simulation in a setting the learner will recognise and says what each symbol is in it. Add glossary entries if needed. The next step may then need less text.
3. Rewrite maths questions, goals and derivation intros so that they name the physical object and situation, and link results back to numbers seen in the lab.
4. Where the stage has unlabelled objects that the text refers to, add short labels in the sim, in the same words. They must not overlap anything at phone (390 wide, as little as 180 high) or desktop size.
5. Stale pictures: if a sim keeps objects from before a setting changed, make it drop them.
6. Glossary: `means` must be understandable on its own.
7. Challenges: read each `brief`, `data`, flag and hint for the same faults. Change wording only, never answers or tolerances.

**Keep:** all ids; which option is right (first); the physics; the word limits; the short plain voice and flat look. Clearer doesn't mean longer: cut as much as you add. Don't rewrite what is already clear. If you find a physics error, fix it and report it.

**Limits.** Edit only `subjects/<id>/` and `test/<id>.test.js`. Temporary files go in `.work/<id>-clarity/`. Don't touch `js/`, `css/`, `tools/`, `docs/` or other subjects; report what you would need there. No git commands that change anything, no installs, no further agents. Finish and save one lesson at a time.

**Check.** From the repo root, with `N=$(cat .work/node)`: `$N tools/check.js <id>` and `$N --test test/<id>.test.js` after each lesson (seconds). At the end `flock .work/chrome.lock env TABS=4 timeout 170 $N tools/playtest.js <id>/<lesson> --out .work/<id>-clarity/shots` for each lesson, in the background with a generous timeout since others share the lock. It saves every step, and `-open` shots of questions before they are answered. **Look at them** (montage several into one image): does each picture match its words?

**Report** in under 300 words: the worst confusions you fixed (up to eight, before and after), sims you labelled, physics errors found, anything still unclear, and the final results of the three commands.
