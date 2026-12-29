import { Sim, INK, PALE, clamp, disc, headroom, text } from '../../../js/core/sim.js';

/** Everything about a ladder of equally spaced levels, with energies and kT in units of the spacing. */
export function ladder(T) {
  const x = 1 / T, Z = 1 / (1 - Math.exp(-x)), U = 1 / Math.expm1(x);
  return { Z, U, var: U * (U + 1), C: U * (U + 1) * x * x };
}

/** Boltzmann weights as bars. Laid end to end at the bottom, their total length is Z. */
export default class Weights extends Sim {
  static defaults = { T: .8 };
  static controls = { T: { type: 'range', label: 'Temperature kT, in level spacings', min: .12, max: 4, step: .01, fmt: v => v.toFixed(2) } };
  metrics() { return { T: this.p.T, ...ladder(this.p.T) }; }
  readout() { const m = this.metrics(); return [['Total Z', m.Z.toFixed(2)], ['Average energy', m.U.toFixed(2)], ['Heat capacity', `${m.C.toFixed(2)} k`]]; }
  drag(px, py, w) { const Z = clamp((px / w - .1) / .82 * 4.6, 1.0003, 4.52); this.set({ T: Math.round(clamp(-1 / Math.log(1 - 1 / Z), .12, 4) * 100) / 100 }); }
  draw(c, w, h) {
    const small = h < 380, top = headroom(h) + 6, x0 = w * .1, u = w * .82 / 4.6, strip = small ? 24 : 60, foot = small ? 22 : 44, base = h - foot - strip, rows = 9, dy = (base - top - (small ? 6 : 24)) / rows, b = dy * .72, f = small ? 13 : 16;
    let end = x0;
    for (let n = 0; n < 60; n++) {
      const v = Math.exp(-n / this.p.T) * u, x = end, y = top + (rows - 1 - n) * dy; if (v < .3) break;
      if (n < rows) {
        // Each bar sits right above the piece it becomes below.
        c.fillStyle = PALE; c.fillRect(x, y + b, v, base + (small ? 6 : 24) - y - b);
        c.fillStyle = INK; c.fillRect(x, y, v, b);
        if (n < 4 || !small) text(c, x > (small ? 60 : 80) && (!small || n === 1) ? `level ${n}` : String(n), x - 6, y + b / 2, { size: f, align: 'right' });
      }
      c.globalAlpha = n % 2 ? .62 : 1; c.fillStyle = INK; c.fillRect(x, base + (small ? 6 : 24), v, strip - (small ? 6 : 24)); c.globalAlpha = 1; end += v;
    }
    c.fillStyle = INK; const y1 = base + strip; for (let k = 0; k <= 4; k++) { c.fillRect(x0 + k * u - 1, y1 + 2, 2, 7); text(c, String(k), x0 + k * u, y1 + (small ? 15 : 22), { size: f }); }
    c.fillRect(end - 2, base - (small ? 0 : 0), 4, strip + 8); disc(c, end, base, small ? 6 : 10); text(c, 'Z', end + (small ? 14 : 24), base, { size: small ? 15 : 24, weight: 700 });
  }
}
