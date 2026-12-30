import { Sim, INK, PALE, clamp, disc, dot, due, headroom, randn, text } from '../../../js/core/sim.js';
import { arrow, num } from './kit.js';

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const AXES = [['+x', [1, 0, 0]], ['−x', [-1, 0, 0]], ['+y', [0, 1, 0]], ['−y', [0, -1, 0]], ['+z', [0, 0, 1]], ['−z', [0, 0, -1]]];
/** Force per charge in kV/m on a probe with velocity beta (in units of c). B is given as cB in kV/m. */
export const push = (E, B, beta) => cross(beta, B).map((v, i) => v + E[i]);
const NOISE = .12;

export default class Probe extends Sim {
  static defaults = { dir: 0, beta: .5, run: false, secret: { E: [1.5, -1, 1.2], B: [.5, 1, .6] } };
  static controls = {
    run: { type: 'toggle', label: 'Fire probes and average' },
    dir: { type: 'range', label: 'Direction of flight', min: 0, max: 5, step: 1, fmt: v => AXES[v][0] },
    beta: { type: 'range', label: 'Speed', min: .4, max: .8, step: .05, fmt: v => `${v.toFixed(2)} c` },
  };
  init() { this.t = 0; this.clear(); }
  clear() { this.n = 0; this.sum = [0, 0, 0]; }
  changed(c) { if (c.dir || c.beta || c.secret) this.clear(); }
  step(dt) { this.t += dt; if (!this.p.run) return; const k = due(this, 250, dt); if (!k) return; const { E, B } = this.p.secret, f = push(E, B, AXES[this.p.dir][1].map(v => v * this.p.beta)); this.n += k; for (let i = 0; i < 3; i++) this.sum[i] += k * f[i] + Math.sqrt(k) * NOISE * randn(); }
  mean() { return this.n ? this.sum.map(v => v / this.n) : null; }
  readout() { const m = this.mean(); return [['F/q along x, y, z', m ? m.map(v => num(v, 2)).join(', ') : '–'], ['Probes', String(this.n)]]; }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, u = Math.min(w * .085, H * .15), x = w * .25, y = top + H * .56, at = ([a, b, z]) => [x + u * (b - a * .62), y + u * (a * .5 - z)], m = this.mean();
    c.globalAlpha = .45; for (const [v, name] of [[[3.1, 0, 0], 'x'], [[0, 2.9, 0], 'y'], [[0, 0, 2.9], 'z']]) { arrow(c, x, y, ...at(v), 3); const [a, b] = at(v.map(q => q * 1.13)); text(c, name, a, b, { size: 16 }); } c.globalAlpha = 1;
    const d = AXES[this.p.dir][1], s = ((this.t * .6 * (this.p.beta + .3)) % 1) * 5 - 2.5; c.strokeStyle = '#fff'; c.lineWidth = 3; c.setLineDash([2, 8]); c.lineCap = 'round'; c.beginPath(); c.moveTo(...at(d.map(v => v * -2.5))); c.lineTo(...at(d.map(v => v * 2.5))); c.stroke(); c.setLineDash([]); c.lineCap = 'butt';
    if (m) arrow(c, x, y, ...at(m), 8);
    dot(c, ...at(d.map(v => v * (this.p.run ? s : -2.5))), clamp(u * .3, 9, 17), { lx: d[1] || -d[0], ly: -d[2] });
    // The three parts of the force as bars.
    const bx = w * .62, bw = w * .33, mid = bx + bw / 2; ['x', 'y', 'z'].forEach((n, i) => { const by = top + H * (.22 + .27 * i), q = clamp(H * .09, 10, 30); c.fillStyle = PALE; c.fillRect(bx, by - q, bw, 2 * q); if (m) { const L = clamp(m[i] / 4, -1, 1) * bw / 2; c.fillStyle = INK; c.fillRect(Math.min(mid, mid + L), by - q * .6, Math.abs(L), q * 1.2); } c.fillStyle = INK; c.fillRect(mid - 1, by - q, 2, 2 * q); text(c, n, bx - 12, by, { size: 16 }); });
  }
}
