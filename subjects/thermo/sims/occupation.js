import { Sim, INK, PALE, clamp, dot, headroom, text } from '../../../js/core/sim.js';
import { dashed, line, num } from './kit.js';

/** Mean number of particles on a level: sign +1 for fermions, −1 for bosons. */
export const mean = (e, mu, T, sign) => 1 / (Math.exp((e - mu) / T) + sign);

/** Mean occupation against energy, for a chosen temperature and chemical potential. */
export default class Occupation extends Sim {
  static defaults = { bose: false, mu: 2, T: .6 };
  static controls = {
    mu: { type: 'range', label: 'Chemical potential μ', min: -2, max: 3.5, step: .01, fmt: v => num(v) },
    T: { type: 'range', label: 'Temperature kT', min: .05, max: 2, step: .01, fmt: v => v.toFixed(2) },
    bose: { type: 'toggle', label: 'Bosons' },
  };
  init() { this.t = 0; }
  // Bosons need μ below the lowest level, which sits at energy 0.
  changed() { if (this.p.bose && this.p.mu > -.01) this.p.mu = -.01; }
  step(dt) { this.t += dt; }
  at(e) { return mean(e, this.p.mu, this.p.T, this.p.bose ? -1 : 1); }
  metrics() { return { ...this.p, n0: this.at(0), n1: this.at(1), half: this.at(this.p.mu) }; }
  readout() { return [['Lowest level holds', this.at(0) > 99.5 ? this.at(0).toFixed(0) : this.at(0).toFixed(2)], ['μ', num(this.p.mu)], ['kT', this.p.T.toFixed(2)]]; }
  drag(px, py, w) { this.set({ mu: Math.round(clamp(-2 + (px / w - .08) / .86 * 6, -2, 3.5) * 100) / 100 }); }
  draw(c, w, h) {
    const small = h < 380, f = small ? 13 : 17, top = headroom(h) + 4, base = h - (small ? 24 : 48), H = base - top, X = e => w * (.08 + .86 * (e + 2) / 6), max = this.p.bose ? 5 : 1.18, Y = n => base - H * Math.min(n, max * 1.02) / max;
    // Levels as columns, each filled up to its mean occupation.
    const step = .25; for (let e = 0; e < 4 - 1e-9; e += step) { const x = X(e), b = (X(step) - X(0)) * .74, n = this.at(e); c.fillStyle = PALE; c.fillRect(x, top, b, H); c.fillStyle = INK; c.fillRect(x, Y(n), b, base - Y(n)); }
    c.fillStyle = INK; c.fillRect(X(-2), base, X(4) - X(-2), 3);
    if (!this.p.bose) { dashed(c, X(-2), Y(1), X(4), Y(1), 2, .8); text(c, 'full: 1', X(-2), Y(1) + f * .9, { size: f, align: 'left' }); }
    else for (const n of [1, 2, 3, 4]) { c.globalAlpha = .4; c.fillRect(X(-2), Y(n) - 1, 10, 2); c.globalAlpha = 1; text(c, String(n), X(-2) + 14, Y(n), { size: f, align: 'left' }); }
    const x = X(this.p.mu), r = small ? 10 : 18; c.fillStyle = '#fff'; c.fillRect(x - 3, top, 6, H); c.fillStyle = INK; c.fillRect(x - 1, top, 2, H);
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x, base - r, r + 2.5, 0, 7); c.fill(); dot(c, x, base - r, r, { ly: -1, blink: this.t % 4 > 3.85 });
    text(c, 'μ', x + (this.p.mu > 3 || this.p.bose ? -1 : 1) * (r + 6), top + f * .7, { size: f + 4 }); text(c, 'energy of level →', X(4), base + (small ? 14 : 30), { size: f, align: 'right' }); for (const e of [0, 1]) text(c, String(e), X(e) + 5, base + (small ? 14 : 30), { size: f });
  }
}
