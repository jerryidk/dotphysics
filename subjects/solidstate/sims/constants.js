// CODATA values, SI unless the name says otherwise.
export const HBAR = 1.054571817e-34, QE = 1.602176634e-19, ME = 9.1093837e-31, KB = 1.380649e-23, KB_EV = 8.617333e-5, U = 1.66053907e-27;
/** ħ²/2m for a free electron, in eV nm². */
export const H2M = HBAR ** 2 / (2 * ME) / QE * 1e18;
/** One quantum of Hall resistance, h/e², in ohms. */
export const RK = 2 * Math.PI * HBAR / QE ** 2;
/** Rounds to a slider step without leaving a tail of digits. */
export const snap = (v, step) => +(Math.round(v / step) * step).toFixed(6);
/** 3.2e16 as "3.2×10¹⁶". */
export const sci = (v, n = 1) => { if (!v) return '0'; let e = Math.floor(Math.log10(Math.abs(v)) + 1e-9); if ((Math.abs(v) / 10 ** e).toFixed(n) >= 10) e++; const m = v / 10 ** e; return e >= -1 && e < 4 ? String(+v.toPrecision(n + 1)) : `${m.toFixed(n)}×10${[...String(e)].map(c => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)]).join('')}`; };
/** A repeatable wobble of about ±1 for instruments: the same setting always gives the same reading error. */
export const wobble = (...x) => { const f = k => { const s = Math.sin(x.reduce((a, v, i) => a + v * (12.9898 + 65.11 * i), k)) * 43758.5453; return s - Math.floor(s); }; return (f(1.7) + f(4.1) + f(9.3) - 1.5) * 1.2; };
