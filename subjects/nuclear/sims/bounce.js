import { Sim, INK, PALE, clamp, disc, dot, headroom, lerp, text } from '../../../js/core/sim.js';
import { sup } from './data.js';

export const FAST = 2e6, THERMAL = .025; // eV
export const TARGETS = [['hydrogen', 1], ['deuterium', 2], ['carbon', 12], ['iron', 56], ['lead', 208]];
/** Energy left after an elastic bounce, as a share. cos is the turn in the centre-of-mass frame. */
export const left = (A, cos) => (A * A + 1 + 2 * A * cos) / (A + 1) ** 2;
/** Average loss of ln E per collision. */
export const xi = A => { const a = ((A - 1) / (A + 1)) ** 2; return A === 1 ? 1 : 1 + a * Math.log(a) / (1 - a); };
/** Energy in eV, keV or MeV. */
export const volts = E => (E >= 1e6 ? `${(E / 1e6).toFixed(2)} MeV` : E >= 1e3 ? `${(E / 1e3).toPrecision(3)} keV` : E >= 1 ? `${E.toPrecision(3)} eV` : `${E.toFixed(3)} eV`);

/** A neutron bouncing from nucleus to nucleus, seen from above, with its energy on a log scale. */
export default class Bounce extends Sim {
  static defaults = { mat: 4 };
  static controls = {
    go: { type: 'action', label: 'Launch a fast neutron' },
    mat: { type: 'range', label: 'Nuclei to bounce off', min: 0, max: TARGETS.length - 1, step: 1, fmt: v => TARGETS[v][0] },
  };
  init() { this.t = 0; this.reset(); }
  reset() { this.E = FAST; this.hits = 0; this.on = false; this.path = [[0, 0]]; this.dir = -.4; this.u = 0; this.cam = [0, 0]; }
  changed(c) { if (c.mat !== undefined) this.reset(); }
  begin() { this.reset(); }
  get A() { return TARGETS[this.p.mat][1]; }
  get busy() { return this.on; }
  warm() { this.auto = true; this.act('go'); }
  act(k) { if (k === 'go') { this.reset(); this.on = true; } }
  bump() {
    // Isotropic in the centre-of-mass frame, then turned into a lab angle.
    const cos = 2 * Math.random() - 1, A = this.A; this.E *= left(A, cos); this.hits++;
    const lab = Math.acos(clamp((1 + A * cos) / Math.sqrt(A * A + 1 + 2 * A * cos), -1, 1)); this.dir += lab * (Math.random() < .5 ? -1 : 1);
    if (this.E < THERMAL) this.on = false;
  }
  step(dt) {
    this.t += dt; const e = 1 - Math.exp(-dt * 5), [hx, hy] = this.head(); this.cam[0] += (hx - this.cam[0]) * e; this.cam[1] += (hy - this.cam[1]) * e;
    if (this.auto && !this.on && (this.idle = (this.idle ?? 0) + dt) > 1.5) { this.idle = 0; this.act('go'); }
    if (!this.on) return;
    this.u += dt * (this.hits < 40 ? 7 : 16);
    while (this.u >= 1 && this.on) { this.u--; const [x, y] = this.path.at(-1); this.path.push([x + Math.cos(this.dir), y + Math.sin(this.dir)]); if (this.path.length > 60) this.path.shift(); this.bump(); if (!this.on) this.u = 0; }
  }
  head() { const [x, y] = this.path.at(-1); return this.on ? [x + Math.cos(this.dir) * this.u, y + Math.sin(this.dir) * this.u] : [x, y]; }
  metrics() { return { ...this.p, A: this.A, E: this.E, hits: this.hits, thermal: this.E < THERMAL }; }
  readout() { return [['Collisions', String(this.hits)], ['Energy', volts(this.E)]]; }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, sx = w - clamp(w * .2, 94, 130), s = Math.min(sx * .16, H * .24), X = x => sx * .5 + (x - this.cam[0]) * s, Y = y => top + H * .5 + (y - this.cam[1]) * s, R = clamp(8 * Math.cbrt(this.A), 13, 46) * (h < 380 ? .62 : 1), r = 8 * (h < 380 ? .9 : 1.15);
    c.save(); c.beginPath(); c.rect(0, top - (h < 380 ? 2 : 10), sx, H - 18); c.clip();
    if (!this.on && this.path.length === 1) for (const [x, y] of [[Math.cos(this.dir), Math.sin(this.dir)], [-1, 1], [1.9, .7], [-1.5, -.6], [2.4, -1.1], [.6, 1.7]]) disc(c, X(x), Y(y), R, PALE);
    this.path.slice(1).forEach(([x, y], i, a) => { const age = (a.length - i) / 60; c.globalAlpha = clamp(1.1 - age * 1.3, .15, 1); disc(c, X(x), Y(y), R, PALE); }); c.globalAlpha = 1;
    c.strokeStyle = INK; c.lineWidth = 3; c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath(); for (const [x, y] of this.path) c.lineTo(X(x), Y(y)); const [hx, hy] = this.head(); c.lineTo(X(hx), Y(hy)); c.stroke();
    if (this.path.length > 1 && this.on && this.u < .4) { const [x, y] = this.path.at(-1); c.strokeStyle = '#fff'; c.lineWidth = 5 * (1 - this.u / .4); c.beginPath(); c.arc(X(x), Y(y), R + 4 + this.u * 40, 0, 7); c.stroke(); }
    dot(c, X(hx), Y(hy), r * 1.6, { lx: Math.cos(this.dir), ly: Math.sin(this.dir), blink: this.t % 4 > 3.85 }); c.restore();
    text(c, `black: neutron, pale: ${TARGETS[this.p.mat][0]} nuclei`, 10, h - 10, { size: 13, align: 'left' });
    // The energy column.
    const y0 = top + 12, y1 = h - 24, bw = clamp(w * .06, 22, 40), bx = w - bw - 14, YE = E => lerp(y1, y0, clamp(Math.log(E / THERMAL) / Math.log(FAST / THERMAL), 0, 1));
    c.fillStyle = PALE; c.fillRect(bx, y0, bw, y1 - y0); c.fillStyle = INK; c.fillRect(bx, YE(this.E), bw, y1 - YE(this.E) + 3);
    for (const [E, name] of [[FAST, '2 MeV'], [1e3, '1 keV'], [1, '1 eV']]) text(c, name, bx - 6, YE(E) + (E === FAST ? 4 : 0), { size: 13, align: 'right' }); text(c, 'thermal, 0.025 eV', w - 14, h - 10, { size: 13, align: 'right' });
  }
}
