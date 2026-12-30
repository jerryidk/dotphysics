import { rich, tex } from '../core/math.js';
import { recall } from './choice.js';

export const idea = {
  label: 'The idea',
  check() {},
  open(ctx, s, work) {
    if (s.recall && ctx.memory.guess) { work.innerHTML = recall(ctx.memory.guess); }
    ctx.done();
  },
};

/** Introduces symbols from the subject's glossary. They join the phrasebook. */
export const word = {
  label: 'New symbols', roomy: true,
  check(s, p, subject) { if (!s.words?.length) p.push('needs words'); for (const w of s.words ?? []) if (!subject.glossary[w]) p.push(`"${w}" is not in the glossary`); },
  open(ctx, s, work) {
    work.innerHTML = `<dl class="words">${s.words.map(w => { const g = ctx.subject.glossary[w]; return `<div><dt>${tex(g.tex)}</dt><dd><b>“${g.say}”</b> ${rich(g.means)}</dd></div>`; }).join('')}</dl>`;
    ctx.done();
  },
};

/** Opens the maths part. Shows the simulation from the play part again and says what each symbol stands for in it. */
export const bridge = {
  label: 'From the lab to the maths', roomy: true,
  check(s, p, subject) {
    if (!(s.map?.length >= 2 && s.map.length <= 4)) p.push('needs a map of 2 to 4 [glossary key, what it is in the lab]');
    for (const [k, h] of s.map ?? []) { if (!subject.glossary[k]) p.push(`"${k}" is not in the glossary`); if (!h) p.push(`"${k}" needs a sentence`); }
    if (!s.text) p.push('needs text that recalls the play part');
  },
  open(ctx, s, work) {
    work.innerHTML = `<dl class="words">${s.map.map(([k, h]) => { const g = ctx.subject.glossary[k]; return `<div><dt>${tex(g.tex)}</dt><dd><b>“${g.say}”</b> ${rich(h)}</dd></div>`; }).join('')}</dl>`;
    ctx.done();
  },
};
