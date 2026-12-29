import { rich, settle, tex } from '../core/math.js';
import { icon } from '../core/art.js';
import { shuffle } from './choice.js';

/** Translate a sentence into a formula by putting tiles in order. */
export const build = {
  label: 'Translate', roomy: true, marked: true,
  check(s, p) { if (!(s.answer?.length >= 3)) p.push('needs an answer of 3 or more tiles'); if (!s.extra?.length) p.push('needs extra tiles that don’t belong'); if (!s.text) p.push('needs text, the sentence to translate'); },
  open(ctx, s, work) {
    const all = [...s.answer, ...s.extra], right = [s.answer, ...s.also ?? []].map(a => a.join('\n')), placed = [];
    work.innerHTML = `<div class="slots"><div class="line"></div><button class="iconbtn" aria-label="Remove the last tile">${icon('undo')}</button></div><div class="bank">${shuffle(all.map((x, i) => `<button class="tile" data-i="${i}">${tex(x)}</button>`)).join('')}</div>`;
    const line = work.querySelector('.line'), bank = [...work.querySelectorAll('.tile')], undo = work.querySelector('.iconbtn');
    const f = ctx.footer('<button class="btn" id="check" disabled>Check</button>'), check = f.querySelector('#check');
    const draw = () => {
      line.innerHTML = placed.map((i, n) => `<button class="tile" data-n="${n}">${tex(all[i])}</button>`).join('');
      bank.forEach(b => { b.disabled = placed.includes(+b.dataset.i); });
      check.disabled = !placed.length; undo.disabled = !placed.length;
    };
    bank.forEach(b => { b.onclick = () => { placed.push(+b.dataset.i); draw(); }; });
    line.onclick = e => { const b = e.target.closest('.tile'); if (b) { placed.splice(+b.dataset.n, 1); draw(); } };
    undo.onclick = () => { placed.pop(); draw(); };
    check.onclick = () => {
      const ok = right.includes(placed.map(i => all[i]).join('\n'));
      work.innerHTML = `${ok ? '' : `<p class="yours"><span>You wrote</span> ${tex(placed.map(i => all[i]).join(' '))}</p>`}<div class="eq snap ${ok ? 'right' : ''}">${tex((ok ? placed.map(i => all[i]) : s.answer).join(' '), true)}</div>`;
      settle(work); ctx.mark(ok, s.why);
    };
    draw();
  },
};
