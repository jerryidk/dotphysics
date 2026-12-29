# Classical physics: outline

Aim: finish this, then open Goldstein, Taylor, or Landau and Lifshitz and follow the notation. No source textbook was used. Everything is written from general knowledge and checked by computation. `texts` gives topics, not chapter numbers.

| # | Lesson | Surprise | Play sim | Maths sim | Key equation | Tool | Derivation |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `price` The flight nature picks | Staying in the hand has action zero, yet the real throw is lower | `paths` bend a height–time curve, find the lowest action | `nudge` real path + ε·bump, S(ε) | d/dt ∂L/∂q̇ = ∂L/∂q | functional, variation | δS by parts |
| 2 | `hoop` Pick your own coordinate | Nothing happens until a critical spin | `hoop` bead on a spinning hoop | `valley` the effective potential | L = T − V, V_eff | generalised coordinates, second derivative test | V_eff′ and V_eff″ |
| 3 | `symmetry` What never changes | The shape of the ground alone tells what is conserved | `ground` reshape a frictionless landscape, watch four gauges | `string` puck on a string through a hole | p = ∂L/∂q̇, Noether | cyclic coordinates | d/dt(p δq) = δL |
| 4 | `orbit` Falling and missing | Brake to catch up | `chase` throw a capsule, meet the station | `radial` V_eff(r) beside the orbit, force 1/rⁿ | E = ½mṙ² + V_eff(r), conic | effective potential, small oscillations | ω_r = ω_φ only for n = 2 |
| 5 | `beats` Two pendulums trade places | The one you started stops dead | `pair` coupled pendulums | `align` arrow v and arrow Kv | det(K − ω²M) = 0 | eigenvalue problem | factor the determinant |
| 6 | `map` Every motion in one picture | A patch of states is stretched, but never grows or shrinks | `flow` cloud in the phase plane of a pendulum | `slope` gradient of H and flow, at right angles | Hamilton's equations, {f,H} | Legendre transform, Poisson bracket | H from L, df/dt = {f,H} |
| 7 | `chaos` Tomorrow is unknowable | 1000 times better data buys only seconds | `double` two double pendulums, a hair apart | `strobe` Poincaré section of a driven pendulum | δ(t) = δ₀e^{λt} | Lyapunov exponent, section | the horizon t* |

Challenges: `unseen-star` 100, `fastest-slide` 200, `quiet-partner` 300, `turning-ellipse` 300, `sealed-spring` 400, `last-digit` 500.

## Notation ledger
- S, L, q̇, ∂, δ: lesson 1. T, V, q, V_eff, V″: lesson 2. p, ℓ, δq, cyclic: lesson 3. r, φ, k, e, μ: lesson 4. K, M, ω, v (mode): lesson 5. H, {f,g}, ρ: lesson 6. λ, δ(t), section: lesson 7.
- Clashes: L is the Lagrangian, so angular momentum is ℓ. T is kinetic energy in lessons 1 to 6, but a flight time or period where the text says so. k is a spring or the pull GMm in lesson 4. In quantum, δ_mn and λ mean other things. H here is a function, Ĥ there an operator.
- q̇ for a derivative in time. Poisson bracket with {q,p} = +1 (Goldstein's sign, the opposite of Landau and Lifshitz).

## Status
- [x] 1 price
- [x] 2 hoop
- [x] 3 symmetry
- [x] 4 orbit
- [x] 5 beats
- [x] 6 map
- [x] 7 chaos
- [x] challenges: unseen-star, fastest-slide, quiet-partner, turning-ellipse, sealed-spring, last-digit

## Simplified on purpose
- Hoop: friction and a faint tremble are added, so that the bead settles and can leave the exact bottom. Seen in the turning frame.
- Pendulums in lesson 5 use the small-angle equations. The station in lesson 4 is met after one lap, within 5°.
- Challenge pairs grow apart by the linearised equations, so their gap never saturates on the record.
