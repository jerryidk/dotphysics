import { Sim, INK, PALE, clamp, disc, dot, headroom, hill, pct, text } from '../../../js/core/sim.js';

/*
 * A real solution of the time-dependent Schrödinger equation (Crank–Nicolson),
 * in units where the electron has momentum 1 and mass 1, so its energy is 0.5.
 * For a 1 eV electron one unit of length is 0.195 nm.
 */
const N = 500, DX = .4, DT = .5, UNIT = .195, MID = N * DX / 2, END = 105;

export class Wave {
  constructor(widthNm, heightRatio) {
    const half = widthNm / UNIT / 2, V = heightRatio * .5;
    this.a = MID - half; this.b = MID + half;
    this.re = new Float64Array(N); this.im = new Float64Array(N);
    this.v = new Float64Array(N); this.mr = new Float64Array(N); this.mi = new Float64Array(N);
    this.dr = new Float64Array(N); this.di = new Float64Array(N);
    let norm = 0;
    for (let j = 0; j < N; j++) {
      const x = j * DX, g = Math.exp(-(((x - 52) / 9) ** 2) / 4);
      this.re[j] = g * Math.cos(x); this.im[j] = g * Math.sin(x); norm += g * g * DX;
      // Partly covered cells get part of the wall, so width changes smoothly.
      this.v[j] = V * clamp((Math.min(x + DX / 2, this.b) - Math.max(x - DX / 2, this.a)) / DX, 0, 1);
    }
    const s = 1 / Math.sqrt(norm);
    for (let j = 0; j < N; j++) { this.re[j] *= s; this.im[j] *= s; }
    const r = this.r = DT / (4 * DX * DX);
    for (let j = 0, cr = 0, ci = 0; j < N; j++) {
      // m = 1 / (b - off*c'), with off = -i r
      const br = 1 - r * ci, bi = DT / 2 * (1 / (DX * DX) + this.v[j]) + r * cr, q = br * br + bi * bi;
      this.mr[j] = br / q; this.mi[j] = -bi / q;
      cr = r * this.mi[j]; ci = -r * this.mr[j];
    }
    this.t = 0;
  }
  step() {
    const { re, im, mr, mi, dr, di, r, v } = this;
    for (let j = 0; j < N; j++) {
      const h = DT / 2 * (1 / (DX * DX) + v[j]);
      const sr = (re[j - 1] ?? 0) + (re[j + 1] ?? 0), si = (im[j - 1] ?? 0) + (im[j + 1] ?? 0);
      let xr = re[j] + h * im[j] - r * si, xi = im[j] - h * re[j] + r * sr;
      if (j) { const pr = dr[j - 1], pi = di[j - 1]; xr -= r * pi; xi += r * pr; }
      dr[j] = xr * mr[j] - xi * mi[j]; di[j] = xr * mi[j] + xi * mr[j];
    }
    for (let j = N - 1; j >= 0; j--) {
      let a = dr[j], b = di[j];
      if (j < N - 1) {
        const cr = r * mi[j], ci = -r * mr[j];
        a -= cr * re[j + 1] - ci * im[j + 1]; b -= cr * im[j + 1] + ci * re[j + 1];
      }
      re[j] = a; im[j] = b;
    }
    this.t += DT;
  }
  prob(j) { return this.re[j] ** 2 + this.im[j] ** 2; }
  sum(from, to) { let s = 0; for (let j = 0; j < N; j++) if (j * DX >= from && j * DX < to) s += this.prob(j) * DX; return s; }
  through() { return this.sum(this.b, 1e9); }
  find() { let q = Math.random(); for (let j = 0; j < N; j++) if ((q -= this.prob(j) * DX) <= 0) return j * DX; return N * DX; }
}

/** Fraction that ends up beyond the wall. */
export function transmission(width, height) {
  const w = new Wave(width, height);
  while (w.t < END) w.step();
  return w.through();
}

