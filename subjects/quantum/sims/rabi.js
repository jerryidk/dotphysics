import { Sim, INK, PALE, binomial, clamp, disc, dot, headroom, text } from '../../../js/core/sim.js';

export const PLANCK = 4.135668; // µeV ns
/** Chance to be found on the right at time t (ns), starting on the left. Energies in µeV. */
export function right(t, { delta, eps }) { const W = Math.hypot(delta, eps); return delta ** 2 / W ** 2 * Math.sin(Math.PI * W * t / PLANCK) ** 2; }
const MAX = 5, STEP = .05;

/** A double well read out by repeated single measurements. */
export default class Rabi extends Sim {
  static defaults = { t: 1, sweep: false, secret: { delta: 3, eps: 2 } };
  static controls = {
    shoot: { type: 'action', label: 'Repeat 200 times at this time' },
    sweep: { type: 'toggle', label: 'Sweep all times' },
    t: { type: 'range', label: 'Time before you look', min: 0, max: MAX, step: STEP, fmt: v => `${v.toFixed(2)} ns` },
  };
  init() { this.data = Array.from({ length: MAX / STEP + 1 }, () => [0, 0]); this.clock = 0; this.i = 0; }
  changed(c) { if (c.secret) this.init(); }
  at() { return Math.round(this.p.t / STEP); }
  look(i, n) { this.data[i][0] += binomial(n, right(i * STEP, this.p.secret)); this.data[i][1] += n; }
  act(k) { if (k === 'shoot') this.look(this.at(), 200); }
  step(dt) {
    this.clock += dt; if (!this.p.sweep) return;
    this.wait = (this.wait ?? 0) + dt; if (this.wait < .03) return; this.wait = 0;
    this.look(this.i, 200); this.p.t = Math.round(this.i * STEP * 100) / 100; this.i = (this.i + 1) % this.data.length;
  }
  readout() { const [k, n] = this.data[this.at()]; return [['Time', `${this.p.t.toFixed(2)} ns`], ['Found on the right', n ? `${(100 * k / n).toFixed(1)}%` : '–']]; }
  drag(px, py, w) { this.set({ t: Math.round(clamp((px / w - .08) / .86, 0, 1) * MAX / STEP) * STEP }); }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, x0 = w * .08, ww = w * .86, y0 = top + H * .36, base = top + H * .88, hh = base - y0, X = t => x0 + ww * t / MAX, Y = p => base - hh * p;
    c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath();
    const cx = w / 2, s = Math.min(w * .13, 90), dip = H * .2; for (let i = -100; i <= 100; i++) { const u = i / 100 * 1.5; c.lineTo(cx + u * s, top + dip * (.95 - .9 * clamp((u * u - 1) ** 2, 0, 1.05)) + dip * .06); } c.stroke();
    const [k, n] = this.data[this.at()], p = n ? k / n : 0, r = Math.min(14, dip * .32), wy = top + dip * 1.01 - r - 3;
    dot(c, cx - s, wy, r, { alpha: Math.max(.15, 1 - p), lx: 1 }); dot(c, cx + s, wy, r, { alpha: Math.max(.15, p), lx: -1 });
    c.fillStyle = PALE; c.fillRect(x0, y0, ww, hh); c.fillStyle = INK; c.fillRect(x0, base, ww, 3);
    for (let v = 0; v <= MAX; v++) text(c, v === MAX ? '5 ns' : String(v), X(v), base + 18, { size: 13 });
    for (const v of [0, .5, 1]) { c.globalAlpha = .3; c.fillRect(x0, Y(v) - .5, ww, 1); c.globalAlpha = 1; text(c, String(v), x0 - 6, Y(v), { size: 13, align: 'right' }); }
    this.data.forEach(([a, b], i) => { if (b) disc(c, X(i * STEP), Y(a / b), 3.4); });
    c.globalAlpha = .6; c.fillRect(X(this.p.t) - 1, y0, 2, hh); c.globalAlpha = 1; if (n) { disc(c, X(this.p.t), Y(p), 9); disc(c, X(this.p.t), Y(p), 5, '#fff'); }
  }
}
