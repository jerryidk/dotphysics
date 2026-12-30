import { rich } from '../core/math.js';
import { close, evaluate } from '../core/calc.js';

/** A number to work out. `answer` is a function, so the calculation stays visible in the lesson. */
export const solve = {
  label: 'Calculate', roomy: true, marked: true,
  check(s, p) { if (typeof s.answer !== 'function' || !Number.isFinite(s.answer())) p.push('needs answer, a function that returns a number'); if (!(s.tol > 0)) p.push('needs tol'); if (!s.hint) p.push('needs a hint'); },
  open(ctx, s, work) {
    const id = `solve-${s.id}`;
    work.innerHTML = `<form class="solve"><label for="${id}">Your answer</label><div><input id="${id}" inputmode="text" autocomplete="off" spellcheck="false">${s.unit ? `<span>${s.unit}</span>` : ''}</div><p role="status"></p></form>`;
    const form = work.firstChild, input = form.querySelector('input'), say = form.querySelector('p'); let missed = false;
    const f = ctx.footer('<button class="btn" id="check">Check</button>');
    const check = () => {
      const x = evaluate(input.value);
      if (Number.isNaN(x)) { say.textContent = 'Type a number, such as 0.5, or a formula, such as sqrt(2)/2.'; return; }
      const ok = close(x, s.answer(), s);
      if (!ok && !missed) { missed = true; say.innerHTML = `Not yet. ${rich(s.hint)}`; input.select(); return; }
      input.disabled = true; ctx.mark(ok, s.why, { clean: !missed });
    };
    form.onsubmit = e => { e.preventDefault(); check(); }; f.querySelector('#check').onclick = check;
    if (matchMedia('(hover: hover)').matches) input.focus({ preventScroll: true });
  },
};
