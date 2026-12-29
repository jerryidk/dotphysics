/*
 * One solver per challenge, for tests only. Each gets the instrument and may use only what a
 * player can see or do. If a solver can't reach the flags, neither can a player.
 */
const run = (sim, s, dt = .033) => { for (let t = 0; t < s; t += dt) sim.step(dt); };
const peak = (f, lo, hi, n = 4000) => { let b = lo, m = -Infinity; for (let i = 0; i <= n; i++) { const x = lo + (hi - lo) * i / n, y = f(x); if (y > m) { m = y; b = x; } } return b; };

export default {
  'no-label'(sim) {
    sim.set({ gap: 60, run: true }); run(sim, 8);
    const xs = sim.hits.map(h => h[0]), d = peak(k => Math.hypot(xs.reduce((a, x) => a + Math.cos(x * k), 0), xs.reduce((a, x) => a + Math.sin(x * k), 0)), 2 * Math.PI / 12, 2 * Math.PI / 6.5, 1200);
    return { lam: 2 * Math.PI / d * 60 };
  },
  'gentle-turn'() {
    let N = 1; for (;; N++) { let p = 1; for (let i = 0; i < N; i++) p *= Math.cos(Math.PI / 2 / N) ** 2; if (p >= .95) break; }
    return { n: N, c: 1e5 * (1 - Math.cos(Math.PI / 2e5) ** 2e5) };
  },
  'secret-state'(sim) {
    const S = [0, 1, 2].map(b => { sim.set({ basis: b, run: true }); run(sim, 12); const [p, q] = sim.n[b]; return (p - q) / (p + q); });
    return { delta: Math.atan2(S[2], S[1]) * 180 / Math.PI, purity: (1 + S[0] ** 2 + S[1] ** 2 + S[2] ** 2) / 2 };
  },
  untouched(sim) {
    const share = R => { sim.set({ R, live: true, run: true }); run(sim, 300); return sim.n.dark / (sim.n.dark + sim.n.boom); };
    let p = 1; for (let i = 0; i < 10; i++) p *= Math.cos(Math.PI / 20) ** 2;
    const half = share(.5); let best = 0; for (let R = .5; R > 1e-9; R /= 2) best = Math.max(best, R * (1 - R) / (R + R * (1 - R)));
    return { half: Math.abs(half - 1 / 3) < .01 ? 1 / 3 : half, best, zeno: p };
  },
  'missing-line'(sim) {
    const read = E => { sim.set({ E }); return +sim.readout()[1][1].replace(/×10⁻(.+)/, (_, d) => `e-${[...d].map(x => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(x)).join('')}`); };
    const lines = []; for (let i = 2; i < 1999; i++) { const a = [i - 1, i, i + 1].map(k => read(k / 100)); if (a[1] > a[0] && a[1] >= a[2] && a[1] > 1e-3) lines.push([i / 100, a[1]]); }
    const [[e1, h1], [e2, h2]] = lines, E1 = e1 / 3;
    return { L: Math.sqrt(.376 / E1), n: Math.round(Math.sqrt(e2 / E1 + 1)), ratio: h2 / h1 };
  },
  'two-wells'(sim) {
    sim.set({ sweep: true }); run(sim, 25);
    const pts = sim.data.map(([k, n], i) => [i * .05, k / n]); let best = [Infinity];
    for (let W = 2; W < 6; W += .01) for (let A = .2; A < .95; A += .01) { const e = pts.reduce((s, [t, p]) => s + (p - A * Math.sin(Math.PI * W * t / 4.136) ** 2) ** 2, 0); if (e < best[0]) best = [e, W, A]; }
    return { delta: best[1] * Math.sqrt(best[2]), eps: best[1] * Math.sqrt(1 - best[2]) };
  },
  'bad-link'(sim) {
    const E = (a, b) => { sim.set({ a, b, run: true }); run(sim, 6); return sim.E; }, c = E(0, 0), s = E(45, 0); // cos(2θ)·v and sin(2θ)·v
    const v = Math.hypot(c, s); let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if ((1 - 3 * m) / 4 < 0) hi = m; else lo = m; }
    return { theta: Math.atan2(s, c) * 90 / Math.PI, S: 2 * Math.SQRT2 * v, sep: hi };
  },
  'no-formula'(sim) {
    let m = Infinity; for (let b = .3; b < 2; b += .0005) m = Math.min(m, b / 2 + 3 / (16 * b * b));
    let lo = .3, hi = 1.2; while (hi - lo > .0006) { const E = Math.round((lo + hi) * 1000) / 2000; sim.set({ E }); if (sim.readout()[1][1] === 'up') lo = E; else hi = E; }
    return { var: m, E0: (lo + hi) / 2, scale: 1000 ** (1 / 3) };
  },
};
