import { Sim, INK, PALE, clamp, disc, dot, headroom, lerp, text } from '../../../js/core/sim.js';
import { KB_EV, sci, snap } from './constants.js';
import { Nc, Nv, gap, ni } from './silicon.js';

/** Electrons and holes per cm³ for a Fermi level mu, in eV above the top of the valence band. */
export const electrons = (mu, T) => Nc(T) * Math.exp(-(gap(T) - mu) / (KB_EV * T));
export const holes = (mu, T) => Nv(T) * Math.exp(-mu / (KB_EV * T));

export default class Carriers extends Sim {
  static defaults = { mu: .8, T: 300 };
  static controls = {
    mu: { type: 'range', label: 'Fermi level μ above the valence band', min: .1, max: 1, step: .005, fmt: v => `${v.toFixed(3)} eV` },
    T: { type: 'range', label: 'Temperature', min: 250, max: 500, step: 5, fmt: v => `${v} K` },
  };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  metrics() { const { mu, T } = this.p; return { mu, T, n: electrons(mu, T), p: holes(mu, T), ni: ni(T), Eg: gap(T) }; }
  readout() { const m = this.metrics(); return [['Electrons per cm³', sci(m.n)], ['Holes per cm³', sci(m.p)]]; }
  geo(w, h) { const top = headroom(h), H = h - top; return { top, H, yc: top + H * .16, yv: top + H * .66, foot: top + H * .84 }; }
  drag(px, py, w, h) { const { yc, yv } = this.geo(w, h); if (this.enabled?.includes('mu')) this.set({ mu: snap(clamp((yv - py) / (yv - yc) * gap(this.p.T), .1, 1), .005) }); }
  draw(c, w, h) {
    const { top, H, yc, yv, foot } = this.geo(w, h), m = this.metrics(), y = lerp(yv, yc, m.mu / m.Eg), r = clamp(H * .028, 5, 15);
    // Energy goes up. An almost empty band above, an almost full one below.
    c.fillStyle = PALE; c.fillRect(0, top, w, yc - top); c.fillStyle = INK; c.fillRect(0, yv, w, foot - yv - H * .03); c.fillRect(0, yc - 2, w, 4);
    const rnd = i => (Math.sin(i * 78.233 + 1.7) * 43758.5453 % 1 + 1) % 1, some = v => clamp(Math.round((Math.log10(v) - 1) * 1.7), 0, 32), spot = (i, a) => ((i * .618 + a + Math.sin(this.t * .7 + i * 2) * .012) % 1 + 1) % 1;
    for (let i = 0; i < some(m.n); i++) disc(c, spot(i, .05) * w, lerp(top + r + 2, yc - r - 4, 1 - rnd(i) ** 2), r);
    for (let i = 0; i < some(m.p); i++) disc(c, spot(i, .4) * w, lerp(yv + r + 2, foot - H * .03 - r - 2, rnd(i) ** 2), r, '#fff');
    text(c, 'conduction band', w - 10, yc + 14, { size: 13, align: 'right' }); text(c, 'valence band', w - 10, yv - 13, { size: 13, align: 'right' });
    text(c, 'gap', w - 10, (yc + yv) / 2, { size: 13, align: 'right' });
    c.strokeStyle = INK; c.lineWidth = 3; c.setLineDash([9, 7]); c.beginPath(); c.moveTo(0, y); c.lineTo(w * .62, y); c.stroke(); c.setLineDash([]);
    const R = clamp(H * .05, 10, 24); dot(c, w * .3, y, R, { ly: m.mu > m.Eg / 2 ? -.7 : .7, blink: this.t % 4 > 3.85 }); text(c, 'μ', w * .3 + R + 12, y + (m.mu > m.Eg * .6 ? 13 : -12), { size: 18 });
    // One bar of fixed length: log n on the left, log p on the right.
    const L = Math.log10(m.n), Q = Math.log10(m.p), x0 = w * .05, len = w * .9, scale = len / 34, a = Math.max(0, L) * scale, b = Math.max(0, Q) * scale, bh = clamp(H * .1, 16, 46), x = x0 + (len - a - b) / 2;
    c.fillStyle = INK; c.fillRect(x, foot + H * .02, a, bh); c.fillStyle = '#fff'; c.fillRect(x + a, foot + H * .02, b, bh); c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(x, foot + H * .02, a + b, bh);
    if (a > 60) text(c, 'log n', x + a / 2, foot + H * .02 + bh / 2 + 1, { size: 13, fill: '#fff' }); if (b > 60) text(c, 'log p', x + a + b / 2, foot + H * .02 + bh / 2 + 1, { size: 13 });
  }
}
