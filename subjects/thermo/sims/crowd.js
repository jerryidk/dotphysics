import { Sim, INK, PALE, disc, dot, headroom, text } from '../../../js/core/sim.js';
import { KINDS } from './boxes.js';

export const N = 14, LEVELS = 22;
/**
 * One random try to move a particle by one level. n holds how many are on each level.
 * Identical particles have no names: a state is just the list n, so we pick a level, not a particle.
 */
export function hop(n, kind, T, random = Math.random) {
  let i;
  if (kind === 0) { let q = random() * N; for (i = 0; (q -= n[i]) >= 0; i++); } else { i = random() * n.length | 0; if (!n[i]) return; }
  const j = i + (random() < .5 ? 1 : -1);
  if (j < 0 || j >= n.length || (kind === 2 && n[j])) return;
  if (j < i || random() < Math.exp(-1 / T)) { n[i]--; n[j]++; }
}
export const energy = n => n.reduce((s, k, i) => s + k * i, 0);

/** Particles of one kind on equally spaced levels, in touch with heat at temperature T. */
export default class Crowd extends Sim {
  static defaults = { kind: 0, T: 4 };
  static controls = {
    T: { type: 'range', label: 'Temperature kT, in level spacings', min: .1, max: 8, step: .1, fmt: v => v.toFixed(1) },
    kind: { type: 'range', label: 'Kind of particle', min: 0, max: 2, step: 1, fmt: v => KINDS[v] },
  };
  init() { this.t = 0; this.fill(); }
  fill() { this.n = new Array(60).fill(0); if (this.p.kind === 2) for (let i = 0; i < N; i++) this.n[i] = 1; else this.n[0] = N; this.run(30000);
    // Start the readouts at the average. A single moment can be far from it.
    this.low = this.E = 0; for (let k = 0; k < 60; k++) { this.run(500); this.low += this.n[0] / 60; this.E += energy(this.n) / 60; }
  }
  changed(c) { if (c.kind) this.fill(); }
  run(k) { for (let i = 0; i < k; i++) hop(this.n, this.p.kind, this.p.T); }
  step(dt) {
    this.t += dt; this.run(Math.round(dt * 9000)); const a = Math.min(1, dt * 3);
    this.low += (this.n[0] - this.low) * a; this.E += (energy(this.n) - this.E) * a;
  }
  metrics() { return { ...this.p, low: this.low, E: this.E }; }
  readout() { return [['On the lowest level', `${this.low.toFixed(1)} of ${N}`], ['Total energy', this.E.toFixed(0)]]; }
  draw(c, w, h) {
    const small = h < 380, top = headroom(h) + 4, base = h - (small ? 8 : 26), dy = (base - top) / LEVELS, r = Math.min(dy * .48, 13), cx = w / 2;
    for (let i = 0; i < LEVELS; i++) {
      const y = base - i * dy, half = w * (.2 + .24 * Math.sqrt(i / LEVELS)), k = this.n[i];
      c.fillStyle = PALE; c.fillRect(cx - half, y - 1, half * 2, small ? 1.5 : 3);
      for (let j = 0; j < k; j++) { const x = cx + (j - (k - 1) / 2) * r * (small ? 2.5 : 2.3), yy = y - r - 1; if (r > 8) dot(c, x, yy, r, { ly: i ? .6 : 0 }); else disc(c, x, yy, Math.max(r, 3.2)); }
    }
    text(c, 'energy ↑', w * .05, base - (small ? 24 : 36), { size: small ? 13 : 16, align: 'left' }); text(c, KINDS[this.p.kind], w * .05, base - (small ? 8 : 12), { size: small ? 13 : 18, align: 'left' });
  }
}
