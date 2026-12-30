import { Sim, INK, PALE, clamp, dot, headroom, text } from '../../../js/core/sim.js';
import { dashed, line, num } from './kit.js';

export const TC = 2 / Math.log(1 + Math.SQRT2); // Onsager: 2.269 J/k
/** Magnetisation per spin of the endless square lattice (Onsager, Yang). */
export const exact = T => (T >= TC ? 0 : (1 - Math.sinh(2 / T) ** -4) ** .125);

/** Spins of ±1 on an L×L square lattice whose edges are joined. Energies in units of J, T in J/k. */
export class Lattice {
  constructor(L = 48, fill = 0) { this.L = L; this.s = new Int8Array(L * L); this.fill(fill); this.mark = new Uint8Array(L * L); this.stack = new Int32Array(L * L); }
  fill(v) { for (let i = 0; i < this.s.length; i++) this.s[i] = v || (Math.random() < .5 ? 1 : -1); }
  around(i) { const { L } = this, x = i % L, y = i - x; return [y + (x + 1) % L, y + (x + L - 1) % L, (i + L) % (L * L), (i + L * L - L) % (L * L)]; }
  /** Metropolis: try to flip random spins, one at a time. */
  sweep(T, h, n = this.s.length) {
    const { L, s } = this, A = L * L, odds = Array.from({ length: 5 }, (_, k) => [-1, 1].map(v => Math.exp(-2 * v * (2 * k - 4 + h) / T)));
    for (let k = 0; k < n; k++) {
      const i = Math.random() * A | 0, x = i % L, y = i - x, v = s[i];
      const f = s[y + (x + 1) % L] + s[y + (x + L - 1) % L] + s[(i + L) % A] + s[(i + A - L) % A], p = odds[(f + 4) / 2][v > 0 ? 1 : 0];
      if (p >= 1 || Math.random() < p) s[i] = -v;
    }
  }
  /**
   * Wolff's move for h = 0: flips a whole patch of like spins, chosen so that the statistics stay exact.
   * If the patch is more than half the lattice we flip the rest instead. That is the same state
   * turned upside down, and equally likely.
   */
  patch(T) {
    const { s, mark, stack } = this, A = s.length, p = 1 - Math.exp(-2 / T), i0 = Math.random() * A | 0, v = s[i0]; let n = 1, top = 1;
    mark.fill(0); mark[i0] = 1; stack[0] = i0;
    while (top) for (const j of this.around(stack[--top])) if (!mark[j] && s[j] === v && Math.random() < p) { mark[j] = 1; stack[top++] = j; n++; }
    const which = n <= A / 2 ? 1 : 0; for (let i = 0; i < A; i++) if (mark[i] === which) s[i] = -s[i];
  }
  m() { let t = 0; for (const v of this.s) t += v; return t / this.s.length; }
}

export default class Ising extends Sim {
  static defaults = { T: 4, h: 0, side: 0 };
  static controls = {
    T: { type: 'range', label: 'Temperature', min: 1, max: 5, step: .01, fmt: v => v.toFixed(2) },
    h: { type: 'range', label: 'Push from outside', min: -1, max: 1, step: .05, fmt: v => (v ? `${num(Math.abs(v))} towards ${v > 0 ? 'black' : 'white'}` : 'none') },
    shake: { type: 'action', label: 'Shuffle all' },
  };
  init() { this.t = 0; this.g = new Lattice(48, 0); this.log = []; this.wait = 0; this.avg = this.g.m(); }
  changed(c) { if (c.side) { this.g.fill(this.p.side); this.avg = this.g.m(); this.log = []; } }
  act(k) { if (k === 'shake') { this.g.fill(0); this.avg = 0; } }
  warm() { for (let i = 0; i < 400; i++) this.g.sweep(this.p.T, this.p.h); }
  step(dt) {
    this.t += dt; this.g.sweep(this.p.T, this.p.h, Math.round(clamp(dt, .001, .05) * 400 * this.g.s.length));
    if ((this.wait += dt) > .2) { this.wait = 0; if (!this.p.h) this.g.patch(this.p.T); }
    this.avg += (this.g.m() - this.avg) * Math.min(1, dt * 3);
    this.log.push(this.g.m()); if (this.log.length > 260) this.log.shift();
  }
  metrics() { return { ...this.p, m: this.avg, order: Math.abs(this.avg) }; }
  readout() { return [['Temperature', this.p.T.toFixed(2)], ['Black minus white', `${num(this.g.m() * 100, 0)}%`]]; }
  draw(c, w, h) {
    const small = h < 380, top = headroom(h), S = Math.min(h - top - (small ? 8 : 24), w * .74), { L, s } = this.g, a = S / L, x0 = w * .06, y0 = top, f = small ? 13 : 16;
    c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(x0, y0, S, S); c.fillStyle = INK; c.beginPath();
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) if (s[y * L + x] > 0) { let e = x; while (e < L && s[y * L + e] > 0) e++; c.rect(x0 + x * a, y0 + y * a, (e - x) * a + .3, a + .3); x = e; }
    c.fill();
    // The magnetisation over the last seconds.
    const gx = x0 + S + (small ? 16 : 22), gw = w - gx - w * .05, Y = m => y0 + S / 2 - m * (S / 2 - (small ? 28 : 40)), r = small ? 9 : 15;
    c.fillStyle = PALE; c.fillRect(gx, y0, gw, S); dashed(c, gx + 6, Y(0), gx + gw - 6, Y(0), 2, .7);
    const n = Math.min(this.log.length, 260), room = gw - r * 1.6;
    if (n > 1) line(c, this.log.map((m, i) => [gx + room - (n - 1 - i) / 259 * (room - 4), Y(m)]), small ? 2.5 : 3.5);
    dot(c, gx + room, Y(this.g.m()), r, { lx: -1, blink: this.t % 4 > 3.85 });
    const wide = gw > 150; text(c, wide ? 'all black (up)' : 'black', gx + 6, y0 + 10, { size: f, align: 'left' }); text(c, wide ? 'all white (down)' : 'white', gx + 6, y0 + S - 9, { size: f, align: 'left' });
  }
}
