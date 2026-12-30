// Small helpers shared by the simulations of this subject.
import { INK } from '../../../js/core/sim.js';

/** ln n!, exact up to rounding for small n, by Stirling's series beyond. */
const small = [0]; for (let i = 1; i <= 256; i++) small[i] = small[i - 1] + Math.log(i);
export const lnFact = n => (n <= 256 && Number.isInteger(n) ? small[n] : n * Math.log(n) - n + Math.log(2 * Math.PI * n) / 2 + 1 / (12 * n) - 1 / (360 * n ** 3));
export const lnChoose = (n, k) => (k < 0 || k > n ? -Infinity : lnFact(n) - lnFact(k) - lnFact(n - k));

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export const sup = n => (n < 0 ? '⁻' : '') + [...String(Math.abs(n))].map(d => SUP[d]).join('');
/** e^ln as text: 252, 12,870 or 1.3×10³⁰. */
export function big(ln) {
  if (ln < Math.log(999999.5)) return Math.round(Math.exp(ln)).toLocaleString('en');
  let e = Math.floor(ln / Math.LN10), m = (10 ** (ln / Math.LN10 - e)).toFixed(1);
  if (m === '10.0') { m = '1.0'; e++; }
  return `${m}×10${sup(e)}`;
}
/** A number with a real minus sign, and no minus zero. */
export const num = (v, d = 2) => { const s = v.toFixed(d); return (/^-0\.?0*$/.test(s) ? s.slice(1) : s).replace('-', '−'); };

export function line(c, pts, width = 4, stroke = INK) {
  c.strokeStyle = stroke; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); for (const [x, y] of pts) c.lineTo(x, y); c.stroke();
}
export function dashed(c, x0, y0, x1, y1, width = 2, alpha = 1) {
  c.save(); c.globalAlpha *= alpha; c.setLineDash([2, 8]); line(c, [[x0, y0], [x1, y1]], width); c.restore();
}
export function arrow(c, x0, y0, x1, y1, width = 5, fill = INK) {
  const L = Math.hypot(x1 - x0, y1 - y0); if (L < 2) return;
  const a = Math.atan2(y1 - y0, x1 - x0), k = Math.min(width * 2.8, L * .7);
  c.save(); c.strokeStyle = c.fillStyle = fill; c.lineWidth = width; c.lineCap = 'butt';
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 - Math.cos(a) * k * .9, y1 - Math.sin(a) * k * .9); c.stroke();
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 - Math.cos(a - .5) * k, y1 - Math.sin(a - .5) * k); c.lineTo(x1 - Math.cos(a + .5) * k, y1 - Math.sin(a + .5) * k); c.fill();
  c.restore();
}
/** Derivative of f at x, for checking derivations (error about 1e-11). */
export const slope = (f, x, h = 3e-4) => (8 * (f(x + h) - f(x - h)) - (f(x + 2 * h) - f(x - 2 * h))) / (12 * h);
