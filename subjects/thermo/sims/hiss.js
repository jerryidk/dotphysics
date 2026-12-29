import { Sim, INK, PALE, clamp, headroom, randn, text } from '../../../js/core/sim.js';

export const K = 1.380649e-23;
/** Mean square voltage, in µV², of a warm resistor (kΩ) and an amplifier (nV/√Hz) seen through a band (kHz). */
export const square = (R, B, { T, en }) => (4 * K * T * R * 1e3 + (en * 1e-9) ** 2) * B * 1e3 * 1e12;
const PER = 20000; // samples per second

/** A resistor makes a voltage out of nothing but its heat. The amplifier adds a hiss of its own. */
export default class Hiss extends Sim {
  static defaults = { R: 10, B: 20, secret: { T: 180, en: 7 } };
  static controls = {
    R: { type: 'range', label: 'Resistor', min: 1, max: 20, step: 1, fmt: v => `${v} kΩ` },
    B: { type: 'range', label: 'Bandwidth', min: 5, max: 50, step: 5, fmt: v => `${v} kHz` },
  };
  init() { this.n = 0; this.sum = 0; this.trace = Array.from({ length: 240 }, randn); this.acc = 0; }
  changed(c) { if (c.R || c.B || c.secret) { this.n = 0; this.sum = 0; } }
  step(dt) {
    const k = Math.max(1, Math.round(dt * PER)); this.n += k; this.sum += k * square(this.p.R, this.p.B, this.p.secret) * (1 + Math.sqrt(2 / k) * randn());
    this.acc += dt * 60; while (this.acc > 1) { this.acc--; this.trace.push(randn()); this.trace.shift(); }
  }
  rms() { return this.n ? Math.sqrt(this.sum / this.n) : 0; }
  readout() { return [['Root mean square voltage', this.n ? `${this.rms().toFixed(3)} µV` : '–'], ['Samples', this.n.toLocaleString('en')]]; }
  draw(c, w, h) {
    const small = h < 380, top = headroom(h) + 4, H = h - top - (small ? 8 : 26), f = small ? 13 : 16, x0 = w * .3, ww = w * .65, cy = top + H / 2, u = H / 2 / 14, s = Math.sqrt(square(this.p.R, this.p.B, this.p.secret));
    c.fillStyle = PALE; c.fillRect(x0, top, ww, H); c.globalAlpha = .3; c.fillStyle = INK; for (const v of [-10, -5, 0, 5, 10]) c.fillRect(x0, cy - v * u - .5, ww, v ? 1 : 2); c.globalAlpha = 1;
    // The wider the band, the faster the wiggle.
    const n = Math.round(50 + 190 * this.p.B / 50), t = this.trace.slice(-n); c.strokeStyle = INK; c.lineWidth = small ? 2 : 3; c.lineJoin = 'round'; c.beginPath(); t.forEach((v, i) => c.lineTo(x0 + ww * i / (n - 1), cy - clamp(v * s, -13.6, 13.6) * u)); c.stroke();
    text(c, '+10 µV', x0 + 6, cy - 10 * u - f * .7, { size: f, align: 'left' }); text(c, '−10 µV', x0 + 6, cy + 10 * u + f * .7, { size: f, align: 'left' });
    // The resistor: longer zigzag for more resistance.
    const x = w * .16, z = small ? 9 : 22, a = H * (.12 + .3 * this.p.R / 20), k = 3 + Math.round(this.p.R / 2.5), lw = small ? 4 : 8;
    c.lineWidth = lw; c.beginPath(); c.moveTo(x0, top + lw / 2); c.lineTo(x, top + lw / 2); c.lineTo(x, cy - a); for (let i = 0; i < 2 * k; i++) c.lineTo(x + (i % 2 ? -z : z), cy - a + 2 * a * (i + .5) / (2 * k)); c.lineTo(x, cy + a); c.lineTo(x, top + H - lw / 2); c.lineTo(x0, top + H - lw / 2); c.stroke();
    text(c, `${this.p.R} kΩ`, x - z - (small ? 4 : 10), cy, { size: f, align: 'right' });
  }
}
