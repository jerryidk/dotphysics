import { Sim, INK, PALE, clamp, dot, headroom, hill, lerp, text } from '../../../js/core/sim.js';

const K0 = 6;
/** Gaussian spread in k gives a Gaussian packet: σx·σk = 1/2 exactly. */
export const width = sk => .5 / sk;

/** Many waves of different k, added up into one packet. */
export default class Packet extends Sim {
  static defaults = { sk: .3 };
  static controls = { sk: { type: 'range', label: 'Range of waves mixed in, σk', min: .08, max: 1.6, step: .01, fmt: v => v.toFixed(2) } };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  metrics() { return { sk: this.p.sk, sx: width(this.p.sk) }; }
  readout() { const m = this.metrics(); return [['Spread in k', m.sk.toFixed(2)], ['Spread in x', m.sx.toFixed(2)]]; }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, n = 7, lead = 16, rowH = (H * .4 - lead) / n, span = 5, sk = this.p.sk;
    c.strokeStyle = INK; c.lineJoin = 'round';
    for (let i = 0; i < n; i++) {
      const g = (i - 3) / 3 * 1.8, k = K0 + g * sk, y = top + lead + rowH * (i + .6), a = Math.exp(-g * g / 4);
      c.lineWidth = 1.5 + 2.5 * a; c.globalAlpha = .25 + .75 * a; c.beginPath();
      for (let j = 0; j <= 240; j++) { const u = lerp(-span, span, j / 240); c.lineTo(w * j / 240, y - Math.cos(k * u) * rowH * .38 * a); }
      c.stroke();
    }
    c.globalAlpha = 1;
    text(c, 'waves with different k', 16, top + 4, { align: 'left', size: 13 });
    text(c, 'their sum, ψ(x)', 16, top + H * .47, { align: 'left', size: 13 });
    const base = top + H * .76, A = H * .19, env = u => Math.exp(-u * u * sk * sk);
    hill(c, 0, w, base, u => A * env(lerp(-span, span, u)), PALE); hill(c, 0, w, base, u => -A * env(lerp(-span, span, u)), PALE);
    c.lineWidth = 4; c.beginPath();
    for (let j = 0; j <= 400; j++) { const u = lerp(-span, span, j / 400); c.lineTo(w * j / 400, base - A * env(u) * Math.cos(K0 * u)); }
    c.stroke();
    dot(c, w / 2, base, clamp(H * .045, 10, 20), { alpha: clamp(1.3 - width(sk) * .6, .15, 1), blink: this.t % 4 > 3.85 });
  }
}
