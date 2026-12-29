import { Sim, INK, PALE, clamp, disc, dot, headroom, text } from '../../../js/core/sim.js';
import { swap } from './trade.js';

export const ATOMS = 120, RUNGS = 17;
/** Expected share on rung n when the average is `mean` quanta (large crowd). */
export const share = (n, mean) => (mean / (1 + mean)) ** n / (1 + mean);

/** Atoms on a ladder of energy rungs, handing single quanta to each other at random. */
export default class Ladder extends Sim {
  static defaults = { mean: 3, run: false, mixed: false }; // mixed: start after a long time of swapping
  static controls = {
    run: { type: 'toggle', label: 'Let them swap quanta' },
    mean: { type: 'range', label: 'Average quanta per atom', min: 1, max: 4, step: .5, fmt: v => v.toFixed(1) },
    level: { type: 'action', label: 'Give everyone the same' },
  };
  init() { this.t = 0; this.level(); this.at = Float32Array.from(this.q); this.age = 0; }
  level() { const q = Math.round(ATOMS * this.p.mean); this.q = Int32Array.from({ length: ATOMS }, (_, i) => Math.floor(q * (i + 1) / ATOMS + 1e-9) - Math.floor(q * i / ATOMS + 1e-9)); this.age = 0; this.even = true; }
  changed(c) {
    if (c.mean) this.heat();
    if (c.mixed && this.p.mixed) { this.trade(20000); this.at = Float32Array.from(this.q); }
  }
  heat() {
    if (this.even) return this.level();
    // Heat them or cool them: quanta enter or leave at random places.
    let d = Math.round(ATOMS * this.p.mean) - this.q.reduce((a, b) => a + b, 0);
    while (d) { const i = Math.floor(Math.random() * ATOMS); if (d > 0) { this.q[i]++; d--; } else if (this.q[i]) { this.q[i]--; d++; } }
    this.age = 0;
  }
  warm() { this.p.run = true; this.trade(20000); }
  act(k) { if (k === 'level') this.level(); }
  trade(n) { for (let k = 0; k < n; k++) swap(this.q, Math.floor(Math.random() * ATOMS), Math.floor(Math.random() * ATOMS)); if (n) this.even = false; }
  step(dt) {
    this.t += dt;
    if (this.p.run) { this.age += dt; this.trade(Math.max(1, Math.round(dt * 500))); }
    for (let i = 0; i < ATOMS; i++) this.at[i] += (this.q[i] - this.at[i]) * Math.min(1, dt * 14);
  }
  count(f) { let n = 0; for (const q of this.q) if (f(q)) n++; return n; }
  metrics() { return { ...this.p, age: this.age, zero: this.count(q => q === 0), high: this.count(q => q >= 8) }; }
  readout() { const m = this.metrics(); return [['On rung 0', `${m.zero} of ${ATOMS}`], ['Average', `${this.p.mean.toFixed(1)} quanta`]]; }
  draw(c, w, h) {
    const small = h < 380, top = headroom(h) + 4, base = h - (small ? 10 : 34), dy = (base - top) / RUNGS, r = Math.min(dy * .42, w * .012), x0 = w * .12, room = w * .82, Y = n => base - (Math.min(n, RUNGS - 1) + .5) * dy;
    const rows = Array.from({ length: RUNGS }, () => []); this.q.forEach((n, i) => rows[Math.min(n, RUNGS - 1)].push(i));
    for (let n = 0; n < RUNGS; n++) { c.fillStyle = PALE; c.fillRect(x0 - 8, Y(n) + r, room + 8, small ? 1.5 : 2.5); }
    for (const n of small ? [0, 5, 10, 15] : [0, 2, 4, 6, 8, 10, 12, 14, 16]) text(c, String(n), x0 - 16, Y(n), { size: small ? 13 : 16, align: 'right' });
    text(c, 'rung = quanta the atom holds', x0 + room, top + (small ? 3 : 8), { size: small ? 13 : 16, align: 'right' });
    let me;
    rows.forEach(row => { const gap = Math.min(r * 2.15, (room - 2 * r) / Math.max(1, row.length - 1)); row.forEach((i, k) => { const x = x0 + r + k * gap, y = Y(this.at[i]); if (i === 0) me = [x, y]; else disc(c, x, y, r); }); });
    // Atom 0 is always first in its row, so it is easy to follow.
    const R = clamp(r * 1.7, 8, 16); disc(c, me[0], me[1], R + 2, '#fff'); dot(c, me[0], me[1], R, { lx: 1, blink: this.t % 4 > 3.85 });
  }
}
