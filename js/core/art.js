// Dot and the lesson glyphs, as inline SVG that follows currentColor.
export function dotSvg(mood = 'happy', cls = '') {
  const eyes = {
    happy: '<ellipse cx="36" cy="44" rx="11" ry="14"/><ellipse cx="64" cy="44" rx="11" ry="14"/><g class="pupil"><circle cx="38" cy="46" r="6"/><circle cx="66" cy="46" r="6"/></g>',
    wow: '<circle cx="35" cy="44" r="15"/><circle cx="65" cy="44" r="15"/><g class="pupil"><circle cx="35" cy="42" r="7"/><circle cx="65" cy="42" r="7"/></g><ellipse cx="50" cy="72" rx="6" ry="8"/>',
    think: '<ellipse cx="36" cy="44" rx="11" ry="14"/><ellipse cx="64" cy="44" rx="11" ry="9"/><g class="pupil"><circle cx="38" cy="37" r="6"/><circle cx="66" cy="40" r="5"/></g>',
    joy: '<g fill="none" stroke="var(--eye)" stroke-width="7" stroke-linecap="round"><path d="M25 48q11-15 22 0M53 48q11-15 22 0"/><path d="M38 64q12 12 24 0"/></g>',
  }[mood];
  return `<svg class="dot ${cls}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="currentColor"/><g class="eyes">${eyes}</g></svg>`;
}
export const glyph = l => `<svg class="glyph" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${l.glyph}</svg>`;
const I = {
  back: '<path d="M15 5l-7 7 7 7"/>', ahead: '<path d="M9 5l7 7-7 7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M4 13l5 5L20 7"/>',
  sound: '<path d="M4 9v6h4l5 4V5L8 9zM16.500 8.500a5 5 0 010 7"/>', mute: '<path d="M4 9v6h4l5 4V5L8 9zM17 10l4 4M21 10l-4 4"/>',
  flame: '<path fill="currentColor" stroke="none" d="M12 2c1 4 6 6 6 12a6 6 0 01-12 0c0-2 1-4 2-5 0 2 1 3 2 3 1-3-1-6 2-10z"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  undo: '<path d="M9 7l-5 5 5 5M4 12h10a5 5 0 010 10" transform="translate(0 -2)"/>',
  flag: '<path d="M6 21V4M6 4h12l-3 4.500 3 4.500H6"/>',
  challenges: '<path d="M7 4h10v5a5 5 0 01-10 0zM7 6H4c0 3 1 5 3.500 5M17 6h3c0 3-1 5-3.500 5M12 14v4M8 20h8"/>',
  learn: '<path d="M3 12c3-10 6-10 9 0s6 10 9 0"/>', lab: '<path d="M9 3h6M10 3v6L4.500 19a1.500 1.500 0 001.300 2h12.400a1.500 1.500 0 001.300-2L14 9V3M7.500 15h9"/>', notes: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6"/>',
};
export const icon = n => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;
