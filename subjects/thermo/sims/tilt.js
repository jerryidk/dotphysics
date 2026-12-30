import { Sim, INK, PALE, clamp, dot, headroom, lerp, text } from '../../../js/core/sim.js';
import { dashed, line, num } from './kit.js';

const xlx = p => (p > 0 ? p * Math.log(p) : 0);
/** Entropy per link, in units of k, of a chain whose links point down or up. x = 1: all down, x = −1: all up. */
export const entropy = x => -xlx((1 + x) / 2) - xlx((1 - x) / 2);
/** Free energy per link, in units of fa. T stands for kT/fa. */
export const free = (x, T) => -x - T * entropy(x);
export const best = T => Math.tanh(1 / T);

/** Energy falls to the right, entropy pulls to the middle. Their sum has one lowest point. */
export default class Tilt extends Sim {
  static defaults = { T: 1, x: -.4, settle: false };
  static controls = {
    x: { type: 'range', label: 'Stretch x', min: -.98, max: .98, step: .01, fmt: v => num(v) },
    T: { type: 'range', label: 'Temperature, as kT/fa', min: .2, max: 4, step: .02, fmt: v => v.toFixed(2) },
  };
  init() { this.t = 0; this.at = this.p.x; }
  step(dt) { this.t += dt; const to = this.p.settle ? best(this.p.T) : this.p.x; this.at += (to - this.at) * Math.min(1, dt * (this.p.settle ? 5 : 30)); }
  metrics() { const x = this.p.settle ? best(this.p.T) : this.p.x, { T } = this.p; return { T, x, U: -x, S: entropy(x), F: free(x, T), slope: -1 + T * Math.atanh(clamp(x, -.999999, .999999)) }; }
  readout() { const m = this.metrics(); return [['Energy U', num(m.U)], ['−TS', num(-m.T * m.S)], ['Sum F', num(m.F)]]; }
  drag(px, py, w) { this.set({ x: Math.round(clamp((px / w - .5) / .42, -.98, .98) * 100) / 100 }); }
  draw(c, w, h) {
    const small = h < 380, f = small ? 13 : 17, top = headroom(h) + 4, base = h - (small ? 24 : 46), T = this.p.T, lo = Math.min(-1.1, free(best(T), T) * 1.06), hi = 1.1, X = x => w * (.5 + .42 * x), Y = e => lerp(base, top, (e - lo) / (hi - lo));
    const curve = g => Array.from({ length: 121 }, (_, i) => { const x = -1 + i / 60; return [X(x), Y(g(x))]; }), F = curve(x => free(x, T));
    c.fillStyle = PALE; c.beginPath(); c.moveTo(X(-1), base); F.forEach(p => c.lineTo(...p)); c.lineTo(X(1), base); c.fill();
    c.fillStyle = INK; c.fillRect(X(-1), base, X(1) - X(-1), 3);
    c.globalAlpha = .4; line(c, curve(x => -x), small ? 2.5 : 4); line(c, curve(x => -T * entropy(x)), small ? 2.5 : 4); c.globalAlpha = 1;
    line(c, F, small ? 6 : 10);
    const lx = X(.42), ly = top + f; line(c, [[lx, ly], [lx + f * 1.6, ly]], small ? 6 : 10); text(c, 'sum F', lx + f * 2.4, ly, { size: f, align: 'left' });
    text(c, 'energy U', X(-.62), Y(.62) - f, { size: f, align: 'left' }); text(c, '−TS', X(.97), Y(-T * entropy(.97)) - f, { size: f, align: 'right' });
    const x = this.at, y = Y(free(x, T)), r = small ? 10 : 19, sl = (Y(free(clamp(x + .01, -1, 1), T)) - y) / (X(.01) - X(0)), n = Math.hypot(1, sl);
    dashed(c, X(x), y, X(x), base, 2, .7);
    dot(c, X(x) + sl / n * (r + 3), y - (r + 3) / n, r, { lx: Math.abs(sl) < .02 ? 0 : Math.sign(sl), blink: this.t % 4 > 3.85 });
    text(c, 'all links up', X(-1), base + f, { size: f, align: 'left' }); text(c, 'all links down', X(1), base + f, { size: f, align: 'right' });
  }
}
