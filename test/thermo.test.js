import './seed.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import Mixing, { allLeft } from '../subjects/thermo/sims/mixing.js';
import { lnChoose, width } from '../subjects/thermo/sims/arrange.js';
import { big, lnFact } from '../subjects/thermo/sims/kit.js';
const near = (a, b, e = 1e-9, what = '') => assert.ok(Math.abs(a - b) <= e, `${what} ${a} is not near ${b}`);

test('thermo: factorials and binomials', () => {
  near(lnFact(10), Math.log(3628800));
  let s = 0; for (let i = 2; i <= 5000; i++) s += Math.log(i); near(lnFact(5000), s, 1e-7);
  near(Math.exp(lnChoose(10, 5)), 252, 1e-9);
  let sum = 0; for (let k = 0; k <= 400; k++) sum += Math.exp(lnChoose(400, k) - 400 * Math.LN2); near(sum, 1, 1e-9);
  assert.equal(big(100 * Math.LN2), '1.3×10³⁰'); assert.equal(big(Math.log(1024)), '1,024');
});
test('thermo: the hill of arrangements narrows as 1/√N', () => {
  for (const N of [100, 400, 1000]) near(width(N) * Math.sqrt(N), Math.sqrt(2 * Math.LN2), .02);
});
test('thermo: wandering drops are all on the left as often as counting says', () => {
  const s = new Mixing({ N: 3 }); let hit = 0, n = 0;
  for (let i = 0; i < 1200000; i++) { s.move(.03); if (s.home) hit++; n++; }
  near(hit / n, allLeft(3), .012);
});

import Trade from '../subjects/thermo/sims/trade.js';
import * as solids from '../subjects/thermo/sims/slopes.js';
import * as spins from '../subjects/thermo/sims/spins.js';
test('thermo: two blocks settle at the same energy per cell', () => {
  const s = new Trade({ open: true, qa: 20 }); s.mix(40000, true); let sum = 0;
  for (let i = 0; i < 4000; i++) { s.mix(300, true); sum += s.a(); }
  near(sum / 4000, 210 * 144 / 180, 1.5);
  assert.equal(s.q.reduce((a, b) => a + b), 210);
});
test('thermo: slopes of entropy give the known temperatures', () => {
  near(solids.beta(60, 60), Math.log(2), .02); // Einstein solid: 1/T = ln(1 + N/q)
  near(solids.beta(2000, 500), Math.log(5), .002);
  near(spins.beta(20), Math.log(80 / 20), .02); // two levels: 1/T = ln(n_down/n_up)
  near(spins.beta(50), 0, 1e-9); assert.ok(spins.beta(70) < 0);
  // The top of the total entropy is where the slopes agree.
  let best = [0, 0]; for (let q = 1; q < solids.TOTAL; q++) { const v = solids.entropy(solids.A, q) + solids.entropy(solids.B, solids.TOTAL - q); if (v > best[1]) best = [q, v]; }
  near(solids.beta(solids.A, best[0]), solids.beta(solids.B, solids.TOTAL - best[0]), .01);
});

import Ladder, { ATOMS, share } from '../subjects/thermo/sims/ladder.js';
import { ladder } from '../subjects/thermo/sims/weights.js';
test('thermo: random swaps lead to the Boltzmann ladder', () => {
  const s = new Ladder({ mean: 3 }), n = [0, 0, 0, 0]; s.trade(60000);
  for (let i = 0; i < 6000; i++) { s.trade(120); for (const q of s.q) if (q < 4) n[q]++; }
  for (let k = 0; k < 4; k++) near(n[k] / 6000 / ATOMS, share(k, 3), .008, `rung ${k}`);
});
test('thermo: partition function of equal levels, summed by hand', () => {
  for (const T of [.3, 1, 3]) {
    let Z = 0, E = 0, E2 = 0; for (let n = 0; n < 400; n++) { const w = Math.exp(-n / T); Z += w; E += n * w; E2 += n * n * w; }
    const m = ladder(T), h = 1e-4; near(m.Z, Z); near(m.U, E / Z); near(m.var, E2 / Z - (E / Z) ** 2, 1e-8); near(m.C, (ladder(T + h).U - ladder(T - h).U) / 2 / h, 1e-5);
  }
});

