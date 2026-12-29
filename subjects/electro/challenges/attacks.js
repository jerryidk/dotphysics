/*
 * One solver per challenge, for tests only. Each uses the theory and what a player can see.
 */
const run = (sim, s, dt = .033) => { for (let t = 0; t < s; t += dt) sim.step(dt); };
const nums = s => (s.replace(/−/g, '-').match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

export default {
  'fall-off'(sim) {
    const V = r => { sim.set({ r }); return nums(sim.readout()[1][1])[0]; }, a = V(.1), b = V(.2), c = V(.4), n = Math.round(Math.log2((a - b) / (b - c))), A = (a - b) / (1 - 2 ** -n);
    return { l: n - 1, far: A * 10 ** -n * 1e3 };
  },
  'over-the-plate'(sim) {
    const E = x => { sim.set({ x: Math.round(x * 10) / 10 }); return nums(sim.readout()[1][1])[0]; };
    let top = 0, at = 0; for (let x = -20; x <= 20; x += .1) { const e = Math.abs(E(x)); if (e > top) { top = e; at = x; } }
    // Width at half height, interpolated on both sides.
    const edge = s => { for (let x = at; ; x += s * .1) { const p = Math.abs(E(x)), q = Math.abs(E(x + s * .1)); if (q < top / 2) return x + s * .1 * (p - top / 2) / (p - q); } };
    const d = (edge(1) - edge(-1)) / 2 / Math.sqrt(2 ** (2 / 3) - 1), q = -Math.sign(E(at)) * top * 1e3 * (d / 100) ** 2 / 2 / 8.988e9;
    return { d, q: q * 1e9, F: 8.988e9 * q * q / (2 * d / 100) ** 2 * 1e6 };
  },
  skin(sim) {
    const L = d => { sim.set({ d, f: 1 }); return nums(sim.readout()[0][1])[0]; }; let d2 = 600; while (L(d2) === undefined) d2 -= 5;
    const d1 = d2 - 200, delta = 8.686 * (d2 - d1) * 1e-6 / (L(d1) - L(d2)), sigma = 2 / (1.2566e-6 * 2 * Math.PI * 1e6 * delta ** 2);
    return { sigma: sigma / 1e6, foil: Math.log(100) * delta / 10 * 1e6 }; // 100 times the frequency, a tenth of the depth
  },
  waveguide(sim) {
    const T = f => { sim.set({ f }); return nums(sim.readout()[1][1]); }, c = .29979;
    let f1 = 2; while (!T(f1).length) f1 += .05; f1 += .3; const f2 = 9, y1 = T(f1)[0] ** -2, y2 = T(f2)[0] ** -2;
    const k = (y2 - y1) / (f1 ** -2 - f2 ** -2), y0 = y2 + k / f2 ** 2, eps = c * c / y0, fa = Math.sqrt(k / y0), t2 = T(f2)[1], fb = f2 * Math.sqrt(1 - 1 / (t2 * t2 * y0));
    const side = f => c / (2 * Math.sqrt(eps) * f) * 1e3; return { eps, a: side(fa), b: side(fb) };
  },
  spiral(sim) {
    const gamma = I => { sim.set({ I }); for (let i = 0; i < 8; i++) { sim.act('kick'); do sim.step(.033); while (sim.busy); }
      const pts = []; for (let at = 0; at <= 1; at += .05) { sim.set({ at: Math.round(at * 100) / 100 }); const v = nums(sim.readout()[0][1])[0]; if (v > .15) pts.push([at, Math.log(v), v * v]); }
      const W = pts.reduce((s, p) => s + p[2], 0), x = pts.reduce((s, p) => s + p[0] * p[2], 0) / W, y = pts.reduce((s, p) => s + p[1] * p[2], 0) / W; return -2 * pts.reduce((s, p) => s + p[2] * (p[0] - x) * (p[1] - y), 0) / pts.reduce((s, p) => s + p[2] * (p[0] - x) ** 2, 0); };
    const hi = gamma(55), lo = gamma(10), s = (hi - lo) / (55 ** 2 - 10 ** 2), kappa = Math.sqrt(s / (2 * 6.266e-24)) / 1.7588e11, w = 1.7588e11 * 5;
    return { kappa: kappa * 1e3, gas: lo - s * 100, proton: 1836.15 ** 3 / (2 * 6.266e-24 * w * w) / (365.25 * 86400) };
  },
  'parallel-frame'(sim) {
    const f = [0, 1, 2, 3, 4, 5].map(dir => { sim.set({ dir, beta: .8, run: true }); run(sim, 8); return nums(sim.readout()[0][1]); });
    const E = [0, 1, 2].map(i => f.reduce((s, v) => s + v[i], 0) / 6), h = [0, 1, 2].map(k => f[2 * k].map((v, i) => (v - f[2 * k + 1][i]) / 1.6));
    // x × B = (0, −Bz, By), y × B = (Bz, 0, −Bx), z × B = (−By, Bx, 0)
    const B = [(h[2][1] - h[1][2]) / 2, (h[0][2] - h[2][0]) / 2, (h[1][0] - h[0][1]) / 2], sq = a => a.reduce((s, v) => s + v * v, 0), dot = E.reduce((s, v, i) => s + v * B[i], 0);
    const S = Math.sqrt(sq(E) * sq(B) - dot * dot), U = sq(E) + sq(B); let lo = 0, hi = 1; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (m / (1 + m * m) < S / U) lo = m; else hi = m; }
    const g2 = 1 / (1 - lo * lo), Eq = g2 * (sq(E) + lo * lo * sq(B) - 2 * lo * S); return { dot, beta: lo, E: Math.sqrt(Eq) };
  },
};
