/*
 * One solver per challenge, for tests only. Each gets the instrument and may use only what a
 * player can see or do. If a solver can't reach the flags, neither can a player.
 */
const R = 8.314, k = 1.381e-23;
const run = (sim, s, dt = .016) => { for (let t = 0; t < s; t += dt) sim.step(dt); };
/** The number shown in place i of the readout. */
const see = (sim, i) => parseFloat(sim.readout()[i][1].replace(/,/g, '').replace('−', '-'));
const fit = pts => { const n = pts.length, mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n, b = pts.reduce((a, [x, y]) => a + (x - mx) * (y - my), 0) / pts.reduce((a, [x]) => a + (x - mx) ** 2, 0); return { b, a: my - b * mx, err: pts.reduce((s, [x, y]) => s + (y - my - b * (x - mx)) ** 2, 0) }; };

export default {
  'pressure-cooker'(sim) {
    const [a, b] = [10, 50].map(T => { sim.set({ T }); return [1 / (T + 273.15), Math.log(see(sim, 1))]; }), s = (b[1] - a[1]) / (b[0] - a[0]);
    return { L: -s * R / 1000, boil: 1 / (b[0] + (Math.log(101.3) - b[1]) / s) - 273.15 };
  },
  'warm-hiss'(sim) {
    const [a, b] = [1, 20].map(r => { sim.set({ R: r, B: 50 }); run(sim, 20); return (see(sim, 0) * 1e-6) ** 2 / 50e3; }), s = (b - a) / 19e3;
    return { T: s / (4 * k), en: Math.sqrt(a - s * 1e3) * 1e9 };
  },
  'hidden-gap'(sim) {
    sim.set({ sweep: true }); run(sim, 60); sim.set({ sweep: false });
    const C = []; for (let i = 0; i <= 197; i++) { const T = Math.round((.3 + i * .1) * 10) / 10; sim.set({ T }); C.push([T, see(sim, 1)]); }
    // Parabola through the points around the top, against ln T.
    const m = C.reduce((a, p) => (p[1] > a[1] ? p : a)), near = C.filter(([T]) => Math.abs(Math.log(T / m[0])) < .3).map(([T, c]) => [Math.log(T / m[0]), c]);
    let best = [Infinity]; for (let u = -.12; u < .12; u += .002) { const f = fit(near.map(([x, y]) => [(x - u) ** 2, y])); if (f.err < best[0]) best = [f.err, u, f.a]; }
    const x = 2 * Math.sqrt(1 + best[2] / R), g = Math.round((x - 2) / (x + 2) * Math.exp(x));
    let q = 2; for (let i = 0; i < 200; i++) q = 2 * (1 + g * Math.exp(-q)) / (1 - g * Math.exp(-q)) * .5 + q * .5; // the peak condition for the rounded g
    return { D: q * m[0] * Math.exp(best[1]), g, S: R * Math.log(1 + g) };
  },
  'demons-eye'(sim) {
    sim.set({ x: .85 }); run(sim, 30); const w = see(sim, 0), eps = (Math.log(1.7) - w) / (Math.log(1.7) - Math.log(.3));
    let m = -1; for (let x = .5; x < .999; x += .001) m = Math.max(m, (1 - eps) * Math.log(2 * x) + eps * Math.log(2 - 2 * x));
    return { eps, W: m, erase: k * 300 * Math.LN2 * 1e21 };
  },
  'edge-of-order'(sim) {
    const m = (T, H, s = 5) => { sim.set({ T: Math.round(T * 10) / 10, H }); run(sim, s); return see(sim, 0); };
    let lo = 340, hi = 440; while (hi - lo > .15) { const T = Math.round((lo + hi) * 5) / 10; if (m(T, 0, 2) > .02) lo = T; else hi = T; if (T === lo && hi - lo < .15) break; }
    const pts = [.2, .6, 1.5, 4, 8, 16, 30, 45].map(d => [Math.round((lo - d) * 10) / 10, 0]).map(([T]) => [T, m(T, 0, 8)]);
    let best = [Infinity]; for (let Tc = lo - .05; Tc < lo + .6; Tc += .01) { const f = fit(pts.map(([T, v]) => [Math.log(1 - T / Tc), Math.log(v)])); if (f.err < best[0]) best = [f.err, Tc, f.b]; }
    const [, Tc, beta] = best, f = fit([.1, .2, .5, 1, 2].map(H => [Math.log(H), Math.log(m(Tc, H))]));
    return { Tc, beta, gamma: beta * (1 / f.b - 1) };
  },
  'coldest-cloud'(sim) {
    const look = (knife, t) => { sim.set({ knife, t }); run(sim, 15); return [0, 1, 2].map(i => see(sim, i)); };
    const [s1, , N] = look(0, 1), [s2] = look(0, 30), q = (s2 / s1) ** 2, w = Math.sqrt((q - 1) / (30e-3 ** 2 - q * 1e-6));
    const T = s => (s * 1e-6) ** 2 / 95.68 / (1 / w ** 2 + 30e-3 ** 2), Tc = 7.638e-12 * w * (N / 1.202) ** (1 / 3);
    const pts = [40, 48, 56, 64, 72, 80].map(n => look(n, 30)).filter(([, c]) => c > 10 && c < 93).map(([s, c]) => [Math.log(T(s)), Math.log(1 - c / 100)]);
    return { f: w / 2 / Math.PI, Tc: Tc * 1e9, a: fit(pts).b };
  },
};
