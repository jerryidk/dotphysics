import { Sim, INK, PALE, calm, disc, headroom } from '../../../js/core/sim.js';

const ATOMS = 400;
export const halfLife = rate => Math.LN2 / rate;

/** Each atom has the same chance to decay in every moment, whatever its age. */
export default class Decay extends Sim {
  static defaults = { rate: .5 };
  static controls = {
    start: { type: 'action', label: 'Start again' },
    rate: { type: 'range', label: 'Decay rate λ', min: .1, max: 1.5, step: .01, fmt: v => `${v.toFixed(2)} per s` },
  };
  init() { this.reset(); }
  changed(c) { if (c.rate) this.reset(); }
  reset() { this.left = Array(ATOMS).fill(true); this.t = 0; this.going = false; }
  begin(c) { if (c.includes('start')) this.reset(); }
  get busy() { return this.going; }
  warm() { this.auto = true; }
  act(k) { if (k === 'start') { this.reset(); this.going = true; } }
  step(dt) {
    if (this.auto && !this.going) this.act('start');
    if (!this.going) return;
    this.t += dt;
    const p = 1 - Math.exp(-this.p.rate * dt);
    this.left = this.left.map(a => a && Math.random() > p);
    if (!this.left.some(Boolean)) this.going = false;
  }
  metrics() { return { ...this.p, t: this.t, left: this.left.filter(Boolean).length / ATOMS, half: halfLife(this.p.rate) }; }
  readout() { return [['Atoms left', String(this.left.filter(Boolean).length)], ['Time', `${this.t.toFixed(1)} s`]]; }
  draw(c, w, h) {
    const top = headroom(h), n = 20, s = Math.min((w * .88) / n, (h - top - 20) / n), x0 = (w - s * n) / 2;
    this.left.forEach((a, i) => disc(c, x0 + s * (i % n + .5), top + s * (Math.floor(i / n) + .5), s * (a ? .38 : .16), a ? INK : PALE));
  }
}
