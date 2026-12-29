import { Sim, INK, PALE, clamp, dot, headroom, text } from '../../../js/core/sim.js';
import { dashed, line, lnChoose, num } from './kit.js';

/** Entropy, in units of k, of q quanta spread over N cells. */
export const entropy = (N, q) => lnChoose(q + N - 1, q);
/** 1/T in units of k per quantum: the slope of S, from the values on both sides. */
export const beta = (N, q) => (q < 1 ? entropy(N, 1) - entropy(N, 0) : (entropy(N, q + 1) - entropy(N, q - 1)) / 2);
export const A = 60, B = 24, TOTAL = 126;

/** Two blocks share a fixed energy. The curves are their entropies, the straight pieces the slopes. */
export default class Slopes extends Sim {
  static defaults = { q: 30 };
  static controls = { q: { type: 'range', label: 'Energy of block A', min: 1, max: TOTAL - 1, step: 1, fmt: v => `${v} quanta` } };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  metrics() { const { q } = this.p, sa = entropy(A, q), sb = entropy(B, TOTAL - q); return { q, sa, sb, s: sa + sb, ba: beta(A, q), bb: beta(B, TOTAL - q) }; }
  readout() { const m = this.metrics(); return [['Slope of A', num(m.ba)], ['Slope of B', num(m.bb)], ['Total S', `${m.s.toFixed(1)} k`]]; }
  drag(px, py, w) { this.set({ q: Math.round(clamp((px / w - .07) / .86 * TOTAL, 1, TOTAL - 1)) }); }
  draw(c, w, h) {
    const top = headroom(h) + 4, x0 = w * .07, ww = w * .86, base = h - (h < 380 ? 26 : 48), hh = base - top, max = 146, { q } = this.p, m = this.metrics(), f = h < 380 ? 13 : 17;
    const X = e => x0 + ww * e / TOTAL, Y = s => base - hh * s / max;
    const pts = g => Array.from({ length: TOTAL + 1 }, (_, e) => [X(e), Y(g(e))]);
    const fa = e => entropy(A, e), fb = e => entropy(B, TOTAL - e), all = pts(e => fa(e) + fb(e));
    c.fillStyle = PALE; c.beginPath(); c.moveTo(x0, base); all.forEach(p => c.lineTo(...p)); c.lineTo(x0 + ww, base); c.fill();
    c.fillStyle = INK; c.fillRect(x0, base, ww, 3);
    c.globalAlpha = .45; line(c, pts(fa), h < 380 ? 3 : 5); line(c, pts(fb), h < 380 ? 3 : 5); c.globalAlpha = 1;
    dashed(c, X(q), Y(m.s), X(q), base, 2);
    const span = TOTAL * .15, tan = (s, k) => line(c, [[X(q - span), Y(s - k * span)], [X(q + span), Y(s + k * span)]], h < 380 ? 6 : 10);
    tan(m.sa, m.ba); tan(m.sb, -m.bb);
    dot(c, X(q), Y(m.s) - (h < 380 ? 9 : 16), h < 380 ? 9 : 16, { lx: Math.sign(m.ba - m.bb) * (Math.abs(m.ba - m.bb) > .03), blink: this.t % 4 > 3.85 });
    text(c, 'entropy of A', X(TOTAL) - 6, Y(fa(TOTAL)) + f * 2.7, { size: f, align: 'right' }); text(c, 'entropy of B', X(45), Y(fb(45)) + f * 1.6, { size: f }); text(c, 'A + B', X(TOTAL * .55), Y(fa(TOTAL * .55) + fb(TOTAL * .55)) + f * 1.1, { size: f });
    text(c, 'all energy in B', x0, base + f, { size: f, align: 'left' }); text(c, 'all energy in A', x0 + ww, base + f, { size: f, align: 'right' });
  }
}