import Piston, { CV, TC, TH, advance } from '../subjects/thermo/sims/piston.js';
import { ledger } from '../subjects/thermo/sims/paths.js';
test('thermo: the piston obeys the first law and knows its isotherms and adiabats', () => {
  const g = { V: 1, T: 600 }; let W = 0, Q = 0;
  for (let i = 0; i < 400000; i++) { const [w, q] = advance(g, 2, TH, 1e-5); W += w; Q += q; }
  const best = 600 * Math.LN2; assert.ok(W < best && W > .96 * best, `${W}`); near(Q - W, CV * (g.T - 600), 1e-6); // at finite speed a little less than nRT ln 2
  const a = { V: 1, T: 600 }; for (let i = 0; i < 400; i++) advance(a, 4, 0, .01); near(a.T, 600 * 4 ** (-2 / 3), 1e-6);
});
test('thermo: no trip of the piston beats Carnot', () => {
  for (const k of ['simple', 'carnot']) { const s = new Piston(); s.act(k); for (let i = 0; i < 900 && !s.cycles; i++) s.step(.02); assert.equal(s.cycles, 1); assert.ok(s.last < 1 - TC / TH && s.last > .3, `${k} ${s.last}`); }
});
test('thermo: heat and work depend on the path, energy does not', () => {
  for (const b of [-1.8, 0, 1]) near(ledger(b).dU, -240, 1e-9); // 3/2 (0.8·3 − 4·1) · 100 J
  near(ledger(0).W, 480, 1e-6); near(ledger(-1.8).Q, 0, .01);
});

import { LINKS, jiggle, stretch } from '../subjects/thermo/sims/chain.js';
import * as tilt from '../subjects/thermo/sims/tilt.js';
test('thermo: the jiggling chain has the length that statistical mechanics predicts', () => {
  for (const x of [.5, 1.6, 4]) { // I₁/I₀ by direct integration over the angle, then by the random dynamics
    let a = 0, b = 0; for (let i = 0; i < 2000; i++) { const q = Math.PI * (i + .5) / 1000, w = Math.exp(x * Math.cos(q)); a += w * Math.cos(q); b += w; } near(stretch(x), a / b, 1e-9);
    const th = new Array(LINKS).fill(0); let s = 0, n = 0; for (let i = 0; i < 72000; i++) { jiggle(th, x, 1, .01); if (i > 1000 && i % 10 === 0) { s += th.reduce((u, v) => u + Math.cos(v), 0) / LINKS; n++; } } near(s / n, stretch(x), .02, `x=${x}`);
  }
});
test('thermo: the free energy is lowest at x = tanh(fa/kT)', () => {
  for (const T of [.3, 1, 3]) { let b = [9]; for (let x = -.9999; x < 1; x += .0001) { const f = tilt.free(x, T); if (f < b[0]) b = [f, x]; } near(b[1], tilt.best(T), 2e-4); near(b[0], -T * Math.log(2 * Math.cosh(1 / T)), 1e-6); } // F = −kT ln Z
});

import { Lattice, TC as ONSAGER, exact } from '../subjects/thermo/sims/ising.js';
import { order } from '../subjects/thermo/sims/meanfield.js';
/** Exact averages on a tiny lattice, by listing all states. */
function listed(L, T, h) {
  const g = new Lattice(L, 1), A = L * L; let Z = 0, M = 0;
  for (let b = 0; b < 1 << A; b++) { let E = 0, m = 0; for (let i = 0; i < A; i++) g.s[i] = b >> i & 1 ? 1 : -1; for (let i = 0; i < A; i++) { const n = g.around(i); E -= g.s[i] * (g.s[n[0]] + g.s[n[2]] + h); m += g.s[i]; } const w = Math.exp(-E / T); Z += w; M += w * Math.abs(m) / A; }
  return M / Z;
}
test('thermo: the Ising sampler agrees with listing every state', () => {
  for (const [T, h, patches] of [[2.3, 0, 0], [2.3, 0, 1], [3, .3, 0]]) {
    const g = new Lattice(3, 0); let s = 0; const n = 120000; for (let i = 0; i < n; i++) { g.sweep(T, h); if (patches) g.patch(T); s += Math.abs(g.m()); }
    near(s / n, listed(3, T, h), .008, `T=${T} h=${h} patches=${patches}`);
  }
});
test('thermo: a large Ising lattice follows Onsager below the critical point', () => {
  near(ONSAGER, 2.269185, 1e-6); const g = new Lattice(48, 1); let s = 0; for (let i = 0; i < 1500; i++) { g.sweep(2, 0); if (i >= 300) s += Math.abs(g.m()); } near(s / 1200, exact(2), .01);
  near(exact(2), .911319, 1e-5);
});
test('thermo: mean field order', () => { near(order(.5 / Math.atanh(.5)), .5, 1e-9); near(order(.9999) / Math.sqrt(3 * .0001), 1, .001); assert.equal(order(1.2), 0); });

