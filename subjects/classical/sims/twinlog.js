import { Sim, INK, PALE, clamp, dot, headroom, text } from '../../../js/core/sim.js';
import { num, trace } from './kit.js';
import { PERIOD, push, wrap } from './strobe.js';

/** Chaotic settings with exponents averaged over three long runs. Neighbouring settings are chaotic too. Damping varies so that the dimension runs from 1.14 to 1.44. */
export const SETTINGS = [
  { A: 1.82, g: 0.65, lam: .1022 }, { A: 1.94, g: 0.65, lam: .1366 }, { A: 2.02, g: 0.65, lam: .1589 }, { A: 1.10, g: 0.42, lam: .1427 }, { A: 1.64, g: 0.34, lam: .1377 },
  { A: 1.70, g: 0.34, lam: .1566 }, { A: 1.07, g: 0.26, lam: .1445 }, { A: 1.40, g: 0.24, lam: .1618 }, { A: 1.25, g: 0.20, lam: .1392 }, { A: 1.31, g: 0.20, lam: .1598 },
];
const H = PERIOD / 60, FIRST = -9, SPAN = 100, N = 200; // the machine's own time units; SPAN is stretched by its clock
export const MAX = 60; // seconds on the record

/** Pairs of runs that start a billionth apart on the attractor, or one free swing with the drive off. */
export default class Twinlog extends Sim {
  static defaults = { t: 30, run: false, drive: true, secret: { k: 1, f: 1.5 } };
  static controls = {
    run: { type: 'toggle', label: 'Keep launching pairs' },
    drive: { type: 'toggle', label: 'Drive on' },
    t: { type: 'range', label: 'Read the record at', min: 0, max: MAX, step: .1, fmt: v => `${v.toFixed(1)} s` },
  };
  init() { this.clock = 0; this.runs = 0; this.mean = new Float64Array(N + 1); this.last = []; this.free = null; }
  changed(c) { if (c.secret) this.init(); }
  get m() { return SETTINGS[this.p.secret.k]; }
  launch() {
    const { A, g } = this.m, f = this.p.secret.f, h0 = MAX * f / N, n = Math.ceil(h0 / H), h = h0 / n; let s = this.s ?? [Math.random() - .5, 0, 1, 0], t = 0;
    for (let k = 0; k < (this.s ? 2 : 60); k++) for (let i = 0; i < 60; i++) s = push(s, i * H, H, A, g); // forget the last launch
    const q = Math.random() * 6.283; s = [wrap(s[0]), s[1], Math.cos(q), Math.sin(q)]; const line = [FIRST]; let sum = FIRST;
    for (let j = 1; j <= N; j++) { for (let i = 0; i < n; i++) { s = push(s, t, h, A, g); t += h; } const m = Math.hypot(s[2], s[3]); sum += Math.log10(m); s[2] /= m; s[3] /= m; s[0] = wrap(s[0]); line.push(sum); }
    // Finish the current push, so that the next launch starts in step with the drive.
    const rest = (PERIOD - t % PERIOD) / 60; for (let i = 0; i < 60; i++) { s = push(s, t, rest, A, g); t += rest; }
    this.s = s; this.runs++; line.forEach((v, j) => { this.mean[j] += (v - this.mean[j]) / this.runs; }); this.last.push(line); if (this.last.length > 14) this.last.shift();
  }
  swing() { if (this.free) return this.free; const { g } = this.m, h0 = MAX * this.p.secret.f / 1200; let s = [.2, 0, 1, 0]; this.free = [s[0]]; for (let j = 0; j < 1200; j++) { for (let i = 0; i < 2; i++) s = push(s, 0, h0 / 2, 0, g); this.free.push(s[0]); } return this.free; }
  step(dt) { this.clock += dt; if (!this.p.run || !this.p.drive) return; this.wait = (this.wait ?? 0) + dt; if (this.wait > .16 && this.runs < 400) { this.wait = 0; this.launch(); } }
  read() { const j = this.p.t / MAX * N, i = Math.min(N - 1, Math.floor(j)); return this.mean[i] + (this.mean[i + 1] - this.mean[i]) * (j - i); }
  readout() { return this.p.drive ? [['Mean of log₁₀ gap', this.runs ? num(this.read()) : '–'], ['Pairs', String(this.runs)]] : [['Time', `${this.p.t.toFixed(1)} s`], ['Angle', `${num(this.swing()[Math.round(this.p.t / MAX * 1200)] * 180 / Math.PI, 3)}°`]]; }
  drag(px, py, w) { this.set({ t: Math.round(clamp((px / w - .1) / .85, 0, 1) * MAX * 10) / 10 }); }
  draw(c, w, h) {
    const top = headroom(h), H2 = h - top, x0 = w * .1, ww = w * .85, y1 = h - 28, hh = y1 - top - 4, X = t => x0 + ww * t / MAX, Y = v => y1 - hh * (v - FIRST + .8) / 9.95;
    c.fillStyle = PALE; c.fillRect(x0, y1 - hh, ww, hh); for (let k = 0; k <= 6; k++) text(c, k === 6 ? '60 s' : String(k * 10), X(k * 10), y1 + 14, { size: 13 });
    if (this.p.drive) {
      for (const v of [-9, -6, -3, 0]) { text(c, num(v, 0), x0 - 6, Y(v), { size: 13, align: 'right' }); c.fillStyle = INK; c.globalAlpha = .2; c.fillRect(x0, Y(v) - .5, ww, 1); c.globalAlpha = 1; }
      c.save(); c.beginPath(); c.rect(x0, y1 - hh, ww, hh); c.clip(); for (const l of this.last) trace(c, l.map((v, j) => [X(j * MAX / N), Y(v)]), { width: 1.5, alpha: .3 }); if (this.runs) trace(c, Array.from(this.mean, (v, j) => [X(j * MAX / N), Y(v)]), { width: 5 }); c.restore();
      text(c, 'log₁₀ of the gap between the two runs', x0 + 10, y1 - hh + 14, { size: 13, align: 'left' }); if (this.runs) dot(c, X(this.p.t), Y(this.read()), clamp(H2 * .04, 9, 16), { ly: 1 });
    } else {
      const s = this.swing(), y = y1 - hh / 2; c.fillStyle = INK; c.globalAlpha = .3; c.fillRect(x0, y - .5, ww, 1); c.globalAlpha = 1; trace(c, s.map((v, j) => [X(j / 1200 * MAX), y - v / .22 * hh / 2]), { width: 3 }); text(c, 'angle, swinging free', x0 + ww - 10, y1 - hh + 14, { size: 13, align: 'right' });
    }
    c.fillStyle = INK; c.fillRect(X(this.p.t) - 1, y1 - hh, 2, hh);
  }
}
