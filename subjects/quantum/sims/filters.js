import { Sim, INK, dialAngle, dot, filter, headroom, pct, rad, text } from '../../../js/core/sim.js';

/** Malus: chance that light polarised at `from` passes a filter at `to`. */
export const pass = (from, to) => Math.cos(rad(to - from)) ** 2;
export const through = ({ on, mid, last }) => (on ? pass(0, mid) * pass(mid, last) : pass(0, last));

export default class Filters extends Sim {
  static defaults = { on: false, mid: 0, last: 0 };
  static controls = {
    on: { type: 'toggle', label: 'Middle filter' },
    mid: { type: 'range', label: 'Middle filter angle', min: 0, max: 90, step: 1, fmt: v => `${v}°` },
    last: { type: 'range', label: 'Last filter angle', min: 0, max: 90, step: 1, fmt: v => `${v}°` },
  };
  init() { this.ph = []; this.acc = 0; this.t = 0; }
  /** Photons that already passed a filter show its old angle, so drop them when it turns. */
  changed(c) { const from = c.on !== undefined || c.mid !== undefined ? 1 : c.last !== undefined ? 2 : 9; this.ph = this.ph?.filter(p => p.n < from) ?? []; }
  step(dt) {
    this.t += dt;
    for (this.acc += dt * 26; this.acc > 1; this.acc--) this.ph.push({ x: 0, y: Math.random() * 2 - 1, a: 0, n: 0 });
    for (const p of this.ph) {
      if (p.dead) { p.dead += dt * 4; continue; }
      p.x += dt * .42;
      if (p.n === 0 && p.x >= .4) { p.n = 1; if (this.p.on) this.meet(p, this.p.mid); }
      if (!p.dead && p.n === 1 && p.x >= .7) { p.n = 2; this.meet(p, this.p.last); }
    }
    this.ph = this.ph.filter(p => p.x < 1.05 && !(p.dead > 1));
  }
  meet(p, angle) { if (Math.random() < pass(p.a, angle)) p.a = angle; else p.dead = .01; }
  metrics() { return { through: through(this.p), ...this.p }; }
  readout() { return [['Light getting through', pct(through(this.p))]]; }
  geo(w, h) {
    const top = headroom(h), H = h - top - 56, cy = top + H * .5, r = Math.min(w * .155, H * .44);
    return { cy, r, x: u => w * (.11 + u * .89) };
  }
  drag(px, py, w, h, start) {
    const { cy, x } = this.geo(w, h), mx = x(.4), lx = x(.7);
    const can = this.enabled ?? ['mid', 'last'];
    if (start) this.grab = this.p.on && can.includes('mid') && (Math.abs(px - mx) < Math.abs(px - lx) || !can.includes('last')) ? 'mid' : can.includes('last') ? 'last' : null;
    if (this.grab) this.set({ [this.grab]: Math.round(dialAngle(px, py, this.grab === 'mid' ? mx : lx, cy, 0, 90)) });
  }
  draw(c, w, h) {
    const { cy, r, x } = this.geo(w, h);
    const bolts = behind => {
      c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = 4;
      for (const p of this.ph) {
        if (behind !== undefined && behind !== p.n) continue;
        const px = x(p.x), py = cy + p.y * r * .62, L = Math.max(7, r * .2);
        c.globalAlpha = p.dead ? Math.max(0, 1 - p.dead) : 1;
        const s = Math.sin(rad(p.a)), k = Math.cos(rad(p.a));
        c.beginPath(); c.moveTo(px - s * L, py + k * L); c.lineTo(px + s * L, py - k * L); c.stroke();
      }
      c.globalAlpha = 1;
    };
    bolts(2);
    filter(c, x(.7), cy, r, this.p.last, { squash: .72 });
    bolts(1);
    if (this.p.on) filter(c, x(.4), cy, r, this.p.mid, { squash: .72 });
    else {
      c.save(); c.translate(x(.4), cy); c.scale(.72, 1); c.setLineDash([3, 10]); c.lineWidth = 3; c.strokeStyle = INK; c.globalAlpha = .4;
      c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); c.restore();
    }
    bolts(0);
    const ly = cy + r + 32;
    const small = { size: w < 500 ? 12 : 14 };
    if (this.p.on) { text(c, `${this.p.mid}°`, x(.4), ly, { size: 17 }); text(c, 'middle filter', x(.4), ly + 20, small); }
    text(c, `${this.p.last}°`, x(.7), ly, { size: 17 }); text(c, this.p.on ? 'last filter' : 'filter', x(.7), ly + 20, small);
    text(c, '0°', x(.15), ly, { size: 17 }); text(c, 'photons', x(.15), ly + 20, small);
    dot(c, w * .075, cy, Math.min(26, r * .55), { lx: 1, blink: this.t % 5 > 4.85 });
  }
}
