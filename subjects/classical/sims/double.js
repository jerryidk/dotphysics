import { Sim, INK, PALE, clamp, disc, dot, headroom, text } from '../../../js/core/sim.js';
import { G, rk4, trace } from './kit.js';

const ARM = .5; // metres, both arms. Equal masses at the two ends.
const g = G / ARM, D = Math.PI / 180;
/** Double pendulum: angles a, b from straight down, and their rates u, v. */
export const spin = ([a, b, u, v]) => {
  const d = a - b, s = Math.sin(d), k = Math.cos(d), q = 2 - k * k;
  return [u, v, (-2 * g * Math.sin(a) + g * Math.sin(b) * k - s * (v * v + u * u * k)) / q, (2 * s * (u * u + g * Math.cos(a)) + v * v * s * k) / q];
};
export const energy = ([a, b, u, v]) => u * u + v * v / 2 + u * v * Math.cos(a - b) - g * (2 * Math.cos(a) + Math.cos(b));
const tip = ([a, b]) => [Math.sin(a) + Math.sin(b), Math.cos(a) + Math.cos(b)];
export const gap = (s, q) => { const [a, b] = tip(s), [c, d] = tip(q); return Math.hypot(a - c, b - d); };
const H = .0025, APART = .5, LONG = 24;
export const start = (angle, digits) => [[angle * D, angle * D, 0, 0], [(angle + 10 ** -digits) * D, angle * D, 0, 0]];
/** Seconds until the two pendulums are half an arm apart. */
export function agree(angle, digits, max = 60) { let [s, q] = start(angle, digits), t = 0; while (t < max && gap(s, q) < APART) { s = rk4(spin, s, H); q = rk4(spin, q, H); t += H; } return t; }
export const off = d => (d ? `0.${'0'.repeat(d - 1)}1°` : '1°');

/** Two double pendulums whose starts differ by a hair. */
export default class Double extends Sim {
  static defaults = { angle: 20, digits: 1 };
  static controls = {
    angle: { type: 'range', label: 'Lift both arms to', min: 20, max: 150, step: 5, fmt: v => `${v}°` },
    digits: { type: 'range', label: 'Starting difference', min: 0, max: 8, step: 1, fmt: off },
    go: { type: 'action', label: 'Let go' },
  };
  init() { this.clock = 0; this.tries = {}; this.reset(); }
  reset() { [this.s, this.q] = start(this.p.angle, this.p.digits); this.t = 0; this.on = false; this.split = null; this.trail = []; this.trail2 = []; this.acc = 0; }
  begin() { this.reset(); }
  changed(c) { if (c.angle) this.tries = {}; if (c.angle || c.digits) this.reset(); }
  warm() { this.auto = true; }
  get busy() { return this.on; }
  act(k) { if (k === 'go') { this.reset(); this.on = true; } }
  step(dt) {
    this.clock += dt; if (!this.on) { if (this.auto && !this.split) this.act('go'); else if (this.auto && this.clock - this.ended > 2) this.act('go'); return; }
    for (this.acc += dt; this.acc > H; this.acc -= H) { this.s = rk4(spin, this.s, H); this.q = rk4(spin, this.q, H); this.t += H; if (!this.split && gap(this.s, this.q) > APART) { this.split = this.t; this.tries[this.p.digits] = this.t; } }
    this.trail.push(tip(this.s)); this.trail2.push(tip(this.q)); if (this.trail.length > 70) { this.trail.shift(); this.trail2.shift(); }
    if (this.t > LONG || (this.split && this.t > this.split + 4)) { this.on = false; this.ended = this.clock; }
  }
  metrics() { return { ...this.p, t: this.t, split: this.split, gap: gap(this.s, this.q) }; }
  readout() { return [['Time', `${this.t.toFixed(1)} s`], ['Stayed together for', this.split ? `${this.split.toFixed(1)} s` : this.t ? `> ${Math.floor(this.t)} s` : '–']]; }
  drag(px, py, w, h) { const g = this.geo(w, h); if (!this.on) this.set({ angle: Math.round(clamp(Math.abs(Math.atan2(px - g.x, py - g.y)) / D, 20, 150) / 5) * 5 }); }
  geo(w, h) { const top = headroom(h), T = h - top; return { top, T, x: w / 2, y: top + T * .38, u: Math.min(T * .2, w * .2), bar: Math.min(top + T * .9, h - 25) }; }
  draw(c, w, h) {
    const { T, x, y, u, bar } = this.geo(w, h), at = ([a, b]) => [x + a * u, y + b * u], r = clamp(u * .2, 8, 20);
    trace(c, this.trail2.map(at), { width: 2, color: '#fff' }); trace(c, this.trail.map(at), { width: 2, alpha: .6 });
    const arm = (s, color, lead) => { const e = at([Math.sin(s[0]), Math.cos(s[0])]), f = at(tip(s)); trace(c, [[x, y], e, f], { width: clamp(u * .09, 4, 9), color }); disc(c, ...e, r * .7, color); if (lead) dot(c, ...f, r, { lx: clamp(s[3] * Math.cos(s[1]) / 3, -1, 1), ly: clamp(-s[3] * Math.sin(s[1]) / 3, -1, 1), blink: this.clock % 4 > 3.85 }); else dot(c, ...f, r, { fill: '#fff', eye: INK }); };
    arm(this.q, '#fff'); arm(this.s, INK, true); disc(c, x, y, 5);
    // How long each precision kept the two together. Each tenfold step is one more mark.
    const x0 = w * .06, ww = w * .88, X = t => x0 + ww * t / LONG; c.fillStyle = PALE; c.fillRect(x0, bar - 5, ww, 10); c.fillStyle = INK; c.fillRect(x0, bar - 5, Math.max(0, X(this.split ?? this.t) - x0), 10);
    for (const s of [0, 6, 12, 18, 24]) text(c, s === 24 ? '24 s' : String(s), X(s), bar + 15, { size: 13 });
    let last = -99, up = 0; for (const [d, t] of Object.entries(this.tries).sort((a, b) => a[1] - b[1])) { const px = X(t); up = px - last < 62 ? (up + 1) % 3 : 0; last = px; c.fillStyle = INK; c.fillRect(px - 1.5, bar - 11 - up * 15, 3, 16 + up * 15); text(c, off(+d), px + 5, bar - 15 - up * 15, { size: 13, align: 'left' }); }
  }
}
