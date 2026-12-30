import { Sim, INK, PALE, clamp, disc, dot, headroom, randn, text } from '../../../js/core/sim.js';
import { dashed, line } from './kit.js';

export const LINKS = 60;
/** I₁(x)/I₀(x): the average of cos θ for one link in a flat world, pulled with strength x = fa/kT. */
export function stretch(x) { let a = 1, i0 = 1, i1 = x / 2, b = x / 2; for (let k = 1; k < 60; k++) { a *= (x / 2) ** 2 / (k * k); b *= (x / 2) ** 2 / (k * (k + 1)); i0 += a; i1 += b; } return i1 / i0; }
/** Pull over heat: at 300 K a load of 1 gives fa = 1.6 kT. */
export const pull = (load, T) => 1.6 * load * 300 / T;

/** One random step of every link: noise turns it, the load swings it back down. */
export function jiggle(th, x, D, dt) { const s = Math.sqrt(2 * D * dt); for (let i = 0; i < th.length; i++) th[i] += -x * Math.sin(th[i]) * D * dt + s * randn(); }

/** A chain of free joints carrying a load, all of it jostled by heat. Drawn flat, in two dimensions. */
export default class Chain extends Sim {
  static defaults = { T: 300, load: 1 };
  static controls = {
    T: { type: 'range', label: 'Temperature', min: 100, max: 700, step: 10, fmt: v => `${v} K` },
    load: { type: 'range', label: 'Weight on the chain', min: .2, max: 4, step: .1, fmt: v => `${v.toFixed(1)}×` },
  };
  init() { this.t = 0; this.th = Array.from({ length: LINKS }, () => randn() * .8); this.settle = true; }
  step(dt) {
    this.t += dt; const x = pull(this.p.load, this.p.T);
    if (this.settle) { this.settle = false; for (let i = 0; i < 300; i++) jiggle(this.th, x, 1, .02); }
    for (let i = 0; i < 6; i++) jiggle(this.th, x, 1.6 * this.p.T / 300, dt / 6);
  }
  metrics() { return { ...this.p, mean: stretch(pull(this.p.load, this.p.T)), now: this.th.reduce((s, a) => s + Math.cos(a), 0) / LINKS }; }
  readout() { return [['Average length', `${Math.round(this.metrics().mean * 100)}%`], ['Temperature', `${this.p.T} K`]]; }
  draw(c, w, h) {
    const small = h < 380, f = small ? 13 : 16, top = headroom(h) + (small ? 4 : 10), foot = small ? 26 : 70, full = h - top - foot, a = full / LINKS, x0 = w * .5, Y = u => top + full * u, m = this.metrics();
    // A thermometer on the left, a ruler on the right.
    const tx = w * .1, tb = h - (small ? 18 : 44), tw = small ? 8 : 16, tt = top + 4, lvl = tb - (tb - tt) * this.p.T / 720;
    c.fillStyle = PALE; c.beginPath(); c.roundRect(tx - tw, tt, tw * 2, tb - tt, tw); c.fill(); disc(c, tx, tb, tw * 1.35); c.fillStyle = INK; c.fillRect(tx - tw * .45, lvl, tw * .9, tb - lvl);
    for (const u of [0, .5, 1]) { c.globalAlpha = .4; c.fillRect(w * .84, Y(u) - 1, w * .05, 2); c.globalAlpha = 1; text(c, `${u * 100}%`, w * .9, Y(u) + (u ? 0 : 3), { size: f, align: 'left' }); }
    c.fillStyle = INK; c.fillRect(w * .22, top - (small ? 5 : 9), w * .56, small ? 5 : 9);
    dashed(c, w * .22, Y(m.mean), w * .84, Y(m.mean), small ? 2 : 3); text(c, 'average', w * .22, Y(m.mean) + f, { size: f, align: 'left' });
    const pts = [[x0, top]]; let x = x0, y = top; for (const q of this.th) { x += Math.sin(q) * a; y += Math.cos(q) * a; pts.push([clamp(x, w * .25, w * .8), y]); }
    const [ex, ey] = pts.at(-1), r = (small ? 9 : 17) * (.75 + .3 * Math.sqrt(this.p.load));
    line(c, pts, small ? 3 : 6); if (!small) pts.forEach(p => disc(c, p[0], p[1], 5));
    dot(c, ex, ey + r * .8, r, { ly: m.now < m.mean ? 1 : -1, blink: this.t % 4 > 3.85 });
  }
}
