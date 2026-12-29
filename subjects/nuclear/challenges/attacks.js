/*
 * One solver per challenge, for tests only. Each gets the instrument and may use only what a
 * player can see or do. If a solver can't reach the flags, neither can a player.
 */
const run = (sim, s, dt = .033) => { for (let t = 0; t < s; t += dt) sim.step(dt); };
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** The number shown in the second readout. */
const shown = (sim, i = 1) => { const s = sim.readout()[i][1], m = s.match(/×10(⁻?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/); return parseFloat(s) * (m ? 10 ** ((m[1] ? -1 : 1) * [...m[2]].reduce((a, d) => a * 10 + SUP.indexOf(d), 0)) : 1); };
/** Least-squares line [intercept, slope] through points [x, y, weight]. */
const line = pts => { let w = 0, x = 0, y = 0, xx = 0, xy = 0; for (const [a, b, k = 1] of pts) { w += k; x += k * a; y += k * b; xx += k * a * a; xy += k * a * b; } const m = (w * xy - x * y) / (w * xx - x * x); return [(y - m * x) / w, m]; };
/** Sweep for some seconds, then read the display at each setting. */
const scan = (sim, key, xs, s) => { sim.set({ run: true }); run(sim, s); sim.set({ run: false }); return xs.map(x => { sim.set({ [key]: x }); return [x, shown(sim)]; }); };
const grid = (a, b, d) => Array.from({ length: Math.round((b - a) / d) + 1 }, (_, i) => +(a + i * d).toFixed(4));

export default {
  'old-rock'(sim) {
    const pts = [1, 2, 3, 4, 5].map(g => { sim.set({ grain: g, run: true }); run(sim, 8); return [shown(sim, 0), shown(sim)]; }), [y0, m] = line(pts);
    return { age: Math.log(1 + m) / 1.397e-11 / 1e9, first: y0 };
  },
  'two-clocks'(sim) {
    const xs = grid(0, 1200, 5); sim.set({ lead: true }); const room = scan(sim, 'x', xs, 25).reduce((a, p) => a + p[1], 0) / xs.length;
    sim.set({ lead: false }); const net = scan(sim, 'x', xs, 60).map(([t, r]) => [t, r - room]);
    const [q, m] = line(net.filter(p => p[0] >= 200 && p[0] <= 700 && p[1] > 0).map(([t, r]) => [t, Math.log(r), r * r / (r + room)]));
    const early = net.filter(p => p[0] <= 60).map(([t, r]) => [t, r - Math.exp(q + m * t)]).filter(p => p[1] > 20), [q1, m1] = line(early.map(([t, r]) => [t, Math.log(r), r * r / (r + 500)]));
    const T1 = -Math.LN2 / m1, T2 = -Math.LN2 / m; return { slow: T2, fast: T1, mix: Math.exp(q1 - q) * T1 / T2 };
  },
  'too-close'(sim) {
    sim.set({ th: 90 }); const pts = scan(sim, 'E', grid(8, 45, .5), 40), s2 = .5, Zs = pts.slice(0, 5).map(([E, v]) => 2 * E / 1.44 * s2 * Math.sqrt(v / 10)), Z = Math.round(Zs.reduce((a, b) => a + b) / Zs.length);
    const ratio = pts.map(([E, v]) => [E, v / (10 * (Z * 1.44 / 2 / E / s2) ** 2)]); let i = ratio.findIndex((p, k) => k > 2 && p[1] < .5 && ratio[k + 1][1] < .5); const [a, b] = [ratio[i - 1], ratio[i]], E = a[0] + (b[0] - a[0]) * (a[1] - .5) / (a[1] - b[1]);
    const R = Z * 1.44 / E * (1 + Math.SQRT2); return { Z, R, A: (R / 1.45 - Math.cbrt(4)) ** 3 };
  },
  'one-bounce'(sim) {
    sim.set({ run: true }); run(sim, 40); sim.set({ run: false }); const n = grid(5, 1095, 10).map(m => { sim.set({ m }); return shown(sim); }), flat = n.slice(88, 95).reduce((a, b) => a + b) / 7;
    const i = n.findIndex(v => v > flat / 2), edge = (10 * i + 5 - 10 * (n[i] - flat / 2) / (n[i] - n[i - 1])) / 1000, r = Math.sqrt(edge), A = (1 + r) / (1 - r), k = ((Math.round(A) - 1) / (Math.round(A) + 1)) ** 2;
    return { A, n: Math.log(2e6) / (1 + k * Math.log(k) / (1 - k)) };
  },
  'sharp-dip'(sim) {
    // E/σ' = [(E - E0)² + Γ²/4] / C is a parabola in E, with σ' = -ln T.
    const pts = scan(sim, 'E', grid(3.5, 6.5, .01), 120).map(([E, p]) => [E, p / 100]).filter(p => p[1] > .06 && p[1] < .9).map(([E, T]) => { const y = -Math.log(T), z = 1 / (y * E); return [E, z, (y / z) ** 2 * T / (1 - T)]; });
    const c = pts.reduce((a, p) => a + p[0], 0) / pts.length, M = Array.from({ length: 3 }, () => [0, 0, 0, 0]); for (const [E, z, w] of pts) { const v = [1, E - c, (E - c) ** 2]; for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) M[i][j] += w * v[i] * v[j]; M[i][3] += w * v[i] * z; } }
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== j) { const f = M[j][i] / M[i][i]; for (let k = 0; k < 4; k++) M[j][k] -= f * M[i][k]; }
    const [q0, q1, q2] = [0, 1, 2].map(i => M[i][3] / M[i][i]), G = 2 * Math.sqrt(q0 / q2 - (q1 / q2 / 2) ** 2), C = 1 / q2; // C = n·6.51e5·g·Γn·Γ
    return { tau: 6.58e-16 / G * 1e15, gn: C / (1.5e-4 * 6.51e5 * .75 * G) * 1000 };
  },
  'star-lab'(sim) {
    const pts = scan(sim, 'E', grid(200, 900, 10), 90), unit = Math.PI / 137.04 * Math.sqrt(2 * 870e3), Z = Math.round(-line(pts.map(([E, s]) => [1 / Math.sqrt(E), Math.log(s * E)]))[1] / unit), b = unit * Z;
    const [S] = line(pts.map(([E, s]) => [E, s * E * Math.exp(b / Math.sqrt(E))])), kT = 8.617e-8 * 30e6, E0 = (b * kT / 2) ** (2 / 3); return { Z, S, E0, n: (3 * E0 / kT - 2) / 3 };
  },
};
