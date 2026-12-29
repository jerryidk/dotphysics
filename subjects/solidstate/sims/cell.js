import { Sim, INK, PALE, clamp, disc, dot, headroom, text } from '../../../js/core/sim.js';

const S = Math.sqrt(3) / 2;
/** Points of a triangular lattice with spacing 1, from whole numbers of steps. */
export const place = (p, q) => [p + q / 2, q * S];
/** Lattice points per cell spanned by (p,q) and (r,s): the size of a determinant. */
export const points = (p, q, r, s) => Math.abs(p * s - q * r);
export const area = (p, q, r, s) => { const [a, b] = place(p, q), [c, d] = place(r, s); return Math.abs(a * d - b * c); };

const steps = label => ({ type: 'range', label, min: -2, max: 3, step: 1, fmt: v => String(v).replace('-', '−') });
export default class Cell extends Sim {
  static defaults = { p: 1, q: 0, r: 0, s: 1, basis: false };
  static controls = {
    p: steps('First arrow: steps to the right'), q: steps('First arrow: steps up the slope'),
    r: steps('Second arrow: steps to the right'), s: steps('Second arrow: steps up the slope'),
    basis: { type: 'toggle', label: 'Put two atoms at every point' },
  };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  metrics() { const { p, q, r, s, basis } = this.p, n = points(p, q, r, s), len = Math.hypot(...place(r, s)); return { p, q, r, s, basis, n, atoms: n * (basis ? 2 : 1), len }; }
  readout() { const m = this.metrics(); return [['Points per cell', m.n ? String(m.n) : 'no cell'], ...(m.basis ? [['Atoms per cell', String(m.atoms)]] : [])]; }
  geo(w, h) { const top = headroom(h), H = h - top, u = clamp(Math.min(H / 3.7, w / 6.2), 34, 110); return { top, H, u, x: w * .42, y: top + H * .72 }; }
  drag(px, py, w, h, start) {
    const { u, x, y } = this.geo(w, h), Y = (y - py) / u, X = (px - x) / u, { p, q, r, s } = this.p, on = this.enabled ?? [];
    if (start) { const d = (a, b) => Math.hypot(place(a, b)[0] - X, place(a, b)[1] - Y); this.held = on.includes('p') && (!on.includes('r') || d(p, q) < d(r, s)) ? 'p' : 'r'; }
    const b = clamp(Math.round(Y / S), -2, 3), a = clamp(Math.round(X - Y / S / 2), -2, 3); if (!a && !b) return;
    this.set(this.held === 'p' ? { p: a, q: b } : { r: a, s: b });
  }
  draw(c, w, h) {
    const { top, u, x, y } = this.geo(w, h), { p, q, r, s, basis } = this.p, at = (a, b) => { const [X, Y] = place(a, b); return [x + X * u, y - Y * u]; }, [x1, y1] = at(p, q), [x2, y2] = at(r, s), n = points(p, q, r, s);
    c.save(); c.beginPath(); c.rect(0, top, w, h - top); c.clip();
    const par = (i, j) => { const ox = i * (x1 - x) + j * (x2 - x), oy = i * (y1 - y) + j * (y2 - y); c.beginPath(); c.moveTo(x + ox, y + oy); c.lineTo(x1 + ox, y1 + oy); c.lineTo(x1 + x2 - x + ox, y1 + y2 - y + oy); c.lineTo(x2 + ox, y2 + oy); c.closePath(); };
    if (n) { c.strokeStyle = INK; c.lineWidth = 1.5; c.globalAlpha = .4; if (!basis) for (let i = -13; i <= 13; i++) for (let j = -9; j <= 9; j++) { par(i, j); c.stroke(); } c.globalAlpha = 1; c.fillStyle = PALE; par(0, 0); c.fill(); }
    const R = clamp(u * .1, 5, 10);
    for (let b = -4; b <= 7; b++) for (let a = -12; a <= 12; a++) { const [X, Y] = at(a, b); if (X < -u || X > w + u || Y < top - u || Y > h + u) continue; disc(c, X, Y, R); if (basis) { const Y2 = Y - u / Math.sqrt(3); c.lineWidth = 3; c.strokeStyle = INK; c.beginPath(); for (const [dx, dy] of [[0, 0], [-u / 2, -u * S], [u / 2, -u * S]]) { c.moveTo(X, Y2); c.lineTo(X + dx, Y + dy); } c.stroke(); disc(c, X, Y, R); disc(c, X, Y2, R + 1); disc(c, X, Y2, R - 2, '#fff'); } }
    const arrow = (X, Y, name) => { const L = Math.hypot(X - x, Y - y); if (L < 4) return; const a = Math.atan2(Y - y, X - x), k = 20; c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.moveTo(x, y); c.lineTo(X - Math.cos(a) * k, Y - Math.sin(a) * k); c.stroke(); c.fillStyle = INK; c.beginPath(); c.moveTo(X, Y); c.lineTo(X - Math.cos(a - .5) * k * 1.3, Y - Math.sin(a - .5) * k * 1.3); c.lineTo(X - Math.cos(a + .5) * k * 1.3, Y - Math.sin(a + .5) * k * 1.3); c.fill();
      const mx = (x + X) / 2, my = (y + Y) / 2, side = name === 'a₁' ? 1 : -1; disc(c, mx - Math.sin(a) * 20 * side, my + Math.cos(a) * 20 * side, 13, '#fff'); text(c, name, mx - Math.sin(a) * 20 * side, my + Math.cos(a) * 20 * side + 1, { size: 15 }); };
    arrow(x1, y1, 'a₁'); arrow(x2, y2, 'a₂');
    dot(c, x, y, clamp(u * .19, 9, 18), { lx: .6, ly: -.6, blink: this.t % 4 > 3.85 });
    c.restore();
  }
}
