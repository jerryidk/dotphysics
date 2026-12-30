import { Sim, INK, TAU, clamp, disc, dot, headroom, lerp } from '../../../js/core/sim.js';
import { num, tag } from './kit.js';

/*
 * The potential around long electrodes, seen as the height of a stretched sheet. Each free cell
 * relaxes to the average of its four neighbours, which solves Laplace's equation on the grid.
 */
export const NX = 61, NY = 41, CX = 30, CY = 20;
const POSTS = [[16, 0], [-16, 0], [0, 11], [0, -11]], SHEET = '#c6e5ff';
export class Grid {
  constructor() { this.v = new Float64Array(NX * NY); this.fixed = new Uint8Array(NX * NY); }
  /** list: [x, y, radius, volts, hollow] around the centre. The rim is always at 0 V. */
  electrodes(list) {
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i, rim = !i || !j || i === NX - 1 || j === NY - 1; this.fixed[k] = rim ? 1 : 0; if (rim) this.v[k] = 0;
      for (const [x, y, r, V, hollow] of list) { const d = Math.hypot(i - CX - x, j - CY - y); if (d <= r && !(hollow && d < r - 1.5)) { this.fixed[k] = 1; this.v[k] = V; } }
    }
  }
  /** One sweep. Returns the largest change. w > 1 only makes it settle faster. */
  sweep(w = 1.85) {
    const { v, fixed } = this; let most = 0;
    for (let j = 1; j < NY - 1; j++) for (let i = 1, k = j * NX + 1; i < NX - 1; i++, k++) if (!fixed[k]) { const d = (v[k - 1] + v[k + 1] + v[k - NX] + v[k + NX]) / 4 - v[k]; v[k] += w * d; if (Math.abs(d) > most) most = Math.abs(d); }
    return most;
  }
  at(x, y) { const X = clamp(x + CX, 0, NX - 1.001), Y = clamp(y + CY, 0, NY - 1.001), i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j, k = j * NX + i, { v } = this; return lerp(lerp(v[k], v[k + 1], a), lerp(v[k + NX], v[k + NX + 1], a), b); }
  slope(x, y) { return [(this.at(x + 1, y) - this.at(x - 1, y)) / 2, (this.at(x, y + 1) - this.at(x, y - 1)) / 2]; }
}

