import { Sim, INK, PALE, clamp, dot, headroom, text } from '../../../js/core/sim.js';
import { ELEMENTS, floorZ, semf } from './data.js';

/** Mass numbers of the nuclides never seen to decay, by element from hydrogen to lead. */
export const STABLE = `1 2|3 4|6 7|9|10 11|12 13|14 15|16 17 18|19|20 21 22|23|24 25 26|27|28 29 30|31|32 33 34 36|35 37|36 38 40|39 41|40 42 43 44 46|45|46 47 48 49 50|51|50 52 53 54|55|54 56 57 58|59|58 60 61 62 64|63 65|64 66 67 68 70|69 71|70 72 73 74|75|74 76 77 78 80|79 81|80 82 83 84 86|85|84 86 87 88|89|90 91 92 94|93|92 94 95 96 97 98||96 98 99 100 101 102 104|103|102 104 105 106 108 110|107 109|106 108 110 111 112 114|113|112 114 115 116 117 118 119 120 122 124|121 123|120 122 123 124 125 126|127|126 128 129 130 131 132 134|133|132 134 135 136 137 138|139|136 138 140 142|141|142 143 145 146 148||144 149 150 152 154|153|154 155 156 157 158 160|159|156 158 160 161 162 163 164|165|162 164 166 167 168 170|169|168 170 171 172 173 174 176|175|176 177 178 179 180|181|182 183 184 186|185|187 188 189 190 192|191 193|192 194 195 196 198|197|196 198 199 200 201 202 204|203 205|204 206 207 208`.split('|').map((s, i) => [i + 1, s.split(' ').filter(Boolean).map(Number)]);
/** A few that outlast the Earth, or nearly. Needed where no truly stable nuclide has that mass number. */
const LONG = [[62, 147], [63, 151], [83, 209]];
const key = (Z, N) => Z * 1000 + N;
export const REST = new Set([...STABLE.flatMap(([Z, As]) => As.map(A => key(Z, A - Z))), ...LONG.map(([Z, A]) => key(Z, A - Z))]);
export const isStable = (Z, N) => REST.has(key(Z, N));
/** Bound against losing one nucleon, by the mass formula. */
export const holds = (Z, N) => { const A = Z + N, B = semf(A, Z); return B > semf(A - 1, Z) && B > semf(A - 1, Z - 1); };
/** What happens next: '' at rest, 'm' β−, 'p' β+ or electron capture, 'a' alpha. */
export function next(Z, N) {
  if (isStable(Z, N)) return ''; const A = Z + N;
  if (A > 209) { const f = floorZ(A); return Z < f - 1.2 ? 'm' : Z > f + 1.5 ? 'p' : 'a'; }
  let to = 0; for (let k = 1; k < 60 && !to; k++) { const up = isStable(Z + k, N - k), down = isStable(Z - k, N + k); if (up && down) to = semf(A, Z + 1) > semf(A, Z - 1) ? 1 : -1; else if (up) to = 1; else if (down) to = -1; }
  return to > 0 ? 'm' : 'p';
}
const MOVE = { m: [1, -1], p: [-1, 1], a: [-2, -2] }, SAY = { m: 'β⁻: a neutron became a proton', p: 'β⁺ or capture: a proton became a neutron', a: 'α: 2 protons and 2 neutrons flew out' };
const ZM = 100, NM = 160;

