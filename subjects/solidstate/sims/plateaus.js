import { Sim, INK, PALE, clamp, dot, headroom, lerp, text } from '../../../js/core/sim.js';
import { HBAR, QE, RK } from './constants.js';

/*
 * A sheet of electrons, 3×10¹⁵ per m². The plateaus come from a simple model: each filled Landau level adds one
 * e²/h to the Hall conductance, over a step whose width grows with temperature. Real steps differ in shape.
 * Once the levels are blurred, Drude's law is left: a straight Hall line and a constant resistance RHO along the strip.
 */
export const SHEET = 3e15, MAX = 14, RHO = 120;
export const filling = B => SHEET * 2 * Math.PI * HBAR / (QE * B);
/** Hall and lengthwise resistance in ohms. */
export function resist(B, T) {
  if (B < 1e-6) return { xy: 0, xx: RHO };
  const nu = filling(B), w = .035 + T / 40 + (nu / 22) ** 2; if (w > .6) return { xy: RK / nu, xx: RHO };
  let s = 0, d = 0; for (let i = 0; i < nu + 12; i++) { const f = 1 / (1 + Math.exp(-(nu - i - .5) / w)); s += f; d += f * (1 - f); }
  const blur = Math.min(1, Math.max(0, (w - .3) / .3)), xx = Math.max(d * .9, .02 * w) * Math.min(1, 4 / nu), q = s * s + xx * xx;
  return { xy: lerp(RK * s / q, RK / nu, blur), xx: lerp(RK * xx / q, RHO, blur) };
}
export default class Plateaus extends Sim {
  static defaults = { B: 3, T: 30 };
  static controls = {
    B: { type: 'range', label: 'Magnetic field', min: .5, max: MAX, step: .05, fmt: v => `${v.toFixed(2)} T` },
    T: { type: 'range', label: 'Temperature', min: 0, max: 30, step: .5, fmt: v => (v ? `${v.toFixed(1)} K` : 'near 0 K') },
  };
  init() { this.t = 0; }
  changed(c) { if ('T' in c) this.line = null; }
  step(dt) { this.t += dt; }
  metrics() { const { B, T } = this.p, r = resist(B, T); return { B, T, nu: filling(B), R: r.xy, xx: r.xx, share: r.xy / RK }; }
  readout() { const m = this.metrics(); return [['Hall resistance', `${Math.round(m.R).toLocaleString('en')} Ω`], ['Along the strip', `${Math.round(m.xx).toLocaleString('en')} Ω`]]; }
  drag(px, py, w) { if (this.enabled?.includes('B')) this.set({ B: Math.round(clamp(px / w * MAX, .5, MAX) * 20) / 20 }); }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, base = h - 24, hh = (H - 24) * .9, X = B => w * B / MAX, Y = R => base - hh * R / (RK * 1.12), m = this.metrics();
    this.line ??= Array.from({ length: 561 }, (_, i) => { const B = i / 560 * MAX, r = resist(B, this.p.T); return [B, r.xy, r.xx]; });
    // A staircase to walk on: height is the Hall resistance.
    c.fillStyle = INK; c.beginPath(); c.moveTo(0, base); for (const [B, R] of this.line) c.lineTo(X(B), Y(R)); c.lineTo(w, base); c.fill();
    c.fillRect(0, base, w, 3);
    c.setLineDash([3, 7]); c.strokeStyle = INK; c.lineWidth = 2; for (const [i, s] of [[1, 'h/e²'], [2, 'h/2e²'], [3, 'h/3e²']]) { const y = Y(RK / i), end = X(filling(1) / (i + .5)) - 8; c.beginPath(); c.moveTo(62, y); c.lineTo(end, y); c.stroke(); text(c, s, 12, y, { size: 14, align: 'left' }); } c.setLineDash([]);
    c.strokeStyle = '#ffa3c7'; c.lineWidth = clamp(H * .008, 2.5, 4); c.lineJoin = 'round'; c.beginPath(); for (const [B, , R] of this.line) if (B > .1) c.lineTo(X(B), base - 4 - hh * .55 * R / RK); c.stroke();
    const size = { size: w < 500 ? 13 : 15, align: 'right' }; text(c, 'height: Hall resistance', w - 10, Y(RK * .55), { ...size, fill: '#fff' }); text(c, 'pink: along the strip', w - 10, base - 21, { ...size, fill: '#ffa3c7' });
    for (let B = 2; B < MAX; B += 2) text(c, B === 12 ? '12 T' : String(B), X(B), h - 11, { size: 13 });
    const r = clamp(H * .05, 10, 24); dot(c, clamp(X(m.B), r, w - r), Y(m.R) - r, r, { lx: .8, blink: this.t % 4 > 3.85 });
  }
}
