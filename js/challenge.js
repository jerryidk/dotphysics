import { Stage, controls } from './core/stage.js';
import { dotSvg, icon } from './core/art.js';
import { rich, settle, tex } from './core/math.js';
import { close, evaluate } from './core/calc.js';
import { play as sound } from './core/sound.js';
import { store } from './core/store.js';
import { HINT_COST, LEVELS, change, pointsOf, record, score, secretOf, solved, worth } from './core/ctf.js';

const show = v => (Math.abs(v) >= 1e4 || (v && Math.abs(v) < 1e-3) ? v.toExponential(3) : String(+v.toPrecision(4))).replace('-', '−');
const reading = list => `<ul>${list.map(([a, b]) => `<li><b>${a}</b>: ${b}</li>`).join('')}</ul>`;

/** The Challenges tab. */
export function board(subject) {
  const s = score(subject), name = id => subject.lessons.find(l => l.id === id)?.title;
  return `<main class="page"><section class="board"><div><h1>Challenges</h1><p>Each one hides something: a wavelength, a state, an energy. Measure, calculate, and hand in the number. Your instruments hold different values from everyone else’s. Paper, search engines and textbooks are all allowed.</p></div>
      <dl><div><dt>Rank</dt><dd>${s.rank}</dd></div><div><dt>Points</dt><dd>${s.points.toLocaleString('en')}<small> of ${s.max.toLocaleString('en')}</small></dd></div><div><dt>Flags</dt><dd>${s.got}<small> of ${s.flags}</small></dd></div></dl></section>
    <div class="caps">${subject.challenges.map(c => { const r = record(c), all = solved(c); return `<a href="#challenge-${subject.id}-${c.id}" class="${all ? 'all' : ''}" style="--c:${c.color}">
      <p class="worth"><b>${c.points}</b> ${LEVELS[c.points]}</p><h2>${c.title}</h2><p>${c.hook}</p>
      <p class="flags" aria-label="${Object.keys(r.got).length} of ${c.flags.length} flags captured">${c.flags.map(f => `<i class="${f.id in r.got ? 'on' : ''}">${icon('flag')}</i>`).join('')}<span>${all ? (r.hints ? 'Captured' : 'Captured without hints') : r.gave ? 'Solution opened' : `Builds on ${c.needs.map(name).join(', ')}`}</span></p></a>`; }).join('')}</div></main>`;
}

