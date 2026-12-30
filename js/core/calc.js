// A small, safe calculator, so answers can be typed as formulas: 2*sqrt(2), pi^2/4, 3cos(45 deg).
const FN = { sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, exp: Math.exp, ln: Math.log, log: Math.log10, abs: Math.abs };
const NUM = { pi: Math.PI, e: Math.E, deg: Math.PI / 180 };

/** The value of a typed formula, or NaN if it isn't one. */
export function evaluate(input) {
  let s = input.trim().toLowerCase().replace(/[−–]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/°/g, ' deg').replace(/\*\*/g, '^');
  s = s.replace(/(\d),(?=\d{3}(?!\d))/g, '$1').replace(/(\d),(\d)/g, '$1.$2').replace(/^,(\d)/, '.$1');
  const T = s.match(/\d+\.?\d*(?:e[+-]?\d+)?|\.\d+(?:e[+-]?\d+)?|[a-z]+|[-+*/^()]|\S/g) ?? []; let i = 0;
  const fail = () => { throw 0; };
  const atom = () => {
    const t = T[i++];
    if (t === '(') { const v = sum(); if (T[i++] !== ')') fail(); return v; }
    if (/^[\d.]/.test(t ?? '')) return +t;
    if (Object.hasOwn(NUM, t)) return NUM[t];
    if (Object.hasOwn(FN, t)) return FN[t](T[i] === '(' ? atom() : power());
    return fail();
  };
  const power = () => { const b = atom(); if (T[i] !== '^') return b; i++; return b ** unary(); };
  const unary = () => (T[i] === '-' ? (i++, -unary()) : T[i] === '+' ? (i++, unary()) : power());
  // A number next to a name or bracket multiplies: 2pi, 3(4+1), 45 deg.
  const product = () => { let v = unary(); for (;;) { if (T[i] === '*') { i++; v *= unary(); } else if (T[i] === '/') { i++; v /= unary(); } else if (T[i] === '(' || /^[a-z]/.test(T[i] ?? '')) v *= power(); else return v; } };
  const sum = () => { let v = product(); for (;;) { if (T[i] === '+') { i++; v += product(); } else if (T[i] === '-') { i++; v -= product(); } else return v; } };
  try { const v = sum(); return i === T.length && Number.isFinite(v) ? v : NaN; } catch { return NaN; }
}
/** tol is relative, abs is absolute. */
export const close = (x, want, { tol = 0, abs = 0 }) => Math.abs(x - want) <= Math.max(Math.abs(want) * tol, abs, 1e-12);
