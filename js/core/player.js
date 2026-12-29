import { Stage } from './stage.js';
import { GOAL, store } from './store.js';
import { dotSvg, icon } from './art.js';
import { closeGloss, rich, settle, tex } from './math.js';
import { play as sound } from './sound.js';
import { STEPS } from '../steps/index.js';

const PRAISE = ['Right.', 'Exactly.', 'You’ve got it.', 'Yes.'];
export const simOf = s => { const l = s.lesson, p = l[s.part]; return l.subject.sims[s.sim ?? p.sim ?? l.sim]; };

/** Runs one part of a lesson, or a review of questions that are due. */
export function runPlayer(root, { lesson, part = 'play', review, subject, next: following }) {
  const steps = review ?? lesson[part].steps;
  const saved = !review && store.data.resume?.lesson === lesson.key && store.data.resume.part === part ? store.data.resume : null;
  let queue = saved?.queue ?? steps.map((_, i) => i), at = saved?.at ?? 0, first = saved?.first ?? 0, asked = saved?.asked ?? 0, run = 0;
  if (queue.some(i => !steps[i])) { queue = steps.map((_, i) => i); at = first = asked = 0; } // the lesson changed since
  const memory = { guess: saved?.guess ?? null };

  root.innerHTML = `<div class="player ${part}">
    <header><a class="iconbtn" href="#learn-${subject.id}" aria-label="Leave ${review ? 'review' : 'lesson'}">${icon('close')}</a>
      <div class="bar" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100"><i></i></div>
      <button class="iconbtn" id="mute" aria-label="Sound"></button></header>
    <div id="stage"></div><main class="panel" tabindex="-1"></main></div>`;
  const stage = new Stage(root.querySelector('#stage')), panel = root.querySelector('.panel'), bar = root.querySelector('.bar'), mute = root.querySelector('#mute');
  const drawMute = () => { mute.innerHTML = icon(store.data.sound ? 'sound' : 'mute'); mute.setAttribute('aria-pressed', store.data.sound); };
  mute.onclick = () => { store.data.sound = !store.data.sound; store.save(); drawMute(); }; drawMute();

  const progress = () => {
    const p = Math.max(4, (steps.length - new Set(queue.slice(at)).size) / steps.length * 100);
    bar.firstElementChild.style.width = `${p}%`; bar.setAttribute('aria-valuenow', Math.round(p));
  };
  const advance = () => { at++; if (at < queue.length) open(); else finish(); };
  /** On resume, put the sim where the earlier steps would have left it. */
  const setup = i => Object.assign({}, ...steps.slice(0, i + 1).filter(s => simOf(s) === simOf(steps[i])).map(s => s.set ?? {}));

  function open() {
    if (!review) { store.data.resume = { lesson: lesson.key, part, queue, at, first, asked, guess: memory.guess }; store.save(); }
    const i = queue[at], s = steps[i], l = s.lesson, p = l[s.part], type = STEPS[s.t], Sim = simOf(s), again = queue.indexOf(i) < at;
    stage.ticks = []; closeGloss();
    stage.load(Sim, review ? (s.set ?? p.demo ?? l.demo) : stage.sim instanceof Sim ? s.set : setup(i), l.color, s.show ?? p.show);
    stage.enable([]);
    root.style.setProperty('--lesson', l.color);
    progress();
    panel.dataset.step = i;
    // On phones, steps that are mostly reading or writing get more room than the simulation.
    panel.parentElement.classList.toggle('text', !!type.roomy);
    panel.innerHTML = `<div class="body"><p class="kind">${again ? 'Once more' : type.label}</p><h1>${rich(s.title)}</h1>${s.text ? `<p>${rich(s.text)}</p>` : ''}
      ${s.tex ? `<div class="eq main">${tex(s.tex, true)}</div>` : ''}${s.live ? '<div class="eq live"></div>' : ''}<div class="work"></div></div><footer></footer>`;
    if (s.live) {
      const el = panel.querySelector('.live'); let was;
      const draw = m => { const now = s.live(m); if (now !== was) { was = now; el.innerHTML = tex(now, true); } };
      draw(stage.sim.metrics()); stage.ticks.push(draw);
    }
    const ctx = {
      stage, memory, subject,
      footer(html, cls = '') { const f = panel.querySelector('footer'); f.className = cls; f.innerHTML = html; f.querySelector('.go')?.addEventListener('click', advance, { once: true }); return f; },
      /** The step is over. */
      done(html = '', { label = 'Continue', mood, tone = '' } = {}) {
        ctx.footer(`${mood ? `<div class="say" role="status">${dotSvg(mood)}<p>${rich(html)}</p></div>` : html}<button class="btn go">${label}</button>`, tone);
        settle(panel); panel.querySelector('.go').focus({ preventScroll: true });
      },
      /** The step is over and was right or wrong. clean = without any slip on the way. */
      mark(ok, why, { clean = true, flat = false } = {}) {
        const good = ok && clean;
        if (!again) { asked++; if (good) first++; store.answer(s.key, good); }
        if (good) run++; else run = 0;
        if (!ok) queue = [...queue, i];
        if (!flat) sound(ok ? 'right' : 'wrong');
        const head = !ok ? 'Not quite. This one will come back.' : !clean ? 'You got there.' : run >= 3 ? `${run} in a row.` : PRAISE[Math.floor(Math.random() * PRAISE.length)];
        ctx.done(`<b>${head}</b> ${why}`, { mood: ok ? 'joy' : 'think', tone: ok ? 'ok' : 'no' });
      },
    };
    panel.scrollTop = 0; panel.focus({ preventScroll: true });
    type.open(ctx, s, panel.querySelector('.work'));
    settle(panel);
  }

  function finish() {
    stage.stop(); sound('done'); closeGloss();
    const before = store.streak, was = store.today, xp = review ? 5 + first * 2 : (part === 'math' ? 30 : 20) + first * 2;
    const isNew = !review && !store.isDone(lesson, part), p = lesson?.[part];
    store.earn(xp);
    if (!review) store.finish(lesson, part);
    const go = following?.(), s = store.streak, hit = was < GOAL && store.today >= GOAL;
    const title = review ? 'Review done' : !isNew ? 'Practised again' : `${part === 'math' ? p.title : lesson.title}: learned`;
    const body = review ? '<p>Each right answer comes back a little later next time.</p>' : part === 'play'
      ? `<div class="card"><p class="kind">${isNew ? 'New note' : 'Your note'}</p><h2>${lesson.note[0]}</h2><p>${lesson.note[1]}</p></div>`
      : `<div class="card"><p class="kind">You can now read this</p><div class="eq">${tex(p.note.tex, true)}</div><p>${rich(p.note.text)}</p></div>${sources(p)}`;
    root.innerHTML = `<main class="finish" style="background:${lesson?.color ?? '#ffc83d'}" tabindex="-1"><canvas></canvas>
      <div class="inner">${dotSvg('joy', 'big')}<h1>${title}</h1>${body}
        <dl class="tally"><div><dt>Earned</dt><dd>${xp} XP</dd></div><div><dt>Right first time</dt><dd>${first} of ${asked}</dd></div><div><dt>Streak</dt><dd>${s} ${s === 1 ? 'day' : 'days'}</dd></div></dl>
        ${hit ? `<p><b>That’s today’s goal.</b> ${s > before ? 'Come back tomorrow to keep the streak going.' : ''}</p>` : ''}
        <div class="acts">${go && !review ? `<a class="btn" href="${go.href}">Next: ${go.title}</a>` : ''}<a class="btn ${go && !review ? 'soft' : ''}" href="#learn-${subject.id}">${go && !review ? 'Done for now' : 'Back to the path'}</a></div>
      </div></main>`;
    settle(root); root.firstElementChild.focus({ preventScroll: true });
    burst(root.querySelector('canvas'));
  }

  const keys = e => {
    if (!panel.isConnected) return removeEventListener('keydown', keys);
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.matches?.('input:not([type=range])')) return;
    if (/^[1-9]$/.test(e.key)) panel.querySelectorAll('.opt')[e.key - 1]?.click();
    if (e.key === 'Enter' && !e.target.closest?.('button,a,[data-g]')) panel.querySelector('.go, #check:not(:disabled)')?.click();
  };
  addEventListener('keydown', keys);
  open();
  return () => { stage.stop(); stage.ticks = []; closeGloss(); removeEventListener('keydown', keys); };
}

