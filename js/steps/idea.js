import { rich, tex } from '../core/math.js';
import { recall } from './choice.js';

export const idea = {
  label: 'The idea',
  check() {},
  open(ctx, s, work) {
    if (s.recall && ctx.memory.guess) { work.innerHTML = recall(ctx.memory.guess); ctx.memory.guess = null; }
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
