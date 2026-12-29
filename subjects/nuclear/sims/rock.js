import { INK, PALE, disc, dot, headroom, lerp, randn, text, Sim } from '../../../js/core/sim.js';

export const RB = 1.397e-2; // decay constant of rubidium-87, per billion years
const GRAINS = [.09, .32, .74, 1.15, 1.72];
/** Today's 87Sr/86Sr for a mineral that now has the ratio x = 87Rb/86Sr. t in billion years. */
export const today = (x, { age, first }) => first + x * (Math.exp(RB * age) - 1);

/** Five mineral grains from one rock and a mass spectrometer. */
export default class Rock extends Sim {
  static defaults = { grain: 0, run: false, secret: { age: 3, first: .703, k: 1 } };
  static controls = {
    run: { type: 'toggle', label: 'Measure this grain' },
    grain: { type: 'range', label: 'Mineral grain', min: 1, max: 5, step: 1, fmt: v => `number ${v}` },
  };
  init() { this.t = 0; this.data = GRAINS.map(() => [0, 0, 0]); this.p.grain ||= 1; }
  changed(c) { if (c.secret) this.init(); }
  step(dt) {
    this.t += dt; if (!this.p.run) return; this.wait = (this.wait ?? 0) + dt; if (this.wait < .1) return; this.wait = 0;
    const i = this.p.grain - 1, x = GRAINS[i] * this.p.secret.k, d = this.data[i]; d[0] += x * (1 + .004 * randn()); d[1] += today(x, this.p.secret) + .0006 * randn(); d[2]++;
  }
  read(i = this.p.grain - 1) { const [a, b, n] = this.data[i]; return n ? [a / n, b / n] : null; }
  readout() { const r = this.read(); return [['⁸⁷Rb / ⁸⁶Sr', r ? r[0].toFixed(3) : '–'], ['⁸⁷Sr / ⁸⁶Sr', r ? r[1].toFixed(4) : '–']]; }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, small = h < 380, gy = top + H * (small ? .17 : .16), s = Math.min(w * .075, H * .13);
    for (let i = 0; i < 5; i++) {
      const x = w * (.14 + .18 * i), on = i === this.p.grain - 1, n = 5 + i % 3; c.fillStyle = on ? INK : PALE; c.beginPath();
      for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + i, q = s * (1 + .22 * Math.sin(i * 7 + k * 3)); c.lineTo(x + q * Math.cos(a), gy + q * Math.sin(a) * .9); } c.closePath(); c.fill(); if (!on) { c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke(); }
      if (on) dot(c, x, gy, s * .5, { eye: '#fff', blink: this.t % 4 > 3.85 }); else text(c, String(i + 1), x, gy, { size: 15 });
    }
    const x0 = w * .15, x1 = w * .95, y0 = top + H * (small ? .38 : .36), y1 = h - 24, X = v => lerp(x0, x1, v / 2.4), Y = v => lerp(y1, y0, (v - .69) / .17);
    c.fillStyle = PALE; c.fillRect(x0, y0, x1 - x0, y1 - y0); c.fillStyle = INK; c.fillRect(x0, y1, x1 - x0, 2);
    for (const v of [.7, .75, .8, .85]) { if (small && v !== .7 && v !== .8) continue; c.globalAlpha = .25; c.fillStyle = INK; c.fillRect(x0, Y(v), x1 - x0, 1); c.globalAlpha = 1; text(c, v.toFixed(2), x0 - 6, Y(v), { size: 13, align: 'right' }); }
    for (const v of [0, 1, 2]) text(c, String(v), X(v), y1 + 12, { size: 13 }); text(c, '⁸⁷Rb / ⁸⁶Sr', x1 - 8, y1 - 11, { size: 13, align: 'right' }); text(c, '⁸⁷Sr / ⁸⁶Sr', x0 + 8, y0 + 13, { size: 13, align: 'left' });
    this.data.forEach((_, i) => { const r = this.read(i); if (!r) return; disc(c, X(r[0]), Y(r[1]), 7); if (i === this.p.grain - 1) disc(c, X(r[0]), Y(r[1]), 4, '#fff'); });
  }
}
