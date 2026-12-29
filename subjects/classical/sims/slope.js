import { Sim, INK, clamp, dot, headroom, text } from '../../../js/core/sim.js';
import { arrow, num, rk4, trace } from './kit.js';

/* A particle in a double valley: H = p²/2 + q⁴/4 − q²/2. */
export const V = q => q ** 4 / 4 - q * q / 2;
export const energy = (q, p) => p * p / 2 + V(q);
export const grad = (q, p) => [q ** 3 - q, p];
/** Hamilton's equations: the gradient, turned by a quarter turn. */
export const drift = ([q, p]) => { const [a, b] = grad(q, p); return [b, -a]; };
const Q = 1.8, P = 1.25;

export default class Slope extends Sim {
  static defaults = { q: 1.4, p: .6, run: false };
  static controls = {
    q: { type: 'range', label: 'Position q', min: -1.6, max: 1.6, step: .05, fmt: v => num(v) },
    p: { type: 'range', label: 'Momentum p', min: -1.1, max: 1.1, step: .05, fmt: v => num(v) },
    run: { type: 'toggle', label: 'Follow the flow' },
  };
  init() { this.t = 0; this.s = [this.p.q, this.p.p]; }
  changed(c) { if (c.q || c.p || c.run) this.s = [this.p.q, this.p.p]; }
  step(dt) { this.t += dt; if (this.p.run) for (let i = 0; i < 4; i++) this.s = rk4(drift, this.s, dt * .3); }
  metrics() { const [q, p] = this.s, [a, b] = grad(q, p); return { ...this.p, Hq: a, Hp: b, H: energy(q, p), speed: Math.hypot(a, b) }; }
  readout() { const [q, p] = this.s; return [['Energy H', num(energy(q, p))], ['Speed of the flow', Math.hypot(...grad(q, p)).toFixed(2)]]; }
  geo(w, h) { const top = headroom(h), T = h - top; return { top, T, cx: w / 2, cy: top + T * .5, u: Math.min(w * .48 / Q, T * .5 / P) }; }
  drag(px, py, w, h) { const g = this.geo(w, h); this.set({ q: Math.round(clamp((px - g.cx) / g.u, -1.6, 1.6) * 20) / 20, p: Math.round(clamp((g.cy - py) / g.u, -1.1, 1.1) * 20) / 20 }); }
  draw(c, w, h) {
    const { top, T, cx, cy, u } = this.geo(w, h), X = q => cx + q * u, Y = p => cy - p * u, [q, p] = this.s, [a, b] = grad(q, p);
    c.save(); c.beginPath(); c.rect(0, top, w, T); c.clip();
    c.globalAlpha = .3; c.fillStyle = INK; c.fillRect(0, cy - 1, w, 2); c.fillRect(cx - 1, top, 2, T); c.globalAlpha = 1;
    // The line of equal energy through Dot.
    const E = energy(q, p), step = .01; for (const s of [1, -1]) { let run = []; for (let x = -2.2; x <= 2.2; x += step) { const v = 2 * (E - V(x)); if (v < 0) { if (run.length) { run.push([X(x), cy]); trace(c, run, { width: 6, color: '#fff' }); run = []; } } else { if (!run.length) run.push([X(x - step), cy]); run.push([X(x), Y(s * Math.sqrt(v))]); } } trace(c, run, { width: 6, color: '#fff' }); }
    // Darts show the flow everywhere.
    const g = .3; for (let i = -Math.ceil(w / 2 / u / g); i * g * u < w / 2; i++) for (let j = -4; j <= 4; j++) { const x = (i + .5) * g, y = j * g, [d, e] = drift([x, y]), k = Math.hypot(d, e); if (k < .02) continue; const l = clamp(k * .16, .03, .12) * u; c.globalAlpha = .55; arrow(c, X(x) - d / k * l, Y(y) + e / k * l, X(x) + d / k * l, Y(y) - e / k * l, clamp(u * .018, 1.6, 4)); c.globalAlpha = 1; }
    const k = .55 * u, W = clamp(u * .06, 5, 11), lab = (x, y, s) => text(c, s, clamp(x, 34, w - 34), clamp(y, top + 10, h - 10), { size: 15, weight: 700 });
    arrow(c, X(q), Y(p), X(q) + a * k, Y(p) - b * k, W, '#fff'); arrow(c, X(q), Y(p), X(q) + b * k, Y(p) + a * k, W);
    const m = Math.hypot(a, b); if (m > .25) { lab(X(q) + a * k + a / m * 34, Y(p) - b * k - b / m * 16, 'uphill'); lab(X(q) + b * k + b / m * 26, Y(p) + a * k + a / m * 16, 'flow'); }
    dot(c, X(q), Y(p), clamp(u * .1, 9, 20), { lx: m ? b / m : 0, ly: m ? a / m : 0, blink: this.t % 4 > 3.85 }); c.restore();
    for (const [s, x, y, k] of [['position q', 6, cy + 14, 72], ['momentum p', cx + 6, top + 11, 88]]) { c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.roundRect(x, y - 9, k, 18, 9); c.fill(); text(c, s, x + k / 2, y, { size: 13 }); }
  }
}
