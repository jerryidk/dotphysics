import { Sim, INK, PALE, TAU, clamp, disc, dot, headroom } from '../../../js/core/sim.js';
import { num, tag } from './kit.js';

/*
 * Long thick wires seen end on, radius WIRE, with the current spread evenly. Positive current
 * comes towards you. The field is in units where a full lap around a wire collects its current.
 */
export const WIRE = .7, WHEEL = .34;
export function magnetic(wires, x, y) { let bx = 0, by = 0; for (const [I, a] of wires) { const dx = x - a, k = I / TAU / Math.max(dx * dx + y * y, WIRE * WIRE); bx -= k * y; by += k * dx; } return [bx, by]; }
/** Field along the path times path length, summed over one counter-clockwise lap of a circle. */
export function lap(wires, cx, cy, r, n = 720) { let s = 0; for (let i = 0; i < n; i++) { const a = TAU * (i + .5) / n, [bx, by] = magnetic(wires, cx + r * Math.cos(a), cy + r * Math.sin(a)); s += (by * Math.cos(a) - bx * Math.sin(a)) * r * TAU / n; } return s; }

export default class Whirl extends Sim {
  static defaults = { tool: 'wheel', px: -2.2, py: .7, R: 1, I1: 10, I2: 0, x1: 0, x2: .85 };
  static controls = {
    px: { type: 'range', label: 'Wheel, left to right', min: -3, max: 3, step: .05, fmt: v => num(v, 1) },
    py: { type: 'range', label: 'Wheel, up and down', min: -1.6, max: 1.6, step: .05, fmt: v => num(v, 1) },
    R: { type: 'range', label: 'Size of the lap', min: .9, max: 2, step: .01, fmt: v => `${v.toFixed(2)} cm radius` },
    I2: { type: 'range', label: 'Current in the right wire', min: -20, max: 20, step: 1, fmt: v => `${num(v, 0)} A` },
  };
  init() { this.t = 0; this.turn = 0; this.lapAt = 0; }
  get wires() { return [[this.p.I1, this.p.x1], ...(this.p.tool === 'cable' ? [[this.p.I2, this.p.x2]] : [])]; }
  spin() { return lap(this.wires, this.p.px, this.p.py, WHEEL, 120) / (Math.PI * WHEEL ** 2) / 2; }
  step(dt) { this.t += dt; if (this.p.tool === 'wheel') this.turn += this.spin() * dt * .8; else this.lapAt = (this.lapAt + dt * 1.1 / this.p.R) % TAU; }
  metrics() { const [bx, by] = magnetic(this.wires, this.p.px, this.p.py); return { ...this.p, spin: this.spin(), B: Math.hypot(bx, by), total: lap(this.wires, 0, 0, this.p.R), length: TAU * this.p.R }; }
  readout() { const m = this.metrics(); if (this.p.tool === 'none') return [['Current towards you', `${num(this.p.I1, 0)} A`]]; return this.p.tool === 'wheel' ? [['Field at the wheel', num(m.B, 2)], ['Spin of the wheel', num(m.spin, 2)]] : [['Length of one lap', `${m.length.toFixed(1)} cm`], ['Circulation, one lap', `${num(m.total, 1)} A`]]; }
  geo(w, h) { const top = headroom(h), H = h - top; return { u: Math.min(w / 6.6, H / 4.5), x: w / 2, y: top + H / 2 }; }
  drag(px, py, w, h) {
    const { u, x, y } = this.geo(w, h), X = (px - x) / u, Y = (y - py) / u, q = v => Math.round(v * 20) / 20;
    if (this.p.tool === 'wheel') this.set({ px: q(clamp(X, -3, 3)), py: q(clamp(Y, -1.6, 1.6)) }); else if (this.enabled?.includes('R')) this.set({ R: Math.round(clamp(Math.hypot(X, Y), .9, 2) * 100) / 100 });
  }
  draw(c, w, h) {
    const { u, x, y } = this.geo(w, h), top = headroom(h), { p } = this;
    for (const [I, a] of this.wires) {
      const X = x + u * a, r = u * WIRE; disc(c, X, y, r, PALE); c.strokeStyle = INK; c.lineWidth = 5; c.stroke();
      if (I > 0) disc(c, X, y, r * .2); else if (I < 0) { c.lineWidth = r * .16; c.beginPath(); c.moveTo(X - r * .3, y - r * .3); c.lineTo(X + r * .3, y + r * .3); c.moveTo(X + r * .3, y - r * .3); c.lineTo(X - r * .3, y + r * .3); c.stroke(); }
    }
    // Compass needles: dark end north, all the same size, because a compass only shows direction.
    const g = Math.max(.62, 27 / u), nx = Math.ceil(w / 2 / u / g), ny = Math.ceil(h / 2 / u / g), L = g * u * .4, W = L * .3;
    for (let i = -nx; i <= nx; i++) for (let j = -ny; j <= ny; j++) {
      const X = i * g, Y = j * g, px = x + u * X, py = y - u * Y; if (py < top + 4 || py > h || this.wires.some(([, a]) => Math.hypot(X - a, Y) < WIRE + .1)) continue;
      const [bx, by] = magnetic(this.wires, X, Y), B = Math.hypot(bx, by); if (B < .02) { disc(c, px, py, 2.5); continue; }
      const cx = bx / B, cy = -by / B;
      for (const [s, f] of [[-1, '#fff'], [1, INK]]) { c.fillStyle = f; c.beginPath(); c.moveTo(px + s * cx * L, py + s * cy * L); c.lineTo(px - cy * W, py + cx * W); c.lineTo(px + cy * W, py - cx * W); c.fill(); }
    }
    for (const [I, a] of this.wires) tag(c, `${num(I, 0)} A`, x + u * a, y + u * WIRE + 13, { size: w < 500 ? 11 : 14 });
    if (p.tool === 'none') return;
    if (p.tool === 'wheel') {
      const X = x + u * p.px, Y = y - u * p.py, r = u * WHEEL * 1.25; disc(c, X, Y, r * 1.12, '#fff'); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
      for (let k = 0; k < 4; k++) { const a = -this.turn + k * TAU / 4; c.lineWidth = r * .26; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + r * .8 * Math.cos(a), Y + r * .8 * Math.sin(a)); c.stroke(); if (!k) { disc(c, X + r * .74 * Math.cos(a), Y + r * .74 * Math.sin(a), r * .3); disc(c, X + r * .74 * Math.cos(a), Y + r * .74 * Math.sin(a), r * .14, '#fff'); } }
      return;
    }
    const R = u * p.R; c.strokeStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.arc(x, y, R, 0, TAU); c.stroke(); c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.arc(x, y, R, 0, -this.lapAt, true); c.stroke();
    const a = this.lapAt; dot(c, x + R * Math.cos(a), y - R * Math.sin(a), clamp(u * .2, 9, 20), { lx: -Math.sin(a), ly: -Math.cos(a), blink: this.t % 4 > 3.85 });
  }
}
