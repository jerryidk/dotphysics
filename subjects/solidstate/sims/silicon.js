import { Sim, INK, PALE, clamp, disc, dot, headroom, lerp, text } from '../../../js/core/sim.js';
import { KB_EV } from './constants.js';

/*
 * Silicon with full ionisation of the added atoms, good between about 200 and 600 K. Densities per cm³.
 * Mobilities: standard fits at 300 K, falling as T^-2.3.
 */
export const ATOMS = 5e22;
export const gap = T => 1.17 - 4.73e-4 * T * T / (T + 636);
export const Nc = T => 2.86e19 * (T / 300) ** 1.5, Nv = T => 3.1e19 * (T / 300) ** 1.5;
export const ni = T => Math.sqrt(Nc(T) * Nv(T)) * Math.exp(-gap(T) / (2 * KB_EV * T));
/** Electrons and holes from neutrality, n - p = Nd - Na, and np = ni². */
export function carriers(T, Nd, Na) { const d = Math.abs(Nd - Na) / 2, i = ni(T), big = d + Math.hypot(d, i), small = i * i / big; return Nd >= Na ? [big, small] : [small, big]; }
export const mobility = (N, T, hole) => (hole ? 44.9 + 425.6 / (1 + (N / 2.23e17) ** .719) : 68.5 + 1345.5 / (1 + (N / 9.2e16) ** .711)) * (T / 300) ** -2.3;
/** Conductivity in 1/(Ω cm). */
export function conduct(T, Nd, Na) { const [n, p] = carriers(T, Nd, Na), N = Nd + Na; return 1.602e-19 * (n * mobility(N, T, false) + p * mobility(N, T, true)); }
/** The sliders count in tenths of a power of ten: 0 is none, 10 is one in a billion, 40 is one in a million. */
export const share = v => (v ? 10 ** (v / 10 - 10) : 0);
const say = v => { if (!v) return 'none'; const s = 1 / share(v), [d, name] = s >= 9.99e8 ? [1e9, 'billion'] : s >= 9.99e5 ? [1e6, 'million'] : [1e3, 'thousand'], q = s / d; return `1 in ${q >= 9.95 ? Math.round(q) : +q.toFixed(1)} ${name}`; };
const nice = r => (r < 10 ? r.toFixed(1) : r < 999.5 ? String(Math.round(r)) : r < 9.995e5 ? `${+(r / 1e3).toPrecision(2)} thousand` : `${+(r / 1e6).toPrecision(2)} million`);

