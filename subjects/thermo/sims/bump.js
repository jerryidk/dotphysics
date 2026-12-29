import { Sim, INK, PALE, clamp, disc, headroom, randn, text } from '../../../js/core/sim.js';

const R = 8.314, STEP = .1, MIN = .3, MAX = 20;
/** Heat capacity per mole of two levels a gap D (kelvin) apart; the upper one holds g states for each lower one. */
export function schottky(T, D, g) { const w = g * Math.exp(-D / T); return R * (D / T) ** 2 * w / (1 + w) ** 2; }
/** The same plus the lattice, which grows as T³. */
export const total = (T, { D, g, a }) => schottky(T, D, g) + a * T ** 3;

/** A calorimeter. Each pulse gives one noisy value of the heat capacity. */
export default class Bump extends Sim {
  static defaults = { T: 5, sweep: false, secret: { D: 8, g: 2, a: 4e-4 } };
  static controls = {
    sweep: { type: 'toggle', label: 'Sweep all temperatures' },
    pulse: { type: 'action', label: 'Measure 20 times here' },
    T: { type: 'range', label: 'Temperature', min: MIN, max: MAX, step: STEP, fmt: v => `${v.toFixed(1)} K` },
  };
  init() { this.n = Math.round((MAX - MIN) / STEP) + 1; this.data = Array.from({ length: this.n }, () => [0, 0]); this.i = 0; this.wait = 0; }
  changed(c) { if (c.secret) this.init(); }
  at() { return Math.round((this.p.T - MIN) / STEP); }
  look(i, k) { const v = total(MIN + i * STEP, this.p.secret); this.data[i][0] += k * v + Math.sqrt(k) * randn() * (.03 * v + .02); this.data[i][1] += k; }
  act(k) { if (k === 'pulse') this.look(this.at(), 20); }
  step(dt) { if (!this.p.sweep) return; for (this.wait += dt * 40; this.wait > 1; this.wait--) { this.look(this.i, 4); this.p.T = Math.round((MIN + this.i * STEP) * 10) / 10; this.i = (this.i + 1) % this.n; } }
  readout() { const [s, n] = this.data[this.at()]; return [['Temperature', `${this.p.T.toFixed(1)} K`], ['Heat capacity', n ? `${Math.max(0, s / n).toFixed(3)} J/K mol` : '–']]; }
  drag(px, py, w) { this.set({ T: Math.round((clamp((px / w - .09) / .86, 0, 1) * (MAX - MIN) + MIN) * 10) / 10 }); }
  draw(c, w, h) {
    const small = h < 380, f = small ? 13 : 16, top = headroom(h) + 4, base = h - (small ? 22 : 46), x0 = w * .09, ww = w * .86, X = T => x0 + ww * (T - MIN) / (MAX - MIN), Y = v => base - (base - top) * clamp(v / 13, 0, 1);
    c.fillStyle = PALE; c.fillRect(x0, top, ww, base - top); c.fillStyle = INK; c.fillRect(x0, base, ww, 3);
    for (const v of [0, 4, 8, 12]) { c.globalAlpha = .3; if (v) c.fillRect(x0, Y(v) - .5, ww, 1); c.globalAlpha = 1; text(c, String(v), x0 - 6, Y(v), { size: f, align: 'right' }); }
    for (const T of [5, 10, 15, 20]) text(c, T === 20 ? '20 K' : String(T), X(T), base + f, { size: f, align: T === 20 ? 'right' : 'center' });
    text(c, 'J per K and mole', x0 + 8, top + f, { size: f, align: 'left' });
    this.data.forEach(([s, n], i) => { if (n) { c.fillStyle = INK; const y = Y(s / n); c.globalAlpha = .28; c.fillRect(X(MIN + i * STEP) - ww / 2 / this.n, y, ww / this.n + .3, base - y); c.globalAlpha = 1; disc(c, X(MIN + i * STEP), y, small ? 2 : 3.4); } });
    const x = X(this.p.T), [s, n] = this.data[this.at()]; c.fillStyle = INK; c.fillRect(x - 1, top, 2, base - top); if (n) { disc(c, x, Y(s / n), small ? 7 : 11); disc(c, x, Y(s / n), small ? 4 : 6, '#fff'); }
  }
}