/** One challenge: the instrument, the question, the flags. */
export function runChallenge(root, c) {
  const { subject } = c, secret = secretOf(c), Sim = subject.sims[c.sim];
  root.innerHTML = `<div class="player challenge"><header><a class="iconbtn" href="#challenges-${subject.id}" aria-label="Back to challenges">${icon('close')}</a><b>${c.title}</b><span class="pts"></span></header>
    <div id="stage"></div><main class="panel"><div class="body">
      <p class="kind">${LEVELS[c.points]}, ${c.points} points</p><h1>${c.hook}</h1><p>${rich(c.brief)}</p>
      ${c.data ? `<dl class="data">${c.data.map(([k, v]) => `<div><dt>${rich(k)}</dt><dd>${rich(v)}</dd></div>`).join('')}</dl>` : ''}
      <div class="controls"></div>
      <h2>${c.flags.length > 1 ? 'Flags' : 'Flag'}</h2><div class="desk"></div><p class="tip">Numbers and formulas both work, such as 0.25, 1/4 or 2 sqrt(2) cos(45 deg).</p>
      <h2>Hints</h2><div class="hints"></div>
      <details class="reading"><summary>Where to look things up</summary>${reading(c.texts)}</details>
      <label class="pad" for="pad"><b>Notebook</b><textarea id="pad" rows="4" placeholder="Readings, half-finished ideas. Saved as you type."></textarea></label>
      <div class="solution"></div></div></main></div>`;
  root.style.setProperty('--lesson', c.color);
  const $ = q => root.querySelector(q), stage = new Stage($('#stage')), desk = $('.desk'), hints = $('.hints'), end = $('.solution');
  stage.load(Sim, c.make ? { ...c.set, secret } : { ...c.set }, c.color);
  stage.ticks.push(controls($('.controls'), stage, c.lab));
  const pts = () => { $('.pts').textContent = `${pointsOf(c)} points`; };

  const row = f => {
    const el = document.createElement('form'), id = `flag-${c.id}-${f.id}`; el.className = 'flag';
    const draw = () => {
      const r = record(c), got = f.id in r.got, shut = got || r.gave;
      el.classList.toggle('got', got);
      el.innerHTML = `<label for="${id}">${icon('flag')}<span>${rich(f.ask)}</span></label>${shut ? `<p class="answer"><b>${show(f.answer(secret))}</b> ${f.unit ?? ''} ${got ? `<span>+${r.got[f.id]}</span>` : ''}</p>`
        : `<div><input id="${id}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Your answer"><span>${f.unit ?? ''}</span><button class="btn">Submit</button></div><p class="echo" role="status"></p>`}`;
      settle(el);
      if (shut) return;
      const input = el.querySelector('input'), echo = el.querySelector('.echo');
      input.oninput = () => { const v = evaluate(input.value); echo.className = 'echo'; echo.textContent = /[a-zπ√^*/+(]/i.test(input.value) && !Number.isNaN(v) ? `= ${show(v)}` : ''; };
    };
    el.onsubmit = e => {
      e.preventDefault();
      const input = el.querySelector('input'), echo = el.querySelector('.echo'); if (!input) return;
      const v = evaluate(input.value), want = f.answer(secret); echo.className = 'echo no';
      if (Number.isNaN(v)) { echo.textContent = input.value.trim() ? 'That can’t be read as a number or formula.' : 'Type your answer first.'; return; }
      if (close(v, want, f)) {
        const r = record(c), p = worth(c); change(c, { got: { ...r.got, [f.id]: p } }); store.earn(Math.round(p / 10));
        sound(solved(c) ? 'done' : 'right'); draw(); el.classList.add('fresh'); refresh();
        if (solved(c)) end.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        return;
      }
      sound('wrong');
      // A known slip earns a nudge, so a near miss teaches something.
      const near = f.near?.find(([g]) => close(v, g(secret), { tol: Math.min(f.tol ?? .02, .02), abs: Math.min(f.abs ?? 0, 2) }));
      echo.innerHTML = near ? rich(near[1]) : 'Not the flag. Try as often as you like.'; settle(echo); input.select();
    };
    el.draw = draw; draw(); return el;
  };
  const rows = c.flags.map(row); desk.append(...rows);

  function drawHints() {
    const r = record(c), shut = solved(c) || r.gave;
    hints.innerHTML = `${r.hints ? `<ol>${c.hints.slice(0, r.hints).map(h => `<li>${rich(h)}</li>`).join('')}</ol>` : ''}
      ${shut ? '' : r.hints < c.hints.length ? `<button class="btn soft" id="hint">Open hint ${r.hints + 1} of ${c.hints.length}</button><small>Lowers what the remaining flags are worth by ${HINT_COST * 100}% of the full value.</small>` : `<button class="btn quiet" id="give">Show the solution</button>`}`;
    settle(hints);
    const h = hints.querySelector('#hint'), g = hints.querySelector('#give');
    if (h) h.onclick = () => { change(c, { hints: r.hints + 1 }); drawHints(); };
    if (g) g.onclick = () => { if (!g.dataset.sure) { g.dataset.sure = 1; g.textContent = 'Give up the remaining flags?'; return; } change(c, { gave: true }); rows.forEach(x => x.draw()); refresh(); };
  }
  function refresh() {
    pts(); drawHints();
    const r = record(c); if (!solved(c) && !r.gave) return;
    end.innerHTML = `<div class="won">${dotSvg(solved(c) ? 'joy' : 'think')}<p>${solved(c) ? `<b>${r.hints ? 'All flags captured.' : 'All flags captured, no hints.'}</b> ${pointsOf(c)} points. You are now ${/^[AEIO]/.test(score(subject).rank) ? 'an' : 'a'} ${score(subject).rank}.` : '<b>Here is how it goes.</b> Try to redo it on paper tomorrow.'}</p></div>
      <h2>How it works</h2>${c.writeup.map(([t, s]) => `<div class="eq">${tex(t, true)}</div><p>${rich(s)}</p>`).join('')}<h2>Go deeper</h2>${reading(c.texts)}<a class="btn" href="#challenges-${subject.id}">Back to challenges</a>`;
    $('.reading').hidden = true; settle(end);
  }
  refresh();
  const pad = $('#pad'); pad.value = record(c).notes; pad.oninput = () => change(c, { notes: pad.value });
  settle(root);
  return () => stage.stop();
}
