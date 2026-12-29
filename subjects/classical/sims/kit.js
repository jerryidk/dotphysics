import { INK } from '../../../js/core/sim.js';

export const G = 9.8; // m/s²
/** One Runge–Kutta step for y' = f(y), y an array. */
export function rk4(f, y, h) {
  const at = (k, s) => y.map((v, i) => v + k[i] * s), a = f(y), b = f(at(a, h / 2)), c = f(at(b, h / 2)), d = f(at(c, h));
  return y.map((v, i) => v + h / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i]));
}
/** Simpson's rule. Exact for cubics. */
export function simpson(f, a, b, n = 200) { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return s * h / 3; }
/** Five-point derivative, good to about 1e-11 for smooth functions of order 1. */
export const slopeOf = (f, x, h = 2e-3) => (f(x - 2 * h) - 8 * f(x - h) + 8 * f(x + h) - f(x + 2 * h)) / (12 * h);

/** A line through [x, y] points. */
export function trace(c, pts, { width = 4, color = INK, dash = null, close = false, alpha = 1 } = {}) {
  if (pts.length < 2) return;
  c.save(); c.globalAlpha *= alpha; c.strokeStyle = color; c.lineWidth = width; c.lineJoin = 'round'; c.lineCap = 'round'; if (dash) c.setLineDash(dash);
  c.beginPath(); for (const [x, y] of pts) c.lineTo(x, y); if (close) c.closePath(); c.stroke(); c.restore();
}
export function arrow(c, x0, y0, x1, y1, width = 6, color = INK) {
  const L = Math.hypot(x1 - x0, y1 - y0); if (L < 3) return;
  const a = Math.atan2(y1 - y0, x1 - x0), k = Math.min(width * 2.8, L * .6);
  c.save(); c.strokeStyle = c.fillStyle = color; c.lineWidth = width; c.lineCap = 'butt';
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 - Math.cos(a) * k * .9, y1 - Math.sin(a) * k * .9); c.stroke();
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 - Math.cos(a - .5) * k, y1 - Math.sin(a - .5) * k); c.lineTo(x1 - Math.cos(a + .5) * k, y1 - Math.sin(a + .5) * k); c.fill(); c.restore();
}
/** A number with a real minus sign, and never −0. */
export const num = (v, d = 2) => { const s = v.toFixed(d); return (+s === 0 ? (0).toFixed(d) : s).replace('-', '−'); };
/** The same for TeX. */
export const tnum = (v, d = 2) => { const s = v.toFixed(d); return +s === 0 ? (0).toFixed(d) : s; };
