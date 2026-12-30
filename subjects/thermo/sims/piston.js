import { Sim, INK, PALE, TAU, clamp, dot, headroom, lerp, text } from '../../../js/core/sim.js';
import { line, num } from './kit.js';

/** A simple one-atom gas with nR = 1 J/K, about 0.12 mol. Volumes in litres, so p = T/V comes out in kPa. */
export const TH = 600, TC = 300, VMIN = 1, VMAX = 6, CV = 1.5;
const TOUCH = 25; // how fast the gas takes on the temperature of a plate, per second

/** Moves the gas on by dt: the volume heads for `target`, heat flows from a plate at Tb, if any. Returns [work out, heat in]. */
export function advance(g, target, Tb, dt) {
  const to = g.V * Math.exp(clamp(Math.log(target / g.V), -1.2 * dt, 1.2 * dt));
  // Exact adiabatic step, then an exact step of heat exchange at fixed volume.
  const T1 = g.T * (g.V / to) ** (1 / CV), W = CV * (g.T - T1); g.V = to;
  const T2 = Tb ? Tb + (T1 - Tb) * Math.exp(-TOUCH * dt) : T1, Q = CV * (T2 - T1); g.T = T2;
  return [W, Q];
}
/** Two ready-made round trips: [plate, volume to go to]. */
const TRIPS = { simple: [['hot', 6], ['cold', 6], ['cold', 1], ['hot', 1]], carnot: [['hot', 2.1], ['', 5.7], ['cold', 2.8], ['', 1], ['hot', 1]] };

