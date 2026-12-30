import { INK, PALE, disc, dot, lerp, randn, text } from '../../../js/core/sim.js';
import Bench from './bench.js';
import { sci, sup } from './data.js';

export const MU = 870e3; // reduced mass in keV
export const root = Z => Math.PI / 137.036 * Z * Math.sqrt(2 * MU); // √E_G in √keV
/** Cross-section in barn. The S-factor (keV b) drifts slowly with energy. */
export const sigma = (E, { Z, S, k }) => S * (1 + k * E) / E * Math.exp(-root(Z) / Math.sqrt(E));

/** An accelerator that measures a fusion cross-section, but only far above stellar energies. */
export default class StarLab extends Bench {
  static LO = 200; static HI = 900; static STEP = 10; static KEY = 'E';
  static defaults = { E: 500, run: false, secret: { Z: 6, S: 1.4, k: 3e-4 } };
  static controls = {
    run: { type: 'toggle', label: 'Run through all energies' },
    read: { type: 'action', label: 'Measure 20 times at this energy' },
    E: { type: 'range', label: 'Collision energy', min: 200, max: 900, step: 10, fmt: v => `${v} keV` },
  };
  sample(E, n) { return sigma(E, this.p.secret) * (1 + .04 * randn() / Math.sqrt(n)); }
  readout() { const m = this.mean(); return [['Energy', `${this.p.E} keV`], ['Cross-section', m === null ? '–' : `${sci(m, 4)} b`]]; }
  frame(w, h) { const f = super.frame(w, h); return { ...f, x0: w * .3 }; }
  draw(c, w, h) {
    const { x0, x1, y0, y1 } = this.frame(w, h), X = E => lerp(x0, x1, (E - 200) / 700), Y = v => lerp(y0, y1, Math.min(1, Math.max(0, (-3 - Math.log10(v)) / 7)));
    // The star sits where the instrument can't reach.
    c.fillStyle = INK; c.fillRect(0, y0, x0 - 12, y1 - y0 + 2); const r = Math.min((x0 - 12) * .3, (y1 - y0) * .22), sx = (x0 - 12) / 2, sy = y0 + (y1 - y0) * .42; disc(c, sx, sy, r, '#fff');
    dot(c, sx, sy, r * .62, { lx: 1, blink: this.t % 4 > 3.85 }); text(c, 'the star', sx, sy + r + 16, { size: 13, fill: '#fff' }); if (h > 380) { text(c, 'too low in energy', sx, sy + r + 38, { size: 13, fill: '#fff' }); text(c, 'to measure', sx, sy + r + 55, { size: 13, fill: '#fff' }); }
    c.fillStyle = PALE; c.fillRect(x0, y0, x1 - x0, y1 - y0); c.fillStyle = INK; for (let k = -3; k >= -10; k--) { c.globalAlpha = .2; c.fillRect(x0, Y(10 ** k), x1 - x0, 1.5); c.globalAlpha = 1; if (k % 2 === 0 && k > -10 && (h > 380 || k % 4 === 0)) text(c, `10${sup(k)}`, x0 + 6, Y(10 ** k) - 1, { size: 13, align: 'left' }); }
    this.data.forEach((d, i) => { if (d[1]) disc(c, X(this.x(i)), Y(d[0] / d[1]), h < 380 ? 2.4 : 4); }); c.fillRect(x0, y1, x1 - x0, 2);
    for (const v of [300, 500, 700]) text(c, String(v), X(v), y1 + 15, { size: 13 }); text(c, 'keV', x1, y1 + 15, { size: 13, align: 'right' });
    text(c, 'cross-section in barn', x1 - 6, y1 - 11, { size: 13, align: 'right' });
    const m = this.mean(); c.globalAlpha = .5; c.fillRect(X(this.p.E) - 1, y0, 2, y1 - y0); c.globalAlpha = 1; if (m !== null) { disc(c, X(this.p.E), Y(m), 9); disc(c, X(this.p.E), Y(m), 5, '#fff'); }
  }
}
