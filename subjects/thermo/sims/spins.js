import { Sim, INK, PALE, clamp, dot, headroom, text } from '../../../js/core/sim.js';
import { line, lnChoose, num } from './kit.js';

export const N = 100;
/** Entropy of N two-level spins with n of them in the upper level, in units of k. */
export const entropy = n => lnChoose(N, n);
/** 1/T in units of k per level spacing. */
export const beta = n => (n <= 0 ? entropy(1) - entropy(0) : n >= N ? entropy(N) - entropy(N - 1) : (entropy(n + 1) - entropy(n - 1)) / 2);

/** A hundred spins that can only be down (low energy) or up (high energy). */
export default class Spins extends Sim {
  static defaults = { n: 20 };
  static controls = { n: { type: 'range', label: 'Spins that point up', min: 1, max: N - 1, step: 1, fmt: v => String(v) } };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  metrics() { const b = beta(this.p.n); return { n: this.p.n, S: entropy(this.p.n), beta: Math.abs(b) < 1e-9 ? 0 : b, T: 1 / b }; }
  readout() { const m = this.metrics(); return [['Slope 1/T', num(m.beta)], ['Temperature T', m.beta === 0 ? '∞' : num(m.T, 1)]]; }
  drag(px, py, w) { this.set({ n: Math.round(clamp((px / w - .07) / .86 * N, 1, N - 1)) }); }
  draw(c, w, h) {
    const small = h < 380, top = headroom(h) + (small ? 14 : 34), x0 = w * .07, ww = w * .86, rows = 2, a = Math.min(ww / 50, small ? 13 : 20), strip = rows * a * 1.7 + (small ? 8 : 24), base = h - strip - (small ? 6 : 24), hh = base - top, { n } = this.p, m = this.metrics();
    const X = k => x0 + ww * k / N, Y = s => base - hh * s / 68;
    c.fillStyle = PALE; c.beginPath(); c.moveTo(x0, base); for (let k = 0; k <= N; k++) c.lineTo(X(k), Y(entropy(k))); c.fill();
    c.fillStyle = INK; c.fillRect(x0, base, ww, 3);
    const s = 17, x = X(n), y = Y(m.S), dx = ww * s / N, dy = -hh * m.beta * s / 68, k = Math.min(1, hh * .45 / Math.max(1, Math.abs(dy)));
    line(c, [[x - dx * k, y - dy * k], [x + dx * k, y + dy * k]], small ? 6 : 10);
    // Dot stands on the slope.
    const L = Math.hypot(dx, dy), r = small ? 11 : 20;
    dot(c, x + dy / L * (r + 4), y - dx / L * (r + 4), r, { lx: Math.sign(m.beta), blink: this.t % 4 > 3.85 });
    text(c, 'entropy', x0, top + (small ? 0 : 8), { size: small ? 13 : 16, align: 'left' }); text(c, 'energy →', x0 + ww, base - (small ? 10 : 16), { size: small ? 13 : 16, align: 'right' });
    for (let i = 0; i < N; i++) {
      const up = (i * 37) % N < n, cx = x0 + ww * (i % 50 + .5) / 50, cy = base + (small ? 8 : 20) + (Math.floor(i / 50) + .5) * a * 1.7, d = a * .62 * (up ? -1 : 1);
      c.globalAlpha = up ? 1 : .4; c.fillStyle = INK; c.beginPath(); c.moveTo(cx, cy + d); c.lineTo(cx - a * .36, cy - d * .8); c.lineTo(cx + a * .36, cy - d * .8); c.fill();
    }
    c.globalAlpha = 1;
  }
}
