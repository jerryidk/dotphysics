import { Sim, INK, TAU, clamp, dot, headroom, text } from '../../../js/core/sim.js';
import { tag } from './kit.js';

export const EPS0 = 8.8541878e-12, MU0 = 4e-7 * Math.PI, C = 1 / Math.sqrt(EPS0 * MU0);
/** Both sides of the wave equation for E = sin(kx - wt). */
export const sides = (k, w) => ({ space: k * k, time: MU0 * EPS0 * w * w });

/** Try any travelling wave and see whether Maxwell's equations accept it. */
export default class Match extends Sim {
  static defaults = { k: 2, w: 3 };
  static controls = {
    k: { type: 'range', label: 'Wave number k', min: 1, max: 6, step: .1, fmt: v => `${v.toFixed(1)} rad/m` },
    w: { type: 'range', label: 'Angular frequency ω', min: 0, max: 20, step: .05, fmt: v => `${v.toFixed(2)} × 10⁸ rad/s` },
  };
  init() { this.ph = 0; this.t = 0; }
  step(dt) { this.t += dt; this.ph = (this.ph + this.p.w * dt * .3) % TAU; }
  metrics() { const { k, w } = this.p, s = sides(k, w * 1e8); return { k, w, ...s, off: s.time / s.space - 1, v: w / k }; }
  readout() { const m = this.metrics(); return [['Crest speed ω/k', `${m.v.toFixed(2)} × 10⁸ m/s`], ['Wave equation', Math.abs(m.off) < .012 ? 'fits' : 'fails']]; }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, m = this.metrics(), n = Math.max(160, w / 3), L = 6, y1 = top + H * .2, A = H * .13, y2 = top + H * .6, B = H * .22, big = Math.max(m.space, m.time);
    const S = i => Math.sin(this.p.k * L * i / n - this.ph);
    c.strokeStyle = INK; c.lineWidth = 6; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i <= n; i++) c.lineTo(w * i / n, y1 - A * S(i)); c.stroke();
    const crest = ((Math.PI / 2 + this.ph) / this.p.k) % (TAU / this.p.k), r = clamp(H * .045, 9, 18), step = TAU / this.p.k, x = (crest + step * Math.floor(L / 2 / step)) / L * w; dot(c, x, y1 - A - r - 2, r, { lx: 1, blink: this.t % 4 > 3.85 });
    c.fillStyle = INK; c.fillRect(0, y2 - 1, w, 2);
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, y2); for (let i = 0; i <= n; i++) c.lineTo(w * i / n, y2 + B * m.space / big * S(i)); c.lineTo(w, y2); c.fill();
    c.lineWidth = 6; c.beginPath(); for (let i = 0; i <= n; i++) c.lineTo(w * i / n, y2 + B * m.time / big * S(i)); c.stroke();
    tag(c, 'E', 16, y1, { size: w < 500 ? 12 : 16 }); text(c, 'white: left side, space', 10, h - 11, { size: w < 500 ? 12 : 14, align: 'left' }); text(c, 'black: right side, time', w - 10, h - 11, { size: w < 500 ? 12 : 14, align: 'right' });
  }
}
