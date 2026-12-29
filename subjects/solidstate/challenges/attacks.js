/*
 * One solver per challenge, for tests only. Each uses the controls and the readout, as a player would,
 * and the theory from the lessons.
 */
const num = (sim, i) => parseFloat(sim.readout()[i][1].replace(/−/g, '-').replace('+', ''));
const look = (sim, s, i = 1) => { sim.set(s); return num(sim, i); };
const solve = (f, lo, hi) => { const s = Math.sign(f(lo)); for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (Math.sign(f(m)) === s) lo = m; else hi = m; } return (lo + hi) / 2; };
/** Peaks of a scan: [place, height], the place as the centre of weight above `cut` of its height. */
function peaks(xs, ys, floor, gap, cut = .5) {
  const out = []; for (let i = 1; i < xs.length - 1; i++) { if (ys[i] < floor) continue; let top = true; for (let j = i - 1; j >= 0 && xs[i] - xs[j] < gap; j--) if (ys[j] > ys[i]) top = false; for (let j = i + 1; j < xs.length && xs[j] - xs[i] < gap; j++) if (ys[j] >= ys[i]) top = false; if (!top) continue;
    let a = 0, b = 0; for (let j = i; j >= 0 && ys[j] > ys[i] * cut; j--) { a += xs[j] * ys[j]; b += ys[j]; } for (let j = i + 1; j < xs.length && ys[j] > ys[i] * cut; j++) { a += xs[j] * ys[j]; b += ys[j]; } out.push([a / b, ys[i]]); }
  return out;
}
const range = (a, b, d) => Array.from({ length: Math.round((b - a) / d) + 1 }, (_, i) => +(a + i * d).toFixed(6));

export default {
  'which-sign'(sim) {
    let s = 0; for (const B of [1.3, 1.4, 1.5]) s += (look(sim, { B }) - look(sim, { B: -B })) / 2 / B / 3; // mV per tesla
    return { sign: Math.sign(s), n: .01 / (Math.abs(s) / 1000 * 1.602e-19 * 5e-4) / 1e21 };
  },
  powder(sim) {
    const xs = range(10, 150, .1), ys = xs.map(tt => look(sim, { tt })), q = peaks(xs, ys, 70, .8).map(([tt]) => Math.sin(tt * Math.PI / 360) ** 2);
    const lists = { 1: [1, 2, 3, 4, 5, 6, 8], 2: [2, 4, 6, 8, 10, 12, 14], 4: [3, 4, 8, 11, 12, 16, 19], 8: [3, 8, 11, 16, 19, 24, 27] }; let best = [Infinity];
    for (const atoms in lists) { const L = lists[atoms], k = q.slice(0, 7).reduce((s, v, i) => s + v / L[i], 0) / 7, e = q.slice(0, 7).reduce((s, v, i) => s + (v / k / L[i] - 1) ** 2, 0); if (e < best[0]) best = [e, +atoms, Math.sqrt(.1541 ** 2 / 4 / k)]; }
    return { atoms: best[1], a: best[2] };
  },
  'hidden-gap'(sim) {
    const hot = [660, 720, 780, 840, 900].map(T => [1 / T, Math.log(look(sim, { T }))]), x = hot.reduce((a, p) => a + p[0], 0) / 5, y = hot.reduce((a, p) => a + p[1], 0) / 5;
    const slope = hot.reduce((a, p) => a + (p[0] - x) * (p[1] - y), 0) / hot.reduce((a, p) => a + (p[0] - x) ** 2, 0);
    return { gap: -slope * 2 * 8.617e-5, Nd: look(sim, { T: 150 }) / (1.602e-19 * 1400 * 2 ** 1.5) / 1e14 };
  },
  'two-masses'(sim) {
    const xs = range(0, 60, .2); let r = 0, C = 0; const qs = [.6, .65, .7];
    for (const q of qs) {
      sim.set({ q, run: true }); for (let t = 0; t < 60; t += .033) sim.step(.033); sim.set({ run: false });
      const ys = xs.map(E => look(sim, { E })), [a, b] = peaks(xs, ys, 60, 2.5).sort((u, v) => v[1] - u[1]).slice(0, 2).map(p => (p[0] * 1.5193e12) ** 2), S = a + b, y = a * b / S ** 2 / Math.sin(Math.PI * q / 2) ** 2;
      const k = solve(z => z / (1 + z) ** 2 - y, 1, 20); r += k / 3; C += S * 24 * 1.6605e-27 / 2 / (1 + 1 / k) / 3;
    }
    return { ratio: r, C };
  },
  cone(sim) {
    const xs = range(-300, 300, 1), scan = B => { sim.set({ B }); return peaks(xs, xs.map(E => look(sim, { E })), .5, 12, .8).map(p => p[0]); }, all = [7, 9.5, 12].map(scan);
    const D = all[2].reduce((b, e) => { const off = Math.max(...all.slice(0, 2).map(l => Math.min(...l.map(x => Math.abs(x - e))))); return off < b[1] ? [e, off] : b; }, [0, Infinity])[0];
    const step = Math.min(...all[2].filter(e => Math.abs(e - D) > 20).map(e => Math.abs(e - D))) / 1000, hv = step / Math.sqrt(3.0385e15 * 12) * 1e9; // eV nm
    return { D, v: hv / .6582, n: (D / 1000 / hv) ** 2 / Math.PI * 100 };
  },
  'fermi-shape'(sim) {
    const xs = range(5, 14, .01), rate = (tilt) => { sim.set({ T: 2, tilt }); const ys = xs.map(B => look(sim, { B })); const power = f => { let a = 0, b = 0; xs.forEach((B, i) => { const w = ys[i] * Math.exp(14 / B) / B / B; a += w * Math.cos(2 * Math.PI * f / B); b += w * Math.sin(2 * Math.PI * f / B); }); return Math.hypot(a, b); }; let F = 0, m = 0; for (let f = 50; f < 420; f += .1) { const p = power(f); if (p > m) { m = p; F = f; } } return F; };
    const F0 = rate(0), F1 = rate(55), kp = Math.sqrt(F0 / 104.76 / Math.PI), a = 55 * Math.PI / 180, ratio = 1 / Math.sqrt(((F0 / F1) ** 2 - Math.cos(a) ** 2) / Math.sin(a) ** 2);
    sim.set({ T: 4, tilt: 0 }); let B = 12, top = -Infinity; for (const x of range(12, 14, .01)) { const v = look(sim, { B: x }); if (v > top) { top = v; B = x; } }
    const y = look(sim, { T: 14, B }) / look(sim, { T: 4, B }), X = (m, T) => 14.69 * m * T / B, R = x => x / Math.sinh(x);
    return { kp, n: kp ** 3 * ratio / (3 * Math.PI ** 2) * 100, m: solve(m => R(X(m, 14)) / R(X(m, 4)) - y, .01, 1) };
  },
};