export default class Piston extends Sim {
  static defaults = { V: 1, hot: true, cold: false };
  static controls = {
    V: { type: 'range', label: 'Pull or push the piston', min: VMIN, max: VMAX, step: .05, fmt: v => `${v.toFixed(2)} litres` },
    hot: { type: 'toggle', label: 'Hot plate, 600 K' },
    cold: { type: 'toggle', label: 'Cold plate, 300 K' },
  };
  init() { this.t = 0; this.cycles = 0; this.last = 0; this.best = 0; this.dots = Array.from({ length: 16 }, () => ({ x: Math.random(), y: Math.random(), a: TAU * Math.random() })); this.restart(); }
  restart() { this.g = { V: 1, T: TH }; this.zero(); this.trip = null; this.path = [[1, TH]]; this.old = null; }
  zero() { this.W = this.Qh = this.Qc = 0; this.far = false; }
  begin() { this.set({ V: 1, hot: true, cold: false }); this.cycles = this.last = this.best = 0; this.restart(); }
  changed(c) { if (c.hot && this.p.hot) this.p.cold = false; if (c.cold && this.p.cold) this.p.hot = false; }
  get busy() { return !!this.trip; }
  act(k) { if (TRIPS[k]) { this.begin(); this.trip = TRIPS[k].map(x => [...x, 0]); } }
  warm() { this.loop = true; }
  step(dt) {
    this.t += dt; if (this.loop && !this.trip) this.act('carnot');
    if (this.trip) {
      const s = this.trip[0]; this.set({ V: s[1], hot: s[0] === 'hot', cold: s[0] === 'cold' }); s[2] += dt;
      if (Math.abs(this.g.V - s[1]) < .02 && s[2] > .35) { this.trip.shift(); if (!this.trip.length) this.trip = null; }
    }
    for (let i = 0; i < 4; i++) {
      const [W, Q] = advance(this.g, this.p.V, this.p.hot ? TH : this.p.cold ? TC : 0, dt / 4);
      this.W += W; if (this.p.hot) this.Qh += Q; if (this.p.cold) this.Qc -= Q;
    }
    const { V, T } = this.g, end = this.path.at(-1);
    if (Math.abs(V - end[0]) > .04 || Math.abs(T - end[1]) > 8) this.path.push([V, T]);
    if (V > 1.4) this.far = true;
    // Back where it began: volume and temperature, so also pressure and energy.
    if (this.far && V < 1.02 && Math.abs(T - TH) < 12) {
      this.cycles++; this.last = this.Qh > 1 ? this.W / this.Qh : 0; this.best = Math.max(this.best, this.last); this.work = this.W;
      this.old = this.path; this.path = [[V, T]]; this.zero();
    }
    for (const p of this.dots) { p.x += Math.cos(p.a) * Math.sqrt(T / 300) * dt * 1.1 / V; p.y += Math.sin(p.a) * Math.sqrt(T / 300) * dt * 1.6; if (p.x < 0 || p.x > 1) { p.x = clamp(p.x, 0, 1); p.a = Math.PI - p.a; } if (p.y < 0 || p.y > 1) { p.y = clamp(p.y, 0, 1); p.a = -p.a; } }
  }
  metrics() { return { ...this.p, T: this.g.T, vol: this.g.V, W: this.W, Qh: this.Qh, Qc: this.Qc, cycles: this.cycles, last: this.last, best: this.best }; }
  readout() { return [['Gas', `${Math.round(this.g.T)} K`], ['Work out', `${num(this.W, 0)} J`], ['Last round trip', this.cycles ? `${Math.round(this.last * 100)}%` : '–']]; }
  drag(px, py, w) { this.set({ V: Math.round(clamp((px / w - .06) / .88 * (VMAX - .4) + .4, VMIN, VMAX) * 20) / 20 }); }
  draw(c, w, h) {
    // The cylinder lies under the diagram and shares its volume axis, so the piston is always below the state.
    const small = h < 380, top = headroom(h) + 4, x0 = w * .06, ww = w * .88, plate = small ? 18 : 34, cyl = (h - top) * (small ? .25 : .2), y1 = h - plate - (small ? 6 : 26) - cyl, base = y1 - (small ? 8 : 34), f = small ? 13 : 16;
    const X = V => x0 + ww * (V - .4) / (VMAX - .4), Y = p => base - (base - top) * clamp(p / 640, 0, 1.02), P = ([V, T]) => [X(V), Y(T / V)];
    c.fillStyle = PALE; c.fillRect(x0, top, ww, base - top);
    c.globalAlpha = .3; for (const T of [TH, TC]) { const pts = []; for (let V = T / 640; V <= VMAX; V += .05) if (V >= .4) pts.push(P([V, T])); line(c, pts, small ? 2 : 3); } c.globalAlpha = 1;
    text(c, '600 K', X(3.4), Y(TH / 3.4) - f * 1.1, { size: f, align: 'left' }); text(c, '300 K', X(1.62), Y(TC / 1.62) + f * .9, { size: f, align: 'right' });
    text(c, 'pressure up, volume to the right', x0 + ww - 6, top + f * .9, { size: f, align: 'right' });
    if (this.old) { c.fillStyle = INK; c.globalAlpha = .85; c.beginPath(); this.old.forEach(s => c.lineTo(...P(s))); c.fill(); c.globalAlpha = 1; }
    line(c, [...this.path.map(P), P([this.g.V, this.g.T])], small ? 4 : 7);
    const r = small ? 9 : 16, [dx, dy] = P([this.g.V, this.g.T]); c.fillStyle = '#fff'; c.beginPath(); c.arc(dx, dy, r + 2.5, 0, TAU); c.fill(); dot(c, dx, dy, r, { lx: 1, blink: this.t % 4 > 3.85 });
    // Cylinder, piston and plate.
    const px = X(this.g.V), rod = small ? 8 : 14, xl = X(.4);
    c.fillStyle = PALE; c.fillRect(xl, y1, px - xl, cyl);
    c.fillStyle = INK; for (const p of this.dots) { c.beginPath(); c.arc(lerp(xl + 8, px - 8, p.x), lerp(y1 + 8, y1 + cyl - 8, p.y), small ? 2.6 : 5, 0, TAU); c.fill(); }
    c.fillRect(px, y1 + 3, rod, cyl - 6); c.fillRect(px, y1 + cyl / 2 - rod / 4, w - px, rod / 2);
    if (x0 + ww - px - rod > f * 5) text(c, 'piston', px + rod + 8, y1 + cyl * .25, { size: small ? 12 : 16, align: 'left' });
    line(c, [[x0 + ww, y1], [xl, y1], [xl, y1 + cyl], [x0 + ww, y1 + cyl]], small ? 4 : 6);
    const on = this.p.hot ? ['Hot plate, 600 K', '#ff5a36'] : this.p.cold ? ['Cold plate, 300 K', '#7cc4ff'] : ['No plate: insulated', null], py = y1 + cyl + (small ? 3 : 5);
    if (on[1]) { c.fillStyle = on[1]; c.fillRect(xl, py, ww, plate); }
    text(c, on[0], xl + ww / 2, py + plate / 2 + 1, { size: f });
  }
}
