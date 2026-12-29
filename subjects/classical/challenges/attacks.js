/*
 * One solver per challenge, for tests only. Each uses the controls and readouts a player has,
 * plus theory. None looks at the hidden values.
 */
const run = (sim, s, dt = .033) => { for (let t = 0; t < s; t += dt) sim.step(dt); };
const val = s => parseFloat(String(s).replace('−', '-'));
const root = (f, a, b) => { for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (f(m) > 0 === f(a) > 0) a = m; else b = m; } return (a + b) / 2; };

export default {
  'unseen-star'(sim) {
    const P = []; for (let i = 0; i <= 1000; i++) { sim.set({ t: i * .02 }); P.push(sim.readout()[1][1].split(', ').map(val)); }
    const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); let long = 0; for (let i = 0; i < 1000; i += 2) for (let j = i; j < 1000; j += 2) long = Math.max(long, far(P[i], P[j]));
    // The lap: the shift that brings the whole track back onto itself.
    const S = Array.from({ length: 600 }, (_, k) => { let s = 0; for (let i = 0; i < 400; i++) s += far(P[i], P[i + k]); return s / 400; }); let k = 60; while (!(S[k] < long * .05 && S[k] <= S[k + 1])) k++; const T = k * .02;
    return { M: (long / 2) ** 3 / T ** 2 };
  },
  'fastest-slide'() {
    const q = root(a => (a - Math.sin(a)) / (1 - Math.cos(a)) - 3, .1, 6.2), R = 1 / (1 - Math.cos(q));
    // The tautochrone, by adding up ds/v from a start halfway up a bowl with R = 1.
    const s0 = 2; let t = 0; const n = 200000; for (let i = 0; i < n; i++) { const u = (i + .5) / n * Math.PI / 2, s = s0 * Math.cos(u); t += s0 * Math.sin(u) * (Math.PI / 2 / n) / Math.sqrt(2 * 9.8 * (s0 * s0 - s * s) / 8); }
    return { t: q * Math.sqrt(R / 9.8), dip: 2 * R - 1, taut: t };
  },
  'quiet-partner'(sim) {
    const X = []; for (let i = 0; i < 1200; i++) { sim.set({ t: i * .05 }); X.push(val(sim.readout()[1][1])); }
    // Fit two cosines whose weights add up to 10 degrees.
    const cost = (a, b, q = 1) => { let sx = 0, sy = 0; for (let i = 0; i < 1200; i += q) { const u = Math.cos(a * i * .05), v = Math.cos(b * i * .05); sx += (u - v) ** 2; sy += (u - v) * (X[i] - 10 * v); } const w = sy / sx; let e = 0; for (let i = 0; i < 1200; i += q) e += (X[i] - w * Math.cos(a * i * .05) - (10 - w) * Math.cos(b * i * .05)) ** 2; return [e, a, b, w / 10]; };
    let best = [Infinity]; for (let a = 2.8; a < 4.2; a += .012) for (let b = 2.5; b < a - .1; b += .012) { const c = cost(a, b, 8); if (c[0] < best[0]) best = c; }
    best = cost(best[1], best[2]); for (let d = .01; d > 1e-5; d /= 2) for (let k = 0; k < 3; k++) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = cost(best[1] + i * d, best[2] + j * d); if (c[0] < best[0]) best = c; }
    const [, a, b, w] = best, K11 = w * a * a + (1 - w) * b * b, kap = K11 - 9.8, K22 = a * a + b * b - K11; return { kap, len: 9.8 / (K22 - kap) };
  },
  'turning-ellipse'(sim) {
    const at = i => { sim.set({ t: i * .01 }); return sim.readout().map(r => val(r[1])); }, R = Array.from({ length: 1201 }, (_, i) => at(i)), near = [];
    for (let i = 1; i < 1200; i++) if (R[i][0] < R[i - 1][0] && R[i][0] <= R[i + 1][0]) { const [a, b, c] = [R[i - 1], R[i], R[i + 1]], o = (a[0] - c[0]) / (a[0] - 2 * b[0] + c[0]) / 2, turn = ((c[1] - a[1]) % 360 + 360) % 360; near.push([b[1] + o * turn / 2, b[0] ** 2 * turn / .02 * Math.PI / 180]); }
    let sum = 0; for (let i = 1; i < near.length; i++) sum += ((near[i][0] - near[i - 1][0]) % 360 + 360) % 360; const adv = sum / (near.length - 1), nu = 1 / (1 + adv / 360), h = near.reduce((a, b) => a + b[1], 0) / near.length;
    const rad = 3 * 2 * Math.PI * 1.4766 / (.3871 * 1.496e8 * (1 - .2056 ** 2)); return { adv, beta: h * h * (1 - nu * nu) / 2, gr: rad * 206265 * 36525 / 87.97 };
  },
  'sealed-spring'(sim) {
    const E = () => val(sim.readout()[1][1]); sim.set({ slow: true }); const pts = [[0, Math.log(E())]];
    for (const a of [2, 4, 8, 16, 32, 64]) { sim.set({ a }); while (sim.readout()[0][1] !== `${a.toFixed(2)}×`) sim.step(.033); run(sim, .1); pts.push([Math.log(a), Math.log(E())]); }
    const m = k => pts.reduce((s, p) => s + p[k], 0) / pts.length, x = m(0), y = m(1), slope = pts.reduce((s, p) => s + (p[0] - x) * (p[1] - y), 0) / pts.reduce((s, p) => s + (p[0] - x) ** 2, 0), n = 2 / slope - 2;
    return { n, far: 1000 ** slope, kick: 1 + 3 * slope };
  },
  'last-digit'(sim) {
    sim.set({ drive: false }); const peaks = []; let p = []; for (let i = 0; i <= 600; i++) { sim.set({ t: i / 10 }); p.push([i / 10, Math.abs(val(sim.readout()[1][1]))]); }
    for (let i = 1; i < 600; i++) if (p[i][1] > p[i - 1][1] && p[i][1] >= p[i + 1][1] && p[i][1] > .05) peaks.push(p[i]); const [a, b] = [peaks[1], peaks.at(-1)], gam = 2 * Math.log(a[1] / b[1]) / (b[0] - a[0]);
    sim.set({ drive: true, run: true }); run(sim, 64); const at = t => { sim.set({ t }); return val(sim.readout()[0][1]); };
    const ts = Array.from({ length: 51 }, (_, i) => 10 + i), v = ts.map(at), y = v.reduce((s, q) => s + q, 0) / 51, lam = Math.LN10 * ts.reduce((s, q, i) => s + (q - 35) * (v[i] - y), 0) / ts.reduce((s, q) => s + (q - 35) ** 2, 0);
    return { gam, lam, dim: 1 + lam / (lam + gam) };
  },
};
