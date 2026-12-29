import { Sim, INK, PALE, clamp, disc, dot, headroom, lerp, text } from '../../../js/core/sim.js';
import { NUCLIDES, binding, defect } from './data.js';

const GOLD = Math.PI * (3 - Math.sqrt(5));
/** A pair of scales: loose nucleons on the left, the same ones on the right, glued or not. Masses are measured values. */
export default class Balance extends Sim {
  static defaults = { pick: 9, glued: false };
  static controls = {
    glued: { type: 'toggle', label: 'Bind the right-hand nucleons' },
    pick: { type: 'range', label: 'Nucleus', min: 0, max: NUCLIDES.length - 1, step: 1, fmt: v => `${NUCLIDES[v].name}-${NUCLIDES[v].A}` },
  };
  init() { this.t = 0; this.k = 0; this.tilt = 0; }
  step(dt) { this.t += dt; const e = 1 - Math.exp(-dt * 7); this.k += ((this.p.glued ? 1 : 0) - this.k) * e; this.tilt += ((this.p.glued ? binding(this.n) / this.n.A / 8.8 : 0) - this.tilt) * e * .6; }
  get n() { return NUCLIDES[this.p.pick]; }
  metrics() { const n = this.n, on = this.p.glued; return { ...this.p, A: n.A, Z: n.Z, missing: on ? defect(n) : 0, energy: on ? binding(n) : 0 }; }
  readout() { const m = this.metrics(); return [['Mass defect', m.glued ? `${m.missing.toFixed(m.missing < .01 ? 4 : 3)} u` : '0 u'], ['Energy that left', m.glued ? `${m.energy.toFixed(m.energy < 10 ? 1 : 0)} MeV` : '0 MeV']]; }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, cx = w / 2, foot = Math.min(60, w * .1), arm = Math.min(w * .29, 260), max = Math.min(.3, H * .11 / arm), py = top + arm * Math.sin(max) + 8, a = this.tilt * max, floor = h - 14, hang = Math.min((floor - py) * .64, h - 26 - Math.max(7, H * .03) - py - arm * Math.sin(max)), n = this.n;
    c.strokeStyle = INK; c.fillStyle = INK; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(cx - 7, py); c.lineTo(cx + 7, py); c.lineTo(cx + 11, floor); c.lineTo(cx - 11, floor); c.fill();
    c.beginPath(); c.roundRect(cx - foot, floor - 5, 2 * foot, 12, 6); c.fill();
    // Left arm down when the right-hand set has lost mass.
    const ends = [-1, 1].map(s => [cx + s * arm * Math.cos(a), py - s * arm * Math.sin(a)]);
    c.lineWidth = clamp(H * .025, 6, 14); c.beginPath(); c.moveTo(...ends[0]); c.lineTo(...ends[1]); c.stroke();
    const panW = Math.min(w * .19, H * .4), R = Math.min(panW * .82, hang * .42);
    ends.forEach(([x, y], i) => {
      const pan = y + hang; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x - panW, pan); c.lineTo(x, y); c.lineTo(x + panW, pan); c.stroke();
      c.fillStyle = INK; c.beginPath(); c.ellipse(x, pan, panW * 1.06, Math.max(7, H * .03), 0, 0, Math.PI); c.fill();
      this.heap(c, x, pan - 2, R, n, i ? this.k : 0);
      text(c, i && this.p.glued ? `${n.name}-${n.A} nucleus` : 'loose nucleons', x, pan + Math.max(7, H * .03) + 9, { size: 13 });
    });
    dot(c, cx, py - 2, clamp(H * .05, 11, 22), { lx: a > .02 ? 1 : 0, ly: a > .02 ? -.6 : 0, blink: this.t % 4 > 3.85 });
  }
  /** k = 0 loose, k = 1 a tight ball. */
  heap(c, x, floor, R, { A, Z }, k) {
    const size = Math.sqrt(A / 238), r = lerp(R * .055, R * .075, 1 - size), tight = r * .95 * Math.sqrt(A), loose = Math.max(tight * 1.45, r * 3), out = lerp(loose, tight, k), y = floor - out - r;
    if (k > .02) { c.globalAlpha = k; disc(c, x, y, out + r * 1.6, PALE); c.globalAlpha = 1; }
    c.lineWidth = 1.5; c.strokeStyle = INK;
    for (let i = 0; i < A; i++) {
      const q = out * Math.sqrt((i + .5) / A), f = i * GOLD, px = x + q * Math.cos(f), qy = y + q * Math.sin(f), proton = i * 47 % A < Z;
      disc(c, px, qy, r, proton ? INK : '#fff'); if (!proton) { c.beginPath(); c.arc(px, qy, r - .7, 0, 7); c.stroke(); }
    }
  }
}
