import { Sim, INK, PALE, clamp, disc, due, headroom, text } from '../../../js/core/sim.js';

const HALF = 60; // the screen shows -60 to 60 mm
export const spacing = (lam, gap) => 1000 * lam / gap; // mm, with lam and gap in µm and the screen 1 m away
export const pattern = (x, lam, gap) => { const u = Math.PI * x / 75; return (u ? Math.sin(u) / u : 1) ** 2 * Math.cos(Math.PI * x / spacing(lam, gap)) ** 2; };

/** A double slit with a hidden wavelength and a ruler. */
export default class Ruler extends Sim {
  static defaults = { gap: 30, run: false, m1: -20, m2: 20, secret: { lam: .6 } };
  static controls = {
    run: { type: 'toggle', label: 'Laser on' },
    gap: { type: 'range', label: 'Distance between the slits, d', min: 20, max: 60, step: 1, fmt: v => `${v} µm` },
    m1: { type: 'range', label: 'Left marker', min: -HALF, max: HALF, step: .1, fmt: v => `${v.toFixed(1)} mm` },
    m2: { type: 'range', label: 'Right marker', min: -HALF, max: HALF, step: .1, fmt: v => `${v.toFixed(1)} mm` },
  };
  init() { this.clear(); }
  clear() { this.hits = []; this.bins = new Float64Array(160); this.n = 0; }
  changed(c) { if (c.gap || c.secret) this.clear(); }
  step(dt) {
    if (!this.p.run) return;
    for (let k = due(this, 900, dt); k > 0;) {
      const x = (Math.random() * 2 - 1) * HALF; if (Math.random() > pattern(x, this.p.secret.lam, this.p.gap)) continue;
      k--; this.n++; this.bins[Math.min(159, Math.floor((x + HALF) / (2 * HALF) * 160))]++;
      if (this.hits.length < 6000) this.hits.push([x, Math.random()]);
    }
  }
  readout() { return [['Between markers', `${Math.abs(this.p.m2 - this.p.m1).toFixed(1)} mm`], ['Photons', this.n.toLocaleString('en')]]; }
  drag(px, py, w, h, start) {
    const x = clamp((px / w * 2 - 1) * HALF / .94, -HALF, HALF);
    if (start) this.grab = Math.abs(x - this.p.m1) < Math.abs(x - this.p.m2) ? 'm1' : 'm2';
    this.set({ [this.grab]: Math.round(x * 10) / 10 });
  }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, X = x => w / 2 + x / HALF * w * .47, y1 = top + H * .42, base = top + H * .84;
    c.fillStyle = PALE; c.beginPath(); c.roundRect(w * .03, top, w * .94, y1 - top, 12); c.fill();
    for (const [x, y] of this.hits) disc(c, X(x), top + 8 + y * (y1 - top - 16), 1.5);
    const max = Math.max(8, ...this.bins), bw = w * .94 / 160;
    c.fillStyle = INK; this.bins.forEach((b, i) => { const k = b / max * (base - y1 - 14); c.fillRect(w * .03 + i * bw, base - k, bw + .4, k); });
    c.fillRect(0, base, w, 3);
    for (let m = -60; m <= 60; m += 5) { c.fillRect(X(m) - 1, base, 2, m % 20 ? 8 : 14); if (m % 20 === 0) text(c, String(m), clamp(X(m), 14, w - 14), base + 24, { size: 13 }); }
    for (const m of [this.p.m1, this.p.m2]) { c.fillStyle = '#fff'; c.fillRect(X(m) - 3, top - 6, 6, base - top + 6); c.fillStyle = INK; c.fillRect(X(m) - 1.5, top - 6, 3, base - top + 6); disc(c, X(m), top - 6, 8); }
  }
}
