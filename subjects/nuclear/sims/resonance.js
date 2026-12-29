import { Sim, INK, PALE, clamp, dot, headroom, lerp, text } from '../../../js/core/sim.js';

export const HBAR = 6.582e-16; // eV s
/** π times the squared reduced wavelength of a neutron, in barn, for an energy in eV. */
export const piLambda2 = E => 6.514e5 / E;
/** Breit–Wigner cross-section for capture, in barn. Widths and energies in eV. */
export const breit = (E, { E0, G, Gn, g = 1 }) => piLambda2(E) * g * Gn * (G - Gn) / ((E - E0) ** 2 + G * G / 4);
const E0 = 5, SPAN = 1;

/** One resonance (top) and how long the compound nucleus lasts (bottom). */
export default class Resonance extends Sim {
  static defaults = { E: 5, G: .3 };
  static controls = {
    E: { type: 'range', label: 'Neutron energy E', min: E0 - SPAN, max: E0 + SPAN, step: .01, fmt: v => `${v.toFixed(2)} eV` },
    G: { type: 'range', label: 'Width Γ', min: .06, max: 1, step: .02, fmt: v => `${v.toFixed(2)} eV` },
  };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  rel(E) { const { G } = this.p; return G * G / 4 / ((E - E0) ** 2 + G * G / 4); }
  metrics() { const { E, G } = this.p; return { E, G, E0, off: E - E0, rel: this.rel(E), tau: HBAR / G }; }
  readout() { const m = this.metrics(); return [['Share of the peak', `${(100 * m.rel).toFixed(0)}%`], ['Mean lifetime', `${(m.tau * 1e15).toPrecision(2)} fs`]]; }
  drag(px, py, w) { this.set({ E: Math.round(clamp(E0 + ((px / w - .06) / .88 * 2 - 1) * SPAN, E0 - SPAN, E0 + SPAN) * 100) / 100 }); }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, x0 = w * .06, x1 = w * .94, base = top + H * (h < 240 ? .5 : h < 380 ? .6 : .66), hh = H * (h < 240 ? .42 : h < 380 ? .5 : .56), X = E => lerp(x0, x1, (E - E0 + SPAN) / 2 / SPAN), m = this.metrics();
    c.fillStyle = PALE; c.fillRect(x0, base - hh - 6, x1 - x0, hh + 6);
    c.fillStyle = INK; c.beginPath(); c.moveTo(x0, base); for (let i = 0; i <= 300; i++) { const E = E0 - SPAN + 2 * SPAN * i / 300; c.lineTo(X(E), base - hh * this.rel(E)); } c.lineTo(x1, base); c.fill(); c.fillRect(x0, base, x1 - x0, 3);
    c.fillStyle = '#fff'; c.fillRect(X(E0 - m.G / 2), base - hh / 2 - 2, X(E0 + m.G / 2) - X(E0 - m.G / 2), 4); if (m.G > .16) text(c, 'Γ', X(E0), base - hh / 2 + 15, { size: 17, fill: '#fff' });
    for (const [E, s] of [[4.2, '4.2'], [5, '5 eV'], [5.8, '5.8']]) text(c, s, X(E), base + 15, { size: 13 });
    text(c, 'cross-section', x0 + 7, base - hh + 5, { size: 13, align: 'left' });
    const r = clamp(H * .04, 9, 17); c.fillStyle = INK; c.globalAlpha = .5; c.fillRect(X(m.E) - 1, base - hh, 2, hh); c.globalAlpha = 1; dot(c, X(m.E), base - hh * m.rel - r + 2, r, { ly: 1, blink: this.t % 4 > 3.85 });
    // Decay of the compound nucleus, 0 to 12 fs.
    const y1 = h - 21, y0 = base + Math.max(26, H * .1), d = Math.max(12, y1 - y0); c.fillStyle = INK; c.beginPath(); c.moveTo(x0, y1); for (let i = 0; i <= 120; i++) c.lineTo(lerp(x0, x1, i / 120), y1 - d * Math.exp(-i / 120 * 12 / (m.tau * 1e15))); c.lineTo(x1, y1); c.fill(); c.fillRect(x0, y1, x1 - x0, 2);
    text(c, 'nuclei still excited, over 12 fs', x1, h - 10, { size: 13, align: 'right' });
  }
}
