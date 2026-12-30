import { Sim, INK, PALE, TAU, clamp, dialAngle, dot, filter, headroom, pct, rad, text } from '../../../js/core/sim.js';

export const overlap = (state, axis) => Math.cos(rad(axis - state));

/** A state vector and its shadow on a measurement axis. */
export default class Project extends Sim {
  static defaults = { state: 0, axis: 30 };
  static controls = {
    axis: { type: 'range', label: 'Filter angle θ', min: 0, max: 90, step: 1, fmt: v => `${v}°` },
    state: { type: 'range', label: 'Photon’s polarisation', min: 0, max: 90, step: 1, fmt: v => `${v}°` },
  };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  metrics() { const amp = overlap(this.p.state, this.p.axis); return { ...this.p, amp, P: amp * amp }; }
  readout() { const m = this.metrics(); return [['Amplitude to pass', m.amp.toFixed(2)], ['Chance to pass', pct(m.P)]]; }
  geo(w, h) { const top = headroom(h), H = h - top, R = Math.min(w * .5, H * .7); return { R, x: w * .5 - R * .5, y: top + H * .5 + R * .56 }; }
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
    // Name both directions, and draw the filter itself at the end of its axis.
    const f = clamp(R * .09, 13, 30), side = this.p.state < 45 ? -1 : 1, [lx, ly] = P(this.p.state, side < 0 ? R * .82 : R * .6), big = w > 500 ? 18 : 15;
    text(c, 'photon |ψ⟩', side < 0 ? lx - 14 : lx + 14, side < 0 ? ly : ly + 26, { size: big, align: side < 0 ? 'right' : 'left' });
    const [tx, ty] = P(this.p.axis, R * 1.03 + f + 6); filter(c, tx, ty, f, this.p.axis);
    text(c, 'filter |θ⟩', tx + f + 12, ty, { size: big, align: 'left' });
    dot(c, x, y, clamp(R * .06, 10, 20), { lx: .6, ly: -.6, blink: this.t % 4 > 3.85 });
  }
}
