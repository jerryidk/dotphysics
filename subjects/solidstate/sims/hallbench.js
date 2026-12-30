import { Sim, INK, PALE, clamp, disc, dot, headroom, lerp, text } from '../../../js/core/sim.js';
import { QE, wobble } from './constants.js';

/** Volts between lower and upper contact: Hall signal plus the drop between contacts that don't face each other exactly. */
export const CURRENT = .01, THICK = 5e-4;
export const read = (B, { n, sign, slip }) => CURRENT * B / (n * sign * QE * THICK) + slip * (1 + .04 * B * B);

/** A real Hall bar. The two side contacts are never quite opposite each other. */
export default class HallBench extends Sim {
  static defaults = { B: 0, secret: { n: 5e21, sign: 1, slip: .004 } };
  static controls = { B: { type: 'range', label: 'Magnetic field, + is towards you', min: -1.5, max: 1.5, step: .1, fmt: v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)} T` } };
  init() { this.t = 0; this.seen = {}; }
  changed(c) { if (c.secret) this.seen = {}; if (c.B !== undefined) this.p.B = Math.round(this.p.B * 10) / 10; this.seen[this.p.B] = this.volts(); }
  step(dt) { this.t += dt; }
  volts() { return read(this.p.B, this.p.secret) * 1000 + .02 * wobble(this.p.B, this.p.secret.n / 1e21); }
  readout() { const v = this.volts(); return [['Field', `${this.p.B < 0 ? '−' : ''}${Math.abs(this.p.B).toFixed(1)} T`], ['Lower minus upper', `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(2)} mV`]]; }
  drag(px, py, w) { this.set({ B: Math.round(clamp((px - w * .12) / (w * .76), 0, 1) * 30 - 15) / 10 }); }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, y0 = top + H * .1, hh = H * .3, y1 = y0 + hh, { B } = this.p, x0 = w * .12, x1 = w * .88, a = clamp(H * .03, 5, 14);
    // The sample with its contacts. The lower contact sits a little off.
    c.fillStyle = INK; c.fillRect(w * .5 - a, y0 - a * 1.4, 2 * a, a * 2); c.fillRect(w * .5 + a * 1.1, y1 - a * .6, 2 * a, a * 2);
    c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.rect(x0, y0, x1 - x0, hh); c.fill(); c.stroke();
    const g = clamp(hh * .36, 18, 54), r = g * .28; for (let x = x0 + g * .7; x < x1 - g * .4; x += g) for (let y = y0 + g * .7; y < y1 - g * .3; y += g) { const s = Math.abs(B) / 1.5; if (!s) continue; c.lineWidth = 2; c.globalAlpha = .55; c.beginPath(); c.arc(x, y, r * (.45 + .55 * s), 0, Math.PI * 2); c.stroke(); if (B > 0) disc(c, x, y, r * .3); else { const k = r * (.45 + .55 * s) * .7; c.beginPath(); c.moveTo(x - k, y - k); c.lineTo(x + k, y + k); c.moveTo(x + k, y - k); c.lineTo(x - k, y + k); c.stroke(); } c.globalAlpha = 1; }
    dot(c, x0 * .5, (y0 + y1) / 2, clamp(H * .05, 10, 22), { lx: 1, blink: this.t % 4 > 3.85 }); c.fillStyle = INK; const ax = x1 + (w - x1) * .2, ay = (y0 + y1) / 2, k = clamp(w * .035, 10, 24); c.beginPath(); c.moveTo(ax + k * 1.4, ay); c.lineTo(ax, ay - k); c.lineTo(ax, ay + k); c.fill();
    text(c, 'current', w - 4, y1 + 10, { size: 13, align: 'right' }); text(c, 'upper contact', w * .5 + a + 8, y0 - 9, { size: 13, align: 'left' }); text(c, 'lower contact', w * .5 + a * 3.1 + 8, y1 + 10, { size: 13, align: 'left' });
    // Every reading so far.
    const g0 = top + H * .52, g1 = top + H * .9, mid = (g0 + g1) / 2, X = b => lerp(x0, x1, (b + 1.5) / 3), Y = v => mid - (g1 - g0) / 2 * clamp(v / 110, -1, 1);
    c.fillStyle = PALE; c.fillRect(x0, g0, x1 - x0, g1 - g0); c.fillStyle = INK; c.fillRect(x0, mid - 1, x1 - x0, 2); c.fillRect(X(0) - 1, g0, 2, g1 - g0);
    for (const b in this.seen) disc(c, X(+b), Y(this.seen[b]), clamp(H * .012, 3, 7)); disc(c, X(B), Y(this.volts()), clamp(H * .02, 5, 12)); disc(c, X(B), Y(this.volts()), clamp(H * .02, 5, 12) * .5, '#fff');
    text(c, '−1.5', X(-1.5), g1 + 12, { size: 13 }); text(c, '0', X(0), g1 + 12, { size: 13 }); text(c, '1.5 T', X(1.5), g1 + 12, { size: 13 }); text(c, '110 mV', x0 + 6, g0 + 11, { size: 13, align: 'left' });
  }
}
