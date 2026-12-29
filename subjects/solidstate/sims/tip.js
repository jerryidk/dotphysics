import { Sim, INK, PALE, clamp, disc, dot, headroom, lerp, text } from '../../../js/core/sim.js';
import { HBAR, QE, wobble } from './constants.js';

/** Landau level n of a Dirac cone, in meV. v in 10⁶ m/s, D is the tip of the cone. */
export const level = (n, B, { v, D }) => D + Math.sign(n) * v * 1e6 * Math.sqrt(2 * HBAR * B * Math.abs(n) / QE) * 1000;
const WIDE = 300;
/**
 * States at energy E (meV), in arbitrary units. Every level holds 4eB/h electrons per area, so the area of a peak grows
 * with B, and at low field the peaks merge into the straight sides of the cone, whatever the field.
 */
export function signal(E, B, s) { let g = .1; const N = Math.ceil(((Math.abs(E - s.D) + 200) / (level(1, B, s) - s.D)) ** 2); for (let n = -N; n <= N; n++) { const e = level(n, B, s), w = 4 + Math.abs(e - s.D) * .02; g += .53 * B * w / ((E - e) ** 2 + w * w); } return g; }

/** A tunnelling microscope above a sheet of graphene. The current's slope counts the states at the chosen energy. */
export default class Tip extends Sim {
  static defaults = { E: 0, B: 3, secret: { v: 1, D: 90 } };
  static controls = {
    B: { type: 'range', label: 'Magnetic field', min: 2, max: 12, step: .5, fmt: v => `${v.toFixed(1)} T` },
    E: { type: 'range', label: 'Voltage between tip and sheet', min: -WIDE, max: WIDE, step: 1, fmt: v => `${v < 0 ? '−' : ''}${Math.abs(v)} mV` },
  };
  init() { this.t = 0; this.line = null; }
  changed(c) { if (c.B || c.secret) this.line = null; }
  step(dt) { this.t += dt; }
  value(E) { return signal(E, this.p.B, this.p.secret) + .012 * wobble(E, this.p.B); }
  readout() { return [['Voltage', `${this.p.E < 0 ? '−' : ''}${Math.abs(this.p.E)} mV`], ['States there', this.value(this.p.E).toFixed(2)]]; }
  drag(px, py, w) { this.set({ E: Math.round(clamp((px / w - .04) / .92, 0, 1) * 2 * WIDE - WIDE) }); }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, X = e => w * (.04 + .92 * (e + WIDE) / (2 * WIDE)), base = top + H * .84, hh = H * .56, Y = g => base - hh * clamp(g / 2, 0, 1.1);
    this.line ??= Array.from({ length: 601 }, (_, i) => [i - 300, this.value(i - 300)]);
    c.fillStyle = INK; c.beginPath(); c.moveTo(X(-WIDE), base); for (const [e, g] of this.line) c.lineTo(X(e), Y(g)); c.lineTo(X(WIDE), base); c.fill(); c.fillRect(0, base, w, 3);
    for (const e of [-200, 0, 200]) { c.fillRect(X(e) - 1, base, 2, 8); text(c, e === 200 ? '200 mV' : String(e).replace('-', '−'), X(e), base + 17, { size: 13 }); }
    // The tip hangs above the chosen energy.
    const x = X(this.p.E), y = Y(this.value(this.p.E)), ty = top + H * .02, tw = clamp(w * .05, 16, 40), end = Math.max(ty + H * .12, y - 10); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - tw, ty - 6); c.lineTo(x + tw, ty - 6); c.lineTo(x + 2, end); c.lineTo(x - 2, end); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
    dot(c, x, ty + 6, clamp(H * .045, 9, 18), { ly: 1, blink: this.t % 4 > 3.85 });
  }
}
