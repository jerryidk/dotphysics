import { Sim, clamp, headroom, randn } from '../../../js/core/sim.js';

/**
 * A measuring bench: one setting `x` on a grid from LO to HI, a noisy reading at each grid point, and a sweep.
 * Subclasses give `sample(x, n)`, the noisy mean of n readings, and draw.
 */
export default class Bench extends Sim {
  static LO = 0; static HI = 1; static STEP = .01; static KEY = 'x'; static PER = 1; // PER: grid points measured per frame of a sweep
  init() { this.t = 0; this.size = Math.round((this.constructor.HI - this.constructor.LO) / this.constructor.STEP) + 1; this.wipe(); }
  wipe() { this.data = Array.from({ length: this.size }, () => [0, 0]); this.i = 0; }
  changed(c) { if (c.secret || this.constructor.CLEAR?.some(k => c[k])) this.wipe(); }
  x(i) { const { LO, STEP } = this.constructor; return +(LO + i * STEP).toFixed(6); }
  at() { const { LO, STEP, KEY } = this.constructor; return clamp(Math.round((this.p[KEY] - LO) / STEP), 0, this.size - 1); }
  look(i, n = 1) { const d = this.data[i]; d[0] += n * this.sample(this.x(i), n); d[1] += n; }
  mean(i = this.at()) { const [s, n] = this.data[i]; return n ? s / n : null; }
  act(k) { if (k === 'read') this.look(this.at(), 20); }
  step(dt) {
    this.t += dt; if (!this.p.run) return;
    this.wait = (this.wait ?? 0) + dt; if (this.wait < .03) return; this.wait = 0;
    for (let k = 0; k < this.constructor.PER; k++) { this.look(this.i); this.p[this.constructor.KEY] = this.x(this.i); this.i = (this.i + 1) % this.size; }
  }
  frame(w, h) { const top = headroom(h); return { top, x0: w * .1, x1: w * .95, y0: top + 6, y1: h - 28 }; }
  drag(px, py, w, h) { const { x0, x1 } = this.frame(w, h), { LO, HI, STEP, KEY } = this.constructor; this.set({ [KEY]: +(LO + Math.round(clamp((px - x0) / (x1 - x0), 0, 1) * (HI - LO) / STEP) * STEP).toFixed(6) }); }
}
/** A count with Poisson-like noise. */
export const poisson = m => { if (m > 50) return Math.max(0, Math.round(m + randn() * Math.sqrt(m))); let k = 0, p = Math.exp(-m), q = Math.random(); while (q > p) { q *= Math.random(); k++; } return k; };
