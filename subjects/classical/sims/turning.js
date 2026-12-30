import { Sim, PALE, TAU, clamp, disc, dot, headroom, text } from '../../../js/core/sim.js';
import { rk4, trace } from './kit.js';

export const GM = 4 * Math.PI ** 2; // AU³/yr², one solar mass
/* Energy per mass ½v² − GM/r − β/r². With h = r²φ', the orbit is exactly 1/r = (1 + e cos νφ)/p. */
export const orbit = ({ p, e, nu }) => { const h2 = GM * p / nu ** 2; return { h: Math.sqrt(h2), beta: h2 * (1 - nu * nu) / 2 }; };
export const pull = beta => ([x, y, u, v]) => { const r2 = x * x + y * y, k = -(GM / r2 ** 1.5 + 2 * beta / r2 ** 2); return [u, v, k * x, k * y]; };
const MAX = 12, DT = .01, SUB = 20;

/** A planet whose ellipse turns, with a cursor that reads distance and angle. */
export default class Turning extends Sim {
  static defaults = { t: 0, run: false, secret: { p: 1, e: .4, nu: .94, f0: 1 } };
  static controls = {
    run: { type: 'toggle', label: 'Let time run' },
    t: { type: 'range', label: 'Time', min: 0, max: MAX, step: DT, fmt: v => `${v.toFixed(2)} years` },
  };
  init() { this.clock = 0; this.plan(); }
  changed(c) { if (c.secret) this.plan(); }
  plan() {
    const s = this.p.secret, { h } = orbit(s), f = q => h / s.p ** 2 * (1 + s.e * Math.cos(s.nu * q[0])) ** 2; let q = [s.f0 / s.nu]; this.path = [];
    for (let i = 0; i <= Math.round(MAX / DT); i++) { this.path.push([s.p / (1 + s.e * Math.cos(s.nu * q[0])), q[0]]); for (let j = 0; j < SUB; j++) q = rk4(y => [f(y)], q, DT / SUB); }
    this.far = s.p / (1 - s.e);
  }
  at() { return Math.round(this.p.t / DT); }
  step(dt) { this.clock += dt; if (this.p.run) this.p.t = this.p.t >= MAX - 1e-9 ? 0 : Math.min(MAX, Math.round((this.p.t + dt * .35) * 1000) / 1000); }
  readout() { const [r, f] = this.path[this.at()], d = f * 360 / TAU; return [['Distance', `${r.toFixed(4)} AU`], ['Angle', `${(d - 360 * Math.floor(d / 360)).toFixed(2)}°`]]; }
  drag(px, py, w) { this.set({ t: Math.round(clamp((px / w - .06) / .88, 0, 1) * MAX / DT) * DT }); }
  draw(c, w, h) {
    const top = headroom(h), bar = h - 16, S = bar - 14 - top, cx = w / 2, cy = top + S / 2, u = S * .48 / this.far, P = ([r, f]) => [cx + Math.cos(f) * r * u, cy - Math.sin(f) * r * u], k = this.at();
    disc(c, cx, cy, S * .5, PALE); trace(c, this.path.slice(0, k + 1).map(P), { width: 2, alpha: .5 }); trace(c, this.path.slice(Math.max(0, k - 25), k + 1).map(P), { width: 5 });
    trace(c, [[cx, cy], P(this.path[k])], { width: 2, dash: [2, 7] }); trace(c, [[cx, cy], [cx + S * .5, cy]], { width: 1.5, alpha: .5 }); text(c, 'angle 0°', cx + S * .5 + 8, cy, { size: 13, align: 'left' }); disc(c, cx, cy, clamp(S * .035, 6, 15), '#fff');
    dot(c, ...P(this.path[k]), clamp(S * .035, 8, 16), { blink: this.clock % 4 > 3.85 }); c.fillStyle = PALE; c.fillRect(w * .06, bar - 3, w * .88, 6); disc(c, w * (.06 + .88 * this.p.t / MAX), bar, 8);
  }
}
