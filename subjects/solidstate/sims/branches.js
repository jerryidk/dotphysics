import { Sim, INK, PALE, clamp, disc, dot, headroom, lerp } from '../../../js/core/sim.js';

/** Frequency of a chain with one mass per cell, in units of sqrt(C/M). q = ka/π. */
export const single = q => 2 * Math.abs(Math.sin(Math.PI * q / 2));
/** Lower and upper frequency with two masses per cell: the light one is 1, the heavy one `ratio`. Unit sqrt(C/light). */
export function pair(q, ratio) { const s = 1 + 1 / ratio, r = Math.sqrt(Math.max(0, s * s - 4 * Math.sin(Math.PI * q / 2) ** 2 / ratio)); return [Math.sqrt(Math.max(0, s - r)), Math.sqrt(s + r)]; }
/** Motion of [heavy, light], as real numbers for atoms at 0 and a/2, largest scaled to 1. */
export function motion(q, ratio, upper) { const w2 = pair(q, ratio)[+upper] ** 2, c = Math.cos(Math.PI * q / 2), a = 2 * c, b = 2 - ratio * w2; const v = Math.abs(a) + Math.abs(b) < 1e-9 ? (upper ? [0, 1] : [1, 0]) : [a, b], m = Math.max(Math.abs(v[0]), Math.abs(v[1])); return v.map(x => x / m); }

export default class Branches extends Sim {
  static defaults = { q: .5, two: false, ratio: 1, upper: false };
  static controls = {
    q: { type: 'range', label: 'Wave number k', min: 0, max: 2, step: .01, fmt: v => `${v.toFixed(2)} π/a` },
    two: { type: 'toggle', label: 'Two kinds of atom' },
    ratio: { type: 'range', label: 'Heavy mass, compared with the light one', min: 1, max: 5, step: .1, fmt: v => `${v.toFixed(1)}×` },
    upper: { type: 'toggle', label: 'Choose a wave on the upper branch' },
  };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  metrics() { const { q, two, ratio, upper } = this.p, [lo, hi] = pair(1, ratio), w = two ? pair(q, ratio)[+upper] : single(q); return { q, two, ratio, upper, w, lo, hi, gap: hi - lo }; }
  readout() { const m = this.metrics(); return [['k', `${m.q.toFixed(2)} π/a`], ['Frequency ω', m.w.toFixed(2)]]; }
  geo(w, h) { const top = headroom(h), H = h - top; const b = Math.min(H * .6, H * .72 - 28); return { top, H, x0: w * .08, x1: w * .95, base: top + b, hh: b - H * .04 }; }
  drag(px, py, w, h) { const { x0, x1 } = this.geo(w, h); if (this.enabled?.includes('q')) this.set({ q: Math.round(clamp((px - x0) / (x1 - x0), 0, 1) * 200) / 100 }); }
  draw(c, w, h) {
    const { top, H, x0, x1, base, hh } = this.geo(w, h), { q, two, ratio, upper } = this.p, X = k => lerp(x0, x1, k / 2), Y = v => base - hh * v / 2.15, m = this.metrics();
    c.fillStyle = PALE; c.fillRect(X(0), base - hh, X(1) - X(0), hh);
    if (two && m.gap > .02) { c.fillStyle = '#fff'; c.fillRect(X(0), Y(m.hi), X(2) - X(0), Y(m.lo) - Y(m.hi)); }
    c.fillStyle = INK; c.fillRect(x0, base, x1 - x0, 2); c.fillRect(x0 - 2, base - hh, 2, hh);
    c.strokeStyle = INK; c.lineJoin = 'round';
    const curve = (f, width) => { c.lineWidth = width; c.beginPath(); for (let i = 0; i <= 160; i++) c.lineTo(X(i / 80), Y(f(i / 80))); c.stroke(); };
    if (two) { curve(k => pair(k, ratio)[0], upper ? 3 : 6); curve(k => pair(k, ratio)[1], upper ? 6 : 3); } else curve(single, 6);
    c.font = '600 13px "Instrument Sans", system-ui, sans-serif'; c.textBaseline = 'middle'; c.fillStyle = INK;
    c.textAlign = 'center'; c.fillText('π/a', X(1), base + 13); c.textAlign = 'right'; c.fillText('2π/a', X(2), base + 13); c.textAlign = 'left'; c.fillText('0', X(0) - 4, base + 13);
    c.textAlign = 'right'; if (!two || hh > 90) c.fillText('first zone', X(1) - 7, base - 9); c.textAlign = 'center'; c.fillText('wave number k', X(.5), base + 13); c.fillText('ω', X(0) - 13, base - hh + 8);
    if (two && Y(m.lo) - Y(m.hi) > 17) c.fillText('no waves', X(1.5), (Y(m.lo) + Y(m.hi)) / 2 + 1);
    c.fillStyle = INK; c.globalAlpha = .4; c.fillRect(X(q) - 1, base - hh, 2, hh); c.globalAlpha = 1;
    dot(c, X(q), Y(m.w), clamp(H * .035, 9, 16), { ly: .5 });
    // The atoms, with the wave through them. Dashed: the wave with k smaller by 2π/a.
    const gap = clamp(w / 9, 40, 84), y = top + H * .85, A = H * .085, ph = this.t * (.6 + 1.1 * m.w), P = Math.PI, u = (x, k) => Math.cos(P * k * x - ph), r = clamp(H * .028, 5, 13);
    const line = (k, dash, width, a) => { c.globalAlpha = a; c.lineWidth = width; c.setLineDash(dash); c.beginPath(); for (let px = 0; px <= w; px += 3) c.lineTo(px, y - A * u(px / gap, k)); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; };
    if (!two) { line(q, [], 2.5, .55); if (q > 1) line(q - 2, [5, 6], 2.5, .8); for (let n = 0; n * gap < w + r; n++) disc(c, n * gap, y - A * u(n, q), r); return; }
    const [a, b] = motion(q, ratio, upper);
    c.globalAlpha = .4; c.fillRect(0, y - 1, w, 2); c.globalAlpha = 1;
    for (let n = 0; n * gap < w + 2 * r; n++) { disc(c, n * gap, y - A * a * u(n, q), r * 1.45); disc(c, (n + .5) * gap, y - A * b * u(n + .5, q), r * .95); disc(c, (n + .5) * gap, y - A * b * u(n + .5, q), r * .95 - 3, '#fff'); }
  }
}
