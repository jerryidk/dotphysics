// Shared drawing helpers. Every sim draws in ink on its lesson's flat colour.
export const INK = '#1b1613';
export const PALE = 'rgba(255,255,255,.55)';
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rad = deg => deg * Math.PI / 180;
export const pct = v => `${Math.round(v * 100)}%`;
export const calm = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

export function randn() {
  return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(TAU * Math.random());
}

/** Space kept clear at the top of the stage for the readouts. */
export const headroom = h => (h < 380 ? 66 : 104);

export function disc(c, x, y, r, fill = INK) {
  c.fillStyle = fill;
  c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fill();
}

export function text(c, s, x, y, { size = 14, weight = 600, align = 'center', fill = INK } = {}) {
  c.fillStyle = fill;
  c.font = `${weight} ${size}px "Instrument Sans", system-ui, sans-serif`;
  c.textAlign = align; c.textBaseline = 'middle';
  c.fillText(s, x, y);
}

/** Dot, our particle. look is -1..1 on each axis. */
export function dot(c, x, y, r, { lx = 0, ly = 0, alpha = 1, blink = false, fill = INK, eye = '#fff' } = {}) {
  c.save();
  c.globalAlpha *= alpha;
  disc(c, x, y, r, fill);
  if (r > 6) for (const s of [-1, 1]) {
    const ex = x + s * r * .34 + lx * r * .16, ey = y - r * .12 + ly * r * .16;
    c.fillStyle = eye;
    c.beginPath(); c.ellipse(ex, ey, r * .23, blink ? r * .04 : r * .29, 0, 0, TAU); c.fill();
    if (!blink) disc(c, ex + lx * r * .09, ey + ly * r * .1, r * .12, INK);
  }
  c.restore();
}

/** A filled hill following f(u), u in 0..1, standing on y. */
export function hill(c, x0, x1, y, f, fill = INK, n = 160) {
  c.fillStyle = fill;
  c.beginPath(); c.moveTo(x0, y);
  for (let i = 0; i <= n; i++) c.lineTo(lerp(x0, x1, i / n), y - f(i / n));
  c.lineTo(x1, y); c.closePath(); c.fill();
}

/** A polarising filter: a disc with slats at `deg` from vertical. */
export function filter(c, x, y, r, deg, { squash = 1, fill = 'rgba(255,255,255,.72)' } = {}) {
  c.save();
  c.translate(x, y); c.scale(squash, 1);
  c.beginPath(); c.arc(0, 0, r, 0, TAU);
  c.fillStyle = fill; c.fill();
  c.save(); c.clip(); c.rotate(rad(deg));
  c.strokeStyle = INK; c.lineWidth = Math.max(2, r * .07);
  for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(i * r * .24, -r); c.lineTo(i * r * .24, r); c.stroke(); }
  c.restore();
  c.beginPath(); c.arc(0, 0, r, 0, TAU);
  c.lineWidth = Math.min(5, r * .2); c.strokeStyle = INK; c.stroke();
  c.rotate(rad(deg)); disc(c, 0, -r - 1, Math.min(8, r * .3));
  c.restore();
}

/** Angle from vertical, in degrees 0..max, of a pointer around a centre. */
export function dialAngle(x, y, cx, cy, lo, hi) {
  let a = Math.atan2(x - cx, cy - y) * 180 / Math.PI;
  while (a < lo) a += 180;
  while (a > hi) a -= 180;
  return a < lo ? (lo - a < a + 180 - hi ? lo : hi) : a;
}

export class Sim {
  constructor(params = {}) { this.p = { ...this.constructor.defaults }; this.init?.(); this.set(params); }
  set(params) {
    const changed = {};
    for (const k in params) if (this.p[k] !== params[k]) { this.p[k] = params[k]; changed[k] = true; }
    this.changed?.(changed);
  }
  /** A play step starts with these controls: clear counters that its goal depends on. */
  begin(controls) {}
  /** True while an action is still playing out. */
  get busy() { return false; }
  /** Put on a good show at once, for the home poster. */
  warm() {}
  act(key) {}
  step(dt) {}
  /** Numbers for goals and live equations. */
  metrics() { return { ...this.p }; }
  /** [label, value] pairs shown large on the stage. */
  readout() { return []; }
}

/** How many of n tries succeed when each has chance p. */
export function binomial(n, p) {
  if (n * p * (1 - p) > 60) return clamp(Math.round(n * p + randn() * Math.sqrt(n * p * (1 - p))), 0, n);
  let k = 0; for (let i = 0; i < n; i++) if (Math.random() < p) k++; return k;
}
/** Turns a steady rate per second into whole events. Call with this = the sim. */
export function due(sim, rate, dt) { sim.carry = (sim.carry ?? 0) + rate * dt; const n = Math.floor(sim.carry); sim.carry -= n; return n; }
