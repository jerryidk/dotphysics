import { PARTS, SUBJECTS, loadSubject } from '../subjects/index.js';
import { GOAL, addDays, dayKey, store } from './core/store.js';
import { Stage, controls } from './core/stage.js';
import { dotSvg, glyph, icon } from './core/art.js';
import { loadMath, rich, settle, tex, useGlossary } from './core/math.js';
import { runPlayer, sources } from './core/player.js';
import { board, runChallenge } from './challenge.js';
import { LEVELS, suggest } from './core/ctf.js';
import { about, siteFooter } from './core/site.js';

const root = document.getElementById('app');
let leave = null, subject, turn = 0;

const link = (l, part) => `#${part}-${subject.id}-${l.id}`;
const titleOf = (l, part) => (part === 'math' ? l.math.title : l.title);

/** What to do next: carry on after the furthest finished part, then return to anything skipped. */
function upNext() {
  const all = subject.lessons.flatMap(l => PARTS.map(part => ({ l, part, done: store.isDone(l, part) })));
  const last = all.findLastIndex(x => x.done);
  return all.find((x, i) => i > last && !x.done) ?? all.find(x => !x.done) ?? null;
}
const nextLink = () => { const n = upNext(); return n && { href: link(n.l, n.part), title: titleOf(n.l, n.part) }; };

const shell = (tab, body) => {
  const tabs = [['learn', 'Learn'], ['lab', 'Lab'], ...(subject.challenges.length ? [['challenges', 'Challenges']] : []), ['notes', 'Notes']];
  return `<header class="top"><a class="logo" href="#learn-${subject.id}">${dotSvg('happy')}<span>Dotphysics</span></a>
    <nav>${tabs.map(([k, n]) => `<a href="#${k}-${subject.id}" ${k === tab ? 'aria-current="page"' : ''}>${icon(k)}<span>${n}</span></a>`).join('')}</nav>
    <p class="streak ${store.today ? 'lit' : ''}" title="${store.today ? 'You have learned today' : 'Learn something today to keep it going'}">${icon('flame')}<b>${store.streak}</b><span class="sr">day streak</span></p></header>
    ${SUBJECTS.length > 1 ? `<div class="subjects" role="navigation" aria-label="Subjects">${SUBJECTS.map(s => `<a href="#${tab === 'about' ? 'learn' : tab}-${s.id}" style="--c:${s.color}" ${s.id === subject.id ? 'aria-current="true"' : ''}>${s.title}</a>`).join('')}</div>` : ''}${body}${siteFooter()}`;
};

