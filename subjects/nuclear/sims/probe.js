import { INK, PALE, disc, dot, headroom, lerp, rad, randn, text, clamp } from '../../../js/core/sim.js';
import Bench from './bench.js';
import { KE2, sci } from './data.js';

export const R0 = 1.45, SOFT = .35; // fm
export const contact = A => R0 * (Math.cbrt(A) + Math.cbrt(4));
/** Closest distance on a Rutherford path that ends at angle th (degrees). E in MeV. */
export const closest = (E, th, Z) => Z * KE2 / E * (1 + 1 / Math.sin(rad(th) / 2));
/** Rutherford’s cross-section in mb/sr. */
export const ruth = (E, th, Z) => 10 * (2 * Z * KE2 / (4 * E)) ** 2 / Math.sin(rad(th) / 2) ** 4;
/** Elastic cross-section with absorption for paths that touch: half of Rutherford’s at the contact distance. */
export const elastic = (E, th, { Z, A }) => ruth(E, th, Z) / (1 + Math.exp((contact(A) - closest(E, th, Z)) / SOFT));

export default class Probe extends Bench {
  static LO = 8; static HI = 45; static STEP = .5; static KEY = 'E'; static CLEAR = ['th'];
  static defaults = { E: 8, th: 90, run: false, secret: { Z: 50, A: 120 } };
  static controls = {
    run: { type: 'toggle', label: 'Run through all energies' },
    read: { type: 'action', label: 'Measure 20 times at this energy' },
    E: { type: 'range', label: 'Energy of the alphas', min: 8, max: 45, step: .5, fmt: v => `${v.toFixed(1)} MeV` },
    th: { type: 'range', label: 'Angle of the detector', min: 40, max: 150, step: 5, fmt: v => `${v}°` },
  };
  sample(E, n) { return elastic(E, this.p.th, this.p.secret) * (1 + .03 * randn() / Math.sqrt(n)); }
  readout() { const m = this.mean(); return [['Energy', `${this.p.E.toFixed(1)} MeV`], ['dσ/dΩ', m === null ? '–' : `${sci(m, 4)} mb/sr`]]; }
  frame(w, h) { const top = headroom(h); return { top, x0: w * .5, x1: w * .95, y0: top + 4, y1: h - 28 }; }
  draw(c, w, h) {
    const { x0, x1, y0, y1, top } = this.frame(w, h), H = h - top, cx = w * .19, cy = top + H * .5, R = Math.min(w * .15, H * .4), a = rad(this.p.th);
    c.strokeStyle = PALE; c.lineWidth = clamp(R * .2, 8, 22); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
    c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(0, cy); c.lineTo(cx, cy); c.stroke(); c.setLineDash([3, 8]); c.lineCap = 'round'; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + R * Math.cos(a), cy - R * Math.sin(a)); c.stroke(); c.setLineDash([]);
    disc(c, cx, cy, clamp(R * .1, 6, 13), '#fff'); dot(c, cx + R * Math.cos(a), cy - R * Math.sin(a), clamp(R * .2, 11, 22), { lx: -Math.cos(a), ly: Math.sin(a), blink: this.t % 4 > 3.85 }); text(c, 'target', cx, cy + clamp(R * .1, 6, 13) + 12, { size: 13 });
    const X = E => lerp(x0, x1, (E - 8) / 37), all = this.data.map((_, i) => this.mean(i)), seen = all.filter(v => v > 0), hi = seen.length ? Math.ceil(Math.log10(Math.max(...seen)) + .1) : 4, Y = v => lerp(y0 + 8, y1, clamp((hi - Math.log10(Math.max(v, 1e-9))) / 5, 0, 1));
    c.fillStyle = PALE; c.fillRect(x0, y0, x1 - x0, y1 - y0); c.fillStyle = INK; for (let k = hi; k > hi - 5; k--) { c.globalAlpha = .22; c.fillRect(x0, Y(10 ** k), x1 - x0, 1.5); c.globalAlpha = 1; if (h > 380 || (hi - k) % 2 === 0) text(c, sci(10 ** k, 1), x0 - 5, Y(10 ** k), { size: 13, align: 'right' }); }
    text(c, 'dσ/dΩ in mb/sr', x1 - 6, y0 + 11, { size: 13, align: 'right' });
    all.forEach((v, i) => { if (v > 10 ** (hi - 5)) disc(c, X(this.x(i)), Y(v), h < 380 ? 2.2 : 3.4); }); c.fillRect(x0, y1, x1 - x0, 2);
    for (const v of [10, 20, 30, 40]) text(c, v === 40 ? '40 MeV' : String(v), X(v), y1 + 15, { size: 13 });
    const m = this.mean(); c.globalAlpha = .5; c.fillRect(X(this.p.E) - 1, y0, 2, y1 - y0); c.globalAlpha = 1; if (m !== null) { disc(c, X(this.p.E), Y(m), 8); disc(c, X(this.p.E), Y(m), 4, '#fff'); }
  }
}
