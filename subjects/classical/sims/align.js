import { Sim, INK, PALE, TAU, clamp, disc, dot, headroom, text } from '../../../js/core/sim.js';
import { arrow } from './kit.js';

const K = .5;
/** K/m for two pendulums joined by a spring, in units of ω₀² = g/ℓ. d makes the left one stiffer. */
export const matrix = d => [[1 + K + d, -K], [-K, 1 + K]];
export const times = (m, [x, y]) => [m[0][0] * x + m[0][1] * y, m[1][0] * x + m[1][1] * y];
export const unit = deg => [Math.cos(deg * Math.PI / 180), Math.sin(deg * Math.PI / 180)];
/** Signed angle from v to Kv, in degrees. */
export function miss(deg, d) { const v = unit(deg), w = times(matrix(d), v); return Math.atan2(v[0] * w[1] - v[1] * w[0], v[0] * w[0] + v[1] * w[1]) * 180 / Math.PI; }

/** An arrow holds the two swings. The matrix K turns it into the arrow of the two pulls. */
export default class Align extends Sim {
  static defaults = { dir: 10, d: 0 };
  static controls = {
    dir: { type: 'range', label: 'Direction of the arrow v', min: 0, max: 180, step: .5, fmt: v => `${v.toFixed(1)}°` },
    d: { type: 'range', label: 'Extra stiffness of the left pendulum', min: 0, max: .6, step: .05, fmt: v => v.toFixed(2) },
  };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  metrics() { const v = unit(this.p.dir), w = times(matrix(this.p.d), v), off = miss(this.p.dir, this.p.d); return { ...this.p, off, w2: v[0] * w[0] + v[1] * w[1], hit: Math.abs(off) < 1 }; }
  readout() { const m = this.metrics(); return [['Angle between v and Kv', `${Math.abs(m.off).toFixed(1)}°`], ['Stretch', m.hit ? m.w2.toFixed(2) : '–']]; }
  geo(w, h) { const top = headroom(h), H = h - top, u = Math.min(H * .205, w * .13); return { top, H, u, x: w * .36, y: top + H * .52 }; }
  drag(px, py, w, h) { const g = this.geo(w, h); let a = Math.atan2(g.y - py, px - g.x) * 180 / Math.PI; if (a < 0) a += 180; this.set({ dir: Math.round(a * 2) / 2 }); }
  draw(c, w, h) {
    const { top, H, u, x, y } = this.geo(w, h), v = unit(this.p.dir), k = times(matrix(this.p.d), v), { hit } = this.metrics();
    c.globalAlpha = .35; c.fillStyle = INK; c.fillRect(x - u * 2.5, y - 1, u * 5, 2); c.fillRect(x - 1, y - u * 2.4, 2, u * 4.8); c.globalAlpha = 1;
    // Where Kv would end for every direction of v.
    const m = matrix(this.p.d); c.fillStyle = PALE; c.beginPath(); for (let i = 0; i < 90; i++) { const q = times(m, unit(i * 4)); c.lineTo(x + q[0] * u, y - q[1] * u); } c.fill();
    c.strokeStyle = INK; c.lineWidth = 2; c.setLineDash([3, 7]); c.beginPath(); c.arc(x, y, u, 0, TAU); c.stroke(); c.setLineDash([]);
    arrow(c, x, y, x + k[0] * u, y - k[1] * u, clamp(u * .14, 6, 14), '#fff'); arrow(c, x, y, x + v[0] * u, y - v[1] * u, clamp(u * .1, 5, 10)); disc(c, x, y, 5);
    const a = this.p.dir * Math.PI / 180, L = u * 1.28; text(c, 'v', x + Math.cos(a + .3) * L, y - Math.sin(a + .3) * L, { size: 17 }); const b = Math.atan2(k[1], k[0]), M = Math.hypot(...k) * u; text(c, 'Kv', clamp(x + Math.cos(b) * (M + 18), 14, w), clamp(y - Math.sin(b) * (M + 16), top + 8, h - 10), { size: 17 });
    const long = H > 170 ? ' pendulum' : ''; text(c, `left${long}`, x + u * 2.5, y + 13, { size: 13, align: 'right' }); text(c, `right${long}`, x + 8, y - u * 2.3, { size: 13, align: 'left' });
    // The same two numbers as two pendulums.
    const px = [w * .765, w * .9], ty = top + H * .2, len = H * .45, r = clamp(w * .026, 9, 20), amp = Math.min(.35, (px[1] - px[0] - 2 * r) / 2 / len) * Math.cos(this.t * 3.1);
    c.fillStyle = INK; c.fillRect(px[0] - w * .06, ty - 3, px[1] - px[0] + w * .12, 6);
    px.forEach((q, i) => { const f = v[i] * amp, X = q + Math.sin(f) * len, Y = ty + Math.cos(f) * len; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(q, ty); c.lineTo(X, Y); c.stroke(); dot(c, X, Y, r, { lx: Math.sign(v[i]) * .6 }); });
    text(c, hit ? 'a normal mode' : 'the shape v', (px[0] + px[1]) / 2, ty + len + r + 16, { size: 14 });
  }
}
