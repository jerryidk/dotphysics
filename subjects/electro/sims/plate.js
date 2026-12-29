import { Sim, INK, PALE, TAU, clamp, disc, headroom, lerp, text } from '../../../js/core/sim.js';
import { arrow, num } from './kit.js';

export const K = 8.98755e9;
/** Field at the surface of a grounded plate, in kV/m, x cm along it. Positive points up, out of the metal. Charge q in nC, d cm above x0. */
export const surface = (x, { d, q, x0 }) => { const X = (x - x0) / 100, D = d / 100; return -2 * K * q * 1e-9 * D / (X * X + D * D) ** 1.5 / 1e3; };

export default class Plate extends Sim {
  static defaults = { x: -15, secret: { d: 5, q: 3, x0: 2 } };
  static controls = { x: { type: 'range', label: 'Probe on the plate', min: -20, max: 20, step: .1, fmt: v => `${num(v, 1)} cm` } };
  init() { this.seen = {}; }
  changed(c) { if (c.secret) this.seen = {}; this.seen[this.p.x.toFixed(1)] = surface(this.p.x, this.p.secret); }
  readout() { return [['Place', `${num(this.p.x, 1)} cm`], ['Field at the metal', `${num(surface(this.p.x, this.p.secret), 2)} kV/m`]]; }
  drag(px, py, w) { this.set({ x: Math.round(clamp((px / w - .5) / .46, -1, 1) * 200) / 10 }); }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, X = x => w * (.5 + .46 * x / 20), y = top + H * .5, A = H * .36;
    // A sealed box hides everything above the plate.
    c.fillStyle = INK; c.beginPath(); c.roundRect(w * .04, top + H * .02, w * .92, H * .36, 10); c.fill(); text(c, 'sealed', w / 2, top + H * .2, { size: clamp(H * .1, 15, 34), fill: '#fff' });
    c.fillStyle = PALE; c.fillRect(0, y, w, h - y); c.fillStyle = INK; c.fillRect(0, y - 4, w, 8);
    for (let x = -20; x <= 20; x += 5) { c.fillRect(X(x) - 1, y + 4, 2, 8); if (x % 10 === 0) text(c, x === 20 ? '20 cm' : num(x, 0), clamp(X(x), 14, w - 26), y + 22, { size: 13 }); }
    const all = Object.entries(this.seen), max = Math.max(1, ...all.map(a => Math.abs(a[1]))), Y = v => h - 8 - (A * .8) * Math.abs(v) / max;
    for (const [x, v] of all) disc(c, X(+x), Y(v), 3.2);
    const v = surface(this.p.x, this.p.secret), px = X(this.p.x), L = H * .1; arrow(c, px, v > 0 ? y - 3 : y - L - 4, px, v > 0 ? y - L - 4 : y - 3, 6, INK);
    c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(px, y, 9, 0, TAU); c.fill(); c.stroke(); disc(c, px, Y(v), 7); disc(c, px, Y(v), 4, '#fff');
  }
}
