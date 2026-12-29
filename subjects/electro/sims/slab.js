import { Sim, INK, PALE, clamp, disc, headroom, lerp, text } from '../../../js/core/sim.js';
import { num } from './kit.js';

const EPS0 = 8.8541878e-12, MU0 = 4e-7 * Math.PI, C = 299792458;
const mul = ([a, b], [c, d]) => [a * c - b * d, a * d + b * c], div = ([a, b], [c, d]) => { const q = c * c + d * d; return [(a * c + b * d) / q, (b * c - a * d) / q]; };
/** Amplitude passed by a metal plate, with every reflection inside it. f in Hz, d in m. Returns [re, im] with time as e^{-iωt}. */
export function through(f, d, sigma) {
  const w = 2 * Math.PI * f, ni = sigma / (EPS0 * w), m = Math.hypot(1, ni), n = [Math.sqrt((m + 1) / 2), Math.sqrt((m - 1) / 2)], q = w * d / C;
  const wave = s => { const a = Math.exp(-n[1] * q * s); return [a * Math.cos(n[0] * q * s), a * Math.sin(n[0] * q * s)]; }, p = [1 + n[0], n[1]], r = [1 - n[0], -n[1]], back = mul(mul(r, r), wave(2)), top = mul([4 * n[0], 4 * n[1]], wave(1)), low = mul(p, p);
  return div(top, [low[0] - back[0], low[1] - back[1]]);
}
export const db = (f, d, sigma) => 20 * Math.log10(Math.hypot(...through(f, d, sigma)));
const FLOOR = -190;

export default class Slab extends Sim {
  static defaults = { d: 50, f: 1, secret: { sigma: 30e6 } };
  static controls = {
    d: { type: 'range', label: 'Thickness of the plate', min: 5, max: 600, step: 5, fmt: v => `${v} µm` },
    f: { type: 'range', label: 'Frequency', min: .2, max: 10, step: .1, fmt: v => `${v.toFixed(1)} MHz` },
  };
  init() { this.t = 0; this.seen = {}; }
  value() { return db(this.p.f * 1e6, this.p.d * 1e-6, this.p.secret.sigma); }
  changed(c) { if (c.secret || c.f) this.seen = {}; this.seen[this.p.d] = this.value(); }
  step(dt) { this.t += dt; }
  readout() { const v = this.value(); return [['Amplitude passed', v < FLOOR ? 'below noise' : `${num(v, 1)} dB`], ['Plate', `${this.p.d} µm, ${this.p.f.toFixed(1)} MHz`]]; }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, y = top + H * .22, A = H * .14, t = clamp(this.p.d / 600, 0, 1) * w * .24 + 4, x0 = w * .5 - t / 2;
    c.strokeStyle = INK; c.lineWidth = 5; c.lineJoin = 'round'; c.beginPath(); for (let x = 0; x <= x0; x += 4) c.lineTo(x, y - A * Math.sin(x * .06 - this.t * 4)); c.stroke();
    const heard = this.value() > FLOOR; c.lineWidth = 2; c.beginPath(); for (let x = x0 + t; x <= w; x += 4) c.lineTo(x, y - (heard ? 3 : 0) * Math.sin(x * .06 - this.t * 4)); c.stroke();
    c.fillStyle = INK; c.fillRect(x0, top, t, H * .44); text(c, 'metal', x0 - 8, top + H * .42, { size: 13, align: 'right' });
    const gx = w * .16, gw = w * .78, y0 = top + H * .5, y1 = top + H * .9, Y = v => lerp(y0, y1, clamp((v + 70) / (FLOOR + 70), 0, 1)), X = d => gx + gw * d / 600;
    c.fillStyle = PALE; c.fillRect(gx, y0, gw, y1 - y0); c.fillStyle = INK; c.fillRect(gx, y1, gw, 2);
    for (const v of [-100, -140, -180]) { c.globalAlpha = .3; c.fillRect(gx, Y(v), gw, 1); c.globalAlpha = 1; text(c, `${num(v, 0)} dB`, gx - 6, Y(v), { size: 13, align: 'right' }); }
    for (const d of [0, 200, 400, 600]) text(c, d === 600 ? '600 µm' : String(d), X(d) - (d === 600 ? 14 : 0), y1 + 13, { size: 13 });
    for (const [d, v] of Object.entries(this.seen)) if (v > FLOOR) disc(c, X(+d), Y(v), 3.6);
    if (heard) { disc(c, X(this.p.d), Y(this.value()), 8); disc(c, X(this.p.d), Y(this.value()), 4.5, '#fff'); }
  }
}
