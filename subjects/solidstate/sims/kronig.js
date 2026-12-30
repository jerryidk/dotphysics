import { Sim, INK, PALE, clamp, dot, headroom, lerp, text } from '../../../js/core/sim.js';
import { H2M, snap } from './constants.js';

/** Kronig–Penney: barriers of width B every A nm. cos(ka) as a function of energy. */
const A = 1, B = .2, TOP = 4;
export function cosine(E, V) {
  const q = Math.sqrt(Math.max(E, 1e-9) / H2M), d = (E - V) / H2M, p = Math.sqrt(Math.max(Math.abs(d), 1e-12)), w = A - B;
  const c = d > 0 ? Math.cos(p * B) : Math.cosh(p * B), s = (d > 0 ? Math.sin(p * B) : Math.sinh(p * B)) / p;
  return Math.cos(q * w) * c - Math.sin(q * w) / q * s * (q * q + d) / 2;
}
/** Allowed bands [bottom, top] below TOP eV. */
export function bands(V, dE = .002) {
  const out = []; let open = null;
  const edge = (a, b) => { const inside = E => Math.abs(cosine(E, V)) <= 1, s = inside(a); for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (inside(m) === s) a = m; else b = m; } return (a + b) / 2; };
  let was = false; for (let E = 0; E <= TOP + 1e-9; E += dE) { const now = Math.abs(cosine(E, V)) <= 1; if (now && !was) open = E ? edge(E - dE, E) : 0; if (!now && was) { out.push([open, edge(E - dE, E)]); open = null; } was = now; }
  if (open !== null) out.push([open, TOP]); return out;
}

export default class Kronig extends Sim {
  static defaults = { E: .3, V: 1 };
  static controls = {
    E: { type: 'range', label: 'Energy', min: .05, max: 3.9, step: .01, fmt: v => `${v.toFixed(2)} eV` },
    V: { type: 'range', label: 'Height of the barriers', min: 0, max: 3, step: .05, fmt: v => `${v.toFixed(2)} eV` },
  };
  init() { this.t = 0; this.b = bands(this.p.V); }
  changed(c) { if (c.V) { this.b = bands(this.p.V); this.curve = null; } }
  step(dt) { this.t += dt; }
  metrics() { const { E, V } = this.p, f = cosine(E, V), [x, y] = this.b, gap = x && y ? y[0] - x[1] : 0; return { E, V, f, k: Math.abs(f) <= 1 ? Math.acos(f) / Math.PI : null, gap: gap < .003 ? 0 : gap }; }
  readout() { const m = this.metrics(); return [['Energy', `${m.E.toFixed(2)} eV`], ['Wave number k', m.k === null ? 'none' : `${m.k.toFixed(2)} π/a`]]; }
  geo(w, h) { const top = headroom(h), H = h - top; const b = Math.min(H * .9, H - 22); return { top, H, base: top + b, hh: b - H * .03, mid: w * .5 }; }
  drag(px, py, w, h) { const { base, hh } = this.geo(w, h); if (this.enabled?.includes('E')) this.set({ E: snap(clamp((base - py) / hh * TOP, .05, 3.9), .01) }); }
  draw(c, w, h) {
    const { base, hh, mid } = this.geo(w, h), { E, V } = this.p, m = this.metrics(), Y = e => base - hh * e / TOP, l0 = w * .03, l1 = mid - 16, cx = (l0 + l1) / 2, s = (l1 - l0) / 2 / 2.1, F = f => cx + s * clamp(f, -2.1, 2.1), r0 = mid + 16, r1 = w * .97, K = k => lerp(r0, r1, (k + 1) / 2);
    // Forbidden energies in white, across both graphs.
    c.fillStyle = PALE; c.fillRect(F(-1), base - hh, 2 * s, hh); c.fillRect(r0, base - hh, r1 - r0, hh);
    const edges = [0, ...this.b.flat(), TOP]; c.fillStyle = '#fff'; for (let i = 0; i < edges.length; i += 2) if (edges[i + 1] - edges[i] > .003) { c.fillRect(l0, Y(edges[i + 1]), l1 - l0, Y(edges[i]) - Y(edges[i + 1])); c.fillRect(r0, Y(edges[i + 1]), r1 - r0, Y(edges[i]) - Y(edges[i + 1])); }
    this.curve ??= Array.from({ length: 401 }, (_, i) => { const e = Math.max(.002, i / 400 * TOP); return [cosine(e, V), e]; });
    c.fillStyle = INK; for (const f of [-1, 1]) c.fillRect(F(f) - 1, base - hh, 2, hh); c.fillRect(l0, base, l1 - l0, 3); c.fillRect(r0, base, r1 - r0, 3); c.globalAlpha = .3; c.fillRect(K(0) - .5, base - hh, 1, hh); c.globalAlpha = 1;
    c.strokeStyle = INK; c.lineWidth = 5; c.lineJoin = 'round'; c.save(); c.beginPath(); c.rect(l0, base - hh, l1 - l0, hh); c.clip(); c.beginPath(); for (const [f, e] of this.curve) c.lineTo(cx + s * f, Y(e)); c.stroke(); c.restore();
    for (const sign of [-1, 1]) for (const [lo, hi] of this.b) { c.beginPath(); for (let i = 0; i <= 60; i++) { const e = lerp(lo, hi, (1 - Math.cos(Math.PI * i / 60)) / 2); c.lineTo(K(sign * Math.acos(clamp(cosine(e, V), -1, 1)) / Math.PI), Y(e)); } c.stroke(); }
    c.globalAlpha = .5; c.fillRect(l0, Y(E) - 1, r1 - l0, 2); c.globalAlpha = 1;
    const r = clamp(hh * .035, 8, 16); dot(c, F(m.f), Y(E), r, { lx: 1 }); if (m.k !== null) dot(c, K(m.k), Y(E), r, { lx: -1 }); else text(c, 'no wave', K(0), Y(E) - 10, { size: 13 });
    for (const e of [1, 2, 3, 4]) text(c, e === 4 ? '4 eV' : String(e), mid, Y(e) + (e === 4 ? 7 : 1), { size: e === 4 ? 12 : 13 });
    text(c, '−1', F(-1), base + 12, { size: 13 }); text(c, '1', F(1), base + 12, { size: 13 }); text(c, 'cos ka', F(0), base + 12, { size: 13 }); text(c, '−π/a', r0 + 12, base + 12, { size: 13 }); text(c, 'k', K(0), base + 12, { size: 13 }); text(c, 'π/a', r1 - 10, base + 12, { size: 13 });
  }
}
