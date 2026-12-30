import { Sim, INK, PALE, TAU, clamp, dot, headroom, lerp, randn, text } from '../../../js/core/sim.js';
import { num } from './kit.js';

/** Work of one cycle in units of kT: the side believed to hold the particle grows from 1/2 to x. */
export const work = (x, right) => Math.log(2 * (right ? x : 1 - x));
export const average = (x, eps) => (1 - eps) * work(x, true) + eps * work(x, false);
const PER = 4000; // cycles per second behind the scenes

/** A one-particle engine run by an observer who sometimes looks wrong. Only the average work is shown. */
export default class Demon extends Sim {
  static defaults = { x: .7, secret: { eps: .1 } };
  static controls = { x: { type: 'range', label: 'Final share x of the box', min: .5, max: .99, step: .01, fmt: v => v.toFixed(2) } };
  init() { this.t = 0; this.n = 0; this.sum = 0; this.px = .5; this.py = .5; this.a = 1; }
  changed(c) { if (c.x || c.secret) { this.n = 0; this.sum = 0; } }
  step(dt) {
    this.t += dt; const { x, secret: { eps } } = this.p, k = Math.max(1, Math.round(dt * PER)), sd = Math.sqrt(eps * (1 - eps)) * Math.abs(work(x, true) - work(x, false));
    this.n += k; this.sum += k * average(x, eps) + Math.sqrt(k) * sd * randn();
    this.px += Math.cos(this.a) * dt * 1.7; this.py += Math.sin(this.a) * dt * 1.3;
    if (this.px < 0 || this.px > 1) { this.px = clamp(this.px, 0, 1); this.a = Math.PI - this.a + randn() * .3; } if (this.py < 0 || this.py > 1) { this.py = clamp(this.py, 0, 1); this.a = -this.a + randn() * .3; }
  }
  readout() { return [['Average work per cycle', this.n > 500 ? `${num(this.sum / this.n, 3)} kT` : '–'], ['Cycles', this.n.toLocaleString('en')]]; }
  drag(px, py, w) { this.set({ x: Math.round(clamp((px / w - .06) / .88, .5, .99) * 100) / 100 }); }
  draw(c, w, h) {
    const small = h < 380, f = small ? 13 : 17, top = headroom(h) + (small ? 4 : 40), x0 = w * .06, ww = w * .88, eye = small ? 0 : h * .2, hh = small ? h - top - 26 : (h - top) * .5, y0 = top + eye, lw = small ? 5 : 8;
    // One illustrative cycle, slowed down: look, then let the barrier drift from 1/2 to x.
    const u = this.t % 4 / 4, go = clamp((u - .25) / .5, 0, 1), s = u > .92 ? .5 : lerp(.5, this.p.x, go * go * (3 - 2 * go)), look = u < .25, bx = x0 + ww * s;
    c.fillStyle = PALE; c.fillRect(x0, y0, bx - x0, hh); c.strokeStyle = INK; c.lineWidth = lw; c.lineJoin = 'round'; c.strokeRect(x0, y0, ww, hh); c.fillStyle = INK; c.fillRect(bx - lw * .7, y0, lw * 1.4, hh);
    c.save(); c.setLineDash([3, 8]); c.lineWidth = 2; c.globalAlpha = .6; for (const q of [.5, this.p.x]) { c.beginPath(); c.moveTo(x0 + ww * q, y0 + hh); c.lineTo(x0 + ww * q, y0 + hh + (small ? 8 : 16)); c.stroke(); } c.restore();
    const ty = y0 + hh + (small ? 16 : 32); text(c, 'half', x0 + ww * .5 - 6, ty, { size: f, align: 'right' }); text(c, `x = ${this.p.x.toFixed(2)}`, x0 + ww * this.p.x + (this.p.x > .8 ? -8 : 8), ty, { size: f, align: this.p.x > .8 ? 'right' : 'left' }); text(c, small ? 'chosen side' : 'side the demon chose', x0, ty, { size: f, align: 'left' });
    const r = small ? 11 : 22; dot(c, lerp(x0 + r + lw, Math.max(bx - r - lw, x0 + r + lw), this.px), lerp(y0 + r + lw, y0 + hh - r - lw, this.py), r, { lx: Math.cos(this.a), ly: Math.sin(this.a) });
    if (!small) { // The demon's eye.
      const ex = w / 2, ey = top + eye * .4, a = eye * .62; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(ex, ey, a, look ? a * .5 : a * .07, 0, 0, TAU); c.fill(); c.lineWidth = lw; c.stroke();
      if (look) { c.fillStyle = INK; c.beginPath(); c.arc(ex - a * .25, ey + a * .1, a * .26, 0, TAU); c.fill(); }
    }
  }
}