export default class Silicon extends Sim {
  static defaults = { don: 0, acc: 0, T: 300 };
  static controls = {
    don: { type: 'range', label: 'Phosphorus atoms', min: 0, max: 60, step: 1, fmt: say },
    acc: { type: 'range', label: 'Boron atoms', min: 0, max: 60, step: 1, fmt: say },
    T: { type: 'range', label: 'Temperature', min: 250, max: 600, step: 5, fmt: v => `${v} K, ${v - 273} °C` },
  };
  init() { this.t = 0; this.q = Array.from({ length: 60 }, (_, i) => ({ x: (i * .618) % 1, y: (Math.sin(i * 12.9898 + 4) * 43758.5453 % 1 + 1) % 1, vx: 0, vy: 0 })); }
  metrics() { const { don, acc, T } = this.p, Nd = ATOMS * share(don), Na = ATOMS * share(acc), [n, p] = carriers(T, Nd, Na); return { don, acc, T, n, p, times: conduct(T, Nd, Na) / conduct(300, 0, 0) }; }
  step(dt) {
    this.t += dt;
    this.q.forEach((e, i) => { const s = i % 2 ? 1 : -1; e.vx += (Math.random() - .5) * dt * 3; e.vy += (Math.random() - .5) * dt * 3; e.vx *= 1 - 3 * dt; e.vy *= 1 - 3 * dt; e.x = (e.x + (e.vx + s * .06) * dt + 1) % 1; e.y = clamp(e.y + e.vy * dt, .03, .97); });
  }
  readout() { return [['Conducts, vs pure silicon at 27 °C', `${nice(this.metrics().times)}×`]]; }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, m = this.metrics(), foot = clamp(H * .24, 40, 92), area = H - foot, s = clamp(Math.min(w / 8, area / 3.4), 36, 88), r = s * .2;
    c.save(); c.beginPath(); c.rect(0, top, w, area); c.clip();
    // The crystal, drawn flat: every atom holds four neighbours with two electrons each.
    c.strokeStyle = PALE; c.lineWidth = s * .07; c.beginPath(); for (let y = top + s * .5; y < top + area + s; y += s) for (const d of [-1, 1]) { c.moveTo(0, y + d * s * .07); c.lineTo(w, y + d * s * .07); } for (let x = s * .5; x < w + s; x += s) for (const d of [-1, 1]) { c.moveTo(x + d * s * .07, top); c.lineTo(x + d * s * .07, h); } c.stroke();
    const cols = Math.ceil(w / s) + 1, rows = Math.ceil(area / s) + 1, total = Math.max(1, Math.floor(w / s)) * Math.max(1, Math.floor(area / s)), P = Math.ceil(this.p.don / 12), B = Math.ceil(this.p.acc / 12);
    const mark = {}; for (let k = 0; k < P + B; k++) { const a = Math.floor(((k + .5) * .618 % 1) * total), W = Math.max(1, Math.floor(w / s)); let z = a; while (mark[`${z % W},${Math.floor(z / W)}`]) z = (z + 1) % total; mark[`${z % W},${Math.floor(z / W)}`] = k % 2 === 0 ? (Math.floor(k / 2) < P && !(k / 2 >= P) ? 'P' : 'B') : (Math.floor(k / 2) < B ? 'B' : 'P'); }
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const X = (i + .5) * s, Y = top + (j + .5) * s, k = mark[`${i},${j}`]; c.lineWidth = Math.max(2, s * .045); c.strokeStyle = INK; c.beginPath(); c.arc(X, Y, k ? r * 1.35 : r, 0, Math.PI * 2); c.fillStyle = k === 'B' ? INK : k ? '#fff' : '#d8d05a'; c.fill(); c.stroke(); if (k) text(c, k, X, Y + 1, { size: Math.max(13, r * 1.5), fill: k === 'B' ? '#fff' : INK, weight: 700 }); }
    // Free electrons run one way, holes the other. Their number is on a log scale.
    const count = v => clamp(Math.round((Math.log10(Math.max(v, 1)) - 8) * 2.4), 0, 30), n = count(m.n), p = count(m.p), R = clamp(s * .19, 8, 17);
    this.q.forEach((e, i) => { const hole = i % 2 === 0, k = i >> 1; if (k >= (hole ? p : n)) return; const X = e.x * (w + 4 * R) - 2 * R, Y = top + e.y * area; if (hole) { disc(c, X, Y, R * .95, INK); disc(c, X, Y, R * .95 - 3, '#d8d05a'); text(c, '+', X, Y, { size: R * 1.5, weight: 700 }); } else dot(c, X, Y, R, { lx: 1, blink: (this.t + i) % 5 > 4.85 }); });
    c.restore();
    // The meter: powers of ten.
    const y0 = top + area, x0 = w * .06, x1 = w * .94, X = v => lerp(x0, x1, clamp((Math.log10(v) + 1) / 9, 0, 1)), y = y0 + foot * .42;
    c.fillStyle = PALE; c.fillRect(0, y0, w, foot); c.fillStyle = INK; c.fillRect(0, y0, w, 3); c.fillRect(x0, y - 1, x1 - x0, 3);
    for (const [v, s1] of [[1, 'pure, 27 °C'], [1e3, '1,000×'], [1e6, 'a million×']]) { c.fillStyle = INK; c.fillRect(X(v) - 1, y - 8, 3, 16); text(c, s1, X(v), y + clamp(foot * .32, 17, 28), { size: 13 }); }
    disc(c, X(m.times), y, clamp(foot * .2, 8, 17)); disc(c, X(m.times), y, clamp(foot * .2, 8, 17) * .5, '#fff');
  }
}