import { sharing } from '../subjects/thermo/sims/boxes.js';
import { N as CROWD, energy, hop } from '../subjects/thermo/sims/crowd.js';
import { mean } from '../subjects/thermo/sims/occupation.js';
test('thermo: counting identical particles', () => { near(sharing(0), .5); near(sharing(1), 2 / 3); near(sharing(2), 0); });
test('thermo: crowds on a ladder have the exact canonical energies', () => {
  const T = 2; let bose = 0; for (let k = 1; k <= CROWD; k++) bose += k / Math.expm1(k / T); // Z = Π 1/(1 − q^k)
  for (const [kind, want] of [[0, CROWD / Math.expm1(1 / T)], [1, bose], [2, CROWD * (CROWD - 1) / 2 + bose]]) {
    const n = new Array(60).fill(0); for (let i = 0; i < CROWD; i++) n[kind === 2 ? i : 0]++;
    let s = 0, c = 0; for (let i = 0; i < 3e6; i++) { hop(n, kind, T); if (i > 1e5) { s += energy(n); c++; } } near(s / c, want, want * .03 + .3, `kind ${kind}`);
  }
});
test('thermo: mean occupations', () => {
  near(mean(2, 2, .3, 1), .5); let a = 0, b = 0; const x = Math.exp(-1.3 / .7); for (let n = 0; n < 200; n++) { a += n * x ** n; b += x ** n; } near(mean(1, -.3, .7, -1), a / b, 1e-12);
});

import { vapour } from '../subjects/thermo/sims/boiler.js';
import { square } from '../subjects/thermo/sims/hiss.js';
import { schottky } from '../subjects/thermo/sims/bump.js';
import { average } from '../subjects/thermo/sims/demon.js';
import { field, magnetisation } from '../subjects/thermo/sims/critical.js';
import { critical, width as spread } from '../subjects/thermo/sims/cloud.js';
test('thermo: water boils and evaporates as in the tables', () => {
  near(vapour(373.15, { L: 40.7, Tb: 373.15 }), 101.3); near(vapour(333.15, { L: 42, Tb: 373.15 }), 19.9, .6); // steam tables: 19.9 kPa at 60 °C
});
test('thermo: Johnson noise of 1 kΩ at 300 K is 4.07 nV per root hertz', () => near(Math.sqrt(square(1, 1, { T: 300, en: 0 }) / 1000) * 1000, 4.07, .01));
test('thermo: Schottky anomaly', () => {
  const D = 7; for (const g of [1, 2, 4]) {
    // From the energy, and from the entropy it must add up to.
    const E = T => 8.314 * D * g * Math.exp(-D / T) / (1 + g * Math.exp(-D / T)); near(schottky(3, D, g), (E(3.0001) - E(2.9999)) / 2e-4, 1e-5);
    let S = 0; const dl = .002; for (let l = Math.log(.05); l < Math.log(1e5); l += dl) S += schottky(Math.exp(l), D, g) * dl; near(S, 8.314 * Math.log(1 + g), 1e-3);
    let m = [0]; for (let T = 1; T < 7; T += .0005) { const c = schottky(T, D, g); if (c > m[0]) m = [c, T]; } near(m[0] / 8.314, (D / m[1]) ** 2 / 4 - 1, 1e-3);
  }
});
test('thermo: the demon gains at most the information it has', () => {
  for (const e of [.05, .15]) { let b = [-9]; for (let x = .5; x < .9995; x += .0005) { const w = average(x, e); if (w > b[0]) b = [w, x]; } near(b[1], 1 - e, .001); near(b[0], Math.LN2 + e * Math.log(e) + (1 - e) * Math.log(1 - e), 1e-5); }
});
test('thermo: the scaling law has the exponents it claims', () => {
  const s = { Tc: 400, beta: .35, delta: 4.6 }, g = .35 * 3.6;
  near(Math.log(magnetisation(396, 0, s) / magnetisation(399.6, 0, s)) / Math.log(10), .35, 1e-9);
  near(Math.log(magnetisation(400, 1, s) / magnetisation(400, .01, s)) / Math.log(100), 1 / 4.6, 1e-6);
  const chi = t => 1e-9 / field(1e-9, t, s); near(Math.log(chi(.001) / chi(.01)) / Math.log(10), g, 1e-3);
  near(magnetisation(399, 1e-7, s), magnetisation(399, 0, s), 1e-4);
});
test('thermo: trapped Bose gas, by adding up levels', () => {
  const w = 2 * Math.PI * 50, N = 1e5, Tc = critical(N, w), q = 1.054572e-34 * w / (1.380649e-23 * Tc); let n = 0;
  for (let j = 1; j < 4000; j++) n += (j + 1) * (j + 2) / 2 / Math.expm1(q * j); // finite clouds hold a few per cent more
  assert.ok(n / N > 1 && n / N < 1.07, `${n / N}`); near(spread(1e-7, w, 0), Math.sqrt(95.68e-7) / w, 1e-9);
});

test('thermo: scenes that start mixed really are mixed, and drop what came before', () => {
  const m = new Mixing({ N: 100 }); assert.equal(m.left(), 100); m.set({ mixed: true }); assert.ok(m.left() > 20 && m.left() < 80);
  const l = new Ladder({ mean: 1, run: true, mixed: true }), n = l.count(q => q === 0);
  assert.ok(n > 40 && n < 80, `${n}`); assert.equal(l.q.reduce((a, b) => a + b), ATOMS);
});
