import { Sim, PALE, TAU, clamp, disc, dot, headroom, text } from '../../../js/core/sim.js';
import { num, rk4, trace } from './kit.js';

const START = [.85, .35, .45, .75]; // x, y, and the two speeds
const SHAKE = .6, KEEP = 4.5, NEED = 3;
export const swell = (t, shake) => (shake ? 1 + .45 * Math.sin(SHAKE * t) : 1);
/** V = ½(a x² + b y²)·swell(t), mass 1. State is x, y, vx, vy, t. */
export const flow = (a, b, shake) => ([x, y, u, v, t]) => { const k = swell(t, shake); return [u, v, -a * x * k, -b * y * k, 1]; };
export const gauges = ([x, y, u, v, t], a, b, shake) => [u, v, x * v - y * u, (u * u + v * v + (a * x * x + b * y * y) * swell(t, shake)) / 2];
export const NAMES = ['Eastward', 'Northward', 'Angular', 'Energy'];
const GAUGES = ['Eastward momentum', 'Northward momentum', 'Angular momentum', 'Energy'];

/** Dot slides over frictionless ground whose shape you choose. Four gauges show what lasts. */
export default class Ground extends Sim {
  static defaults = { a: .6, b: 1, shake: false, hide: false }; // hide covers the gauges while a question asks about them
  static controls = {
    a: { type: 'range', label: 'Slope towards east and west', min: 0, max: 1, step: .1, fmt: v => (v ? v.toFixed(1) : 'level') },
    b: { type: 'range', label: 'Slope towards north and south', min: 0, max: 1, step: .1, fmt: v => (v ? v.toFixed(1) : 'level') },
    shake: { type: 'toggle', label: 'Let the ground heave' },
  };
  init() { this.clock = 0; this.launch(); }
  launch() { this.s = [...START, 0]; this.trail = []; this.log = []; }
  changed(c) { if (c.a || c.b || c.shake) this.launch(); }
  begin() { this.launch(); }
  step(dt) {
    this.clock += dt; const { a, b, shake } = this.p, f = flow(a, b, shake), h = dt * 1.6 / 4;
    for (let i = 0; i < 4; i++) this.s = rk4(f, this.s, h);
    this.trail.push([this.s[0], this.s[1]]); if (this.trail.length > 260) this.trail.shift();
    this.log.push([this.clock, ...gauges(this.s, a, b, shake)]); while (this.log.length && this.clock - this.log[0][0] > KEEP) this.log.shift();
  }
  /** Which gauges have not moved for a while. */
  still() { const L = this.log, long = L.length > 1 && L.at(-1)[0] - L[0][0] > NEED; return [1, 2, 3, 4].map(k => { if (!long) return false; let lo = 1e9, hi = -1e9; for (const r of L) { lo = Math.min(lo, r[k]); hi = Math.max(hi, r[k]); } return hi - lo < .02; }); }
  metrics() { const s = this.still(); return { ...this.p, ready: this.log.length > 1 && this.log.at(-1)[0] - this.log[0][0] > NEED, east: s[0], north: s[1], spin: s[2], energy: s[3] }; }
  readout() { const s = this.still(), n = NAMES.filter((_, i) => s[i]); return [['Staying constant', this.metrics().ready ? n.join(', ') || 'nothing' : '…']]; }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, mw = w * .56, cx = mw / 2 + w * .02, cy = top + H * .47, half = H * .46, u = Math.min(half / 1.25, mw / 2 / 1.35), { a, b, shake } = this.p, k = swell(this.s[4], shake);
    c.save(); c.beginPath(); c.roundRect(cx - mw / 2, cy - half, mw, half * 2, 14); c.clip();
    c.fillStyle = 'rgba(27,22,19,.16)'; c.fillRect(cx - mw / 2, cy - half, mw, half * 2);
    // Contour bands: the lighter, the lower.
    c.fillStyle = 'rgba(255,255,255,.17)';
    for (const V of [.75, .5, .3, .15, .05]) { const rx = a ? Math.sqrt(2 * V / a / k) * u : 1e4, ry = b ? Math.sqrt(2 * V / b / k) * u : 1e4; c.beginPath(); if (a && b) c.ellipse(cx, cy, rx, ry, 0, 0, TAU); else c.rect(cx - Math.min(rx, mw), cy - Math.min(ry, half), 2 * Math.min(rx, mw), 2 * Math.min(ry, half)); c.fill(); }
    // On level directions Dot leaves on one side and comes back on the other: the ground there is all the same.
    const W = mw / u, Q = half * 2 / u, wrap = (v, L, flat) => (flat ? ((v + L / 2) % L + L) % L - L / 2 : v), P = ([x, y]) => [cx + wrap(x, W, !a) * u, cy - wrap(y, Q, !b) * u];
    let run = []; for (const p of this.trail.map(P)) { if (run.length && Math.hypot(p[0] - run.at(-1)[0], p[1] - run.at(-1)[1]) > 40) { trace(c, run, { width: 3 }); run = []; } run.push(p); } trace(c, run, { width: 3 });
    disc(c, cx, cy, 3); text(c, 'north', cx, cy - half + 10, { size: 12 }); text(c, 'east', cx + mw / 2 - 6, cy, { size: 12, align: 'right' }); const [x, y] = P(this.s), r = clamp(H * .06, 10, 20); dot(c, x, y, r, { lx: clamp(this.s[2], -1, 1), ly: -clamp(this.s[3], -1, 1), blink: this.clock % 4 > 3.85 }); c.restore();
    const x0 = w * .62, gw = w * .35, gh = H * .92 / 4, still = this.p.hide ? [] : this.still();
    GAUGES.forEach((n, i) => {
      const y0 = cy - half + i * gh, lab = Math.min(16, gh * .4), ph = gh - lab - 7;
      c.fillStyle = still[i] ? '#fff' : PALE; c.fillRect(x0, y0 + lab + 2, gw, ph);
      text(c, n, x0, y0 + lab / 2 + 1, { size: gw < 150 ? 12 : 13, align: 'left' });
      if (this.p.hide) text(c, '?', x0 + gw / 2, y0 + lab + 2 + ph / 2, { size: Math.min(20, ph) });
      else if (this.log.length) { trace(c, this.log.map(l => [x0 + gw * (1 - (this.clock - l[0]) / KEEP), y0 + lab + 2 + ph * (.5 - clamp(i === 3 ? l[4] - .9 : l[i + 1], -1.35, 1.35) * .34)]), { width: still[i] ? 4 : 2.5 }); if (gw > 210) text(c, num(this.log.at(-1)[i + 1]), x0 + gw, y0 + lab / 2 + 1, { size: 13, align: 'right' }); }
    });
  }
}
