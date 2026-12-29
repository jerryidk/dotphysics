import { Sim, INK, PALE, clamp, disc, dot, headroom, text } from '../../../js/core/sim.js';
import { G, num, trace } from './kit.js';

export const T = 2;
export const base = (h, u) => 4 * h * u * (1 - u);
export const bump = (n, u) => Math.sin(n * Math.PI * u);
/** S(ε) = s0 + s1 ε + s2 ε² for the path base + ε·bump, per kg, in closed form. */
export const coeffs = (h, n) => ({
  s0: 8 * h * h / (3 * T) - 2 * G * h * T / 3,
  s1: (8 * h / (T * T) - G) * T * (1 - Math.cos(n * Math.PI)) / (n * Math.PI),
  s2: (n * Math.PI) ** 2 / (4 * T),
});

/** A path, a nudge of size ε, and the action as a function of ε. */
export default class Nudge extends Sim {
  static defaults = { h: 2, eps: 0, n: 1 };
  static controls = {
    h: { type: 'range', label: 'Height h of the starting path', min: 0, max: 9, step: .1, fmt: v => `${v.toFixed(1)} m` },
    eps: { type: 'range', label: 'Size ε of the nudge', min: -2, max: 2, step: .05, fmt: v => `${num(v)} m` },
    n: { type: 'range', label: 'Humps in the nudge', min: 1, max: 3, step: 1, fmt: v => String(v) },
  };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  metrics() { const k = coeffs(this.p.h, this.p.n), e = this.p.eps, rise = k.s1 * e + k.s2 * e * e; return { ...this.p, ...k, S: k.s0 + rise, rise }; }
  readout() { const m = this.metrics(); return [['Action S, per kg', num(m.S)], ['Slope at ε = 0', num(m.s1)]]; }
  geo(w, h) { const top = headroom(h), H = h - top, tall = w < H * 1.15; return tall ? { a: [w * .08, top, w * .84, H * .46], b: [w * .08, top + H * .52, w * .84, H * .44] } : { a: [w * .04, top, w * .44, H * .95], b: [w * .53, top, w * .43, H * .95] }; }
  drag(px, py, w, h) { const { b } = this.geo(w, h); this.set({ eps: Math.round(clamp((px - b[0]) / b[2] * 4 - 2, -2, 2) * 20) / 20 }); }
  draw(c, w, h) {
    const { a, b } = this.geo(w, h), m = this.metrics(), { h: H0, eps, n } = this.p;
    const gx = u => a[0] + u * a[2], gy = v => a[1] + a[3] * .88 - v / 12 * a[3] * .86, us = Array.from({ length: 61 }, (_, i) => i / 60);
    c.fillStyle = PALE; c.beginPath(); us.forEach(u => c.lineTo(gx(u), gy(base(H0, u) + eps * bump(n, u)))); [...us].reverse().forEach(u => c.lineTo(gx(u), gy(base(H0, u)))); c.fill();
    trace(c, us.map(u => [gx(u), gy(base(H0, u))]), { width: 3, dash: [2, 8] });
    trace(c, us.map(u => [gx(u), gy(base(H0, u) + eps * bump(n, u))]), { width: 6 });
    c.fillStyle = INK; c.fillRect(a[0], gy(0), a[2], 3); text(c, 'time', gx(.5), gy(0) + 13, { size: 13 }); text(c, 'height', gx(0), a[1] + 8, { size: 13, align: 'left' });
    // S against ε, always centred on S(0), so only the shape matters.
    const bx = e => b[0] + (e + 2) / 4 * b[2], by = r => b[1] + b[3] * .56 - r / 24 * b[3] * .5;
    c.save(); c.beginPath(); c.rect(b[0], b[1], b[2], b[3] * .9); c.clip(); c.fillStyle = PALE; c.fillRect(b[0], b[1], b[2], b[3] * .9);
    const es = Array.from({ length: 81 }, (_, i) => -2 + i / 20); trace(c, es.map(e => [bx(e), by(m.s1 * e + m.s2 * e * e)]), { width: 5 });
    trace(c, [[bx(-1.1), by(-1.1 * m.s1)], [bx(1.1), by(1.1 * m.s1)]], { width: 4, color: '#fff' }); disc(c, bx(0), by(0), 5, '#fff'); c.restore();
    c.fillStyle = INK; c.fillRect(b[0], b[1] + b[3] * .9, b[2], 2); text(c, 'nudge ε', b[0] + b[2] / 2, Math.min(h - 8, b[1] + b[3] * .9 + 13), { size: 13 }); text(c, 'action S', b[0] + b[2] / 2, b[1] + 11, { size: 13 });
    const r = clamp(b[3] * .07, 9, 18); dot(c, bx(eps), by(m.rise) - r, r, { ly: 1, blink: this.t % 4 > 3.85 });
  }
}
