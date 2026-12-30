import { Sim, INK, PALE, clamp, disc, dot, headroom, text } from '../../../js/core/sim.js';
import { KE2, sup } from './data.js';

export const KB = 8.617333e-8; // keV per K
/** Gamow energy in keV for charges z, Z and mass numbers a, A: 2μc²(πα zZ)². */
export const gamowE = (z, Z, a, A) => 2 * (a * A / (a + A)) * 938272 * (Math.PI / 137.036 * z * Z) ** 2;
const TOP = KE2 / 2 * 1000; // keV, two protons 2 fm apart
/** Chance to tunnel through the electric repulsion of two protons, for an energy in keV. */
export const through = E => (E >= TOP ? 1 : Math.exp(-Math.sqrt(gamowE(1, 1, 1.00728, 1.00728) / E)));
const SUN = Math.log10(15.7e6);

/** A proton running up the electric hill around another proton. Energy is the average for the temperature. */
export default class Hill extends Sim {
  static defaults = { T: SUN };
  static controls = {
    go: { type: 'action', label: 'Send a proton' },
    T: { type: 'range', label: 'Temperature', min: 6.5, max: 10.1, step: .01, fmt: v => { const x = 10 ** v; return x >= 1e9 ? `${(x / 1e9).toFixed(1)} billion K` : `${(x / 1e6).toPrecision(3)} million K`; } },
  };
  init() { this.t = 0; this.tries = this.fused = 0; this.u = null; this.end = null; }
  changed(c) { if (c.T !== undefined) this.init(); }
  begin() { this.init(); }
  get busy() { return this.u !== null; }
  warm() { this.auto = true; this.act('go'); }
  get E() { return 1.5 * KB * 10 ** this.p.T; }
  act(k) { if (k === 'go' && !this.busy) { this.u = 0; this.end = null; this.win = Math.random() < through(this.E); } }
  step(dt) {
    this.t += dt; if (this.auto && !this.busy && (this.idle = (this.idle ?? 0) + dt) > .8) { this.idle = 0; this.act('go'); }
    if (this.u === null) return; this.u += dt * (this.win ? 1.1 : 1.3);
    if (this.u >= (this.win ? 1 : 2)) { this.tries++; if (this.win) this.fused++; this.end = this.win ? 'in' : 'back'; this.u = null; }
  }
  metrics() { return { ...this.p, E: this.E, tries: this.tries, fused: this.fused, chance: through(this.E), over: this.E >= TOP }; }
  readout() { const p = through(this.E); return [['Tries', String(this.tries)], ['Chance to get in', p > .01 ? `${Math.round(p * 100)}%` : `10${sup(Math.round(Math.log10(p)))}`]]; }
  draw(c, w, h) {
    // Distance runs on a log scale from 2 fm at the summit to 3000 fm. Height is linear.
    const top = headroom(h), H = h - top, base = h - 26, hh = base - top - H * .16, xs = w * .24, X = r => xs + (w * 1.02 - xs) * Math.log(r / 2) / Math.log(1500), Y = E => base - hh * E / TOP, V = r => KE2 / r * 1000, r = clamp(H * .05, 10, 21);
    c.fillStyle = INK; c.beginPath(); c.moveTo(xs, base); for (let i = 0; i <= 120; i++) { const d = 2 * 1500 ** (i / 120); c.lineTo(X(d), Y(V(d))); } c.lineTo(w, base); c.fill(); c.fillRect(0, base, w, 4);
    c.fillStyle = PALE; c.fillRect(0, Y(TOP), xs, base - Y(TOP)); disc(c, xs * .5, base - r * 1.4, r * 1.4, '#fff'); text(c, 'proton', xs * .5, base - r * 3.6, { size: 13 });
    if (h > 300) text(c, 'repulsion', xs + 8, base - 12, { size: 13, align: 'left', fill: '#fff' });
    const E = this.E, turn = Math.max(2, KE2 * 1000 / E), far = 2600, at = k => far * (turn / far) ** Math.sin(k * Math.PI / 2); let x, y, look = -1;
    c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.setLineDash([3, 7]); c.beginPath(); c.moveTo(X(turn), Y(Math.min(E, TOP * 1.12)) - 1); c.lineTo(w, Y(Math.min(E, TOP * 1.12)) - 1); c.stroke(); c.setLineDash([]);
    const lift = Y(Math.min(E, TOP * 1.1)) - r;
    if (this.u !== null && this.win) { const k = this.u; x = k < .6 ? X(at(k / .6)) : X(turn) + (xs * .5 - X(turn)) * (k - .6) / .4; y = k < .6 ? lift : lift + (base - r * 1.4 - lift) * ((k - .6) / .4) ** 2; }
    else if (this.u !== null) { const k = this.u < 1 ? this.u : 2 - this.u; look = this.u < 1 ? -1 : 1; x = X(at(k)); y = lift; }
    else if (this.end === 'in') { x = xs * .5 + r * 1.5; y = base - r; } else { x = X(far) - r * 2; y = lift; }
    dot(c, x, y, r, { lx: look, blink: this.t % 4 > 3.85 });
    if (this.end) text(c, this.end === 'in' ? 'Fused' : `Turned back ${turn > 10 ? Math.round(turn) : turn.toFixed(1)} fm away`, w - 14, top + H * (this.end === 'in' ? .22 : .1), { size: 16, align: 'right' });
    for (const d of [10, 100, 1000]) text(c, `${d} fm`, X(d), h - 10, { size: 13 }); text(c, 'touching', xs - 8, h - 10, { size: 13 });
  }
}
