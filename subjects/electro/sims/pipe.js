import { Sim, INK, PALE, TAU, clamp, dot, headroom, lerp, text } from '../../../js/core/sim.js';

/*
 * A strong magnet falls through a pipe. The magnet is treated as a point dipole on the axis, the
 * pipe as long. Summing the power lost in each ring of wall, from its inner to its outer face,
 * gives a drag k v.
 */
export const G = 9.81, LEN = .4, BORE = .008, MASS = .012, MOMENT = 1.2, MU0 = 4e-7 * Math.PI;
export const METALS = [['plastic', 0], ['lead', 4.8e6], ['aluminium', 3.7e7], ['copper', 5.9e7]];
/** Drag per speed, in N s/m. The wall is `wall` metres thick and has conductivity sigma. */
export const drag = (sigma, wall, m = MOMENT, a = BORE) => 15 / 1024 * MU0 ** 2 * m * m * sigma * (a ** -3 - (a + wall) ** -3);
/** emf around the ring of wall at distance z from a magnet that moves at speed v. */
export const emf = (z, v, m = MOMENT, a = BORE) => 1.5 * MU0 * m * a * a * z * v / (a * a + z * z) ** 2.5;
export const fall = (t, k, m = MASS) => { if (k < 1e-9) return G * t * t / 2; const T = m / k; return G * T * (t - T * (1 - Math.exp(-t / T))); };
export const speed = (t, k, m = MASS) => (k < 1e-9 ? G * t : G * m / k * (1 - Math.exp(-t * k / m)));

export default class Pipe extends Sim {
  static defaults = { metal: 3, wall: 1, slit: false, strength: 1, hold: false };
  static controls = {
    drop: { type: 'action', label: 'Drop both' },
    metal: { type: 'range', label: 'Pipe', min: 0, max: 3, step: 1, fmt: v => METALS[v][0] },
    wall: { type: 'range', label: 'Thickness of the wall', min: .5, max: 3, step: .1, fmt: v => `${v.toFixed(1)} mm` },
    strength: { type: 'range', label: 'Strength of the magnet', min: .5, max: 1, step: .05, fmt: v => `${Math.round(v * 100)}%` },
    slit: { type: 'toggle', label: 'Saw a slit along the whole pipe' },
  };
  init() { this.clock = 0; this.reset(); }
  reset() { this.t = 0; this.going = false; this.done = null; this.slug = null; }
  changed(c) { if (c.metal || c.wall || c.slit || c.strength || c.hold) this.reset(); }
  begin() { this.reset(); }
  get busy() { return this.going; }
  warm() { this.auto = true; }
  act(k) { if (k === 'drop') { this.reset(); this.going = true; } }
  // With a slit no current can circle the pipe. What is left are weak local eddies: we keep 3%.
  get k() { return drag(METALS[this.p.metal][1], this.p.wall / 1000, MOMENT * this.p.strength) * (this.p.slit ? .03 : 1); }
  step(dt) {
    this.clock += dt; if (this.auto && !this.going) { this.rest = (this.rest ?? 9) + dt; if (this.rest > 1.5) { this.rest = 0; this.act('drop'); } }
    if (!this.going) return;
    for (let i = 0; i < 4; i++) { this.t += dt / 4; if (!this.slug && fall(this.t, 0) >= LEN) this.slug = this.t; if (!this.done && fall(this.t, this.k) >= LEN) { this.done = this.t; this.going = false; if (!this.slug) this.slug = this.t; } }
  }
  metrics() { return { ...this.p, k: this.k, going: this.going, t: this.t, landed: this.done ? 1 : 0, time: this.done ?? 0, v: this.going ? speed(this.t, this.k) : 0, terminal: this.k > 1e-6 ? MASS * G / this.k : Infinity }; }
  /** hold shows the fall stopped halfway, at the steady speed. */
  readout() { if (this.p.hold) return [['Moment shown', 'halfway'], ['Speed of the magnet', `${(speed(9, this.k) * 100).toFixed(0)} cm/s`]]; const f = x => (x == null ? '–' : `${x.toFixed(2)} s`); return [['Plain steel', f(this.slug)], ['Magnet', f(this.done ?? (this.going ? this.t : null))]]; }
  draw(c, w, h) {
    const top = headroom(h), y0 = top + 2, y1 = h - 26, L = y1 - y0, R = clamp(w * .06, 24, 46), W = clamp(this.p.wall * R * .16, 3, R * .6), { p } = this, metal = METALS[p.metal][1];
    c.fillStyle = INK; c.fillRect(0, y1 + 14, w, 5);
    const slugAt = this.slug || p.hold ? 1 : this.going ? fall(this.t, 0) / LEN : 0, magAt = p.hold ? .5 : this.done ? 1 : this.going ? clamp(fall(this.t, this.k) / LEN, 0, 1) : 0, s = R * .62, Y = f => lerp(y0 + s, y1 + 14 - s, f);
    const tube = (x, wall, fill) => { c.fillStyle = PALE; c.fillRect(x - R, y0, 2 * R, L); c.fillStyle = fill; c.fillRect(x - R - wall, y0, wall, L); c.fillRect(x + R, y0, wall, L); };
    const a = w * .26, b = w * .62, v = p.hold ? speed(9, this.k) : this.going ? speed(this.t, this.k) : 0;
    tube(a, 5, INK); c.fillStyle = INK; c.beginPath(); c.roundRect(a - s, Y(slugAt) - s, 2 * s, 2 * s, s * .3); c.fill();
    text(c, 'steel', a - R - 12, y0 + 12, { size: 13, align: 'right' }); text(c, 'in plastic', a - R - 12, y0 + 28, { size: 13, align: 'right' }); text(c, 'magnet', b + R + W + 12, y0 + 12, { size: 13, align: 'left' }); text(c, `in ${METALS[p.metal][0]}${p.slit ? ', slit' : ''}`, b + R + W + 12, y0 + 28, { size: 13, align: 'left' });
    tube(b, W, INK); const my = Y(magAt);
    // Rings of current in the wall, seen a little from above: thickness follows the emf, white dots run with the current.
    // North points down. By Lenz's law the rings below push it up: anticlockwise from above, left to right in front.
    if (metal && !p.slit && v > 0) for (let i = -9; i <= 9; i++) {
      const z = i * BORE * .28, e = Math.abs(emf(z, 1)) / emf(BORE / 2, 1), y = my + i * R * .3; if (!i || y < y0 || y > y1) continue;
      const lw = e * clamp(R * .2, 5, 9); if (lw < .8) continue; c.strokeStyle = INK; c.lineWidth = lw; c.beginPath(); c.ellipse(b, y, R + W * .5, R * .2, 0, 0, Math.PI); c.stroke();
      const ph = ((this.clock * 1.6) % 1) * Math.PI, q = i > 0 ? Math.PI - ph : ph; c.fillStyle = '#fff'; c.beginPath(); c.arc(b + (R + W * .5) * Math.cos(q), y + R * .2 * Math.sin(q), lw * .42 + 1.2, 0, TAU); c.fill();
    }
    if (p.slit) { c.fillStyle = '#fff'; c.fillRect(b - 3, y0, 6, L); }
    dot(c, b, my, s, { ly: this.going || p.hold ? 1 : 0, blink: this.clock % 4 > 3.85 }); text(c, 'N', b, my + s * .55, { size: Math.max(9, s * .5), weight: 700, fill: '#fff' });
    const bx = b + R + W + 12; if (this.going || this.done) text(c, this.going ? `${(v * 100).toFixed(0)} cm/s` : 'landed', bx, clamp(my, y0 + 50, y1), { size: 15, align: 'left' });
  }
}
