import { Sim, INK, PALE, TAU, clamp, disc, dot, headroom, text } from '../../../js/core/sim.js';
import { num, trace } from './kit.js';

/* A pendulum in units with g/l = 1 and m l² = 1: H = p²/2 − cos q. */
export const H = (q, p) => p * p / 2 - Math.cos(q);
/** One Runge–Kutta step for a point, with friction g. */
export function go(q, p, h, g = 0) {
  const a = p, A = -Math.sin(q) - g * p, b = p + h / 2 * A, B = -Math.sin(q + h / 2 * a) - g * b, c = p + h / 2 * B, C = -Math.sin(q + h / 2 * b) - g * c, d = p + h * C, D = -Math.sin(q + h * c) - g * d;
  return [q + h / 6 * (a + 2 * b + 2 * c + d), p + h / 6 * (A + 2 * B + 2 * C + D)];
}
export function area(pts) { let s = 0; for (let i = 0; i < pts.length; i++) { const [a, b] = pts[i], [c, d] = pts[(i + 1) % pts.length]; s += a * d - c * b; } return Math.abs(s) / 2; }
export const ring = (q, p, r = .45, n = 400) => Array.from({ length: n }, (_, i) => [q + r * Math.cos(i / n * TAU), p + r * Math.sin(i / n * TAU)]);
/** Moves the outline of a crowd, and adds points where it is stretched. */
export function advance(pts, h, g) {
  const out = pts.map(([q, p]) => go(q, p, h, g)); if (out.length > 3000) return out;
  const fine = []; out.forEach((a, i) => { const b = out[(i + 1) % out.length]; fine.push(a); if (Math.hypot(a[0] - b[0], a[1] - b[1]) > .05) fine.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); }); return fine;
}
const END = 24, SPEED = 1.5, PM = 2.7;

