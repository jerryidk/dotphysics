import { Sim, INK, PALE, clamp, dot, headroom, text } from '../../../js/core/sim.js';
import { H2M, KB_EV } from './constants.js';

/** Fermi energy in eV of a free electron gas with n electrons per nm³. */
export const fermiEnergy = n => H2M * (3 * Math.PI ** 2 * n) ** (2 / 3);
/** States per eV and nm³, both spins. */
export const density = E => (E <= 0 ? 0 : Math.sqrt(E) / (2 * Math.PI ** 2 * H2M ** 1.5));
export const occupied = (E, mu, t) => (t < 1e-6 ? +(E < mu) : 1 / (Math.exp((E - mu) / t) + 1));
/** Number and energy per nm³, by the midpoint rule in s = √E, which removes the root at the bottom. */
export function totals(mu, t, M = 600) { let N = 0, U = 0; const top = Math.sqrt(mu + 30 * t + .01); for (let i = 0; i < M; i++) { const s = (i + .5) / M * top, E = s * s, x = density(E) * occupied(E, mu, t) * 2 * s * top / M; N += x; U += x * E; } return [N, U]; }
/** The chemical potential that holds n electrons at temperature t (eV). */
export function potential(n, t) { const E = fermiEnergy(n); if (t < 1e-6) return E; let lo = E - 4 * t - .5, hi = E + .5; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (totals(m, t)[0] < n) lo = m; else hi = m; } return (lo + hi) / 2; }
/** Heat capacity of the electrons, compared with a classical gas (3/2 k_B each). First order in T. */
export const heat = (n, T) => Math.PI ** 2 / 3 * KB_EV * T / fermiEnergy(n);

const TOP = 15.5;
export default class Dos extends Sim {
  static defaults = { n: 85, T: 0 };
  static controls = {
    n: { type: 'range', label: 'Electrons per cubic nanometre', min: 5, max: 250, step: 1, fmt: v => String(v) },
    T: { type: 'range', label: 'Temperature', min: 0, max: 10000, step: 50, fmt: v => `${v.toLocaleString('en')} K` },
  };
  init() { this.t = 0; this.mu = fermiEnergy(this.p.n); }
  changed() { this.mu = potential(this.p.n, KB_EV * this.p.T); }
  step(dt) { this.t += dt; }
  metrics() { const { n, T } = this.p, EF = fermiEnergy(n); return { n, T, EF, TF: EF / KB_EV, mu: this.mu, heat: heat(n, T) }; }
  readout() { const m = this.metrics(); return [['Fermi energy', `${m.EF.toFixed(1)} eV`], ['Heat, vs classical', m.T ? `${(m.heat * 100).toFixed(1)}%` : 'none']]; }
  geo(w, h) { const top = headroom(h), H = h - top; return { top, H, x: w * .48, base: top + H * .93, u: H * .9 / TOP, half: Math.min(w * .34, H * .9) }; }
  draw(c, w, h) {
    // A vessel whose width at height E is the number of states there. Pour electrons in and they fill it from the bottom.
    const { x, base, u, half } = this.geo(w, h), t = KB_EV * this.p.T, W = E => half * Math.sqrt(E / TOP), Y = E => base - u * E, m = this.metrics();
    const shape = (f, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 260; i++) { const E = TOP * (i / 260) ** 2; c.lineTo(x + W(E) * f(E), Y(E)); } for (let i = 260; i >= 0; i--) { const E = TOP * (i / 260) ** 2; c.lineTo(x - W(E) * f(E), Y(E)); } c.closePath(); c.fill(); };
    shape(() => 1, PALE);
    if (t < 1e-6) { c.save(); c.beginPath(); c.rect(0, Y(m.EF), w, h); c.clip(); shape(() => 1, INK); c.restore(); } else shape(E => occupied(E, this.mu, t), INK);
    c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); for (let i = 0; i <= 80; i++) { const E = TOP * (i / 80) ** 2; c.lineTo(x + s * W(E), Y(E)); } c.stroke(); } c.lineCap = 'butt';
    c.setLineDash([3, 7]); c.lineWidth = 2.5; c.beginPath(); c.moveTo(12, Y(m.EF)); c.lineTo(x - W(m.EF) - 8, Y(m.EF)); c.stroke(); c.setLineDash([]);
    text(c, 'E', 14, Y(m.EF) - 13, { align: 'left', size: 16 }); text(c, 'F', 24, Y(m.EF) - 9, { align: 'left', size: 11 });
    text(c, 'height: energy', w - (h < 380 ? 6 : 44), base - 20, { size: 13, align: 'right' }); text(c, 'width: states', w - (h < 380 ? 36 : 44), base - (h < 380 ? 3 : 4), { size: 13, align: 'right' });
    for (const E of [0, 5, 10, 15]) { c.fillStyle = INK; c.fillRect(w - 14, Y(E) - 1, 14, 2); text(c, E === 15 ? '15 eV' : String(E), w - 19, Y(E), { size: 13, align: 'right' }); }
    const r = clamp(u * 1.1, 9, 24), bob = Math.sin(this.t * 1.6) * u * .12; dot(c, x + half * .12, Y(this.mu) - r * .75 + bob, r, { ly: -.3, lx: -.4, fill: '#fff', eye: INK, blink: this.t % 4 > 3.85 });
  }
}
