import { Sim, INK, PALE, TAU, clamp, disc, headroom, randn, text } from '../../../js/core/sim.js';

export const KM = 1.380649e-23 / 1.443e-25, HK = 1.054572e-34 / 1.380649e-23; // k/m for rubidium-87, ħ/k
/** Critical temperature (K) of N ideal bosons in a round harmonic trap of angular frequency w. */
export const critical = (N, w) => HK * w * (N / 1.2020569) ** (1 / 3);
export const condensed = (T, Tc) => (T < Tc ? 1 - (T / Tc) ** 3 : 0);
/** Width (m) of the thermal cloud, t seconds after the trap is switched off. */
export const width = (T, w, t) => Math.sqrt(KM * T * (1 / w ** 2 + t * t));
/** The radio knife: turning it up cools the cloud. The scale on the knob means nothing. */
export const cooled = (knife, T0) => T0 * Math.exp(-knife / 38);

/** Drop the atoms, wait, take a picture. The camera keeps averaging while you leave the knobs alone. */
export default class Cloud extends Sim {
  static defaults = { knife: 0, t: 10, secret: { f: 55, N: 2e5, T0: 4e-7 } };
  static controls = {
    knife: { type: 'range', label: 'Cooling knob', min: 0, max: 100, step: 1, fmt: v => String(v) },
    t: { type: 'range', label: 'Time of flight', min: 1, max: 30, step: .5, fmt: v => `${v.toFixed(1)} ms` },
  };
  init() { this.n = 0; this.e = [0, 0, 0]; this.q = Array.from({ length: 700 }, () => { const r = Math.sqrt(Math.random()), a = TAU * Math.random(); return [randn(), randn(), r * Math.cos(a), r * Math.sin(a)]; }); }
  changed(c) { if (c.knife || c.t || c.secret) { this.n = 0; this.e = [0, 0, 0]; } }
  step() { this.n++; for (let i = 0; i < 3; i++) this.e[i] += (randn() - this.e[i]) / this.n; }
  truth() { const { f, N, T0 } = this.p.secret, w = TAU * f, T = cooled(this.p.knife, T0); return { T, share: condensed(T, critical(N, w)), s: width(T, w, this.p.t / 1e3) * 1e6, N }; }
  readout() {
    const v = this.truth(), ok = this.n > 5, [a, b, d] = this.e;
    return [['Width σ', ok ? `${(v.s * (1 + .03 * a)).toFixed(1)} µm` : '–'], ['In the core', ok ? `${Math.max(0, 100 * v.share + (v.share ? 6 * b : 0)).toFixed(1)}%` : '–'], ['Atoms', ok ? `${Math.round(v.N * (1 + .08 * d) / 1e3)},000` : '–']];
  }
  draw(c, w, h) {
    const small = h < 380, f = small ? 13 : 17, top = headroom(h), cy = top + (h - top) / 2, cx = w / 2, v = this.truth(), px = Math.min(w, h - top) / (small ? 420 : 640), u = v.s * px, core = Math.round(this.q.length * v.share);
    c.save(); c.beginPath(); c.rect(0, top, w, h - top); c.clip();
    for (const k of [2.4, 1.6]) disc(c, cx, cy, u * k, 'rgba(255,255,255,.3)');
    c.fillStyle = INK; const r = small ? 1.8 : 3; for (let i = core; i < this.q.length; i++) { c.beginPath(); c.arc(cx + this.q[i][0] * u, cy + this.q[i][1] * u, r, 0, TAU); c.fill(); }
    // The condensate barely spreads. Its size here is a drawing aid, not a measurement.
    if (core) { const q = (7 + this.p.t * .9) * px * (.7 + .5 * v.share) * (small ? 1.6 : 1.8); disc(c, cx, cy, q + 3, '#fff'); disc(c, cx, cy, q); }
    c.restore();
    c.fillStyle = INK; const L = 100 * px, y = h - (small ? 12 : 30); c.fillRect(w * .05, y, L, small ? 4 : 6); text(c, '100 µm', w * .05, y - f * .9, { size: f, align: 'left' });
  }
}
