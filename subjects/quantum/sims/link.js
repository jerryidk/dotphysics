import { Sim, INK, PALE, binomial, dialAngle, dot, due, filter, headroom, lerp, text } from '../../../js/core/sim.js';

/** Correlation of a Werner state after one photon is turned by theta (degrees). */
export const corr = (a, b, { v, theta }) => v * Math.cos(2 * (a - b - theta) * Math.PI / 180);

/** A source of entangled pairs with hidden noise and a hidden twist in one fibre. */
export default class Link extends Sim {
  static defaults = { a: 0, b: 0, run: false, secret: { v: .85, theta: 20 } };
  static controls = {
    run: { type: 'toggle', label: 'Send pairs' },
    a: { type: 'range', label: 'Left filter, a', min: -90, max: 90, step: .5, fmt: v => `${v}°` },
    b: { type: 'range', label: 'Right filter, b', min: -90, max: 90, step: .5, fmt: v => `${v}°` },
  };
  init() { this.same = this.n = 0; this.t = 0; }
  changed(c) { if (c.a || c.b || c.secret) { this.same = this.n = 0; } }
  step(dt) { this.t += dt; if (!this.p.run) return; const k = due(this, 3000, dt); this.n += k; this.same += binomial(k, (1 + corr(this.p.a, this.p.b, this.p.secret)) / 2); }
  get E() { return this.n ? 2 * this.same / this.n - 1 : 0; }
  readout() { return [['Correlation E', this.n ? this.E.toFixed(3) : '–'], ['Pairs', this.n.toLocaleString('en')]]; }
  geo(w, h) { const top = headroom(h), H = h - top, r = Math.min(w * .14, H * .24); return { top, H, r, y: top + H * .36, ax: w * .22, bx: w * .78 }; }
  drag(px, py, w, h, start) { const g = this.geo(w, h); if (start) this.grab = px < w / 2 ? 'a' : 'b'; this.set({ [this.grab]: Math.round(dialAngle(px, py, this.grab === 'a' ? g.ax : g.bx, g.y, -90, 90)) }); }
  draw(c, w, h) {
    const { top, H, r, y, ax, bx } = this.geo(w, h), cx = w / 2;
    c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(ax, y); c.lineTo(cx, y); for (let i = 0; i <= 60; i++) c.lineTo(lerp(cx, bx, i / 60), y + Math.sin(i / 60 * Math.PI * 6) * 9 * Math.sin(i / 60 * Math.PI)); c.stroke();
    filter(c, ax, y, r, this.p.a); filter(c, bx, y, r, this.p.b);
    const u = this.p.run ? (this.t * 1.5) % 1 : 0, q = Math.min(18, r * .3);
    dot(c, lerp(cx - q, ax, u), y, q, { lx: -1 }); dot(c, lerp(cx + q, bx, u), y, q, { lx: 1 });
    text(c, `a = ${this.p.a}°`, ax, y + r + 26, { size: 16 }); text(c, `b = ${this.p.b}°`, bx, y + r + 26, { size: 16 });
    const by = top + H * .82, bw = w * .88, x0 = w * .06; c.fillStyle = PALE; c.fillRect(x0, by, bw, 26); c.fillStyle = INK;
    const m = x0 + bw / 2, e = this.E * bw / 2; c.fillRect(Math.min(m, m + e), by, Math.abs(e), 26); c.fillRect(m - 1.5, by - 7, 3, 40);
    for (const [v, s] of [[-1, '−1'], [0, '0'], [1, '+1']]) text(c, s, m + v * (bw / 2 - 10), by - 18, { size: 14 });
  }
}
