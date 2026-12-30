import { Sim, INK, PALE, TAU, clamp, disc, dot, headroom, lerp, text } from '../../../js/core/sim.js';
import { num, rk4, trace } from './kit.js';

/* Mass 1, ℓ = 1, pull 1/rⁿ. The circular orbit then has r = 1 for every n. */
export const veff = (r, n) => 1 / (2 * r * r) - 1 / ((n - 1) * r ** (n - 1));
export const lowest = n => .5 - 1 / (n - 1);
const move = n => ([r, v]) => [v, r ** -3 - r ** -n, r ** -2];
const zero = (f, a, b) => { for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (f(m) > 0 === f(a) > 0) a = m; else b = m; } return (a + b) / 2; };
/** Nearest and farthest distance at energy E. */
export function turning(E, n) { const f = r => veff(r, n) - E; if (f(1) >= -1e-12) return [1, 1]; return [zero(f, .05, 1), f(60) > 0 ? zero(f, 1, 60) : Infinity]; }
/** Angle travelled from one nearest point to the next, in degrees. */
export function between(up, n) {
  const [r0, r1] = turning(lowest(n) + up, n); if (r1 === Infinity) return NaN; if (r1 - r0 < 1e-3) return 360 / Math.sqrt(3 - n);
  const f = move(n), h = .002; let s = [r0, 0, 0], p = s; for (let i = 0; i < 200000; i++) { p = s; s = rk4(f, s, h); if (p[1] < 0 && s[1] >= 0) return (p[2] + (s[2] - p[2]) * -p[1] / (s[1] - p[1])) * 360 / TAU; } return NaN;
}

/** The effective potential for the distance r, next to the orbit it belongs to. */
export default class Radial extends Sim {
  static defaults = { up: .12, n: 2 };
  static controls = {
    up: { type: 'range', label: 'Energy above the lowest possible', min: 0, max: .25, step: .005, fmt: v => v.toFixed(3) },
    n: { type: 'range', label: 'The pull falls off as 1/rⁿ, with n', min: 1.6, max: 2.4, step: .01, fmt: v => v.toFixed(2) },
  };
  init() { this.t = 0; this.plan(); }
  changed(c) { if (c.up || c.n) this.plan(); }
  plan() {
    const { up, n } = this.p; this.E = lowest(n) + up; this.ends = turning(this.E, n); this.turn = between(up, n);
    const f = move(n); let s = [this.ends[0], 0, 0]; this.path = [s]; for (let i = 0; i < 2400 && s[0] < 5; i++) { for (let j = 0; j < 4; j++) s = rk4(f, s, .006); this.path.push(s); } this.at = 0;
  }
  step(dt) { this.t += dt; this.at = (this.at + dt * 1.8 / .024) % (this.path.length - 1); }
  metrics() { return { ...this.p, E: this.E, near: this.ends[0], far: this.ends[1], turn: this.turn }; }
  readout() { return [['Energy E', num(this.E, 3)], ['Angle, nearest to nearest', Number.isNaN(this.turn) ? '–' : `${this.turn.toFixed(0)}°`]]; }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, tall = w < H * 1.15, A = tall ? [0, top, w, H * .42] : [0, top, w * .5, H], B = tall ? [0, top + H * .44, w, H * .56] : [w * .5, top, w * .5, H], n = this.p.n, k = Math.floor(this.at), s = this.path[k].map((v, i) => lerp(v, this.path[k + 1][i], this.at - k));
    const lo = lowest(n), X = r => A[0] + A[2] * (.02 + .96 * r / 4), Y = v => A[1] + A[3] * (.74 - (v - lo) / .62 * .68), [a, b] = this.ends;
    c.save(); c.beginPath(); c.rect(...A); c.clip();
    c.fillStyle = INK; c.beginPath(); c.moveTo(X(0), A[1] + A[3]); for (let r = .3; r <= 4.001; r += .02) c.lineTo(X(r), Math.max(A[1] - 20, Y(veff(r, n)))); c.lineTo(X(4), A[1] + A[3]); c.lineTo(X(0), A[1] + A[3]); c.lineTo(X(0), A[1] - 20); c.lineTo(X(.3), A[1] - 20); c.fill();
    trace(c, [[X(a), Y(this.E)], [X(Math.min(b, 4)), Y(this.E)]], { width: 4, color: '#fff' }); c.restore();
    const q = clamp(H * .045, 9, 18); text(c, 'landscape: effective potential', A[0] + A[2] - 8, A[1] + 10, { size: A[2] < 260 ? 11 : 13, align: 'right' }); text(c, 'distance r', X(2), A[1] + A[3] - 12, { size: 13, fill: '#fff' }); if (s[0] < 4) dot(c, X(s[0]), Y(this.E), q, { fill: '#fff', eye: INK, lx: clamp(s[1] * 2, -1, 1) });
    const cx = B[0] + B[2] / 2, cy = B[1] + B[3] * .5, R = Math.min(B[2], B[3]) * .46, u = R / Math.max(1.6, Math.min(b, 4)), P = ([r, , f]) => [cx + Math.cos(f) * r * u, cy - Math.sin(f) * r * u];
    if (b < 5) { disc(c, cx, cy, b * u, PALE); }
    trace(c, this.path.map(P), { width: 2, alpha: .55 }); trace(c, this.path.slice(Math.max(0, k - 90), k + 1).map(P), { width: 5 });
    disc(c, cx, cy, clamp(R * .09, 6, 14), '#fff'); const [x, y] = P(s); dot(c, x, y, q, { lx: clamp((cx - x) / R, -1, 1), ly: clamp((cy - y) / R, -1, 1), blink: this.t % 4 > 3.85 });
  }
}
