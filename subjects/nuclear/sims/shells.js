import { Sim, INK, PALE, clamp, dot, headroom, lerp, text } from '../../../js/core/sim.js';

const KAPPA = .06, MU = .42, LETTERS = 'spdfghij';
/**
 * Levels of a nucleon in units of ħω: oscillator, plus a spin–orbit pull and a flatter floor, both scaled by so (0..1).
 * This is the spherical limit of the Nilsson model, with typical values for neutrons.
 */
export function levels(so) {
  const out = [];
  for (let N = 0; N <= 6; N++) for (let l = N; l >= 0; l -= 2) for (const s of l ? [1, -1] : [1]) {
    const j = l + s / 2, ls = s > 0 ? l / 2 : -(l + 1) / 2;
    out.push({ N, l, j, cap: 2 * j + 1, name: `${(N - l) / 2 + 1}${LETTERS[l]}${2 * j}/2`, e: N + 1.5 - so * KAPPA * (2 * ls + MU * (l * (l + 1) - N * (N + 3) / 2)) });
  }
  out.sort((a, b) => a.e - b.e || b.j - a.j); let sum = 0; for (const x of out) { x.from = sum; sum += x.cap; x.to = sum; } return out;
}
/** Numbers at which a gap larger than 0.34 ħω opens above the last filled level. */
export const magic = so => { const L = levels(so); return L.slice(0, -1).filter((x, i) => L[i + 1].e - x.e > .34).map(x => x.to); };

export default class Shells extends Sim {
  static defaults = { N: 20, so: 0 };
  static controls = {
    N: { type: 'range', label: 'Neutrons', min: 1, max: 126, step: 1, fmt: v => String(v) },
    so: { type: 'range', label: 'Spin–orbit effect', min: 0, max: 100, step: 5, fmt: v => `${v}%` },
  };
  init() { this.t = 0; this.see = null; }
  changed() {
    this.L = levels(this.p.so / 100);
    // Where levels coincide, draw them slightly apart. Only the picture shifts, not the energies.
    for (let N = 0; N <= 6; N++) this.L.filter(x => x.N === N).forEach((x, i, a) => { x.d = x.e + (1 - this.p.so / 100) * .07 * (i - (a.length - 1) / 2); });
    this.M = magic(this.p.so / 100);
  }
  step(dt) { this.t += dt; const want = this.focus(); this.see ??= want; this.see += (want - this.see) * (1 - Math.exp(-dt * 6)); }
  cur() { this.L ?? this.changed(); return this.L.find(x => this.p.N <= x.to); }
  focus() { const x = this.cur(), i = this.L.indexOf(x), n = this.L[i + 1]; return this.p.N === x.to && n ? (x.d + n.d) / 2 : x.d; }
  metrics() { const x = this.cur(); return { ...this.p, level: x.name, l: x.l, j: x.j, j2: 2 * x.j, cap: x.cap, full: this.p.N === x.to, isMagic: this.M.includes(this.p.N), magic: this.M }; }
  readout() { const m = this.metrics(); return [['Neutrons', String(m.N)], ['Last level', m.level], ...(m.isMagic ? [['Shell', 'closed']] : [])]; }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, small = h < 380, cur = this.cur(), lo = small ? (this.see ?? this.focus()) - .85 : 1.2, hi = small ? lo + 1.7 : 7.75, end = h - 21, Y = e => lerp(end - 6, top + 4, (e - lo) / (hi - lo)), xa = w * .05, xb = w * .2, xc = w * .34, unit = small ? w * .029 : Math.min(w * .036, 24), H1 = clamp(H / (hi - lo) * .045, 4, 9);
    c.save(); c.beginPath(); c.rect(0, top, w, end - top); c.clip(); let last = Infinity;
    // Gaps that are wide enough to count as shells.
    this.L.slice(0, -1).forEach((x, i) => { if (x.to > 126 || !this.M.includes(x.to)) return; const a = Y(x.d) - H1, b = Y(this.L[i + 1].d) + H1; c.fillStyle = PALE; c.fillRect(xc - 8, b, w - xc + 8, a - b); text(c, String(x.to), w - 16, (a + b) / 2, { size: clamp((a - b) * .8, 15, small ? 22 : 30), weight: 700, align: 'right', fill: INK }); });
    for (let N = 0; N <= 6; N++) { c.fillStyle = INK; c.fillRect(xa, Y(N + 1.5) - 2, xb - xa, 4); }
    c.strokeStyle = INK; c.lineWidth = 1.5; c.globalAlpha = .45; c.beginPath(); for (const x of this.L) { c.moveTo(xb, Y(x.N + 1.5)); c.lineTo(xc, Y(x.d)); } c.stroke(); c.globalAlpha = 1;
    for (const x of [...this.L].reverse()) {
      const y = Y(x.d), full = clamp(this.p.N - x.from, 0, x.cap); if (y < top - 20 || y > h + 20) continue;
      for (let i = 0; i < x.cap; i++) { c.fillStyle = i < full ? INK : 'rgba(255,255,255,.8)'; c.fillRect(xc + i * unit, y - H1 / 2, unit - 2, H1); }
    }
    for (const x of this.L) { const y = Y(x.d), on = x === cur; if (on || (last - y > 15 && Math.abs(y - Y(cur.d)) > 15 && x.from < 126)) { text(c, x.name, xc + 14 * unit + (small ? 5 : 18), y, { size: on ? 16 : 13, weight: on ? 700 : 500, align: 'left' }); last = Math.min(last, y); } }
    const k = this.p.N - cur.from - 1, r = clamp(H * .03, 8, 14); dot(c, xc + (k + .5) * unit - 1, Y(cur.d) - H1 / 2 - r + 1, r, { lx: 1, blink: this.t % 4 > 3.85 });
    c.restore();
    text(c, 'simple bowl', (xa + xb) / 2, h - 10, { size: 13 }); text(c, 'one box per neutron', xc, h - 10, { size: 13, align: 'left' }); text(c, 'shell full at', w - 10, h - 10, { size: 13, align: 'right' });
  }
}
