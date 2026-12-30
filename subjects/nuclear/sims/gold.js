import { Sim, INK, PALE, clamp, disc, dot, due, headroom, rad, text } from '../../../js/core/sim.js';
import { KE2 } from './data.js';

/** Alpha particles on gold. Head-on closest distance in fm for an energy in MeV. */
export const headOn = (E, z = 2, Z = 79) => z * Z * KE2 / E;
/** Deflection in degrees for impact parameter b (fm), from Rutherford's hyperbola. */
export const deflect = (b, E) => (Math.abs(b) < 1e-9 ? 180 : 2 * Math.atan(headOn(E) / (2 * Math.abs(b))) * 180 / Math.PI);
export const ATOM = 144000, NUCLEUS = 7;
const REACH = 100; // only shots that pass this close, in fm, are drawn

/** Newton's law in the field of a fixed charge, spread evenly over a ball of radius R. Speed far away is 1. */
export function track(b, E, R = NUCLEUS, from = 6000, keep = 5) {
  const k = headOn(E) / 2, acc = (x, y) => { const r = Math.hypot(x, y), g = r > R ? k / r ** 3 : k / R ** 3; return [g * x, g * y]; };
  let x = -from, y = b, vx = 1, vy = 0, [ax, ay] = acc(x, y), gone = 0; const pts = [], shown = 430;
  for (let i = 0; i < 40000; i++) {
    const r = Math.hypot(x, y), h = clamp(r * .02, .05, r < 460 ? 4 : from);
    vx += ax * h / 2; vy += ay * h / 2; x += vx * h; y += vy * h; [ax, ay] = acc(x, y); vx += ax * h / 2; vy += ay * h / 2; gone += h;
    if (gone > keep && Math.hypot(x, y) < shown) { pts.push([x, y]); gone = 0; }
    if (Math.hypot(x, y) > from * 1.01) break;
  }
  return { pts, turn: Math.abs(Math.atan2(vy, vx)) * 180 / Math.PI };
}

export default class Gold extends Sim {
  static defaults = { b: 40, E: 5, speck: true, stream: false };
  static controls = {
    fire: { type: 'action', label: 'Fire one alpha' },
    stream: { type: 'toggle', label: 'Fire without stopping' },
    speck: { type: 'toggle', label: 'Squeeze the charge into a nucleus' },
    b: { type: 'range', label: 'Aim: distance off centre', min: -100, max: 100, step: 1, fmt: v => `${v} fm` },
    E: { type: 'range', label: 'Energy of the alpha', min: 3, max: 9, step: .1, fmt: v => `${v.toFixed(1)} MeV` },
  };
  init() { this.t = 0; this.clear(); }
  clear() { this.old = []; this.live = []; this.fired = this.back = 0; this.last = null; }
  changed(c) { if (c.speck || c.E || c.stream) this.clear(); }
  begin() { this.clear(); }
  get busy() { return this.live.length > 0 && !this.p.stream; }
  warm() { for (let i = 0; i < 45; i++) this.old.push(this.shot(this.random())); }
  random() { return REACH * Math.sqrt(Math.random()) * (Math.random() < .5 ? -1 : 1); }
  shot(b) { return { ...track(b, this.p.E, this.p.speck ? NUCLEUS : ATOM), b, at: 0 }; }
  act(k) { if (k === 'fire') this.live.push(this.shot(this.p.b)); }
  step(dt) {
    this.t += dt;
    if (this.p.stream) for (let n = due(this, 14, dt); n > 0; n--) this.live.push(this.shot(this.random()));
    for (const s of this.live) s.at += dt * (this.p.stream ? 190 : 110);
    for (const s of this.live.filter(x => x.at >= x.pts.length - 1)) { this.fired++; this.last = s.turn; if (s.turn > 90) this.back++; this.old.push(s); if (this.old.length > 90) this.old.shift(); }
    this.live = this.live.filter(x => x.at < x.pts.length - 1);
  }
  metrics() { return { ...this.p, fired: this.fired, back: this.back, last: this.last ?? 0, shots: this.last === null ? 0 : 1 }; }
  readout() {
    if (this.p.stream || !this.p.speck) return [['Fired', String(this.fired)], ['Turned by more than 90°', String(this.back)]];
    return [['Last one turned by', this.last === null ? '–' : `${this.last.toFixed(0)}°`], ['Fired', String(this.fired)]];
  }
  geo(w, h) { const top = headroom(h), H = h - top; return { x: w * .58, y: top + H / 2, s: Math.min(H / 270, w / 420), top }; }
  drag(px, py, w, h) { const g = this.geo(w, h); this.set({ b: Math.round(clamp((g.y - py) / g.s, -100, 100)) }); }
  draw(c, w, h) {
    const { x, y, s } = this.geo(w, h), { speck, b, stream } = this.p, X = u => x + u * s, Y = v => y - v * s, up = p => p.pts;
    if (!speck) { c.fillStyle = PALE; c.fillRect(0, 0, w, h); }
    c.strokeStyle = INK; c.lineJoin = c.lineCap = 'round'; c.lineWidth = 2; c.globalAlpha = .38; c.beginPath();
    for (const q of this.old) up(q).forEach(([u, v], i) => (i ? c.lineTo(X(u), Y(v)) : c.moveTo(X(u), Y(v))));
    c.stroke(); c.globalAlpha = 1;
    if (speck) disc(c, x, y, Math.max(NUCLEUS * s, 5));
    const r = clamp(13 * s, 9, 18);
    for (const q of this.live) {
      const i = Math.floor(q.at); c.lineWidth = 3; c.beginPath(); for (let j = 0; j <= i; j++) c.lineTo(X(up(q)[j][0]), Y(up(q)[j][1])); c.stroke();
      const [u, v] = up(q)[i], [u2, v2] = up(q)[Math.min(i + 1, up(q).length - 1)], L = Math.hypot(u2 - u, v2 - v) || 1; dot(c, X(u), Y(v), stream ? r * .55 : r, { lx: (u2 - u) / L, ly: -(v2 - v) / L });
    }
    if (!stream && speck && !this.live.length) {
      c.lineWidth = 2; c.setLineDash([2, 8]); c.beginPath(); c.moveTo(r * 3, Y(b)); c.lineTo(x, Y(b)); c.moveTo(r, y); c.lineTo(x, y); c.stroke(); c.setLineDash([]);
      dot(c, r * 1.8, Y(b), r, { lx: 1, blink: this.t % 4 > 3.85 });
      text(c, b ? `alpha, ${Math.abs(b)} fm off centre` : 'alpha, aimed at the centre', r * 3 + 4, Y(b) + (b < 0 ? 13 : -13), { size: 13, align: 'left' });
    }
    const bar = 50 * s, bx = w - 18 - bar, by = h - 16; c.fillStyle = INK; c.fillRect(bx, by, bar, 3); text(c, '50 fm', bx + bar / 2, by - 13, { size: 13 });
    if (speck) { text(c, h < 380 ? 'gold nucleus' : 'gold nucleus, true to scale', x + Math.max(12, 12 * s), y, { size: 13, align: 'left' });
    if (speck && stream && h > 300) text(c, 'alphas come from here →', 12, h - 12, { size: 13, align: 'left' });
    } else { c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(8, h - 31, 262, 24); text(c, 'inside a gold atom, charge spread thin', 14, h - 18, { size: 13, align: 'left' }); }
  }
}
