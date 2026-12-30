import { INK, PALE, dot, lerp, randn, text } from '../../../js/core/sim.js';
import Bench from './bench.js';
import { piLambda2 } from './resonance.js';

export const FOIL = 1.5e-4, SPIN = .75; // atoms per barn, and g for a target of spin 1/2 and a state of spin 1
/** Total cross-section near one resonance, in barn. Energies in eV. */
export const total = (E, { E0, G, Gn }) => piLambda2(E) * SPIN * Gn * G / ((E - E0) ** 2 + G * G / 4);

/** Share of neutrons that pass a foil, energy by energy. */
export default class Dip extends Bench {
  static LO = 3.5; static HI = 6.5; static STEP = .01; static KEY = 'E'; static PER = 4;
  static defaults = { E: 5, run: false, secret: { E0: 5, G: .12, Gn: .015 } };
  static controls = {
    run: { type: 'toggle', label: 'Scan all energies, again and again' },
    read: { type: 'action', label: 'Measure 20 times at this energy' },
    E: { type: 'range', label: 'Neutron energy', min: 3.5, max: 6.5, step: .01, fmt: v => `${v.toFixed(2)} eV` },
  };
  sample(E, n) { const T = Math.exp(-FOIL * total(E, this.p.secret)); return T + randn() * Math.sqrt(T * (1 - T) / 8000 / n + 1e-9 / n); }
  readout() { const m = this.mean(); return [['Energy', `${this.p.E.toFixed(2)} eV`], ['Let through', m === null ? '–' : `${Math.max(0, 100 * m).toFixed(2)}%`]]; }
  draw(c, w, h) {
    const { x0, x1, y0, y1 } = this.frame(w, h), X = E => lerp(x0, x1, (E - 3.5) / 3), Y = v => lerp(y1, y0, v), bw = (x1 - x0) / (this.size - 1);
    c.fillStyle = PALE; c.fillRect(x0, y0, x1 - x0, y1 - y0); c.fillStyle = INK; this.data.forEach((d, i) => { if (d[1]) c.fillRect(X(this.x(i)) - bw / 2, Y(d[0] / d[1]), bw + .6, y1 - Y(d[0] / d[1])); }); c.fillRect(x0, y1, x1 - x0, 2);
    for (const [v, s] of [[1, '100%'], [.5, '50%'], [0, '0']]) { text(c, s, x0 - 4, Math.max(Y(v), y0 + 6), { size: 13, align: 'right' }); if (v === .5) { c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(x0, Y(v), x1 - x0, 1.5); } }
    for (const v of [4, 5, 6]) text(c, v === 5 ? '5 eV' : String(v), X(v), y1 + 15, { size: 13 });
    const m = this.mean(), x = X(this.p.E), y = m === null ? y1 : Y(m); c.fillStyle = '#fff'; c.fillRect(x - 1.5, y0, 3, y1 - y0); dot(c, x, Math.max(y0 + 12, Math.min(y - 11, y1 - 12)), 12, { ly: 1, eye: '#fff', blink: this.t % 4 > 3.85 });
  }
}
