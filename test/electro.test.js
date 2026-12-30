import './seed.js';
import test from 'node:test';
import assert from 'node:assert/strict';
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} is not near ${b}`);
const rel = (a, b, e) => near(a / b, 1, e);

import Flux, { LINES, integral } from '../subjects/electro/sims/flux.js';
import { sides } from '../subjects/electro/sims/divbox.js';
test('electro: the flux through any loop is the charge inside', () => {
  const rods = [[1, -1.2], [3, 1.1]], loop = { cx: -1.2, cy: .1, size: 1, wob: .8 };
  near(integral(rods, loop), 1, 1e-4);
  near(integral(rods, { ...loop, size: 4, wob: .1 }), 4, 1e-4);
  near(integral(rods, { ...loop, cx: 0, cy: 3 }), 0, 1e-4);
});
test('electro: counted lines agree with the surface integral', () => {
  for (const q2 of [-3, -2, -1, 0, 1, 2, 3]) for (const [lx, ly, size, wob] of [[-1.2, 0, 1, 0], [1, .3, 1.2, .7], [0, 0, 1.9, 1], [.1, 1.5, .8, .5]]) {
    const s = new Flux({ q2, x2: .9, lx, ly, size, wob }), m = s.metrics();
    near(m.net, LINES * m.holds); near(integral(s.rods, { cx: lx, cy: ly, size, wob }) * LINES, m.net, .01);
  }
});
test('electro: divergence is the charge density inside, zero outside', () => {
  const div = (x, y, s) => sides(x, y, s, 2000).reduce((a, b) => a + b, 0) / s ** 2;
  near(div(.3, .2, .4), 1, 1e-6); near(div(1.6, .4, .7), 0, 1e-6);
});

import Sheet, { Grid, NX, NY, CX, CY } from '../subjects/electro/sims/sheet.js';
import { exact, partial } from '../subjects/electro/sims/strip.js';
test('electro: the relaxed sheet obeys known potentials', () => {
  // Between two concentric circles the potential is logarithmic.
  const g = new Grid(); g.electrodes([[0, 0, 4, 1], [0, 0, 19.5, 0, true]]); for (let i = 0; i < 800; i++) g.sweep();
  near((g.at(7, 0) - g.at(10, 0)) / (g.at(10, 0) - g.at(14, 0)), Math.log(10 / 7) / Math.log(14 / 10), .02);
  // Extremes only sit on electrodes.
  const s = new Sheet({ a: 1, b: -.6 }); for (let i = 0; i < 100; i++) s.g.sweep();
  for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NX - 1; i++) { const n = j * NX + i, v = s.g.v; if (!s.g.fixed[n]) assert.ok(v[n] < Math.max(v[n - 1], v[n + 1], v[n - NX], v[n + NX]) && v[n] > Math.min(v[n - 1], v[n + 1], v[n - NX], v[n + NX])); }
});
test('electro: posts never hold Dot, a metal ring does', () => {
  for (const [a, b] of [[1, 1], [.5, 1], [1, .6], [-1, -1], [1, -1], [.8, .9]]) { const s = new Sheet({ a, b }); for (let i = 0; i < 400; i++) s.step(.033); assert.ok(s.escapes >= 2, `${a} ${b} ${s.escapes}`); }
  const s = new Sheet({ a: 1, b: .4, lean: true, cage: true }); for (let i = 0; i < 200; i++) s.step(.033); assert.ok(s.still > 5 && s.field() < .01);
});
test('electro: the crumpled sheet always settles to one shape', () => {
  const s = new Sheet({ a: 1, b: -1, lean: true, dot: false }), before = s.g.at(5, 3); s.act('mess'); for (let i = 0; i < 1500 && s.busy; i++) s.step(.033); assert.equal(s.runs, 1); for (let i = 0; i < 60; i++) s.step(.033); near(s.g.at(5, 3), before, 1e-6);
});
test('electro: the sum of sines matches the closed form', () => { for (const [x, y] of [[.1, .5], [.3, .2], [1, .7]]) near(partial(x, y, 200), exact(x, y), 1e-9); });

import { WHEEL, lap, magnetic } from '../subjects/electro/sims/whirl.js';
import { around, potential } from '../subjects/electro/sims/gauge.js';
test('electro: a lap collects the current it encloses, and the wheel spins only inside', () => {
  for (const r of [.8, 1.3, 2]) near(lap([[10, 0]], 0, 0, r), 10, 1e-9);
  near(lap([[10, -.85], [-10, .85]], 0, 0, 2), 0, 1e-9);
  near(lap([[10, 0]], -2.2, .7, WHEEL), 0, 1e-9);
  near(lap([[10, 0]], .1, 0, WHEEL) / (Math.PI * WHEEL ** 2), 10 / (Math.PI * .49), 1e-9); // curl = current density
  near(magnetic([[10, 0]], 2, 0)[1], 10 / (4 * Math.PI));
});
test('electro: a gauge change moves A but not its loop sums', () => {
  for (const g of [-1, 0, .5]) { near(around(1.6, g), Math.PI, 1e-9); near(around(.5, g), Math.PI * .25, 1e-9); }
  near(potential(.3, .6, .5)[0], 0); near(potential(.3, .6, .5)[1], .3);
});

import Pipe, { BORE, LEN, MASS, G, drag, emf, fall } from '../subjects/electro/sims/pipe.js';
import { flux, slope } from '../subjects/electro/sims/pass.js';
test('electro: the drag in the pipe equals the heat made in its wall', () => {
  // Add up emf² / resistance over thin rings through the whole wall, at v = 1.
  const sigma = 5.9e7, wall = .001, dz = BORE / 50, n = 40;
  for (const w of [wall, .003]) {
    let P = 0; for (let i = 0; i < n; i++) { const r = BORE + (i + .5) * w / n; for (let z = -40 * BORE; z < 40 * BORE; z += dz) P += emf(z, 1, 1.2, r) ** 2 * sigma * w / n * dz / (2 * Math.PI * r); }
    rel(P, drag(sigma, w), 1e-3);
  }
  rel(drag(sigma, wall), 1.14, 5e-3); // the number quoted in the lesson
  // The emf is minus the rate of change of the dipole's flux through a ring.
  const phi = z => 4e-7 * Math.PI * 1.2 * BORE ** 2 / (2 * (BORE ** 2 + z * z) ** 1.5), e = 1e-7; rel(Math.abs(phi(.005 + e) - phi(.005 - e)) / (2 * e), emf(.005, 1), 1e-6);
  const k = drag(sigma, wall); let x = 0, v = 0; for (let t = 0; t < 1; t += 1e-5) { v += (G - k * v / MASS) * 1e-5; x += v * 1e-5; } rel(x, fall(1, k), 1e-3);
});
test('electro: copper slows the magnet, a slit frees it', () => {
  const time = p => { const s = new Pipe(p); s.act('drop'); while (s.busy) s.step(.01); return s.metrics().time; };
  near(time({ metal: 0 }), Math.sqrt(2 * LEN / G), .01); assert.ok(time({ metal: 3 }) > 3); assert.ok(time({ metal: 3, slit: true }) < .6);
});
test('electro: the emf peaks half a radius from the ring', () => { let b = 0; for (let z = 0; z < 3; z += .001) if (Math.abs(slope(z)) > Math.abs(slope(b))) b = z; near(b, .5, .002); near((flux(.701) - flux(.699)) / .002, slope(.7), 1e-6); });

import Ripple from '../subjects/electro/sims/ripple.js';
import { C, sides as both } from '../subjects/electro/sims/match.js';
test('electro: a flick crosses 3 m at the speed of light, slower in a material, never without the link', () => {
  const run = p => { const s = new Ripple(p); s.act('flick'); let peak = 0; for (let i = 0; i < 700 && s.busy; i++) { s.step(.03); peak = Math.max(peak, Math.abs(s.line.e[224])); } return [s.metrics().arrival, peak]; };
  for (const p of [{}, { amp: .3 }, { f: .2 }, { f: .8 }]) near(run(p)[0], 3 / 2.998e8 * 1e9, .1);
  near(run({ eps: 4 })[0], 20, .3); near(run({ eps: 2.25 })[0], 15, .25); assert.equal(run({ link: false })[1], 0);
});
test('electro: the constants give the speed of light', () => { rel(C, 299792458, 1e-6); const s = both(2, 2 * C); near(s.space, s.time, 1e-9); });

import Kink, { piece, radiated } from '../subjects/electro/sims/kink.js';
import { brightest, lobe } from '../subjects/electro/sims/lobes.js';
/** The Liénard–Wiechert field at (X, Y), t = 0, of a charge on the y axis, found without the sim. */
function lw(pos, vel, acc, X, Y) {
  let lo = -40, hi = 0; for (let i = 0; i < 80; i++) { const s = (lo + hi) / 2; if (-s > Math.hypot(X, Y - pos(s))) lo = s; else hi = s; }
  const s = lo, R = Math.hypot(X, Y - pos(s)), nx = X / R, ny = (Y - pos(s)) / R, b = vel(s), a = acc(s), k = (1 - ny * b) ** 3;
  // n × ((n − β) × a) for β and a along y.
  const cross = nx * a, coul = (1 - b * b) / (k * R * R); return { E: [coul * nx + ny * cross / (k * R), coul * (ny - b) - nx * cross / (k * R)], rad: Math.abs(cross / (k * R)), s, R, b, a };
}
test('electro: kinked field lines run along the Liénard–Wiechert field', () => {
  const w = 3, A = .22, pos = s => A * Math.sin(w * s), vel = s => A * w * Math.cos(w * s), acc = s => -A * w * w * Math.sin(w * s);
  for (const th of [.4, 1.2, 2.3]) for (const age of [.5, 1.7, 3.1]) {
    const P = a => piece(th, pos(-a), vel(-a), a), [x0, y0] = P(age - 1e-4), [x1, y1] = P(age + 1e-4), [X, Y] = P(age), { E } = lw(pos, vel, acc, X, Y), dx = x1 - x0, dy = y1 - y0;
    near((dx * E[1] - dy * E[0]) / Math.hypot(dx, dy) / Math.hypot(...E), 0, 1e-4);
    const f = lw(pos, vel, acc, X, Y); near(Math.abs(radiated(f.a, f.b, Math.atan2(X, Y - pos(f.s)), f.R)), f.rad, 1e-9);
  }
});
test('electro: signal grows with frequency squared and vanishes along the path', () => {
  const get = p => { const s = new Kink({ run: true, ...p }); for (let i = 0; i < 600; i++) s.step(.033); return s.metrics().heard; };
  near(get({ f: 1.5 }), 1, .02); near(get({ f: 3 }), 4, .1); assert.ok(get({ ang: 0 }) < 1e-6);
});
test('electro: the lobes add up to Larmor and its relativistic form', () => {
  for (const b of [0, .5, .8]) { let s = 0; const n = 20000; for (let i = 0; i < n; i++) { const q = Math.PI * (i + .5) / n; s += lobe(q, b) * 2 * Math.PI * Math.sin(q) * Math.PI / n; } rel(s, 8 * Math.PI / 3 * (1 - b * b) ** -3, 1e-5); let m = 0; for (let q = 0; q < Math.PI; q += 1e-4) if (lobe(q, b) > lobe(m, b)) m = q; near(m, brightest(b), 2e-4); }
});

import { gamma, seen, view } from '../subjects/electro/sims/ride.js';
import { boost } from '../subjects/electro/sims/boost.js';
test('electro: the push on Dot transforms like a sideways force between all views', () => {
  for (const u of [-.6, .3, .6]) for (const v of [.2, .6]) for (const b of [0, .3, .6, .8]) {
    const m = view(u, v, b), F = u * v; // the lab force is purely magnetic
    near(m.electric + m.magnetic, F * gamma(v) / gamma(seen(v, b)), 1e-12);
    near(m.net, gamma(b) * b * u, 1e-12); // λ' = γ(λ − bI/c) with λ = 0, I = −u
  }
  near(view(.6, .6, .6).magnetic, 0, 1e-12);
});
test('electro: a boost keeps the invariant and matches the tensor', () => {
  const b = .37, g = gamma(b), L = [[g, -g * b, 0, 0], [-g * b, g, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]], E = 2, B = 1.3;
  const F = [[0, 0, -E, 0], [0, 0, -B, 0], [E, B, 0, 0], [0, 0, 0, 0]], G = L.map((r, i) => L.map((s, j) => { let t = 0; for (let m = 0; m < 4; m++) for (let n = 0; n < 4; n++) t += L[i][m] * L[j][n] * F[m][n]; return t; }));
  const [e, m] = boost(E, B, b); near(-G[0][2], e, 1e-12); near(-G[1][2], m, 1e-12); near(e * e - m * m, E * E - B * B, 1e-12);
});

import { through } from '../subjects/electro/sims/slab.js';
import { surface } from '../subjects/electro/sims/plate.js';
import { arrivals, cutoffs } from '../subjects/electro/sims/guide.js';
import { rate, TAU0 } from '../subjects/electro/sims/spiral.js';
import { push } from '../subjects/electro/sims/probe.js';
import challenges from '../subjects/electro/challenges/index.js';
test('electro: the plate carries exactly the opposite charge', () => {
  // σ = ε₀E over rings around the foot of the charge.
  let Q = 0; for (let r = .01; r < 3000; r *= 1.002) { const dr = r * .002; Q += 8.8541878e-12 * surface(r + dr / 2, { d: 5, q: 3, x0: 0 }) * 1e3 * 2 * Math.PI * (r + dr / 2) * dr / 1e4; } near(Q * 1e9, -3, .01);
});
test('electro: a metal plate passes what its sheet resistance and skin depth say', () => {
  const s = 3e7, thin = 1e-7; rel(Math.hypot(...through(1e5, thin, s)), 2 / (2 + 376.7303 * s * thin), 1e-3); // far thinner than δ
  const f = 1e6, d = Math.sqrt(2 / (4e-7 * Math.PI * s * 2 * Math.PI * f)); rel(Math.hypot(...through(f, 5 * d, s)) / Math.hypot(...through(f, 6 * d, s)), Math.E, 1e-3);
  near(Math.hypot(...through(1e9, .02, 1e-12)), 1, 1e-6); // no metal, no loss
});
test('electro: a standard waveguide and its group delay', () => {
  rel(cutoffs({ a: 22.86, b: 10.16, eps: 1 })[0], 6.557, 1e-3); // WR-90
  const f = 10, k = x => 2 * Math.PI / .299792458 * Math.sqrt(x * x - cutoffs({ a: 22.86, b: 10.16, eps: 1 })[0] ** 2), h = 1e-4; rel(arrivals(f, { a: 22.86, b: 10.16, eps: 1 })[0], (k(f + h) - k(f - h)) / (2 * h) / (2 * Math.PI), 1e-6);
});
test('electro: cyclotron cooling takes a tenth of a second at 5 T', () => {
  rel(TAU0, 1.602177e-19 ** 2 / (6 * Math.PI * 8.8541878e-12 * 9.10938e-31 * 299792458 ** 3), 1e-4); rel(1 / rate(50, { kappa: .1, gas: 0 }), .1032, 2e-3);
});
test('electro: in the parallel frame the fields line up with the size the flag wants', () => {
  const c = challenges.find(x => x.id === 'parallel-frame'), X = (a, b) => push([0, 0, 0], b, a), len = a => Math.hypot(...a), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (let i = 0; i < 50; i++) { const s = c.make(Math.random), b = c.flags[1].answer(s), n = X(s.E, s.B), v = n.map(q => q / len(n) * b), g = 1 / Math.sqrt(1 - b * b), E = s.E.map((q, j) => g * (q + X(v, s.B)[j])), B = s.B.map((q, j) => g * (q - X(v, s.E)[j])); near(len(X(E, B)), 0, 1e-9); near(len(E), c.flags[2].answer(s), 1e-9); near(dot(E, B), c.flags[0].answer(s), 1e-9); }
});
