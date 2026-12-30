import { Sim, INK, PALE, clamp, disc, dot, headroom, text } from '../../../js/core/sim.js';
import { num, tag } from './kit.js';
import { gamma } from './ride.js';

/** E along y and cB along z, seen from a frame that moves along x at speed b. */
export const boost = (E, cB, b) => { const g = gamma(b); return [g * (E - b * cB), g * (cB - b * E)]; };
const M = 3;

export default class Boost extends Sim {
  static defaults = { E: 2, cB: 1, b: 0 };
  static controls = {
    b: { type: 'range', label: 'Your speed β along x', min: -.9, max: .9, step: .01, fmt: v => num(v) },
    E: { type: 'range', label: 'E in the lab', min: 0, max: 2.5, step: .05, fmt: v => v.toFixed(2) },
    cB: { type: 'range', label: 'cB in the lab', min: 0, max: 2.5, step: .05, fmt: v => v.toFixed(2) },
  };
  init() { this.t = 0; this.begin(); }
  begin() { this.lo = this.hi = this.p.b; }
  changed() { this.lo = Math.min(this.lo ?? 1, this.p.b); this.hi = Math.max(this.hi ?? -1, this.p.b); }
  step(dt) { this.t += dt; }
  metrics() { const { E, cB, b } = this.p, [e, m] = boost(E, cB, b); return { ...this.p, e, m, inv: e * e - m * m, span: this.hi - this.lo }; }
  readout() { const m = this.metrics(); return [['You measure E, cB', `${num(m.e)}, ${num(m.m)}`], ['E² − c²B²', num(m.inv)]]; }
  geo(w, h) { const top = headroom(h), H = h - top; return { ux: Math.min(w * .42, H * .9) / M, uy: H * .46 / M, x: w / 2, y: top + H / 2, top, H }; }
  drag(px, py, w, h) { if (!this.enabled?.includes('b')) return; const g = this.geo(w, h); let best = 1e9, at = 0; for (let b = -90; b <= 90; b++) { const [e, m] = boost(this.p.E, this.p.cB, b / 100), d = (g.x + e * g.ux - px) ** 2 + (g.y - m * g.uy - py) ** 2; if (d < best) { best = d; at = b / 100; } } this.set({ b: at }); }
  draw(c, w, h) {
    const g = this.geo(w, h), { E, cB } = this.p, m = this.metrics(), at = (e, b) => [g.x + e * g.ux, g.y - b * g.uy];
    // Where E is larger than cB the picture is pale. The edges are light.
    c.fillStyle = PALE; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(g.x, g.y); c.lineTo(...at(s * M, M)); c.lineTo(...at(s * M, -M)); c.fill(); }
    c.fillStyle = INK; c.fillRect(g.x - M * g.ux, g.y - 1.5, 2 * M * g.ux, 3); c.fillRect(g.x - 1.5, g.y - M * g.uy, 3, 2 * M * g.uy);
    text(c, 'E', g.x + M * g.ux + 12, g.y, { size: 17 }); text(c, 'cB', g.x + 18, g.y - (M - .25) * g.uy, { size: 17 });
    c.save(); c.beginPath(); c.rect(g.x - M * g.ux, g.y - M * g.uy, 2 * M * g.ux, 2 * M * g.uy); c.clip(); c.strokeStyle = INK; c.lineWidth = 6; c.lineJoin = 'round'; c.beginPath(); for (let i = -99; i <= 99; i++) c.lineTo(...at(...boost(E, cB, Math.tanh(i / 33)))); c.stroke(); c.restore();
    const [x0, y0] = at(E, cB), [x, y] = at(m.e, m.m); disc(c, x0, y0, 7); disc(c, x0, y0, 4, '#fff'); if (Math.hypot(x - x0, y - y0) > 18) tag(c, 'lab', x0 + 24, y0, { size: w < 500 ? 11 : 14 });
    c.strokeStyle = '#fff'; c.lineWidth = 4; c.setLineDash([2, 7]); c.lineCap = 'round'; c.beginPath(); c.moveTo(x, g.y); c.lineTo(x, y); c.lineTo(g.x, y); c.stroke(); c.setLineDash([]); c.lineCap = 'butt';
    const r = clamp(g.H * .06, 11, 22); if (x > -r && x < w + r) tag(c, 'you', x + r + 20, y, { size: w < 500 ? 11 : 14 }); if (x > -r && x < w + r) dot(c, x, y, r, { lx: Math.sign(this.p.b), blink: this.t % 4 > 3.85 });
  }
}
