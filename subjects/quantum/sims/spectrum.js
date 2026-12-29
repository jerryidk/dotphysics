import { Sim, INK, PALE, clamp, dot, headroom, text } from '../../../js/core/sim.js';

export const E1 = L => .37603 / (L * L); // eV, electron in a box of L nm
/** Oscillator strength from the ground state to level n. Zero unless n is even. */
export const strength = n => (n % 2 ? 0 : 64 * n * n / (Math.PI ** 2 * (n * n - 1) ** 3));
const W = .05, MAX = 20;
export const absorb = (E, L) => { let s = 2e-5; for (const n of [2, 4, 6, 8]) s += strength(n) * W * W / ((E - (n * n - 1) * E1(L)) ** 2 + W * W) * Math.exp(-(((E - (n * n - 1) * E1(L)) / 1.2) ** 2)); return s; };

/** Absorption spectrum of an electron in a box of unknown width. */
export default class Spectrum extends Sim {
  static defaults = { E: 10, secret: { L: .8 } };
  static controls = { E: { type: 'range', label: 'Photon energy', min: 0, max: MAX, step: .01, fmt: v => `${v.toFixed(2)} eV` } };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  readout() { return [['Energy', `${this.p.E.toFixed(2)} eV`], ['Absorption', absorb(this.p.E, this.p.secret.L).toPrecision(3).replace(/e-(\d+)/, '×10⁻$1').replace(/⁻(\d+)/, (_, d) => '⁻' + [...d].map(x => '⁰¹²³⁴⁵⁶⁷⁸⁹'[x]).join(''))]]; }
  drag(px, py, w) { this.set({ E: Math.round(clamp((px / w - .06) / .88, 0, 1) * MAX * 100) / 100 }); }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, base = top + H * .84, hh = H * .76, X = E => w * (.06 + .88 * E / MAX), Y = a => base - hh * clamp((Math.log10(a) + 5) / 5.1, 0, 1), L = this.p.secret.L;
    c.fillStyle = PALE; c.fillRect(w * .06, base - hh, w * .88, hh);
    c.fillStyle = INK; c.beginPath(); c.moveTo(X(0), base); for (let i = 0; i <= 1600; i++) c.lineTo(X(i / 1600 * MAX), Y(absorb(i / 1600 * MAX, L))); c.lineTo(X(MAX), base); c.fill();
    c.fillRect(0, base, w, 3); for (let E = 0; E <= MAX; E += 5) text(c, String(E), X(E), base + 18, { size: 13 });
    text(c, 'eV', X(17.5), base + 18, { size: 13 }); text(c, 'absorption, log scale', w * .94 - 8, base - hh + 14, { size: 13, align: 'right' });
    const x = X(this.p.E), y = Y(absorb(this.p.E, L)); c.fillStyle = '#fff'; c.fillRect(x - 2.5, top - 4, 5, base - top + 4); c.fillStyle = INK; c.fillRect(x - 1, top - 4, 2, base - top + 4);
    dot(c, x, Math.max(top + 14, y - 14), 13, { ly: 1, blink: this.t % 4 > 3.85 });
  }
}
