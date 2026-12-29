import { Sim, INK, PALE, TAU, clamp, disc, dot, headroom, lerp, text } from '../../../js/core/sim.js';

/*
 * Maxwell's equations in one dimension on a staggered grid (Yee's method). E points up, B points
 * towards you or away. Dot is a sheet of charge that moves up and down. B is stored as cB.
 * 200 cells are 3 m. In one step, 0.025 ns, light in empty space crosses half a cell.
 */
export const SRC = 24, DET = 224, N = 250, NS = .025;
export class Line {
  constructor(eps = 1, link = true) { this.e = new Float64Array(N); this.b = new Float64Array(N); this.eps = eps; this.link = link; this.n = 0; }
  step(push = 0) {
    const { e, b, eps } = this, c = .5 / Math.sqrt(eps), m = (c - 1) / (c + 1), l = e[1], r = e[N - 2], e0 = e[0], eN = e[N - 1];
    for (let i = 0; i < N - 1; i++) b[i] -= .5 * (e[i + 1] - e[i]);             // changing B makes E circle
    if (this.link) for (let i = 1; i < N - 1; i++) e[i] -= .5 * (b[i] - b[i - 1]) / eps; // changing E makes B circle
    for (const d of [-1, 0, 1]) e[SRC + d] += push / eps * (d ? .25 : .5); // twice the current, shared by three cells
    if (this.link) { e[0] = l + m * (e[1] - e0); e[N - 1] = r + m * (e[N - 2] - eN); } // waves leave at the ends
    this.n++;
  }
}

export default class Ripple extends Sim {
  static defaults = { link: true, eps: 1, amp: 1, f: .5, run: false };
  static controls = {
    flick: { type: 'action', label: 'Shake once' },
    run: { type: 'toggle', label: 'Keep shaking' },
    link: { type: 'toggle', label: 'Changing electric fields make magnetic fields' },
    amp: { type: 'range', label: 'How hard the charge shakes', min: .3, max: 1, step: .05, fmt: v => `${Math.round(v * 100)}%` },
    f: { type: 'range', label: 'How fast the charge shakes', min: .2, max: .8, step: .05, fmt: v => `${Math.round(v * 1000)} million per s` },
    eps: { type: 'range', label: 'Response to the electric field', min: 1, max: 4, step: .05, fmt: v => (v === 1 ? 'empty space' : `${v.toFixed(2)}× empty space`) },
  };
  init() { this.clock = 0; this.tries = this.moves = 0; this.reset(); }
  reset() { this.line = new Line(this.p.eps, this.p.link); this.acc = 0; this.going = this.p.run; this.start = this.p.run ? 0 : null; this.arrived = null; }
  /** A lesson shows the wave once it has reached the receiver. The learner's own switch starts it from nothing. */
  changed(c) { if (c.f || c.amp) this.moves++; if (c.link || c.eps || c.run || ((c.f || c.amp) && !this.p.run)) this.reset(); if (c.run && this.p.run && !this.enabled?.includes('run')) this.step(3); }
  begin(c) { this.tries = this.moves = 0; this.reset(); }
  get busy() { return this.going && !this.p.run; }
  warm() { this.set({ run: true }); }
  act(k) { if (k === 'flick') { this.reset(); this.going = true; this.start = 0; } }
  push() { const t = this.line.n * NS; return this.p.run || t * this.p.f < 1 ? this.p.amp * Math.sin(TAU * this.p.f * t) : 0; }
  step(dt) {
    this.clock += dt; if (!this.going) return;
    for (this.acc += dt * 190; this.acc > 1 && this.going; this.acc--) {
      this.line.step(this.start === null ? 0 : this.push()); const t = this.line.n * NS;
      if (this.arrived === null && Math.abs(this.line.e[DET]) > .05 * this.p.amp / Math.sqrt(this.p.eps)) { this.arrived = t; this.tries++; }
      if (!this.p.run && t > 10 * Math.sqrt(this.p.eps) + 1.2 / this.p.f + 3 * Math.sqrt(this.p.eps)) this.going = false;
    }
  }
  metrics() { return { ...this.p, time: this.line.n * NS, arrival: this.arrived ?? 0, tries: this.tries, moves: this.moves, reached: this.arrived ? 1 : 0, span: this.arrived ? 3 / this.arrived : 0 }; }
  readout() { return [['Time', this.p.run ? 'running' : `${(this.line.n * NS).toFixed(1)} ns`], ['Reached 3 m after', this.arrived ? `${this.arrived.toFixed(1)} ns` : '–']]; }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, y = top + H * .5, A = H * .3, X = i => w * .04 + w * .92 * i / (N - 1), { e, b } = this.line, z = this.p.eps ** .5;
    if (this.p.eps > 1) { c.globalAlpha = Math.min(.5, (this.p.eps - 1) / 5); c.fillStyle = '#fff'; c.fillRect(X(SRC + 8), top, X(DET - 8) - X(SRC + 8), H); c.globalAlpha = 1; }
    // Magnetic part first: it leans out of the picture, drawn in white.
    const s = A * .85 / z; c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(X(0), y); for (let i = 0; i < N - 1; i++) { const v = clamp(b[i] * s, -A, A); c.lineTo(X(i + .5) - v * .4, y + v * .7); } c.lineTo(X(N - 1), y); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = INK; c.beginPath(); c.moveTo(X(0), y); for (let i = 0; i < N; i++) c.lineTo(X(i), y - clamp(e[i] * z * A * .95, -A * 1.3, A * 1.3)); c.lineTo(X(N - 1), y); c.closePath(); c.fill();
    c.fillRect(0, y - 1.5, w, 3);
    const r = clamp(H * .075, 12, 26), sw = this.going && this.start !== null && (this.p.run || this.line.n * NS * this.p.f < 1) ? Math.sin(TAU * this.p.f * this.line.n * NS) * this.p.amp : 0;
    dot(c, X(SRC), y - sw * A * .5, r, { lx: 1, ly: -sw, blink: this.clock % 4 > 3.85 });
    const on = Math.abs(e[DET]) > .06, dx = X(DET); c.fillStyle = INK; c.fillRect(dx - 3, y - A, 6, 2 * A); disc(c, dx, y - A - r * .5, r * .8); disc(c, dx, y - A - r * .5, r * .52, on ? '#fff' : PALE);
    const small = { size: w < 500 ? 12 : 14, align: 'left' }, gap = w < 500 ? 96 : 130;
    text(c, 'receiver, 3 m away', w - 10, h - 12, { ...small, align: 'right' }); text(c, 'dark: electric', 10, h - 12, small); text(c, 'white: magnetic', 10 + gap, h - 12, small);
  }
}
