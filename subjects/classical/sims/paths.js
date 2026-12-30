import { Sim, INK, PALE, clamp, dot, headroom, lerp, text } from '../../../js/core/sim.js';
import { G, num, trace } from './kit.js';

const N = 24, T = 2, D = T / N, TOP = 11; // knots, seconds, seconds per hop, metres shown
/** Action per kg of a path made of straight hops between equally spaced heights. Exact for such a path. */
export function action(y, dt = D) {
  let s = 0; for (let i = 1; i < y.length; i++) { const v = (y[i] - y[i - 1]) / dt; s += (v * v / 2 - G * (y[i] + y[i - 1]) / 2) * dt; } return s;
}
export const arch = (h, skew, n = N) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return i === 0 || i === n ? 0 : 4 * h * u * (1 - u) + skew * Math.sin(2 * Math.PI * u); });
export const BEST = G * T * T / 8;
export const LOWEST = action(arch(BEST, 0));

/** Every flight from hand to hand in two seconds, with its action. */
export default class Paths extends Sim {
  static defaults = { h: 0, skew: 0, real: false };
  static controls = {
    h: { type: 'range', label: 'Height of the arch', min: 0, max: 10, step: .1, fmt: v => `${v.toFixed(1)} m` },
    skew: { type: 'range', label: 'Lean', min: -4, max: 4, step: .1, fmt: v => num(v, 1) },
    real: { type: 'toggle', label: 'Show a real thrown ball' },
    relax: { type: 'action', label: 'Slide to a lower action' },
  };
  init() { this.t = 0; this.y = arch(0, 0); this.down = 0; }
  /** A new height or lean always gives a clean arch, even if the path was dragged out of shape before. */
  set(params) { super.set(params); if ('h' in params || 'skew' in params) { this.y = arch(this.p.h, this.p.skew); this.down = 0; } }
  begin() { this.down = 0; }
  get busy() { return this.down > 0; }
  act(k) { if (k === 'relax') this.down = 6; }
  step(dt) {
    this.t += dt;
    if (this.down <= 0) return;
    // Steepest descent on the action, taken implicitly so that it is stable (a tridiagonal solve).
    this.down -= dt; const r = dt * 1.2 / D / D, a = [], b = []; let pa = 0, pb = 0;
    for (let i = 1; i < N; i++) { const m = 1 + 2 * r - r * pa; pa = a[i] = r / m; pb = b[i] = (this.y[i] + dt * 1.2 * G + r * pb) / m; }
    for (let i = N - 1, n = 0; i > 0; i--) n = this.y[i] = b[i] + a[i] * n;
    this.sync();
  }
  sync() { this.p.h = Math.round(clamp(this.y[N / 2], 0, 10) * 10) / 10; this.p.skew = Math.round(clamp((this.y[N / 4] - this.y[3 * N / 4]) / 2, -4, 4) * 10) / 10; }
  metrics() { const S = action(this.y); return { ...this.p, S, over: S - LOWEST, off: Math.max(...this.y.map((v, i) => Math.abs(v - arch(BEST, 0)[i]))) }; }
  readout() { return [['Action of this flight, per kg', num(action(this.y), 1)]]; }
  geo(w, h) { const top = headroom(h), H = h - top - (h - top > 150 ? 20 : 0); return { x0: w * .08, x1: w * .92, ground: top + H * .64, u: H * .62 / TOP, mid: top + H * .86, H }; }
  drag(px, py, w, h, start) {
    const g = this.geo(w, h), at = clamp((px - g.x0) / (g.x1 - g.x0), 0, 1) * N; this.down = 0;
    if (start) this.held = clamp(Math.round(at), 1, N - 1);
    const want = clamp((g.ground - py) / g.u, 0, TOP), d = want - this.y[this.held];
    // The path is elastic: neighbours follow, the two hands stay put.
    for (let i = 1; i < N; i++) { const reach = i < this.held ? i / this.held : (N - i) / (N - this.held); this.y[i] = clamp(this.y[i] + d * Math.min(1, reach * 1.6) * Math.exp(-(((i - this.held) / 6) ** 2)), 0, TOP); }
    this.y[this.held] = want; this.sync();
  }
  draw(c, w, h) {
    const { x0, x1, ground, u, mid, H } = this.geo(w, h), X = i => lerp(x0, x1, i / N), Y = v => ground - v * u, y = this.y;
    c.fillStyle = INK; c.fillRect(0, ground, w, 3);
    // Action per moment: motion minus height. Bars above the line raise the action, bars below lower it.
    const s = H * .135 / 104;
    for (let i = 0; i < N; i++) { const v = (y[i + 1] - y[i]) / D, L = clamp(v * v / 2 - G * (y[i] + y[i + 1]) / 2, -104, 104); c.fillStyle = L > 0 ? INK : '#fff'; c.fillRect(X(i) + 1, L > 0 ? mid - L * s : mid, X(1) - X(0) - 2, Math.abs(L) * s); }
    c.fillStyle = INK; c.fillRect(x0, mid - 1, x1 - x0, 2);
    if (h - headroom(h) > 150) text(c, 'dark bars raise the action, white bars lower it', w / 2, h - 10, { size: 13 });
    text(c, '0 s', x0, ground + 14, { size: 13 }); text(c, '2 s', x1, ground + 14, { size: 13 }); text(c, 'time', (x0 + x1) / 2, ground + 14, { size: 13 }); text(c, 'height', x0 - 8, headroom(h) + 8, { size: 13, align: 'left' });
    if (this.p.real) trace(c, arch(BEST, 0).map((v, i) => [X(i), Y(v)]), { width: 14, color: PALE });
    trace(c, y.map((v, i) => [X(i), Y(v)]), { width: 5 });
    const q = (this.t / T) % 1.25, r = clamp(H * .055, 10, 22), f = clamp(q, 0, 1) * N, i = Math.min(N - 1, Math.floor(f)), val = arr => lerp(arr[i], arr[i + 1], f - i);
    if (this.p.real) { c.fillStyle = '#fff'; c.beginPath(); c.arc(X(f), Y(val(arch(BEST, 0))) - r, r * 1.4, 0, 7); c.fill(); }
    dot(c, X(f), Y(val(y)) - r, r, { lx: 1, ly: clamp((y[i] - y[i + 1]) * 2, -1, 1), blink: this.t % 4 > 3.85 });
  }
}
