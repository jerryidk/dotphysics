import { Sim, INK, PALE, clamp, dot, headroom, text } from '../../../js/core/sim.js';
import { line, num } from './kit.js';

/** The largest solution of m = tanh(m/t), with t = T/T_c. */
export function order(t) { if (t >= 1) return 0; let lo = 1e-9, hi = 1; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (Math.tanh(m / t) > m) lo = m; else hi = m; } return (lo + hi) / 2; }

/** Where the curve tanh(m/t) meets the line y = m, the crowd agrees with itself. */
export default class MeanField extends Sim {
  static defaults = { t: .7 };
  static controls = { t: { type: 'range', label: 'Temperature, as T/Tc', min: .3, max: 1.6, step: .005, fmt: v => v.toFixed(3) } };
  init() { this.clock = 0; }
  step(dt) { this.clock += dt; }
  metrics() { return { t: this.p.t, m: order(this.p.t), slope: 1 / this.p.t }; }
  readout() { const m = this.metrics(); return [['T/Tc', m.t.toFixed(3)], ['Magnetisation m', num(m.m)]]; }
  draw(c, w, h) {
    const small = h < 380, f = small ? 13 : 17, top = headroom(h) + 4, base = h - (small ? 8 : 24), H = base - top, W = Math.min(w * .88, H * 1.9), cx = w / 2, cy = (top + base) / 2, X = m => cx + m * W / 2, Y = y => cy - y * H / 2 * .94, { t } = this.p, m = order(t);
    c.fillStyle = PALE; c.fillRect(cx - W / 2, top, W, H);
    c.fillStyle = INK; c.globalAlpha = .35; c.fillRect(cx - W / 2, cy - 1, W, 2); c.fillRect(cx - 1, top, 2, H); c.globalAlpha = 1;
    line(c, [[X(-1), Y(-1)], [X(1), Y(1)]], small ? 2.5 : 4);
    line(c, Array.from({ length: 161 }, (_, i) => -1 + i / 80).map(x => [X(x), Y(Math.tanh(x / t))]), small ? 6 : 10);
    // Start from full order and let everyone react again and again: a staircase down to the crossing.
    const st = []; let v = 1; for (let i = 0; i < 40; i++) { st.push([X(v), Y(v)]); const n = Math.tanh(v / t); st.push([X(v), Y(n)]); v = n; } c.globalAlpha = .55; line(c, st, small ? 1.5 : 2.5); c.globalAlpha = 1;
    const r = small ? 10 : 18;
    for (const s of m > .01 ? [1, -1] : [0]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(X(s * m), Y(s * m), r + 2.5, 0, 7); c.fill(); dot(c, X(s * m), Y(s * m), r, { lx: s, blink: this.clock % 4 > 3.85 }); }
    const lx = cx - W / 2 + 12, k = small ? 18 : 34, ly = top + f; line(c, [[lx, ly], [lx + k, ly]], small ? 6 : 10); text(c, 'tanh(m Tc/T)', lx + k + 10, ly, { size: f, align: 'left' });
    line(c, [[lx, ly + f * 1.5], [lx + k, ly + f * 1.5]], small ? 2.5 : 4); text(c, 'm itself', lx + k + 10, ly + f * 1.5, { size: f, align: 'left' }); text(c, 'm of the neighbours →', cx + W / 2 - 8, base - f, { size: f, align: 'right' });
  }
}
