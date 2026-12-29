import { Sim, INK, PALE, clamp, dot, headroom, lerp, text } from '../../../js/core/sim.js';
import { COEF, ELEMENTS, floorZ, massE } from './data.js';

/** Energy released, in MeV, by β− decay and by electron capture, from the mass formula. */
export const qMinus = (A, Z) => massE(A, Z) - massE(A, Z + 1);
export const qCapture = (A, Z) => massE(A, Z) - massE(A, Z - 1);

/** A cut across the valley at fixed A: atomic mass against Z. */
export default class Isobar extends Sim {
  static defaults = { A: 101, Z: 40 };
  static controls = {
    Z: { type: 'range', label: 'Protons Z', min: 22, max: 92, step: 1, fmt: v => `${v}, ${ELEMENTS[v]}` },
    A: { type: 'range', label: 'Nucleons A', min: 60, max: 210, step: 1, fmt: v => String(v) },
  };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  changed() { const m = Math.round(floorZ(this.p.A)); this.p.Z = clamp(this.p.Z, m - 5, m + 5); }
  metrics() { const { A, Z } = this.p, minus = qMinus(A, Z), capture = qCapture(A, Z); return { A, Z, N: A - Z, minus, capture, stable: minus <= 0 && capture <= 0, floor: floorZ(A) }; }
  readout() { const m = this.metrics(); return [['Nucleus', `${ELEMENTS[m.Z]}-${m.A}`], m.stable ? ['Beta decay', 'none'] : m.minus > m.capture ? ['Q for β⁻', `${m.minus.toFixed(1)} MeV`] : ['Q for capture', `${m.capture.toFixed(1)} MeV`]]; }
  drag(px, py, w) { this.set({ Z: Math.round(floorZ(this.p.A)) + Math.round(clamp((px / w - .5) / .8 * 12, -5, 5)) }); }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, { A, Z } = this.p, f = floorZ(A), mid = Math.round(f), pair = A % 2 ? 0 : COEF.p / A ** .75, y1 = h - 34, y0 = top + H * .03;
    const base = z => massE(A, z) + (A % 2 ? 0 : z % 2 ? -pair : pair), smooth = z => { const a = Math.floor(z), u = z - a, [p, q, s] = [base(a), base(a + 1), base(a + 2)]; return p + u * (q - p) + u * (u - 1) / 2 * (s - 2 * q + p); };
    const low = smooth(f) - pair, high = Math.max(smooth(mid - 5.5), smooth(mid + 5.5)) + pair, X = z => w * (.5 + (z - mid) / 12 * .8), Y = E => lerp(y1 - H * .05, y0, (E - low) / (high - low));
    const curve = d => { c.moveTo(X(mid - 5.5), Y(smooth(mid - 5.5) + d)); for (let i = 1; i <= 110; i++) c.lineTo(X(mid - 5.5 + i / 10), Y(smooth(mid - 5.5 + i / 10) + d)); };
    c.fillStyle = PALE; c.beginPath(); curve(-pair); c.lineTo(X(mid + 5.5), y1); c.lineTo(X(mid - 5.5), y1); c.fill();
    c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); curve(-pair); if (pair) curve(pair); c.stroke();
    c.fillStyle = INK; c.fillRect(0, y1, w, 3);
    for (let z = mid - 5; z <= mid + 5; z++) { const y = Y(massE(A, z)); c.fillStyle = INK; c.fillRect(X(z) - w * .024, y - 3, w * .048, 6); if (w > 480 || (z - mid) % 2 === 0) text(c, w > 480 ? `${z} ${ELEMENTS[z]}` : `${z}`, X(z), y1 + 17, { size: 13 }); }
    text(c, 'Z', 8, y1 + 17, { size: 13, align: 'left' }); text(c, 'mass ↑', 5, y0 + 6, { size: 13, align: 'left' });
    const m = this.metrics(), r = clamp(H * .055, 10, 20), y = Y(massE(A, Z)) - r - 3, dir = m.stable ? 0 : m.minus > m.capture ? 1 : -1; dot(c, X(Z), y, r, { lx: dir, ly: dir ? .6 : 0, blink: !dir && this.t % 4 > 3.85 });
    if (pair && h > 300) { const z = mid + 2.6, o = mid + (Z === mid + 4 ? 2.6 : 4.2); text(c, 'odd Z, odd N', X(o) - 16, Y(smooth(o) + pair) - 8, { size: 14, align: 'right' }); text(c, 'even Z, even N', X(z) + 14, Y(smooth(z) - pair) + 12, { size: 14, align: 'left' }); }
    const both = m.minus > 0 && m.capture > 0;
    if (dir) text(c, both ? 'capture or β⁻' : dir > 0 ? 'β⁻ →' : '← β⁺ or capture', X(Z) + (both ? 0 : dir > 0 ? -r * .4 : r * .4), y - r - 9, { size: 14, align: both ? 'center' : dir > 0 ? 'left' : 'right' });
  }
}
