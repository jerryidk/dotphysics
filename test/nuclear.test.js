import './seed.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { ATOM, deflect, headOn, track } from '../subjects/nuclear/sims/gold.js';
import { impact, ruther } from '../subjects/nuclear/sims/aim.js';
import { NUCLIDES, binding, floorZ, semf } from '../subjects/nuclear/sims/data.js';
import { best } from '../subjects/nuclear/sims/curve.js';
import { STABLE, holds, isStable, next } from '../subjects/nuclear/sims/chart.js';
import { qCapture, qMinus } from '../subjects/nuclear/sims/isobar.js';
import { lifetime } from '../subjects/nuclear/sims/field.js';
import { chain } from '../subjects/nuclear/sims/tanks.js';
import { EMITTERS, gamow, halfLife, touch } from '../subjects/nuclear/sims/alpha.js';
import { grip } from '../subjects/nuclear/sims/calcium.js';
import { levels, magic } from '../subjects/nuclear/sims/shells.js';
import Bounce, { TARGETS, left, xi } from '../subjects/nuclear/sims/bounce.js';
import Slab, { path } from '../subjects/nuclear/sims/slab.js';
import { breit, piLambda2 } from '../subjects/nuclear/sims/resonance.js';
import { gamowE } from '../subjects/nuclear/sims/hill.js';
import { peak, rate } from '../subjects/nuclear/sims/window.js';
import challenges from '../subjects/nuclear/challenges/index.js';
import { RB, today } from '../subjects/nuclear/sims/rock.js';
import { closest, contact, elastic, ruth } from '../subjects/nuclear/sims/probe.js';
import { FOIL, total } from '../subjects/nuclear/sims/dip.js';
import { root, sigma } from '../subjects/nuclear/sims/starlab.js';
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not near ${b}`);
/** Simpson's rule. */
const integral = (f, a, b, n = 2000) => { let s = f(a) + f(b); for (let i = 1; i < n; i++) s += f(a + (b - a) * i / n) * (i % 2 ? 4 : 2); return s * (b - a) / n / 3; };

test('nuclear: integrated alpha paths follow Rutherford’s hyperbola', () => {
  // Started far away, the numerical path must turn by the angle from the exact formula.
  for (const b of [5, 22.75, 60]) near(track(b, 5, 7, 20000).turn, deflect(b, 5), .6);
  near(track(20, 5).turn, deflect(20, 5), 1); // the path used on screen
  near(deflect(headOn(5) / 2, 5), 90);
  assert.ok(track(20, 5, ATOM).turn < .1, 'a spread-out charge hardly turns it');
});
test('nuclear: the differential cross-section adds up to the area of the disc', () => {
  // Integrating dσ/dΩ over all angles beyond 60° must give π b(60°)².
  const sum = integral(a => ruther(a * 180 / Math.PI, 5) * 100 * 2 * Math.PI * Math.sin(a), Math.PI / 3, Math.PI);
  near(sum, Math.PI * impact(60, 5) ** 2, .01);
});
test('nuclear: masses give the known binding energies', () => {
  const B = Object.fromEntries(NUCLIDES.map(n => [`${n.sym}${n.A}`, binding(n)]));
  // Published binding energies in MeV.
  for (const [k, v] of Object.entries({ H2: 2.2246, He4: 28.296, C12: 92.162, O16: 127.619, Ca40: 342.052, Fe56: 492.26, Ni62: 545.26, Sn120: 1020.54, Au197: 1559.4, Pb208: 1636.43, U238: 1801.69 })) near(B[k], v, .1);
  assert.equal(best.sym + best.A, 'Ni62');
});
test('nuclear: the mass formula stays within a few percent of measured binding', () => {
  for (const n of NUCLIDES.filter(x => x.A >= 28)) near(semf(n.A, n.Z) / binding(n), 1, .025);
  for (const [A, Z] of [[56, 26], [120, 50], [208, 82], [238, 92]]) near(floorZ(A), Z, 1.6);
});
test('nuclear: the stable nuclides follow the valley of the mass formula', () => {
  const all = STABLE.flatMap(([Z, As]) => As.map(A => [Z, A])); assert.equal(STABLE.length, 82); assert.ok(all.length >= 248 && all.length <= 252, `${all.length} nuclides`);
  assert.equal(STABLE[49][1].length, 10, 'tin has ten'); assert.equal(STABLE[42][1].length + STABLE[60][1].length, 0, 'no stable technetium or promethium');
  for (const [Z, A] of all.filter(x => x[1] > 11)) { near(Z, floorZ(A), 3.2); assert.ok(holds(Z, A - Z), `${Z} ${A}`); }
  // Each odd A has one stable isobar at most, apart from A = 123 (Sb and the nearly stable Te).
  for (let A = 13; A < 209; A += 2) assert.ok(all.filter(x => x[1] === A).length <= (A === 123 ? 2 : 1), `A = ${A}`);
});
test('nuclear: every bound nucleus decays to a stable one, and uranium-238 to lead-206', () => {
  const run = (Z, N) => { const n = { m: 0, p: 0, a: 0 }; for (let i = 0; i < 80; i++) { const k = next(Z, N); if (!k) return { Z, N, ...n }; n[k]++; [Z, N] = { m: [Z + 1, N - 1], p: [Z - 1, N + 1], a: [Z - 2, N - 2] }[k]; } return null; };
  for (let Z = 6; Z <= 98; Z++) for (let N = 6; N <= 152; N++) if (holds(Z, N)) assert.ok(run(Z, N), `${Z} ${N} never rests`);
  assert.deepEqual(run(92, 146), { Z: 82, N: 124, m: 6, p: 0, a: 8 }); assert.deepEqual(run(54, 86), { Z: 58, N: 82, m: 4, p: 0, a: 0 });
  assert.ok(isStable(26, 30));
});
test('nuclear: beta decay energies have the right sign', () => {
  assert.ok(qMinus(101, 44) < 0 && qCapture(101, 44) < 0, 'Ru-101 is stable'); assert.ok(qMinus(100, 43) > 0 && qCapture(100, 43) > 0, 'Tc-100 decays both ways');
  near(qMinus(101, 40), 5.7, 1); // measured for Zr-101
  near(qCapture(137, 55), -qMinus(137, 54));
});
test('nuclear: decay forgets its age, wearing out does not', () => {
  const share = (age, worn) => { let k = 0; for (let i = 0; i < 1e4; i++) if (lifetime((i + .5) / 1e4, age, worn) < age + 1) k++; return k / 1e4; };
  near(share(0, false), .5, 1e-3); near(share(7, false), .5, 1e-3); near(share(0, true), .5, 1e-3); assert.ok(share(1, true) > .99);
});
test('nuclear: the decay chain solves its differential equations', () => {
  // Integrate dN1 = -aN1, dN2 = aN1 - bN2 in small midpoint steps.
  const T1 = 7, T2 = 3, a = Math.LN2 / T1, b = Math.LN2 / T2, h = 1e-3; let x = 1, y = 0;
  for (let i = 0; i < 9000; i++) { const xm = x - a * x * h / 2, ym = y + (a * x - b * y) * h / 2; x -= a * xm * h; y += (a * xm - b * ym) * h; }
  const c = chain(9, T1, T2); near(c.n1, x, 1e-6); near(c.n2, y, 1e-6); near(chain(5, 4, 4).n2, chain(5, 4, 4.00001).n2, 1e-5);
  const s = chain(60, 60, 1); near(s.a2 / s.a1, 60 / 59, 1e-6);
});
test('nuclear: alpha half-lives', () => {
  // The closed form of G against a direct integral over the barrier.
  const E = 4.87, Z = 86, A = 222, R = touch(A), b = 2 * Z * 1.44 / E, mu = 3727.4 * A / (A + 4);
  near(gamow(E, Z, A), integral(u => { const r = b - (b - R) * u * u; return Math.sqrt(2 * mu * Math.max(0, 2 * Z * 1.44 / r - E)) / 197.327 * 2 * (b - R) * u; }, 0, 1), 1e-4);
  // Over 24 orders of magnitude the estimate stays within a factor of 30 of the measured values.
  for (const [n, Q, T, z, a] of EMITTERS) near(Math.log10(halfLife(Q, z, a) / T), 0, 1.5);
});
test('nuclear: neutron separation energies of calcium', () => {
  for (const [N, S] of [[20, 15.64], [21, 8.36], [22, 11.48], [28, 9.95], [29, 5.15], [30, 6.35]]) near(grip(N), S, .02); // published values
});
test('nuclear: spin–orbit coupling turns the oscillator numbers into the magic ones', () => {
  assert.deepEqual(magic(0).filter(x => x <= 126), [2, 8, 20, 40, 70, 112]); assert.deepEqual(magic(1).filter(x => x <= 126), [2, 8, 20, 28, 50, 82, 126]);
  const L = levels(1); for (let N = 0; N <= 6; N++) assert.equal(L.filter(x => x.N === N).reduce((a, x) => a + x.cap, 0), (N + 1) * (N + 2));
  const at = n => L.find(x => n <= x.to).name; assert.deepEqual([9, 28, 50, 82, 126].map(at), ['1d5/2', '1f7/2', '1g9/2', '1h11/2', '3p1/2']);
});
test('nuclear: elastic collisions slow a neutron as the textbook average says', () => {
  for (const [, A] of TARGETS) near(integral(c => -Math.log(left(A, c)) / 2, -1 + 1e-9, 1, 200000), xi(A), 1e-3); // average over the sphere of directions
  near(left(1, -1), 0); near(left(12, -1), (11 / 13) ** 2);
  let sum = 0; for (let i = 0; i < 300; i++) { const s = new Bounce({ mat: 2 }); s.on = true; while (s.on) s.bump(); sum += s.hits; } near(sum / 300, 115.5, 4);
});
test('nuclear: the beam fades exponentially', () => {
  const s = new Slab({ e: -1, x: path(.1) }); for (let i = 0; i < 9000; i++) s.step(.033); const m = s.metrics(); near(m.got, 1 - Math.exp(-1), .02);
});
test('nuclear: the resonance has the right width, height and wavelength', () => {
  const r = { E0: 5, G: .1, Gn: .02 }, half = breit(5.05, r) * 5.05 / (breit(5, r) * 5); near(half, .5, 1e-9);
  near(breit(5, r) / (4 * piLambda2(5) * .2 * .8), 1, 1e-9);
  // π(ħ/p)² for a 1 eV neutron from SI constants.
  const p = Math.sqrt(2 * 1.674927e-27 * 1.602177e-19); near(Math.PI * (1.054572e-34 / p) ** 2 * 1e28 / piLambda2(1), 1, 1e-3);
});
test('nuclear: the Gamow peak and the life of a proton in the Sun', () => {
  near(gamowE(1, 1, 1.00728, 1.00728), 493, 4); near(peak(15.7), 6.1, .1);
  // The same exponent as twice the Gamow factor of alpha decay when the nucleus is a point.
  const E = 10, G2 = 2 * Math.sqrt(2 * 469.14 * .01) / 197.327 * 1.44 / .01 * Math.PI / 2; near(Math.sqrt(493 / E) / G2, 1, .01);
  // d ln(rate) / d ln T is (τ - 2)/3 up to small corrections: about 4 for pp.
  near(Math.log(rate(15.8) / rate(15.6)) / Math.log(15.8 / 15.6), 3.9, .15);
  // <σv> = sqrt(8/πμ) S rate, with S = 4e-22 keV b. Central density 150 g/cm³, 34% hydrogen.
  const S = 4e-22 * 1e-24, v = 2.998e10 * Math.sqrt(8 / (Math.PI * 469136)), n = 150 * .34 / 1.673e-24, years = 1 / (n * v * S * rate(15.7)) / 3.156e7;
  assert.ok(years > 6e9 && years < 1.5e10, `${years} years`);
});
test('nuclear: the instruments of the challenges', () => {
  // Rubidium lost equals strontium gained.
  const x = 1.2, was = x * Math.exp(RB * 3); near(today(x, { age: 3, first: .7 }) - .7, was - x);
  // The angle form of the closest distance agrees with an integrated path, and the count is halved at contact.
  const p = track(30, 5), min = Math.min(...p.pts.map(q => Math.hypot(...q))); near(closest(5, deflect(30, 5), 79), min, .6);
  const n = { Z: 50, A: 120 }, E = 50 * 1.44 * (1 + Math.SQRT2) / contact(120); near(elastic(E, 90, n) / ruth(E, 90, 50), .5); near(ruth(5, 60, 79) / 1000, ruther(60, 5), 1e-9);
  // Peak cross-section 4πƛ²gΓn/Γ, and the foil is thick at the centre.
  const r = { E0: 5, G: .1, Gn: .01 }; near(total(5, r) / (4 * 6.514e5 / 5 * .75 * .1), 1, 1e-9); assert.ok(FOIL * total(5, r) > 3);
  near(root(1), Math.sqrt(2 * 870e3) * Math.PI / 137.036, 1e-9); near(Math.log(sigma(400, { Z: 6, S: 1.4, k: 0 }) * 400 / 1.4), -root(6) / 20, 1e-9);
});
test('nuclear: wrong methods are not accepted', () => {
  const taken = new Set();
  for (const c of challenges) for (let i = 0; i < 400; i++) { const s = c.make(Math.random); for (const f of c.flags) for (const [g, m] of f.near ?? []) if (Math.abs(g(s) - f.answer(s)) <= Math.max(Math.abs(f.answer(s)) * (f.tol ?? 0), f.abs ?? 0)) taken.add(`${c.id} ${f.id}: ${m}`); }
  assert.deepEqual([...taken], []);
});
test('nuclear: forgetting π in the Gamow exponent gives the value the hint names', () => {
  const f = challenges.find(c => c.id === 'star-lab').flags.find(x => x.id === 'Z'), Z = 5, alpha = 1 / 137.036;
  near(f.near[0][0]({ Z }), root(Z) / (alpha * Math.sqrt(2 * 870e3)), 1e-9);
});
