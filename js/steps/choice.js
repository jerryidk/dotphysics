import { rich } from '../core/math.js';
import { dotSvg } from '../core/art.js';

export const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Shuffled answer buttons. data-i is the option's place in the lesson file, where 0 is right. */
export function options(host, list, pick) {
  host.innerHTML = `<div class="opts">${shuffle(list.map((o, i) => `<button class="opt" data-i="${i}"><kbd></kbd><span>${rich(o)}</span></button>`)).join('')}</div>`;
  const btns = [...host.querySelectorAll('.opt')];
  btns.forEach((b, n) => { b.firstChild.textContent = n + 1; b.onclick = () => pick(+b.dataset.i, b, btns); });
  return btns;
}

const listed = (s, p) => {
  if (!(s.options?.length >= 2 && s.options.length <= 4)) p.push('needs 2 to 4 options');
  else if (new Set(s.options).size !== s.options.length) p.push('has repeated options');
};

export const guess = {
  label: 'Take a guess',
  check: listed,
  open(ctx, s, work) {
    options(work, s.options, (i, b, btns) => {
      btns.forEach(x => { x.disabled = true; }); b.classList.add('picked'); ctx.memory.guess = s.options[i];
      ctx.done('<p>Good. Hold that thought.</p>', { label: 'Find out' });
    });
  },
};

export const ask = {
  label: 'Quick check', marked: true,
  check: listed,
  open(ctx, s, work) {
    options(work, s.options, (i, b, btns) => {
      const right = btns.find(x => x.dataset.i === '0');
      btns.forEach(x => { x.disabled = true; }); right.classList.add('right'); b.classList.add(i ? 'miss' : 'pop');
      ctx.mark(i === 0, s.why);
      right.scrollIntoView({ block: 'nearest' });
    });
  },
};

/** A passage in textbook language, with a question about it. */
export const read = {
  label: 'Read it', roomy: true, marked: true,
  check(s, p) { listed(s, p); if (!s.passage) p.push('needs a passage'); if (!s.ask) p.push('needs `ask`, the question'); },
  open(ctx, s, work) {
    work.innerHTML = `<blockquote>${rich(s.passage)}</blockquote><h2>${rich(s.ask)}</h2><div></div>`;
    ask.open(ctx, s, work.lastChild);
  },
};

export const recall = guess => `<p class="recall">${dotSvg('think')}<span>You guessed: ${rich(guess).replace(/\.?$/, '.')}</span></p>`;
