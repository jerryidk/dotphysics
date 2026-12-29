# Nuclear physics: outline

Aim: after this module a learner can open an introductory graduate text on nuclear physics and follow the notation. Written from general knowledge of the standard curriculum, without a source textbook. Scope: structure, decay, neutrons, stars. Nothing about weapons.

| # | id | Idea | Surprise | Simulations (play / maths) | Key equation | Maths tool |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | bounced-back | An atom's charge sits in a speck | Some alphas come straight back from a thin foil | `gold` / `aim` | dσ/dΩ = (d/4)² / sin⁴(θ/2) | change of variables b → θ, solid angle |
| 2 | missing-mass | A bound nucleus weighs less than its parts | Iron is half a unit too light | `balance`, `curve` / `curve` | semi-empirical mass formula | integrating a charged ball shell by shell |
| 3 | valley | Stable nuclei lie along a valley floor | Lead needs 126 neutrons for 82 protons | `chart` / `isobar` | Z_min(A) | minimising with a derivative |
| 4 | no-hands | Decay has no memory | An old nucleus is as fresh as a new one | `field`, `tanks` / `tanks`, `alpha` | N₂(t), λ₁N₁ = λ₂N₂ | coupled linear equations |
| 5 | magic | Nucleons fill shells | After 28 neutrons the grip drops in one step | `calcium` / `shells` | l·s = ½[j(j+1) − l(l+1) − s(s+1)] | counting degeneracy, adding angular momenta |
| 6 | slow | Light targets slow neutrons, slow neutrons get caught | A heavy wall hardly slows a neutron | `bounce`, `slab` / `slab`, `resonance` | I = I₀e^(−nσx), Breit–Wigner | log averages, Lorentzian |
| 7 | stars | Fusion in the Sun is rare tunnelling | A proton waits billions of years | `hill`, `window` / `window` | E₀ = (b kT/2)^(2/3) | peak of a product of exponentials |

## Derivations
1. b(θ) → dσ/dΩ. 2. Coulomb energy of a uniform ball. 3. dM/dZ = 0. 4. daughter activity (Bateman). 5. l·s from J². 6. energy after an elastic collision. 7. Gamow peak and the exponent at it.

## Notation ledger (symbol: lesson)
b, θ, d, σ, dσ/dΩ: 1. A, Z, N, B, a_V…a_A, R: 2. M(A,Z), Q, m_e, Δ: 3. λ, T½, N₁, N₂, activity, G: 4. ħω, l, j, l·s: 5. n, mean free path, ξ, Γ, ƛ, g: 6. kT, E_G, S(E), ⟨σv⟩, E₀: 7.
Convention: masses are atomic masses. e²/4πε₀ = 1.44 MeV fm throughout. N is the neutron number in lessons 2, 3 and 5, and the number of nuclei left in lesson 4 (said there). d is the head-on closest distance (some books write D or a = d/2).

## Challenges
| points | id | Hidden | Needs |
| --- | --- | --- | --- |
| 100 | old-rock | age and initial ratio (Rb–Sr isochron) | no-hands |
| 200 | two-clocks | two half-lives and a background | no-hands |
| 300 | too-close | contact distance of an unknown nucleus | bounced-back, missing-mass |
| 300 | one-bounce | mass of an unknown moderator | slow |
| 400 | sharp-dip | width and strength of a resonance seen through a thick foil | slow |
| 500 | star-lab | charge and S-factor; extrapolate to a star | stars, no-hands |

## Status
- [x] 1 bounced-back (sims, test, play, maths)
- [x] 2 missing-mass
- [x] 3 valley
- [x] 4 no-hands
- [x] 5 magic
- [x] 6 slow
- [x] 7 stars
- [x] challenges: old-rock, two-clocks, too-close, one-bounce, sharp-dip, star-lab, with solvers
