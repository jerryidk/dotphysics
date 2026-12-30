import { rich, settle, tex } from '../core/math.js';
import { play as sound } from '../core/sound.js';
import { options } from './choice.js';

/** A derivation, one line at a time. The learner picks each next line. */
export const derive = {
  label: 'Work it out', roomy: true, marked: true,
  check(s, p) {
    if (!s.start || !s.lines?.length || !s.done) p.push('needs start, lines and done');
    (s.lines ?? []).forEach((l, i) => { if (!(l.options?.length >= 2)) p.push(`line ${i + 1} needs options`); if (!l.why) p.push(`line ${i + 1} needs why`); });
    if (s.equal) {
      if (s.equal.length !== s.lines.length + 1) p.push('`equal` needs one entry for start and one for each line');
      for (let k = 0; k < 20; k++) {
        const x = Array.from({ length: 4 }, () => .2 + Math.random()), v = s.equal.filter(Boolean).map(f => f(...x));
        if (v.some(a => !(Math.abs(a - v[0]) <= 1e-7 * (1 + Math.abs(v[0]))))) { p.push('has lines that are not numerically equal'); break; }
      }
    }
  },
  open(ctx, s, work) {
    work.innerHTML = `<ol class="lines"><li><span class="eq">${tex(s.start, true)}</span></li></ol><p class="next">What comes next?</p><div></div>`;
    const [lines, next, host] = work.children; let clean = true;
    const line = i => {
      if (i === s.lines.length) { next.remove(); host.remove(); ctx.mark(true, s.done, { clean, flat: true }); return; }
      const l = s.lines[i];
      options(host, l.options.map(o => `$\\displaystyle ${o}$`), (n, b) => {
        if (n) { clean = false; b.disabled = true; b.classList.add('miss'); sound('wrong'); next.textContent = 'Not that one. Try another.'; return; }
        sound('right'); next.textContent = 'What comes next?';
        lines.insertAdjacentHTML('beforeend', `<li><span class="eq">${tex(l.options[0], true)}</span><small>${rich(l.why)}</small></li>`);
        settle(lines); line(i + 1); (host.isConnected ? host : lines).scrollIntoView({ block: 'nearest' });
      });
    };
    line(0);
  },
};
