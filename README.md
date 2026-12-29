# Dotphysics

Learn science by playing with it, then learn to read its mathematics. Six subjects so far: quantum physics, classical physics, electrodynamics, thermodynamics, solid state physics and nuclear physics. Each has seven lessons, every one with a play part and a maths part around live simulations, and a set of capture-the-flag challenges.

## Run it

Nix provides everything. There are no npm packages and no build step.

```sh
nix run            # serve this folder at http://localhost:5173 (add `-- 8080` for another port)
nix develop        # shell with Node and the web server
node --test test/*.test.js   # inside the shell: physics, content and learning rules
node tools/playtest.js       # plays every lesson in Chrome (add a subject id to play just that one)
nix build          # test, then put the static site in ./result
```

If Nix says flakes are disabled, add `experimental-features = nix-command flakes` to `~/.config/nix/nix.conf`.

## How a lesson works

**Play.** Guess, play, idea, check. You commit to a prediction, reach a goal in the simulation, read one thought, then answer a question. No formulas.

**Maths.** The same idea in the notation of a graduate textbook. Equations follow the simulation as you drag, every symbol can be tapped, and you translate sentences into formulas, choose the next line of a derivation, work out a number, and finish by reading a textbook-style passage. Symbols collect in a phrasebook with how to say them.

**Challenges.** Capture the flag, for physics. An instrument hides a value; measure it, do the maths, hand in the number. Hidden values differ per player. Answers can be typed as formulas, common slips get a specific nudge, hints lower the points, and a write-up with further reading opens at the end. Flags are checked in the browser, so a determined player can read them in the code: before adding a public leaderboard, move that check to a server.

Missed questions return at the end of the lesson, and all questions return over days (1, 3, 7, 16, 35).

Borrowed from Duolingo: a path, short sessions, streaks, a daily goal, spaced review, a character. Left out on purpose: hearts, guilt and leaderboards. One missed day a week never breaks a streak.

## Add a subject

```sh
node tools/new-subject.js solidstate "Solid state physics"
```

See `docs/authoring.md`. To have an agent do it from a book, open Claude Code here and type `/add-module` with the file and chapters. It proposes an outline first, then builds and checks the lessons.

## Where things are

| Path | What |
| --- | --- |
| `subjects/` | One folder per subject: lessons, simulations, glossary, challenges |
| `templates/subject/` | What a new subject starts from |
| `js/core/` | Lesson player, stage, maths, progress, content checks |
| `js/steps/` | One file per kind of step |
| `js/main.js` | Home, lab and notes screens |
| `js/challenge.js` | Challenge board and flag desk; rules are in `js/core/ctf.js` |
| `tools/` | New subject, content check, playtest |
| `test/` | Physics against known results, content rules, learning rules |
