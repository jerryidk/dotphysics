import { INK, PALE, Sim, clamp, disc, dot, headroom, lerp, randn, text } from '../../../js/core/sim.js';
import { left } from './bounce.js';

export const BEAM = 1000, BINS = 110; // keV, and 10 keV per bin
/** Neutrons that bounced exactly once off an unknown nucleus, sorted by the energy they kept. */
export default class Kick extends Sim {
  static defaults = { run: false, m: 1050, secret: { A: 12 } };
  static controls = {
    run: { type: 'toggle', label: 'Beam on' },
    m: { type: 'range', label: 'Marker', min: 0, max: 1095, step: 5, fmt: v => `${v} keV` },
  };
  init() { this.t = 0; this.bins = new Array(BINS).fill(0); this.total = 0; this.fly = []; }
  changed(c) { if (c.secret) this.init(); }
  step(dt) {
    this.t += dt; if (!this.p.run) { this.fly = []; return; }
    for (let i = 0; i < 40; i++) { const cos = 2 * Math.random() - 1, E = BEAM * left(this.p.secret.A, cos) + 12 * randn(), b = Math.floor(E / 10); if (b >= 0 && b < BINS) { this.bins[b]++; this.total++; } }
    if (this.fly.length < 14 && Math.random() < dt * 14) this.fly.push({ u: 0, y: Math.random() - .5, a: Math.random() * 6.28 });
    for (const f of this.fly) f.u += dt * 1.6; this.fly = this.fly.filter(f => f.u < 2);
  }
  readout() { return [['Marker', `${this.p.m} keV`], ['Neutrons in this bin', String(this.bins[Math.min(BINS - 1, Math.floor(this.p.m / 10))])]]; }
  drag(px, py, w) { this.set({ m: Math.round(clamp((px / w - .06) / .88, 0, .9999) * 1095 / 5) * 5 }); }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, x0 = w * .06, x1 = w * .94, y1 = h - 26, y0 = top + H * .36, X = E => lerp(x0, x1, E / 1100), max = Math.max(20, ...this.bins) * 1.08, bw = (x1 - x0) / BINS, by = top + H * .16;
    const cx = w * .5, R = clamp(H * .09, 12, 34); disc(c, cx, by, R, PALE); text(c, '?', cx, by, { size: R * 1.2, weight: 700 });
    for (const f of this.fly) { const x = f.u < 1 ? cx * f.u : cx + (f.u - 1) * w * .5 * Math.cos(f.a), y = by + (f.u < 1 ? f.y * R : (f.u - 1) * w * .5 * Math.sin(f.a) + f.y * R); if (y < y0 - 8 && y > top - 8) { disc(c, x, y, 5); disc(c, x, y, 3, '#fff'); } }
    dot(c, x0 + 14, by, clamp(H * .05, 11, 20), { lx: 1, blink: this.t % 4 > 3.85 });
    c.fillStyle = PALE; c.fillRect(x0, y0, x1 - x0, y1 - y0); c.fillStyle = INK; this.bins.forEach((n, i) => { const v = (y1 - y0) * n / max; c.fillRect(x0 + i * bw, y1 - v, bw + .5, v); }); c.fillRect(x0, y1, x1 - x0, 2);
    for (const v of [0, 200, 400, 600, 800, 1000]) text(c, v === 1000 && w > 480 ? '1000 keV' : String(v), X(v), y1 + 14, { size: 13 }); text(c, 'energy after one bounce', x0 + 8, y0 + 13, { size: 13, align: 'left' });
    c.fillStyle = '#fff'; c.fillRect(X(this.p.m) - 2, y0, 4, y1 - y0); c.fillStyle = INK; c.fillRect(X(this.p.m) - .75, y0, 1.5, y1 - y0);
  }
}
