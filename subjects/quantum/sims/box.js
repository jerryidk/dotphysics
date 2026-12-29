import { Sim, INK, TAU, clamp, disc, dot, headroom, lerp, text } from '../../../js/core/sim.js';

/** Brus model of a cadmium selenide quantum dot. R in nm, energy in eV. */
export const energy = R => 1.74 + 3.728 / (R * R) - .2445 / R;
export const wavelength = R => 1239.84 / energy(R);

/** Approximate screen colour of a wavelength in nm. */
export function rgb(nm) {
  let r = 0, g = 0, b = 0;
  if (nm < 440) { r = (440 - nm) / 60; b = 1; }
  else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
  else if (nm < 510) { g = 1; b = (510 - nm) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
  else if (nm < 645) { r = 1; g = (645 - nm) / 65; }
  else r = 1;
  return [r, g, b].map(v => Math.round(255 * lerp(.12, 1, clamp(v, 0, 1) ** .8)));
}
const css = (nm, a = 1) => `rgba(${rgb(nm)},${a})`;
export const colourName = nm => nm < 450 ? 'Violet' : nm < 490 ? 'Blue' : nm < 505 ? 'Cyan' : nm < 565 ? 'Green' : nm < 590 ? 'Yellow' : nm < 620 ? 'Orange' : 'Red';

const NM0 = 420, NM1 = 670;

export default class Box extends Sim {
  static defaults = { size: 6.4 };
  static controls = {
    size: { type: 'range', label: 'Width of the crystal', min: 3.4, max: 8.6, step: .05, fmt: v => `${v.toFixed(1)} nm` },
  };
  init() { this.t = 0; this.phase = 0; }
  step(dt) { this.t += dt; this.phase += dt * 26 / this.p.size; }
  metrics() { const nm = wavelength(this.p.size / 2); return { nm, colour: colourName(nm), size: this.p.size }; }
  readout() { const m = this.metrics(); return [['Glow', m.colour], ['Energy step', `${energy(this.p.size / 2).toFixed(2)} eV`]]; }
  geo(w, h) {
    const top = headroom(h), H = h - top;
    return { top, H, cx: w * .37, cy: top + H * .4, R: Math.min(w * .27, H * .34) };
  }
  drag(px, py, w, h) {
    const g = this.geo(w, h);
    this.set({ size: Math.round(clamp(Math.hypot(px - g.cx, py - g.cy) / g.R * 8.6, 3.4, 8.6) * 20) / 20 });
  }
  draw(c, w, h) {
    const { top, H, cx, cy, R } = this.geo(w, h), nm = wavelength(this.p.size / 2), r = R * this.p.size / 8.6;
    for (const [k, a] of [[1.55, .22], [1.27, .4]]) disc(c, cx, cy, r * k + 4 * Math.sin(this.t * 2), css(nm, a));
    disc(c, cx, cy, r, css(nm));
    c.lineWidth = 6; c.strokeStyle = INK; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke();
    // Lowest standing wave that fits the box.
    c.lineWidth = 3; c.globalAlpha = .55;
    for (const s of [1, -1]) {
      c.beginPath();
      for (let i = 0; i <= 40; i++) c.lineTo(cx - r + 2 * r * i / 40, cy + s * Math.sin(Math.PI * i / 40) * r * .55 * Math.cos(this.phase * .7));
      c.stroke();
    }
    c.globalAlpha = 1;
    dot(c, cx, cy, Math.min(26, r * .36), { lx: Math.sin(this.phase * .7), blink: this.t % 4 > 3.85 });

    // The two energy levels, with the gap to scale.
    const x0 = w * .74, x1 = w * .93, base = cy + R, gap = lerp(R * .7, R * 1.95, clamp((energy(this.p.size / 2) - 1.88) / .98, 0, 1));
    c.fillStyle = INK; c.fillRect(x0, base - 3, x1 - x0, 6); c.fillRect(x0, base - gap - 3, x1 - x0, 6);
    const small = { size: h < 380 ? 12 : 14, align: 'right' };
    text(c, 'level 2', x0 - 6, base - gap, small); text(c, 'level 1', x0 - 6, base, small);
    const u = (this.t * .55) % 1, xm = (x0 + x1) / 2, y = u < .5 ? base - gap : lerp(base - gap, base, Math.min(1, (u - .5) * 4) ** 2);
    dot(c, xm, y - 13, 11, { ly: 1 });
    if (u > .72) {
      const q = (u - .72) / .28; c.strokeStyle = css(nm); c.lineWidth = 6; c.lineCap = 'round'; c.globalAlpha = 1 - q; c.beginPath();
      for (let i = 0; i <= 24; i++) c.lineTo(xm - 20 - q * 34 - i * 1.6, base - gap / 2 + Math.sin(i * .9) * 6);
      c.stroke(); c.globalAlpha = 1;
    }

    const bx = Math.max(16, w * .06), bw = w - bx * 2, by = top + H * .87, g = c.createLinearGradient(bx, 0, bx + bw, 0);
    for (let i = 0; i <= 12; i++) g.addColorStop(i / 12, css(lerp(NM0, NM1, i / 12)));
    c.fillStyle = g; c.beginPath(); c.roundRect(bx, by, bw, 18, 9); c.fill();
    const mx = bx + bw * clamp((nm - NM0) / (NM1 - NM0), 0, 1);
    c.fillStyle = INK; c.beginPath(); c.moveTo(mx, by - 4); c.lineTo(mx - 9, by - 18); c.lineTo(mx + 9, by - 18); c.fill();
  }
}
