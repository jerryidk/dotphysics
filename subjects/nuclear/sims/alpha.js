import { Sim, INK, PALE, clamp, dot, headroom, lerp, text } from '../../../js/core/sim.js';
import { KE2, sci, sup } from './data.js';

const HBARC = 197.327, MA = 3727.4, C = 2.998e23; // MeV fm, MeV, fm/s
/** Nuclear surface seen by the alpha, for a daughter with mass number A. */
export const touch = A => 1.2 * (Math.cbrt(A) + Math.cbrt(4));
/** Gamow's exponent G for an alpha of energy E (MeV) leaving a daughter of charge Z. */
export function gamow(E, Z = 86, A = 222) {
  const R = touch(A), b = 2 * Z * KE2 / E, x = R / b, mu = MA * A / (A + 4);
  return Math.sqrt(2 * mu * E) / HBARC * b * (Math.acos(Math.sqrt(x)) - Math.sqrt(x * (1 - x)));
}
/** Half-life in seconds: attempts per second times the chance e^(-2G). The speed inside is only an estimate. */
export function halfLife(E, Z = 86, A = 222) { const v = C * Math.sqrt(2 * (E + 30) / MA); return Math.LN2 / (v / (2 * touch(A)) * Math.exp(-2 * gamow(E, Z, A))); }
/** Decay energy in MeV and half-life in s. Measured, for even–even emitters: [name, Q, T, Z and A of the daughter]. */
const Y = 3.156e7;
export const EMITTERS = [['Th-232', 4.082, 1.4e10 * Y, 88, 228], ['U-238', 4.27, 4.468e9 * Y, 90, 234], ['Ra-226', 4.871, 1600 * Y, 86, 222], ['Rn-222', 5.59, 3.823 * 86400, 84, 218], ['Po-218', 6.115, 186, 82, 214], ['Rn-220', 6.405, 55.6, 84, 216], ['Po-216', 6.906, .145, 82, 212], ['Po-214', 7.833, 1.64e-4, 82, 210], ['Po-212', 8.954, 3e-7, 82, 208]];
export function span(s) { const f = x => String(+x.toPrecision(2)); return s > 1e4 * Y ? `${sci(s / Y, 2)} years` : s > Y ? `${f(s / Y)} years` : s > 86400 ? `${f(s / 86400)} days` : s > 7200 ? `${f(s / 3600)} h` : s > 60 ? `${f(s / 60)} min` : s > .1 ? `${f(s)} s` : s > 1e-3 ? `${f(s * 1e3)} ms` : `${f(s * 1e6)} µs`; }

/** An alpha inside the Coulomb barrier of a radium-like nucleus (left), and half-lives on a log scale (right). */
export default class Alpha extends Sim {
  static defaults = { E: 4.9 };
  static controls = { E: { type: 'range', label: 'Energy of the alpha', min: 4, max: 9, step: .05, fmt: v => `${v.toFixed(2)} MeV` } };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  metrics() { const { E } = this.p, G = gamow(E), T = halfLife(E); return { E, G, T, log: Math.log10(T), chance: Math.exp(-2 * G), b: 2 * 86 * KE2 / E }; }
  readout() { const m = this.metrics(); return [['Half-life', span(m.T)], ['Chance per try', `10${sup(Math.round(Math.log10(m.chance)))}`]]; }
  drag(px, py, w, h) { const top = headroom(h), H = h - top; if (px < w * .55) this.set({ E: Math.round(clamp((top + H * .72 - py) / (H * .66) * 30, 4, 9) * 20) / 20 }); else this.set({ E: Math.round(clamp(4 + (px / w - .66) / .3 * 5, 4, 9) * 20) / 20 }); }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, x1 = w * .54, X = r => 10 + (x1 - 10) * r / 70, zero = top + H * .72, V = v => zero - H * .66 * v / 30, m = this.metrics(), R = touch(222);
    c.fillStyle = PALE; c.beginPath(); c.moveTo(X(R), zero); for (let r = R; r <= 70; r += .5) c.lineTo(X(r), V(2 * 86 * KE2 / r)); c.lineTo(X(70), zero); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(X(R), V(m.E)); for (let r = R; r <= m.b; r += .5) c.lineTo(X(r), V(2 * 86 * KE2 / r)); c.lineTo(X(m.b), V(m.E)); c.fill();
    c.strokeStyle = INK; c.lineWidth = 5; c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath(); c.moveTo(8, h - 22); c.lineTo(X(R), h - 22); for (let r = R; r <= 70; r += .5) c.lineTo(X(r), V(2 * 86 * KE2 / r)); c.stroke();
    c.lineWidth = 2; c.setLineDash([2, 7]); c.beginPath(); c.moveTo(12, V(m.E)); c.lineTo(X(70), V(m.E)); c.stroke(); c.setLineDash([]);
    const r = clamp(H * .045, 9, 17), wide = Math.max(1, X(R) - 14 - 2 * r), u = Math.abs((this.t * .9) % 2 - 1); dot(c, 12 + r + wide * u, V(m.E), r, { lx: (this.t * .9) % 2 > 1 ? 1 : -1 });
    text(c, 'distance from the centre →', X(66), h - 13, { size: 13, align: 'right' });
    const px = w * .66, pw = w * .3, y0 = top + H * .04, y1 = h - 26, PX = E => px + pw * (E - 4) / 5, PY = s => y1 - (y1 - y0) * clamp((Math.log10(s) + 8) / 28, 0, 1);
    c.fillStyle = PALE; c.fillRect(px, y0, pw, y1 - y0); c.fillStyle = INK; c.fillRect(px, y1, pw, 3);
    for (const [s, name] of [[1e-6, '1 µs'], [1, '1 s'], [Y, '1 y'], [1e9 * Y, '10⁹ y']]) { c.globalAlpha = .25; c.fillRect(px, PY(s), pw, 1.5); c.globalAlpha = 1; text(c, name, px - 6, PY(s), { size: 13, align: 'right' }); }
    text(c, 'electric barrier', X(19), top + H * .24, { size: 13, align: 'left' }); text(c, 'half-life', px + pw - 4, y0 + 10, { size: 13, align: 'right' });
    c.lineWidth = 3; c.beginPath(); for (let E = 4; E <= 9; E += .1) c.lineTo(PX(E), PY(halfLife(E))); c.stroke();
    for (const [name, E, T] of EMITTERS) { c.beginPath(); c.arc(PX(E), PY(T), 4.5, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2; c.stroke(); }
    c.fillStyle = INK; c.beginPath(); c.arc(PX(m.E), PY(m.T), 8, 0, 7); c.fill(); for (const E of [4, 6, 8]) text(c, String(E), PX(E), y1 + 14, { size: 13 }); text(c, 'MeV', PX(9), y1 + 14, { size: 13 });
  }
}
