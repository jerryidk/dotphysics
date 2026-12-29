import { Sim, INK, PALE, clamp, dot, headroom, lerp, text } from '../../../js/core/sim.js';
import { NUCLIDES, binding } from './data.js';

/** Measured binding energy per nucleon. Dot walks over it from nucleus to nucleus. */
export const perNucleon = n => binding(n) / n.A;
const ALL = NUCLIDES.map(n => [n.A, perNucleon(n)]);
export const best = NUCLIDES.reduce((a, b) => (perNucleon(b) > perNucleon(a) ? b : a));

export default class Curve extends Sim {
  static defaults = { pick: 1 };
  static controls = { pick: { type: 'range', label: 'Nucleus', min: 0, max: NUCLIDES.length - 1, step: 1, fmt: v => `${NUCLIDES[v].name}-${NUCLIDES[v].A}` } };
  init() { this.t = 0; this.x = null; }
  step(dt) { this.t += dt; const A = NUCLIDES[this.p.pick].A; this.x ??= A; this.x += (A - this.x) * (1 - Math.exp(-dt * 10)); }
  metrics() { const n = NUCLIDES[this.p.pick]; return { ...this.p, A: n.A, per: perNucleon(n), best: n === best }; }
  readout() { const n = NUCLIDES[this.p.pick]; return [['Nucleus', `${n.sym}-${n.A}`], ['Binding per nucleon', `${perNucleon(n).toFixed(2)} MeV`]]; }
  at(A) { let i = 1; while (i < ALL.length - 1 && ALL[i][0] < A) i++; const [a, b] = [ALL[i - 1], ALL[i]]; return lerp(a[1], b[1], clamp((A - a[0]) / (b[0] - a[0]), 0, 1)); }
  geo(w, h) { const top = headroom(h), H = h - top; return { x0: w * .07, x1: w * .95, base: h - 28, hh: h - 28 - top - H * .16 }; }
  drag(px, py, w, h) { const g = this.geo(w, h), A = (px - g.x0) / (g.x1 - g.x0) * 245; let b = 0; NUCLIDES.forEach((n, i) => { if (Math.abs(n.A - A) < Math.abs(NUCLIDES[b].A - A)) b = i; }); this.set({ pick: b }); }
  draw(c, w, h) {
    const { x0, x1, base, hh } = this.geo(w, h), X = A => lerp(x0, x1, A / 245), Y = b => base - hh * b / 8.8;
    c.fillStyle = INK; c.beginPath(); c.moveTo(X(1), base); for (const [A, b] of ALL) c.lineTo(X(A), Y(b)); c.lineTo(X(238), base); c.fill();
    c.fillRect(0, base, w, 3);
    for (const v of [2, 4, 6, 8]) { c.fillStyle = PALE; c.globalAlpha = .5; c.fillRect(X(1), Y(v), X(238) - X(1), 1.5); c.globalAlpha = 1; text(c, `${v} MeV`, X(v === 8 ? 172 : 236), Y(v) + 11, { size: 13, align: 'right', fill: '#fff' }); }
    ALL.forEach(([A, b], i) => { c.fillStyle = i === this.p.pick ? '#fff' : PALE; c.beginPath(); c.arc(X(A), Y(b), i === this.p.pick ? 6 : 3.5, 0, 7); c.fill(); });
    for (const v of [0, 50, 100, 150, 200]) text(c, v ? String(v) : 'A = 0', X(v) + (v ? 0 : 14), base + 15, { size: 13 });
    text(c, 'nucleons', w - 5, base + 15, { size: 13, align: 'right' }); text(c, 'binding energy per nucleon', X(112), Y(1), { size: 13, fill: '#fff' });
    const A = this.x ?? NUCLIDES[this.p.pick].A, r = clamp(hh * .07, 11, 22); dot(c, X(A), Y(this.at(A)) - r, r, { lx: clamp((62 - A) / 20, -1, 1), blink: this.t % 4 > 3.85 });
  }
}
