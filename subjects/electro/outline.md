# Electrodynamics: outline

Towards: Griffiths, then Jackson. SI units. Written from general knowledge of the field, not from one source book.

| # | Lesson | Surprise | Simulations (play, maths) | Key equation | Maths tool |
| --- | --- | --- | --- | --- | --- |
| 1 | field-lines | A strong charge just outside a closed surface changes the net flux by nothing | `flux`, `divbox` | ∇·E = ρ/ε₀ | surface integral, divergence, delta function |
| 2 | rubber-sheet | No arrangement of repelling posts can trap a charge | `sheet`, `strip` | ∇²V = −ρ/ε₀ | Laplace, uniqueness, separation of variables, images |
| 3 | whirls | A paddle wheel beside the wire is swept round but doesn't spin | `whirl`, `gauge` | ∇×B = μ₀J | curl, vector potential, gauge |
| 4 | slow-magnet | Copper isn't magnetic, yet it nearly stops a falling magnet; a slit cures it | `pipe`, `pass` | ∇×E = −∂B/∂t | flux rule, Lenz, linear drag |
| 5 | light | Nothing the source does changes the speed of the wave | `ripple`, `match` | c = 1/√(μ₀ε₀) | curl of a curl, wave equation, Poynting |
| 6 | shake | Far field lines still point to where the charge would have been | `kink`, `lobes` | P = q²a²/6πε₀c³ | retarded time, 1/r field, Larmor |
| 7 | two-views | Magnetism in one view is pure electricity in another | `ride`, `boost` | ∂_μF^{μν} = μ₀J^ν | Lorentz transformation, tensor, invariants |

Challenges: `fall-off` 100, `over-the-plate` 200, `skin` 300, `waveguide` 400, `spiral` 400, `parallel-frame` 500.

## Notation ledger
E, q, Φ, ∮, da, ρ, ε₀, ∇·, δ³ (1); V, ∇, ∇², image charge (2); B, J, I, μ₀, ∇×, A, χ (3); Φ_B, emf (4); ∂/∂t, displacement current, k, ω, c, S (5); t_r, a, P, θ (6); β, γ, x^μ, J^μ, F^{μν}, ∂_μ (7).

## Conventions
- Metric signs (+,−,−,−), so F^{0i} = −Eⁱ/c as in Jackson. Griffiths uses (−,+,+,+). His F^{μν} has every sign reversed, and he writes ∂_νF^{μν}=μ₀J^μ, which says the same. Lesson 7 mentions the signs, not the metric.
- In quantum, ψ, φ and E mean other things. Here E is a field, V a potential in volts, λ a wavelength or a charge per length.

## Simplified
Lesson 1 and 3 use long rods and wires seen end on (an exact 2D problem). Lesson 4 treats the magnet as a point dipole in a long pipe and ignores self-inductance. Lesson 7 exaggerates the speeds in the wire.

## Status
- [x] 1 field-lines
- [x] 2 rubber-sheet
- [x] 3 whirls
- [x] 4 slow-magnet
- [x] 5 light
- [x] 6 shake
- [x] 7 two-views
- [x] challenges written, solvers in attacks.js
- [x] check, tests and playtest pass; screenshots reviewed
- Order and topics follow the brief. The slit in lesson 4 keeps a guessed 3% of the braking.
