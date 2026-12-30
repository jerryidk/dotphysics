import { Sim, INK, PALE, clamp, dot, headroom, text } from '../../../js/core/sim.js';

/** Bateman's solution for a chain 1 → 2 → stable, starting from pure parent. Shares of the first amount. */
export function chain(t, T1, T2) {
  const a = Math.LN2 / T1, b = Math.LN2 / T2, n1 = Math.exp(-a * t), n2 = Math.abs(b - a) < 1e-6 * a ? a * t * n1 : a / (b - a) * (n1 - Math.exp(-b * t));
  return { n1, n2, n3: 1 - n1 - n2, a1: a * n1, a2: b * n2 };
}

/** Three tanks. The height of the water is the number of nuclei, the size of the hole is λ. */
export default class Tanks extends Sim {
  static defaults = { T1: 6, T2: 6, t: 0 };
  static controls = {
    restart: { type: 'action', label: 'Fill up again' },
    T1: { type: 'range', label: 'Half-life of the parent', min: 1, max: 60, step: 1, fmt: v => `${v} s` },
    T2: { type: 'range', label: 'Half-life of the daughter', min: 1, max: 20, step: 1, fmt: v => `${v} s` },
  };
  init() { this.clock = 0; }
  changed(c) { if ((c.T1 || c.T2) && !c.t) this.p.t = 0; }
  begin() { this.p.t = 0; }
  act(k) { if (k === 'restart') this.p.t = 0; }
  warm() { this.auto = true; }
  step(dt) { this.clock += dt; this.p.t += dt; if (this.auto && this.p.t > 24) this.p.t = 0; }
  metrics() { const { T1, T2, t } = this.p, x = chain(t, T1, T2); return { ...this.p, ...x, ratio: x.a1 ? x.a2 / x.a1 : 0 }; }
  readout() { const m = this.metrics(); return [['Decays, parent', `${(m.a1 * 1000).toFixed(m.a1 < .01 ? 1 : 0)} per s`], ['Decays, daughter', `${(m.a2 * 1000).toFixed(m.a2 < .01 ? 1 : 0)} per s`]]; }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, m = this.metrics(), tw = Math.min(w * .25, 190), th = H * .5, drop = H * .13, gap = (w - 3 * tw) / 4, wall = clamp(tw * .035, 4, 7), y0 = top + H * .04;
    const N = [m.n1, m.n2, m.n3], flow = [m.a1, m.a2], hole = [this.p.T1, this.p.T2].map(T => clamp(2.5 + 16 / T, 3, 20)), names = ['parent', 'daughter', 'stable'];
    const X = i => gap + i * (tw + gap), Y = i => y0 + i * drop;
    c.fillStyle = PALE; for (let i = 0; i < 3; i++) c.fillRect(X(i), Y(i), tw, th);
    c.fillStyle = INK;
    for (let i = 0; i < 2; i++) {
      // Water shoots out of a hole at the bottom and falls into the next tank.
      const y = Y(i) + th - hole[i] / 2 - wall, x = X(i) + tw, W = clamp(flow[i] * 110, flow[i] > 1e-4 ? 1.5 : 0, 18), xe = X(i + 1) + tw * .22, ye = Y(i + 1) + th - N[i + 1] * (th - wall) - wall;
      if (W) { c.strokeStyle = INK; c.lineWidth = W; c.lineCap = 'butt'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(xe, y, xe, Math.max(ye, y + 4)); c.stroke(); }
    }
    for (let i = 0; i < 3; i++) {
      const lift = N[i] * (th - wall); c.fillRect(X(i), Y(i) + th - wall - lift, tw, lift + wall);
      c.fillRect(X(i) - wall, Y(i), wall, th); c.fillRect(X(i) - wall, Y(i) + th - wall, tw + 2 * wall, wall); c.fillRect(X(i) + tw, Y(i), wall, th - (i < 2 ? hole[i] + wall : 0));
      text(c, names[i], X(i) + tw / 2, Y(i) + th + 15, { size: 14 });
    }
    const r = clamp(tw * .12, 9, 20), level = Y(1) + th - wall - N[1] * (th - wall); dot(c, X(1) + tw * .66, level - r * .7 + Math.sin(this.clock * 2) * 1.5, r, { lx: -1, blink: this.clock % 4 > 3.85 });
  }
}
