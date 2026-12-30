import { Sim, INK, PALE, clamp, dot, headroom, lerp, text } from '../../../js/core/sim.js';
import { snap, wobble } from './constants.js';

export const LAM = .1541; // nm
/** Atoms of each cube, in units of its edge. */
export const CUBES = { 1: [[0, 0, 0]], 2: [[0, 0, 0], [.5, .5, .5]], 4: [[0, 0, 0], [0, .5, .5], [.5, 0, .5], [.5, .5, 0]] };
CUBES[8] = [...CUBES[4], ...CUBES[4].map(v => v.map(x => x + .25))];
/** All rings: [N = h²+k²+l², 2θ in degrees, strength]. The sum over atoms decides which exist. */
export function rings(atoms, a) {
  const sum = {}; for (let h = -7; h <= 7; h++) for (let k = -7; k <= 7; k++) for (let l = -7; l <= 7; l++) { const N = h * h + k * k + l * l; if (!N || N > 49) continue; let re = 0, im = 0; for (const [x, y, z] of CUBES[atoms]) { const f = 2 * Math.PI * (h * x + k * y + l * z); re += Math.cos(f); im += Math.sin(f); } sum[N] = (sum[N] ?? 0) + re * re + im * im; }
  return Object.entries(sum).filter(([N, s]) => s > 1e-6 && LAM * Math.sqrt(N) / (2 * a) < Math.sin(76 * Math.PI / 180)).map(([N, s]) => { const th = Math.asin(LAM * Math.sqrt(N) / (2 * a)), c2 = Math.cos(2 * th); return [+N, 2 * th * 180 / Math.PI, s * (1 + c2 * c2) / (Math.sin(th) ** 2 * Math.cos(th))]; });
}

/** A powder of tiny crystals in an X-ray beam. Every allowed reflection becomes a ring. */
export default class Powder extends Sim {
  static defaults = { tt: 60, secret: { atoms: 4, a: .4 } };
  static controls = { tt: { type: 'range', label: 'Angle 2θ of the detector', min: 10, max: 150, step: .1, fmt: v => `${v.toFixed(1)}°` } };
  init() { this.t = 0; this.load(); }
  load() { const { atoms, a } = this.p.secret, r = rings(atoms, a), top = Math.max(...r.map(x => x[2])); this.r = r.map(([, tt, s]) => [tt, .12 + .88 * Math.sqrt(s / top)]); }
  changed(c) { if (c.secret) this.load(); }
  step(dt) { this.t += dt; }
  counts(tt) { let s = 0; for (const [x, k] of this.r) s += k * Math.exp(-(((tt - x) / .22) ** 2) / 2); const n = 12 + 900 * s; return Math.max(0, Math.round(n + Math.sqrt(n) * wobble(tt, this.p.secret.a))); }
  readout() { return [['Angle 2θ', `${this.p.tt.toFixed(1)}°`], ['Counts', String(this.counts(this.p.tt))]]; }
  drag(px, py, w) { this.set({ tt: snap(clamp(10 + (px / w - .04) / .92 * 140, 10, 150), .1) }); }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, X = a => w * (.04 + .92 * (a - 10) / 140), y0 = top + H * .1, y1 = top + H * .84, mid = (y0 + y1) / 2;
    // A strip of film bent around the sample. Rings cross it as curved lines, straight only at 90°.
    c.fillStyle = INK; c.fillRect(0, y0, w, y1 - y0); c.save(); c.beginPath(); c.rect(0, y0, w, y1 - y0); c.clip();
    c.strokeStyle = '#fff'; for (const [tt, k] of this.r) { c.globalAlpha = .3 + .7 * k; c.lineWidth = Math.max(2, w * .0045); c.beginPath(); for (let i = -20; i <= 20; i++) { const v = i / 20 * .42, a = Math.acos(clamp(Math.cos(tt * Math.PI / 180) * Math.sqrt(1 + v * v), -1, 1)) * 180 / Math.PI; c.lineTo(X(a), mid + i / 20 * (y1 - y0) / 2); } c.stroke(); } c.restore(); c.globalAlpha = 1;
    for (let a = 30; a <= 150; a += 30) { c.fillStyle = INK; c.fillRect(X(a) - 1, y1, 2, 7); text(c, `${a}°`, Math.min(X(a), w - 18), y1 + 17, { size: 13 }); }
    const x = X(this.p.tt), R = clamp(H * .05, 10, 22); c.fillStyle = '#ffa3c7'; c.fillRect(x - 1.5, y0, 3, y1 - y0); dot(c, x, y0 - R * .2, R, { ly: 1, blink: this.t % 4 > 3.85 });
  }
}
