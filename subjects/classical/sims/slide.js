import { Sim, INK, clamp, dot, headroom, text } from '../../../js/core/sim.js';
import { G } from './kit.js';

export const ACROSS = 3, DOWN = 1; // metres
/** Depth below the start at a share u of the way across. This bench bends its track with two screws only. */
export const depth = (u, sag, skew) => u * DOWN + 4 * sag * u * (1 - u) + skew * Math.sin(2 * Math.PI * u);
/** Seconds to slide along a track given as [x, depth] points. Exact for straight pieces. */
export function slideTime(pts) { let t = 0, v = 0; const at = [0]; for (let i = 1; i < pts.length; i++) { const w = Math.sqrt(Math.max(0, 2 * G * pts[i][1])); t += 2 * Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) / (v + w); v = w; at.push(t); } return { t, at }; }
/** The cycloid through the finish: its rolling radius, its end angle, and its time. */
export function cycloid(X = ACROSS, Y = DOWN) { let a = .01, b = 6.28; for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if ((m - Math.sin(m)) / (1 - Math.cos(m)) < X / Y) a = m; else b = m; } const R = Y / (1 - Math.cos(a)); return { R, end: a, t: a * Math.sqrt(R / G), dip: 2 * R - Y }; }
const N = 600;

export default class Slide extends Sim {
  static defaults = { sag: 0, skew: 0 };
  static controls = {
    go: { type: 'action', label: 'Let the ball slide' },
    sag: { type: 'range', label: 'Sag', min: 0, max: 1.2, step: .1, fmt: v => `${v.toFixed(1)} m` },
    skew: { type: 'range', label: 'Steeper at the start', min: 0, max: .3, step: .1, fmt: v => v.toFixed(1) },
  };
  init() { this.clock = 0; this.best = null; this.plan(); }
  changed() { this.plan(); }
  plan() { this.pts = Array.from({ length: N + 1 }, (_, i) => { const u = (i / N) ** 2; return [u * ACROSS, depth(u, this.p.sag, this.p.skew)]; }); this.run = slideTime(this.pts); this.t = 0; this.on = false; this.done = false; }
  get busy() { return this.on; }
  act(k) { if (k === 'go') { this.t = 0; this.on = true; this.done = false; } }
  step(dt) { this.clock += dt; if (!this.on) return; this.t += dt * .6; if (this.t >= this.run.t) { this.t = this.run.t; this.on = false; this.done = true; this.best = Math.min(this.best ?? 9, this.run.t); } }
  readout() { return [['Time', `${this.t.toFixed(3)} s`], ['Your best', this.best ? `${this.best.toFixed(3)} s` : '–']]; }
  drag(px, py, w, h) { const g = this.geo(w, h); this.set({ sag: Math.round(clamp((py - g.Y(.5)) / g.u, 0, 1.2) * 10) / 10 }); }
  geo(w, h) { const top = headroom(h), H = h - top, u = Math.min(w * .84 / ACROSS, H * .84 / 1.9), x0 = (w - ACROSS * u) / 2, y0 = top + (H - 1.9 * u) / 2 + 6; return { u, H, X: x => x0 + x * u, Y: y => y0 + y * u }; }
  draw(c, w, h) {
    const { u, X, Y, H } = this.geo(w, h), r = clamp(u * .1, 9, 18), pts = this.pts;
    c.fillStyle = INK; c.beginPath(); c.moveTo(0, Y(0)); c.lineTo(X(0), Y(0)); for (const [x, y] of pts) c.lineTo(X(x), Y(y)); c.lineTo(w, Y(DOWN)); c.lineTo(w, h); c.lineTo(0, h); c.fill();
    c.fillStyle = '#fff'; c.fillRect(X(ACROSS) - 2, Y(DOWN) - u * .5, 4, u * .5); c.beginPath(); c.moveTo(X(ACROSS), Y(DOWN) - u * .5); c.lineTo(X(ACROSS) + u * .2, Y(DOWN) - u * .41); c.lineTo(X(ACROSS), Y(DOWN) - u * .32); c.fill();
    let i = 1; while (i < N && this.run.at[i] < this.t) i++; const f = clamp((this.t - this.run.at[i - 1]) / (this.run.at[i] - this.run.at[i - 1]), 0, 1), x = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, y = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f;
    const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1], k = Math.hypot(dx, dy); dot(c, X(x) + dy / k * r, Y(y) - dx / k * r, r, { lx: dx / k, ly: dy / k, blink: this.clock % 4 > 3.85 });
    text(c, '3 m across, 1 m down', w / 2, h - 12, { size: 13, fill: '#fff' }); if (H > 300) text(c, 'shown slower than real', X(ACROSS), Y(0) - 8, { size: 13, align: 'right' });
  }
}
