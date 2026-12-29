import { Sim, INK, PALE, clamp, dot, headroom, rad, text } from '../../../js/core/sim.js';
import { snap } from './constants.js';

/*
 * Balls of diameter 1. One flat layer touches along both rows, which meet at `angle` (60 to 90 degrees).
 * The next layer is the same layer, slid by sx rows one way and sy the other, and resting on the balls below.
 */
export const shift = (angle, sx, sy) => [sx + sy * Math.cos(rad(angle)), sy * Math.sin(rad(angle))];
/** Height of the next layer above this one. */
export function height(angle, sx, sy) {
  let d2 = Infinity;
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const [x, y] = shift(angle, sx + i, sy + j); d2 = Math.min(d2, x * x + y * y); }
  return Math.sqrt(1 - Math.min(1, d2));
}
/** Share of space inside the balls when every layer repeats the same step. */
export const filled = (angle, sx, sy) => Math.PI / 6 / (Math.sin(rad(angle)) * height(angle, sx, sy));
/** Share of the plane covered by one flat layer. */
export const covered = angle => Math.PI / 4 / Math.sin(rad(angle));

const FOOT = 22; // a strip for the names of the two views
export default class Stack extends Sim {
  static defaults = { angle: 90, sx: .5, sy: .5 };
  static controls = {
    angle: { type: 'range', label: 'Angle between the rows', min: 60, max: 90, step: 1, fmt: v => `${v}°` },
    sx: { type: 'range', label: 'Slide the dark layer along one row', min: 0, max: 1, step: 1 / 60, fmt: v => v.toFixed(2) },
    sy: { type: 'range', label: 'Slide it along the other row', min: 0, max: 1, step: 1 / 60, fmt: v => v.toFixed(2) },
  };
  init() { this.t = 0; }
  step(dt) { this.t += dt; }
  metrics() { const { angle, sx, sy } = this.p; return { angle, sx, sy, z: height(angle, sx, sy), fill: filled(angle, sx, sy) }; }
  readout() { const m = this.metrics(); return [['Space filled', `${(m.fill * 100).toFixed(1)}%`], ['Layer height', `${m.z.toFixed(2)} balls`]]; }
  geo(w, h) { const top = headroom(h), H = h - top - FOOT, D = clamp(H / 3.5, 42, 118); return { top, H, D, W: w * .64 }; }
  drag(px, py, w, h, start) {
    const { D } = this.geo(w, h), { angle, sx, sy } = this.p;
    if (start) this.grab = [px, py, sx, sy];
    if (!this.enabled?.includes('sx')) return;
    const y = -(py - this.grab[1]) / D / Math.sin(rad(angle)), x = (px - this.grab[0]) / D - y * Math.cos(rad(angle)), wrap = v => snap(v < 0 ? v + Math.ceil(-v) : v > 1 ? v - Math.floor(v) : v, 1 / 60);
    this.set({ sx: wrap(this.grab[2] + x), sy: wrap(this.grab[3] + y) });
  }
  draw(c, w, h) {
    const { top, H, D, W } = this.geo(w, h), { angle } = this.p, { z } = this.metrics(), cx = W * .48, cy = top + H * .52, at = (i, j, k = 0) => { const [x, y] = shift(angle, i + k * this.p.sx, j + k * this.p.sy); return [cx + x * D, cy - y * D]; };
    c.save(); c.beginPath(); c.rect(0, top, W, H); c.clip();
    c.lineWidth = 4; c.strokeStyle = INK;
    for (let i = -8; i <= 8; i++) for (let j = -5; j <= 5; j++) { const [x, y] = at(i, j); if (x < -D || x > W + D || y < top - D || y > top + H + D) continue; c.fillStyle = PALE; c.beginPath(); c.arc(x, y, D / 2 - 2, 0, Math.PI * 2); c.fill(); c.stroke(); }
    // The upper layer: a small raft, so the balls underneath stay visible.
    for (const [i, j] of [[-1, 0], [0, 0], [-1, -1], [0, -1]]) { const [x, y] = at(i, j, 1); dot(c, x, y, D / 2 - 2, { alpha: .88, blink: (this.t + i + 2 * j + 9) % 5 > 4.85 }); }
    c.restore();
    c.fillStyle = INK; c.fillRect(W, top, 4, H);
    // The same layers from the side, six deep. A lower tower means a tighter stack.
    const X = W + 4, ww = w - X, r = Math.min(H * .92 / 6.2, ww / 3.3) / 2, base = top + H - Math.max(5, H * .03);
    c.save(); c.beginPath(); c.rect(X, top, ww, H); c.clip();
    for (let k = 0; k < 6; k++) { const s = (k * shift(angle, this.p.sx, this.p.sy)[0]) % 1; for (let i = -3; i <= 4; i++) { const x = X + ww / 2 + (i + s) * 2 * r, y = base - r - k * z * 2 * r; if (x + r < X || x - r > w) continue; c.beginPath(); c.arc(x, y, r - 1.5, 0, Math.PI * 2); c.fillStyle = k % 2 ? INK : '#fff'; c.fill(); c.lineWidth = 3; c.stroke(); } }
    const y = base - 2 * r * (1 + 5 * z); c.fillStyle = INK; c.fillRect(X, y - 3, ww, 3);
    c.restore();
    c.fillStyle = INK; c.fillRect(0, top + H, w, 2); c.fillRect(W, top + H, 4, FOOT);
    text(c, w < 500 ? 'from above, next layer dark' : 'seen from above, next layer dark', W / 2, h - 10, { size: 13 }); text(c, w < 500 ? 'from the side' : 'the pile from the side', X + ww / 2, h - 10, { size: 13 });
  }
}
