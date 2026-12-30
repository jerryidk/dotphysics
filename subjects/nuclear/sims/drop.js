import { Sim, INK, PALE, clamp, dot, headroom, text } from '../../../js/core/sim.js';
import { ELEMENTS, floorZ, semf, terms } from './data.js';

/** The five terms of the mass formula per nucleon, as a staircase from the volume term down. */
export const bestZ = A => { const z = floorZ(A); let b = 1; for (let Z = Math.max(1, Math.floor(z) - 2); Z <= z + 3; Z++) if (semf(A, Z) > semf(A, b) || b === 1) b = Z; return b; };
const NAMES = { v: ['volume', 'Volume'], s: ['surface', 'Surface'], c: ['charge', 'Charge'], a: ['asymm.', 'Asymmetry'], p: ['pairing', 'Pairing'] };

export default class Drop extends Sim {
  static defaults = { A: 40 };
  static controls = { A: { type: 'range', label: 'Nucleons A', min: 10, max: 250, step: 1, fmt: v => String(v) } };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  metrics() { const { A } = this.p, Z = bestZ(A), x = terms(A, Z); return { A, Z, N: A - Z, ...x, per: semf(A, Z) / A }; }
  readout() { const m = this.metrics(); return [['Nucleus', `${ELEMENTS[m.Z]}-${m.A}`], ['B/A', `${m.per.toFixed(2)} MeV`]]; }
  drag(px, py, w) { this.set({ A: Math.round(clamp(10 + (px / w - .06) / .88 * 240, 10, 250)) }); }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, m = this.metrics(), y0 = top + H * .06, y1 = h - 30, Y = v => y1 - (y1 - y0) * v / 16, bw = w * .88 / 6, X = i => w * .06 + i * bw, k = bw * .1;
    c.fillStyle = INK; c.fillRect(w * .06, y1, w * .88, 3); let run = 0;
    ['v', 's', 'c', 'a', 'p'].forEach((key, i) => {
      const v = m[key] / m.A, a = Y(run), b = Y(run + v); run += v;
      c.fillStyle = key === 'v' ? INK : PALE; c.fillRect(X(i) + k, Math.min(a, b), bw - 2 * k, Math.max(3, Math.abs(a - b)));
      if (key !== 'v') { c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(X(i) + k + 1.5, Math.min(a, b), bw - 2 * k - 3, Math.max(2, Math.abs(a - b))); }
      c.fillStyle = INK; c.globalAlpha = .5; c.fillRect(X(i) + bw - k, b - 1, 2 * k, 2); c.globalAlpha = 1;
      const s = `${v < -.005 ? '−' : key === 'v' || v < .005 ? '' : '+'}${Math.abs(v).toFixed(1)}`;
      if (key === 'v') text(c, s, X(i) + bw / 2, a - 20 > b ? b + 18 : b - 10, { size: 15, fill: '#fff' }); else text(c, s, X(i) + bw / 2, Math.max(a, b) + 14, { size: 14 });
      text(c, NAMES[key][w < 480 ? 0 : 1], X(i) + bw / 2, y1 + 17, { size: w < 480 ? 13 : 14 });
    });
    c.fillStyle = INK; c.fillRect(X(5) + k, Y(run), bw - 2 * k, y1 - Y(run)); text(c, 'MeV per nucleon', w * .94, y0 + 2, { size: 13, align: 'right' }); text(c, 'B/A', X(5) + bw / 2, y1 + 17, { size: w < 480 ? 13 : 14 });
    const r = clamp(H * .05, 10, 20); dot(c, X(5) + bw / 2, Y(run) - r, r, { lx: -1, blink: this.t % 4 > 3.85 });
  }
}
