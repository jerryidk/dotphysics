import { Sim, INK, PALE, clamp, disc, dot, headroom, lerp, text } from '../../../js/core/sim.js';
import { KB_EV, wobble } from './constants.js';

export const MU = 1400, ROOT = 2.5e19; // cm²/Vs at 300 K, and sqrt(Nc Nv) per cm³ at 300 K
/** Conductivity in 1/(Ω cm) of a doped semiconductor with gap Eg (eV) and Nd donors per cm³. */
export function sigma(T, { Eg, Nd }) { const i = ROOT * (T / 300) ** 1.5 * Math.exp(-Eg / (2 * KB_EV * T)), n = Nd / 2 + Math.hypot(Nd / 2, i), p = i * i / n; return 1.602e-19 * MU * (T / 300) ** -1.5 * (n + .3 * p); }

/** A sample in an oven, with a current through it. */
export default class Oven extends Sim {
  static defaults = { T: 300, secret: { Eg: .7, Nd: 3e14 } };
  static controls = { T: { type: 'range', label: 'Temperature of the oven', min: 150, max: 900, step: 10, fmt: v => `${v} K` } };
  init() { this.t = 0; this.seen = {}; }
  changed(c) { if (c.secret) this.seen = {}; this.seen[this.p.T] = this.value(); }
  step(dt) { this.t += dt; }
  value() { const { T, secret } = this.p; return sigma(T, secret) * (1 + .004 * wobble(T, secret.Eg * 100)); }
  readout() { return [['Temperature', `${this.p.T} K`], ['Conductivity', `${this.value() < 1 ? this.value().toFixed(4) : this.value().toPrecision(3)} S/cm`]]; }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, { T } = this.p, x0 = w * .3, x1 = w * .95, y0 = top + H * .04, y1 = top + H * .84;
    // The oven: flames for heat, and the sample on a shelf.
    const ow = w * .2, ox = w * .035, oy = top + H * .16, oh = H * .68; c.fillStyle = INK; c.fillRect(ox, oy, ow, oh); c.fillStyle = '#ffd1a6'; c.fillRect(ox + 6, oy + 6, ow - 12, oh * .62); c.fillStyle = INK; c.fillRect(ox, oy + oh * .5, ow, 4);
    const R = clamp(ow * .17, 9, 26); dot(c, ox + ow / 2, oy + oh * .5 - R, R, { blink: this.t % 4 > 3.85, ly: .3 });
    const n = 4, f = (T - 100) / 800 * oh * .24; c.fillStyle = '#fff'; for (let i = 0; i < n; i++) { const x = ox + ow * (i + 1) / (n + 1), k = f * (.8 + .2 * Math.sin(this.t * 7 + i * 2)), b = oy + oh * .95; c.beginPath(); c.moveTo(x - ow * .08, b); c.quadraticCurveTo(x - ow * .06, b - k * .5, x, b - k); c.quadraticCurveTo(x + ow * .06, b - k * .5, x + ow * .08, b); c.fill(); }
    // Conductivity on a log scale against 1000/T.
    const X = q => lerp(x0, x1, (q - 1) / 5.8), Y = s => lerp(y1, y0, clamp((Math.log10(s) + 2.6) / 5.4, 0, 1)); c.fillStyle = PALE; c.fillRect(x0, y0, x1 - x0, y1 - y0); c.fillStyle = INK; c.fillRect(x0, y1, x1 - x0, 3);
    for (const e of [-2, 0, 2]) { c.globalAlpha = .3; c.fillStyle = INK; c.fillRect(x0, Y(10 ** e), x1 - x0, 1); c.globalAlpha = 1; text(c, e === 0 ? '1' : e < 0 ? '0.01' : '100 S/cm', x1 - 5, Y(10 ** e) - 9, { size: 13, align: 'right' }); }
    for (let q = 1; q <= 6; q++) text(c, String(q), X(q), y1 + 13, { size: 13 }); if (H > 300) text(c, '1000 K / T', (x0 + x1) / 2, y1 + 34, { size: 14 }); else text(c, '1000 K / T', x0 + 6, y1 - 10, { size: 13, align: 'left' });
    for (const k in this.seen) disc(c, X(1000 / k), Y(this.seen[k]), clamp(H * .011, 3, 6)); const r = clamp(H * .02, 6, 12); disc(c, X(1000 / T), Y(this.value()), r); disc(c, X(1000 / T), Y(this.value()), r * .5, '#fff');
  }
}
