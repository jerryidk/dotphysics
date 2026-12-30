import { Sim, INK, PALE, TAU, clamp, disc, dot, headroom, rad } from '../../../js/core/sim.js';
import { num, tag } from './kit.js';

/*
 * The field lines of a charge that moves along one straight line, with c = 1. A piece of line that
 * left the charge at time s has since moved straight out at speed c. Its direction n is fixed in
 * the charge's own frame, and aberration turns it into our frame. This is exact for straight-line motion.
 */
export const aim = (th, b) => { const d = 1 + b * Math.cos(th); return [Math.sin(th) * Math.sqrt(1 - b * b) / d, (Math.cos(th) + b) / d]; };
/** Where the piece emitted at (0, y) with speed b, an age ago, is now. */
export const piece = (th, y, b, age) => { const [nx, ny] = aim(th, b); return [age * nx, y + age * ny]; };
/** The part of the field that acceleration makes, at distance R in direction ang from the axis. */
export const radiated = (acc, b, ang, R) => acc * Math.sin(ang) / ((1 - b * Math.cos(ang)) ** 3 * R);
const DT = 1 / 60, KEEP = 520, AMP = .18, W0 = 1.5, PACE = 1.5, LINES = 20, COAST = .4, SNAP = 2, DIST = 1.72, JUMP = .5;

