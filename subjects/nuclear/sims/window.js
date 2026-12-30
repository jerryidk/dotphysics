import { Sim, INK, PALE, clamp, dot, headroom, lerp, text } from '../../../js/core/sim.js';
import { sup } from './data.js';
import { KB, gamowE } from './hill.js';

const PP = Math.sqrt(gamowE(1, 1, 1.00728, 1.00728)), PN = Math.sqrt(gamowE(1, 7, 1.00728, 14.003));
/** Peak of exp(-E/kT - b/√E), in keV. T in millions of kelvin. */
export const peak = (T, b = PP) => (b * KB * T * 1e6 / 2) ** (2 / 3);
/** (kT)^(-3/2) ∫ exp(-E/kT - b/√E) dE, with energies in keV. Proportional to <σv> for a constant S. */
export function rate(T, b = PP) { const kT = KB * T * 1e6, E0 = peak(T, b), hi = E0 * 6 + 10 * kT, n = 600; let s = 0; for (let i = 0; i < n; i++) { const E = hi * (i + .5) / n; s += Math.exp(-E / kT - b / Math.sqrt(E)); } return s * hi / n / kT ** 1.5; }
export const SUN = 15.7;

/** Crowd, tunnelling chance and their product: the Gamow peak. */
export default class Window extends Sim {
  static defaults = { T: SUN, E: 1.5, heavy: false };
  static controls = {
    T: { type: 'range', label: 'Temperature', min: 5, max: 40, step: .1, fmt: v => `${v.toFixed(1)} million K` },
    E: { type: 'range', label: 'Collision energy E', min: .2, max: 25, step: .05, fmt: v => `${v.toFixed(2)} keV` },
    heavy: { type: 'toggle', label: 'Proton on nitrogen-14 instead' },
  };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  get b() { return this.p.heavy ? PN : PP; }
  changed() { this.rel = rate(this.p.T, this.b) / rate(SUN, this.b); }
  metrics() { const { T, E } = this.p, kT = KB * T * 1e6, E0 = peak(T, this.b), tau = 3 * E0 / kT; return { T, E, kT, E0, tau, n: (tau - 2) / 3, rel: this.rel, f: E / kT + this.b / Math.sqrt(E) }; }
  readout() { const r = this.rel; return [['Collision energy', `${this.p.E.toFixed(1)} keV`], ['Fusion rate', `${r < .095 ? `10${sup(Math.round(Math.log10(r)))}` : r < 10 ? r.toFixed(1) : r.toFixed(0)}× the Sun’s`]]; }
  geo(w, h) { const top = headroom(h); return { top, x0: w * .05, x1: w * .95, base: h - 28, hh: (h - 28 - top) * .86, max: this.p.heavy ? 90 : 25 }; }
  drag(px, py, w, h) { const g = this.geo(w, h); this.set({ E: Math.round(clamp((px - g.x0) / (g.x1 - g.x0) * g.max, .2, 25) * 20) / 20 }); }
  draw(c, w, h) {
    const { x0, x1, base, hh, max } = this.geo(w, h), b = this.b, m = this.metrics(), X = E => lerp(x0, x1, E / max), f = E => Math.exp(m.tau - E / m.kT - b / Math.sqrt(E)), small = h < 380;
    c.fillStyle = PALE; c.beginPath(); c.moveTo(X(0), base); for (let i = 0; i <= 200; i++) c.lineTo(X(max * i / 200), base - hh * Math.exp(-max * i / 200 / m.kT)); c.lineTo(X(max), base); c.fill();
    c.fillStyle = INK; c.beginPath(); c.moveTo(X(0), base); for (let i = 1; i <= 240; i++) c.lineTo(X(max * i / 240), base - hh * .72 * f(max * i / 240)); c.lineTo(X(max), base); c.fill(); c.fillRect(x0, base, x1 - x0, 3);
    c.strokeStyle = '#fff'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); for (let i = 1; i <= 200; i++) { const E = max * i / 200; c.lineTo(X(E), base - 2 - hh * .95 * Math.exp(b / Math.sqrt(max) - b / Math.sqrt(E))); } c.stroke();
    text(c, 'collisions', X(m.kT * .9) + 8, small ? base - hh * 1.02 - 3 : base - hh * .93, { size: 14, align: 'left' }); text(c, 'chance to tunnel', x1 - 4, base - hh * 1.02 - (small ? 3 : 8), { size: 14, align: 'right' });
    text(c, 'fusions', X(m.E0), base - hh * .2, { size: 14, fill: '#fff' });
    for (const v of [0, 1, 2, 3, 4, 5].map(k => k * max / 5)) text(c, v === max ? `${v} keV` : String(v), Math.min(X(v), w - 30), base + 15, { size: 13 });
    const y = base - hh * .72 * f(this.p.E), r = clamp(hh * .06, 9, 17); dot(c, X(this.p.E), y - r, r, { lx: clamp((m.E0 - this.p.E) / 3, -1, 1), blink: this.t % 4 > 3.85 });
  }
}
