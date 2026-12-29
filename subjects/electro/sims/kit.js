import { INK, clamp, disc, text } from '../../../js/core/sim.js';

/** A straight arrow with a solid head. */
export function arrow(c, x0, y0, x1, y1, width = 3, fill = INK) {
  const L = Math.hypot(x1 - x0, y1 - y0); if (L < 2) return disc(c, x0, y0, width * .6, fill);
  const a = Math.atan2(y1 - y0, x1 - x0), k = Math.min(width * 3.4, L * .65);
  c.strokeStyle = fill; c.fillStyle = fill; c.lineWidth = width; c.lineCap = 'butt';
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 - Math.cos(a) * k * .9, y1 - Math.sin(a) * k * .9); c.stroke();
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 - Math.cos(a - .5) * k, y1 - Math.sin(a - .5) * k); c.lineTo(x1 - Math.cos(a + .5) * k, y1 - Math.sin(a + .5) * k); c.fill();
}
/** A charge: a disc with its sign cut out. */
export function charge(c, x, y, r, q, fill = INK, sign = '#fff') {
  disc(c, x, y, r, fill); c.fillStyle = sign;
  c.fillRect(x - r * .55, y - r * .13, r * 1.1, r * .26);
  if (q > 0) c.fillRect(x - r * .13, y - r * .55, r * .26, r * 1.1);
}
/** A short label on a white plate, readable on top of any drawing. Give w, the stage width, to keep it on stage. */
export function tag(c, s, x, y, { size = 12, w } = {}) {
  c.font = `600 ${size}px "Instrument Sans", system-ui, sans-serif`;
  const half = c.measureText(s).width / 2 + 5, X = w ? clamp(x, half + 4, w - half - 4) : x;
  c.fillStyle = '#fff'; c.beginPath(); c.roundRect(X - half, y - size * .75, 2 * half, size * 1.5, 4); c.fill(); text(c, s, X, y, { size });
}
/** Minus sign that matches the typeface. */
export const num = (v, d = 2) => (Math.abs(v) < .5 * 10 ** -d ? 0 : v).toFixed(d).replace('-', '−');
/** The same for TeX. */
export const tnum = (v, d = 2) => (Math.abs(v) < .5 * 10 ** -d ? 0 : v).toFixed(d);
