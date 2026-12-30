import { Sim, INK, PALE, clamp, disc, dot, headroom, text } from '../../../js/core/sim.js';

/**
 * Lifetimes in half-lives, given survival up to `age`. u is uniform in 0..1.
 * Real nuclei: survival 2^-t. The wear-out model: survival 2^-(t^4), like bulbs that burn out.
 */
export const lifetime = (u, age, worn) => (worn ? (age ** 4 - Math.log2(1 - u)) ** .25 : age - Math.log2(1 - u));
const COLS = 12, ROWS = 16, COUNT = COLS * ROWS;

/** Two groups of nuclei, one old and one fresh, that wait one half-life side by side. */
export default class Field extends Sim {
  static defaults = { age: 5, worn: false };
  static controls = {
    wait: { type: 'action', label: 'Wait one half-life' },
    age: { type: 'range', label: 'Age of the old group', min: 0, max: 10, step: 1, fmt: v => `${v} half-li${v === 1 ? 'fe' : 'ves'}` },
    worn: { type: 'toggle', label: 'Let nuclei wear out like light bulbs' },
  };
  init() { this.t = 0; this.runs = 0; this.fresh(); }
  fresh() { const group = age => Array.from({ length: COUNT }, () => lifetime(Math.random(), age, this.p.worn) - age); this.groups = [group(this.p.age), group(0)]; this.clock = 0; this.on = false; }
  changed(c) { if (c.age || c.worn) { this.fresh(); this.runs = 0; } }
  begin() { this.fresh(); this.runs = 0; }
  get busy() { return this.on; }
  warm() { this.auto = true; this.act('wait'); }
  act(k) { if (k === 'wait' && !this.on) { this.fresh(); this.on = true; } }
  step(dt) {
    this.t += dt; if (this.auto && !this.on && (this.idle = (this.idle ?? 0) + dt) > 1.6) { this.idle = 0; this.act('wait'); }
    if (this.on && (this.clock += dt / 2.5) >= 1) { this.clock = 1; this.on = false; this.runs++; }
  }
  gone(i) { return this.groups[i].filter(x => x < this.clock).length / COUNT; }
  metrics() { return { ...this.p, runs: this.runs, done: this.runs > 0 && !this.on, old: this.gone(0), young: this.gone(1) }; }
  readout() { return [['Old ones decayed', `${Math.round(this.gone(0) * 100)}%`], ['Fresh ones decayed', `${Math.round(this.gone(1) * 100)}%`]]; }
  draw(c, w, h) {
    const top = headroom(h), wide = h < 380, [n, m] = wide ? [ROWS, COLS] : [COLS, ROWS], gap = w * .06, bw = (w - 3 * gap) / 2, bh = h - top - 38, s = Math.min(bw / n, bh / m), r = s * .36;
    [0, 1].forEach(g => {
      const x0 = gap + g * (bw + gap) + (bw - s * n) / 2, y0 = top + (bh - s * m) / 2;
      this.groups[g].forEach((life, i) => {
        const x = x0 + (i % n + .5) * s, y = y0 + (Math.floor(i / n) + .5) * s, since = this.clock - life;
        if (since < 0) return disc(c, x, y, r); disc(c, x, y, r * (1 + .6 * Math.max(0, 1 - since * 12)), since < .08 ? '#fff' : PALE);
      });
      text(c, g ? 'Fresh' : this.p.age ? `${this.p.age} half-li${this.p.age === 1 ? 'fe' : 'ves'} old` : 'Also fresh', x0 + s * n / 2, y0 + s * m + 16, { size: 15 });
      const k = Math.floor(m / 2) * n + n / 2; if (this.groups[g][k] > this.clock) dot(c, x0 + (n / 2 + .5) * s, y0 + (Math.floor(m / 2) + .5) * s, Math.max(r * 1.5, 7), { blink: this.t % 4 > 3.85 });
    });
  }
}
