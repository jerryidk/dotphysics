# Solid state physics: outline

Aim: after this, a reader can follow the notation of Kittel or of Ashcroft and Mermin. Written from general knowledge, not from one source text.
Builds on `quantum`: waves, phase arrows, particle in a box, tunnelling.

| # | Lesson | Surprise | Play sim | Maths sim | Key equation | Maths tool | Derivation |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `stacking` Stacking oranges | Loose square layers stack exactly as tightly as tight triangular ones | `stack` drag a layer into the hollows | `cell` choose two vectors, see the cell | R = n1 a1 + n2 a2 + n3 a3 | vectors, determinant as cell area | fcc packing fraction |
| 2 | `diffraction` Atoms seen by echo | A crystal is not a mirror: it reflects only at a few exact angles, and never if the wave is too long | `bragg` turn the beam, layers' clocks | `recip` real and reciprocal lattice side by side | k' - k = G | Fourier view, structure factor | centred cell loses odd spots |
| 3 | `phonons` The wave that stands still | The shortest ripples do not travel at all | `chain` real springs, launch a packet | `branches` dispersion with one or two masses | w = 2 sqrt(C/M) sin(ka/2) | plane-wave trial solution, group velocity | dispersion of the chain |
| 4 | `fermi` The sea at absolute zero | At 0 K the fastest electrons do 1,600 km/s, and heating reaches almost none | `sea` fill states, then warm | `dos` density of states times occupation | E_F = h^2/2m (3 pi^2 n)^(2/3) | counting states in k-space | k_F from n |
| 5 | `bands` Forbidden energies | Twelve walls can pass more than one wall, or nothing, depending on energy | `walls` electron against N walls (exact) | `kronig` cos ka = f(E) and the bands | psi = e^{ikx} u(x) | Bloch's theorem, eigenvalues | tight-binding band |
| 6 | `doping` One in a million | One foreign atom per million makes silicon conduct millions of times better | `silicon` dope and compensate | `carriers` Fermi level, n and p on a log scale | np = N_c N_v e^{-Eg/kT} | exponentials, curvature as mass | law of mass action |
| 7 | `hall` Sideways voltage | Positive and negative carriers are pushed to the same edge, so the voltage tells their sign | `hall` drifting carriers in a field | `plateaus` resistances against B | R_H = 1/nq | steady state, tensor | Hall resistance |

## Challenges
| id | points | sim | hidden | trap |
| --- | --- | --- | --- | --- |
| `which-sign` | 100 | `hallbench` | density, sign, contact misalignment | the voltage at one field contains an offset |
| `powder` | 200 | `powder` | lattice type, cube edge | sc and bcc share the first six ratios |
| `hidden-gap` | 200 | `oven` | gap, doping | slope is Eg/2k; the cold part is doping |
| `two-masses` | 300 | `neutron` | spring, mass ratio | the zone edge is out of reach |
| `cone` | 400 | `tip` | Dirac velocity, Dirac point | levels go as sqrt(nB), not evenly |
| `fermi-shape` | 500 | `oscillate` | ellipsoid, mass | periodic in 1/B; tilt gives the long axis; damping gives mass |

## Notation ledger (symbol: lesson)
R, a_i, n_i, V_c: 1. k, G, b_i, S_G, d, lambda, theta: 2. C, M, omega, v_g, zone: 3. k_F, E_F, n, g(E), f(E), k_B, T_F: 4. psi_k, u_k, E_n(k), U_G, t (hopping), E_g: 5. n, p, N_c, N_v, mu (Fermi level), m*, N_d: 6. q, tau, sigma, rho_xy, R_H, B, j, nu: 7.

Conventions
- C is a spring constant in lesson 3 (as in Kittel). Heat capacity is written C_V, only in lesson 4.
- mu is the chemical potential, called the Fermi level in lesson 6. Mobility is written mu_n only in challenge data, and named there.
- t is the hopping energy in lesson 5 and thickness only where it is named so.
- e is the size of the electron charge, positive. The electron has charge -e.
- Energies in eV, lengths in nm, SI elsewhere.

## Status
- [x] 1 stacking
- [x] 2 diffraction
- [x] 3 phonons
- [x] 4 fermi
- [x] 5 bands
- [x] 6 doping
- [x] 7 hall
- [x] challenges 1 to 6 with solvers, looked at in both sizes
- [x] final check, tests and playtest
