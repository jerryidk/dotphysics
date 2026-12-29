import { Sim, INK, PALE, TAU, disc, headroom, rad, text } from '../../../js/core/sim.js';

/** Two amplitudes: the first is 1, the second has length `size` and phase `phi` in degrees. */
export const total = (phi, size = 1) => ({ re: 1 + size * Math.cos(rad(phi)), im: size * Math.sin(rad(phi)) });

export default class Phasor extends Sim {
  static defaults = { phi: 60, size: 1 };
  static controls = {
    phi: { type: 'range', label: 'Phase φ of ψ₂', min: 0, max: 360, step: 1, fmt: v => `${v}°` },
    size: { type: 'range', label: 'Length of ψ₂', min: 0, max: 1, step: .01, fmt: v => v.toFixed(2) },
  };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  metrics() { const z = total(this.p.phi, this.p.size), len = Math.hypot(z.re, z.im); return { ...this.p, ...z, len, P: len * len }; }
  readout() { const m = this.metrics(); return [['Length of ψ', m.len.toFixed(2)], ['Length squared', m.P.toFixed(2)]]; }
  geo(w, h) { const top = headroom(h), H = h - top, u = Math.min(w * .27, H * .3); return { u, x: w * .5 - u * .75, y: top + H * .5 }; }
  drag(px, py, w, h) {
    const { u, x, y } = this.geo(w, h);
    this.set({ phi: Math.round((Math.atan2(y - py, px - x - u) * 180 / Math.PI + 360) % 360) });
  }
  draw(c, w, h) {
    const { u, x, y } = this.geo(w, h), m = this.metrics(), ax = x + u, bx = x + m.re * u, by = y - m.im * u;
    // The square on the total arrow has an area equal to the probability.
    const nx = -(by - y), ny = bx - x, s = m.im > 0 ? -1 : 1;
    c.fillStyle = PALE; c.beginPath(); c.moveTo(x, y); c.lineTo(bx, by); c.lineTo(bx - s * nx, by - s * ny); c.lineTo(x - s * nx, y - s * ny); c.fill();
    c.strokeStyle = INK; c.lineWidth = 2; c.globalAlpha = .35;
    c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.moveTo(x, headroom(h)); c.lineTo(x, h); c.stroke();
    c.setLineDash([3, 8]); c.beginPath(); c.arc(ax, y, u * this.p.size, 0, TAU); c.stroke(); c.setLineDash([]);
    c.globalAlpha = 1;
    text(c, 'real', w - 26, y + 16); text(c, 'imaginary', x + 8, h - 16, { align: 'left' });
    const arrow = (x0, y0, x1, y1, width) => {
      const L = Math.hypot(x1 - x0, y1 - y0); if (L < 3) return disc(c, x0, y0, width);
      const a = Math.atan2(y1 - y0, x1 - x0), k = Math.min(width * 2.6, L * .6);
      c.lineWidth = width; c.lineCap = 'butt'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 - Math.cos(a) * k * .9, y1 - Math.sin(a) * k * .9); c.stroke();
      c.fillStyle = INK; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 - Math.cos(a - .5) * k, y1 - Math.sin(a - .5) * k); c.lineTo(x1 - Math.cos(a + .5) * k, y1 - Math.sin(a + .5) * k); c.fill();
    };
    arrow(x, y, ax, y, 5); 
    // Half a turn puts ψ₂ on top of ψ₁. Lift it a little so that both can be seen.
    const lift = Math.max(0, 1 - Math.abs(this.p.phi - 180) / 12) * 9;
    arrow(ax, y - lift, bx, by - lift, 5); arrow(x, y, bx, by, 10);
    if (this.p.size > .2 && this.p.phi > 4) { c.lineWidth = 3; c.beginPath(); c.arc(ax, y, u * .2, 0, -rad(this.p.phi), true); c.stroke(); }
    text(c, 'ψ₁', x + u / 2, y + 20, { size: 18 });
    const mid = rad(this.p.phi); text(c, 'ψ₂', ax + Math.cos(mid) * u * .55 + 20 * Math.sin(mid), y - Math.sin(mid) * u * .55 + 20 * Math.cos(mid) - lift, { size: 18 });
    // The total, named beside its arrow.
    const L = m.len * u, ox = -s * nx / L, oy = -s * ny / L;
    if (L > 34) text(c, 'ψ', (x + bx) / 2 - ox * 18, (y + by) / 2 - oy * 18, { size: 18 });
    if (L > 74) text(c, '|ψ|²', (x + bx) / 2 + ox * L * .62, (y + by) / 2 + oy * L * .62, { size: 16 });
  }
}
