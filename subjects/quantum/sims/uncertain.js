import { Sim, INK, PALE, TAU, clamp, dot, headroom, hill, text } from '../../../js/core/sim.js';

/** Natural units, ħ = m = 1. A Gaussian packet sits exactly on the limit Δx·Δp = 1/2. */
export const speedSpread = dx => .5 / dx;
export const spreadAt = (dx, t) => Math.hypot(dx, speedSpread(dx) * t);

const GHOSTS = Array.from({ length: 15 }, (_, i) => (i - 7) / 7 * 1.9);

export default class Uncertain extends Sim {
  static defaults = { dx: 1.4 };
  static controls = {
    dx: { type: 'range', label: 'Position blur', min: .3, max: 2.4, step: .01, fmt: v => v.toFixed(2) },
    free: { type: 'action', label: 'Let the electron go' },
  };
  init() { this.t = 0; this.time = 0; this.free = false; this.moved = 0; this.lo = 9; this.hi = 0; this.freed = 0; }
  changed(c) {
    if (c.dx) { this.free = false; this.time = 0; this.lo = Math.min(this.lo, this.p.dx); this.hi = Math.max(this.hi, this.p.dx); this.moved = this.hi - this.lo; }
  }
  get busy() { return this.free; }
  begin() { this.lo = this.hi = this.p.dx; this.moved = 0; this.freed = 0; this.free = false; this.time = 0; }
  act(k) { if (k === 'free') { this.free = true; this.time = 0; } }
  step(dt) {
    this.t += dt;
    if (this.free && (this.time += dt * 1.3) > 2.6) { this.free = false; this.freed = Math.max(this.freed, spreadAt(this.p.dx, 2.6) / this.p.dx); this.time = 0; }
  }
  now() { return this.free ? spreadAt(this.p.dx, this.time) : this.p.dx; }
  metrics() { return { dx: this.p.dx, dp: speedSpread(this.p.dx), moved: this.moved, freed: this.freed }; }
  readout() { return [['Position blur', this.now().toFixed(2)], ['Speed blur', speedSpread(this.p.dx).toFixed(2)]]; }
  drag(px, py, w) { this.set({ dx: Math.round(clamp(Math.abs(px - w / 2) / (w / 11), .3, 2.4) * 100) / 100 }); }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, u = w / 11, cx = w / 2;
    const y1 = top + H * .44, y2 = Math.min(top + H * .88, h - 32), max = H * .3;
    const row = (y, sig, label) => {
      const amp = clamp(max * .8 / sig, 6, max);
      hill(c, 0, w, y, a => amp * Math.exp(-(((a - .5) * 11 / sig) ** 2) / 2), PALE, 220);
      c.fillStyle = INK; c.fillRect(0, y, w, 4);
      text(c, label, 16, y + 20, { align: 'left', size: 14 });
      const s = sig * u;
      c.strokeStyle = INK; c.lineWidth = 3; c.lineCap = 'round';
      c.beginPath(); c.moveTo(cx - s, y + 20); c.lineTo(cx + s, y + 20);
      for (const d of [-1, 1]) { c.moveTo(cx + d * s, y + 14); c.lineTo(cx + d * s, y + 26); }
      c.stroke();
      return amp;
    };
    const sig = this.now();
    row(y1, sig, w < 420 ? 'Position' : 'Where the electron might be');
    const r = clamp(H * .055, 11, 24);
    for (const g of GHOSTS) dot(c, cx + g * sig * u, y1 - r - 2, r, { alpha: .13 + .1 * Math.exp(-g * g / 2), lx: g / 2 });
    dot(c, cx, y1 - r - 2, r, { alpha: clamp(1.15 - sig * .5, 0, 1), blink: this.t % 4 > 3.85 });

    const dp = speedSpread(this.p.dx), amp2 = row(y2, dp, w < 420 ? 'Speed' : 'How fast it might be going');
    c.save(); c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round';
    for (const g of [-1.6, -.8, .8, 1.6]) {
      const L = g * dp * u, y = y2 - 14 - (Math.abs(g) < 1 ? 16 : 0);
      c.globalAlpha = Math.abs(g) < 1 ? .9 : .45;
      const a = clamp(Math.abs(L) * .4, 3, 9) * Math.sign(L);
      c.beginPath(); c.moveTo(cx, y); c.lineTo(cx + L, y); c.moveTo(cx + L - a, y - Math.abs(a)); c.lineTo(cx + L, y); c.lineTo(cx + L - a, y + Math.abs(a)); c.stroke();
    }
    c.restore();
  }
}
