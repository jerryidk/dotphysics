import { Sim, INK, PALE, clamp, disc, headroom, lerp, text } from '../../../js/core/sim.js';

/**
 * The shooting method for a particle in a box, with E in units of the lowest level.
 * Starting from ψ(0) = 0, the equation ψ'' = -π²E ψ fixes the whole curve. We only choose E.
 */
export const psi = (E, x) => Math.sin(Math.PI * Math.sqrt(E) * x);

export default class Shoot extends Sim {
  static defaults = { E: .5 };
  static controls = { E: { type: 'range', label: 'Trial energy E', min: .3, max: 10, step: .01, fmt: v => v.toFixed(2) } };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  metrics() { return { E: this.p.E, miss: psi(this.p.E, 1), humps: Math.round(Math.sqrt(this.p.E)) }; }
  readout() { const m = this.metrics(); return [['Energy', m.E.toFixed(2)], ['ψ at the right wall', (Math.abs(m.miss) < .005 ? 0 : m.miss).toFixed(2)]]; }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, x0 = w * .13, x1 = w * .87, y = top + H * .5, A = H * .3, { miss } = this.metrics(), fits = Math.abs(miss) < .02;
    c.fillStyle = PALE; c.fillRect(x0, top + H * .08, x1 - x0, H * .84);
    c.fillStyle = INK; c.fillRect(x0 - 10, top + H * .08, 10, H * .84); c.fillRect(x1, top + H * .08, 10, H * .84);
    c.globalAlpha = .4; c.fillRect(x0, y - 1, x1 - x0, 2); c.globalAlpha = 1;
    c.strokeStyle = INK; c.lineWidth = 6; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
    for (let i = 0; i <= 200; i++) c.lineTo(lerp(x0, x1, i / 200), y - A * psi(this.p.E, i / 200));
    c.stroke();
    const r = clamp(H * .05, 11, 22), ey = y - A * miss;
    if (!fits) { c.lineWidth = 3; c.setLineDash([2, 8]); c.beginPath(); c.moveTo(x1 - 14, y); c.lineTo(x1 - 14, ey); c.stroke(); c.setLineDash([]); }
    disc(c, x1, ey, r * .7);
    text(c, 'ψ = 0', x0 + 8, y + 14, { align: 'left', size: 13 }); text(c, 'wall', x0 + 6, top + H * .08 + 10, { align: 'left', size: 13 }); text(c, 'wall', x1 - 6, top + H * .08 + 10, { align: 'right', size: 13 });
    text(c, fits ? 'This energy fits' : 'This energy does not fit', w / 2, top + H * .88, { size: h < 380 ? 13 : 16 });
  }
}
