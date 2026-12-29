// TeX rendering, tappable symbols and the card that explains them.
let katex, glossary = {}, here = {}, card;

export async function loadMath() { katex ??= (await import('../../vendor/katex/katex.js')).default; return katex; }
export const useGlossary = g => { glossary = g; };
/** What each symbol stands for in the current lesson, from its bridge step. */
export const useHere = (map = []) => { here = Object.fromEntries(map); };

// \g{key}{tex} marks tex as a symbol the learner can tap.
export const OPTIONS = { throwOnError: false, strict: false, trust: c => c.command === '\\htmlData', macros: { '\\g': '\\htmlData{g=#1}{#2}' } };
export const tex = (s, display = false) => katex.renderToString(s, { ...OPTIONS, displayMode: display });
/** Text with $inline$ and $$display$$ maths. Keeps punctuation on the line of the symbol before it. */
export const rich = s => (s && s.includes('$') ? s.replace(/\$\$([\s\S]+?)\$\$|\$([^$]+)\$([.,;:?!)’]*)/g, (_, d, i, end) => (d ? `<span class="eq">${tex(d, true)}</span>` : end && i.length < 30 ? `<span class="nb">${tex(i)}${end}</span>` : tex(i) + end)) : s ?? '');

/** Makes symbols reachable by keyboard and shrinks equations that are too wide. */
export function settle(root) {
  root.querySelectorAll('[data-g]').forEach(e => { e.tabIndex = 0; e.setAttribute('role', 'button'); });
  root.querySelectorAll('.eq, .words dt').forEach(e => {
    e.style.fontSize = '';
    // Padding doesn't shrink with the text, so one pass can fall short. Below 11px it scrolls instead.
    for (let i = 0; i < 3 && e.scrollWidth > e.clientWidth + 1; i++) e.style.fontSize = `${Math.max(11, parseFloat(getComputedStyle(e).fontSize) * e.clientWidth / e.scrollWidth * .97)}px`;
  });
}

export function closeGloss() { card?.remove(); card = null; }
function openGloss(el) {
  const g = glossary[el.dataset.g]; closeGloss(); if (!g) return;
  card = document.createElement('div'); card.className = 'gloss'; card.setAttribute('role', 'status');
  card.innerHTML = `<div class="big">${tex(g.tex)}</div><p><b>“${g.say}”</b></p><p>${rich(g.means)}</p>${here[el.dataset.g] ? `<p class="here"><b>In the lab:</b> ${rich(here[el.dataset.g])}</p>` : ''}`;
  document.body.append(card);
  const b = el.getBoundingClientRect(), c = card.getBoundingClientRect();
  card.style.left = `${Math.max(12, Math.min(innerWidth - c.width - 12, b.left + b.width / 2 - c.width / 2))}px`;
  card.style.top = `${b.bottom + c.height + 16 < innerHeight ? b.bottom + 10 : Math.max(12, b.top - c.height - 10)}px`;
}
if (globalThis.document) {
  // Maths fonts load on first use and are wider than their stand-ins, so fit again when they arrive.
  document.fonts?.addEventListener('loadingdone', () => settle(document.body));
  document.addEventListener('click', e => { const el = e.target.closest('[data-g]'); if (el && !el.closest('button')) openGloss(el); else closeGloss(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeGloss(); if (e.key === 'Enter' && e.target.matches?.('[data-g]')) { openGloss(e.target); e.stopPropagation(); } }, true);
}