function learn() {
  const L = subject.lessons, next = upNext(), l = next?.l ?? L.at(-1), part = next?.part ?? 'play', maths = part === 'math', due = store.due(subject), dare = suggest(subject);
  const r = store.data.resume, resuming = r?.lesson === l.key && r.part === part && r.at > 0;
  const skip = maths ? L.find(x => !store.isDone(x, 'play')) : null;
  const today = dayKey(), week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const ring = Math.min(1, store.today / GOAL), C = 2 * Math.PI * 30, row = 164, H = L.length * row, X = i => (i % 2 ? 78 : 22);
  const seg = i => `M${X(i)} ${i * row + 60}C${X(i)} ${i * row + 145} ${X(i + 1)} ${i * row + 139} ${X(i + 1)} ${(i + 1) * row + 60}`;
  const node = (x, i) => {
    const p = store.isDone(x, 'play'), m = store.isDone(x, 'math'), open = p || i === 0 || store.isDone(L[i - 1], 'play') || next?.l === x, now = next?.l === x;
    const ball = `<span class="ball">${glyph(x)}${p && m ? `<i>${icon('check')}</i>` : ''}</span>`;
    return `<div class="node ${p ? 'done' : open ? 'open' : 'later'} ${now ? 'now' : ''} ${i % 2 ? 'r' : 'l'}" style="top:${i * row}px;--c:${x.color}">
      ${open ? `<a href="${link(x, p && !m ? 'math' : 'play')}" aria-label="${x.title}">${ball}</a>` : ball}
      <div class="name"><b>${x.title}</b>${open ? `<span class="parts"><a href="${link(x, 'play')}" class="${p ? 'ok' : ''}">${p ? icon('check') : ''}Play</a>${p || m ? `<a href="${link(x, 'math')}" class="${m ? 'ok' : ''}">${m ? icon('check') : ''}Maths</a>` : ''}</span>` : '<small>After the one before</small>'}</div></div>`;
  };
  root.innerHTML = shell('learn', `<main>
    <section class="hero" style="background:${l.color}"><div class="art"></div><div class="copy">
      <p class="kind">${!next ? `You finished ${subject.title.toLowerCase()}` : maths ? `The maths of “${l.title}”` : `${subject.title}, lesson ${L.indexOf(l) + 1} of ${L.length}`}</p>
      <h1>${titleOf(l, part)}</h1><p>${maths ? l.math.hook : l.hook}</p>
      <div class="acts"><a class="btn" href="${link(l, part)}">${resuming ? 'Pick up where you left off' : !next ? 'Play it again' : maths ? 'Learn the maths' : 'Start, about 3 minutes'}</a>
      ${skip ? `<a class="btn quiet" href="${link(skip, 'play')}">Later, go to ${skip.title}</a>` : ''}</div></div></section>
    <div class="home">
      <section class="path" aria-label="Lessons" style="height:${H}px">
        <svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true">${L.slice(1).map((_, i) => `<path d="${seg(i)}" class="${store.isDone(L[i], 'play') ? 'known' : ''}"/>`).join('')}</svg>${L.map(node).join('')}
      </section>
      <aside>
        <section class="today"><svg viewBox="0 0 72 72" role="img" aria-label="${store.today} of ${GOAL} XP today"><circle cx="36" cy="36" r="30"/><circle class="on" cx="36" cy="36" r="30" stroke-dasharray="${C * ring} ${C}" transform="rotate(-90 36 36)"/></svg>
          <div><h2>${ring >= 1 ? 'Today’s goal is done' : 'One lesson today'}</h2><p>${store.today} of ${GOAL} XP</p></div></section>
        <section><ol class="week">${week.map(d => { const [y, m, dd] = d.split('-').map(Number), dt = new Date(y, m - 1, dd); return `<li class="${store.data.days[d] ? 'on' : ''} ${d === today ? 'is' : ''}"><span>${dt.toLocaleDateString('en', { weekday: 'narrow' })}</span><i></i><span class="sr">${dt.toLocaleDateString('en', { weekday: 'long' })}: ${store.data.days[d] ? 'learned' : 'no lesson'}</span></li>`; }).join('')}</ol>
          <p>Miss a day and your streak survives. You get one free day a week.</p></section>
        <section><h2>Review</h2><p>${due.length ? `${due.length} ${due.length === 1 ? 'question is' : 'questions are'} ready to come back.` : 'Nothing is due. Questions return just before you’d forget them.'}</p>
          ${due.length ? `<a class="btn soft" href="#review-${subject.id}">Review now</a>` : ''}</section>
        ${dare ? `<section><h2>Ready for a challenge?</h2><p>${dare.hook}</p><a class="btn soft" href="#challenge-${subject.id}-${dare.id}">${LEVELS[dare.points]}, ${dare.points} points</a></section>` : ''}
      </aside>
    </div></main>`);
  const st = new Stage(root.querySelector('.art'), { readouts: false, interactive: false }), p = l[part];
  st.load(subject.sims[p.sim ?? l.sim], p.demo ?? l.demo, l.color); st.sim.warm();
  return () => st.stop();
}

/** Each simulation once: lessons first, then the ones made for the maths. */
const benches = () => [...subject.lessons.map(l => ({ l, part: 'play', title: l.title, sim: l.sim, demo: l.demo, keys: l.lab, tryThis: l.tryThis, show: l.play.show ?? 'gap' })),
  ...subject.lessons.filter(l => l.math.lab).map(l => ({ l, part: 'math', title: l.math.title, sim: l.math.sim, demo: l.math.demo, keys: l.math.lab.controls, tryThis: l.math.lab.tryThis }))];

function lab() {
  root.innerHTML = shell('lab', `<main class="page"><h1>Lab</h1><p>Every simulation, every control, no goals. Nothing is locked.</p>
    <div class="tiles">${benches().map(b => `<a href="#${b.part === 'math' ? 'mathlab' : 'bench'}-${subject.id}-${b.l.id}" style="background:${b.l.color}">${b.part === 'math' ? `<div class="eq">${tex(b.l.math.note.tex)}</div>` : glyph(b.l)}<b>${b.title}</b><span>${b.tryThis[0]}</span></a>`).join('')}</div></main>`);
  settle(root);
}

