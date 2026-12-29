import { Sim, INK, PALE, TAU, clamp, disc, dot, headroom } from '../../../js/core/sim.js';
import { num, tag } from './kit.js';

/** A long coil of radius 1 seen end on, with B = 1 inside and 0 outside. g adds the gradient of χ = g x y. */
export const potential = (x, y, g = 0) => { const k = .5 / Math.max(1, x * x + y * y); return [-k * y + g * y, k * x + g * x]; };
export function around(r, g, n = 720) { let s = 0; for (let i = 0; i < n; i++) { const a = TAU * (i + .5) / n, [ax, ay] = potential(r * Math.cos(a), r * Math.sin(a), g); s += (ay * Math.cos(a) - ax * Math.sin(a)) * r * TAU / n; } return s; }

export default class Gauge extends Sim {
  static defaults = { g: 0, r: 1.6 };
  static controls = {
    g: { type: 'range', label: 'How much ∇χ is added', min: -1, max: 1, step: .01, fmt: v => num(v) },
    r: { type: 'range', label: 'Radius of the loop', min: .3, max: 1.9, step: .01, fmt: v => v.toFixed(2) },
  };
  init() { this.t = 0; this.begin(); }
  begin() { this.lo = this.hi = this.p.g; }
  changed() { this.lo = Math.min(this.lo ?? 0, this.p.g); this.hi = Math.max(this.hi ?? 0, this.p.g); }
  step(dt) { this.t += dt; }
  metrics() { const { g, r } = this.p, h = 1e-3, curl = (x, y) => (potential(x + h, y, g)[1] - potential(x - h, y, g)[1] - potential(x, y + h, g)[0] + potential(x, y - h, g)[0]) / (2 * h); return { g, r, loop: around(r, g), sideways: Math.abs(potential(.3, .6, g)[0]) / .6, inside: curl(.3, .2), outside: curl(1.3, .4), span: this.hi - this.lo }; }
  readout() { const m = this.metrics(); return [['Sum around the loop', num(m.loop)], ['Curl in, out', `${num(m.inside)}, ${num(m.outside)}`]]; }
  geo(w, h) { const top = headroom(h), H = h - top; return { u: Math.min(w / 4.2, H / 4.1), x: w / 2, y: top + H / 2 }; }
  drag(px, py, w, h) { if (!this.enabled?.includes('r')) return; const { u, x, y } = this.geo(w, h); this.set({ r: Math.round(clamp(Math.hypot(px - x, py - y) / u, .3, 1.9) * 100) / 100 }); }
  draw(c, w, h) {
    const { u, x, y } = this.geo(w, h), top = headroom(h), { g, r } = this.p;
    disc(c, x, y, u, '#fff'); c.strokeStyle = INK; c.lineWidth = 6; c.stroke();
    // Short curved streaks that follow A, longer where it is stronger.
    const d = Math.max(.3, 25 / u), nx = Math.ceil(w / 2 / u / d), ny = Math.ceil(h / 2 / u / d); c.lineCap = 'round'; c.lineWidth = Math.max(3, u * .035); c.strokeStyle = INK; c.fillStyle = INK;
    for (let i = -nx; i <= nx; i++) for (let j = -ny; j <= ny; j++) {
      let X = (i + (j & 1) / 2) * d, Y = j * d; const py = y - u * Y; if (py < top + 6 || py > h) continue;
      const N = 8; c.beginPath(); c.moveTo(x + u * X, py); let ax, ay;
      for (let k = 0; k < N; k++) { [ax, ay] = potential(X, Y, g); const f = Math.min(1, .75 / (Math.hypot(ax, ay) || 1)) * .95 * d / N * 1.5; X += ax * f; Y += ay * f; c.lineTo(x + u * X, y - u * Y); }
      c.stroke(); const s = Math.hypot(ax, ay); if (s > .1) disc(c, x + u * X, y - u * Y, c.lineWidth * 1.15);
    }
    const small = { size: w < 500 ? 11 : 14, w }; tag(c, 'coil: B = 1', x, y, small); tag(c, 'outside: B = 0', w * .12, h - 14, small);
    c.lineCap = 'butt'; const R = u * r; c.lineWidth = 8; c.strokeStyle = INK; c.beginPath(); c.arc(x, y, R, 0, TAU); c.stroke(); c.lineWidth = 4; c.strokeStyle = '#ffd9cf'; c.stroke();
    const a = this.t * .7 / Math.max(.6, r) % TAU; dot(c, x + R * Math.cos(a), y - R * Math.sin(a), clamp(u * .13, 9, 20), { lx: -Math.sin(a), ly: -Math.cos(a), blink: this.t % 4 > 3.85 });
  }
}
