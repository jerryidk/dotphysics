import { Sim, INK, PALE, clamp, disc, headroom, text } from '../../../js/core/sim.js';
import { big, lnChoose } from './kit.js';

export { lnChoose };
/** Full width at half height of the hill of arrangements, as a share of the box. */
export function width(N) {
  const top = lnChoose(N, Math.floor(N / 2)), f = n => lnChoose(N, n) - top + Math.LN2;
  let n = Math.floor(N / 2); while (n > 0 && f(n) > 0) n--;
  const a = f(n), b = f(n + 1); return clamp(1 - 2 * (n + (a < 0 ? -a / (b - a) : 0)) / N, 0, 1);
}

/** The number of arrangements for every split of N particles over two halves. */
export default class Arrange extends Sim {
  static defaults = { N: 10, share: .2 };
  static controls = {
    N: { type: 'range', label: 'Particles N', min: 4, max: 1000, step: 1, fmt: v => String(v) },
    share: { type: 'range', label: 'Share in the left half', min: 0, max: 1, step: .01, fmt: v => `${Math.round(v * 100)}%` },
  };
  n() { return Math.round(this.p.share * this.p.N); }
  metrics() { const { N } = this.p, n = this.n(); return { N, n, lnW: lnChoose(N, n), best: lnChoose(N, Math.floor(N / 2)), width: width(N) }; }
  readout() { const m = this.metrics(); return [['In the left half', `${m.n} of ${m.N}`], ['Arrangements Ω', big(m.lnW)]]; }
  drag(px, py, w) { this.set({ share: Math.round(clamp((px / w - .08) / .84, 0, 1) * 100) / 100 }); }
  draw(c, w, h) {
    const top = headroom(h) + 6, x0 = w * .08, ww = w * .84, base = h - (h < 380 ? 30 : 58), hh = base - top, { N } = this.p, n = this.n(), peak = lnChoose(N, Math.floor(N / 2));
    const f = k => Math.exp(lnChoose(N, k) - peak), X = k => x0 + ww * k / N;
    c.fillStyle = PALE; c.fillRect(x0, top, ww, hh);
    c.fillStyle = INK;
    if (N <= 80) { const b = ww / N * .78; for (let k = 0; k <= N; k++) { const y = Math.max(1.5, f(k) * hh * .94), l = Math.max(x0, X(k) - b / 2), r = Math.min(x0 + ww, X(k) + b / 2); c.globalAlpha = k === n ? 1 : .45; c.fillRect(l, base - y, r - l, y); } c.globalAlpha = 1; }
    else { c.globalAlpha = .45; c.beginPath(); c.moveTo(x0, base); for (let k = 0; k <= N; k++) c.lineTo(X(k), base - f(k) * hh * .94); c.lineTo(x0 + ww, base); c.fill(); c.globalAlpha = 1; }
    c.fillRect(x0 - 6, base, ww + 12, 4);
    const y = base - f(n) * hh * .94, r = h < 380 ? 8 : 13;
    if (N > 80) c.fillRect(X(n) - 2, y, 4, base - y);
    disc(c, X(n), y, r); disc(c, X(n), y, r * .5, '#fff');
    const s = h < 380 ? 13 : 16; text(c, 'height = Ω', x0 + 8, top + s, { size: s, align: 'left' }); text(c, 'none in the left half', x0, base + s + 3, { size: s, align: 'left' }); text(c, 'half', x0 + ww / 2, base + s + 3, { size: s }); text(c, 'all', x0 + ww, base + s + 3, { size: s, align: 'right' });
  }
}