export default class Sheet extends Sim {
  static defaults = { a: 1, b: 1, lean: false, cage: false, dot: true, hold: false };
  static controls = {
    a: { type: 'range', label: 'Left and right posts', min: -1, max: 1, step: .05, fmt: v => `${num(v * 100, 0)} V` },
    b: { type: 'range', label: 'Front and back posts', min: -1, max: 1, step: .05, fmt: v => `${num(v * 100, 0)} V` },
    lean: { type: 'toggle', label: 'Make the left post the opposite of the right one' },
    cage: { type: 'toggle', label: 'Put the charge inside a metal ring' },
    mess: { type: 'action', label: 'Crumple the sheet' },
  };
  init() { this.g = new Grid(); this.t = 0; this.escapes = 0; this.runs = 0; this.slow = 0; }
  changed(c) { if (c.hold && this.x !== undefined) this.drop(); if (c.a || c.b || c.lean || c.cage) { this.lay(); if (this.t === 0) for (let i = 0; i < 300; i++) this.g.sweep(); if (c.cage || c.lean) this.drop(); } if (!this.x && this.x !== 0) { this.lay(); for (let i = 0; i < 300; i++) this.g.sweep(); this.drop(); } }
  lay() { const { a, b, lean, cage } = this.p, V = [a, lean ? -a : a, b, b]; this.posts = POSTS.map(([x, y], i) => [x, y, 1.6, V[i]]); this.g.electrodes([...this.posts, ...(cage ? [[0, 0, 7.6, .3, true]] : [])]); }
  begin(c) { this.escapes = 0; this.runs = 0; this.slow = 0; this.drop(); }
  drop() { this.x = 1.4; this.y = -.9; this.still = 0; this.out = 0; }
  act(k) { if (k !== 'mess') return; const { v, fixed } = this.g; for (let n = 0; n < NX * NY; n++) if (!fixed[n]) v[n] = clamp(v[n] + (Math.random() - .5) * 2.4, -1, 1); this.slow = 1; }
  get busy() { return this.slow > 0; }
  step(dt) {
    this.t += dt;
    if (this.slow) { const d = Math.max(this.g.sweep(1), this.g.sweep(1), this.g.sweep(1.6)); this.left = d; if (d < 4e-4) { this.slow = 0; this.runs++; } return; }
    for (let i = 0; i < 12; i++) this.g.sweep();
    if (!this.p.dot || this.p.hold) return;
    if (this.out) { this.out += dt; if (this.out > 1.1) this.drop(); return; }
    // Dot slides with friction: along the steepest way down, with a small jiggle that finds every exit.
    const [gx, gy] = this.g.slope(this.x, this.y), s = Math.hypot(gx, gy), v = 16 * s / (s + .012);
    this.x -= gx / (s || 1) * v * dt; this.y -= gy / (s || 1) * v * dt;
    if (v < 1.2) this.still += dt; else { this.still = 0; const j = Math.sqrt(dt) * .5; this.x += (Math.random() - .5) * j; this.y += (Math.random() - .5) * j; }
    if (Math.abs(this.x) > CX - 1.5 || Math.abs(this.y) > CY - 1.5 || this.posts.some(([x, y]) => Math.hypot(this.x - x, this.y - y) < 2.6)) { this.out = .001; this.escapes++; }
  }
  field() { const s = this.g.slope(this.x, this.y); return Math.hypot(...s) * 100; }
  metrics() { return { ...this.p, escapes: this.escapes, still: this.still, runs: this.runs, field: this.field(), centre: this.g.at(0, 0) * 100 }; }
  readout() { return this.p.dot ? [['Voltage at the charge', `${num(this.g.at(this.x, this.y) * 100, 0)} V`], ['Field (slope) there', num(this.field(), 1)]] : [['Voltage in the middle', `${num(this.g.at(0, 0) * 100, 1)} V`], ['Sheet', this.slow ? 'settling' : 'at rest']]; }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, tall = H > w * .6, A = tall ? H * .2 : H * .3, y0 = top + (tall ? H * .3 : H * .34), y1 = top + (tall ? H * .8 : H * .8), { v } = this.g;
    const at = (i, j, V) => { const f = j / (NY - 1), s = lerp(.76, 1, f) * w * .94 / (NX - 1); return [w / 2 + (i - CX) * s, lerp(y0, y1, f ** 1.12) - V * A, s]; };
    c.lineJoin = 'round'; c.strokeStyle = INK;
    const r = clamp(w * .024, 9, 17), ball = () => { const [x, y] = at(this.x + CX, this.y + CY, this.g.at(this.x, this.y)), [gx] = this.g.slope(this.x, this.y); dot(c, x, y - r * .9, r, { lx: clamp(-gx * 40, -1, 1), blink: this.t % 4 > 3.85 }); };
    for (let j = 0; j < NY; j += 2) {
      const path = () => { c.beginPath(); for (let i = 0; i < NX; i++) { const [x, y] = at(i, j, v[j * NX + i]); if (i) c.lineTo(x, y); else c.moveTo(x, y); } };
      const [xa] = at(0, j, 0), [xb, yb] = at(NX - 1, j, 0); path(); c.lineTo(xb, yb + A * 1.12); c.lineTo(xa, yb + A * 1.12); c.closePath(); c.fillStyle = SHEET; c.fill();
      path(); c.lineWidth = j && j < NY - 1 ? 1.6 : 5; c.stroke();
      for (const [x, y, , V] of this.posts) if (CY + y - ((CY + y) % 2) === j) { const [px, py] = at(x + CX, y + CY, V), R = clamp(w * .02, 8, 14); disc(c, px, py, R); disc(c, px, py, R * .55, V > .02 ? '#fff' : V < -.02 ? INK : SHEET); if (V < -.02) { c.fillStyle = '#fff'; c.fillRect(px - R * .5, py - 1.5, R, 3); } }
      if (this.p.dot && !this.p.cage && Math.floor((this.y + CY) / 2) * 2 === j) ball();
    }
    const sign = V => `${V > .004 ? '+' : ''}${num(V * 100, 0)} V`, names = () => { for (const [x, y, , V] of this.posts) { const [px, py] = at(x + CX, y + CY, V); tag(c, sign(V), px, py + (y > 0 && V >= 0 ? 1 : -1) * (clamp(w * .02, 8, 14) + 10), { size: w < 500 ? 11 : 14, w }); } const [zx, zy] = at(4, NY - 1, 0); tag(c, 'rim 0 V', zx, zy + 13, { size: w < 500 ? 11 : 14, w }); };
    if (!this.p.cage) { names(); return; }
    c.lineWidth = clamp(w * .012, 5, 9); c.beginPath(); for (let i = 0; i < 60; i++) { const t = TAU * i / 60, [x, y] = at(CX + 7 * Math.cos(t), CY + 7 * Math.sin(t), .3); c.lineTo(x, y); } c.closePath(); c.stroke(); if (this.p.dot) ball(); names(); const [rx, ry] = at(CX + 5, CY + 5, .3); tag(c, 'ring', rx + 14, ry + 12, { size: w < 500 ? 11 : 14 });
  }
}
