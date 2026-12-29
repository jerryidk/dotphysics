import { Sim, INK, PALE, clamp, disc, headroom, text } from '../../../js/core/sim.js';
import { headOn } from './gold.js';
import { sci } from './data.js';

/** Impact parameter in fm that gives a deflection of th degrees. */
export const impact = (th, E) => headOn(E) / 2 / Math.tan(th * Math.PI / 360);
/** Rutherford's differential cross-section in barn per steradian (1 b = 100 fm²). */
export const ruther = (th, E) => (headOn(E) / 4) ** 2 / Math.sin(th * Math.PI / 360) ** 4 / 100;

/** The target seen by the beam (left) and the cross-section it gives (right). */
export default class Aim extends Sim {
  static defaults = { theta: 60, E: 5 };
  static controls = {
    theta: { type: 'range', label: 'Deflection θ', min: 20, max: 175, step: 1, fmt: v => `${v}°` },
    E: { type: 'range', label: 'Energy', min: 3, max: 9, step: .1, fmt: v => `${v.toFixed(1)} MeV` },
  };
  metrics() { const { theta, E } = this.p, d = headOn(E), b = impact(theta, E); return { theta, E, d, b, ds: ruther(theta, E), ratio: 1 / Math.sin(theta * Math.PI / 360) ** 4 }; }
  readout() { const m = this.metrics(); return [['Aim b', `${m.b.toFixed(1)} fm`], ['dσ/dΩ', `${sci(m.ds)} b/sr`]]; }
  geo(w, h) { const top = headroom(h), H = h - top, y0 = top + H * .08, y1 = Math.min(top + H * .82, h - 28); return { top, H, cx: w * .25, cy: (y0 + y1) / 2, R: Math.min(w * .22, (y1 - y0) / 2 - 2), x0: w * .56, x1: w * .95, y0, y1 }; }
  drag(px, py, w, h) {
    const g = this.geo(w, h);
    if (px > w / 2) this.set({ theta: Math.round(clamp((px - g.x0) / (g.x1 - g.x0) * 180, 20, 175)) });
    else this.set({ theta: Math.round(clamp(2 * Math.atan(headOn(this.p.E) / 2 / Math.max(.5, Math.hypot(px - g.cx, py - g.cy) / g.R * 130)) * 180 / Math.PI, 20, 175)) });
  }
  draw(c, w, h) {
    const { cx, cy, R, x0, x1, y0, y1 } = this.geo(w, h), { theta, E } = this.p, s = R / 130, lo = Math.max(20, theta - 5), hi = Math.min(180, theta + 5);
    c.save(); c.beginPath(); c.arc(cx, cy, R * 1.04, 0, 7); c.fillStyle = PALE; c.fill(); c.clip();
    disc(c, cx, cy, impact(lo, E) * s); disc(c, cx, cy, impact(hi, E) * s, '#fff'); disc(c, cx, cy, Math.max(2.5, 7 * s)); c.restore();
    text(c, `aims for θ = ${theta}° ± 5°`, cx, y1 + 18, { size: 13 });
    const X = a => x0 + (x1 - x0) * a / 180, Y = v => y1 - (y1 - y0) * clamp((Math.log10(v) + .8) / 4.8, 0, 1);
    c.fillStyle = PALE; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    c.fillStyle = INK; c.beginPath(); c.moveTo(X(lo), y1); for (let i = 0; i <= 20; i++) { const a = lo + (hi - lo) * i / 20; c.lineTo(X(a), Y(ruther(a, E))); } c.lineTo(X(hi), y1); c.fill();
    c.strokeStyle = INK; c.lineWidth = 5; c.lineJoin = 'round'; c.beginPath(); for (let a = 12; a <= 180; a += 2) c.lineTo(X(a), Y(ruther(a, E))); c.stroke();
    c.fillRect(x0, y1, x1 - x0, 3); for (const a of [0, 90, 180]) text(c, a ? `${a}°` : 'θ = 0°', X(a), y1 + 18, { size: 13 });
    text(c, 'dσ/dΩ, log scale', x1 - 8, y0 + 14, { size: 13, align: 'right' });
  }
}
