import { Sim, INK, PALE, TAU, clamp, dialAngle, dot, headroom, pct, rad, text } from '../../../js/core/sim.js';

export const overlap = (state, axis) => Math.cos(rad(axis - state));

/** A state vector and its shadow on a measurement axis. */
export default class Project extends Sim {
  static defaults = { state: 0, axis: 30 };
  static controls = {
    axis: { type: 'range', label: 'Filter direction θ', min: 0, max: 90, step: 1, fmt: v => `${v}°` },
    state: { type: 'range', label: 'State direction', min: 0, max: 90, step: 1, fmt: v => `${v}°` },
  };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  metrics() { const amp = overlap(this.p.state, this.p.axis); return { ...this.p, amp, P: amp * amp }; }
  readout() { const m = this.metrics(); return [['Shadow length', m.amp.toFixed(2)], ['Chance to pass', pct(m.P)]]; }
  geo(w, h) { const top = headroom(h), H = h - top, R = Math.min(w * .62, H * .74); return { R, x: w * .5 - R * .42, y: top + H * .5 + R * .48 }; }
  drag(px, py, w, h) { const { x, y } = this.geo(w, h); this.set({ axis: Math.round(dialAngle(px, py, x, y, 0, 90)) }); }
  draw(c, w, h) {
    const { R, x, y } = this.geo(w, h), { amp } = this.metrics();
    const P = (deg, r) => [x + Math.sin(rad(deg)) * r, y - Math.cos(rad(deg)) * r];
    c.fillStyle = PALE; c.beginPath(); c.moveTo(x, y); c.arc(x, y, R, -TAU / 4, 0); c.fill();
    c.strokeStyle = INK; c.lineCap = 'round';
    c.lineWidth = 2; c.globalAlpha = .4; c.beginPath(); c.moveTo(x, y - R * 1.04); c.lineTo(x, y); c.lineTo(x + R * 1.04, y); c.stroke(); c.globalAlpha = 1;
    const [ex, ey] = P(this.p.axis, R * 1.02), [sx, sy] = P(this.p.state, R), [fx, fy] = P(this.p.axis, R * amp);
    c.setLineDash([2, 9]); c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke();
    c.lineWidth = 3; c.beginPath(); c.moveTo(sx, sy); c.lineTo(fx, fy); c.stroke(); c.setLineDash([]);
    c.lineWidth = 14; c.globalAlpha = .85; c.beginPath(); c.moveTo(x, y); c.lineTo(fx, fy); c.stroke(); c.globalAlpha = 1;
    const a = Math.atan2(sy - y, sx - x), k = 18;
    c.lineWidth = 6; c.beginPath(); c.moveTo(x, y); c.lineTo(sx - Math.cos(a) * k * .8, sy - Math.sin(a) * k * .8); c.stroke();
    c.fillStyle = INK; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx - Math.cos(a - .45) * k, sy - Math.sin(a - .45) * k); c.lineTo(sx - Math.cos(a + .45) * k, sy - Math.sin(a + .45) * k); c.fill();
    const [lx, ly] = P(this.p.state, R + 20); text(c, '|ψ⟩', lx - (this.p.state < 12 ? 22 : 0), ly, { size: 18 });
    const [tx, ty] = P(this.p.axis, R + 24); if (Math.abs(this.p.axis - this.p.state) > 7) text(c, '|θ⟩', tx, ty, { size: 18 });
    dot(c, x, y, clamp(R * .06, 10, 20), { lx: .6, ly: -.6, blink: this.t % 4 > 3.85 });
  }
}
