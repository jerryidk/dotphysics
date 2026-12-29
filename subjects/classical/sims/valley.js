import { Sim, INK, clamp, dot, headroom, randn, text } from '../../../js/core/sim.js';
import { num, trace } from './kit.js';

/** Effective potential of the bead, in units of mgR. lam = ω²R/g. */
export const veff = (th, lam) => -Math.cos(th) - lam / 2 * Math.sin(th) ** 2;
export const dveff = (th, lam) => Math.sin(th) - lam * Math.sin(th) * Math.cos(th);
export const d2veff = (th, lam) => Math.cos(th) - lam * Math.cos(2 * th);

/** A ball rolls in the effective potential of the spinning hoop. */
export default class Valley extends Sim {
  static defaults = { lam: 0 };
  static controls = {
    lam: { type: 'range', label: 'Spin, as ω²R/g', min: 0, max: 3, step: .01, fmt: v => v.toFixed(2) },
    nudge: { type: 'action', label: 'Push the ball' },
  };
  init() { this.t = 0; this.a = .5; this.v = 0; }
  act() { this.v += (Math.random() < .5 ? -1 : 1) * 1.6; }
  step(dt) {
    this.t += dt; this.v += randn() * .02;
    for (let i = 0; i < 8; i++) { const h = dt * 3 / 8; this.v += h * (-dveff(this.a, this.p.lam) - .5 * this.v); this.a += h * this.v; }
    if (Math.abs(this.a) > Math.PI) this.a -= Math.sign(this.a) * 2 * Math.PI;
  }
  metrics() { const l = this.p.lam; return { lam: l, curve: d2veff(0, l), low: l > 1 ? Math.acos(1 / l) * 180 / Math.PI : 0 }; }
  readout() { const m = this.metrics(); return [['Curvature at the bottom', num(m.curve)], ['Lowest at', m.low ? `±${m.low.toFixed(0)}°` : '0°']]; }
  geo(w, h) { const top = headroom(h), H = h - top; return { top, H, X: a => w * (.5 + a / Math.PI * .5), Y: v => top + H * (.45 - .25 * v) }; }
  drag(px, py, w) { this.a = clamp((px / w - .5) * 2 * Math.PI, -3, 3); this.v = 0; }
  draw(c, w, h) {
    const { top, H, X, Y } = this.geo(w, h), l = this.p.lam, n = 120, f = a => veff(a, l);
    c.fillStyle = INK; c.beginPath(); c.moveTo(0, h); for (let i = 0; i <= n; i++) { const a = (i / n * 2 - 1) * Math.PI; c.lineTo(X(a), Y(f(a))); } c.lineTo(w, h); c.fill();
    trace(c, [[X(0), top + 22], [X(0), Y(f(0))]], { width: 2, dash: [2, 8] });
    for (const d of [-120, -60, 60, 120]) { text(c, `${num(d, 0)}°`, X(d * Math.PI / 180), h - 12, { size: 13, fill: '#fff' }); } text(c, 'bottom', X(0), h - 12, { size: 13, fill: '#fff' });
    text(c, 'height: effective potential', X(0), top + 9, { size: 13 });
    const a = this.a, r = clamp(H * .07, 10, 24), s = -dveff(a, l) * H * .25 * Math.PI * 2 / w, k = Math.hypot(1, s);
    // Dot touches the slope, so its centre sits along the normal.
    dot(c, X(a) - s * r / k * -1, Y(f(a)) - r / k, r, { fill: '#fff', eye: INK, lx: clamp(this.v, -1, 1), blink: this.t % 4 > 3.85 });
  }
}
