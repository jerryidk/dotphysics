import { Sim, INK, PALE, TAU, clamp, disc, dot, headroom, rad, text } from '../../../js/core/sim.js';
import { charge, num, tag } from './kit.js';

/*
 * Long charged rods seen end on, so the field falls as 1/r and this flat picture is exact.
 * All rods sit on one line. Then the flux function has the same steps around each of them, and
 * lines drawn at half steps can be counted: LINES per unit of charge, without rounding.
 */
export const LINES = 16;
export const field = (qs, x, y) => { let ex = 0, ey = 0; for (const [q, a] of qs) { const dx = x - a, r2 = dx * dx + y * y || 1e-9; ex += q * dx / r2; ey += q * y / r2; } return [ex, ey]; };
export const radius = (size, wob, a) => size * (1 + wob * (.34 * Math.cos(3 * a + .6) + .2 * Math.sin(5 * a)));

/** Follows the field from every rod. Each path starts and ends exactly on a rod, or leaves the picture. */
export function trace(qs, X = 8, Y = 7) {
  const out = [];
  for (const [q, a] of qs) {
    const n = Math.round(LINES * Math.abs(q)), s = Math.sign(q);
    for (let k = 0; k < n; k++) {
      const t = TAU * (k + .5) / n, p = [[a, 0]]; let x = a + .1 * Math.cos(t), y = .1 * Math.sin(t), hit = null;
      for (let i = 0; i < 600 && !hit && Math.abs(x) < X && Math.abs(y) < Y; i++) {
        p.push([x, y]);
        const h = .07, [ax, ay] = field(qs, x, y), m = s / (Math.hypot(ax, ay) || 1), [bx, by] = field(qs, x + ax * m * h / 2, y + ay * m * h / 2), l = s / (Math.hypot(bx, by) || 1);
        x += bx * l * h; y += by * l * h;
        hit = qs.find(([o, b]) => o * s < 0 && Math.hypot(x - b, y) < .1);
      }
      if (hit) { if (s < 0) continue; p.push([hit[1], 0]); } else p.push([x, y]);
      out.push(s > 0 ? p : p.reverse());
    }
  }
  return out;
}
/** The surface integral itself, summed over n small pieces. Total charge 1 gives 1. */
export function integral(qs, { cx, cy, size, wob }, n = 4000) {
  let s = 0; const P = i => { const a = TAU * i / n, r = radius(size, wob, a); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  for (let i = 0; i < n; i++) { const [x0, y0] = P(i), [x1, y1] = P(i + 1), [ex, ey] = field(qs, (x0 + x1) / 2, (y0 + y1) / 2); s += ex * (y1 - y0) - ey * (x1 - x0); }
  return s / TAU;
}

export default class Flux extends Sim {
  static defaults = { lx: -1.2, ly: 0, size: 1, wob: 0, x1: -1.2, q2: 0, x2: 2.4, tilt: 0, veil: false, loop: true, ball: false, plate: false, earth: false };
  static controls = {
    size: { type: 'range', label: 'Size of the loop', min: .4, max: 1.9, step: .01, fmt: v => `${v.toFixed(1)}×` },
    wob: { type: 'range', label: 'Shape of the loop', min: 0, max: 1, step: .01, fmt: v => (v < .05 ? 'round' : v < .6 ? 'bumpy' : 'wild') },
    lx: { type: 'range', label: 'Loop, left to right', min: -3.4, max: 3.4, step: .05, fmt: v => v.toFixed(1).replace('-', '−') },
    ly: { type: 'range', label: 'Loop, up and down', min: -1.6, max: 1.6, step: .05, fmt: v => v.toFixed(1).replace('-', '−') },
    x2: { type: 'range', label: 'Place of the other charge', min: -3, max: 3, step: .05, fmt: v => v.toFixed(1).replace('-', '−') },
    q2: { type: 'range', label: 'The other charge', min: -3, max: 3, step: 1, fmt: v => (v > 0 ? `+${v}` : String(v).replace('-', '−')) },
  };
  init() { this.t = 0; this.begin(); }
  begin() { this.seen = { size: [this.p.size, this.p.size], wob: [this.p.wob, this.p.wob] }; }
  changed() { for (const k in this.seen) this.seen[k] = [Math.min(this.seen[k][0], this.p[k]), Math.max(this.seen[k][1], this.p[k])]; this.count = null; }
  step(dt) { this.t += dt; }
  // ball: two spheres around Dot. plate: a charge and its image. earth: a negatively charged globe.
  get rods() { return [[this.p.earth ? -1 : 1, this.p.x1], ...(this.p.q2 ? [[this.p.q2, this.p.x2]] : [])]; }
  crossings() {
    if (this.count) return this.count;
    const { p } = this, key = [p.x1, p.q2, p.x2, p.earth].join();
    if (key !== this.key) { this.key = key; this.lines = trace(this.rods); }
    const c = Math.cos(rad(p.tilt)), s = Math.sin(rad(p.tilt)), cx = p.lx * c + p.ly * s, cy = -p.lx * s + p.ly * c; // loop centre in the rods' own frame
    const inside = ([x, y]) => { const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy); return r < p.size * 1.55 && r < radius(p.size, p.wob, Math.atan2(dy, dx) + rad(p.tilt)); };
    const out = [], into = [];
    for (const l of this.lines) for (let i = 1, was = inside(l[0]); i < l.length; i++) { const is = inside(l[i]); if (is !== was) (is ? into : out).push([(l[i][0] + l[i - 1][0]) / 2, (l[i][1] + l[i - 1][1]) / 2]); was = is; }
    const holds = this.rods.reduce((a, [q, x]) => a + (inside([x, 0]) ? q : 0), 0);
    return this.count = { out, into, holds };
  }
  metrics() { const { out, into, holds } = this.crossings(); return { ...this.p, out: out.length, into: into.length, net: out.length - into.length, holds, span: this.seen.size[1] - this.seen.size[0] + this.seen.wob[1] - this.seen.wob[0] }; }
  readout() { const m = this.metrics(), n = ['Net count', String(m.net).replace('-', '−')]; if (this.p.plate) return [['Charge above the plate', 'q'], ['Its image below', '−q']]; if (!this.p.loop) return [[this.p.ball ? 'Charge of the ball' : 'Charge', '+1'], ['Lines drawn', String(LINES)]]; return this.p.veil ? [n] : [['Lines out', String(m.out)], ['Lines in', String(m.into)], n]; }
  geo(w, h) { const top = headroom(h), H = h - top; return { u: Math.min(w / 7.4, H / 3.9), x: w / 2, y: top + H / 2 }; }
  drag(px, py, w, h) { const { u, x, y } = this.geo(w, h), q = v => Math.round(v * 20) / 20; this.set({ lx: q(clamp((px - x) / u, -3.4, 3.4)), ly: q(clamp((y - py) / u, -1.6, 1.6)) }); }
  draw(c, w, h) {
    const { u, x, y } = this.geo(w, h), { p } = this, a = rad(p.tilt), C = Math.cos(a), S = Math.sin(a), at = ([X, Y]) => [x + u * (X * C - Y * S), y - u * (X * S + Y * C)], { out, into } = this.crossings();
    const loop = () => { c.beginPath(); for (let i = 0; i <= 180; i++) { const t = TAU * i / 180, r = u * radius(p.size, p.wob, t); c.lineTo(x + u * p.lx + r * Math.cos(t), y - u * p.ly - r * Math.sin(t)); } c.closePath(); };
    if (p.veil) { c.fillStyle = INK; const t = headroom(h); c.fillRect(0, t, w, h - t); loop(); c.fillStyle = '#fff'; c.fill(); return; }
    c.save(); c.beginPath(); c.rect(0, headroom(h) - 8, w, h); c.clip();
    if (p.loop) { loop(); c.fillStyle = PALE; c.fill(); }
    if (p.plate) { c.fillStyle = PALE; c.fillRect(0, y, w, h - y); }
    c.strokeStyle = INK; c.lineWidth = 2; c.lineJoin = 'round'; c.beginPath();
    for (const l of this.lines) { c.moveTo(...at(l[0])); for (let i = 1; i < l.length; i += i < 40 || l.length - i < 4 ? 1 : 4) c.lineTo(...at(l[i])); c.lineTo(...at(l.at(-1))); }
    c.stroke();
    // One arrowhead per line, a little way out from its start, or before its end if it comes from outside the picture.
    c.fillStyle = INK; for (const l of this.lines) { const i = this.rods.some(([, a]) => l[0][0] === a && l[0][1] === 0) ? Math.min(l.length - 2, 24) : Math.max(0, l.length - 26), [x0, y0] = at(l[i]), [x1, y1] = at(l[i + 1]), g = Math.atan2(y1 - y0, x1 - x0); c.beginPath(); for (const [d, k] of [[0, 8], [2.5, 6], [-2.5, 6]]) c.lineTo(x0 + k * Math.cos(g + d), y0 + k * Math.sin(g + d)); c.fill(); }
    c.restore(); c.strokeStyle = INK;
    if (p.loop) {
      loop(); c.lineWidth = 5; c.stroke();
      for (const q of out) { disc(c, ...at(q), 6); disc(c, ...at(q), 3.6, '#fff'); }
      for (const q of into) disc(c, ...at(q), 6);
    }
    const r = clamp(u * .26, 11, 26), [dx, dy] = at([p.x1, 0]), [ox, oy] = at([p.x2, 0]), R = r * (.8 + .16 * Math.abs(p.q2));
    if (p.earth) { disc(c, dx, dy, u * .8, '#fff'); c.lineWidth = 4; c.beginPath(); c.arc(dx, dy, u * .8, 0, TAU); c.stroke(); text(c, 'Earth', dx, dy, { size: clamp(u * .3, 13, 24) }); return; }
    const big = { size: w < 500 ? 12 : 15 };
    if (p.ball) for (const [k, s] of [[.8, '1 m'], [1.6, '2 m']]) { c.lineWidth = 4; c.beginPath(); c.arc(dx, dy, u * k, 0, TAU); c.stroke(); tag(c, s, dx, dy + u * k, big); }
    if (p.plate) { c.fillStyle = INK; c.fillRect(0, y - 3, w, 6); tag(c, 'metal plate, 0 V', w * .8, y, { ...big, w }); tag(c, 'charge q', dx + r + 40, dy, big); tag(c, 'image −q', ox + r + 40, oy, big); }
    else if (!p.ball) { tag(c, '+1', dx, dy - r - 11, big); if (p.q2 && Math.abs(ox - dx) > 34) tag(c, num(p.q2, 0).replace(/^(?=\d)/, '+'), ox, oy - R - 11, big); }
    dot(c, ...at([p.x1, 0]), r, { blink: this.t % 4 > 3.85, lx: p.q2 ? Math.sign(p.x2 - p.x1) * .8 : 0 });
    if (p.q2) charge(c, ox, oy, R, p.q2);
  }
}
