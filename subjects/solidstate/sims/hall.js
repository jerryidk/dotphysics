import { Sim, INK, PALE, clamp, disc, dot, headroom, lerp, text } from '../../../js/core/sim.js';
import { QE } from './constants.js';

/*
 * A strip 1 mm thick, seen from above, with 10 mA flowing to the right and the field pointing out of the page.
 * The force on the carriers is I × B whatever their sign, so it always points to the lower edge.
 */
const I = .01, THICK = 1e-3, WIDTH = 5e-3;
/** Voltage of the lower edge minus the upper one, in volts. n per m³, charge in units of e. */
export const hallVoltage = (B, n, charge) => I * B / (n * charge * QE * THICK);
/** Drift speed in m/s, along the current. */
export const drift = (n, charge) => I / (n * charge * QE * THICK * WIDTH);

export default class Hall extends Sim {
  static defaults = { B: 0, N: 16, positive: false };
  static controls = {
    B: { type: 'range', label: 'Magnetic field', min: 0, max: 2, step: .05, fmt: v => `${v.toFixed(2)} T` },
    N: { type: 'range', label: 'Free carriers per cm³', min: 15, max: 17, step: .05, fmt: v => { const x = 10 ** v, e = Math.floor(v + 1e-9); return `${(x / 10 ** e).toFixed(1)}×10${e === 15 ? '¹⁵' : e === 16 ? '¹⁶' : '¹⁷'}`; } },
    positive: { type: 'toggle', label: 'Use positive carriers' },
  };
  init() { this.t = 0; this.V = 0; this.q = Array.from({ length: 34 }, (_, i) => ({ x: (i * .618) % 1, y: (Math.sin(i * 12.9898 + 4) * 43758.5453 % 1 + 1) % 1, vy: 0 })); }
  target() { return hallVoltage(this.p.B, 10 ** this.p.N * 1e6, this.p.positive ? 1 : -1); }
  /** A new situation set by a lesson shows its settled voltage. Only the learner's own changes build up slowly. */
  changed(c) { if (!this.enabled?.length) this.V = this.target(); else if (c.positive !== undefined) this.V = 0; }
  step(dt) {
    this.t += dt; const goal = this.target(), lack = goal ? 1 - this.V / goal : 0, sign = this.p.positive ? 1 : -1; this.V += (goal - this.V) * Math.min(1, dt * 1.6);
    // While the edges are not yet charged enough, the magnetic push wins and carriers move down.
    const v = .1 * 10 ** ((16 - this.p.N) * .35);
    for (const e of this.q) { e.vy += (Math.random() - .5) * dt * 6 + clamp(lack, -1, 1) * this.p.B * dt * 1.6; e.vy *= 1 - 5 * dt; e.y += e.vy * dt; if (e.y > 1) { e.y = 1; e.vy = -Math.abs(e.vy) * .4; } if (e.y < 0) { e.y = 0; e.vy = Math.abs(e.vy) * .4; } if (lack < .3) e.y += (.5 + (e.y - .5) * .98 - e.y) * dt; e.x = (e.x + sign * v * dt + 1) % 1; }
  }
  metrics() { return { ...this.p, V: this.V * 1000, settled: Math.abs(this.V - this.target()) < 2e-4 + Math.abs(this.target()) * .03 }; }
  readout() { const v = this.V * 1000; return [['Sideways voltage', `${Math.abs(v) < .05 ? '0.0' : `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}`} mV`]]; }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, y0 = top + H * .17, y1 = top + H * .83, { B, positive } = this.p, r = clamp(H * .045, 8, 20), e = clamp(H * .035, 5, 16);
    c.fillStyle = '#ffd3e4'; c.fillRect(0, y0, w, y1 - y0); c.fillStyle = INK; c.fillRect(0, y0 - 4, w, 4); c.fillRect(0, y1, w, 4);
    // The field comes out of the page: arrow tips.
    const gap = clamp(w / 9, 42, 86); for (let x = gap / 2; x < w; x += gap) for (let y = top + gap * .3; y < y1; y += gap) { if (y < y0 && x > w - 110) continue; c.strokeStyle = INK; c.globalAlpha = .45; c.lineWidth = 2; if (B > 0 && Math.abs(y - y0) > 14 && Math.abs(y - y1) > 14) { c.beginPath(); c.arc(x, y, 3 + 6 * B / 2, 0, Math.PI * 2); c.stroke(); disc(c, x, y, 1.5 + B); } c.globalAlpha = 1; }
    const s = clamp(Math.abs(this.V) / .012, 0, 1) ** .5, lowerPlus = this.V > 0;
    for (const [y, plus] of [[y0 + e, !lowerPlus], [y1 - e, lowerPlus]]) for (let x = gap / 4; x < w; x += gap / 2) { if (s < .08) continue; c.globalAlpha = s; c.fillStyle = plus ? '#fff' : INK; c.beginPath(); c.arc(x, y, e * .85, 0, Math.PI * 2); c.fill(); c.strokeStyle = plus ? INK : '#fff'; c.lineWidth = 2; if (plus) c.stroke(); c.beginPath(); c.moveTo(x - e * .45, y); c.lineTo(x + e * .45, y); if (plus) { c.moveTo(x, y - e * .45); c.lineTo(x, y + e * .45); } c.stroke(); c.globalAlpha = 1; }
    const lo = y0 + 2 * e + r, hi = y1 - 2 * e - r;
    this.q.forEach((q, i) => { const X = q.x * (w + 4 * r) - 2 * r, Y = lerp(lo, hi, q.y); if (positive) { disc(c, X, Y, r); disc(c, X, Y, r - 3, '#fff'); text(c, '+', X, Y, { size: r * 1.6, weight: 700 }); } else dot(c, X, Y, r, { lx: -1, blink: (this.t + i) % 5 > 4.85 }); });
    const a = w * .37, y = top + H * .925; c.strokeStyle = INK; c.fillStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(a + 60, y); c.lineTo(a + w * .3 - 10, y); c.stroke(); c.beginPath(); c.moveTo(a + w * .3, y); c.lineTo(a + w * .3 - 15, y - 8); c.lineTo(a + w * .3 - 15, y + 8); c.fill(); text(c, 'current', a, y, { size: 14, align: 'left' });
    const size = { size: w < 500 ? 13 : 14 }; text(c, 'upper edge', w - 8, y0 - 13, { ...size, align: 'right' }); text(c, 'lower edge', w - 8, y, { ...size, align: 'right' }); if (B > 0) text(c, 'field: towards you', 8, y, { ...size, align: 'left' });
  }
}
