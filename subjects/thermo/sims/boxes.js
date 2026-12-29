import { Sim, INK, PALE, TAU, clamp, dot, headroom, text } from '../../../js/core/sim.js';

export const KINDS = ['Ordinary balls', 'Bosons', 'Fermions'];
/** Equally likely states of two particles in two boxes, as [how many left, weight]. */
export const states = kind => (kind === 0 ? [[2, 1], [1, 2], [0, 1]] : kind === 1 ? [[2, 1], [1, 1], [0, 1]] : [[1, 1]]);
export const sharing = kind => { const s = states(kind), all = s.reduce((a, x) => a + x[1], 0); return s.reduce((a, [n, w]) => a + (n !== 1) * w, 0) / all; };

/** Two particles land in two boxes, again and again. */
export default class Boxes extends Sim {
  static defaults = { kind: 0, run: false };
  static controls = {
    run: { type: 'toggle', label: 'Keep throwing' },
    kind: { type: 'range', label: 'Kind of particle', min: 0, max: 2, step: 1, fmt: v => KINDS[v] },
  };
  init() { this.t = 0; this.clear(); }
  clear() { this.n = [0, 0, 0]; this.total = 0; this.left = null; this.since = 9; this.acc = 0; }
  changed(c) { if (c.kind) this.clear(); }
  begin() { this.clear(); }
  warm() { this.p.run = true; for (let i = 0; i < 40; i++) this.throw(); }
  throw() {
    const s = states(this.p.kind); let q = Math.random() * s.reduce((a, x) => a + x[1], 0);
    const [left] = s.find(([, w]) => (q -= w) < 0) ?? s[0]; this.left = left; this.n[left]++; this.total++; this.since = 0;
    this.tilt = Math.random() * TAU; this.swap = Math.random() < .5;
  }
  step(dt) {
    this.t += dt; this.since += dt; if (!this.p.run) return;
    // Slow at first, so that you can follow single throws.
    this.acc += dt * (this.total < 8 ? 2.2 : this.total < 40 ? 8 : 60); while (this.acc > 1) { this.acc--; this.throw(); }
  }
  metrics() { return { ...this.p, total: this.total, share: this.total ? 1 - this.n[1] / this.total : 0 }; }
  readout() { const m = this.metrics(); return [['Kind', KINDS[this.p.kind]], ['Sharing a box', m.total ? `${Math.round(m.share * 100)}%` : '–'], ['Throws', m.total.toLocaleString('en')]]; }
  draw(c, w, h) {
    const small = h < 380, f = small ? 13 : 17, top = headroom(h) + 4, H = h - top, wide = small, s = wide ? Math.min(H - 14, w * .2) : Math.min(H * .42, w * .36), y0 = wide ? top + (H - s) / 2 - 2 : top + 4, gap = s * .12;
    const x0 = wide ? w * .06 : (w - 2 * s - gap) / 2, lw = small ? 4 : 7, k = this.p.kind;
    for (let i = 0; i < 2; i++) { const x = x0 + i * (s + gap); c.fillStyle = PALE; c.fillRect(x, y0, s, s); c.strokeStyle = INK; c.lineWidth = lw; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y0 + s); c.lineTo(x + s, y0 + s); c.lineTo(x + s, y0); c.stroke(); }
    const r = s * .15, drop = (this.total > 40 ? 0 : 1 - clamp(this.since * 6, 0, 1)) * s * .25, put = (box, side, i) => dot(c, x0 + box * (s + gap) + s / 2 + side * r * 1.25, y0 + s - r - lw - drop, r, { ly: 1, ...(k === 0 && i ? { fill: '#fff', eye: INK } : {}) });
    if (this.left === null) { put(0, 0, 0); put(1, 0, 1); }
    else if (this.left === 1) { put(this.swap && k === 0 ? 1 : 0, 0, 0); put(this.swap && k === 0 ? 0 : 1, 0, 1); } else { const b = this.left === 2 ? 0 : 1; put(b, -1, 0); put(b, 1, 1); }
    // Tallies for the three outcomes.
    const bx = wide ? x0 + 2 * s + gap + w * .06 : x0, bw = wide ? w * .95 - bx : 2 * s + gap, by = wide ? top + 6 : y0 + s + H * .1, bh = (wide ? H - 14 : h - by - H * .06) / 3;
    [['both left', 2], ['one each', 1], ['both right', 0]].forEach(([name, n], i) => {
      const y = by + i * bh, share = this.total ? this.n[n] / this.total : 0, lab = wide ? 76 : 110;
      text(c, name, bx, y + bh / 2, { size: f, align: 'left' }); c.fillStyle = PALE; c.fillRect(bx + lab, y + bh * .14, bw - lab, bh * .72); c.fillStyle = INK; c.fillRect(bx + lab, y + bh * .14, (bw - lab) * share, bh * .72);
    });
  }
}
