import { Sim, INK, PALE, binomial, due, dot, headroom, text } from '../../../js/core/sim.js';

const NAMES = [['V', 'H'], ['+45°', '−45°'], ['R', 'L']];
/** Bloch (Stokes) components of a partly polarised photon. Angles in degrees. */
export function bloch({ alpha, delta, r }) {
  const a = 2 * alpha * Math.PI / 180, d = delta * Math.PI / 180;
  return [r * Math.cos(a), r * Math.sin(a) * Math.cos(d), r * Math.sin(a) * Math.sin(d)];
}

/** Measures an unknown polarisation state in three bases. */
export default class Tomo extends Sim {
  static defaults = { basis: 0, run: false, secret: { alpha: 30, delta: 60, r: .8 } };
  static controls = {
    basis: { type: 'range', label: 'Analyser', min: 0, max: 2, step: 1, fmt: v => ['Vertical or horizontal', '+45° or −45°', 'Circular, R or L'][v] },
    run: { type: 'toggle', label: 'Count photons' },
  };
  init() { this.n = [[0, 0], [0, 0], [0, 0]]; this.t = 0; }
  changed(c) { if (c.secret) this.init(); }
  step(dt) {
    this.t += dt; if (!this.p.run) return;
    const k = due(this, 2500, dt), b = this.p.basis, yes = binomial(k, (1 + bloch(this.p.secret)[b]) / 2);
    this.n[b][0] += yes; this.n[b][1] += k - yes;
  }
  readout() { const [a, b] = this.n[this.p.basis], [p, q] = NAMES[this.p.basis]; return [[p, a.toLocaleString('en')], [q, b.toLocaleString('en')]]; }
  draw(c, w, h) {
    const top = headroom(h), H = h - top, pad = w * .06, bw = w - pad * 2;
    this.n.forEach(([a, b], i) => {
      const y = top + H * (.1 + i * .3), k = Math.min(56, H * .15), on = i === this.p.basis, f = a + b ? a / (a + b) : .5;
      c.globalAlpha = on ? 1 : .5;
      text(c, `${NAMES[i][0]}   ${a.toLocaleString('en')}`, pad, y - 14, { align: 'left', size: 15 }); text(c, `${b.toLocaleString('en')}   ${NAMES[i][1]}`, w - pad, y - 14, { align: 'right', size: 15 });
      c.fillStyle = PALE; c.beginPath(); c.roundRect(pad, y, bw, k, 12); c.fill();
      if (a + b) { c.save(); c.clip(); c.fillStyle = INK; c.fillRect(pad, y, bw * f, k); c.restore(); }
      c.fillStyle = INK; c.fillRect(w / 2 - 1.5, y - 5, 3, 5); c.fillRect(w / 2 - 1.5, y + k, 3, 5);
      if (on) { const u = this.p.run ? (this.t * 1.6) % 1 : .5; dot(c, pad + bw * f, y + k / 2, k * .34, { lx: this.p.run ? Math.sin(u * 6.28) : 0, fill: '#fff', eye: INK }); }
      c.globalAlpha = 1;
    });
  }
}
