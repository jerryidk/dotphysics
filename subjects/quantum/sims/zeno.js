import { Sim, INK, PALE, dot, filter, headroom, lerp, pct, text } from '../../../js/core/sim.js';

/** Chance to turn a photon by 90° with N evenly spaced filters. */
export const turned = N => Math.cos(Math.PI / 2 / N) ** (2 * N);

export default class Zeno extends Sim {
  static defaults = { N: 2 };
  static controls = { N: { type: 'range', label: 'Number of filters, N', min: 1, max: 20, step: 1, fmt: v => String(v) } };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  readout() { return [['Filters', String(this.p.N)], ['Chance to arrive', `${(100 * turned(this.p.N)).toFixed(1)}%`]]; }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, N = this.p.N, r = Math.min(H * .17, w * .1), y = top + H * .27, X = i => lerp(w * .2, w * .92 - r * .4, N === 1 ? .5 : i / (N - 1));
    for (let i = N - 1; i >= 0; i--) filter(c, X(i), y, r, 90 * (i + 1) / N, { squash: .4 });
    dot(c, w * .08, y, Math.min(20, r * .5), { lx: 1, blink: this.t % 4 > 3.85 });
    const base = top + H * .92, bh = H * .34, bw = w * .88 / 20;
    c.fillStyle = PALE; c.fillRect(w * .06, base - bh, w * .88, bh);
    for (let n = 1; n <= 20; n++) { c.fillStyle = INK; c.globalAlpha = n === N ? 1 : n < N ? .55 : 0; c.fillRect(w * .06 + (n - 1) * bw + 1.5, base - bh * turned(n), bw - 3, bh * turned(n)); }
    c.globalAlpha = 1; text(c, '100% chance to arrive', w * .06, base - bh - 12, { align: 'left', size: 13 });
  }
}
