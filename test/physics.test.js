import './seed.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { intensity, visibility } from '../subjects/quantum/sims/slits.js';
import { through } from '../subjects/quantum/sims/filters.js';
import { speedSpread } from '../subjects/quantum/sims/uncertain.js';
import { wavelength, colourName } from '../subjects/quantum/sims/box.js';
import { Wave, transmission } from '../subjects/quantum/sims/tunnel.js';
import { winChance, agree } from '../subjects/quantum/sims/twins.js';
import { total } from '../subjects/quantum/sims/phasor.js';
import { overlap } from '../subjects/quantum/sims/project.js';
import { psi } from '../subjects/quantum/sims/shoot.js';
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not near ${b}`);

test('watching erases the dark stripes', () => {
  const dark = 1 / (2 * .9 * 4);
  near(intensity(dark, 4, 0), 0);
  assert.ok(intensity(dark, 4, 1) > .4);
  near(visibility(.8), .6);
});
test('a third filter lets light through', () => {
  near(through({ on: false, last: 90 }), 0);
  near(through({ on: true, mid: 45, last: 90 }), .25);
});
test('the uncertainty product is one half', () => near(1.3 * speedSpread(1.3), .5));
test('smaller boxes glow bluer', () => {
  assert.equal(colourName(wavelength(8.2 / 2)), 'Red');
  assert.equal(colourName(wavelength(4.9 / 2)), 'Green');
  assert.equal(colourName(wavelength(3.8 / 2)), 'Blue');
});
test('the wave solver conserves probability', () => {
  const w = new Wave(.5, 1.5);
  while (w.t < 105) w.step();
  near(w.sum(-1, 1e9), 1, 1e-6);
});
test('tunnelling agrees with the textbook formula and falls with thickness', () => {
  // Plane-wave formula averaged over the packet's momentum spread.
  const exact = (w, h) => {
    const a = w / .195, V = h / 2; let s = 0, n = 0;
    for (let k = .7; k <= 1.3; k += .002) {
      const E = k * k / 2, g = Math.exp(-2 * (81) * (k - 1) ** 2), d = V - E, q = Math.sqrt(2 * Math.abs(d)) * a;
      const f = d > 0 ? Math.sinh(q) ** 2 : Math.sin(q) ** 2;
      s += g / (1 + V * V * f / (4 * E * Math.abs(d))); n += g;
    }
    return s / n;
  };
  for (const [w, h] of [[.2, 1.5], [.4, 1.5], [.6, 1.5], [.4, 2]]) {
    const got = transmission(w, h), want = exact(w, h);
    assert.ok(Math.abs(got - want) < .03 + want * .08, `${w} ${h}: ${got} vs ${want}`);
  }
  assert.ok(transmission(.8, 1.5) < transmission(.4, 1.5) / 4);
});
test('entanglement beats 75% and stops at 85.4%', () => {
  near(winChance(0, 0), .75);
  near(winChance(22.5, -22.5), Math.cos(Math.PI / 8) ** 2);
  let best = 0;
  for (let a = -45; a <= 45; a += .5) for (let b = -45; b <= 45; b += .5) best = Math.max(best, winChance(a, b));
  near(best, .853553, 1e-5);
  near(agree(0, 90), 0);
});
test('the maths simulations agree with their formulas', () => {
  for (const phi of [0, 60, 180, 300]) { const z = total(phi); near(z.re ** 2 + z.im ** 2, 2 + 2 * Math.cos(phi * Math.PI / 180)); }
  near(overlap(0, 60) ** 2, .25);
  for (const n of [1, 2, 3]) near(psi(n * n, 1), 0);
  assert.ok(Math.abs(psi(5, 1)) > .5);
});
