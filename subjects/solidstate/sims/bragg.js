import { Sim, INK, PALE, clamp, disc, dot, headroom, rad, text } from '../../../js/core/sim.js';

const TAU = Math.PI * 2, LAYERS = 24;
/** Phase between waves from neighbouring layers: 2π times the detour 2d sin θ in wavelengths. */
export const lag = (theta, lam, d) => TAU * 2 * d * Math.sin(rad(theta)) / lam;
/** Strength from n equal layers, 1 when all are in step. */
export function reflected(theta, lam, d, n = LAYERS) { const s = Math.sin(lag(theta, lam, d) / 2); return Math.abs(s) < 1e-9 ? 1 : (Math.sin(n * lag(theta, lam, d) / 2) / (n * s)) ** 2; }

export default class Bragg extends Sim {
  static defaults = { theta: 12, lam: .15, d: .2 };
  static controls = {
    theta: { type: 'range', label: 'Angle of the beam to the layers', min: 5, max: 85, step: .1, fmt: v => `${v.toFixed(1)}°` },
    lam: { type: 'range', label: 'Wavelength', min: .1, max: .6, step: .01, fmt: v => `${v.toFixed(2)} nm` },
    d: { type: 'range', label: 'Distance between the layers', min: .15, max: .35, step: .01, fmt: v => `${v.toFixed(2)} nm` },
  };
  init() { this.t = 0; this.begin(); }
  begin() { this.lo = this.hi = this.p.theta; }
  changed(c) { this.lo = Math.min(this.lo, this.p.theta); this.hi = Math.max(this.hi, this.p.theta); if (c.lam || c.d) this.begin(); }
  step(dt) { this.t += dt; }
  metrics() { const { theta, lam, d } = this.p; return { theta, lam, d, I: reflected(theta, lam, d), order: 2 * d * Math.sin(rad(theta)) / lam, swept: this.hi - this.lo }; }
  readout() { const m = this.metrics(); return [['Angle', `${m.theta.toFixed(1)}°`], ['Reflection', `${Math.round(m.I * 100)}%`]]; }
  geo(w, h) { const top = headroom(h), H = h - top; return { top, H, x: w / 2, y: top + H * .5 }; }
  drag(px, py, w, h) { const { x, y } = this.geo(w, h); if (!this.enabled?.includes('theta')) return; this.set({ theta: +clamp(Math.atan2(Math.max(0, y - py), Math.abs(px - x)) * 180 / Math.PI, 5, 85).toFixed(1) }); }
  draw(c, w, h) {
    const { top, H, x, y } = this.geo(w, h), { theta, lam, d } = this.p, { I } = this.metrics(), a = rad(theta), gap = H * .155 * d / .2, r = Math.min(H * .062, gap * .45), across = r * 2.9, ph = lag(theta, lam, d);
    c.fillStyle = PALE; c.fillRect(0, y - r * 1.5, w, h);
    c.save(); c.beginPath(); c.rect(0, top - 8, w, H + 8); c.clip();
    const far = Math.min((w / 2 + 40) / Math.cos(a), (H * .5 + 40) / Math.sin(a)), end = Math.min((w / 2 - 26) / Math.cos(a), (H * .5 - 24) / Math.sin(a)), wide = clamp(H * .13, 20, 76);
    // Incoming beam: wave crests one wavelength apart, on the same scale as the layers.
    const crest = gap * lam / d, run = (this.t * crest * .8) % crest;
    c.lineWidth = Math.min(4, crest * .3); c.strokeStyle = INK;
    const beam = (dir, power) => {
      if (power < .06) return;
      c.save(); c.translate(x, y); c.rotate(dir < 0 ? a : -a); c.scale(dir, 1); c.globalAlpha = power;
      c.fillStyle = '#fff'; c.fillRect(0, -wide / 2, far, wide);
      c.beginPath(); for (let s = dir < 0 ? crest - run : run; s < far; s += crest) { c.moveTo(s, -wide / 2); c.lineTo(s, wide / 2); } c.stroke(); c.restore();
    };
    c.save(); c.beginPath(); c.rect(0, 0, w, y); c.clip(); beam(1, Math.sqrt(I)); beam(-1, 1); c.restore();
    // Every atom is a clock showing the phase of the wave it sends out.
    for (let n = 0; y + n * gap < h + r; n++) for (let i = -30; i <= 30; i++) {
      const X = x + i * across, Y = y + n * gap; if (X < -r || X > w + r) continue;
      disc(c, X, Y, r); const f = n * ph; c.strokeStyle = '#fff'; c.lineWidth = Math.max(2.5, r * .2); c.lineCap = 'round'; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.sin(f) * r * .74, Y - Math.cos(f) * r * .74); c.stroke(); c.lineCap = 'butt';
    }
    const R = clamp(H * .055, 11, 24);
    dot(c, x + end * Math.cos(a), y - end * Math.sin(a), R * (1 + .35 * I), { lx: -Math.cos(a), ly: Math.sin(a), blink: I < .5 && this.t % 4 > 3.85 });
    c.restore();
    // Names, beside each beam's end where there is room, otherwise above the beam.
    for (const [dir, name] of [[-1, 'incoming beam'], [1, 'detector']]) {
      const size = { size: w < 500 ? 13 : 15 }, long = name.length * size.size * .58, half = Math.max(R * 1.35, dir < 0 || I >= .02 ? wide / 2 : 0), side = end * Math.cos(a) + half / Math.sin(a) + 8;
      if (side + long + 4 < w / 2) { text(c, name, x + dir * side, y - end * Math.sin(a), { ...size, align: dir < 0 ? 'right' : 'left' }); continue; }
      const out = Math.min(w / 2 - 6, (H * .5 - half / Math.cos(a) - 12) / Math.tan(a));
      text(c, name, x + dir * (out - long / 2), y - out * Math.tan(a) - half / Math.cos(a) - 10, size);
    }
  }
}
