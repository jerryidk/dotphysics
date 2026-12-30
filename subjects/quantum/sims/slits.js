import { Sim, INK, PALE, TAU, clamp, disc, dot, headroom, text, calm } from '../../../js/core/sim.js';

const sinc = u => (Math.abs(u) < 1e-6 ? 1 : Math.sin(Math.PI * u) / (Math.PI * u));

/** How clearly the stripes survive when you know the path with certainty `watch` (V² + D² = 1). */
export const visibility = watch => Math.sqrt(1 - watch * watch);

/** Chance of landing at x (-1..1), relative to the brightest point. */
export const intensity = (x, gap, watch) =>
  sinc(x * 1.05) ** 2 * (1 + visibility(watch) * Math.cos(TAU * gap * x * .9)) / 2;

export default class Slits extends Sim {
  static defaults = { gap: 4, watch: 0, stream: false, landed: 0 };
  static controls = {
    fire: { type: 'action', label: 'Fire one' },
    stream: { type: 'toggle', label: 'Keep firing' },
    gap: { type: 'range', label: 'Distance between the slits', min: 1.5, max: 6, step: .1, fmt: v => `${Math.round(v * 10)} µm` },
    watch: { type: 'range', label: 'How well the detector records the path', min: 0, max: 1, step: .01, fmt: v => `${Math.round(v * 100)}%` },
  };
  init() { this.hits = []; this.shots = []; this.total = 0; this.t = 0; this.acc = 0; }
  /** `landed` puts that many marks on the screen at once, so that a question about the pattern can show it. */
  changed(c) {
    if (c.gap || c.watch) { this.hits = []; this.total = 0; this.shots = []; }
    while (this.total < this.p.landed) { this.land(); this.hits.at(-1).age = 1; }
  }
  sample() {
    for (;;) {
      const x = Math.random() * 2 - 1;
      if (Math.random() < intensity(x, this.p.gap, this.p.watch)) return x;
    }
  }
  land() {
    this.total++;
    if (this.hits.length < 5000) this.hits.push({ x: this.sample(), y: Math.random(), age: 0 });
  }
  act(k) { if (k === 'fire') this.shots.push({ t: 0, side: Math.random() < .5 ? -1 : 1 }); }
  begin(c) { this.p.landed = 0; if (c.includes('fire')) this.init(); }
  warm() { while (this.total < 700) this.land(); }
  step(dt) {
    this.t += dt;
    for (const s of this.shots) if ((s.t += dt / 1.1) >= 1) this.land();
    this.shots = this.shots.filter(s => s.t < 1);
    if (this.p.stream) for (this.acc += dt * 150; this.acc > 1; this.acc--) this.land();
    for (let i = this.hits.length - 1; i >= 0 && this.hits[i].age < 1; i--) this.hits[i].age += dt * 5;
  }
  metrics() {
    return { total: this.total, gap: this.p.gap, watch: this.p.watch, vis: visibility(this.p.watch), band: 60 / this.p.gap };
  }
  readout() {
    const m = this.metrics(), out = [['Landed', m.total.toLocaleString('en')]];
    if (this.show === 'watch') out.push(['Path known', `${Math.round(m.watch * 100)}%`], ['Stripes left', `${Math.round(m.vis * 100)}%`]);
    else if (this.show === 'gap') out.push(['Stripe spacing', `${Math.round(m.band)} mm`]);
    return out;
  }
  draw(c, w, h) {
    const top = headroom(h), pad = Math.max(16, w * .06), sw = w - pad * 2;
    const bottom = top + (h - top) * .46, wall = top + (h - top) * .72, src = h - Math.min(38, h * .08);
    const cx = w / 2, g = this.p.gap * Math.min(10, w * .016), hole = 7, r = Math.min(20, h * .045);

    c.fillStyle = PALE;
    c.beginPath(); c.roundRect(pad, top, sw, bottom - top, 14); c.fill();

    const ring = (x, y, rad, alpha, y0, y1) => {
      if (alpha <= .01 || rad <= 0) return;
      c.save(); c.beginPath(); c.rect(0, y0, w, y1 - y0); c.clip();
      c.globalAlpha = alpha; c.strokeStyle = INK; c.lineWidth = 2.5;
      c.beginPath(); c.arc(x, y, rad, 0, TAU); c.stroke(); c.restore();
    };
    const below = src - wall, above = wall - bottom, V = visibility(this.p.watch);
    if (this.p.stream) {
      const f = calm() ? .5 : (this.t * 1.6) % 1, gapPx = 18;
      for (let i = 0; (i + f) * gapPx < below + g; i++) ring(cx, src, (i + f) * gapPx + r, .5, wall, h);
      for (const s of [-1, 1]) for (let i = 0; (i + f) * gapPx < above * 1.25; i++)
        ring(cx + s * g, wall, (i + f) * gapPx, .55 * V * (1 - (i * gapPx) / (above * 1.3)), bottom, wall);
      if (V < .98) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
        const u = ((i + f) / 5 + (s > 0 ? .1 : 0)) % 1;
        c.globalAlpha = 1 - V; disc(c, cx + s * g + s * u * 6, wall - u * above, 4); c.globalAlpha = 1;
      }
    }
    for (const s of this.shots) {
      if (s.t < .45) ring(cx, src, r + (s.t / .45) * (below - r), .9, wall, h);
      else {
        const u = (s.t - .45) / .55;
        for (const side of [-1, 1]) ring(cx + side * g, wall, u * above, .9 * V, bottom, wall);
        if (V < .98) { c.globalAlpha = 1 - V; disc(c, cx + s.side * g, wall - u * above, 6); c.globalAlpha = 1; }
      }
    }

    c.fillStyle = INK;
    c.fillRect(0, wall - 5, cx - g - hole, 10);
    c.fillRect(cx - g + hole, wall - 5, Math.max(0, 2 * g - 2 * hole), 10);
    c.fillRect(cx + g + hole, wall - 5, w, 10);

    if (this.p.watch > .01) for (const s of [-1, 1]) {
      const ex = cx + s * (g + 38), ey = wall + 24;
      c.globalAlpha = clamp(.25 + this.p.watch, 0, 1);
      c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 3;
      c.beginPath(); c.ellipse(ex, ey, 16, 3 + 8 * this.p.watch, 0, 0, TAU); c.fill(); c.stroke();
      disc(c, ex - s * 5, ey - 1, 2 + 3.5 * this.p.watch); c.globalAlpha = 1;
    }

    const size = clamp(w / 260, 1.6, 2.8);
    for (const p of this.hits) disc(c, cx + p.x * (sw / 2 - 8), top + 10 + p.y * (bottom - top - 20), size + Math.max(0, 1 - p.age) * (this.p.stream ? 2.5 : 9));
    dot(c, cx, src, r, { ly: -1, blink: this.t % 4 > 3.85 });
    const small = { size: h < 380 ? 12 : 14 }, ey = wall + 24, watched = this.p.watch > .01;
    text(c, 'screen', pad, bottom + 12, { ...small, align: 'left' });
    text(c, 'two slits', w - pad, wall - 15, { ...small, align: 'right' });
    if (watched) text(c, 'detector', cx + g + 62, ey, { ...small, align: 'left' });
    if (!watched || src - ey > 30) text(c, 'electron', cx + 8 + (this.p.stream ? below + g + 16 : r), src, { ...small, align: 'left' });
  }
}
