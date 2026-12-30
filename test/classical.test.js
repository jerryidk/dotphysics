import './seed.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { rk4, simpson, slopeOf } from '../subjects/classical/sims/kit.js';
import { BEST, LOWEST, action, arch } from '../subjects/classical/sims/paths.js';
import { T, base, bump, coeffs } from '../subjects/classical/sims/nudge.js';
import Hoop, { CRITICAL, R, rest, turning } from '../subjects/classical/sims/hoop.js';
import { d2veff, dveff, veff } from '../subjects/classical/sims/valley.js';
import { flow, gauges } from '../subjects/classical/sims/ground.js';
import Str, { SPIN } from '../subjects/classical/sims/string.js';
import { kepler, orbitOf } from '../subjects/classical/sims/chase.js';
import { between, lowest, turning as ends, veff as well } from '../subjects/classical/sims/radial.js';
import Chase from '../subjects/classical/sims/chase.js';
import { fast, swing, trade } from '../subjects/classical/sims/pair.js';
import { matrix, miss, times, unit } from '../subjects/classical/sims/align.js';
import { advance, area, go, H, ring } from '../subjects/classical/sims/flow.js';
import { drift, energy } from '../subjects/classical/sims/slope.js';
import { agree, energy as total, spin } from '../subjects/classical/sims/double.js';
import Strobe, { PERIOD, push } from '../subjects/classical/sims/strobe.js';
import { period, place } from '../subjects/classical/sims/star.js';
import { cycloid, slideTime } from '../subjects/classical/sims/slide.js';
import { angle } from '../subjects/classical/sims/partner.js';
import { orbit, pull } from '../subjects/classical/sims/turning.js';
import Turning from '../subjects/classical/sims/turning.js';
import { V as power, carry } from '../subjects/classical/sims/sealed.js';
import { SETTINGS } from '../subjects/classical/sims/twinlog.js';
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} is not near ${b}`);

test('classical: the thrown ball has the lowest action', () => {
  near(BEST, 4.9, 1e-12); near(LOWEST, -(9.8 ** 2) * 8 / 24, .06); // −g²T³/24, up to the 24 straight hops
  near(action(arch(BEST, 0, 2000), T / 2000), -(9.8 ** 2) * 8 / 24, 1e-5);
  for (let k = 0; k < 200; k++) { const y = arch(BEST, 0).map((v, i, a) => (i && i < a.length - 1 ? v + Math.random() - .5 : v)); assert.ok(action(y) > LOWEST); }
});
test('classical: S(ε) in closed form equals the integral', () => {
  for (const [h, n, e] of [[2, 1, .7], [4.9, 2, -1.3], [7, 3, .4]]) {
    const y = u => base(h, u) + e * bump(n, u), k = coeffs(h, n);
    near(simpson(u => ((slopeOf(y, u) / T) ** 2 / 2 - 9.8 * y(u)) * T, 0, 1, 2000), k.s0 + k.s1 * e + k.s2 * e * e, 1e-7);
  }
  near(coeffs(4.9, 1).s1, 0, 1e-12);
});

test('classical: the bead leaves the bottom at the critical spin', () => {
  near(CRITICAL, .99646, 1e-4); assert.equal(rest(.99), 0); near(rest(CRITICAL * Math.SQRT2), Math.PI / 3, 1e-12);
  near(turning(rest(1.8), 0, 1.8), 0, 1e-9);
  // Balance of forces in the lab: the wire's push N gives N cosθ = mg and N sinθ = mω²R sinθ.
  const s = 1.8, th = rest(s), N = 9.8 / Math.cos(th); near(N * Math.sin(th), (2 * Math.PI * s) ** 2 * R * Math.sin(th), 1e-9);
  const sim = new Hoop({ spin: 1.41 }); let sum = 0; for (let i = 0; i < 2400; i++) { sim.step(.033); if (i >= 900) sum += sim.metrics().angle / 1500; } near(sum, rest(1.41) * 180 / Math.PI, 1.5); // averaged, because the bead is jostled
});
test('classical: the effective potential and its derivatives agree', () => {
  for (const [a, l] of [[.4, 2], [1.3, .5], [2, 2.7]]) { near(slopeOf(x => veff(x, l), a), dveff(a, l), 1e-9); near(slopeOf(x => dveff(x, l), a), d2veff(a, l), 1e-9); }
  near(dveff(Math.acos(1 / 2.2), 2.2), 0, 1e-12); assert.ok(d2veff(Math.acos(1 / 2.2), 2.2) > 0);
});

test('classical: each symmetry of the ground keeps one gauge still', () => {
  const spread = (a, b, shake) => { let s = [.85, .35, .45, .75, 0]; const lo = [9, 9, 9, 9], hi = [-9, -9, -9, -9]; for (let i = 0; i < 4000; i++) { s = rk4(flow(a, b, shake), s, .005); gauges(s, a, b, shake).forEach((g, k) => { lo[k] = Math.min(lo[k], g); hi[k] = Math.max(hi[k], g); }); } return hi.map((v, k) => v - lo[k] < 1e-7); };
  assert.deepEqual(spread(0, .9, false), [true, false, false, true]);
  assert.deepEqual(spread(.9, .9, false), [false, false, true, true]);
  assert.deepEqual(spread(.6, .9, false), [false, false, false, true]);
  assert.deepEqual(spread(.9, .9, true), [false, false, true, false]);
  assert.deepEqual(spread(0, 0, true), [true, true, true, true]);
});
test('classical: a pull towards the centre keeps the angular momentum', () => {
  // Independent check in plain x, y: a puck on a spring-like string that shortens. Any central force will do.
  let s = [1, 0, 0, SPIN]; for (let i = 0; i < 5000; i++) s = rk4(([x, y, u, v]) => { const F = -8 * (1 - .4 / Math.hypot(x, y)); return [u, v, F * x, F * y]; }, s, .001);
  near(s[0] * s[3] - s[1] * s[2], SPIN, 1e-8);
  const sim = new Str({ r: 1 }); sim.set({ r: .5 }); for (let i = 0; i < 300; i++) sim.step(.033); near(sim.metrics().times, 4, .01);
});

test('classical: orbits follow Kepler', () => {
  // Fly once around by integration and compare with the period and lowest point from energy.
  for (const v of [.85, .93, 1.1]) { let s = [0, 1, v, 0], p, n = 0, low = 9; do { p = s; s = rk4(kepler, s, .0005); n++; low = Math.min(low, Math.hypot(s[0], s[1])); } while (!(p[0] < 0 && s[0] >= 0)); near(n * .0005 / (2 * Math.PI), orbitOf(v).laps, 2e-4); near(low, Math.min(1, orbitOf(v).low), 1e-5); }
  const sim = new Chase({ v: .93, station: true }); sim.act('go'); while (sim.busy) sim.step(.016); assert.ok(sim.metrics().met, String(sim.miss));
  const up = new Chase({ v: 1.05, station: true }); up.act('go'); while (up.busy) up.step(.016); assert.ok(up.miss > 90, 'speeding up falls behind');
});
test('classical: only 1/r² closes after one turn', () => {
  for (const u of [.01, .1, .2]) near(between(u, 2), 360, .02);
  near(between(1e-5, 2.3), 360 / Math.sqrt(.7), .02); near(between(1e-5, 1.75), 360 / Math.sqrt(1.25), .02);
  const E = lowest(2) + .12, e = Math.sqrt(1 + 2 * E), [a, b] = ends(E, 2); near(a, 1 / (1 + e), 1e-9); near(b, 1 / (1 - e), 1e-9);
  near(slopeOf(r => well(r, 2.3), 1), 0, 1e-8);
});

test('classical: two modes added up solve the coupled equations', () => {
  const k = 1.5, h = .002; let s = [16, 0, 0, 0]; for (let i = 0; i < 4000; i++) s = rk4(([x, y, u, v]) => [u, v, -9.8 * x - k * (x - y), -9.8 * y - k * (y - x)], s, h);
  const [x, y] = swing(16, 0, k, 4000 * h); near(s[0], x, 1e-6); near(s[1], y, 1e-6);
  near(trade(k) * (fast(k) - Math.sqrt(9.8)), Math.PI, 1e-12);
});
test('classical: arrows that are only stretched are eigenvectors', () => {
  near(miss(45, 0), 0, 1e-9); near(miss(135, 0), 0, 1e-9); near(times(matrix(0), unit(135))[0] / unit(135)[0], 2, 1e-9);
  const two = Math.atan2(2 * -.5, .5) * 90 / Math.PI + 90; near(miss(two, .5), 0, 1e-9); near(miss(two + 90, .5), 0, 1e-9); near((two + 180) % 90, 58.28, .01);
});

test('classical: the flow keeps area, and friction shrinks it as e^(−γt)', () => {
  for (const g of [0, .2]) { let r = ring(1.2, .6); const A = area(r); near(A, Math.PI * .45 ** 2, 1e-4); for (let i = 0; i < 600; i++) r = advance(r, .02, g); near(area(r) / A, Math.exp(-g * 12), .004); }
  let s = [1.2, .6]; const E = H(...s); for (let i = 0; i < 2000; i++) s = go(...s, .02); near(H(...s), E, 1e-7);
});
test('classical: the flow runs along lines of equal energy', () => {
  let s = [1.4, .3]; const E = energy(...s); for (let i = 0; i < 3000; i++) s = rk4(drift, s, .01); near(energy(...s), E, 1e-7);
});

test('classical: the double pendulum obeys Lagrange’s equations and keeps its energy', () => {
  // Independent route: L in units m = l = 1, momenta by definition, and d/dt(∂L/∂u) = ∂L/∂a along the flow.
  const g = 9.8 / .5, L = ([a, b, u, v]) => u * u + v * v / 2 + u * v * Math.cos(a - b) + g * (2 * Math.cos(a) + Math.cos(b)), at = (s, i, x) => s.map((q, k) => (k === i ? x : q));
  const s = [1.1, -.4, 2, -3]; for (const i of [0, 1]) { const p = q => slopeOf(x => L(at(q, i + 2, x)), q[i + 2]), rate = slopeOf(h => p(s.map((q, k) => q + h * spin(s)[k])), 0, 1e-3); near(rate, slopeOf(x => L(at(s, i, x)), s[i]), 1e-5); }
  let q = [2, 2, 0, 0]; const E = total(q); for (let i = 0; i < 4000; i++) q = rk4(spin, q, .0025); near(total(q), E, 1e-3);
});
test('classical: a thousand times closer buys only seconds', () => {
  const a = agree(120, 1), b = agree(120, 4); assert.ok(a > 4 && a < 6 && b - a > 1.5 && b - a < 4, `${a} ${b}`); assert.ok(agree(20, 1, 30) >= 30);
});
test('classical: the driven pendulum has known regular and chaotic regimes', () => {
  const at = A => { const s = new Strobe({ A }); for (let i = 0; i < 40; i++) s.step(.033); return s.metrics(); };
  assert.equal(at(1).count, 1); assert.equal(at(1.1).count, 3); near(at(1.1).lam, -.25, .02); const c = at(1.2); assert.ok(c.count > 40 && c.lam > .1 && c.lam < .18, String(c.lam));
  // The area of the section shrinks by e^(−γT) per push.
  let a = [.3, .2, 1, 0], b = [.3, .2, 0, 1]; const n = 2000; for (let i = 0; i < n; i++) { a = push(a, i * PERIOD / n, PERIOD / n, 1.2, .5); b = push(b, i * PERIOD / n, PERIOD / n, 1.2, .5); } near(a[2] * b[3] - a[3] * b[2], Math.exp(-.5 * PERIOD), 1e-8);
});

test('classical: the dark companion pulls with 1/r²', () => {
  const s = { M: 7, a: 4, e: .5, rot: .7, t0: .2, ox: .3, oy: -.2 }, h = 1e-3, T = period(s), F = [s.a * s.e * Math.cos(s.rot) + s.ox, s.a * s.e * Math.sin(s.rot) + s.oy];
  for (const t of [.1, .9, 2.2]) { const [a, b, c] = [t - h, t, t + h].map(x => place(x, s)), r = [b[0] - F[0], b[1] - F[1]], R = Math.hypot(...r); for (const i of [0, 1]) near((a[i] - 2 * b[i] + c[i]) / h / h, -4 * Math.PI ** 2 * s.M * r[i] / R ** 3, 2e-3); }
  place(T, s).forEach((v, i) => near(v, place(0, s)[i], 1e-9));
});
test('classical: the cycloid beats every neighbour', () => {
  const b = cycloid(), curve = k => Array.from({ length: 4001 }, (_, i) => { const a = b.end * i / 4000; return [b.R * (a - Math.sin(a)), b.R * (1 - Math.cos(a)) + k * Math.sin(Math.PI * i / 4000) ** 2]; });
  near(slideTime(curve(0)).t, b.t, 1e-5); for (const k of [-.05, -.01, .01, .05]) assert.ok(slideTime(curve(k)).t > b.t); near(b.dip, .2394, 1e-4);
});
test('classical: the hidden partner moves as its equations say', () => {
  const s = { kap: 1.2, len: .8 }, h = .002; let q = [10, 0, 0, 0]; for (let i = 0; i < 6000; i++) q = rk4(([x, y, u, v]) => [u, v, -9.8 * x - 1.2 * (x - y), -9.8 / .8 * y - 1.2 * (y - x)], q, h); near(q[0], angle(12, s), 1e-6);
});
test('classical: the turning ellipse solves Newton’s equations', () => {
  const s = { p: 1, e: .4, nu: .94, f0: 0 }, { h, beta } = orbit(s), r0 = s.p / (1 + s.e), sim = new Turning({ secret: s }); let q = [r0, 0, 0, h / r0]; for (let i = 0; i < 30000; i++) q = rk4(pull(beta), q, 1e-4);
  const [r, f] = sim.path[300]; near(Math.hypot(q[0], q[1]), r, 1e-5); near(q[0], r * Math.cos(f), 1e-4);
});
test('classical: slow changes keep the area of the loop', () => {
  for (const n of [1.4, 2, 4]) { let s = { x: 1, v: 0, a: 1 }; s = carry(s, Math.log(64) / .02, n, .02, .001); near((s.v ** 2 / 2 + power(s.x, s.a, n)) / 64 ** (2 / (n + 2)), 1, .02); }
});
test('classical: the listed Lyapunov exponents hold', () => {
  for (const { A, g, lam } of [SETTINGS[0], SETTINGS[6]]) { let s = [.7, .3, 1, 0], L = 0; const K = 2500, n = 100, h = PERIOD / n; for (let k = 0; k < K + 100; k++) { for (let i = 0; i < n; i++) s = push(s, i * h, h, A, g); const m = Math.hypot(s[2], s[3]); if (k >= 100) L += Math.log(m); s[2] /= m; s[3] /= m; } near(L / K / PERIOD, lam, .006); }
});
