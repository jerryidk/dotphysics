import { Sim, INK, PALE, clamp, dot, headroom, text } from '../../../js/core/sim.js';

export const efficiency = (Th, Tc) => 1 - Tc / Th;

/** The ideal cycle in the plane of entropy and temperature: a rectangle, with areas that are heats. */
export default class Carnot extends Sim {
  static defaults = { Tc: 300, Th: 600 };
  static controls = {
    Tc: { type: 'range', label: 'Cold side', min: 10, max: 590, step: 5, fmt: v => `${v} K` },
    Th: { type: 'range', label: 'Hot side', min: 600, max: 1200, step: 10, fmt: v => `${v} K` },
  };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  metrics() { const { Th, Tc } = this.p; return { Th, Tc, eff: efficiency(Th, Tc) }; }
  readout() { const e = this.metrics().eff; return [['Efficiency', `${(e * 100).toFixed(1)}%`], ['Wasted heat', `${(100 - e * 100).toFixed(1)}%`]]; }
  drag(px, py, w, h) { const top = headroom(h) + 4, base = h - (h < 380 ? 24 : 44), T = clamp((base - py) / (base - top), 0, 1) * 1300; if (T > 600) this.set({ Th: Math.round(clamp(T, 600, 1200) / 10) * 10 }); else this.set({ Tc: Math.round(clamp(T, 10, 590) / 5) * 5 }); }
  draw(c, w, h) {
    const small = h < 380, f = small ? 13 : 17, top = headroom(h) + 4, base = h - (small ? 24 : 44), x0 = w * .2, x1 = w * .9, Y = T => base - (base - top) * T / 1300, { Th, Tc } = this.p, yh = Y(Th), yc = Y(Tc);
    c.fillStyle = PALE; c.fillRect(x0, yc, x1 - x0, base - yc);
    c.fillStyle = INK; c.fillRect(x0, yh, x1 - x0, yc - yh);
    c.fillRect(x0 - 3, base, w * .96 - x0, 3); c.fillRect(x0 - 3, top, 3, base - top);
    text(c, `${Th} K`, x0 - 8, yh, { size: f, align: 'right' }); if (yc - yh > f) text(c, `${Tc} K`, x0 - 8, Math.min(yc, base - f * .6), { size: f, align: 'right' });
    if (yc - yh > f * 1.6) text(c, 'work', (x0 + x1) / 2, (yh + yc) / 2, { size: small ? 16 : 30, weight: 700, fill: '#fff' });
    if (base - yc > f * 1.4) text(c, 'waste heat', (x0 + x1) / 2, (base + yc) / 2, { size: small ? 16 : 30, weight: 700 });
    text(c, 'temperature', x0 + 8, top + f * .6, { size: f, align: 'left' }); text(c, 'entropy →', x1, base + f, { size: f, align: 'right' });
    // Dot runs the cycle clockwise.
    const W = x1 - x0, H = yc - yh, L = 2 * (W + H); let s = this.t * L / 6 % L, x, y, lx = 0, ly = 0;
    if (s < W) { x = x0 + s; y = yh; lx = 1; } else if ((s -= W) < H) { x = x1; y = yh + s; ly = 1; } else if ((s -= H) < W) { x = x1 - s; y = yc; lx = -1; } else { x = x0; y = yc - (s - W); ly = -1; }
    const r = small ? 9 : 17; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r + 2.5, 0, 7); c.fill(); dot(c, x, y, r, { lx, ly });
  }
}
