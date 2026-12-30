/** Constants and measured masses shared by the nuclear sims. Energies in MeV, lengths in fm, masses in u. */
export const U = 931.494, KE2 = 1.44, MH = 1.00782503, MN = 1.00866492, ME = .510999;
/** Atomic masses, checked against the Atomic Mass Evaluation AME2020 (rounded). */
export const NUCLIDES = [
  ['H', 'hydrogen', 1, 2, 2.01410178], ['He', 'helium', 2, 4, 4.00260325], ['Li', 'lithium', 3, 7, 7.0160034], ['Be', 'beryllium', 4, 9, 9.0121831], ['C', 'carbon', 6, 12, 12],
  ['O', 'oxygen', 8, 16, 15.99491462], ['Ne', 'neon', 10, 20, 19.99244018], ['Si', 'silicon', 14, 28, 27.97692653], ['Ca', 'calcium', 20, 40, 39.9625909], ['Fe', 'iron', 26, 56, 55.9349355],
  ['Ni', 'nickel', 28, 62, 61.9283454], ['Kr', 'krypton', 36, 84, 83.9114977], ['Sn', 'tin', 50, 120, 119.9022016], ['Xe', 'xenon', 54, 132, 131.9041551], ['Gd', 'gadolinium', 64, 158, 157.9241112],
  ['Au', 'gold', 79, 197, 196.9665701], ['Pb', 'lead', 82, 208, 207.9766521], ['U', 'uranium', 92, 238, 238.0507869],
].map(([sym, name, Z, A, m]) => ({ sym, name, Z, A, m }));
/** Mass that goes missing, in u, and the binding energy in MeV. */
export const defect = ({ Z, A, m }) => Z * MH + (A - Z) * MN - m;
export const binding = n => defect(n) * U;

/** The semi-empirical mass formula, term by term, in MeV. */
export const COEF = { v: 15.5, s: 16.8, c: .72, a: 23, p: 34 };
export function terms(A, Z) {
  const N = A - Z, even = Z % 2 === 0 ? (N % 2 === 0 ? 1 : 0) : (N % 2 === 0 ? 0 : -1);
  return { v: COEF.v * A, s: -COEF.s * A ** (2 / 3), c: -COEF.c * Z * (Z - 1) / Math.cbrt(A), a: -COEF.a * (A - 2 * Z) ** 2 / A, p: even * COEF.p / A ** .75 };
}
export const semf = (A, Z) => { const x = terms(A, Z); return x.v + x.s + x.c + x.a + x.p; };
/** Mass excess-like energy of the neutral atom in MeV, relative to A neutrons. Differences are Q values. */
export const massE = (A, Z) => -Z * (MN - MH) * U - semf(A, Z);
/** The proton number at the floor of the valley, without pairing. */
export const floorZ = A => (4 * COEF.a + (MN - MH) * U + COEF.c / Math.cbrt(A)) / (2 * COEF.c / Math.cbrt(A) + 8 * COEF.a / A);
export const ELEMENTS = 'n H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm'.split(' ');

const UP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export const sup = n => (n < 0 ? '⁻' : '') + [...String(Math.abs(n))].map(d => UP[d]).join('');
/** A number as 3.2×10⁵ when it is very large or small. */
export function sci(x, d = 3) {
  if (!x) return '0'; const e = Math.floor(Math.log10(Math.abs(x))); if (e >= -2 && e < 5) return String(+x.toPrecision(d));
  let m = x / 10 ** e, k = e; if (+m.toPrecision(d) >= 10) { m /= 10; k++; } return `${m.toPrecision(d)}×10${sup(k)}`;
}
export const sciTex = (x, d = 3) => { const e = Math.floor(Math.log10(Math.abs(x))); return e >= -2 && e < 5 ? String(+x.toPrecision(d)) : `${(x / 10 ** e).toPrecision(d)}\\times10^{${e}}`; };