/** The phase space of a pendulum: angle across, momentum up. A crowd of states moves through it. */
export default class Flow extends Sim {
  static defaults = { q0: 0, p0: 1, g: 0, crowd: false };
  static controls = {
    p0: { type: 'range', label: 'Push at the start', min: -2.5, max: 2.5, step: .05, fmt: v => num(v) },
    q0: { type: 'range', label: 'Angle at the start', min: -3, max: 3, step: .05, fmt: v => `${num(v * 180 / Math.PI, 0)}°` },
    g: { type: 'range', label: 'Friction', min: 0, max: .3, step: .01, fmt: v => v.toFixed(2) },
    go: { type: 'action', label: 'Let the crowd go' },
  };
  init() { this.clock = 0; this.reset(); }
  reset() { const { q0, p0, crowd } = this.p; this.t = 0; this.pt = [q0, p0]; this.trail = []; this.pts = crowd ? ring(q0, p0) : []; this.first = crowd ? area(this.pts) : 1; this.size = 1; this.on = !crowd; }
  begin() { this.reset(); }
  changed(c) { if (c.q0 || c.p0 || c.g || c.crowd) { const on = this.on && this.t > 0 && c.g && !c.q0 && !c.p0 && !c.crowd; if (!on) this.reset(); } }
  warm() { this.auto = true; this.on = true; }
  get busy() { return this.p.crowd && this.on; }
  act(k) { if (k === 'go') { this.reset(); this.on = true; } }
  drag(px, py, w, h) { const g = this.geo(w, h); this.set({ q0: Math.round(clamp((px - g.cx) / g.ux, -3, 3) * 20) / 20, p0: Math.round(clamp((g.cy - py) / g.uy, -2.5, 2.5) * 20) / 20 }); }
  step(dt) {
    this.clock += dt; if (!this.on) { if (this.auto) this.act('go'); return; }
    const n = 3, h = dt * SPEED / n;
    for (let i = 0; i < n; i++) { this.pt = go(...this.pt, h, this.p.g); if (this.p.crowd) this.pts = advance(this.pts, h, this.p.g); }
    this.t += dt * SPEED; if (this.p.crowd) { this.size = area(this.pts) / this.first; if (this.t > END) this.on = false; }
    this.trail.push([...this.pt]); if (this.trail.length > 300) this.trail.shift();
  }
  metrics() { return { ...this.p, t: this.t, H: H(this.p.q0, this.p.p0), size: this.size }; }
  readout() { return this.p.crowd ? [['Area of the patch', `${(this.size * 100).toFixed(0)}%`], ['Time', this.t.toFixed(1)]] : [['Angle', `${num(((this.pt[0] + Math.PI) % TAU + TAU) % TAU * 180 / Math.PI - 180, 0)}°`], ['Momentum', num(this.pt[1])]]; }
  geo(w, h) { const top = headroom(h), T = h - top, mw = w * .75; return { top, T, mw, cx: mw / 2, cy: top + T * .5, ux: mw / TAU, uy: T * .5 / PM }; }
  draw(c, w, h) {
    const { top, T, mw, cx, cy, ux, uy } = this.geo(w, h), X = q => cx + q * ux, Y = p => cy - p * uy, wrap = q => ((q + Math.PI) % TAU + TAU) % TAU - Math.PI;
    c.save(); c.beginPath(); c.rect(0, top, mw, T); c.clip(); c.fillStyle = PALE; c.fillRect(0, top, mw, T);
    // Lines of equal energy. The bold one divides swinging from going round.
    for (const E of [-.7, -.1, .5, 1, 1.8, 2.9]) for (const s of [1, -1]) { c.strokeStyle = INK; c.globalAlpha = E === 1 ? .6 : .28; c.lineWidth = E === 1 ? 3 : 2; c.beginPath(); let pen = false; for (let i = 0; i <= 160; i++) { const q = -Math.PI + TAU * i / 160, v = 2 * (E + Math.cos(q)); if (v < 0) { if (pen) c.lineTo(X(q), cy); pen = false; continue; } if (!pen && i) c.moveTo(X(q - TAU / 160), cy); c.lineTo(X(q), Y(s * Math.sqrt(v))); pen = true; } c.stroke(); }
    c.globalAlpha = 1; c.fillStyle = INK; c.fillRect(0, cy - 1, mw, 2);
    if (this.pts.length) { let lo = 1e9, hi = -1e9; for (const [q] of this.pts) { if (q < lo) lo = q; if (q > hi) hi = q; } c.fillStyle = INK; for (let k = Math.floor((lo + Math.PI) / TAU); k <= Math.floor((hi + Math.PI) / TAU); k++) { c.beginPath(); for (const [q, p] of this.pts) c.lineTo(X(q - k * TAU), Y(p)); c.fill('evenodd'); } }
    else { let run = []; for (const [q, p] of this.trail) { const x = X(wrap(q)); if (run.length && Math.abs(x - run.at(-1)[0]) > mw / 2) { trace(c, run, { width: 4 }); run = []; } run.push([x, Y(p)]); } trace(c, run, { width: 4 }); }
    const r = clamp(T * .05, 9, 18), [q, p] = this.pt; dot(c, X(wrap(q)), Y(p), r, this.pts.length ? { fill: '#fff', eye: INK } : { lx: Math.sign(p) * .7, blink: this.clock % 4 > 3.85 }); c.restore();
    text(c, 'angle', mw - 8, cy + 13, { size: 13, align: 'right' }); text(c, 'momentum', cx + 6, top + 12, { size: 13, align: 'left' });
    // The pendulum that the marked state stands for.
    const x = w * .875, L = Math.min(w * .085, T * .3), y = cy, bx = x + Math.sin(q) * L, by = y + Math.cos(q) * L; c.strokeStyle = INK; c.lineWidth = 2; c.globalAlpha = .4; c.setLineDash([2, 7]); c.beginPath(); c.arc(x, y, L, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    text(c, 'pendulum', x, Math.min(h - 10, y + L + clamp(L * .3, 9, 20) + 14), { size: 13 });
    trace(c, [[x, y], [bx, by]], { width: 5 }); disc(c, x, y, 5); dot(c, bx, by, clamp(L * .3, 9, 20), { lx: clamp(p * Math.cos(q), -1, 1), ly: clamp(-p * Math.sin(q), -1, 1) });
  }
}
