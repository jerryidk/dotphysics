import { STEPS } from '../steps/index.js';
import { OPTIONS } from './math.js';
import { close } from './calc.js';
import { PARTS } from '../../subjects/index.js';

const LIMITS = { title: 14, text: 55, why: 45, win: 40, done: 40, passage: 75 };
const words = s => s.replace(/\$\$?[^$]*\$\$?/g, ' x ').split(/\s+/).filter(Boolean).length;

/** Checks a prepared subject. Returns a list of sentences, empty when all is well. */
export function validate(subject, katex) {
  const out = [], G = subject.glossary, introduced = new Set(), ids = new Set();
  const parse = (where, s) => {
    try { katex.renderToString(s, { ...OPTIONS, throwOnError: true }); } catch (e) { out.push(`${where}: bad TeX: ${e.message}`); }
    for (const [, k] of s.matchAll(/\\g\{([^}]*)\}/g)) if (!G[k]) out.push(`${where}: \\g{${k}} is not in the glossary`);
  };
  const text = (where, s) => {
    if ((s.match(/\$/g) ?? []).length % 2) out.push(`${where}: unbalanced $`);
    for (const m of s.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$]+)\$/g)) parse(where, m[1] ?? m[2]);
  };
  if (!/^[a-z0-9]+$/.test(subject.id)) out.push('subject id must be lower-case letters and digits only');
  for (const [k, g] of Object.entries(G)) {
    if (!g.tex || !g.say || !g.means) out.push(`glossary ${k}: needs tex, say and means`); else { parse(`glossary ${k}`, g.tex); text(`glossary ${k}`, g.means); }
  }
  for (const l of subject.lessons) {
    if (!/^[a-z0-9-]+$/.test(l.id) || ids.has(l.id)) out.push(`${l.id}: id must be unique, lower-case, with hyphens`); ids.add(l.id);
    for (const k of ['title', 'hook', 'color', 'sim', 'demo', 'lab', 'tryThis', 'note', 'glyph', 'play', 'math']) if (!l[k]) out.push(`${l.id}: needs ${k}`);
    for (const k of l.lab ?? []) if (!subject.sims[l.sim]?.controls[k]) out.push(`${l.id}: lab control "${k}" does not exist`);
    if (!l.math?.texts?.length) out.push(`${l.id}: math needs texts, where to read on`);
    if (l.math?.note) { parse(`${l.id} note`, l.math.note.tex); text(`${l.id} note`, l.math.note.text); } else out.push(`${l.id}: math needs a note`);
    for (const part of PARTS) {
      const steps = l[part]?.steps ?? [], seen = new Set();
      steps.forEach((s, i) => {
        const where = `${l.id} ${part} step ${i + 1} (${s.t})`, type = STEPS[s.t], bad = [];
        if (!type) return out.push(`${where}: unknown step type`);
        const Sim = subject.sims[s.sim ?? l[part].sim ?? l.sim];
        if (!Sim) bad.push('uses a simulation the subject does not list');
        for (const k of Object.keys({ ...s.set, ...s.after })) if (Sim && !(k in Sim.defaults)) bad.push(`sets "${k}", which its simulation does not have`);
        if (s.t === 'ask' && !s.set) bad.push('needs `set`, so that the picture shows what the question asks about. Use {} only if the picture already does');
        if (!s.title) bad.push('needs a title');
        if (type.marked) { if (!s.id || seen.has(s.id)) bad.push('needs an id that is unique in this part'); seen.add(s.id); if (!s.why && s.t !== 'derive') bad.push('needs why'); }
        type.check(s, bad, subject, Sim);
        bad.forEach(b => out.push(`${where}: ${b}`));
        for (const k in LIMITS) if (typeof s[k] === 'string' && words(s[k]) > LIMITS[k]) out.push(`${where}: ${k} has ${words(s[k])} words, at most ${LIMITS[k]}`);
        for (const k of ['title', 'text', 'why', 'win', 'done', 'hint', 'passage', 'ask', 'goal']) if (typeof s[k] === 'string') text(where, s[k]);
        if (s.t !== 'derive') (s.options ?? []).forEach(o => text(where, o));
        for (const x of [s.tex, s.start, ...(s.lines ?? []).flatMap(n => n.options), ...(s.lines ? [] : [s.answer instanceof Array ? s.answer.join(' ') : null]), ...s.extra ?? []]) if (x) parse(where, x);
        (s.lines ?? []).forEach(n => text(where, n.why));
        if (s.live && Sim) parse(where, s.live(new Sim({ ...Sim.defaults, ...s.set }).metrics()));
        (s.map ?? []).forEach(([, h]) => text(where, h));
        (s.words ?? []).forEach(w => introduced.add(w));
      });
      const marked = steps.filter(s => STEPS[s.t]?.marked).length;
      if (steps.length < 5 || steps.length > (part === 'math' ? 12 : 11)) out.push(`${l.id} ${part}: ${steps.length} steps, should be 5 to 11, or 12 for maths`);
      if (marked < 2) out.push(`${l.id} ${part}: needs at least 2 marked steps`);
      if (part === 'play' && !steps.some(s => s.t === 'play')) out.push(`${l.id} play: needs something to play`);
      if (part === 'math') {
        if (steps[0]?.t !== 'bridge') out.push(`${l.id} math: must open with a bridge step that ties the symbols to the lab`);
        else if ((steps[0].sim ?? l.math.sim ?? l.sim) !== l.sim) out.push(`${l.id} math: the bridge must show the simulation from the play part, sim: '${l.sim}'`);
        if (steps.at(-1)?.t !== 'read') out.push(`${l.id} math: must end with a passage to read`);
        for (const need of ['word', 'play']) if (!steps.some(s => s.t === need)) out.push(`${l.id} math: needs a ${need} step`);
        if (!steps.some(s => ['derive', 'solve'].includes(s.t))) out.push(`${l.id} math: needs a derive or solve step`);
      }
    }
  }
  for (const c of subject.challenges ?? []) {
    const where = `challenge ${c.id}`, Sim = subject.sims[c.sim];
    if (!/^[a-z0-9-]+$/.test(c.id) || ids.has(`!${c.id}`)) out.push(`${where}: id must be unique, lower-case, with hyphens`); ids.add(`!${c.id}`);
    if (![100, 200, 300, 400, 500].includes(c.points)) out.push(`${where}: points must be 100 to 500`);
    for (const k of ['title', 'hook', 'color', 'brief', 'texts', 'writeup', 'flags', 'needs', 'lab']) if (!c[k]?.length) out.push(`${where}: needs ${k}`);
    if (!Sim) { out.push(`${where}: unknown simulation`); continue; }
    if (c.make && !('secret' in Sim.defaults)) out.push(`${where}: its simulation has no secret to hide`);
    for (const k of c.lab ?? []) if (!Sim.controls[k]) out.push(`${where}: control "${k}" does not exist`);
    for (const n of c.needs ?? []) if (!subject.lessons.some(l => l.id === n)) out.push(`${where}: needs unknown lesson ${n}`);
    if (c.hints?.length !== 3) out.push(`${where}: needs exactly 3 hints`);
    for (const s of [c.brief, ...c.hints ?? [], ...(c.data ?? []).flat(), ...(c.writeup ?? []).map(w => w[1]), ...(c.flags ?? []).flatMap(f => [f.ask, ...(f.near ?? []).map(n => n[1])])]) text(where, s);
    (c.writeup ?? []).forEach(w => parse(where, w[0]));
    for (let i = 0; i < 40; i++) {
      const secret = c.make?.(Math.random) ?? {}, bad = c.flags.find(f => !Number.isFinite(f.answer(secret)) || !(f.tol > 0 || f.abs > 0) || (f.near ?? []).some(([g]) => close(g(secret), f.answer(secret), f) && !c.make));
      if (bad) { out.push(`${where}: flag ${bad.id} needs a finite answer, a tol or abs, and slips that differ from the answer`); break; }
    }
  }
  return out;
}

