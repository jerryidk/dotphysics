import { Sim, INK, PALE, TAU, clamp, dot, headroom, randn, text } from '../../../js/core/sim.js';
import { G, rk4, trace } from './kit.js';

export const R = .25, W0 = Math.sqrt(G / R), CRITICAL = W0 / TAU; // metres, rad/s, turns per second
const DRAG = 3; // friction, per second
/** Where the bead rests, in radians, at a spin in turns per second. */
export const rest = spin => { const l = (spin / CRITICAL) ** 2; return l <= 1 ? 0 : Math.acos(1 / l); };
/** θ'' for a bead on a hoop that spins about its vertical diameter. */
export const turning = (th, v, spin, drag = DRAG) => Math.sin(th) * ((TAU * spin) ** 2 * Math.cos(th) - G / R) - drag * v;

/** The hoop as seen by someone who turns with it. Friction and a faint tremble are included. */
export default class Hoop extends Sim {
  static defaults = { spin: .3 };
  static controls = {
    spin: { type: 'range', label: 'Spin of the hoop', min: 0, max: 3, step: .01, fmt: v => `${v.toFixed(2)} turns/s` },
    nudge: { type: 'action', label: 'Push the bead' },
  };
  init() { this.t = 0; this.s = [.02, 0]; this.turn = 0; this.top = 0; }
  begin() { this.top = this.p.spin; }
  changed() { this.top = Math.max(this.top ?? 0, this.p.spin); }
  act(k) { if (k === 'nudge') this.s[1] += (Math.random() < .5 ? -1 : 1) * 5; }
  drag(px, py, w, h) { const g = this.geo(w, h); this.s = [Math.atan2(px - g.x, py - g.y), 0]; }
  step(dt) {
    this.t += dt; this.turn += dt * this.p.spin * TAU;
    this.s[1] += randn() * .03 * Math.sqrt(dt * 60);
    for (let i = 0; i < 8; i++) this.s = rk4(([a, v]) => [v, turning(a, v, this.p.spin)], this.s, dt / 8);
    if (Math.abs(this.s[0]) > Math.PI) this.s[0] -= Math.sign(this.s[0]) * TAU;
  }
  metrics() { return { spin: this.p.spin, angle: Math.abs(this.s[0]) * 180 / Math.PI, speed: Math.abs(this.s[1]), top: this.top }; }
  readout() { return [['Spin', `${this.p.spin.toFixed(2)} turns/s`], ['Angle from the bottom', `${Math.round(this.metrics().angle)}°`]]; }
  geo(w, h) { const top = headroom(h), H = h - top; return { r: Math.min(H * .42, w * .34), x: w / 2, y: top + H * .47, top, H }; }
  draw(c, w, h) {
    const { r, x, y, H } = this.geo(w, h), a = this.s[0], q = clamp(r * .17, 12, 30);
    c.fillStyle = PALE; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    // Pale meridians turn with the hoop, so its spin can be seen.
    for (let k = 0; k < 4; k++) { const f = Math.cos(this.turn + k * Math.PI / 4); c.save(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, Math.abs(f) * r, r, 0, 0, TAU); c.stroke(); c.restore(); }
    c.strokeStyle = INK; c.lineWidth = clamp(r * .06, 6, 12); c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
    trace(c, [[x, y - r - 9], [x, y + r + 9]], { width: 3, dash: [2, 8] });
    c.fillStyle = INK; c.fillRect(x - r * .3, Math.min(h - 6, y + r + 9), r * .6, 6);
    if (Math.abs(a) > .05) { trace(c, [[x, y], [x + Math.sin(a) * r, y + Math.cos(a) * r]], { width: 3 }); c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r * .3, Math.PI / 2 - Math.max(a, 0), Math.PI / 2 - Math.min(a, 0)); c.stroke(); }
    dot(c, x + Math.sin(a) * r, y + Math.cos(a) * r, q, { lx: clamp(this.s[1], -1, 1), ly: Math.abs(a) > .1 ? -.6 : .3, blink: this.t % 4 > 3.85 });
    if (h - y - r > 50) text(c, 'seen by someone turning with the hoop', x, h - 14, { size: 13 });
  }
}