function bench(l, part) {
  const b = benches().find(x => x.l === l && x.part === part); if (!b) return lab();
  root.innerHTML = `<div class="player"><header><a class="iconbtn" href="#lab-${subject.id}" aria-label="Back to the lab">${icon('close')}</a><b>${b.title}</b></header>
    <div id="stage"></div><main class="panel"><div class="body"><p class="kind">Lab</p><h1>Play freely</h1><div class="controls"></div><h2>Try this</h2><ul>${b.tryThis.map(t => `<li>${t}</li>`).join('')}</ul></div>
    <footer><a class="btn soft" href="${link(l, part)}">Take the lesson</a></footer></main></div>`;
  root.style.setProperty('--lesson', l.color);
  const st = new Stage(root.querySelector('#stage'));
  st.load(subject.sims[b.sim], b.demo, l.color, b.show); st.ticks.push(controls(root.querySelector('.controls'), st, b.keys));
  return () => st.stop();
}

function notes() {
  const L = subject.lessons, known = new Set(L.filter(l => store.isDone(l, 'math')).flatMap(l => l.math.steps.flatMap(s => s.words ?? [])));
  root.innerHTML = shell('notes', `<main class="page"><h1>Notes</h1><p>The one idea worth keeping from each lesson, with its equation once you have learned the maths.</p>
    <div class="notes">${L.map(l => { const p = store.isDone(l, 'play'), m = store.isDone(l, 'math'); return p || m
      ? `<article style="background:${l.color}">${glyph(l)}<h2>${l.note[0]}</h2><p>${l.note[1]}</p>${m ? `<div class="eq">${tex(l.math.note.tex, true)}</div>` : `<a href="${link(l, 'math')}">Add the equation</a>`}</article>`
      : `<article class="empty">${icon('lock')}<h2>${l.title}</h2><p>Not learned yet</p></article>`; }).join('')}</div>
    <h1>Phrasebook</h1><p>${known.size ? `${known.size} of ${new Set(L.flatMap(l => l.math.steps.flatMap(s => s.words ?? []))).size} symbols you can read out loud.` : 'Each maths lesson teaches a few symbols. They collect here, with how to say them.'}</p>
    ${known.size ? `<dl class="words book">${[...known].map(k => { const g = subject.glossary[k]; return `<div><dt>${tex(g.tex)}</dt><dd><b>“${g.say}”</b> ${rich(g.means)}</dd></div>`; }).join('')}</dl>` : ''}
    ${known.size ? sources({ texts: [...new Map(L.filter(l => store.isDone(l, 'math')).flatMap(l => l.math.texts).map(t => [t.join(), t])).values()] }) : ''}
    ${store.xp ? `<div class="reset"><p>${store.xp} XP in total. Progress is saved in this browser only.</p><button class="btn quiet" id="reset">Start over</button></div>` : ''}</main>`);
  settle(root);
  const b = document.getElementById('reset');
  if (b) b.onclick = () => { if (b.dataset.sure) { store.reset(); notes(); } else { b.dataset.sure = 1; b.textContent = 'Erase all progress?'; } };
}

/** Routes are #view, #view-subject or #view-subject-lesson. */
async function route() {
  const mine = ++turn, h = location.hash.slice(1), old = h.match(/^lesson-(.+)$/);
  if (old) return location.replace(`#play-quantum-${old[1]}`);
  const [, view = 'learn', sid, lid] = h.match(/^([a-z]+)(?:-([a-z0-9]+))?(?:-(.+))?$/) ?? [];
  const [s] = await Promise.all([loadSubject(sid ?? store.data.subject), loadMath()]);
  if (mine !== turn) return;
  leave?.(); leave = null; subject = s; useGlossary(s.glossary);
  if (store.data.subject !== s.id) { store.data.subject = s.id; store.save(); }
  const l = s.lessons.find(x => x.id === lid); let title = s.title;
  if (l && PARTS.includes(view)) { leave = runPlayer(root, { lesson: l, part: view, subject, next: nextLink }); title = titleOf(l, view); }
  else if (l && view === 'bench') leave = bench(l, 'play');
  else if (l && view === 'mathlab') leave = bench(l, 'math');
  else if (view === 'review' && store.due(s).length) { leave = runPlayer(root, { review: store.due(s).slice(0, 6).map(k => s.questions[k]), subject }); title = 'Review'; }
  else if (view === 'challenge' && s.challenges.some(c => c.id === lid)) { const c = s.challenges.find(x => x.id === lid); leave = runChallenge(root, c); title = c.title; }
  else if (view.startsWith('challenge') && s.challenges.length) { root.innerHTML = shell('challenges', board(s)); title = 'Challenges'; }
  else if (view === 'about') { root.innerHTML = shell('about', about()); title = 'About'; }
  else if (view === 'lab') lab();
  else if (view === 'notes') notes();
  else leave = learn();
  root.querySelector('.subjects [aria-current]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  document.title = `${title} · Dotphysics`;
  scrollTo(0, 0);
}
addEventListener('hashchange', route);
route();
