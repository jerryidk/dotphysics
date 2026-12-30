import { Sim, INK, PALE, TAU, clamp, disc, dot, headroom, lerp, text } from '../../../js/core/sim.js';
import { arrow, num, tag } from './kit.js';

/** Field of a long rod of radius 1, evenly charged, in units of ρ/ε₀ times the radius. */
export const rod = (x, y) => { const r2 = x * x + y * y, k = r2 < 1 ? .5 : .5 / r2; return [k * x, k * y]; };
/** Flux out through each side of a square box: right, top, left, bottom. */
export function sides(x, y, s, n = 200) {
  const f = [0, 0, 0, 0], d = s / n;
  for (let i = 0; i < n; i++) { const o = -s / 2 + (i + .5) * d; f[0] += rod(x + s / 2, y + o)[0] * d; f[1] += rod(x + o, y + s / 2)[1] * d; f[2] -= rod(x - s / 2, y + o)[0] * d; f[3] -= rod(x + o, y - s / 2)[1] * d; }
  return f;
}

export default class DivBox extends Sim {
  static defaults = { x: .9, y: .45, s: .8 };
  static controls = {
    x: { type: 'range', label: 'Box, left to right', min: -2.4, max: 2.4, step: .05, fmt: v => num(v) },
    y: { type: 'range', label: 'Box, up and down', min: -1.2, max: 1.2, step: .05, fmt: v => num(v) },
    s: { type: 'range', label: 'Side of the box', min: .15, max: 1, step: .01, fmt: v => v.toFixed(2) },
  };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  metrics() { const f = sides(this.p.x, this.p.y, this.p.s), net = f.reduce((a, b) => a + b, 0); return { ...this.p, sides: f, net, div: net / this.p.s ** 2 }; }
  readout() { const m = this.metrics(); return [['Net flux', num(m.net, 3)], ['Flux ÷ area of the box', `${num(m.div)} ρ/ε₀`]]; }
  geo(w, h) { const top = headroom(h), H = h - top; return { u: Math.min(w / 5.4, H / 3), x: w / 2, y: top + H / 2 }; }
  drag(px, py, w, h) { const { u, x, y } = this.geo(w, h), q = v => Math.round(v * 20) / 20; this.set({ x: q(clamp((px - x) / u, -2.4, 2.4)), y: q(clamp((y - py) / u, -1.2, 1.2)) }); }
  draw(c, w, h) {
    const { u, x, y } = this.geo(w, h), { p } = this, top = headroom(h), m = this.metrics();
    disc(c, x, y, u, PALE); 
    const g = Math.max(.36, 34 / u), nx = Math.ceil(w / 2 / u / g), ny = Math.ceil(h / 2 / u / g); c.globalAlpha = .55;
    for (let i = -nx; i <= nx; i++) for (let j = -ny; j <= ny; j++) { const X = (i + .5) * g, Y = (j + .5) * g, [ex, ey] = rod(X, Y), px = x + u * X, py = y - u * Y; if (py < top || py > h) continue; const l = u * g * 1.7; arrow(c, px - ex * l / 2, py + ey * l / 2, px + ex * l / 2, py - ey * l / 2, 2.4); }
    c.globalAlpha = 1;
    const bx = x + u * p.x, by = y - u * p.y, s = u * p.s / 2;
    c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(bx - s, by - s, 2 * s, 2 * s); c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(bx - s, by - s, 2 * s, 2 * s);
    tag(c, 'charged rod', x, y + u * .84, { size: w < 500 ? 11 : 14 });
    // One fat arrow per side: length shows the flux through that side.
    [[1, 0], [0, -1], [-1, 0], [0, 1]].forEach(([dx, dy], i) => { const L = clamp(m.sides[i] * u * 2.2, -u, u); if (Math.abs(L) < 1.5) return; const X = bx + dx * s, Y = by + dy * s; if (L > 0) arrow(c, X, Y, X + dx * L, Y + dy * L, 7); else arrow(c, X - dx * L, Y - dy * L, X, Y, 7); });
  }
}
