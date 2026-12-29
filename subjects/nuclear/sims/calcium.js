import { Sim, INK, PALE, clamp, disc, dot, headroom, lerp, text } from '../../../js/core/sim.js';
import { MN, U, semf } from './data.js';

/** Measured atomic masses of calcium-38 to calcium-50, in u. */
const MASS = [37.976319, 38.970711, 39.9625909, 40.9622779, 41.9586178, 42.9587664, 43.9554816, 44.9561863, 45.953689, 46.954542, 47.952523, 48.955663, 49.957499];
/** Energy that comes out when neutron number N joins, in MeV. Also the price of pulling it off again. */
export const grip = N => (MASS[N - 19] + MN - MASS[N - 18]) * U;
export const smooth = N => semf(20 + N, 20) - semf(19 + N, 20);

/** Neutrons dropped one by one into calcium. How far each falls is how tightly it is held. */
export default class Calcium extends Sim {
  static defaults = { N: 20, drop: false };
  static controls = {
    add: { type: 'action', label: 'Add a neutron' },
    N: { type: 'range', label: 'Neutrons in the nucleus', min: 19, max: 30, step: 1, fmt: v => String(v) },
    drop: { type: 'toggle', label: 'Show what a liquid drop would do' },
  };
  init() { this.t = 0; this.fall = 1; }
  changed(c) { if (c.N) this.fall = 0; }
  get busy() { return this.fall < 1; }
  act(k) { if (k === 'add' && !this.busy && this.p.N < 30) this.set({ N: this.p.N + 1 }); }
  step(dt) { this.t += dt; this.fall = Math.min(1, this.fall + dt * 1.6); }
  metrics() { return { ...this.p, grip: grip(this.p.N), landed: this.fall >= 1 }; }
  readout() { return [['Nucleus', `Ca-${this.p.N + 20}`], ['Last neutron bound by', `${grip(this.p.N).toFixed(1)} MeV`]]; }
  drag(px, py, w) { this.set({ N: Math.round(clamp(19 + (px / w - .13) / .8 * 11, 19, 30)) }); }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, rim = top + H * .14, floor = h - 24, X = n => w * (.13 + .8 * (n - 19) / 11), Y = e => rim + (floor - rim) * e / 18, { N } = this.p, r = clamp(w * .026, 9, 19);
    c.fillStyle = PALE; c.fillRect(0, rim, w, floor - rim); c.fillStyle = INK; c.fillRect(0, rim - 3, w, 5); c.fillRect(0, floor, w, 3);
    text(c, 'outside the nucleus', 10, rim - 14, { size: 14, align: 'left' });
    for (const e of [5, 10, 15]) { c.globalAlpha = .25; c.fillStyle = INK; c.fillRect(0, Y(e), w, 1.5); c.globalAlpha = 1; text(c, e === 5 ? '5 MeV' : `${e}`, 8, Y(e) - 9, { size: 13, align: 'left' }); }
    if (this.p.drop) { c.strokeStyle = INK; c.lineWidth = 3; c.setLineDash([3, 8]); c.lineCap = 'round'; c.beginPath(); for (let n = 19; n <= 30; n++) c.lineTo(X(n), Y(smooth(n))); c.stroke(); c.setLineDash([]); }
    for (let n = 19; n <= N; n++) {
      const u = n === N ? this.fall : 1, e = grip(n) * (u < .75 ? (u / .75) ** 2 : 1), y = n === N && u < .75 ? lerp(rim - r * 2, Y(grip(n)), (u / .75) ** 2) : Y(e);
      c.fillStyle = INK; c.globalAlpha = .2; c.fillRect(X(n) - 1.5, rim, 3, y - rim); c.globalAlpha = 1;
      if (n === N) { if (u > .75 && u < 1) { c.strokeStyle = '#fff'; c.lineWidth = 4 * (1 - u) * 4; c.beginPath(); c.arc(X(n), y, r + (u - .75) * 130, 0, 7); c.stroke(); } dot(c, X(n), y, r * 1.2, { ly: u < .75 ? 1 : 0, blink: this.t % 4 > 3.85 }); }
      else disc(c, X(n), y, r);
    }
    text(c, 'neutrons', 5, floor + 13, { size: 13, align: 'left' });
    for (let n = 19; n <= 30; n++) if (w > 480 || n % 2 === 0) text(c, String(n), X(n), floor + 13, { size: 13 });
  }
}
