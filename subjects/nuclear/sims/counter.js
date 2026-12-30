import { INK, PALE, dot, lerp, text } from '../../../js/core/sim.js';
import Bench, { poisson } from './bench.js';

/** Counts per minute from a sample with two radioactive kinds, plus the background of the room. */
export const activity = (t, { a1, T1, a2, T2 }) => a1 * 2 ** (-t / T1) + a2 * 2 ** (-t / T2);

export default class Counter extends Bench {
  static LO = 0; static HI = 1200; static STEP = 5; static KEY = 'x'; static PER = 2; static CLEAR = ['lead'];
  static defaults = { x: 0, run: false, lead: false, secret: { a1: 3000, T1: 12, a2: 500, T2: 180, bg: 30 } };
  static controls = {
    run: { type: 'toggle', label: 'Count at all times, again and again' },
    read: { type: 'action', label: 'Repeat 20 times at this time' },
    lead: { type: 'toggle', label: 'Keep the sample outside, count the room' },
    x: { type: 'range', label: 'Minutes since the start', min: 0, max: 1200, step: 5, fmt: v => `${v} min` },
  };
  sample(t, n) { return poisson(n * ((this.p.lead ? 0 : activity(t, this.p.secret)) + this.p.secret.bg)) / n; }
  readout() { const m = this.mean(); return [['Time', `${this.p.x} min`], ['Clicks per minute', m === null ? '–' : m.toFixed(m < 100 ? 1 : 0)]]; }
  draw(c, w, h) {
    const { x0, x1, y0, y1 } = this.frame(w, h), X = t => lerp(x0 + 14, x1, t / 1200), Y = v => lerp(y1, y0, Math.max(0, Math.log10(Math.max(v, 1)) - .7) / 3.3), bw = (x1 - x0) / this.size;
    c.fillStyle = PALE; c.fillRect(X(0) - bw, y0, x1 - X(0) + 2 * bw, y1 - y0); c.fillStyle = INK;
    this.data.forEach((d, i) => { if (d[1]) { const y = Y(d[0] / d[1]); c.fillRect(X(this.x(i)) - bw * .4, y, Math.max(bw * .8, 1.2), y1 - y); } });
    c.fillRect(X(0) - bw, y1, x1 - X(0) + 2 * bw, 3); for (const v of [10, 100, 1000, 10000]) { c.globalAlpha = .25; c.fillRect(X(0) - bw, Y(v), x1 - X(0) + 2 * bw, 1.5); c.globalAlpha = 1; if (v < 10000) text(c, String(v), X(0) - bw - 5, Y(v), { size: 13, align: 'right' }); }
    for (const v of [300, 600, 900, 1200]) text(c, v === 1200 ? '1200 min' : String(v), v === 1200 ? x1 : X(v), y1 + 15, { size: 13, align: v === 1200 ? 'right' : 'center' }); text(c, 'clicks per minute, log scale', x1 - 6, y0 + 13, { size: 13, align: 'right' });
    const x = X(this.p.x), m = this.mean(), y = m === null ? y1 : Y(m); c.fillStyle = '#fff'; c.fillRect(x - 2, y0, 4, y1 - y0); dot(c, x, Math.max(y - 14, y0 + 12), 13, { ly: 1, blink: this.t % 4 > 3.85 });
  }
}
