# Writing a module

A subject is one folder in `subjects/`. The app, the reviews, the lab, the phrasebook and the checks pick it up from its files. Nothing in `js/` needs to change.

```sh
node tools/new-subject.js solidstate "Solid state physics" "#7cc4ff"   # copies templates/subject and registers it
node tools/check.js solidstate          # content rules, TeX, derivations, every goal (seconds)
node tools/playtest.js solidstate       # plays it in Chrome, reports problems, saves screenshots
node tools/playtest.js solidstate/bands # one lesson, at phone and desktop size
```

```
subjects/solidstate/
  subject.js      id, title, glossary, sims, lessons in order
  glossary.js     every symbol: tex, say (read aloud), means
  sims/*.js       simulations
  lessons/*.js    one file per lesson
  outline.md      the plan and its sources (see the add-module skill)
```

The best model to copy from is `subjects/quantum`. `templates/subject/lessons/half-life.js` is the smallest complete lesson.

## A lesson

One idea, in two parts. **Play** builds the intuition without a formula. **Math** says the same thing in the notation of a graduate text, with a simulation still in view, and ends with a passage to read.

| Field | Meaning |
| --- | --- |
| `id`, `title`, `hook`, `color`, `glyph` | `glyph` is the inside of a 48×48 SVG with 4 px strokes. Text and drawing are dark ink, so pick a light or mid-tone colour |
| `sim`, `demo` | Name in `sims`, and settings that look good on the home poster |
| `lab`, `tryThis` | Controls for free play, and two experiments to suggest |
| `note` | `[headline, sentence]`, the thing to remember |
| `play.steps`, `math.steps` | 5 to 11 steps each, 12 for maths. At least 2 marked in each part |
| `math.title`, `math.hook`, `math.note` | `note` is `{ tex, text }`, the key equation |
| `math.texts` | `[book, where]` pairs: what the learner can now open |
| `math.sim`, `math.demo`, `math.lab` | Optional. A simulation made for the maths. `lab` is `{ controls, tryThis }` |

## Steps

Every step has `t`, `title`, and may have `text`, `set` (changes the simulation), `sim`, `show`, `tex` (a displayed equation) and `live: m => tex` (an equation that follows the simulation; `m` is `metrics()`). `quiet: true` hides the readouts until the question is answered, for when they would give it away. `after` changes the simulation once it is answered. Marked steps need an `id` and return in reviews. **Never rename a published `id`**, because progress hangs on it.

| `t` | For | Fields |
| --- | --- | --- |
| `guess` | A prediction, never marked | `options` |
| `play` | A goal in the simulation | `controls`, `goal`, `test(m)`, `win`, `solve` (settings that reach it), `solveAct` (action to press), `progress(m)`, `hint`. Or `impossible: true` with `giveUp` |
| `idea` | One thought | `recall: true` shows the learner's last guess |
| `ask` * | A question | `options`, right one first, and `why` |
| `bridge` | Opens every maths part: what each symbol stands for in the lab | `map`: 2 to 4 pairs `[glossary key, what it is in the lab]`, `text` that recalls the play part. Must show the simulation of the play part: set `sim` if the maths uses another. The sentences also appear when the learner taps the symbol |
| `word` | New symbols | `words`, glossary keys. They join the phrasebook |
| `build` * | Translate a sentence into a formula | `answer` tiles, `extra` tiles, `also` (other right orders), `why` |
| `derive` * | A derivation | `start`, `lines: [{ options, why }]` as bare TeX, right one first, `done`, `equal` |
| `solve` * | A number | `answer: () => number`, `tol` (relative), `unit`, `hint`, `why` |
| `read` * | Textbook prose | `passage`, `ask`, `options`, `why` |

\* marked

**TeX.** Write strings as `` t`...` `` with `const t = String.raw`. Use `$...$` inside sentences and `$$...$$` in passages. `tex`, `live`, tiles and derivation lines are bare TeX. `\g{key}{tex}` makes a symbol tappable.

**`equal` catches algebra slips.** Give one function for `start` and one per line, each returning the value of that expression for the same random inputs between 0.2 and 1.2. The check fails unless they agree. Use `null` where a line isn't an equality with the others. Write each function from the TeX of its own line, not from the line before.

## Simulations

Extend `Sim` from `js/core/sim.js`: `static defaults`, `static controls` (`range`, `toggle` or `action`), `draw(ctx, w, h)`, `metrics()`, `readout()`, and when needed `init`, `changed`, `step(dt)`, `act(key)`, `begin(controls)`, `busy`, `warm()`, `drag(x, y, w, h, start)`.