export default class Tunnel extends Sim {
  static defaults = { width: .6, height: 1.5, at: 0 };
  static controls = {
    launch: { type: 'action', label: 'Launch the electron' },
    width: { type: 'range', label: 'Wall thickness', min: .1, max: 1.2, step: .05, fmt: v => `${v.toFixed(2)} nm` },
    height: { type: 'range', label: 'Wall height, compared with the electron’s energy', min: 1.1, max: 2.2, step: .05, fmt: v => `${v.toFixed(2)}×` },
  };
  init() { this.clock = 0; this.runs = 0; this.crossed = 0; this.reset(); }
  reset() { this.w = new Wave(this.p.width, this.p.height); this.going = false; this.done = false; this.found = null; this.acc = 0; }
  /** `at` shows a launch already under way at that time, or finished. The next play step clears it. */
  changed(c) {
    if (!(c.width || c.height || c.at)) return;
    this.reset();
    while (this.w.t < Math.min(this.p.at, END)) this.w.step();
    if (this.p.at >= END) this.finish();
  }
  finish() {
    this.going = false; this.done = true; this.runs++;
    this.found = this.w.find(); this.foundAt = this.clock;
    if (this.found > MID) this.crossed++;
  }
  begin(c) { if (this.p.at) { this.p.at = 0; this.reset(); } if (c.includes('launch')) { this.runs = this.crossed = 0; this.reset(); } }
  get busy() { return this.going; }
  warm() { this.auto = true; }
  act(k) { if (k === 'launch') { this.reset(); this.going = true; } }
  step(dt) {
    this.clock += dt;
    if (this.auto && !this.going && (!this.done || this.clock - this.foundAt > 1.8)) this.act('launch');
    if (!this.going) return;
    for (this.acc += dt * 90; this.acc > 1 && this.going; this.acc--) {
      this.w.step();
      if (this.w.t >= END) this.finish();
    }
  }
  metrics() { return { ...this.p, done: this.done, through: this.done ? this.w.through() : 0, runs: this.runs, crossed: this.crossed }; }
  readout() {
    const T = this.w.through(), started = this.going || this.done;
    return [['Chance of crossing', started ? (T > .0005 && T < .0995 ? `${(T * 100).toFixed(1)}%` : pct(T)) : '–'], ['Found beyond', `${this.crossed} of ${this.runs}`]];
  }
  drag(px, py, w) { this.set({ width: Math.round(clamp(Math.abs(px - w / 2) * 2 / (w / 26) * UNIT, .1, 1.2) * 20) / 20 }); }
  draw(c, w, h) {
    // The window shows 130 of the 200 length units; the wall is drawn 5x wider than scale so you can see it.
    const top = headroom(h), H = h - top, ground = top + H * .84, e = H * .3;
    const wall = Math.max(6, this.p.width / UNIT * w / 26), L = w / 2 - wall / 2, R = w / 2 + wall / 2;
    const X = x => x < this.w.a ? L - (this.w.a - x) / 62 * L : x > this.w.b ? R + (x - this.w.b) / 62 * (w - R) : L + (x - this.w.a) / (this.w.b - this.w.a) * wall;
    c.fillStyle = PALE; c.beginPath(); c.roundRect(L, ground - e * this.p.height, wall, e * this.p.height, [10, 10, 0, 0]); c.fill();
    c.lineWidth = 5; c.strokeStyle = INK; c.stroke();

    // At the wall the hill piles up to four times its height. A stopped picture is drawn at half scale to fit.
    const tall = e * (this.p.at && !this.done && !this.going ? 9 : 19);
    c.globalAlpha = this.done ? .3 : 1;
    c.fillStyle = INK; c.beginPath(); c.moveTo(0, ground);
    for (let j = 0; j < N; j++) { const x = X(j * DX); if (x >= -4 && x <= w + 4) c.lineTo(x, ground - this.w.prob(j) * tall); }
    c.lineTo(w, ground); c.fill(); c.globalAlpha = 1;
    c.fillStyle = INK; c.fillRect(0, ground - 2, w, 5);

    c.save(); c.setLineDash([2, 9]); c.lineCap = 'round'; c.lineWidth = 3; c.strokeStyle = INK;
    c.beginPath(); c.moveTo(12, ground - e); c.lineTo(L - 8, ground - e); c.moveTo(R + 8, ground - e); c.lineTo(w - 12, ground - e); c.stroke(); c.restore();
    if (!this.done || Math.abs(X(this.found) - w / 2) > 100) text(c, 'wall', w / 2, Math.min(ground + 24, h - 12), { size: 14 });
    text(c, w < 420 ? 'its energy' : 'electron’s energy', 14, ground - e - 16, { align: 'left' });

    const r = clamp(H * .065, 14, 26);
    if (this.done) {
      const k = clamp((this.clock - this.foundAt) * 5, 0, 1), x = clamp(X(this.found), r + 6, w - r - 6);
      dot(c, x, ground - r, r * (1.5 - .5 * k), { lx: this.found > MID ? 1 : -1 });
      text(c, this.found > MID ? 'Found beyond the wall' : 'Bounced back', clamp(x, 88, w - 88), Math.min(ground + 24, h - 12), { size: 15 });
    } else if (!this.going && !this.p.at) dot(c, X(52), ground - r, r, { lx: 1, blink: this.clock % 4 > 3.85, eye: '#fff', alpha: 1 });
  }
}
