import { Sim, INK, clamp, dot, headroom, lerp, text } from '../../../js/core/sim.js';
import { H2M, snap } from './constants.js';

/** Barriers (walls) 0.2 nm thick and 1 eV high, one every nanometre. Exact solution of the Schrödinger equation, piece by piece. */
export const A = 1, B = .2, V0 = 1;
/** Carries (ψ, ψ') a distance x through a region where the potential is v. */
export function carry([p, q], x, E, v) {
  const k2 = (E - v) / H2M, k = Math.sqrt(Math.abs(k2));
  if (k < 1e-7) return [p + q * x, q];
  const c = k2 > 0 ? Math.cos(k * x) : Math.cosh(k * x), s = k2 > 0 ? Math.sin(k * x) : Math.sinh(k * x);
  return [c * p + s / k * q, (k2 > 0 ? -1 : 1) * k * s * p + c * q];
}
/** The whole wave: transmitted part first, then back to the left. Returns T and the state (re, im) at x = 0. */
export function scatter(E, n, v = V0) {
  const k = Math.sqrt(E / H2M); let re = [1, 0], im = [0, k]; // e^{ikx} just after the last wall
  const edges = [[re, im]];
  for (let j = 0; j < n; j++) { re = carry(re, -B, E, v); im = carry(im, -B, E, v); edges.push([re, im]); if (j < n - 1) { re = carry(re, -(A - B), E, 0); im = carry(im, -(A - B), E, 0); edges.push([re, im]); } }
  const a = [(re[0] + im[1] / k) / 2, (im[0] - re[1] / k) / 2], q = a[0] ** 2 + a[1] ** 2; // incoming amplitude
  return { T: 1 / q, a, q, k, edges: edges.reverse() };
}
const MAX = 12, SIDE = 1.6, FOOT = 22;

export default class Walls extends Sim {
  static defaults = { E: .5, n: 1 };
  static controls = {
    E: { type: 'range', label: 'Energy of the electron', min: .1, max: 2.4, step: .01, fmt: v => `${v.toFixed(2)} eV` },
    n: { type: 'range', label: 'Barriers in a row', min: 1, max: MAX, step: 1, fmt: v => String(v) },
  };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  metrics() { const { E, n } = this.p; return { E, n, T: scatter(E, n).T }; }
  readout() { const m = this.metrics(), v = m.T * 100; return [['Energy', `${m.E.toFixed(2)} eV`], ['Gets through', v > 99.95 ? '100%' : v < .1 ? 'under 0.1%' : v < 10 ? `${v.toFixed(1)}%` : `${v.toFixed(0)}%`]]; }
  drag(px, py, w, h) { const top = headroom(h), H = h - top; if (this.enabled?.includes('E')) this.set({ E: snap(clamp((h - FOOT - py) / ((H - FOOT) * .93) * 2.6, .1, 2.4), .01) }); }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, base = h - FOOT, u = (H - FOOT) * .93 / 2.6, { E, n } = this.p, s = scatter(E, n), len = MAX * A + 2 * SIDE, x0 = SIDE + (MAX - n) * A / 2, X = x => x / len * w, y = base - u * E;
    for (let j = 0; j < n; j++) { const l = X(x0 + j * A), ww = X(B); c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = clamp(ww * .3, 2.5, 5); c.beginPath(); c.rect(l, base - u * V0, ww, u * V0); c.fill(); c.stroke(); }
    c.fillStyle = INK; c.fillRect(0, base - 2, w, 4);
    c.globalAlpha = .4; c.setLineDash([2, 8]); c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(4, y); c.lineTo(w, y); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    // Real part of ψ e^{-iωt}, scaled to an incoming wave of height 1.
    const ph = this.t * 3, cs = Math.cos(ph), sn = Math.sin(ph), amp = Math.min(u * .4, H * .16), pts = [];
    const put = (x, [r, m]) => { const re = (r[0] * s.a[0] + m[0] * s.a[1]) / s.q, im = (m[0] * s.a[0] - r[0] * s.a[1]) / s.q; big = Math.max(big, Math.hypot(re, im)); pts.push([X(x), re * cs + im * sn]); }; let big = 1;
    const [r0, i0] = s.edges[0]; for (let i = 60; i >= 0; i--) put(x0 * (1 - i / 60), [carry(r0, -x0 * i / 60, E, 0), carry(i0, -x0 * i / 60, E, 0)]);
    let x = x0; s.edges.forEach(([r, m], i) => { const last = i === s.edges.length - 1, wall = i % 2 === 0, d = last ? len - x : wall ? B : A - B, N = last ? 60 : wall ? 5 : 16; for (let j = 1; j <= N; j++) put(x + d * j / N, [carry(r, d * j / N, E, wall && !last ? V0 : 0), carry(m, d * j / N, E, wall && !last ? V0 : 0)]); x += d; });
    c.lineWidth = clamp(H * .012, 3.5, 7); c.lineJoin = 'round'; c.beginPath(); const k = amp * Math.min(1, 1.7 / big); for (const [px, v] of pts) c.lineTo(px, y - k * v); c.stroke(); c.lineCap = 'butt';
    const R = clamp(H * .05, 10, 24); dot(c, R + 6, y, R, { lx: 1, blink: this.t % 4 > 3.85 });
    const S = lerp(2, R * .95, Math.sqrt(s.T)); dot(c, w - R - 6, y, S, { lx: 1, fill: '#fff', eye: INK });
    const size = { size: w < 500 ? 13 : 14 }; text(c, 'electron', 6, h - 10, { ...size, align: 'left' }); text(c, n > 1 ? 'barriers, 1 eV high' : 'barrier, 1 eV high', w / 2, h - 10, size); text(c, 'gets through', w - 6, h - 10, { ...size, align: 'right' });
  }
}
