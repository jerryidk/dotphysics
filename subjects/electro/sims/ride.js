import { Sim, INK, PALE, clamp, dot, headroom, text } from '../../../js/core/sim.js';
import { arrow, charge, num } from './kit.js';

/*
 * A straight wire that is neutral in the lab: fixed positive ions, electrons drifting at speed u.
 * Dot (positive) flies alongside at speed v. We look from a frame that moves at speed b. All in
 * units of c. Densities are in units of the ions' density in the lab, forces in q λ / 2πε₀r.
 */
export const gamma = b => 1 / Math.sqrt(1 - b * b);
export const seen = (s, b) => (s - b) / (1 - s * b);
export function view(u, v, b) {
  const g = gamma(b), ions = g, electrons = g * (1 - u * b), dotAt = seen(v, b), ue = seen(u, b);
  const net = ions - electrons, current = ions * -b - electrons * ue; // charge density times speed, summed
  return { ions, electrons, ionSpeed: -b, electronSpeed: ue, dot: dotAt, net, electric: net, magnetic: -dotAt * current };
}

export default class Ride extends Sim {
  static defaults = { b: 0, u: .6, v: .6 };
  static controls = {
    b: { type: 'range', label: 'Your own speed along the wire', min: 0, max: .8, step: .01, fmt: v => (v ? `${v.toFixed(2)} c` : 'at rest') },
    u: { type: 'range', label: 'Drift of the electrons in the lab', min: -.7, max: .7, step: .01, fmt: v => `${num(v)} c` },
    v: { type: 'range', label: 'Speed of the test charge in the lab', min: 0, max: .7, step: .01, fmt: v => `${v.toFixed(2)} c` },
  };
  init() { this.t = 0; this.xi = this.xe = 0; this.xd = .3; this.begin(); }
  begin() { this.lo = this.hi = this.p.b; }
  changed() { this.lo = Math.min(this.lo ?? 1, this.p.b); this.hi = Math.max(this.hi ?? 0, this.p.b); }
  step(dt) { this.t += dt; const m = view(this.p.u, this.p.v, this.p.b), s = dt * 1.7; this.xi += m.ionSpeed * s; this.xe += m.electronSpeed * s; this.xd = (this.xd + m.dot * dt * .3 + 1) % 1; }
  metrics() { const m = view(this.p.u, this.p.v, this.p.b); return { ...this.p, ...m, force: m.electric + m.magnetic, span: this.hi - this.lo }; }
  readout() { const m = this.metrics(); return [['Electric push', num(m.electric)], ['Magnetic push', num(m.magnetic)]]; }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, m = this.metrics(), y = top + H * .24, R = clamp(H * .1, 13, 30), gap = R * 2.9, half = R * 1.55;
    c.fillStyle = PALE; c.fillRect(0, y - half, w, 2 * half); c.fillStyle = INK; c.fillRect(0, y - half - 5, w, 5); c.fillRect(0, y + half, w, 5);
    const row = (density, off, dy, q) => { const d = gap / density, o = ((off * gap) % d + d) % d; for (let x = o - d; x < w + d; x += d) charge(c, x, y + dy, R * .55, q, q > 0 ? '#fff' : INK, q > 0 ? INK : '#fff'); };
    row(m.ions, this.xi, -half * .47, 1); row(m.electrons, this.xe, half * .47, -1);
    const ly = y + half + 15, small = { size: w < 500 ? 11 : 14 }; text(c, 'white: ions, dark: electrons', H < 200 ? w * .34 : 10, ly, { ...small, align: 'left' }); text(c, this.p.b ? `your speed: ${this.p.b.toFixed(2)} c` : 'you: at rest in the lab', w - 10, ly, { ...small, align: 'right' });
    const r = clamp(H * .075, 12, 26), dy = top + H * (m.force > 0 ? .56 : .84), span = 1.25 * w, x = clamp(((this.xd * span) % span) - w * .125, -r * 3, w + r * 3), k = H * .5;
    // Pushes on Dot. Positive is away from the wire, which is down.
    const bar = (v, dx, fill, name) => { const L = clamp(v * k, -H * .32, H * .36); if (Math.abs(L) < 3) return; const y0 = dy + Math.sign(L) * r * 1.1; arrow(c, x + dx, y0, x + dx, y0 + L, clamp(w * .016, 7, 11), fill); text(c, name, x + dx + Math.sign(dx) * 17, y0 + L * .55, { size: 14, align: dx < 0 ? 'right' : 'left' }); };
    bar(m.electric, -r * .55, '#fff', 'electric'); bar(m.magnetic, r * .55, INK, 'magnetic');
    text(c, 'test charge', x + r + 7, dy + 3, { ...small, align: 'left' });
    dot(c, x, dy, r, { lx: Math.sign(Math.round(m.dot * 50)) * .9, blink: this.t % 4 > 3.85 });
  }
}
