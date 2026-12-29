import { Sim, INK, PALE, binomial, disc, dot, due, headroom, lerp, text } from '../../../js/core/sim.js';

/** Outcomes for a live bomb in the arm reached with chance R. A dud never clicks the dark port. */
export const outcomes = (R, live) => (live ? { boom: R, dark: R * (1 - R), bright: (1 - R) ** 2 } : { boom: 0, dark: 0, bright: 1 });

/** A Mach–Zehnder interferometer with an object in one arm (Elitzur and Vaidman). */
export default class Bomb extends Sim {
  static defaults = { R: .5, live: true, run: false };
  static controls = {
    fire: { type: 'action', label: 'Send one photon' },
    run: { type: 'toggle', label: 'Keep sending' },
    live: { type: 'toggle', label: 'Live bomb in the upper path' },
    R: { type: 'range', label: 'Chance R of taking the upper path', min: .02, max: .9, step: .01, fmt: v => v.toFixed(2) },
  };
  init() { this.n = { boom: 0, dark: 0, bright: 0 }; this.fly = null; this.last = null; this.t = 0; }
  changed(c) { if (c.R || c.live) this.init(); }
  pick() { const o = outcomes(this.p.R, this.p.live); let q = Math.random(); for (const k in o) if ((q -= o[k]) < 0) return k; return 'bright'; }
  act(k) { if (k === 'fire' && !this.fly) this.fly = { u: 0, end: this.pick() }; }
  step(dt) {
    this.t += dt;
    if (this.fly && (this.fly.u += dt * 1.1) >= 1) { this.n[this.fly.end]++; this.last = { end: this.fly.end, at: this.t }; this.fly = null; }
    if (this.p.run) {
      const k = due(this, 700, dt), o = outcomes(this.p.R, this.p.live), a = binomial(k, o.boom), b = binomial(k - a, o.dark / (1 - o.boom));
      this.n.boom += a; this.n.dark += b; this.n.bright += k - a - b;
      if (!this.fly) this.act('fire');
    }
  }
  readout() { return [['Exploded', this.n.boom.toLocaleString('en')], ['Dark port', this.n.dark.toLocaleString('en')], ['Bright port', this.n.bright.toLocaleString('en')]]; }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, x0 = w * .24, x1 = w * .74, y0 = top + H * .26, y1 = top + H * .78, r = Math.min(20, H * .055);
    c.strokeStyle = INK; c.lineWidth = 3; c.globalAlpha = .5; c.setLineDash([2, 9]); c.lineCap = 'round';
    c.beginPath(); c.moveTo(12, y1); c.lineTo(x1, y1); c.lineTo(x1, top + 14); c.moveTo(x0, y1); c.lineTo(x0, y0); c.lineTo(w - 20, y0); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    const plate = (x, y, solid) => { c.save(); c.translate(x, y); c.rotate(-Math.PI / 4); c.fillStyle = solid ? INK : PALE; c.fillRect(-28, -6, 56, 12); c.lineWidth = 3; c.strokeRect(-28, -6, 56, 12); c.restore(); };
    plate(x0, y1); plate(x1, y0); plate(x0, y0, true); plate(x1, y1, true);
    const xb = (x0 + x1) / 2, hot = this.last?.end === 'boom' && this.t - this.last.at < .35;
    if (this.p.live) { disc(c, xb, y0, 22); c.lineWidth = 4; c.beginPath(); c.moveTo(xb + 13, y0 - 17); c.quadraticCurveTo(xb + 24, y0 - 34, xb + 34, y0 - 26); c.stroke(); disc(c, xb + 35, y0 - 26, 5, '#fff'); if (hot) { c.globalAlpha = .6; disc(c, xb, y0, 60, '#fff'); c.globalAlpha = 1; } }
    else { c.lineWidth = 4; c.setLineDash([4, 7]); c.beginPath(); c.arc(xb, y0, 22, 0, 7); c.stroke(); c.setLineDash([]); text(c, 'dud', xb, y0); }
    const lit = k => this.last?.end === k && this.t - this.last.at < .35;
    c.fillStyle = lit('bright') ? '#fff' : PALE; c.fillRect(w - 30, y0 - 22, 24, 44); c.fillStyle = lit('dark') ? '#fff' : PALE; c.fillRect(x1 - 22, top - 2, 44, 20);
    text(c, 'bright port', w - 8, y0 + 38, { align: 'right' }); text(c, 'dark port', x1 + 30, top + 10, { align: 'left' });
    if (this.fly) {
      const u = this.fly.u, end = this.fly.end, seg = Math.min(4, u * 5), leg = Math.floor(seg), v = seg - leg, g = { alpha: .8 };
      // One photon, both paths, until something records where it is.
      if (leg === 0) dot(c, lerp(12, x0, v), y1, r, { lx: 1 });
      else if (leg === 1) { dot(c, x0, lerp(y1, y0, v), r, { ...g, alpha: .25 + .6 * this.p.R, ly: -1 }); dot(c, lerp(x0, (x0 + x1) / 2, v), y1, r, { ...g, alpha: .9 - .6 * this.p.R, lx: 1 }); }
      else if (leg === 2) { if (!(end === 'boom' && v > .5)) { dot(c, lerp(x0, xb, Math.min(1, v * 1.2)), y0, r, { alpha: .25 + .6 * this.p.R, lx: 1 }); dot(c, lerp(xb, x1, v), y1, r, { alpha: .9 - .6 * this.p.R, lx: 1 }); } }
      else if (end !== 'boom') { if (leg === 3) { dot(c, x1, lerp(y1, y0, v), r, { ly: -1 }); if (!this.p.live) dot(c, lerp(xb, x1, v), y0, r, { alpha: .5, lx: 1 }); } else end === 'dark' ? dot(c, x1, lerp(y0, top + 10, v), r, { ly: -1 }) : dot(c, lerp(x1, w - 22, v), y0, r, { lx: 1 }); }
    } else dot(c, 26, y1, r, { lx: 1, blink: this.t % 4 > 3.85 });
  }
}
