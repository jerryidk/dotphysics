import { Sim, INK, PALE, clamp, disc, dot, headroom, lerp, text } from '../../../js/core/sim.js';
import { HBAR, KB, ME, QE, snap, wobble } from './constants.js';

/*
 * Quantum oscillations from an ellipsoid of electrons, half-axes kp, kp, kz (per nm). The field is tilted by
 * `tilt` from the long axis. First harmonic only, with the thermal and collision damping factors.
 */
export const LO = 5, HI = 14;
/** Area of the largest slice at right angles to the field, per nm². */
export const slice = (tilt, { kp, kz }) => { const a = tilt * Math.PI / 180; return Math.PI * kp * kp * kz / Math.hypot(kp * Math.sin(a), kz * Math.cos(a)); };
/** Onsager: frequency in tesla. */
export const frequency = A => HBAR * A * 1e18 / (2 * Math.PI * QE);
export const thermal = (T, B, m) => { const x = 2 * Math.PI ** 2 * KB * T * m * ME / (HBAR * QE * B); return x < 1e-6 ? 1 : x / Math.sinh(x); };
export function signal(B, T, tilt, s) { const A = slice(tilt, s), m = s.m * A / slice(0, s); return 100 * thermal(T, B, m) * Math.exp(-14 / B) * Math.cos(2 * Math.PI * frequency(A) / B + .8); }

export default class Oscillate extends Sim {
  static defaults = { B: 10, T: 2, tilt: 0, secret: { kp: .65, kz: 1.3, m: .2 } };
  static controls = {
    B: { type: 'range', label: 'Magnetic field', min: LO, max: HI, step: .01, fmt: v => `${v.toFixed(2)} T` },
    T: { type: 'range', label: 'Temperature', min: 2, max: 20, step: 1, fmt: v => `${v} K` },
    tilt: { type: 'range', label: 'Tilt of the crystal', min: 0, max: 55, step: 5, fmt: v => `${v}°` },
  };
  init() { this.t = 0; this.line = null; }
  changed(c) { if (c.T || c.tilt || c.secret) this.line = null; }
  step(dt) { this.t += dt; }
  value(B) { const { T, tilt, secret } = this.p; return signal(B, T, tilt, secret) + .15 * wobble(B, T, tilt); }
  readout() { const v = this.value(this.p.B); return [['Field', `${this.p.B.toFixed(2)} T`], ['Signal', `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(1)}`]]; }
  drag(px, py, w) { this.set({ B: snap(clamp(LO + (px / w - .04) / .92 * (HI - LO), LO, HI), .01) }); }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, X = b => w * (.04 + .92 * (b - LO) / (HI - LO)), y0 = top + H * .3, y1 = top + H * .88, mid = (y0 + y1) / 2, Y = v => mid - (y1 - y0) / 2 * v / 38;
    // The magnet stays, the crystal tilts between its poles.
    const cy = top + H * .13, s = clamp(H * .085, 11, 48), cx = w / 2, pole = s * 1.7; c.fillStyle = INK; for (const d of [-1, 1]) { c.beginPath(); c.roundRect(d < 0 ? cx - pole - w * .2 : cx + pole, cy - s, w * .2, 2 * s, 6); c.fill(); }
    text(c, 'N', cx - pole - w * .1, cy + 1, { fill: '#fff', size: 15 }); text(c, 'S', cx + pole + w * .1, cy + 1, { fill: '#fff', size: 15 });
    c.save(); c.translate(cx, cy); c.rotate(-this.p.tilt * Math.PI / 180); c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 3.5; c.beginPath(); c.rect(-s * 1.05, -s * .5, s * 2.1, s); c.fill(); c.stroke(); dot(c, 0, 0, s * .4, { blink: this.t % 4 > 3.85 }); c.restore();
    c.fillStyle = PALE; c.fillRect(X(LO), y0, X(HI) - X(LO), y1 - y0); c.fillStyle = INK; c.fillRect(X(LO), mid - 1, X(HI) - X(LO), 2);
    this.line ??= Array.from({ length: 1801 }, (_, i) => { const b = LO + i / 200; return [b, signal(b, this.p.T, this.p.tilt, this.p.secret)]; });
    c.strokeStyle = INK; c.lineWidth = clamp(H * .006, 2, 4); c.lineJoin = 'round'; c.beginPath(); for (const [b, v] of this.line) c.lineTo(X(b), Y(v)); c.stroke();
    for (let b = 6; b <= 14; b += 2) text(c, b === 14 ? '14 T' : String(b), Math.min(X(b), w - 18), y1 + 13, { size: 13 });
    const x = X(this.p.B), v = Y(this.value(this.p.B)), r = clamp(H * .016, 5, 10); c.fillStyle = INK; c.globalAlpha = .5; c.fillRect(x - 1, y0, 2, y1 - y0); c.globalAlpha = 1; disc(c, x, v, r + 2); disc(c, x, v, r - 1, '#fff');
  }
}
