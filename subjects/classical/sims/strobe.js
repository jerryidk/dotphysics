import { Sim, INK, TAU, clamp, disc, dot, headroom, text } from '../../../js/core/sim.js';
import { num, trace } from './kit.js';

/* Driven, damped pendulum in units with g/l = 1: θ'' = −sin θ − γθ' + A cos(ωt), with ω = 2/3. */
export const W = 2 / 3, PERIOD = TAU / W;
export const wrap = q => ((q + Math.PI) % TAU + TAU) % TAU - Math.PI;
/** One Runge–Kutta step of [θ, θ', d, d'], where d is a tiny difference to a neighbour, carried along exactly. */
export function push(s, t, h, A, g) {
  const f = ([q, p, d, e], t) => [p, -Math.sin(q) - g * p + A * Math.cos(W * t), e, -Math.cos(q) * d - g * e];
  const [q, p, d, e] = s, a = f(s, t), b = f([q + h / 2 * a[0], p + h / 2 * a[1], d + h / 2 * a[2], e + h / 2 * a[3]], t + h / 2), c = f([q + h / 2 * b[0], p + h / 2 * b[1], d + h / 2 * b[2], e + h / 2 * b[3]], t + h / 2), k = f([q + h * c[0], p + h * c[1], d + h * c[2], e + h * c[3]], t + h);
  return [0, 1, 2, 3].map(i => s[i] + h / 6 * (a[i] + 2 * b[i] + 2 * c[i] + k[i]));
}
const N = 60, DAMP = .5, SKIP = 120, KEEP = 5000, PLO = -1.7, PHI = 2.9;

/** Looks at the pendulum once per push, and marks its state. */
export default class Strobe extends Sim {
  static defaults = { A: 1 };
  static controls = { A: { type: 'range', label: 'Strength of the pushes, A', min: .9, max: 1.5, step: .01, fmt: v => v.toFixed(2) } };
  init() { this.clock = 0; this.reset(); }
  changed(c) { if (c.A) this.reset(); }
  reset() { this.s = [.2, 0, 1, 0]; this.k = 0; this.sum = 0; this.pts = []; this.slow = null; this.count = 0; }
  /** Runs one push. */
  cycle() {
    const h = PERIOD / N; for (let i = 0; i < N; i++) this.s = push(this.s, i * h, h, this.p.A, DAMP);
    const m = Math.hypot(this.s[2], this.s[3]); this.s[0] = wrap(this.s[0]); this.s[2] /= m; this.s[3] /= m; this.k++;
    if (this.k > SKIP) { this.sum += Math.log(m); this.pts.push([this.s[0], this.s[1]]); if (this.pts.length > KEEP) this.pts.shift(); }
  }
  step(dt) {
    this.clock += dt; for (let i = 0; i < 24; i++) this.cycle();
    if (this.pts.length && this.pts.length < 400) { const u = []; for (const p of this.pts.slice(-150)) if (!u.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < .02)) u.push(p); this.count = u.length; this.few = u; }
    // The same pendulum at a pace you can watch.
    this.slow ??= [...this.s]; this.ts = (this.ts ?? 0); for (let i = 0; i < 6; i++) { this.slow = push(this.slow, this.ts, dt * 2.6 / 6, this.p.A, DAMP); this.ts += dt * 2.6 / 6; } this.slow[2] = 1; this.slow[3] = 0; if (this.ts > PERIOD) { this.ts -= PERIOD; this.flash = 1; } this.flash = Math.max(0, (this.flash ?? 0) - dt * 2.5);
  }
  get ready() { return this.pts.length > 150; }
  metrics() { return { A: this.p.A, ready: this.ready, count: this.ready ? this.count : 0, lam: this.pts.length ? this.sum / ((this.k - SKIP) * PERIOD) : 0 }; }
  readout() { const m = this.metrics(); return [['Different dots', !m.ready ? '…' : m.count > 40 ? 'no end' : String(m.count)], ['Exponent λ', m.ready ? num(m.lam) : '…']]; }
  draw(c, w, h) {
    const top = headroom(h), T = h - top, x0 = w * .27, mw = w * .71, H = T * .95, X = q => x0 + (q + Math.PI) / TAU * mw, Y = p => top + H * (1 - (p - PLO) / (PHI - PLO));
    c.fillStyle = INK; c.fillRect(x0, top, mw, H); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(x0, Y(0) - .5, mw, 1); c.fillRect(X(0) - .5, top, 1, H);
    text(c, 'angle', x0 + mw - 8, Y(0) + 12, { size: 13, align: 'right', fill: '#fff' }); text(c, 'momentum', X(0) + 6, top + 11, { size: 13, align: 'left', fill: '#fff' });
    if (this.ready && this.count <= 12) for (const [q, p] of this.few) disc(c, X(q), Y(p), clamp(T * .02, 5, 9), '#fff');
    else { c.fillStyle = '#fff'; const z = w > 500 ? 2 : 1.5; for (const [q, p] of this.pts) c.fillRect(X(q) - z / 2, Y(p) - z / 2, z, z); }
    const s = this.slow ?? this.s, x = w * .135, y = top + T * .42, L = Math.min(w * .095, T * .26), bx = x + Math.sin(s[0]) * L, by = y + Math.cos(s[0]) * L;
    if (this.flash) { c.globalAlpha = this.flash; disc(c, bx, by, L * .55, '#fff'); c.globalAlpha = 1; }
    trace(c, [[x, y], [bx, by]], { width: 5 }); disc(c, x, y, 5); dot(c, bx, by, clamp(L * .28, 9, 20), { lx: clamp(s[1] * Math.cos(s[0]), -1, 1), ly: clamp(-s[1] * Math.sin(s[0]), -1, 1) });
    const f = this.p.A * Math.cos(W * (this.ts ?? 0)); c.fillStyle = '#fff'; c.fillRect(Math.min(x, x + f * w * .07), top + T * .86, Math.abs(f) * w * .07, 10); c.fillStyle = INK; c.fillRect(x - 1, top + T * .86 - 4, 2, 18); text(c, 'push', x, top + T * .86 - 13, { size: 13 });
  }
}
