import { Sim, INK, PALE, clamp, disc, dot, due, headroom, text } from '../../../js/core/sim.js';
import { sci } from './data.js';
import { volts } from './bounce.js';

/** Boron-10 swallowing a neutron: 3840 b at 0.0253 eV, falling as 1/v. Rough above about 0.1 MeV, where broad resonances add to it. Energy in eV, result in barn. */
export const boron = E => 3840 * Math.sqrt(.0253 / E);
export const DENSITY = 1e21; // boron-10 nuclei per cm³
/** Mean free path in cm. */
export const path = E => 1 / (DENSITY * boron(E) * 1e-24);

/** A beam of neutrons through a slab that contains boron. Only capture is counted, not scattering. */
export default class Slab extends Sim {
  static defaults = { e: 6, x: 1 };
  static controls = {
    e: { type: 'range', label: 'Energy of the neutrons', min: -2.4, max: 6, step: .1, fmt: v => volts(10 ** v) },
    x: { type: 'range', label: 'Thickness of the slab', min: .05, max: 3, step: .01, fmt: v => `${v.toFixed(2)} cm` },
  };
  init() { this.t = 0; this.clear(); this.nuclei = Array.from({ length: 90 }, (_, i) => [(i * .7548777) % 1, (i * .5698403) % 1]); }
  clear() { this.fly = []; this.sent = this.caught = 0; this.pops = []; }
  changed(c) { if (c.e !== undefined || c.x !== undefined) this.clear(); }
  begin() { this.clear(); }
  metrics() { const E = 10 ** this.p.e, mfp = path(E); return { ...this.p, E, mfp, sigma: boron(E), layers: this.p.x / mfp, share: Math.exp(-this.p.x / mfp), sent: this.sent, caught: this.caught, got: this.sent ? this.caught / this.sent : 0 }; }
  readout() { return [['Reached the slab', String(this.sent)], ['Caught', this.sent ? `${Math.round(100 * this.caught / this.sent)}%` : '–']]; }
  step(dt) {
    this.t += dt; const mfp = path(10 ** this.p.e);
    for (let n = due(this, 45, dt); n > 0; n--) this.fly.push({ y: Math.random(), u: 0, stop: -Math.log(1 - Math.random()) * mfp / this.p.x });
    // u runs 0..1 in front of the slab, 1..2 inside it, 2..3 behind it.
    for (const f of this.fly) { const was = f.u; f.u += dt * 1.6; if (was < 1 && f.u >= 1) this.sent++; if (f.stop < 1 && f.u >= 1 + f.stop) { f.dead = true; this.caught++; this.pops.push([f.stop, f.y, this.t]); } }
    this.fly = this.fly.filter(f => !f.dead && f.u < 3); this.pops = this.pops.filter(p => this.t - p[2] < .35);
  }
  drag(px, py, w) { this.set({ x: Math.round(clamp((Math.abs(px - w * .5) * 2 / w - .06) / .5 * 3, .05, 3) * 100) / 100 }); }
  draw(c, w, h) {
    const top = headroom(h), H = h - top - 26, half = w * (.06 + .5 * this.p.x / 3) / 2, L = w / 2 - half, R = w / 2 + half, Y = v => top + 12 + (H - 24) * v, X = u => (u < 1 ? L * u : u < 2 ? L + (R - L) * (u - 1) : R + (w - R) * (u - 2));
    c.fillStyle = PALE; c.fillRect(L, top, R - L, H);
    // Each boron nucleus as the target it offers. The area drawn is proportional to the cross-section.
    const size = Math.sqrt(boron(10 ** this.p.e) / 3840) * clamp(h * .032, 8, 20); c.save(); c.beginPath(); c.rect(L, top, R - L, H); c.clip(); for (const [a, b] of this.nuclei) { const x = w / 2 - w * .28 + a * w * .56; disc(c, x, Y(b), Math.max(size, 1.3)); } c.restore();
    c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(L, top, R - L, H);
    this.fly.forEach((f, i) => { disc(c, X(f.u), Y(f.y), 5); disc(c, X(f.u), Y(f.y), 3.4, '#fff'); });
    for (const [a, b, t0] of this.pops) { const k = (this.t - t0) / .35; c.globalAlpha = 1 - k; disc(c, L + (R - L) * a, Y(b), 5 + 14 * k, '#fff'); c.globalAlpha = 1; }
    text(c, `target area of one boron-10 nucleus: ${sci(boron(10 ** this.p.e))} barn${this.p.e > 4.95 ? ', roughly' : ''}`, w / 2, h - 12, { size: 13 });
    dot(c, 24, Y(.5), clamp(h * .03, 11, 20), { lx: 1, blink: this.t % 4 > 3.85 });
  }
}
