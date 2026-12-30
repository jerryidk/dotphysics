import { Sim, INK, PALE, clamp, disc, dot, headroom, lerp, text } from '../../../js/core/sim.js';

/*
 * A row of equal masses joined by equal springs, moved by Newton's law. Units: spacing, mass and spring constant
 * are 1, so long waves travel at speed 1. Only part of the row is on show, so nothing reflects from its ends.
 */
const N = 190, FROM = 60, SHOW = 60, HOME = 70, RUN = 44, DT = .05, WIDE = 5;
export const omega = k => 2 * Math.abs(Math.sin(k / 2));
export const group = k => Math.cos(k / 2);
export class Row {
  constructor(lam) {
    const k = 2 * Math.PI / lam, w = omega(k), v = group(k); this.u = new Float64Array(N); this.v = new Float64Array(N); this.t = 0;
    for (let n = 0; n < N; n++) { const x = n - HOME, e = Math.exp(-x * x / (4 * WIDE * WIDE)), de = -x / (2 * WIDE * WIDE) * e; this.u[n] = e * Math.cos(k * x); this.v[n] = -v * de * Math.cos(k * x) + w * e * Math.sin(k * x); }
  }
  kick(dt) { const { u, v } = this; for (let n = 0; n < N; n++) v[n] += dt * ((u[n - 1] ?? 0) + (u[n + 1] ?? 0) - 2 * u[n]); }
  step() { this.kick(DT / 2); for (let n = 0; n < N; n++) this.u[n] += DT * this.v[n]; this.kick(DT / 2); this.t += DT; }
  /** Energy per atom: motion, plus half of each spring beside it. */
  energy(n) { const { u, v } = this, a = u[n] - (u[n - 1] ?? 0), b = (u[n + 1] ?? 0) - u[n]; return v[n] ** 2 / 2 + (a * a + b * b) / 4; }
  centre() { let s = 0, m = 0; for (let n = 0; n < N; n++) { const e = this.energy(n); s += e; m += e * n; } return m / s; }
  total() { let s = 0; for (let n = 0; n < N; n++) s += this.energy(n); return s; }
}
/** Speed of a ripple of wavelength lam (in atoms), measured from the motion. */
export function measure(lam) { const r = new Row(lam), x = r.centre(); while (r.t < RUN) r.step(); return (r.centre() - x) / r.t; }

export default class Chain extends Sim {
  static defaults = { lam: 16 };
  static controls = {
    launch: { type: 'action', label: 'Launch the ripple' },
    lam: { type: 'range', label: 'Wavelength of the ripple', min: 2, max: 20, step: .1, fmt: v => `${v.toFixed(1)} atoms` },
  };
  init() { this.clock = 0; this.runs = 0; this.reset(); }
  reset() { this.row = new Row(this.p.lam); this.x0 = this.row.centre(); this.going = false; this.done = false; this.acc = 0; }
  changed(c) { if (c.lam) this.reset(); }
  begin(c) { if (c.includes('launch')) { this.runs = 0; this.reset(); } }
  get busy() { return this.going; }
  warm() { this.auto = true; }
  act(k) { if (k === 'launch') { this.reset(); this.going = true; } }
  step(dt) {
    this.clock += dt;
    if (this.auto && !this.going && (!this.done || this.clock - this.endAt > 1.5)) this.act('launch');
    if (!this.going) return;
    for (this.acc += dt * 9 / DT; this.acc > 1; this.acc--) this.row.step();
    if (this.row.t >= RUN) { this.going = false; this.done = true; this.runs++; this.endAt = this.clock; }
  }
  speed() { return this.row.t > 6 ? (this.row.centre() - this.x0) / this.row.t : null; }
  metrics() { return { lam: this.p.lam, runs: this.runs, done: this.done, speed: this.done ? this.speed() : 9 }; }
  readout() { const v = this.speed(); return [['Wavelength', `${this.p.lam.toFixed(1)} atoms`], ['Speed vs long waves', v === null ? '–' : `${Math.max(0, Math.round(v * 100))}%`]]; }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, X = n => lerp(14, w - 14, (n - FROM) / SHOW), y = top + H * .46, A = H * .25, r = clamp(w / SHOW * .36, 2.4, 6), lane = top + H * .86;
    c.strokeStyle = INK; c.lineWidth = Math.max(1.5, r * .5); c.lineJoin = 'round'; c.beginPath();
    for (let n = FROM - 2; n <= FROM + SHOW + 2; n++) c.lineTo(X(n), y - A * this.row.u[n]); c.stroke();
    for (let n = FROM - 2; n <= FROM + SHOW + 2; n++) disc(c, X(n), y - A * this.row.u[n], r);
    // Two runners: a very long wave, and this ripple.
    const R = clamp(H * .065, 10, 20), a = X(this.x0), b = X(this.x0 + Math.min(RUN, this.row.t)), d = clamp(X(this.row.centre()), R, w - R);
    c.fillStyle = PALE; c.fillRect(0, lane - R * 1.35, w, R * 2.7); c.fillStyle = INK; c.globalAlpha = .5; c.fillRect(a - 1, lane - R * 1.35, 2, R * 2.7); c.globalAlpha = 1;
    c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(b + R, lane); c.lineTo(b - R * .7, lane - R); c.lineTo(b - R * .7, lane + R); c.closePath(); c.fill(); c.stroke();
    if (b - d > R * 3 + 84) text(c, 'long waves', b - R * 1.2, lane + 1, { size: 13, align: 'right' });
    if (d - R > 52) text(c, 'ripple', d - R - 6, lane + 1, { size: 13, align: 'right' });
    dot(c, d, lane, R, { lx: this.done && this.speed() < .1 ? 0 : 1, blink: this.clock % 4 > 3.85 });
  }
}
