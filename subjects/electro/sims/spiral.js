import { Sim, INK, PALE, TAU, clamp, disc, dot, headroom, randn, text } from '../../../js/core/sim.js';

export const TAU0 = 6.2664e-24, QM = 1.75882e11; // e²/6πε₀mc³ in s, and e/m in C/kg
/** Energy lost per second, as a share of the energy: radiation plus collisions with leftover gas. */
export const rate = (I, { kappa, gas }) => 2 * TAU0 * (QM * kappa * I) ** 2 + gas;
const END = 1, N = 100, NOISE = .012;

/** One electron circling in a trap. Its signal is proportional to the radius of its orbit. */
export default class Spiral extends Sim {
  static defaults = { I: 40, at: .1, secret: { kappa: .1, gas: 1.2 } };
  static controls = {
    kick: { type: 'action', label: 'Kick the electron and record' },
    I: { type: 'range', label: 'Coil current', min: 10, max: 60, step: 1, fmt: v => `${v} A` },
    at: { type: 'range', label: 'Read the record at', min: 0, max: 1, step: .01, fmt: v => `${v.toFixed(2)} s` },
  };
  init() { this.clock = 0; this.clear(); }
  clear() { this.sum = new Float64Array(N + 1); this.runs = 0; this.t = 0; this.going = false; this.ph = 0; }
  changed(c) { if (c.secret || c.I) this.clear(); }
  get busy() { return this.going; }
  act(k) { if (k === 'kick' && !this.going) { this.going = true; this.t = 0; } }
  step(dt) {
    this.clock += dt; if (!this.going) return; this.t += dt * .5; this.ph += dt * 14;
    if (this.t >= END) { this.going = false; this.runs++; const g = rate(this.p.I, this.p.secret); for (let i = 0; i <= N; i++) this.sum[i] += Math.exp(-g * i / N * END / 2) + NOISE * randn(); }
  }
  read() { return this.runs ? this.sum[Math.round(this.p.at * N)] / this.runs : null; }
  readout() { const v = this.read(); return [['Signal at ' + this.p.at.toFixed(2) + ' s', v === null ? '–' : v.toFixed(3)], ['Records averaged', String(this.runs)]]; }
  drag(px, py, w, h) { const g = this.geo(w, h); this.set({ at: Math.round(clamp((px - g.gx) / g.gw, 0, 1) * 100) / 100 }); }
  geo(w, h) { const top = headroom(h), H = h - top, tall = H > w * .6; return tall ? { cx: w / 2, cy: top + H * .24, R: H * .21, gx: w * .1, gw: w * .82, base: top + H * .92, gh: H * .36 } : { cx: w * .17, cy: top + H * .5, R: Math.min(H * .4, w * .13), gx: w * .42, gw: w * .53, base: top + H * .84, gh: H * .74 }; }
  draw(c, w, h) {
    const g = this.geo(w, h), a = this.going ? Math.exp(-rate(this.p.I, this.p.secret) * this.t / 2) : this.runs ? 0 : 1;
    disc(c, g.cx, g.cy, g.R * 1.12, PALE); c.strokeStyle = INK; c.lineWidth = 5; c.stroke();
    c.lineWidth = 2; c.globalAlpha = .4; c.beginPath(); c.arc(g.cx, g.cy, g.R * .86 * Math.max(a, .02), 0, TAU); c.stroke(); c.globalAlpha = 1;
    dot(c, g.cx + g.R * .86 * a * Math.cos(this.ph), g.cy + g.R * .86 * a * Math.sin(this.ph), clamp(g.R * .15, 8, 18), { blink: this.clock % 4 > 3.85 });
    c.fillStyle = PALE; c.fillRect(g.gx, g.base - g.gh, g.gw, g.gh); c.fillStyle = INK; c.fillRect(g.gx, g.base, g.gw, 3);
    for (const v of [.5, 1]) { c.globalAlpha = .3; c.fillRect(g.gx, g.base - g.gh * .92 * v, g.gw, 1); c.globalAlpha = 1; text(c, String(v), g.gx - 6, g.base - g.gh * .92 * v, { size: 13, align: 'right' }); }
    for (const t of [0, .5, 1]) text(c, t === 1 ? '1 s' : String(t), g.gx + g.gw * t, g.base + 16, { size: 13 });
    if (this.runs) for (let i = 0; i <= N; i++) disc(c, g.gx + g.gw * i / N, g.base - g.gh * .92 * clamp(this.sum[i] / this.runs, 0, 1.08), 2.6);
    const X = g.gx + g.gw * this.p.at; c.fillRect(X - 1, g.base - g.gh, 2, g.gh); const v = this.read(); if (v !== null) { disc(c, X, g.base - g.gh * .92 * v, 8); disc(c, X, g.base - g.gh * .92 * v, 4.5, '#fff'); }
  }
}
