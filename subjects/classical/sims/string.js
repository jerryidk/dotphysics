import { Sim, INK, PALE, TAU, clamp, disc, dot, headroom, text } from '../../../js/core/sim.js';
import { arrow, trace } from './kit.js';

export const SPIN = 1.2; // ℓ/m: r² dφ/dt, in units with r = 1 at the rim
export const rate = r => SPIN / (r * r);

/** A puck on a table. Its string runs through a hole, and you hold the other end. */
export default class Str extends Sim {
  static defaults = { r: 1 };
  static controls = { r: { type: 'range', label: 'Length of string on the table, r', min: .3, max: 1, step: .01, fmt: v => v.toFixed(2) } };
  init() { this.phi = 0; this.r = this.p.r; this.t = 0; this.past = []; }
  step(dt) {
    this.t += dt;
    for (let i = 0; i < 4; i++) { this.r += (this.p.r - this.r) * Math.min(1, dt); this.phi += rate(this.r) * dt / 4; }
    this.past.push([this.t, this.r, this.phi]); while (this.t - this.past[0][0] > .4) this.past.shift();
  }
  metrics() { return { r: this.r, set: this.p.r, w: rate(this.r), times: 1 / this.r ** 2, l: this.r ** 2 * rate(this.r) }; }
  readout() { const m = this.metrics(); return [['Turning rate', `${m.w.toFixed(1)} rad/s`], ['Compared with r = 1', `${m.times.toFixed(1)}×`]]; }
  geo(w, h) { const top = headroom(h), H = h - top; return { x: w / 2, y: top + H * .49, u: Math.min(H * .43, w * .4), H }; }
  drag(px, py, w, h) { const g = this.geo(w, h); this.set({ r: Math.round(clamp(Math.hypot(px - g.x, py - g.y) / g.u, .3, 1) * 100) / 100 }); }
  draw(c, w, h) {
    const { x, y, u, H } = this.geo(w, h), at = (r, f) => [x + Math.cos(f) * r * u, y - Math.sin(f) * r * u];
    disc(c, x, y, u * 1.12, PALE);
    c.strokeStyle = INK; c.lineWidth = 2; c.globalAlpha = .4; c.setLineDash([3, 8]); c.beginPath(); c.arc(x, y, u, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    // The area swept in the last 0.4 s. It is the same for every r.
    if (this.past.length > 1) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x, y); for (const [, r, f] of this.past) c.lineTo(...at(r, f)); c.fill(); }
    const [px, py] = at(this.r, this.phi), q = clamp(u * .11, 10, 22);
    trace(c, [[x, y], [px, py]], { width: 3 }); disc(c, x, y, clamp(u * .05, 5, 10));
    text(c, 'r', x + Math.cos(this.phi) * this.r * u * .5 + Math.sin(this.phi) * 11, y - Math.sin(this.phi) * this.r * u * .5 + Math.cos(this.phi) * 11, { size: 15 });
    const v = this.r * rate(this.r) * u * .16, d = [-Math.sin(this.phi), -Math.cos(this.phi)]; arrow(c, px + d[0] * q, py + d[1] * q, px + d[0] * (q + v), py + d[1] * (q + v), 5);
    dot(c, px, py, q, { lx: d[0], ly: d[1], blink: this.t % 4 > 3.85 });
    if (H > 220) text(c, 'white: area swept in the last 0.4 s', x, h - 14, { size: 13 });
  }
}
