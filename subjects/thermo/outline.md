# Thermodynamics and statistical mechanics: outline

Towards Kardar (Statistical Physics of Particles), Pathria and Beale, Callen. No source textbook was used. Everything is standard material, written from general knowledge.

| # | id | Idea | Surprise | Simulations (play / maths) | Key equation | Maths tool | Derivation |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | mixing | Mixed is not a law, it is a headcount | 4 particles unmix often, 100 never do | `mixing` wandering gas / `arrange` hill of multiplicity | S = k ln Ω | factorials, Stirling | ln Ω for a share x |
| 2 | trade | Temperature is the rate at which entropy pays for energy | Energy can flow from the box with less energy to the box with more | `trade` two solids swapping quanta / `slopes`, `spins` | 1/T = ∂S/∂E | partial derivative | total entropy at its maximum |
| 3 | price | High energy is rare because the surroundings lose arrangements | Fair random swaps make most atoms poor | `ladder` swapping quanta / `weights` bars end to end | Z = Σ e^{−βE} | log-derivative | ⟨E⟩ = −∂ ln Z/∂β, variance |
| 4 | engine | Heat can't all become work | Even a perfect engine wastes heat | `piston` driven by hand, `carnot` / `paths`, `carnot` | dU = T dS − p dV | exact and inexact differentials | Carnot efficiency |
| 5 | bargain | At fixed temperature, F = U − TS is what gets small | A loaded rubber band shrinks when warmed | `chain` jointed chain / `tilt` free energy curve | F = U − TS | Legendre transform, mixed derivatives | dF = −S dT + f dL, Maxwell relation |
| 6 | magnet | Many small choices turn into one, at a sharp temperature | Order appears suddenly, and no one picks the side | `ising` / `meanfield` | m = tanh(T_c m/T) | self-consistency, expansion | β = 1/2 |
| 7 | crowds | Identical particles are counted differently | Two bosons share a box 2 times in 3 | `boxes`, `crowd` / `occupation` | n = 1/(e^{β(ε−μ)} ∓ 1) | geometric series, grand sum | mean occupation |

## Challenges

| id | Points | Hidden | Instrument | Method |
| --- | --- | --- | --- | --- |
| pressure-cooker | 100 | latent heat | `boiler` | Clausius–Clapeyron |
| warm-hiss | 200 | temperature, amplifier noise | `hiss` | Johnson noise against R |
| hidden-gap | 300 | gap, degeneracy | `bump` | Schottky heat capacity |
| demons-eye | 300 | error rate | `demon` | Szilard engine, mutual information |
| edge-of-order | 400 | T_c, β, δ | `critical` | scaling laws |
| coldest-cloud | 500 | trap frequency, atom number | `cloud` | time of flight, condensation in a trap |

## Notation ledger

| Symbol | Taught in | Symbol | Taught in |
| --- | --- | --- | --- |
| Ω, S, k, ln, ! | mixing | ∂S/∂E, T, E | trade |
| β, Z, Σ, ⟨E⟩, C | price | U, đQ, p, V, η, ∮ | engine |
| F, G, subscript "held fixed", f, L | bargain | m, J, T_c, ξ, β exponent, ∼ | magnet |
| μ, ⟨n⟩, λ_T, ζ | crowds | | |

Conventions: W is work done **by** the gas, so dU = đQ − đW. β is 1/kT, except as the critical exponent in lesson 6, where the glossary and text say so. "T" is temperature (transmission in the quantum subject). E counts quanta in lessons 2 and 3. k is Boltzmann's constant (wave number in quantum).

## Status
- [x] kit, mixing
- [x] trade
- [x] price
- [x] engine
- [x] bargain
- [x] magnet
- [x] crowds
- [x] six challenges with solvers