- Compute real physics and export the pure functions, so that `test/` can compare them with a known result. Start each test file with `import './seed.js'`, which makes `Math.random` repeatable.
- Draw flat, in `INK` and `PALE` on the lesson's colour. Leave `headroom(h)` clear at the top. It must read at 390×230 and at 730×730.
- Dot, the ball with eyes, plays the lead where it makes sense. Use the `dot()` helper. The text never uses that name.
- Say what is simplified, in the lesson or on the label.

## Challenges

Optional: `challenges` in `subject.js`, an array from `challenges/index.js`. A challenge is a capture-the-flag puzzle at graduate level. The best ones are an **instrument with something sealed inside**: the player chooses settings, reads noisy data, and has to know the theory to get the number out.

| Field | Meaning |
| --- | --- |
| `id`, `title`, `hook`, `color`, `points` | `points`: 100 one idea, 200 two ideas, 300 a real problem-set question, 400 to 500 several techniques together |
| `needs` | Lesson ids it builds on. Shown as advice, never a lock |
| `sim`, `set`, `lab` | The instrument, its settings, the controls the player gets |
| `make(rand)` | Hidden values, fixed per player. They reach the simulation as `this.p.secret`. Never print them, or anything that gives them away directly |
| `brief`, `data` | The situation in under 80 words, and constants or definitions as `[name, value]` |
| `flags` | `{ id, ask, unit, answer(secret), tol or abs, near }`. Several flags let people score part of a problem |
| `near` | `[value(secret), message]` for slips people really make: a missing square, 2π, a wrong sign. The message names the slip, not the answer |
| `hints` | Exactly 3: a direction, the formula, the method |
| `writeup`, `texts` | `[TeX, sentence]` pairs, and where to read on: papers, chapters, search terms |

`challenges/attacks.js` holds one solver per challenge, used only by the checks. It gets the instrument and must find every flag **from what a player can see**, using the theory and not the code of the simulation. This proves that the puzzle is solvable and the tolerance is fair. Choose `tol` so that a careful minute of measuring is enough, and a wrong method is not: the values in `near` must fall outside it.

Limit the instrument so that brute force fails: too few filters, no direct readout, a scale that hides the second-order effect.

## Clear language

A learner sees one screen at a time, may have had a week off, and can't ask. Each screen must stand on its own.

1. **Say which one.** Never "a filter", "it", "the state" or "this" when the picture holds two. Name it as the picture labels it: "the middle filter". The ball with eyes is always called by what it is there, such as "the electron" or "the magnet", never "Dot".
2. **The picture shows what the words say.** Give a question the `set` that puts its numbers and objects on stage. The check requires `set` on every `ask`. Labels on stage use the words of the text.
3. **Use the real term, and explain it once in plain words**, where it first appears: "The way the line points is its polarisation." Then keep that term. No private slang (wiggle, arrow, twin, shadow) unless it is tied to the real term, and never two names for one thing.
4. **A question asks one thing**, about a situation that is fully stated: what is given, what is asked, measured how, compared with what. Someone who knows the physics must be able to answer it without having seen the lesson.
5. **Every maths step names its physical object.** Not "The amplitude is ½. How likely is it to pass?" but "The photon is vertical and the filter is at 60°, so its amplitude to pass is ½. What is the chance that this photon passes?"
6. **Maths goes back to the lab.** Open with a `bridge`. When a result equals something the learner measured, say so, with the number.
7. **Define a symbol before using it**, or make it tappable with `\g{}`. Derivations say in `text` which situation they describe and what is being worked out.
8. **`why` answers "why?"** in terms of the situation on screen, and says what is wrong with the tempting answer if there is one.
9. Goals say what to change and what to watch, in words that match the control labels and readouts.

`subjects/quantum/lessons/third-filter.js` is the model.

## Voice

Short, plain sentences to a curious adult. No jokes at the learner's expense, no exclamation marks to sell excitement, no history lessons. Wrong options are things people really believe. `why` explains the reason, not just the answer. The check enforces word limits: `text` 55, `why` 45, `win` 40, `passage` 75.

## A new step type

Add a file to `js/steps/` with `label`, `marked`, `roomy`, `check` and `open`, and list it in `js/steps/index.js`. Teach `tools/playtest.js` how to answer it.