export default class Chart extends Sim {
  static defaults = { Z: 50, N: 70 };
  static controls = {
    decay: { type: 'action', label: 'Let it decay' },
    Z: { type: 'range', label: 'Protons Z', min: 6, max: 98, step: 1, fmt: v => `${v}, ${ELEMENTS[v]}` },
    N: { type: 'range', label: 'Neutrons N', min: 6, max: 152, step: 1, fmt: v => String(v) },
  };
  init() { this.t = 0; this.clear(); this.band = []; for (let Z = 6; Z <= 98; Z++) { let a = 0, b = 0; for (let N = 4; N <= NM; N++) if (holds(Z, N)) { a ||= N; b = N; } this.band.push([Z, a, b]); } }
  clear() { this.trail = []; this.n = { m: 0, p: 0, a: 0 }; this.going = false; this.wait = 0; this.said = ''; }
  changed(c) { if ((c.Z || c.N) && !this.own) this.clear(); }
  begin() { this.clear(); }
  get busy() { return this.going; }
  warm() { this.auto = true; }
  act(k) { if (k === 'decay' && !this.going && holds(this.p.Z, this.p.N) && next(this.p.Z, this.p.N)) { this.clear(); this.going = true; this.wait = .15; } }
  step(dt) {
    this.t += dt;
    if (this.auto && !this.going && (this.idle = (this.idle ?? 0) + dt) > 2) { this.idle = 0; if (isStable(this.p.Z, this.p.N)) this.set({ Z: 92, N: 146 }); this.act('decay'); }
    if (!this.going || (this.wait -= dt) > 0) return;
    const { Z, N } = this.p, k = next(Z, N); if (!k) { this.going = false; return; }
    this.trail.push([Z, N]); this.n[k]++; this.said = SAY[k]; this.own = true; this.set({ Z: Z + MOVE[k][0], N: N + MOVE[k][1] }); this.own = false; this.wait = .5;
    if (!next(this.p.Z, this.p.N)) this.going = false;
  }
  metrics() { const { Z, N } = this.p; return { Z, N, A: Z + N, stable: isStable(Z, N), steps: this.trail.length, ...this.n, done: this.trail.length > 0 && !this.going && isStable(Z, N) }; }
  readout() { const { Z, N } = this.p; return [['Nucleus', `${ELEMENTS[Z]}-${Z + N}`], ['It is', LONG.some(([z, A]) => z === Z && A === Z + N) ? 'nearly stable' : isStable(Z, N) ? 'stable' : holds(Z, N) ? 'unstable' : 'not bound']]; }
  geo(w, h) { const top = headroom(h) + 2, x0 = 34, y0 = h - 24; return { x0, y0, a: (w - x0 - 14) / NM, b: (y0 - top) / ZM }; }
  drag(px, py, w, h) { if (this.going) return; const g = this.geo(w, h); this.set({ N: Math.round(clamp((px - g.x0) / g.a, 6, 152)), Z: Math.round(clamp((g.y0 - py) / g.b, 6, 98)) }); }
  draw(c, w, h) {
    const { x0, y0, a, b } = this.geo(w, h), X = N => x0 + N * a, Y = Z => y0 - Z * b, { Z, N } = this.p;
    c.fillStyle = PALE; c.beginPath(); this.band.forEach(([z, lo]) => c.lineTo(X(lo), Y(z))); [...this.band].reverse().forEach(([z, , hi]) => c.lineTo(X(hi), Y(z))); c.fill();
    c.strokeStyle = INK; c.lineWidth = 2; c.lineCap = 'round'; c.setLineDash([2, 7]); c.beginPath(); c.moveTo(X(0), Y(0)); c.lineTo(X(96), Y(96)); c.stroke(); c.setLineDash([]);
    c.fillStyle = INK; for (const [z, As] of STABLE) for (const A of As) c.fillRect(X(A - z) - a / 2, Y(z) - b / 2, Math.max(a, 2), Math.max(b, 2));
    c.fillRect(x0, y0, w - x0 - 14, 2); c.fillRect(x0 - 2, Y(ZM), 2, y0 - Y(ZM) + 2);
    const q = h < 260 ? 62 : 80; text(c, 'equal numbers', X(q) - 14, Y(q), { size: 13, align: 'right' }); text(c, 'stable', X(112), Y(h < 260 ? 61 : 65), { size: 13 }); text(c, 'neutrons', w - 16, y0 + 13, { size: 13, align: 'right' }); text(c, 'protons', x0 + 8, Y(ZM) + 8, { size: 13, align: 'left' });
    for (const n of [50, 100]) { text(c, String(n), X(n), y0 + 13, { size: 13 }); text(c, String(n), x0 - 6, Y(n) + (n === 100 ? 6 : 0), { size: 13, align: 'right' }); }
    if (this.trail.length) { c.strokeStyle = '#fff'; c.lineWidth = 4; c.lineJoin = 'round'; c.beginPath(); [...this.trail, [Z, N]].forEach(([z, n]) => c.lineTo(X(n), Y(z))); c.stroke(); }
    if (h > 380) this.zoom(c, w - 16, y0 - 38, Math.min(w, h) * .046);
    const r = clamp(h * .03, 9, 17), k = next(Z, N), ok = isStable(Z, N); dot(c, X(N), Y(Z), r, { lx: k === 'm' ? -1 : k === 'p' ? 1 : 0, ly: k === 'm' ? -1 : k ? 1 : 0, blink: ok && this.t % 4 > 3.85 });
    text(c, this.said || `${Z} protons, ${N} neutrons`, w - 16, y0 - 14, { size: h < 380 ? 13 : 16, align: 'right' });
  }
  /** A magnifying glass over the neighbourhood of Dot, with its lower right corner at x, y. */
  zoom(c, x, y, s) {
    const { Z, N } = this.p;
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
      const z = Z + i, n = N + j, a = x + (j - 4) * s, b = y - (i + 4) * s; if (z < 1 || n < 0 || !ELEMENTS[z]) continue;
      const rest = isStable(z, n), here = !i && !j; c.fillStyle = rest ? INK : holds(z, n) ? PALE : 'rgba(255,255,255,.15)'; c.fillRect(a + 1, b + 1, s - 2, s - 2);
      if (here) { c.strokeStyle = '#fff'; c.lineWidth = 4; c.strokeRect(a + 1, b + 1, s - 2, s - 2); }
      text(c, ELEMENTS[z], a + s / 2, b + s / 2, { size: 14, fill: rest ? '#fff' : INK });
    }
  }
}