export const sources = p => `<div class="sources"><h2>Where to read on</h2><ul>${p.texts.map(([b, w]) => `<li><b>${b}</b>, ${w}</li>`).join('')}</ul></div>`;

/** Celebration: dots rain down and settle into an interference pattern. */
function burst(canvas) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = canvas.getContext('2d'), w = canvas.width = canvas.clientWidth, h = canvas.height = canvas.clientHeight, dots = [];
  while (dots.length < 420) {
    const x = Math.random() * 2 - 1;
    if (Math.random() < Math.cos(Math.PI * x * 3.5) ** 2 * (1 - x * x * .5)) dots.push({ x: w / 2 * (1 + x), y: h - Math.random() ** 2 * h * .3 - 6, d: Math.random() * .9, r: 2 + Math.random() * 3 });
  }
  let t0;
  (function frame(t) {
    if (!canvas.isConnected) return;
    t0 ??= t; const s = (t - t0) / 1000;
    c.clearRect(0, 0, w, h); c.fillStyle = '#1b1613';
    for (const p of dots) { const u = Math.min(1, Math.max(0, (s - p.d) / .8)); if (!u) continue; c.globalAlpha = .2; c.beginPath(); c.arc(p.x, p.y * u * u, p.r, 0, 7); c.fill(); }
    if (s < 1.9) requestAnimationFrame(frame);
  })(performance.now());
}
