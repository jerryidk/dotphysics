import { Sim, INK, PALE, TAU, clamp, disc, headroom, lerp, text } from '../../../js/core/sim.js';

export const R = 8.314;
/** Vapour pressure in kPa at T kelvin. L in kJ/mol, Tb the boiling point at 101.3 kPa. */
export const vapour = (T, { L, Tb }) => 101.3 * Math.exp(-L * 1000 / R * (1 / T - 1 / Tb));

/** A sealed pot with a little of an unknown liquid, a heater and a pressure gauge. */
export default class Boiler extends Sim {
  static defaults = { T: 20, secret: { L: 38, Tb: 360 } };
  static controls = { T: { type: 'range', label: 'Temperature of the pot', min: 0, max: 50, step: 1, fmt: v => `${v} °C` } };
  init() { this.t = 0; this.q = Array.from({ length: 90 }, () => [Math.random(), Math.random(), TAU * Math.random()]); }
  step(dt) { this.t += dt; for (const p of this.q) { p[0] += Math.cos(p[2]) * dt * .25; p[1] += Math.sin(p[2]) * dt * .35; if (p[0] < 0 || p[0] > 1) { p[0] = clamp(p[0], 0, 1); p[2] = Math.PI - p[2]; } if (p[1] < 0 || p[1] > 1) { p[1] = clamp(p[1], 0, 1); p[2] = -p[2]; } } }
  p1() { return vapour(this.p.T + 273.15, this.p.secret); }
  readout() { return [['Temperature', `${this.p.T} °C`], ['Vapour pressure', `${this.p1().toPrecision(3)} kPa`]]; }
  draw(c, w, h) {
    const small = h < 380, top = headroom(h) + 6, H = h - top - (small ? 10 : 34), f = small ? 13 : 16, x0 = w * .07, pw = w * .46, pot = H * .84, liquid = pot * .24, lw = small ? 5 : 9, y1 = top + pot;
    c.fillStyle = PALE; c.fillRect(x0, top, pw, pot); c.fillStyle = INK; c.fillRect(x0, y1 - liquid, pw, liquid);
    const n = Math.round(clamp(this.p1() / 40, .03, 1) * this.q.length); for (let i = 0; i < n; i++) disc(c, lerp(x0 + 10, x0 + pw - 10, this.q[i][0]), lerp(top + 12, y1 - liquid - 8, this.q[i][1]), small ? 2.6 : 5);
    c.strokeStyle = INK; c.lineWidth = lw; c.lineJoin = 'round'; c.strokeRect(x0, top, pw, pot);
    // Heater: the hotter, the wider the bar.
    c.fillStyle = PALE; c.fillRect(x0, y1 + lw, pw, H - pot - lw); c.fillStyle = '#ff5a36'; c.fillRect(x0, y1 + lw, pw * (.04 + .96 * this.p.T / 50), H - pot - lw);
    // Gauge from 0 to 40 kPa.
    const r = Math.min(H * .42, w * .17), cx = w * .78, cy = top + H * .5, A = v => Math.PI * (.75 + 1.5 * clamp(v / 40, 0, 1.03)), a = A(this.p1());
    c.fillStyle = INK; c.fillRect(x0 + pw, cy - lw / 2, cx - x0 - pw, lw); disc(c, cx, cy, r, '#fff'); c.strokeStyle = INK; c.lineWidth = lw; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke();
    c.lineWidth = small ? 2 : 3; for (let v = 0; v <= 40; v += 5) { const q = A(v), k = v % 10 ? .84 : .76; c.beginPath(); c.moveTo(cx + Math.cos(q) * r * .92, cy + Math.sin(q) * r * .92); c.lineTo(cx + Math.cos(q) * r * k, cy + Math.sin(q) * r * k); c.stroke(); if (v % 10 === 0 && !small) text(c, String(v), cx + Math.cos(q) * r * .58, cy + Math.sin(q) * r * .58, { size: f }); }
    c.lineWidth = small ? 4 : 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * r * .74, cy + Math.sin(a) * r * .74); c.stroke(); disc(c, cx, cy, r * .11); text(c, 'kPa', cx, cy + r * .68, { size: f });
  }
}
