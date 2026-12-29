import { Sim, INK, PALE, clamp, disc, dot, headroom, text } from '../../../js/core/sim.js';
import { H2M, HBAR, KB_EV, ME } from './constants.js';

/*
 * A flat metal flake, L = 4 nm wide, seen in k-space. Allowed states sit on a grid with spacing 2π/L and each
 * takes two electrons. 470 electrons give the same top speed as in copper. Electrons don't repel here.
 */
const L = 4, D = 2 * Math.PI / L, TAU = Math.PI * 2;
export const kf = N => Math.sqrt(TAU * N) / L;             // 1/nm, flat metal
export const speed = k => HBAR * k * 1e9 / ME;             // m/s
export const fermi = N => H2M * kf(N) ** 2;                // eV
/** Chemical potential of a flat electron gas, exact. t = k_B T in eV. */
export const level = (N, t) => { const E = fermi(N); return t < 1e-6 ? E : E + t * Math.log(-Math.expm1(-E / t)); };
/** Share of electrons above the zero-temperature surface. */
export const stirred = (N, T) => { const E = fermi(N), t = KB_EV * T; return T ? t / E * Math.log1p(Math.exp((level(N, t) - E) / t)) : 0; };
const STATES = []; for (let i = -14; i <= 14; i++) for (let j = -14; j <= 14; j++) if (i * i + j * j <= 196) STATES.push([i, j, H2M * D * D * (i * i + j * j)]);
STATES.sort((a, b) => a[2] - b[2]);

export default class Sea extends Sim {
  static defaults = { N: 470, T: 0 };
  static controls = {
    N: { type: 'range', label: 'Electrons', min: 2, max: 470, step: 2, fmt: v => String(v) },
    T: { type: 'range', label: 'Temperature', min: 0, max: 12000, step: 100, fmt: v => `${v.toLocaleString('en')} K` },
  };
  init() { this.t = 0; this.shown = this.p.N; }
  step(dt) { this.t += dt; }
  metrics() { const { N, T } = this.p; return { N, T, v: speed(kf(N)), stirred: stirred(N, T) }; }
  readout() { const m = this.metrics(); return [['Top speed at 0 K', `${Math.round(m.v / 1e4) * 10} km/s`], ['Lifted by heat', m.T ? `${(m.stirred * 100).toFixed(1)}%` : 'none']]; }
  draw(c, w, h) {
    const top = headroom(h), H = h - top - 24, x = w / 2, y = top + H / 2, { N, T } = this.p, s = Math.min(H / 20.4, w / 22), t = KB_EV * T, mu = level(N, t), R = kf(N) / D * s;
    c.fillStyle = PALE; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill();
    c.save(); c.beginPath(); c.rect(0, top, w, H); c.clip();
    c.strokeStyle = INK; const r = s * .36;
    STATES.forEach(([i, j, E], n) => {
      const X = x + i * s, Y = y - j * s, f = T ? 1 / (Math.exp((E - mu) / t) + 1) : n * 2 < N ? 1 : 0;
      if (f < .995) { c.globalAlpha = .45; c.lineWidth = 1.2; c.beginPath(); c.arc(X, Y, r, 0, TAU); c.stroke(); c.globalAlpha = 1; }
      if (f > .02 && (i || j)) disc(c, X, Y, r * Math.sqrt(f) + (f > .9 ? s * .05 : 0));
    });
    c.lineWidth = 2; c.globalAlpha = .5; c.beginPath(); c.moveTo(0, y); c.lineTo(x - R - s, y); c.moveTo(x + R + s, y); c.lineTo(w, y); c.stroke(); c.globalAlpha = 1;
    c.restore();
    text(c, w < 500 ? 'black: taken by electrons · centre: at rest · rim: fast' : 'each circle is a state, black when taken by electrons · centre: at rest · rim: fast', w / 2, h - 11, { size: w < 500 ? 12.5 : 14 });
    const e = clamp(s * 1.05, 9, 26); dot(c, x, y, e, { fill: '#fff', eye: INK, blink: this.t % 4 > 3.85 });
    // The fastest one, with its speed drawn as an arrow.
    const a = -.5, X = x + Math.cos(a) * R, Y = y + Math.sin(a) * R, len = clamp(R * .42, 12, w * .2), k = clamp(H * .03, 9, 18);
    c.strokeStyle = c.fillStyle = INK; c.lineWidth = clamp(H * .012, 3, 7); c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(a) * len, Y + Math.sin(a) * len); c.stroke();
    const P = X + Math.cos(a) * (len + k), Q = Y + Math.sin(a) * (len + k); c.beginPath(); c.moveTo(P, Q); c.lineTo(P - Math.cos(a - .5) * k * 1.6, Q - Math.sin(a - .5) * k * 1.6); c.lineTo(P - Math.cos(a + .5) * k * 1.6, Q - Math.sin(a + .5) * k * 1.6); c.fill();
    dot(c, X, Y, e, { lx: Math.cos(a), ly: Math.sin(a) });
  }
}