/** Lets each challenge's solver loose on its instrument. Solvers may use only what a player can see. */
export function tryChallenges(subject, attacks, rounds = 3) {
  const out = [];
  for (const c of subject.challenges) {
    if (!attacks[c.id]) { out.push(`challenge ${c.id}: has no solver in attacks.js`); continue; }
    for (let i = 0; i < rounds; i++) {
      const secret = c.make?.(Math.random) ?? {}, sim = new subject.sims[c.sim](c.make ? { ...c.set, secret } : { ...c.set }), got = attacks[c.id](sim);
      for (const f of c.flags) if (!close(got[f.id], f.answer(secret), f)) out.push(`challenge ${c.id}: the solver got ${got[f.id]} for ${f.id}, the flag is ${f.answer(secret)}`);
    }
  }
  return out;
}

/** Plays every goal of a subject without a screen. Returns the ones that are met too early or can't be reached. */
export function tryGoals(subject) {
  const out = [];
  for (const l of subject.lessons) for (const part of PARTS) {
    let sim = null;
    l[part].steps.forEach((s, i) => {
      const Sim = subject.sims[s.sim ?? l[part].sim ?? l.sim], where = `${l.id} ${part} step ${i + 1}, "${s.goal}"`;
      if (!(sim instanceof Sim)) sim = new Sim(s.set); else if (s.set) sim.set(s.set);
      if (s.t !== 'play') return;
      sim.begin(s.controls);
      if (s.test(sim.metrics())) return out.push(`${where}: already met at the start`);
      if (s.impossible) return;
      if (s.solve) sim.set(s.solve);
      const act = s.solveAct ?? (s.solve ? null : s.controls[0]);
      for (let n = 0; n < 3000; n++) { if (act && n % 30 === 0 && !sim.busy) sim.act(act); sim.step(.033); if (s.test(sim.metrics())) return; }
      out.push(`${where}: its own solution does not reach it`);
    });
  }
  return out;
}
