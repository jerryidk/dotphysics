import { controls } from '../core/stage.js';
import { rich } from '../core/math.js';
import { icon } from '../core/art.js';
import { play as sound } from '../core/sound.js';

/** A goal to reach in the simulation. */
export const play = {
  label: 'Your turn',
  check(s, p, subject, Sim) {
    if (!s.goal || !s.win || !s.test) p.push('needs goal, test and win');
    if (!s.controls?.length) p.push('needs controls');
    for (const k of [...s.controls ?? [], ...Object.keys(s.solve ?? {})]) if (!Sim?.controls[k] && !(k in (Sim?.defaults ?? {}))) p.push(`"${k}" is not a control of its simulation`);
    if (s.impossible && !s.giveUp) p.push('needs giveUp, the button that admits defeat');
  },
  open(ctx, s, work) {
    const { stage } = ctx, sim = stage.sim;
    sim.begin(s.controls);
    work.innerHTML = `<div class="controls"></div><div class="goal"><span class="tick">${icon('check')}</span><div><b>${rich(s.goal)}</b><div class="meter"><i></i></div></div></div>`;
    const sync = controls(work.firstChild, stage, s.controls), goal = work.lastChild, meter = goal.querySelector('.meter');
    if (!s.progress) meter.remove();
    let held = 0, met = false, helped = false;
    const win = () => {
      met = true; goal.classList.add(s.impossible ? 'cant' : 'met'); sound('goal');
      ctx.done(s.win, { mood: helped ? 'happy' : 'wow', tone: 'ok' });
    };
    const f = ctx.footer(s.impossible ? `<button class="btn" id="give" disabled>${s.giveUp}</button>` : '<button class="btn quiet" id="help" hidden>Show me</button>');
    if (s.impossible) f.querySelector('#give').onclick = win;
    else {
      const help = f.querySelector('#help'); let hinted = !s.hint;
      setTimeout(() => { if (!helped) help.hidden = false; }, 9000);
      help.onclick = () => {
        if (!hinted) { hinted = true; f.insertAdjacentHTML('afterbegin', `<p>${rich(s.hint)}</p>`); return; }
        helped = true; help.hidden = true;
        if (s.solve) sim.set(s.solve);
        const act = s.solveAct ?? (s.solve ? null : s.controls[0]);
        if (act) (function kick() { if (met || stage.sim !== sim || !work.isConnected) return; if (!sim.busy && !s.test(sim.metrics())) sim.act(act); setTimeout(kick, 500); })();
      };
    }
    stage.ticks.push((m, dt) => {
      sync();
      if (met) return;
      const ok = s.test(m);
      if (s.progress) meter.firstChild.style.width = `${Math.min(1, Math.max(0, s.progress(m))) * 100}%`;
      if (s.impossible) { f.querySelector('#give').disabled = !ok; return; }
      held = ok ? held + dt : 0;
      if (held > .45 && !stage.dragging) win();
    });
  },
};
