import { Sim, INK, PALE, clamp, disc, dot, headroom, lerp, text } from '../../../js/core/sim.js';
import { num } from './kit.js';

/** Voltage at r metres along one fixed direction: a pure multipole of order l, plus the meter's own zero. */
export const volts = (r, { l, A, zero }) => A * (.1 / r) ** (l + 1) + zero;
const R0 = .1, R1 = .5;

export default class Meter extends Sim {
  static defaults = { r: .3, secret: { l: 1, A: 5, zero: .4 } };
  static controls = { r: { type: 'range', label: 'Distance of the probe', min: R0, max: R1, step: .005, fmt: v => `${(v * 100).toFixed(1)} cm` } };
  init() { this.t = 0; this.seen = {}; }
  changed(c) { if (c.secret) this.seen = {}; this.seen[this.p.r.toFixed(3)] = volts(this.p.r, this.p.secret); }
  step(dt) { this.t += dt; }
  readout() { return [['Distance', `${(this.p.r * 100).toFixed(1)} cm`], ['Meter', `${num(volts(this.p.r, this.p.secret), 4)} V`]]; }
  geo(w, h) { const top = headroom(h), H = h - top; return { x0: w * .2, x1: w * .92, y: top + H * .3, base: top + H * .9, hh: H * .42 }; }
  drag(px, py, w, h) { const g = this.geo(w, h); this.set({ r: Math.round(clamp(lerp(R0, R1, (px - g.x0) / (g.x1 - g.x0)), R0, R1) * 200) / 200 }); }
  draw(c, w, h) {
    const g = this.geo(w, h), X = r => lerp(g.x0, g.x1, (r - R0) / (R1 - R0)), s = clamp((g.base - g.y) * .16, 14, 40);
    c.fillStyle = INK; c.beginPath(); c.roundRect(w * .03, g.y - s, 2 * s, 2 * s, 6); c.fill(); text(c, '?', w * .03 + s, g.y + 1, { size: s * 1.1, fill: '#fff' });
    c.fillRect(w * .03 + 2 * s, g.y - 1.5, w - 2 * s, 3); for (let r = 10; r <= 50; r += 5) { c.fillRect(X(r / 100) - 1, g.y - 6, 2, 12); if (r % 10 === 0) text(c, r === 50 ? '50 cm' : String(r), X(r / 100), g.y + 20, { size: 13 }); }
    dot(c, X(this.p.r), g.y - clamp(s * .6, 10, 20), clamp(s * .55, 10, 20), { lx: -1, blink: this.t % 4 > 3.85 });
    // Readings so far, on a scale that fits the largest.
    const all = Object.entries(this.seen), top = Math.max(.5, ...all.map(a => a[1])), lo = Math.min(0, ...all.map(a => a[1])), Y = v => g.base - g.hh * .92 * (v - lo) / (top - lo);
    c.fillStyle = PALE; c.fillRect(g.x0 - 12, g.base - g.hh, g.x1 - g.x0 + 24, g.hh); c.fillStyle = INK; c.fillRect(g.x0 - 12, Y(0) - 1, g.x1 - g.x0 + 24, 2); text(c, '0 V', g.x0 - 18, Y(0), { size: 13, align: 'right' });
    for (const [r, v] of all) disc(c, X(+r), Y(v), 3.4); disc(c, X(this.p.r), Y(volts(this.p.r, this.p.secret)), 8); disc(c, X(this.p.r), Y(volts(this.p.r, this.p.secret)), 4.5, '#fff');
  }
}
