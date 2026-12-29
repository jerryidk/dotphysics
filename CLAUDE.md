# Dotphysics

Learn science by playing first, then reading the maths. Static ES modules, no build step, no npm packages. Nix provides everything (`nix develop`).

- `js/core/` engine, `js/steps/` step types, `subjects/<id>/` content. Content never needs engine changes.
- Writing or changing lessons: follow `docs/authoring.md`. From a textbook: use the `add-module` skill.
- Before you call work done, run in parallel: `node --test test/*.test.js`, `node tools/playtest.js`.
- Never rename the `id` of a lesson or step that has shipped. Saved progress depends on it. If the saved format changes, extend `migrate` in `js/core/store.js`.
- Look: flat lesson colour, ink drawing, white or near-black chrome, one idea per screen. No gradients, shadows or emoji.
