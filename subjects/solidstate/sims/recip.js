import { Sim, INK, PALE, clamp, disc, dot, headroom, rad, text } from '../../../js/core/sim.js';

const TAU = Math.PI * 2, B = .3;
/** Real vectors in nm: the first along x, the second of length B at angle gamma. */
export const real = (a, gamma) => [[a, 0], [B * Math.cos(rad(gamma)), B * Math.sin(rad(gamma))]];
/** Reciprocal vectors with a_i · b_j = 2π δ_ij, in 1/nm. */
export function reciprocal([[ax, ay], [bx, by]]) { const v = ax * by - ay * bx; return [[TAU * by / v, -TAU * bx / v], [-TAU * ay / v, TAU * ax / v]]; }
/** |S| for an atom of strength 1 at the corner and one of strength f in the middle of the cell. */
export const structure = (h, k, f) => { const p = Math.PI * (h + k); return Math.hypot(1 + f * Math.cos(p), f * Math.sin(p)); };

export default class Recip extends Sim {
  static defaults = { a: .3, gamma: 90, f: 0 };
  static controls = {
    a: { type: 'range', label: 'Spacing a₁ of the atoms', min: .2, max: .6, step: .01, fmt: v => `${v.toFixed(2)} nm` },
    gamma: { type: 'range', label: 'Angle between a₁ and a₂', min: 60, max: 90, step: 1, fmt: v => `${v}°` },
    f: { type: 'range', label: 'Strength of a second atom in the middle', min: 0, max: 1, step: .01, fmt: v => v.toFixed(2) },
  };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  metrics() { const { a, gamma, f } = this.p, [b1, b2] = reciprocal(real(a, gamma)); return { a, gamma, f, b1: Math.hypot(...b1), b2: Math.hypot(...b2), odd: structure(1, 0, f) / (1 + f) }; }
  readout() { const m = this.metrics(); return [['a₁', `${m.a.toFixed(2)} nm`], ['b₁', `${m.b1.toFixed(1)} nm⁻¹`]]; }
  drag(px, py, w, h) { if (px < w / 2 && this.enabled?.includes('a')) this.set({ a: clamp(Math.round((px - w * .1) / (Math.min(w / 2, h - headroom(h)) / 1.05) * 100) / 100, .2, .6) }); }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, half = w / 2, { a, gamma, f } = this.p, A = real(a, gamma), G = reciprocal(A), side = Math.min(half, H), foot = 22;
    const arrow = (x, y, X, Y, col = INK) => { const q = Math.atan2(Y - y, X - x), k = 15; c.strokeStyle = c.fillStyle = col; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y); c.lineTo(X - Math.cos(q) * k * .8, Y - Math.sin(q) * k * .8); c.stroke(); c.beginPath(); c.moveTo(X, Y); c.lineTo(X - Math.cos(q - .5) * k, Y - Math.sin(q - .5) * k); c.lineTo(X - Math.cos(q + .5) * k, Y - Math.sin(q + .5) * k); c.fill(); };
    // Left: atoms. Right, on ink: where the waves go.
    c.save(); c.beginPath(); c.rect(0, top, half, H - foot); c.clip();
    const u = side / 1.05, x0 = w * .1, y0 = top + Math.min(H * .74, H - foot - 24), R = u * .045, at = (i, j) => [x0 + (i * A[0][0] + j * A[1][0]) * u, y0 - (i * A[0][1] + j * A[1][1]) * u];
    c.fillStyle = PALE; c.beginPath(); for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) c.lineTo(...at(i, j)); c.fill();
    for (let i = -8; i <= 12; i++) for (let j = -5; j <= 9; j++) { const [X, Y] = at(i, j), [P, Q] = at(i + .5, j + .5); disc(c, X, Y, R); if (f) { disc(c, P, Q, R * Math.sqrt(f) + 2); disc(c, P, Q, R * Math.sqrt(f) - 1, '#fff'); } }
    for (const [X, Y] of [at(1, 0), at(0, 1)]) { const L = Math.hypot(X - x0, Y - y0), k = 1 - (R + 1) / L; arrow(x0, y0, x0 + (X - x0) * k, y0 + (Y - y0) * k); }
    const name = (s, x, y, X, Y, side, fill) => { const L = Math.hypot(X - x, Y - y), q = Math.min(L * .3, 24), k = 13; text(c, s, x + (X - x) / L * q - (Y - y) / L * k * side, y + (Y - y) / L * q + (X - x) / L * k * side, { size: 14, fill }); };
    if (!f || u * B > 90) { name('a₁', x0, y0, ...at(1, 0), 1, INK); name('a₂', x0, y0, ...at(0, 1), -1, INK); }
    c.restore();
    c.fillStyle = INK; c.fillRect(half, top, half, H);
    c.save(); c.beginPath(); c.rect(half, top, half, H - foot); c.clip();
    const v = side / 78, cx = half + half / 2, cy = top + (H - foot) / 2, big = clamp(side * .034, 5, 14), to = (i, j) => [cx + (i * G[0][0] + j * G[1][0]) * v, cy - (i * G[0][1] + j * G[1][1]) * v];
    for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) { const [X, Y] = to(i, j), s = structure(i, j, f) / (1 + f); if (i || j) { if (s > .02) disc(c, X, Y, big * s, '#fff'); else { c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.5; c.beginPath(); c.arc(X, Y, big * .6, 0, TAU); c.stroke(); } } }
    const S = '#7cc4ff'; arrow(cx, cy, ...to(1, 0), S); arrow(cx, cy, ...to(0, 1), S); name('b₁', cx, cy, ...to(1, 0), 1, S); name('b₂', cx, cy, ...to(0, 1), -1, S); dot(c, cx, cy, big * 1.25, { fill: '#fff', eye: INK });
    c.restore();
    text(c, half < 300 ? 'atoms' : 'crystal lattice: atoms, distances in nm', 10, h - 11, { size: 13, align: 'left' }); text(c, half < 300 ? 'reciprocal lattice: spots' : 'reciprocal lattice: spots, distances in nm⁻¹', half + half / 2, h - 11, { size: 13, fill: '#fff' });
  }
}
