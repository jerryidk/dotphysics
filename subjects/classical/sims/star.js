import { Sim, INK, PALE, TAU, clamp, disc, headroom, text } from '../../../js/core/sim.js';
import { num, trace } from './kit.js';

/** Eccentric anomaly from Kepler's equation E − e sin E = M. */
export function anomaly(M, e) { let E = M + e * Math.sin(M); for (let i = 0; i < 30; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); return E; }
export const period = ({ M, a }) => Math.sqrt(a ** 3 / M); // years, for solar masses and AU
/** Position in AU, seen from the middle of the plate. */
export function place(t, s) { const E = anomaly(TAU * (t / period(s) + s.t0), s.e), x = s.a * Math.cos(E), y = s.a * Math.sqrt(1 - s.e ** 2) * Math.sin(E), c = Math.cos(s.rot), d = Math.sin(s.rot); return [x * c - y * d + s.ox, x * d + y * c + s.oy]; }
const MAX = 20, STEP = .02, HALF = 6.4;

/** A star photographed again and again. What it circles gives no light. */
export default class Star extends Sim {
  static defaults = { t: 0, run: false, secret: { M: 6, a: 4, e: .5, rot: .6, t0: .1, ox: .5, oy: -.4 } };
  static controls = {
    run: { type: 'toggle', label: 'Photograph on every date' },
    t: { type: 'range', label: 'Date', min: 0, max: MAX, step: STEP, fmt: v => `${v.toFixed(2)} years` },
  };
  init() { this.seen = new Map(); this.clock = 0; }
  changed(c) { if (c.secret) this.seen.clear(); this.look(); }
  look() { this.seen.set(Math.round(this.p.t / STEP), place(this.p.t, this.p.secret)); }
  step(dt) { this.clock += dt; if (!this.p.run) return; this.wait = (this.wait ?? 0) + dt * 1.6; while (this.wait > STEP) { this.wait -= STEP; this.p.t = this.p.t >= MAX - 1e-9 ? 0 : Math.round(this.p.t / STEP + 1) * STEP; this.look(); } }
  readout() { const [x, y] = place(this.p.t, this.p.secret); return [['Date', `${this.p.t.toFixed(2)} yr`], ['x, y in AU', `${num(x)}, ${num(y)}`]]; }
  drag(px, py, w) { this.set({ t: Math.round(clamp((px / w - .06) / .88, 0, 1) * MAX / STEP) * STEP }); }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, bar = h - 28, S = bar - 20 - top, cx = w / 2, cy = top + S / 2, u = S / 2 / HALF, X = x => cx + x * u, Y = y => cy - y * u, wx = Math.min(w * .47 / u, 14);
    c.fillStyle = INK; c.fillRect(cx - wx * u, top, 2 * wx * u, S);
    c.fillStyle = 'rgba(255,255,255,.14)'; for (let k = -12; k <= 12; k += 2) { if (Math.abs(k) < wx) c.fillRect(X(k) - .5, top, 1, S); if (Math.abs(k) < HALF) c.fillRect(cx - wx * u, Y(k) - .5, 2 * wx * u, 1); }
    trace(c, [[X(-wx) + 12, Y(-HALF) - 14], [X(-wx) + 12 + 2 * u, Y(-HALF) - 14]], { width: 3, color: '#fff' }); text(c, '2 AU', X(-wx) + 20 + 2 * u, Y(-HALF) - 14, { size: 13, fill: '#fff', align: 'left' });
    for (const [x, y] of this.seen.values()) disc(c, X(x), Y(y), clamp(S * .006, 1.3, 2.4), 'rgba(255,255,255,.7)');
    const [x, y] = place(this.p.t, this.p.secret), r = clamp(S * .028, 5, 10); disc(c, X(x), Y(y), r, '#fff'); for (let i = 0; i < 4; i++) { const f = i * TAU / 8; trace(c, [[X(x) - Math.cos(f) * r * 1.9, Y(y) - Math.sin(f) * r * 1.9], [X(x) + Math.cos(f) * r * 1.9, Y(y) + Math.sin(f) * r * 1.9]], { width: 1.5, color: '#fff' }); }
    c.fillStyle = PALE; c.fillRect(w * .06, bar - 4, w * .88, 8); disc(c, w * (.06 + .88 * this.p.t / MAX), bar, 9); for (const k of [0, 5, 10, 15, 20]) text(c, k === 20 ? '20 yr' : String(k), w * (.06 + .88 * k / MAX), bar + 17, { size: 13 });
  }
}
