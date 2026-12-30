import { Sim, INK, TAU, clamp, disc, dot, headroom, text } from '../../../js/core/sim.js';
import { rk4, trace } from './kit.js';

/* Units: launch height r = 1 from the centre, circular speed 1, so one station lap takes 2π. */
export const PLANET = .5;
export const AHEAD = 60; // degrees
export const orbitOf = v => { const E = v * v / 2 - 1, a = -1 / (2 * E); return { E, a, low: E < 0 && v < 1 ? 2 * a - 1 : 1, laps: E < 0 ? a ** 1.5 : Infinity }; };
export const kepler = ([x, y, u, v]) => { const q = (x * x + y * y) ** -1.5; return [u, v, -x * q, -y * q]; };
const RATE = 1.15;

/** A capsule is thrown sideways from a great height. A station circles at the same height. */
export default class Chase extends Sim {
  static defaults = { v: .6, station: false, path: false }; // path draws the whole orbit in advance
  static controls = {
    v: { type: 'range', label: 'Speed of the throw', min: .4, max: 1.6, step: .005, fmt: v => `${v.toFixed(3)} × circular` },
    go: { type: 'action', label: 'Throw' },
  };
  init() { this.clock = 0; this.zoom = 1.3; this.reset(); }
  reset() { this.s = [0, 1, this.p.v, 0]; this.time = 0; this.trail = []; this.end = null; this.flying = false; this.miss = null; }
  begin() { this.reset(); }
  changed(c) { if (c.v || c.station) this.reset(); }
  get busy() { return this.flying; }
  warm() { this.auto = true; }
  act(k) { if (k === 'go') { this.reset(); this.flying = true; } }
  step(dt) {
    this.clock += dt;
    if (this.auto && !this.flying && this.clock > (this.next ?? 0)) this.act('go');
    if (!this.flying) return;
    const n = 12, h = dt * RATE / n;
    for (let i = 0; i < n && this.flying; i++) {
      const was = this.s; this.s = rk4(kepler, was, h); this.time += h; const [x, y] = this.s, r = Math.hypot(x, y);
      if (r < PLANET) this.stop('ground');
      else if (r > 3.4) this.stop(orbitOf(this.p.v).E >= 0 ? 'gone' : 'far');
      else if (was[0] < 0 && x >= 0 && y > 0) { this.stop('lap'); this.miss = ((AHEAD + this.time / TAU * 360 + 180) % 360 + 360) % 360 - 180; }
    }
    this.trail.push([this.s[0], this.s[1]]);
  }
  stop(end) { this.end = end; this.flying = false; this.next = this.clock + 2; }
  metrics() { return { v: this.p.v, end: this.end, miss: this.miss, met: this.end === 'lap' && Math.abs(this.miss) < 5, time: this.time / TAU }; }
  readout() { return [['Speed (circle = 1)', this.p.v.toFixed(3)], ['Time (circle lap = 1)', (this.time / TAU).toFixed(2)]]; }
  drag(px) { if (this.grab == null || Math.abs(px - this.grab) > 200) this.grab = px; if (!this.flying) this.set({ v: Math.round(clamp(this.p.v + (px - this.grab) / 400, .4, 1.6) * 200) / 200 }); this.grab = px; }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, o = this.p.path && orbitOf(this.p.v), far = Math.max(1.3, Math.hypot(this.s[0], this.s[1]) * 1.12, o ? (2 * o.a - 1) * 1.3 : 0); this.zoom += ((this.flying ? Math.max(this.zoom, far) : this.end && this.end !== 'ground' && this.end !== 'lap' ? this.zoom : far) - this.zoom) * .08;
    const u = Math.min(H * .48, w * .45) / this.zoom, x = w / 2, y = top + H * .5, P = ([a, b]) => [x + a * u, y - b * u], q = clamp(u * .1, 9, 20);
    c.strokeStyle = INK; c.lineWidth = 2; c.globalAlpha = .5; c.setLineDash([3, 8]); c.beginPath(); c.arc(x, y, u, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    disc(c, x, y, PLANET * u); c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.ellipse(x - u * .12, y - u * .14, u * .2, u * .11, -.5, 0, TAU); c.ellipse(x + u * .18, y + u * .16, u * .16, u * .1, .4, 0, TAU); c.fill();
    if (PLANET * u > 24) text(c, 'planet', x, y, { size: 13, fill: '#fff' });
    if (o) {
      // An ellipse with one focus at the planet's centre and Dot at one end of its long axis.
      const e = Math.abs(1 - 1 / o.a); c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.ellipse(x, y - (1 - o.a) * u, o.a * Math.sqrt(1 - e * e) * u, o.a * u, 0, 0, TAU); c.stroke();
      if (!this.p.station) { const near = this.p.v > 1; text(c, near ? 'closest point' : 'farthest point', x - q - 10, y - u - 4, { size: 13, align: 'right' }); text(c, near ? 'farthest point' : 'closest point', x, y + (2 * o.a - 1) * u + 13, { size: 13 }); }
    }
    trace(c, [[0, 1], ...this.trail].map(P), { width: 5, color: '#fff' });
    if (this.p.station) { const f = Math.PI / 2 - AHEAD * Math.PI / 180 - this.time, [a, b] = P([Math.cos(f), Math.sin(f)]); c.save(); c.translate(a, b); c.rotate(-f); c.fillStyle = INK; c.fillRect(-q * .5, -q * 1.5, q, q * 3); c.fillStyle = '#fff'; c.fillRect(-q * .85, -q * .85, q * 1.7, q * 1.7); c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(-q * .85, -q * .85, q * 1.7, q * 1.7); c.restore(); if (!this.flying && !this.time) text(c, 'station', a + q * 1.6 + 6, b, { size: 13, align: 'left' }); }
    const [px, py] = P(this.s), k = Math.hypot(this.s[2], this.s[3]);
    dot(c, px, py, q, { lx: this.s[2] / k, ly: -this.s[3] / k, blink: this.end === 'ground' });
    if (!this.flying && !this.time) text(c, 'capsule', px + q + 6, py - 7, { size: 13, align: 'left' });
    const say = { ground: 'Hit the ground', gone: 'Gone for good', far: 'Very high, but it will come back', lap: !this.p.station ? 'Once around' : Math.abs(this.miss) < 5 ? 'Docked' : this.miss > 0 ? `Station is ${Math.round(this.miss)}° ahead` : `Overshot by ${Math.round(-this.miss)}°` }[this.end];
    if (say) { c.font = '600 15px "Instrument Sans", system-ui, sans-serif'; const tw = c.measureText(say).width + 24, ty = H > 300 ? h - 26 : top + 14, tx = H > 300 ? x : w - tw / 2 - 10; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(tx - tw / 2, ty - 14, tw, 28, 14); c.fill(); text(c, say, tx, ty, { size: 15 }); }
  }
}
