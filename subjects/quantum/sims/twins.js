import { Sim, INK, PALE, calm, clamp, dialAngle, disc, dot, filter, headroom, lerp, pct, rad, text } from '../../../js/core/sim.js';

/** Chance that entangled photons give the same result at filters `a` and `b`. */
export const agree = (a, b) => Math.cos(rad(a - b)) ** 2;

const ALICE = [0, 45];
/** The CHSH game. Answers must match, except when both coins are 1. */
export const winChance = (b0, b1) =>
  (agree(ALICE[0], b0) + agree(ALICE[0], b1) + agree(ALICE[1], b0) + 1 - agree(ALICE[1], b1)) / 4;

export default class Twins extends Sim {
  static defaults = { mode: 'pair', diff: 30, b0: 0, b1: 0, run: false };
  static controls = {
    pair: { type: 'action', label: 'Send a pair' },
    run: { type: 'toggle', label: 'Keep sending' },
    diff: { type: 'range', label: 'Right filter angle', min: 0, max: 90, step: 1, fmt: v => `${v}°` },
    b0: { type: 'range', label: 'Bob’s angle on heads', min: -45, max: 45, step: .5, fmt: v => `${v}°` },
    b1: { type: 'range', label: 'Bob’s angle on tails', min: -45, max: 45, step: .5, fmt: v => `${v}°` },
  };
  init() { this.n = 0; this.good = 0; this.log = []; this.t = 0; this.flight = null; this.coin = [0, 0]; this.last = null; this.acc = 0; }
  changed(c) { if (c.diff || c.b0 || c.b1 || c.mode) { this.n = this.good = 0; this.log = []; this.last = null; } }
  begin(c) { if (c.includes('pair')) this.init(); }
  act(k) { if (k === 'pair' && !this.flight) this.launch(); }
  launch() { this.coin = this.p.mode === 'game' ? [+(Math.random() < .5), +(Math.random() < .5)] : [0, 0]; this.flight = 0; this.last = null; }
  angles() { return this.p.mode === 'game' ? [ALICE[this.coin[0]], this.coin[1] ? this.p.b1 : this.p.b0] : [0, this.p.diff]; }
  settle() {
    const [a, b] = this.angles(), left = Math.random() < .5, same = Math.random() < agree(a, b);
    const ok = this.p.mode === 'game' && this.coin[0] && this.coin[1] ? !same : same;
    this.n++; if (ok) this.good++;
    this.last = { left, right: same ? left : !left, ok };
    this.log.push(ok); if (this.log.length > 60) this.log.shift();
  }
  step(dt) {
    this.t += dt;
    if (this.flight !== null && (this.flight += dt * (this.p.run ? 2.4 : 1.4)) >= 1) { this.settle(); this.flight = null; this.rest = 0; }
    if (this.p.run) {
      if (this.flight === null && (this.rest = (this.rest ?? 1) + dt) > .22) this.launch();
      // Many more pairs are measured off stage, so the tally settles quickly.
      const seen = this.coin, last = this.last;
      for (this.acc += dt * 90; this.acc > 1; this.acc--) { if (this.p.mode === 'game') this.coin = [+(Math.random() < .5), +(Math.random() < .5)]; this.settle(); }
      this.coin = seen; this.last = last;
    }
  }
  metrics() { return { n: this.n, rate: this.n ? this.good / this.n : 0, exact: this.p.mode === 'game' ? winChance(this.p.b0, this.p.b1) : agree(0, this.p.diff), ...this.p }; }
  readout() {
    return [[this.p.mode === 'game' ? 'Rounds won' : 'Same result', this.n ? `${(100 * this.good / this.n).toFixed(this.n > 500 ? 1 : 0)}%` : '–'], [this.p.mode === 'game' ? 'Rounds' : 'Pairs', this.n.toLocaleString('en')]];
  }
  geo(w, h) { const top = headroom(h), H = h - top, r = Math.min(w * .125, H * .2, 92); return { top, H, r, cy: top + H * .36, ax: Math.max(r + 18, w * .19), bx: w - Math.max(r + 18, w * .19) }; }
  drag(px, py, w, h, start) {
    const g = this.geo(w, h);
    if (start) this.grab = px > w / 2;
    if (!this.grab) return;
    if (this.p.mode === 'pair') this.set({ diff: Math.round(dialAngle(px, py, g.bx, g.cy, 0, 90)) });
    else this.set({ [this.coin[1] ? 'b1' : 'b0']: Math.round(dialAngle(px, py, g.bx, g.cy, -45, 45)) });
  }
  draw(c, w, h) {
    const { top, H, r, cy, ax, bx } = this.geo(w, h), cx = w / 2, game = this.p.mode === 'game', [a, b] = this.angles();
    c.save(); c.setLineDash([2, 10]); c.lineCap = 'round'; c.lineWidth = 3; c.strokeStyle = INK; c.globalAlpha = .5;
    c.beginPath(); c.moveTo(ax, cy); c.lineTo(bx, cy); c.stroke(); c.restore();
    filter(c, ax, cy, r, a); filter(c, bx, cy, r, b);
    const rr = clamp(r * .32, 12, 24);
    if (this.flight !== null) {
      const u = this.flight;
      dot(c, lerp(cx - rr, ax, u), cy, rr, { lx: -1 }); dot(c, lerp(cx + rr, bx, u), cy, rr, { lx: 1 });
    } else { dot(c, cx - rr * 1.05, cy, rr, { lx: .8, blink: this.t % 4 > 3.85 }); dot(c, cx + rr * 1.05, cy, rr, { lx: -.8, blink: this.t % 4 > 3.85 }); }
    const say = (x, v, side) => {
      // On a low stage the results go beside the filters, clear of the bar.
      const low = h < 300, px = low ? x + (side ? -1 : 1) * (r + 34) : x, y = low ? cy : cy + r + 30, half = low ? 27 : 34, deg = `${side ? b : a}°`;
      text(c, game ? `${side ? 'Bob' : 'Alice'}: ${this.coin[side] ? 'tails' : 'heads'}, ${deg}` : `${side ? 'right' : 'left'} filter, ${deg}`, x, cy - r - 20, { size: w < 500 ? 13 : 14 });
      if (!this.last) return;
      c.fillStyle = v ? INK : '#fff'; c.beginPath(); c.roundRect(px - half, y - 16, half * 2, 32, 16); c.fill();
      text(c, v ? 'Pass' : 'Block', px, y, { size: 14, fill: v ? '#fff' : INK });
    };
    say(ax, this.last?.left, 0); say(bx, this.last?.right, 1);

    const pad = Math.max(16, w * .06), bw = w - pad * 2, by = top + H * .86;
    if (game) {
      const rate = this.n ? this.good / this.n : 0, X = v => pad + bw * v;
      c.fillStyle = PALE; c.beginPath(); c.roundRect(pad, by, bw, 24, 12); c.fill();
      c.fillStyle = INK; c.beginPath(); c.roundRect(pad, by, Math.max(24, bw * rate), 24, 12); c.fill();
      c.fillStyle = INK; c.fillRect(X(.75) - 2, by - 14, 4, 14); c.fillStyle = '#fff'; c.fillRect(X(.75) - 2, by, 4, 24);
      text(c, 'best plan made in advance: 75%', Math.min(X(.75), w - 112), by - 24, { size: 13 });
    } else {
      const n = 60, s = bw / n;
      this.log.forEach((ok, i) => { c.fillStyle = ok ? INK : 'rgba(255,255,255,.85)'; c.fillRect(pad + i * s, by, Math.max(2, s - 2), 24); });
      if (this.n) text(c, 'black: same result, white: different', cx, by - 18, { size: 14 });
    }
  }
}