export default class Kink extends Sim {
  static defaults = { run: false, f: W0, ang: 90, ear: false, snap: false, coast: false };
  static controls = {
    kick: { type: 'action', label: 'Jump' },
    run: { type: 'toggle', label: 'Keep shaking' },
    f: { type: 'range', label: 'How fast the charge shakes', min: 1, max: 4, step: .05, fmt: v => `${(v / W0).toFixed(2)}× as fast` },
    ang: { type: 'range', label: 'Direction of the receiver', min: 0, max: 180, step: 2, fmt: v => `${v}° from the line of motion` },
  };
  init() { this.clock = 0; this.t = 0; this.ph = 0; this.reset(); }
  reset() { this.y = -JUMP / 2; this.v = 0; this.from = this.to = this.y; this.kickAt = null; this.count = 0; this.peak = 0; this.last = []; if (this.p.run || this.p.coast) this.y = this.from = this.to = 0; this.hist = Array.from({ length: KEEP }, () => [this.y, 0, 0]); this.acc = 0; }
  // Set by a lesson, the shaking has already filled the picture. By the learner's switch, it starts now.
  // snap: stopped shortly after a jump. coast: steady motion, now and ever before.
  changed(c) { if (c.run || c.snap || c.coast) this.reset(); if (c.run && this.p.run && !this.enabled?.includes('run')) for (let i = 0; i < 360; i++) this.tick(); if (c.snap && this.p.snap) { this.act('kick'); while (this.t - this.kickAt < SNAP) this.tick(); } }
  begin(c) { if (c.includes('kick')) this.reset(); }
  get busy() { return this.kickAt !== null && this.t - this.kickAt < 4; }
  warm() { this.set({ run: true }); this.p.f = 3; for (let i = 0; i < 300; i++) this.tick(); }
  act(k) { if (k !== 'kick' || (this.kickAt !== null && this.t - this.kickAt < 1.2)) return; this.from = this.y; this.to = -Math.sign(this.y) * JUMP / 2; this.kickAt = this.t; this.count++; }
  tick() {
    this.t += DT; if (this.p.coast) { this.y = this.t * COAST % 3.2 - 1.6; this.v = COAST; this.hist = Array.from({ length: KEEP }, (_, i) => [this.y - COAST * i * DT, COAST, 0]); this.sig = this.peak = 0; return; } let y = this.y, v = 0, a = 0;
    if (this.p.run) { const w = this.p.f; this.ph += w * DT; y = AMP * Math.sin(this.ph); v = AMP * w * Math.cos(this.ph); a = -AMP * w * w * Math.sin(this.ph); }
    else if (this.kickAt !== null) { // a smooth jump: speed sin² shaped, peak 0.8 c
      const d = this.to - this.from, T = Math.abs(d) * 2 / .8, s = clamp((this.t - this.kickAt) / T, 0, 1); y = this.from + d * (s - Math.sin(TAU * s) / TAU); v = d / T * (1 - Math.cos(TAU * s)); a = d / T * TAU / T * Math.sin(TAU * s) * (s < 1 ? 1 : 0);
    }
    this.y = y; this.v = v; this.hist.unshift([y, v, a]); this.hist.length = KEEP;
    this.sig = this.heard(); this.last.unshift(Math.abs(this.sig)); this.last.length = Math.min(this.last.length, Math.ceil(TAU / (this.p.run ? this.p.f : 1.5) / DT)); this.peak = Math.max(...this.last);
  }
  step(dt) { this.clock += dt; if (this.p.snap) return; for (this.acc += dt * PACE; this.acc > DT; this.acc -= DT) this.tick(); }
  /** What the receiver gets now: from the moment whose news has just arrived. */
  heard() { const an = rad(this.p.ang), X = DIST * Math.sin(an), Y = DIST * Math.cos(an); for (let i = 0; i < KEEP; i++) { const [y, v, a] = this.hist[i], R = Math.hypot(X, Y - y); if (i * DT >= R) return radiated(a, v, Math.atan2(X, Y - y), R) * DIST / (AMP * W0 * W0); } return 0; }
  metrics() { return { ...this.p, count: this.count, reach: this.kickAt === null ? 0 : this.t - this.kickAt, heard: this.peak, wave: TAU / this.p.f }; }
  readout() { if (this.p.coast) return [['Speed of the charge', `${COAST.toFixed(2)} c`], ['Change of speed', 'none']]; return this.p.ear || this.p.run ? [['Signal received', num(this.peak, 1)], ['Receiver’s direction', `${this.p.ang}°`]] : [['News has travelled', this.kickAt === null ? '–' : `${Math.min(9.9, this.t - this.kickAt).toFixed(1)} light-s`], ['The charge', this.v > 1e-9 || this.v < -1e-9 ? 'jumping' : 'at rest']]; }
  geo(w, h) { const top = headroom(h), H = h - top; return { u: Math.min(w / 5.2, H / 4.1), x: w / 2, y: top + H / 2 }; }
  drag(px, py, w, h) { if (!this.enabled?.includes('ang')) return; const { x, y } = this.geo(w, h); this.set({ ang: Math.round(Math.atan2(Math.abs(px - x), y - py) * 90 / Math.PI) * 2 }); }
  draw(c, w, h) {
    const { u, x, y } = this.geo(w, h), top = headroom(h); c.save(); c.beginPath(); c.rect(0, top - 6, w, h); c.clip();
    if (!this.p.run && this.kickAt !== null) { disc(c, x, y - u * this.from, u * (this.t - this.kickAt), PALE); }
    const far = Math.hypot(w, h) / u; c.strokeStyle = INK; c.lineWidth = clamp(u * .03, 2, 3.4); c.lineJoin = 'round'; c.beginPath();
    for (let k = 0; k < LINES; k++) {
      const th = TAU * (k + .5) / LINES; c.moveTo(x, y - u * this.y);
      for (let i = 0; i < KEEP; i++) { const [hy, hv] = this.hist[i], age = i * DT, [X, Y] = piece(th, hy, hv, age); c.lineTo(x + u * X, y - u * Y); if (age > far) break; }
      // Older than memory: the charge was at rest there.
      const [hy, hv] = this.hist[KEEP - 1], [X, Y] = piece(th, hy, hv, far + KEEP * DT); c.lineTo(x + u * X, y - u * Y);
    }
    c.stroke(); c.restore();
    if (this.p.run || this.p.ear) {
      const an = rad(this.p.ang), X = x + u * DIST * Math.sin(an), Y = y - u * DIST * Math.cos(an), r = clamp(u * .16, 10, 20);
      c.strokeStyle = INK; c.lineWidth = 3; c.setLineDash([1, 9]); c.lineCap = 'round'; c.beginPath(); c.arc(x, y, u * DIST, -Math.PI / 2, Math.PI / 2); c.stroke(); c.setLineDash([]); c.lineCap = 'butt';
      disc(c, X, Y, r * 1.35, '#fff'); c.lineWidth = 4; c.stroke(); disc(c, X, Y, r * 1.15 * clamp(Math.abs(this.sig) / 2.5, 0, 1) ** .5); tag(c, 'receiver', X + r * 1.35 + 34, clamp(Y, top + 10, h - 12), { size: w < 500 ? 11 : 14, w });
    }
    if (this.p.snap) tag(c, 'kink', x + u * 1.3, y, { size: w < 500 ? 12 : 15 });
    const r = clamp(u * .15, 11, 24); if (!this.p.run && this.kickAt !== null) { c.strokeStyle = INK; c.lineWidth = 3; c.setLineDash([3, 6]); c.beginPath(); c.arc(x, y - u * this.from, r, 0, TAU); c.stroke(); c.setLineDash([]); }
    dot(c, x, y - u * this.y, r, { ly: clamp(-this.v * 3, -1, 1), blink: this.clock % 4 > 3.85 });
  }
}
