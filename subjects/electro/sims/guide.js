import { Sim, INK, PALE, clamp, headroom, text } from '../../../js/core/sim.js';

const C = .299792458; // m per ns
/** Cutoff frequencies in GHz of the first modes of a filled rectangular pipe. a and b in mm. */
export const cutoffs = ({ a, b, eps }) => { const k = 1000 * C / (2 * Math.sqrt(eps)), out = []; for (const [m, n] of [[1, 0], [0, 1], [1, 1], [2, 0], [2, 1], [0, 2], [3, 0], [1, 2]]) out.push(k * Math.hypot(m / a, n / b)); return out.sort((x, y) => x - y); };
/** Times in ns at which a pulse of carrier frequency f comes out of a pipe 1 m long, one for each open mode. */
export const arrivals = (f, s) => cutoffs(s).filter(x => x < f).map(x => Math.sqrt(s.eps) / (C * Math.sqrt(1 - (x / f) ** 2)));
const MAX = 25;

export default class Guide extends Sim {
  static defaults = { f: 2, secret: { a: 25, b: 16, eps: 2.2 } };
  static controls = { f: { type: 'range', label: 'Carrier frequency', min: 2, max: 9, step: .05, fmt: v => `${v.toFixed(2)} GHz` } };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  list() { return arrivals(this.p.f, this.p.secret).filter(t => t < MAX); }
  readout() { const l = this.list(); return [['Frequency', `${this.p.f.toFixed(2)} GHz`], ['Pulses arrive after', l.length ? `${l.slice(0, 2).map(t => t.toFixed(2)).join(', ')} ns` : 'nothing arrives']]; }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, x0 = w * .06, ww = w * .88, y = top + H * .2, s = H * .13, base = top + H * .86, hh = H * .38, X = t => x0 + ww * t / MAX;
    // The pipe, seen at a slant. Its open end is drawn in a fixed shape and says nothing about a and b.
    c.fillStyle = INK; c.fillRect(x0 + s * .5, y - s, ww - s * 1.4, 2 * s); c.fillStyle = PALE; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(x0 + ww - s, y - s); c.lineTo(x0 + ww, y - s * .6); c.lineTo(x0 + ww, y + s * 1.4); c.lineTo(x0 + ww - s, y + s); c.closePath(); c.fill(); c.stroke();
    text(c, 'filled pipe, 1 m', w * .5, y, { size: clamp(H * .07, 14, 24), fill: '#fff' });
    c.fillStyle = PALE; c.fillRect(x0, base - hh, ww, hh); c.fillStyle = INK; c.fillRect(x0, base, ww, 3);
    for (let t = 0; t <= MAX; t += 5) { c.fillRect(X(t) - 1, base, 2, 7); text(c, t === MAX ? '25 ns' : String(t), Math.min(X(t), w - 24), base + 17, { size: 13 }); }
    const l = this.list(), sd = .16; c.beginPath(); c.moveTo(x0, base); const n = Math.round(ww); for (let i = 0; i <= n; i++) { const t = i / n * MAX; let v = 0; l.forEach((q, k) => { v += Math.exp(-(((t - q) / sd) ** 2) / 2) * .9 ** k; }); c.lineTo(x0 + i, base - hh * .8 * Math.min(1, v)); } c.lineTo(x0 + ww, base); c.fill();
  }
}
