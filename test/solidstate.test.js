import './seed.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { covered, filled, height } from '../subjects/solidstate/sims/stack.js';
import { area, points } from '../subjects/solidstate/sims/cell.js';
import { reflected } from '../subjects/solidstate/sims/bragg.js';
import { real, reciprocal, structure } from '../subjects/solidstate/sims/recip.js';
import { Row, group, measure, omega } from '../subjects/solidstate/sims/chain.js';
import { motion, pair, single } from '../subjects/solidstate/sims/branches.js';
import { fermi, kf, level, speed, stirred } from '../subjects/solidstate/sims/sea.js';
import { density, fermiEnergy, heat, potential, totals } from '../subjects/solidstate/sims/dos.js';
import { H2M, KB_EV } from '../subjects/solidstate/sims/constants.js';
import { scatter } from '../subjects/solidstate/sims/walls.js';
import { bands, cosine } from '../subjects/solidstate/sims/kronig.js';
import { carriers, conduct, gap, ni } from '../subjects/solidstate/sims/silicon.js';
import { electrons, holes } from '../subjects/solidstate/sims/carriers.js';
import { drift, hallVoltage } from '../subjects/solidstate/sims/hall.js';
import { filling, resist } from '../subjects/solidstate/sims/plateaus.js';
import { rings } from '../subjects/solidstate/sims/powder.js';
import { sigma } from '../subjects/solidstate/sims/oven.js';
import { modes } from '../subjects/solidstate/sims/neutron.js';
import { level as landau, signal as states } from '../subjects/solidstate/sims/tip.js';
import { frequency, signal, slice, thermal } from '../subjects/solidstate/sims/oscillate.js';

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} is not near ${b}`);
const rel = (a, b, e) => near(a / b, 1, e);

test('solidstate: square and triangular layers stack to the same density', () => {
  const best = Math.PI / Math.sqrt(18);
  near(filled(90, .5, .5), best); near(filled(60, 1 / 3, 1 / 3), best); near(filled(90, 0, 0), Math.PI / 6);
  near(covered(60), .9069, 1e-4); near(covered(90), .7854, 1e-4);
  near(height(90, .5, .5), Math.SQRT1_2); near(height(60, 1 / 3, 1 / 3), Math.sqrt(2 / 3));
  // No other choice beats it.
  for (let a = 60; a <= 90; a += 3) for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) assert.ok(filled(a, i / 20, j / 20) <= best + 1e-9);
});
test('solidstate: the area of a cell counts its points', () => {
  // Count points inside a big disc of N cells instead of trusting the determinant.
  for (const v of [[1, 0, 0, 1], [2, 0, 0, 1], [1, 0, 2, 1], [2, 1, -1, 2], [3, 1, 1, 2]]) near(area(...v) / (Math.sqrt(3) / 2), points(...v));
  let n = 0; const [p, q, r, s] = [2, 1, -1, 2];
  for (let a = -9; a <= 9; a++) for (let b = -9; b <= 9; b++) { const D = p * s - q * r, u = (a * s - b * r) / D, v = (b * p - a * q) / D; if (u >= -1e-9 && u < 1 - 1e-9 && v >= -1e-9 && v < 1 - 1e-9) n++; }
  assert.equal(n, points(p, q, r, s));
});
test('solidstate: layers reflect at the Bragg angles only', () => {
  // Add the 24 waves one by one and compare; then look for the peaks.
  const slow = (th, l, d) => { let re = 0, im = 0; for (let n = 0; n < 24; n++) { const f = 2 * Math.PI * n * 2 * d * Math.sin(th * Math.PI / 180) / l; re += Math.cos(f); im += Math.sin(f); } return (re * re + im * im) / 576; };
  const peaks = [];
  for (let th = 5; th <= 85; th += .1) { near(reflected(th, .15, .2), slow(th, .15, .2), 1e-9); if (reflected(th, .15, .2) > .97) peaks.push(th); }
  for (const p of peaks) assert.ok([1, 2].some(n => Math.abs(p - Math.asin(n * .15 / .4) * 180 / Math.PI) < .15), `${p}`);
  assert.ok(peaks.some(p => p < 30) && peaks.some(p => p > 40));
  for (let th = 5; th <= 85; th += .1) assert.ok(reflected(th, .5, .2) < .3);
});
test('solidstate: the reciprocal lattice obeys its definition and centring removes odd spots', () => {
  const A = real(.37, 71), B = reciprocal(A), dot = (u, v) => u[0] * v[0] + u[1] * v[1];
  A.forEach((a, i) => B.forEach((b, j) => near(dot(a, b), i === j ? 2 * Math.PI : 0, 1e-9)));
  near(structure(1, 0, 1), 0, 1e-9); near(structure(1, 1, 1), 2); near(structure(2, 1, .4), .6);
});
test('solidstate: ripples on the chain move at the group velocity', () => {
  // Newton's law on 190 atoms against the slope of the dispersion curve.
  for (const lam of [16, 8, 4, 3, 2.5, 2]) near(measure(lam), group(2 * Math.PI / lam), .02);
  for (const k of [.3, 1.2, 2.5]) near((omega(k + 1e-5) - omega(k - 1e-5)) / 2e-5, group(k), 1e-6);
  const r = new Row(5), e = r.total(); while (r.t < 40) r.step(); rel(r.total(), e, 2e-3);
});
test('solidstate: the two-mass chain solves its equations of motion', () => {
  for (const q of [.1, .5, .9, 1, 1.4]) for (const R of [1.5, 3]) for (const up of [false, true]) {
    const w2 = pair(q, R)[+up] ** 2, [A, B] = motion(q, R, up), c = Math.cos(Math.PI * q / 2);
    near(R * w2 * A, 2 * A - 2 * B * c, 1e-9); near(w2 * B, 2 * B - 2 * A * c, 1e-9);
  }
  near(pair(1, 4)[0], Math.sqrt(2 / 4)); near(pair(1, 4)[1], Math.sqrt(2)); near(single(1), 2);
  // Equal masses give the simple chain, folded once.
  near(pair(.6, 1)[0], single(.3), 1e-9); near(pair(.6, 1)[1], single(.7), 1e-9);
});
test('solidstate: the flat electron sea has the right size and surface', () => {
  // Count states on the grid inside the circle: two electrons each.
  let n = 0; const r = kf(4000) / (2 * Math.PI / 4); for (let i = -60; i <= 60; i++) for (let j = -60; j <= 60; j++) if (i * i + j * j < r * r) n += 2;
  rel(n, 4000, .02); rel(speed(kf(470)), 1.57e6, .01);
  // Fermi-Dirac by brute force: 2D has a constant density of states.
  const T = 9000, t = KB_EV * T, E = fermi(470), mu = level(470, t); let all = 0, up = 0;
  for (let e = .0005; e < E + 40 * t; e += .001) { const f = 1 / (Math.exp((e - mu) / t) + 1); all += f * .001; if (e > E) up += f * .001; }
  rel(all, E, 1e-3); rel(up / E, stirred(470, T), 2e-3);
});
test('solidstate: copper and the heat capacity of its electrons', () => {
  near(fermiEnergy(84.7), 7.03, .02); rel(totals(7, 0, 4000)[0], (7 / H2M) ** 1.5 / (3 * Math.PI ** 2), 2e-3);
  rel(density(5), 1.5 * (5 / H2M) ** 1.5 / (3 * Math.PI ** 2) / 5, 1e-9);
  // Differentiate the exact energy and compare with the Sommerfeld formula.
  const U = T => totals(potential(85, KB_EV * T), KB_EV * T, 6000)[1], C = (U(3100) - U(2900)) / 200 / (1.5 * KB_EV * 85);
  rel(C, heat(85, 3000), .02);
});
test('solidstate: an electron meets walls as quantum mechanics says', () => {
  for (const E of [.2, .6, .95]) { const k = Math.sqrt((1 - E) / H2M); rel(scatter(E, 1).T, 1 / (1 + Math.sinh(k * .2) ** 2 / (4 * E * (1 - E))), 1e-9); }
  for (const E of [1.3, 2.4]) { const k = Math.sqrt((E - 1) / H2M); rel(scatter(E, 1).T, 1 / (1 + Math.sin(k * .2) ** 2 / (4 * E * (E - 1))), 1e-9); }
  // N walls from one: 1/T_N - 1 = (1/T_1 - 1) (sin N ka / sin ka)^2, with ka from the band condition.
  for (const E of [.25, .8, 1.3, 2.4]) for (const N of [2, 5, 12]) { const q = Math.acos(cosine(E, 1)); near(1 / scatter(E, N).T - 1, (1 / scatter(E, 1).T - 1) * (Math.sin(N * q) / Math.sin(q)) ** 2, 1e-6); }
});
test('solidstate: bands of a periodic potential', () => {
  // Free electrons when the walls vanish; for weak walls the gap is twice a Fourier component.
  for (const E of [.3, 1.7, 3.2]) near(cosine(E, 0), Math.cos(Math.sqrt(E / H2M)), 1e-9);
  const [a, b, c] = bands(.1), U = n => .1 * Math.sin(Math.PI * n * .2) / (Math.PI * n);
  rel(b[0] - a[1], 2 * U(1), .02); rel(c[0] - b[1], 2 * U(2), .02);
  // Solve the same crystal in plane waves at the zone edge and compare the first gap at 1 eV.
  const V = 1, M = 61, H = Array.from({ length: M }, (_, i) => Array.from({ length: M }, (_, j) => { const n = i - j; return (n ? V * Math.sin(Math.PI * n * .2) / (Math.PI * n) : V * .2) + (i === j ? H2M * (2 * Math.PI * (i - 30) + Math.PI) ** 2 : 0); }));
  const below = E => { const m = H.map((r, i) => r.map((x, j) => x - (i === j ? E : 0))); let n = 0; for (let i = 0; i < M; i++) { if (m[i][i] < 0) n++; for (let r = i + 1; r < M; r++) { const f = m[r][i] / m[i][i]; for (let k = i; k < M; k++) m[r][k] -= f * m[i][k]; } } return n; };
  const B = bands(1); for (const [E, n] of [[B[0][1] - .004, 0], [B[0][1] + .004, 1], [B[1][0] - .004, 1], [B[1][0] + .004, 2]]) assert.equal(below(E), n);
});
test('solidstate: silicon has its measured gap, carriers and resistivity', () => {
  near(gap(300), 1.124, .002); rel(ni(300), 1e10, .1);
  rel(1 / conduct(300, 5e16, 0), .135, .2); // measured: about 0.13 Ω cm for 5e16 phosphorus
  const [n, p] = carriers(350, 3e16, 1e16); rel(n * p, ni(350) ** 2, 1e-9); rel(n - p, 2e16, 1e-9);
  const [a, b] = carriers(300, 1e16, 1e16); rel(a, b, 1e-9); rel(a, ni(300), 1e-9);
  for (const mu of [.2, .55, .9]) rel(electrons(mu, 320) * holes(mu, 320), ni(320) ** 2, 1e-9);
});
test('solidstate: the Hall voltage balances the magnetic force for either sign', () => {
  // Lorentz force per charge, q(E + v x B) along y, must vanish with E_y = V/width. Lower edge minus upper, y up.
  for (const q of [1, -1]) for (const n of [1e21, 1e22]) near(hallVoltage(1.3, n, q) / 5e-3 - drift(n, q) * 1.3, 0, 1e-9);
  assert.ok(hallVoltage(1, 1e22, 1) > 0 && hallVoltage(1, 1e22, -1) < 0); rel(hallVoltage(1, 1e22, 1), 6.24e-3, .002);
});
test('solidstate: Hall plateaus sit at h/(integer e²), and vanish when warm', () => {
  for (const i of [1, 2, 3]) { const r = resist(filling(1) / i, 0); rel(r.xy, 25812.807 / i, 1e-3); assert.ok(r.xx < 100, `${r.xx}`); }
  assert.ok(resist(filling(1) / 1.5, 0).xx > 1000);
  for (const B of [2, 5, 9, 13]) rel(resist(B, 30).xy, B / (3e15 * 1.602177e-19), .005);
});
test('solidstate: a warm sheet follows Drude, with a constant resistance along the strip', () => {
  for (const B of [.5, 2, 6, 10, 14]) rel(resist(B, 30).xx, resist(0, 30).xx, 1e-9);
});
test('solidstate: graphene states merge into the cone at low field and stay on the graph', () => {
  for (const v of [.82, 1.18]) for (const D of [-145, -70, 145]) for (const B of [2, 4, 8, 12]) for (let E = -300; E <= 300; E += 2) assert.ok(states(E, B, { v, D }) < 2.1);
  // Far from the tip the levels overlap: the height no longer depends on the field, and falls as 1/v².
  const g = (B, v) => states(300, B, { v, D: -145 }) - .1; rel(g(2, 1), g(3, 1), .02); rel(g(2, .9) / g(2, 1.1), (1.1 / .9) ** 2, .03);
});
test('solidstate: powder rings follow the known selection rules', () => {
  const N = (atoms, a) => rings(atoms, a).map(r => r[0]).join();
  assert.ok(N(1, .4).startsWith('1,2,3,4,5,6,8,9')); assert.ok(N(2, .4).startsWith('2,4,6,8,10,12,14')); assert.ok(N(4, .4).startsWith('3,4,8,11,12')); assert.ok(N(8, .5431).startsWith('3,8,11,16,19'));
  near(rings(8, .5431)[0][1], 28.44, .03); // silicon (111) with copper radiation
});
test('solidstate: phonon energies agree with the dynamical matrix', () => {
  // Same scale as the lesson's two-mass chain, and the energy unit checked by hand for one spring.
  const [a, b] = modes(.6, { C: 50, r: 2 }), [c, d] = pair(.6, 2); rel(b / a, d / c, 1e-9);
  const w = Math.sqrt(50 / (24 * 1.66054e-27)); rel(a / c, 6.58212e-13 * w, 1e-5);
});
test('solidstate: graphene levels and quantum oscillations have textbook sizes', () => {
  near(landau(1, 1, { v: 1, D: 0 }), 36.28, .02); near(landau(-4, 1, { v: 1, D: 10 }), 10 - 2 * 36.28, .04);
  rel(frequency(1), 104.76, 1e-3); // tesla for 1 per nm²
  rel(thermal(4, 9, .3), (x => x / Math.sinh(x))(14.69 * .3 * 4 / 9), 1e-3);
  // Largest slice of the ellipsoid by cutting it numerically: scan the plane for its two half-axes.
  const s = { kp: .6, kz: 1.3 }, th = 40 * Math.PI / 180, r = p => { const u = [Math.cos(p) * Math.cos(th), Math.sin(p), -Math.cos(p) * Math.sin(th)]; return 1 / ((u[0] ** 2 + u[1] ** 2) / s.kp ** 2 + u[2] ** 2 / s.kz ** 2); };
  let A = 0; for (let i = 0; i < 2000; i++) A += r(i * Math.PI / 1000) / 2 * Math.PI / 1000; rel(A, slice(40, s), 1e-6);
  // Peaks are evenly spaced in 1/B.
  const top = []; const q = { ...s, m: .1 }; for (let x = 1 / 14; x < 1 / 6; x += 1e-6) { const f = y => Math.cos(2 * Math.PI * frequency(slice(0, q)) * y + .8); if (f(x) > f(x - 1e-6) && f(x) >= f(x + 1e-6)) top.push(x); }
  rel((top.at(-1) - top[0]) / (top.length - 1), 1 / frequency(slice(0, q)), 1e-3); assert.ok(Math.abs(signal(10, 2, 0, q)) < 100);
});
test('solidstate: the oven sample is intrinsic when hot and doped when cold', () => {
  const s = { Eg: .7, Nd: 3e14 }, k = 8.617333e-5; rel(Math.log(sigma(900, s) / sigma(800, s)) / (1 / 800 - 1 / 900) * 2 * k, .7, .01); rel(sigma(150, s), 3e14 * 1.602e-19 * 1400 * 2 ** 1.5, 1e-3);
});
