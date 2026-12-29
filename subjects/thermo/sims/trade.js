import { Sim, INK, PALE, clamp, disc, headroom, text } from '../../../js/core/sim.js';
import { arrow } from './kit.js';

export const NA = 144, NB = 36; // cells in each block
/**
 * Moves one quantum from a random cell to another. Every arrangement of the quanta is reached
 * equally often, because a move and its reverse are equally likely.
 */
export function swap(q, i, j) { if (q[i] > 0) { q[i]--; q[j]++; return true; } return false; }
const sum = (q, a, b) => { let s = 0; for (let i = a; i < b; i++) s += q[i]; return s; };

/** Two blocks of identical cells hold energy in whole quanta. When they touch, quanta pass between them. */
export default class Trade extends Sim {
  static defaults = { total: 210, qa: 120, open: false };
  static controls = {
    open: { type: 'toggle', label: 'Let the blocks touch' },
    qa: { type: 'range', label: 'Quanta that start in the large block', min: 0, max: 210, step: 1, fmt: v => String(v) },
  };
  init() { this.t = 0; this.fill(); }
  changed(c) { if (c.qa || c.total) this.fill(); if (c.open) this.touch = 0; }
  begin() { this.fill(); }
  fill() {
    this.q = new Int32Array(NA + NB); this.touch = 0;
    const qa = Math.min(this.p.qa, this.p.total);
    for (let k = 0; k < qa; k++) this.q[Math.floor(Math.random() * NA)]++;
    for (let k = qa; k < this.p.total; k++) this.q[NA + Math.floor(Math.random() * NB)]++;
    this.mix(4000, false);
  }
  mix(n, open) {
    for (let k = 0; k < n; k++) {
      const i = Math.floor(Math.random() * (NA + NB));
      if (open && Math.random() < .5) { swap(this.q, i, Math.floor(Math.random() * (NA + NB))); continue; }
      swap(this.q, i, i < NA ? Math.floor(Math.random() * NA) : NA + Math.floor(Math.random() * NB));
    }
  }
  step(dt) {
    this.t += dt; this.mix(Math.max(1, Math.round(dt * 400)), this.p.open);
    if (this.p.open) this.touch += dt;
  }
  a() { return sum(this.q, 0, NA); }
  metrics() { const qa = this.a(), qb = this.p.total - qa; return { ...this.p, start: this.p.qa, now: qa, qb, perA: qa / NA, perB: qb / NB, balance: this.p.total * NA / (NA + NB), touch: this.touch }; }
  readout() { const m = this.metrics(); return [['Quanta in large block', String(m.now)], ['In small block', String(m.qb)]]; }
  draw(c, w, h) {
    const top = headroom(h) + 4, foot = h < 380 ? 24 : 46, H = h - top - foot, gap = this.p.open ? 0 : w * .07, s = Math.min(H / 12, (w * .9 - gap) / 18), W = s * 18 + gap, x0 = (w - W) / 2, y0 = top + (H - s * 12) / 2;
    const xb = x0 + s * 12 + gap, yb = y0 + s * 3, m = this.metrics();
    c.fillStyle = PALE; c.beginPath(); c.roundRect(x0, y0, s * 12, s * 12, 6); c.roundRect(xb, yb, s * 6, s * 6, 6); c.fill();
    // The area of a disc is its energy.
    const cell = (i, x, y) => { const e = this.q[i]; if (e) disc(c, x, y, Math.min(.62, .23 * Math.sqrt(e)) * s); else { c.globalAlpha = .3; disc(c, x, y, 1.5); c.globalAlpha = 1; } };
    for (let i = 0; i < NA; i++) cell(i, x0 + (i % 12 + .5) * s, y0 + (Math.floor(i / 12) + .5) * s);
    for (let i = 0; i < NB; i++) cell(NA + i, xb + (i % 6 + .5) * s, yb + (Math.floor(i / 6) + .5) * s);
    const f = h < 380 ? 13 : 17, gapE = m.perB - m.perA, L = clamp(Math.abs(gapE) * s * 2.4, s * 1.2, s * 4), y = yb + s * 6 + (h < 380 ? s * 1.5 : s * 1.6), xm = xb + s * 2;
    if (this.p.open && Math.abs(gapE) > .45) { const d = Math.sign(gapE); arrow(c, xm + d * L / 2, y, xm - d * L / 2, y, h < 380 ? 5 : 9); }
    text(c, `large block: ${m.perA.toFixed(1)} per cell`, x0 + s * 6, y0 + s * 12 + foot * .55, { size: f });
    const own = `${m.perB.toFixed(1)} per cell`, at = { size: f, align: 'left' };
    if (s * 3 > f * 2.4) { text(c, 'small block:', xb + 6, yb - f * 2.1, at); text(c, own, xb + 6, yb - f * .9, at); } else text(c, `small block: ${own}`, xb + 6, yb - f * .8, at);
  }
}
