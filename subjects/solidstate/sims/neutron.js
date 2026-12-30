import { Sim, INK, PALE, clamp, disc, dot, headroom, lerp, text } from '../../../js/core/sim.js';
import { HBAR, QE, U, snap } from './constants.js';

export const LIGHT = 24, REACH = .7, TOP = 60, STEP = .2; // lighter mass in u, largest q in π/a, meV
/** The two phonon energies in meV of a chain with spring C (N/m) and masses LIGHT and LIGHT*r, at q in units of π/a. */
export function modes(q, { C, r }) { const m = LIGHT * U, s = C / m * (1 + 1 / r), d = C / m * Math.sqrt(Math.max(0, (1 + 1 / r) ** 2 - 4 * Math.sin(Math.PI * q / 2) ** 2 / r)); return [s - d, s + d].map(x => HBAR * Math.sqrt(x) / QE * 1000); }
const poisson = m => { if (m > 40) { const g = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()); return Math.max(0, Math.round(m + g * Math.sqrt(m))); } let k = 0, p = Math.random(); const e = Math.exp(-m); while (p > e) { p *= Math.random(); k++; } return k; };

/** A neutron spectrometer. Choose the wave vector, count neutrons by the energy they lost. */
export default class Neutron extends Sim {
  static defaults = { q: .3, E: 20, run: false, secret: { C: 50, r: 2.5 } };
  static controls = {
    run: { type: 'toggle', label: 'Beam on' },
    q: { type: 'range', label: 'Wave number k', min: .1, max: REACH, step: .05, fmt: v => `${v.toFixed(2)} π/a` },
    E: { type: 'range', label: 'Energy cursor', min: 0, max: TOP, step: STEP, fmt: v => `${v.toFixed(1)} meV` },
  };
  init() { this.t = 0; this.data = {}; this.at = 0; }
  changed(c) { if (c.secret) this.data = {}; }
  key() { return Math.round(this.p.q * 20); }
  row() { return this.data[this.key()] ??= new Uint32Array(TOP / STEP + 1); }
  step(dt) {
    this.t += dt; if (!this.p.run) return;
    const row = this.row(), [a, b] = modes(this.key() / 20, this.p.secret), n = Math.round(dt * 300);
    for (let i = 0; i < n; i++) { const j = this.at++ % row.length, e = j * STEP; row[j] += poisson(.6 + 16 * Math.exp(-(((e - a) / .7) ** 2) / 2) + 10 * Math.exp(-(((e - b) / .7) ** 2) / 2)); }
  }
  readout() { return [['Energy', `${this.p.E.toFixed(1)} meV`], ['Neutrons', String(this.row()[Math.round(this.p.E / STEP)])]]; }
  drag(px, py, w, h) { const top = headroom(h), H = h - top; this.set({ E: snap(clamp((top + H * .88 - py) / (H * .84) * TOP, 0, TOP), STEP) }); }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, y1 = top + H * .88, hh = H * .84, Y = e => y1 - hh * e / TOP, x0 = w * .1, x1 = w * .55, s0 = w * .6, s1 = w * .96, X = q => lerp(x0, x1, q);
    c.fillStyle = PALE; c.fillRect(x0, y1 - hh, X(REACH + .025) - x0, hh); c.fillRect(s0, y1 - hh, s1 - s0, hh);
    c.strokeStyle = INK; c.lineWidth = 2; c.globalAlpha = .35; c.save(); c.beginPath(); c.rect(X(REACH + .025), y1 - hh, x1 - X(REACH + .025), hh); c.clip(); c.beginPath(); for (let k = -hh; k < w; k += 12) { c.moveTo(X(REACH) + k, y1); c.lineTo(X(REACH) + k + hh, y1 - hh); } c.stroke(); c.restore(); c.globalAlpha = 1;
    c.fillStyle = INK; c.fillRect(x0, y1, s1 - x0, 3); for (const e of [0, 20, 40, 60]) text(c, String(e), x0 - 6, Y(e) + (e ? 4 : -2), { size: 13, align: 'right' });
    const wd = X(.05) - X(0) - 1; for (const k in this.data) { const r = this.data[k]; let m = 8; for (const v of r) m = Math.max(m, v); for (let j = 0; j < r.length; j += 3) { const v = (r[j] + (r[j + 1] ?? 0) + (r[j + 2] ?? 0)) / 3 / m; if (v < .06) continue; c.globalAlpha = Math.min(1, v * 1.2); c.fillRect(X(k / 20) - wd / 2, Y((j + 2) * STEP), wd, hh * STEP * 3 / TOP + .5); } } c.globalAlpha = 1;
    const row = this.row(); let m = 12; for (const v of row) m = Math.max(m, v); c.beginPath(); c.moveTo(s0, y1); row.forEach((v, j) => c.lineTo(s0 + (s1 - s0) * .95 * v / m, Y(j * STEP))); c.lineTo(s0, y1 - hh); c.fill();
    const y = Y(this.p.E); c.globalAlpha = .55; c.fillRect(x0, y - 1, s1 - x0, 2); c.globalAlpha = 1; const R = clamp(H * .04, 9, 18); dot(c, s1 - R, y, R, { lx: -1, blink: this.t % 4 > 3.85 });
    text(c, 'wave number k', X(.35), y1 + 13, { size: 14 }); text(c, 'π/a', X(1), y1 + 13, { size: 13 }); text(c, 'neutrons counted', (s0 + s1) / 2, y1 + 13, { size: 13 }); text(c, 'energy lost, meV', x0 + 6, y1 - hh + 11, { size: 13, align: 'left' });
  }
}
