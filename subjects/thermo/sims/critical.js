import { Sim, INK, PALE, clamp, disc, headroom, randn, text } from '../../../js/core/sim.js';

const B0 = 1.4, D0 = 6;
/**
 * Equation of state of a magnet near its critical point, in Widom's scaling form
 *   H = D m^δ (1 + t (B/m)^{1/β})^γ,  t = T/T_c − 1,  γ = β(δ − 1).
 * It gives m = B(−t)^β at H = 0 and m = (H/D)^{1/δ} at T = T_c.
 */
export function field(m, t, { beta, delta }) { const u = 1 + t * (B0 / m) ** (1 / beta); return u <= 0 ? 0 : D0 * m ** delta * u ** (beta * (delta - 1)); }
export function magnetisation(T, H, s) {
  const t = T / s.Tc - 1, m0 = t < 0 ? B0 * (-t) ** s.beta : 0; if (H <= 0) return m0;
  let lo = Math.max(m0, 1e-9), hi = 1.5; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (field(m, t, s) < H) lo = m; else hi = m; } return (lo + hi) / 2;
}
const TMIN = 340, TMAX = 440;

/** A sample in an oven and a coil. The meter averages for as long as you leave it alone. */
export default class Critical extends Sim {
  static defaults = { T: 360, H: 0, secret: { Tc: 398.3, beta: .35, delta: 4.6 } };
  static controls = {
    T: { type: 'range', label: 'Temperature', min: TMIN, max: TMAX, step: .1, fmt: v => `${v.toFixed(1)} K` },
    H: { type: 'range', label: 'Field H', min: 0, max: 2, step: .01, fmt: v => `${v.toFixed(2)} T` },
  };
  init() { this.old = []; this.n = this.sum = 0; }
  changed(c) { if (c.secret) this.init(); else if (c.T || c.H) { if (this.n > 12) this.old.push([this.was[0], this.was[1], this.sum / this.n]); if (this.old.length > 150) this.old.shift(); this.n = this.sum = 0; } this.was = [this.p.T, this.p.H]; this.m = magnetisation(this.p.T, this.p.H, this.p.secret); }
  step() { this.m ??= magnetisation(this.p.T, this.p.H, this.p.secret); this.was ??= [this.p.T, this.p.H]; this.n++; this.sum += this.m + .012 * randn(); }
  value() { return Math.max(0, this.sum / Math.max(1, this.n)); }
  readout() { return [['Magnetisation m', this.n > 5 ? this.value().toFixed(4) : '–'], ['Averaged', `${this.n.toLocaleString('en')}×`]]; }
  drag(px, py, w) { this.set({ T: Math.round((TMIN + clamp((px / w - .09) / .86, 0, 1) * (TMAX - TMIN)) * 10) / 10 }); }
  draw(c, w, h) {
    const small = h < 380, f = small ? 13 : 16, top = headroom(h) + 4, base = h - (small ? 22 : 46), x0 = w * .09, ww = w * .86, X = T => x0 + ww * (T - TMIN) / (TMAX - TMIN), Y = m => base - (base - top) * clamp(m, 0, 1);
    c.fillStyle = PALE; c.fillRect(x0, top, ww, base - top); c.fillStyle = INK; c.fillRect(x0, base, ww, 3);
    for (const m of [0, .5, 1]) { c.globalAlpha = .3; if (m) c.fillRect(x0, Y(m) - .5, ww, 1); c.globalAlpha = 1; text(c, String(m), x0 - 6, Y(m) + (m === 1 ? 5 : 0), { size: f, align: 'right' }); }
    for (const T of [340, 360, 380, 400, 420, 440]) text(c, T === 440 ? '440 K' : String(T), X(T), base + f, { size: f, align: T === 440 ? 'right' : 'center' });
    const r = small ? 3 : 5; for (const [T, H, m] of this.old) { disc(c, X(T), Y(m), r); if (H > 0) disc(c, X(T), Y(m), r * .55, '#fff'); }
    disc(c, x0 + ww - (small ? 104 : 126), top + f, r); text(c, 'no field', x0 + ww - (small ? 96 : 114), top + f, { size: f, align: 'left' });
    disc(c, x0 + ww - (small ? 104 : 126), top + f * 2.4, r); disc(c, x0 + ww - (small ? 104 : 126), top + f * 2.4, r * .55, '#fff'); text(c, 'in a field', x0 + ww - (small ? 96 : 114), top + f * 2.4, { size: f, align: 'left' });
    // The current sample: a disc whose dark part is its magnetisation.
    const x = X(this.p.T), y = Y(this.value()), q = small ? 11 : 20; c.fillStyle = INK; c.fillRect(x - 1, y, 2, base - y); disc(c, x, y, q); disc(c, x, y, q * .72, '#fff'); disc(c, x, y, q * .72 * Math.sqrt(clamp(this.value(), 0, 1)));
  }
}
