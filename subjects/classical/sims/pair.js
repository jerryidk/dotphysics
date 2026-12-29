import { Sim, INK, PALE, clamp, dot, headroom, text } from '../../../js/core/sim.js';
import { G, trace } from './kit.js';

export const SLOW = Math.sqrt(G); // both together, 1 m long
export const fast = k => Math.sqrt(G + 2 * k); // against each other
/** Seconds from one pendulum having everything to the other having everything. */
export const trade = k => Math.PI / (fast(k) - SLOW);
/** Small-angle motion, both released from rest at a and b. Two normal modes added together. */
export function swing(a, b, k, t) { const p = (a + b) / 2 * Math.cos(SLOW * t), q = (a - b) / 2 * Math.cos(fast(k) * t); return [p + q, p - q]; }
export function sizes(a, b, k, t) { const p = (a + b) / 2, q = (a - b) / 2, c = 2 * p * q * Math.cos((fast(k) - SLOW) * t), s = p * p + q * q; return [Math.sqrt(Math.max(0, s + c)), Math.sqrt(Math.max(0, s - c))]; }
const SPAN = 12;

/** Two equal pendulums joined by a weak spring. */
export default class Pair extends Sim {
  static defaults = { a: 16, b: 0, k: 1.5 };
  static controls = {
    a: { type: 'range', label: 'Pull the left one to', min: -20, max: 20, step: 1, fmt: v => `${v}°` },
    b: { type: 'range', label: 'Pull the right one to', min: -20, max: 20, step: 1, fmt: v => `${v}°` },
    k: { type: 'range', label: 'Strength of the spring', min: .5, max: 4, step: .1, fmt: v => v.toFixed(1) },
    go: { type: 'action', label: 'Let go' },
  };
  init() { this.t = 0; this.held = true; this.clock = 0; this.low = 1; }
  begin(c) { this.t = 0; this.held = c.includes('go'); this.low = 1; }
  changed(c) { if (c.a || c.b || c.k) { this.t = 0; this.held = false; this.low = 1; } }
  get busy() { return !this.held && this.t < trade(this.p.k) + 1; }
  act(k) { if (k === 'go') { this.t = 0; this.held = false; this.low = 1; } }
  drag(px, py, w, h, start) {
    const g = this.geo(w, h); if (start) this.grab = px < w / 2 ? 'a' : 'b'; if (this.enabled && !this.enabled.includes(this.grab)) return;
    this.set({ [this.grab]: Math.round(clamp(Math.atan2(px - (this.grab === 'a' ? g.xa : g.xb), Math.max(1, py - g.top)) * 180 / Math.PI, -20, 20)) }); this.t = 0;
  }
  step(dt) { this.clock += dt; if (this.held) return; this.t += dt; const { a, b, k } = this.p, s = sizes(a, b, k, this.t), m = Math.max(Math.abs(a), Math.abs(b)); if (m) this.low = Math.min(this.low, s[Math.abs(a) >= Math.abs(b) ? 0 : 1] / m); }
  metrics() { return { ...this.p, t: this.t, low: this.low, trade: trade(this.p.k), size: sizes(this.p.a, this.p.b, this.p.k, this.t), held: this.held }; }
  readout() { return [['Time', `${this.t.toFixed(1)} s`], ['Full trade, left to right', `${trade(this.p.k).toFixed(1)} s`]]; }
  geo(w, h) { const top = headroom(h) + 5, H = h - top; return { top, H, len: H * .56, xa: w * .34, xb: w * .66, y0: top + H * .76, y1: top + H * .92 }; }
  draw(c, w, h) {
    const { top, H, len, xa, xb, y0, y1 } = this.geo(w, h), { a, b, k } = this.p, D = Math.PI / 180, th = this.held ? [a, b] : swing(a, b, k, this.t), at = (x, d, l = len) => [x + Math.sin(d * D) * l, top + Math.cos(d * D) * l], r = clamp(H * .075, 11, 34);
    c.fillStyle = INK; c.fillRect(xa - w * .12, top - 4, xb - xa + w * .24, 8);
    const A = at(xa, th[0]), B = at(xb, th[1]), sa = at(xa, th[0], len * .55), sb = at(xb, th[1], len * .55), n = 22, z = clamp(H * .02, 4, 9);
    trace(c, [[xa, top], A], { width: 4 }); trace(c, [[xb, top], B], { width: 4 });
    trace(c, Array.from({ length: n + 1 }, (_, i) => [sa[0] + (sb[0] - sa[0]) * i / n, sa[1] + (sb[1] - sa[1]) * i / n + (i > 1 && i < n - 1 ? (i % 2 ? z : -z) : 0)]), { width: 1.5 + k * .5 });
    const s = this.held ? [Math.abs(a), Math.abs(b)] : sizes(a, b, k, this.t);
    dot(c, ...A, r, { lx: 1, blink: s[0] < 1.5 || this.clock % 4 > 3.85 }); dot(c, ...B, r, { lx: -1, blink: s[1] < 1.5 || (this.clock + 2) % 4 > 3.85 });
    // The last twelve seconds of each.
    const x0 = w * .1, ww = w * .85, hh = H * .075, end = Math.max(this.t, SPAN);
    [y0, y1].forEach((y, i) => {
      c.fillStyle = PALE; c.fillRect(x0, y - hh, ww, hh * 2); text(c, i ? 'right' : 'left', x0 - 6, y, { size: 13, align: 'right' });
      if (!this.held) { const pts = []; for (let j = 0; j <= 360; j++) { const t = end - SPAN + SPAN * j / 360; if (t >= 0 && t <= this.t) pts.push([x0 + ww * j / 360, y - swing(a, b, k, t)[i] / 20 * hh * .92]); } trace(c, pts, { width: 2.5 }); }
    });
  }
}
