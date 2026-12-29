import { Sim, INK, PALE, TAU, clamp, disc, dot, headroom, lerp, text } from '../../../js/core/sim.js';
import { arrow, num } from './kit.js';

/** Flux of a dipole on the axis through a loop of radius 1, at distance z, as a share of the largest flux. */
export const flux = z => (1 + z * z) ** -1.5;
export const slope = z => -3 * z * (1 + z * z) ** -2.5;
const SPAN = 2.6;

/** A magnet passes through a ring. Time is frozen: you choose the place and the speed. */
export default class Pass extends Sim {
  static defaults = { z: -1.6, v: 1 };
  static controls = {
    z: { type: 'range', label: 'Place of the magnet, in ring radii', min: -SPAN, max: SPAN, step: .02, fmt: v => num(v) },
    v: { type: 'range', label: 'Speed of the magnet at that moment', min: 0, max: 2, step: .05, fmt: v => v.toFixed(2) },
  };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  metrics() { const { z, v } = this.p; return { z, v, flux: flux(z), rate: slope(z) * v, emf: -slope(z) * v }; }
  readout() { const m = this.metrics(); return [['Flux Φ through the ring', num(m.flux)], ['emf around it', num(m.emf)]]; }
  drag(px, py, w) { this.set({ z: Math.round(clamp((px / w - .5) / .44, -1, 1) * SPAN * 50) / 50 }); }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, X = z => w * (.5 + .44 * z / SPAN), m = this.metrics(), u = X(1) - X(0), y = top + H * .24, r = Math.min(H * .2, u * 1.2), base = top + H * .92, A = H * .38;
    // The ring, seen at a slant: its far half behind the magnet, its near half in front.
    c.strokeStyle = INK; c.lineWidth = clamp(H * .03, 5, 11); c.beginPath(); c.ellipse(X(0), y, r * .34, r, 0, Math.PI / 2, Math.PI * 1.5, true); c.stroke();
    const s = clamp(r * .42, 11, 34), mx = X(m.z); dot(c, mx, y, s, { lx: 1, blink: this.t % 4 > 3.85 });
    if (m.v > .05) arrow(c, mx + s + 4, y, mx + s + 6 + m.v * u * .35, y, 5);
    c.beginPath(); c.ellipse(X(0), y, r * .34, r, 0, Math.PI / 2, -Math.PI / 2); const ring = clamp(H * .03, 5, 11); c.strokeStyle = PALE; c.lineWidth = ring + 5; c.stroke(); c.strokeStyle = INK; c.lineWidth = ring; c.stroke(); text(c, 'N', mx + s * .5, y + s * .52, { size: Math.max(9, s * .5), weight: 700, fill: '#fff' });
    // Flux to the right counts as positive, and we see the right face of the ring. So a positive emf runs anticlockwise here.
    if (Math.abs(m.emf) > .02) for (let k = 0; k < 3; k++) { const a = -Math.sign(m.emf) * this.t * (1 + 2 * Math.abs(m.emf)) + k * TAU / 3; disc(c, X(0) + r * .34 * Math.cos(a), y + r * Math.sin(a), 1.5 + 4 * Math.min(1, Math.abs(m.emf)), '#fff'); }
    // The flux as a hill over the magnet's place, with its slope at this moment.
    c.fillStyle = PALE; c.beginPath(); c.moveTo(X(-SPAN), base); for (let i = 0; i <= 120; i++) { const z = lerp(-SPAN, SPAN, i / 120); c.lineTo(X(z), base - A * flux(z)); } c.lineTo(X(SPAN), base); c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
    text(c, 'flux Φ', X(0), base - A * .4, { size: w < 500 ? 14 : 20 }); text(c, 'ring', X(0) + r * .34 + 10, y - r * .8, { size: w < 500 ? 12 : 14, align: 'left' });
    const fy = base - A * m.flux, dx = u * .7, dy = -A * slope(m.z) * .7; c.strokeStyle = '#fff'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(mx - dx, fy - dy); c.lineTo(mx + dx, fy + dy); c.stroke(); c.lineCap = 'butt'; disc(c, mx, fy, 8); disc(c, mx, fy, 4, '#fff');
  }
}
