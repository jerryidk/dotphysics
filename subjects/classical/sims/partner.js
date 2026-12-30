import { Sim, INK, PALE, clamp, dot, headroom, text } from '../../../js/core/sim.js';
import { G, num, trace } from './kit.js';

export const START = 10; // degrees
/** Modes of a 1 m pendulum joined to one of length len by a coupling kap (1/s²). */
export function modes({ kap, len }) { const a = G + kap, b = G / len + kap, D = Math.hypot(a - b, 2 * kap); return { hi: Math.sqrt((a + b + D) / 2), lo: Math.sqrt((a + b - D) / 2), share: (1 + (a - b) / D) / 2 }; }
/** Angle of the first pendulum, let go from START while the other hangs still. */
export const angle = (t, s) => { const m = modes(s); return START * (m.share * Math.cos(m.hi * t) + (1 - m.share) * Math.cos(m.lo * t)); };
const MAX = 60;

export default class Partner extends Sim {
  static defaults = { t: 0, zoom: false, secret: { kap: 1.2, len: .85 } };
  static controls = {
    zoom: { type: 'toggle', label: 'Zoom in on 6 seconds' },
    t: { type: 'range', label: 'Read the record at', min: 0, max: MAX, step: .01, fmt: v => `${v.toFixed(2)} s` },
  };
  init() { this.clock = 0; }
  step(dt) { this.clock += dt; }
  readout() { return [['Time', `${this.p.t.toFixed(2)} s`], ['Angle of the left one', `${num(angle(this.p.t, this.p.secret), 2)}°`]]; }
  span() { return this.p.zoom ? [clamp(this.p.t - 3, 0, MAX - 6), 6] : [0, MAX]; }
  drag(px, py, w, h, start) { if (start) this.from = this.span(); const [a, L] = this.from ?? this.span(); this.set({ t: Math.round(clamp(a + clamp((px / w - .07) / .88, 0, 1) * L, 0, MAX) * 100) / 100 }); }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, x0 = w * .07, ww = w * .88, y0 = top + H * .7, hh = H * .19, [a, L] = this.span(), X = t => x0 + ww * (t - a) / L, s = this.p.secret, th = angle(this.p.t, s) * Math.PI / 180, len = H * .36, xa = w * .36, r = clamp(H * .05, 8, 20);
    c.fillStyle = INK; c.fillRect(w * .22, top, w * .56, 6); trace(c, [[xa, top + 4], [xa + Math.sin(th) * len, top + Math.cos(th) * len]], { width: 4 }); dot(c, xa + Math.sin(th) * len, top + Math.cos(th) * len, r, { lx: 1, blink: this.clock % 4 > 3.85 });
    // The partner hangs behind a screen.
    const y = top + H * .19, xs = xa + Math.sin(th) * len * .5; trace(c, Array.from({ length: 13 }, (_, i) => [xs + (w * .53 - xs) * i / 12, y + (i > 1 && i < 11 ? (i % 2 ? 4 : -4) : 0)]), { width: 2 });
    c.fillStyle = INK; c.fillRect(w * .53, top + 6, w * .19, H * .4); text(c, '?', w * .625, top + H * .21, { size: clamp(H * .16, 22, 60), fill: '#fff' });
    c.fillStyle = PALE; c.fillRect(x0, y0 - hh, ww, hh * 2); c.fillStyle = INK; c.globalAlpha = .4; c.fillRect(x0, y0 - .5, ww, 1); c.globalAlpha = 1;
    const n = Math.min(1400, Math.round(ww * 2)); trace(c, Array.from({ length: n + 1 }, (_, i) => [x0 + ww * i / n, y0 - angle(a + L * i / n, s) / (START * 1.05) * hh]), { width: this.p.zoom ? 3 : 1.6 });
    for (let k = 0; k <= 6; k++) { const t = a + L * k / 6; text(c, k === 6 ? `${num(t, this.p.zoom ? 1 : 0)} s` : num(t, this.p.zoom ? 1 : 0), X(t), y0 + hh + 14, { size: 13 }); }
    c.fillStyle = INK; c.fillRect(X(this.p.t) - 1, y0 - hh - 4, 2, hh * 2 + 8);
  }
}
