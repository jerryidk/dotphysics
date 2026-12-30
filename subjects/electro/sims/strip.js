import { Sim, INK, PALE, TAU, clamp, headroom, lerp, text } from '../../../js/core/sim.js';
import { num } from './kit.js';

/*
 * A strip of height 1 between two grounded plates, with its left edge held at 1.
 * Separation of variables gives a sum of sines that fade to the right.
 */
export const partial = (x, y, terms) => { let s = 0; for (let i = 0, n = 1; i < terms; i++, n += 2) s += 4 / (n * Math.PI) * Math.sin(n * Math.PI * y) * Math.exp(-n * Math.PI * x); return s; };
/** The whole sum in closed form. */
export const exact = (x, y) => 2 / Math.PI * Math.atan2(Math.sin(Math.PI * y), Math.sinh(Math.PI * x));
const LONG = 1.5, COLS = 240, ROWS = 100;

export default class Strip extends Sim {
  static defaults = { n: 1, x: .1 };
  static controls = {
    n: { type: 'range', label: 'Number of sines in the sum', min: 1, max: 25, step: 1, fmt: v => String(v) },
    x: { type: 'range', label: 'Distance from the edge, in strip widths', min: 0, max: 1.4, step: .01, fmt: v => v.toFixed(2) },
  };
  changed(c) {
    if (!c.n && this.cells) return;
    const m = Array.from({ length: this.p.n }, (_, i) => 2 * i + 1), sines = Array.from({ length: ROWS }, (_, j) => m.map(n => Math.sin(n * Math.PI * (j + .5) / ROWS)));
    this.cells = Array.from({ length: COLS }, (_, i) => { const runs = [], fade = m.map(n => 4 / (n * Math.PI) * Math.exp(-n * Math.PI * (i + .5) / COLS * LONG)); for (let j = 0; j < ROWS; j++) { let V = 0; for (let k = 0; k < m.length; k++) V += fade[k] * sines[j][k]; const l = clamp(Math.floor(V * 10), 0, 9); if (runs.at(-1)?.[0] === l) runs.at(-1)[2]++; else runs.push([l, j, 1]); } return runs; });
  }
  metrics() { const { n, x } = this.p; return { n, x, mid: partial(x, .5, n), edge: partial(0, .5, n), third: n > 1 ? Math.exp(-2 * Math.PI * x) / 3 : 0 }; }
  readout() { const m = this.metrics(); return [['Voltage, middle of the slice', `${num(m.mid, 3)} V`], ['n = 3 sine ÷ n = 1 sine', m.n > 1 ? num(m.third, 3) : '–']]; }
  geo(w, h) {
    const top = headroom(h), H = h - top, tall = H > w * .78, u = tall ? Math.min(w * .88 / LONG, H * .54) : Math.min(H * .8, w * .6 / LONG);
    return tall ? { tall, u, x: (w - u * LONG) / 2, y: top + 16, px: (w - u * LONG) / 2, py: h - 40, pw: u * LONG, ph: H - u - 110 } : { tall, u, x: w * .07, y: top + (H - u) / 2, px: w * .07 + u * LONG + w * .06, py: top + (H + u) / 2, pw: w * .87 - u * LONG - w * .05, ph: u };
  }
  drag(px, py, w, h) { const g = this.geo(w, h); this.set({ x: Math.round(clamp((px - g.x) / g.u, 0, 1.4) * 100) / 100 }); }
  draw(c, w, h) {
    const g = this.geo(w, h), { x: X, n } = this.p, dx = g.u * LONG / COLS, dy = g.u / ROWS;
    c.fillStyle = PALE; c.fillRect(g.x, g.y, g.u * LONG, g.u);
    c.fillStyle = INK; this.cells.forEach((runs, i) => { for (const [l, j, k] of runs) if (l) { c.globalAlpha = l / 10; c.fillRect(Math.floor(g.x + i * dx), Math.floor(g.y + j * dy), Math.floor(g.x + (i + 1) * dx) - Math.floor(g.x + i * dx), Math.floor(g.y + (j + k) * dy) - Math.floor(g.y + j * dy)); } });
    c.globalAlpha = 1; c.fillRect(g.x - 8, g.y - 5, g.u * LONG + 8, 5); c.fillRect(g.x - 8, g.y + g.u, g.u * LONG + 8, 5);
    c.fillStyle = '#fff'; c.fillRect(g.x - 9, g.y, 9, g.u); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(g.x - 9, g.y, 9, g.u);
    const small = { size: w < 500 ? 11 : 14 }; for (const Y of [g.y + 12, g.y + g.u - 12]) text(c, 'plate, 0 V', g.x + g.u * LONG - 8, Y, { ...small, align: 'right' });
    const sx = g.x + X * g.u; c.fillStyle = INK; c.fillRect(sx - 3.5, g.y - 12, 7, g.u + 24); c.fillStyle = '#fff'; c.fillRect(sx - 1.5, g.y - 12, 3, g.u + 24);
    // The voltage along the slice. Dotted: its first sine alone.
    const P = (y, V) => (g.tall ? [g.px + y * g.pw, g.py - V * g.ph / 1.32] : [g.px + V * g.pw / 1.32, g.y + (1 - y) * g.u]);
    c.fillStyle = PALE; c.fillRect(g.px, g.tall ? g.py - g.ph : g.y, g.pw, g.ph); c.fillStyle = INK; c.beginPath(); c.moveTo(...P(0, 0)); for (let i = 0; i <= 120; i++) c.lineTo(...P(i / 120, Math.max(0, partial(X, i / 120, n)))); c.lineTo(...P(1, 0)); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 3; c.setLineDash([2, 7]); c.lineCap = 'round'; c.beginPath(); for (let i = 0; i <= 60; i++) c.lineTo(...P(i / 60, partial(X, i / 60, 1))); c.stroke(); c.setLineDash([]); c.lineCap = 'butt';
    text(c, 'voltage along the slice', g.px + g.pw / 2, g.tall ? g.py + 18 : g.py + 11, { size: w < 500 ? 11 : 14 });
  }
}
