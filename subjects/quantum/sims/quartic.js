import { Sim, INK, PALE, clamp, dot, headroom, lerp, text } from '../../../js/core/sim.js';

const X = 3.6, N = 900;
/** Even solution of -ψ''/2 + x⁴ψ = Eψ from ψ(0)=1, by fourth-order Runge–Kutta. */
export function integrate(E) {
  const dx = X / N, f = (x, y) => 2 * (x ** 4 - E) * y, out = [1]; let y = 1, v = 0;
  for (let i = 0; i < N; i++) {
    const x = i * dx, k1 = v, l1 = f(x, y), k2 = v + dx / 2 * l1, l2 = f(x + dx / 2, y + dx / 2 * k1), k3 = v + dx / 2 * l2, l3 = f(x + dx / 2, y + dx / 2 * k2), k4 = v + dx * l3, l4 = f(x + dx, y + dx * k3);
    y += dx / 6 * (k1 + 2 * k2 + 2 * k3 + k4); v += dx / 6 * (l1 + 2 * l2 + 2 * l3 + l4); out.push(y);
  }
  return out;
}

export default class Quartic extends Sim {
  static defaults = { E: 1 };
  static controls = { E: { type: 'range', label: 'Trial energy E', min: .3, max: 1.2, step: .0005, fmt: v => v.toFixed(4) } };
  init() { this.t = 0; this.changed({ E: true }); }
  changed(c) { if (c.E) this.psi = integrate(this.p.E); }
  step(dt) { this.t += dt; }
  metrics() { return { E: this.p.E, up: this.psi[N] > 0 }; }
  readout() { return [['Trial energy', this.p.E.toFixed(4)], ['The tail runs off', this.metrics().up ? 'up' : 'down']]; }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, base = top + H * .56, A = H * .36, sx = w / 2 / 3.2, P = x => w / 2 + x * sx;
    c.fillStyle = PALE; c.beginPath(); c.moveTo(0, top); for (let i = 0; i <= 120; i++) { const x = lerp(-3.2, 3.2, i / 120); c.lineTo(P(x), Math.max(top, h - H * .1 - x ** 4 * H * .1)); } c.lineTo(w, top); c.fill();
    c.fillStyle = INK; c.fillRect(0, base, w, 2); text(c, 'V(x) = x⁴', w / 2, h - H * .1 + 16 > h - 8 ? h - 12 : h - H * .1 + 16, { size: 14 });
    c.save(); c.beginPath(); c.rect(0, top, w, H); c.clip(); c.strokeStyle = INK; c.lineWidth = 6; c.lineCap = 'round'; c.lineJoin = 'round';
    let tip = null; for (const s of [1, -1]) { c.beginPath(); for (let i = 0; i <= N; i += 4) { const y = clamp(base - A * this.psi[i], top - 60, h + 60), x = P(s * i / N * X); c.lineTo(x, y); if (s > 0) { if (Math.abs(this.psi[i]) < 1.2) tip = [x, y]; else break; } else if (Math.abs(this.psi[i]) > 3) break; } c.stroke(); }
    c.restore(); if (tip) dot(c, Math.min(tip[0], w - 18), clamp(tip[1], top + 14, h - 14), 15, { ly: this.metrics().up ? -1 : 1, blink: this.t % 4 > 3.85 });
  }
}
