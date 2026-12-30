import { Sim, INK, PALE, clamp, disc, headroom, text } from '../../../js/core/sim.js';
import { line, num } from './kit.js';

/** One-atom gas between two fixed states. Litres and 100 kPa, so p·V comes in units of 100 J. */
export const A = [1, 4], B = [3, .8];
export const pressure = (b, u) => A[1] + (B[1] - A[1]) * u + 4 * b * u * (1 - u);
/** Work done by the gas, change of its energy, and heat taken in, in joules. */
export function ledger(b) {
  const n = 400; let W = 0; for (let i = 0; i < n; i++) W += pressure(b, (i + .5) / n) * (B[0] - A[0]) / n * 100;
  const dU = 1.5 * (A[1] * A[0] - B[1] * B[0]) * -100; return { W, dU, Q: dU + W };
}

export default class Paths extends Sim {
  static defaults = { bend: 0 };
  static controls = { bend: { type: 'range', label: 'Bend the path', min: -1.9, max: 1.9, step: .02, fmt: v => (v > 0 ? 'upwards' : v < 0 ? 'downwards' : 'straight') } };
  metrics() { return { bend: this.p.bend, ...ledger(this.p.bend) }; }
  readout() { const m = this.metrics(); return [['Energy change', `${num(m.dU, 0)} J`], ['Work out', `${num(m.W, 0)} J`], ['Heat in', `${num(m.Q, 0)} J`]]; }
  geo(w, h) { const top = headroom(h) + 4, base = h - (h < 380 ? 24 : 46); return { top, base, X: V => w * .1 + w * .84 * V / 3.5, Y: p => base - (base - top) * p / 4.5 }; }
  drag(px, py, w, h) { const { base, top } = this.geo(w, h), p = (base - py) / (base - top) * 4.5; this.set({ bend: Math.round(clamp(p - 2.4, -1.9, 1.9) * 50) / 50 }); }
  draw(c, w, h) {
    const small = h < 380, f = small ? 13 : 17, { top, base, X, Y } = this.geo(w, h), pts = Array.from({ length: 81 }, (_, i) => [X(A[0] + (B[0] - A[0]) * i / 80), Y(pressure(this.p.bend, i / 80))]);
    c.fillStyle = PALE; c.beginPath(); c.moveTo(X(A[0]), base); pts.forEach(p => c.lineTo(...p)); c.lineTo(X(B[0]), base); c.fill();
    c.fillStyle = INK; c.fillRect(X(0), base, X(3.5) - X(0), 3); c.fillRect(X(0), top, 3, base - top);
    c.globalAlpha = .25; for (const T of [2.4, 4]) line(c, Array.from({ length: 60 }, (_, i) => T / 4.5 + (3.5 - T / 4.5) * i / 59).map(V => [X(V), Y(T / V)]), small ? 2 : 3); c.globalAlpha = 1;
    line(c, pts, small ? 6 : 10);
    for (const [s, [V, p]] of [['A', A], ['B', B]]) { const r = small ? 11 : 20; disc(c, X(V), Y(p), r); text(c, s, X(V), Y(p) + 1, { size: small ? 14 : 22, weight: 700, fill: '#fff' }); }
    const m = this.metrics(); if (m.W > 150) text(c, 'work', X(1.45), Math.min(base - f, Y(pressure(this.p.bend, .25) * .4)), { size: small ? 15 : 24, weight: 700 });
    text(c, 'pressure', X(0) + 8, top + f * .6, { size: f, align: 'left' }); text(c, 'volume →', X(3.5), base + f, { size: f, align: 'right' });
  }
}
