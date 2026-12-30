import { Sim, INK, PALE, TAU, clamp, disc, dot, headroom, text } from '../../../js/core/sim.js';
import { big } from './kit.js';

/** Chance that all N wandering particles are in the left half at one moment. */
export const allLeft = N => 2 ** -N;
const TURN = .5; // mean time between random turns, which stand for hits by unseen molecules

/** N independent particles wander through a box. They all start on the left. */
export default class Mixing extends Sim {
  static defaults = { N: 40, speed: 1, mixed: false }; // mixed: start spread over the whole box
  static controls = {
    reset: { type: 'action', label: 'Put them all back' },
    N: { type: 'range', label: 'Number of drops', min: 2, max: 100, step: 1, fmt: v => String(v) },
    speed: { type: 'range', label: 'Speed of time', min: 1, max: 12, step: 1, fmt: v => `${v}×` },
  };
  init() { this.t = 0; this.fill(); }
  changed(c) { if (c.N || c.mixed) this.fill(); }
  begin() { this.fill(); }
  warm() { this.fill(); for (let i = 0; i < 60; i++) this.move(.03); }
  act(k) { if (k === 'reset') this.fill(); }
  fill() {
    this.q = Array.from({ length: this.p.N }, () => { const a = TAU * Math.random(); return { x: (this.p.mixed ? 1 : .5) * Math.random(), y: Math.random(), a, look: a }; });
    this.age = this.back = 0; this.out = this.home = false;
  }
  move(dt) {
    this.age += dt;
    for (const p of this.q) {
      if (Math.random() < dt / TURN) p.a = TAU * Math.random();
      p.x += Math.cos(p.a) * dt * .55; p.y += Math.sin(p.a) * dt * .8;
      if (p.x < 0 || p.x > 1) { p.x = clamp(p.x < 0 ? -p.x : 2 - p.x, 0, 1); p.a = Math.PI - p.a; }
      if (p.y < 0 || p.y > 1) { p.y = clamp(p.y < 0 ? -p.y : 2 - p.y, 0, 1); p.a = -p.a; }
    }
    const n = this.left();
    if (n <= this.p.N / 2) this.out = true;
    this.home = n === this.p.N;
    if (this.home && this.out) { this.back++; this.out = false; this.flash = this.t; }
  }
  step(dt) { this.t += dt; const n = Math.ceil(this.p.speed); for (let i = 0; i < n; i++) this.move(dt * this.p.speed / n); }
  left() { let n = 0; for (const p of this.q) if (p.x < .5) n++; return n; }
  metrics() { return { ...this.p, left: this.left(), back: this.back, age: this.age }; }
  readout() { return [['In the left half', `${this.left()} of ${this.p.N}`], ['Odds of all at once', `1 in ${big(this.p.N * Math.LN2)}`]]; }
  draw(c, w, h) {
    const top = headroom(h) + 4, x0 = w * .06, ww = w * .88, f = h < 380 ? 13 : 17, hh = h - top - f * 2, N = this.p.N;
    const r = clamp(Math.sqrt(ww * hh / N) * .2, 5, Math.min(26, hh * .1)), lit = this.t - (this.flash ?? -9) < 1.2;
    c.fillStyle = lit ? '#fff' : PALE; c.fillRect(x0, top, ww / 2, hh);
    c.strokeStyle = INK; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeRect(x0, top, ww, hh);
    c.save(); c.setLineDash([3, 10]); c.lineCap = 'round'; c.lineWidth = 3; c.beginPath(); c.moveTo(x0 + ww / 2, top + 8); c.lineTo(x0 + ww / 2, top + hh - 6); c.stroke(); c.restore();
    for (const p of this.q) {
      const x = x0 + 4 + r + p.x * (ww - 8 - 2 * r), y = top + 4 + r + p.y * (hh - 8 - 2 * r);
      if (N <= 12) dot(c, x, y, r, { lx: Math.cos(p.a), ly: Math.sin(p.a) }); else disc(c, x, y, r);
    }
    text(c, 'left half', x0 + ww * .25, top + hh + f, { size: f }); text(c, 'right half', x0 + ww * .75, top + hh + f, { size: f });
    if (lit) text(c, this.home ? 'All back' : 'All were back', x0 + ww * .25, top + clamp(h * .05, 15, 34), { size: clamp(h * .05, 16, 30), weight: 700 });
  }
}
