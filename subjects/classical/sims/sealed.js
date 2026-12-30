import { Sim, INK, PALE, clamp, disc, dot, headroom, text } from '../../../js/core/sim.js';
import { trace } from './kit.js';

/* Mass 1 in V = a|x|ⁿ, let go at x = 1 with a = 1. */
export const V = (x, a, n) => a * Math.abs(x) ** n;
export const force = (x, a, n) => -Math.sign(x) * n * a * Math.abs(x) ** (n - 1);
/** Moves the particle by time T while ln a changes at the given rate. Velocity Verlet. */
export function carry(s, T, n, rate = 0, h = .002) { const N = Math.max(1, Math.round(T / h)), d = T / N; let { x, v, a } = s; for (let i = 0; i < N; i++) { v += d / 2 * force(x, a, n); x += d * v; a *= Math.exp(rate * d); v += d / 2 * force(x, a, n); } return { x, v, a }; }
const RATE = .05, SPEED = 9, TOP = 64;

/** A particle on an unknown spring, in a closed box. Only a knob and an energy meter stick out. */
export default class Sealed extends Sim {
  static defaults = { a: 1, slow: true, secret: { n: 4 } };
  static controls = {
    slow: { type: 'toggle', label: 'Motor turns the knob slowly' },
    a: { type: 'range', label: 'Stiffness a, on the knob', min: 1, max: TOP, step: 1, fmt: v => `${v}×` },
    reset: { type: 'action', label: 'Start again at a = 1' },
  };
  init() { this.clock = 0; this.s = { x: 1, v: 0, a: 1 }; this.log = []; }
  changed(c) { if (c.secret) this.init(); }
  act(k) { if (k === 'reset') { this.p.a = 1; this.s = { x: 1, v: 0, a: 1 }; this.log = []; } }
  get E() { return this.s.v ** 2 / 2 + V(this.s.x, this.s.a, this.p.secret.n); }
  step(dt) {
    this.clock += dt; const n = this.p.secret.n, gap = Math.log(this.p.a / this.s.a);
    if (!this.p.slow && gap) this.s.a = this.p.a;
    const T = dt * SPEED, rate = this.p.slow && gap ? Math.sign(gap) * RATE : 0, on = Math.min(T, Math.abs(gap) / RATE), was = Math.sign(this.s.x);
    if (rate) { this.s = carry(this.s, on, n, rate); if (on < T) this.s = { ...carry(this.s, T - on, n), a: this.p.a }; } else this.s = carry(this.s, T, n);
    if (Math.sign(this.s.x) !== was) this.blip = 1; this.blip = Math.max(0, (this.blip ?? 0) - dt * 6);
    const l = this.log.at(-1); if (!l || Math.abs(Math.log(this.s.a / l[0])) > .04 || Math.abs(this.E / l[1] - 1) > .03) this.log.push([this.s.a, this.E]); if (this.log.length > 400) this.log.shift();
  }
  readout() { return [['Stiffness now', `${this.s.a.toFixed(2)}×`], ['Energy', this.E.toFixed(3)]]; }
  drag(px, py, w, h) { const g = this.geo(w, h); this.set({ a: Math.round(clamp(TOP ** ((px - g.x0) / g.ww), 1, TOP)) }); }
  geo(w, h) { const top = headroom(h), H = h - top; return { top, H, x0: w * .52, ww: w * .42, y1: top + H * .86, hh: H * .8 }; }
  draw(c, w, h) {
    const { top, H, x0, ww, y1, hh } = this.geo(w, h), bw = Math.min(w * .36, H * .72), bx = w * .05, by = top + H * .5 - bw / 2;
    c.fillStyle = INK; c.beginPath(); c.roundRect(bx, by, bw, bw, 14); c.fill(); text(c, 'sealed', bx + bw / 2, by + 18, { size: 14, fill: '#fff' });
    const kx = bx + bw / 2, ky = by + bw * .55, r = bw * .24, f = -Math.PI * .75 + Math.PI * 1.5 * Math.log(this.s.a) / Math.log(TOP); disc(c, kx, ky, r, '#fff'); trace(c, [[kx, ky], [kx + Math.sin(f) * r * .8, ky - Math.cos(f) * r * .8]], { width: clamp(r * .16, 4, 9) }); text(c, 'a', kx, ky + r + 13, { size: 15, fill: '#fff' });
    disc(c, bx + bw - 18, by + 18, 7, this.blip ? '#fff' : 'rgba(255,255,255,.25)');
    // Energy against stiffness, as far as the player has gone.
    c.fillStyle = PALE; c.fillRect(x0, y1 - hh, ww, hh); const X = a => x0 + ww * Math.log(a) / Math.log(TOP), Y = E => y1 - hh * clamp(E / 14, 0, 1); trace(c, this.log.map(([a, E]) => [X(a), Y(E)]), { width: 4 }); c.fillStyle = INK; c.fillRect(x0, y1, ww, 2);
    for (const a of [1, 4, 16, 64]) text(c, String(a), X(a), y1 + 13, { size: 13 }); text(c, 'energy', x0 + 8, y1 - hh + 13, { size: 13, align: 'left' }); text(c, 'stiffness a', x0 + ww - 6, y1 - 9, { size: 13, align: 'right' });
    dot(c, X(this.s.a), Y(this.E), clamp(H * .045, 9, 16), { ly: -.5, blink: this.clock % 4 > 3.85 });
  }
}
