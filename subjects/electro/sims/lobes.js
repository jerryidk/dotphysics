import { Sim, INK, clamp, disc, dot, headroom, rad, text } from '../../../js/core/sim.js';
import { arrow, num } from './kit.js';

/** Power per solid angle of a charge accelerated along its motion, in units of q²a²/16π²ε₀c³. */
export const lobe = (th, b = 0) => Math.sin(th) ** 2 / (1 - b * Math.cos(th)) ** 5;
/** The brightest direction. */
export const brightest = b => (b < 1e-6 ? Math.PI / 2 : Math.acos((Math.sqrt(1 + 15 * b * b) - 1) / (3 * b)));

export default class Lobes extends Sim {
  static defaults = { th: 90, b: 0 };
  static controls = {
    th: { type: 'range', label: 'Direction θ of the ray', min: 0, max: 180, step: 1, fmt: v => `${v}°` },
    b: { type: 'range', label: 'Speed of the charge', min: 0, max: .9, step: .01, fmt: v => `${v.toFixed(2)} c` },
  };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  metrics() { const { th, b } = this.p, top = brightest(b); return { th, b, share: lobe(rad(th), b) / lobe(top, b), best: top * 180 / Math.PI }; }
  readout() { const m = this.metrics(); return [['Power, brightest = 1', num(m.share)], ['Brightest direction', `${m.best.toFixed(0)}°`]]; }
  geo(w, h) { const top = headroom(h), H = h - top, b = this.p.b; return { u: Math.min(w * .43, H * .47), x: w * (.5 - .2 * b), y: top + H * .5 }; }
  drag(px, py, w, h) { if (!this.enabled?.includes('th')) return; const { x, y } = this.geo(w, h); this.set({ th: Math.round(Math.atan2(Math.abs(y - py), px - x) * 180 / Math.PI) }); }
  draw(c, w, h) {
    const { u, x, y } = this.geo(w, h), { th, b } = this.p, m = this.metrics(), max = lobe(brightest(b), b), a = rad(th);
    c.strokeStyle = INK; c.lineWidth = 3; c.globalAlpha = .35; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); c.globalAlpha = 1;
    c.fillStyle = INK; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x, y); for (let i = 0; i <= 120; i++) { const q = Math.PI * i / 120, r = u * lobe(q, b) / max; c.lineTo(x + r * Math.cos(q), y + s * r * Math.sin(q)); } c.closePath(); c.fill(); }
    const r = u * m.share, ex = x + u * Math.cos(a), ey = y - u * Math.sin(a); c.lineWidth = 3; c.setLineDash([2, 7]); c.strokeStyle = INK; c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke(); c.setLineDash([]);
    c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + r * Math.cos(a), y - r * Math.sin(a)); c.stroke(); disc(c, x + r * Math.cos(a), y - r * Math.sin(a), 9); disc(c, x + r * Math.cos(a), y - r * Math.sin(a), 6, '#fff');
    const R = clamp(u * .1, 11, 24); arrow(c, x + R, y, x + R + u * .34, y, 7, '#fff'); disc(c, x, y, R + 3, '#fff'); dot(c, x, y, R, { lx: 1, blink: this.t % 4 > 3.85 }); text(c, 'acceleration', w - 12, y + 16, { size: 13, align: 'right' });
  }
}
