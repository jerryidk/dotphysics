import { cycloid, slideTime, depth } from '../sims/slide.js';
import { modes } from '../sims/partner.js';
import { orbit } from '../sims/turning.js';
import { SETTINGS } from '../sims/twinlog.js';
import { G } from '../sims/kit.js';
const t = String.raw, best = cycloid();
const bench = () => slideTime(Array.from({ length: 601 }, (_, i) => { const u = (i / 600) ** 2; return [3 * u, depth(u, .8, .1)]; })).t;
const pick = (r, lo, hi) => lo + (hi - lo) * r();
const machine = s => { const m = SETTINGS[s.k]; return { gam: m.g * s.f, lam: m.lam * s.f }; };
// Relativity: 6πGM/c²a(1−e²) per orbit, in arcseconds per century, for Mercury.
const mercury = (e = .2056) => 6 * Math.PI * 1.4766 / (.3871 * 1.495979e8 * (1 - e * e)) * 36525 / 87.969 * 180 * 3600 / Math.PI;

/** Hidden values come from `make(rand)`, where rand() is 0..1 and fixed for each player. */
export default [
  {
    id: 'unseen-star', title: 'The dark companion', color: '#c5b5ff', points: 100, needs: ['orbit'], sim: 'star', lab: ['run', 't'],
    hook: 'A star swings around something that gives no light. How heavy is it?',
    brief: t`You see the orbit face on. The star is far lighter than the dark body it circles. Choose a date and read off the star’s position. Every position you photograph stays on the picture.`,
    data: [[t`$GM$ for one solar mass`, t`$4\pi^2$ AU³/yr²`]],
    make: r => ({ M: pick(r, 3, 12), a: pick(r, 3.4, 5), e: pick(r, .3, .6), rot: pick(r, .3, 2.8), t0: r(), ox: pick(r, -.8, .8), oy: pick(r, -.8, .8) }),
    flags: [{ id: 'M', ask: 'The mass of the dark body', unit: 'solar masses', answer: s => s.M, tol: .05, near: [[s => 8 * s.M, t`Eight times too much. Kepler’s $a$ is half the long axis.`], [s => s.M / s.a, t`Check the power of $a$: it enters as a cube.`], [s => s.M * 4 * Math.PI ** 2, t`A factor $4\pi^2$ too much. It cancels in these units.`]] }],
    hints: [t`You need two numbers from the picture: the time of one lap and the size of the ellipse.`, t`$T^2=\frac{4\pi^2}{GM}a^3$. In AU, years and solar masses it reads $M=a^3/T^2$.`, t`Follow the dots around once and note when the star is back. The two points farthest apart are $2a$ from each other.`],
    writeup: [[t`T^2=\frac{4\pi^2a^3}{GM}\;\Rightarrow\;\frac{M}{M_\odot}=\frac{(a/\text{AU})^3}{(T/\text{yr})^2}`, 'You did not need to know where the dark body stands, nor how stretched the orbit is. Period and long axis are enough.'], [t`E=-\frac{GMm}{2a}`, 'Behind this lies the fact that energy depends on the long axis alone. The black hole at the centre of our galaxy was weighed in this way, from the orbits of the stars around it.']],
    texts: [['Taylor, Classical Mechanics', 'the chapter on two-body central-force problems'], ['Search for', '“star S2 orbit Sagittarius A*” and “Kepler’s third law derivation”']],
  },
  {
    id: 'fastest-slide', title: 'The fastest slide', color: '#69d391', points: 200, needs: ['price'], sim: 'slide', lab: ['go', 'sag', 'skew'],
    hook: 'From here to there without friction. Which track is quickest, and by how much?',
    brief: t`A ball starts from rest, slides without friction, and must reach a point 3 m across and 1 m down. You can bend this track only roughly, with two controls. To find the best track of all, you need the calculus of variations.`,
    data: [[t`$g$`, t`$9.8$ m/s²`]],
    flags: [
      { id: 't', ask: 'The shortest time any track can give', unit: 's', answer: () => best.t, tol: .004, near: [[() => Math.sqrt(20 / G), 'That is the straight line. The shortest way is not the quickest.'], [bench, 'That is about the best these two controls can do. The true curve is a little quicker.']] },
      { id: 'dip', ask: 'How far below the finish is the lowest point of the best track?', unit: 'm', answer: () => best.dip, tol: .02, near: [[() => best.dip + 1, 'That is the depth below the start. The finish is already 1 m down.']] },
      { id: 'taut', ask: t`Now a bowl in the shape of a cycloid, the curve drawn by a point on a rolling circle of radius $R=1$ m. The ball starts from rest anywhere on its side. How long until it reaches the bottom?`, unit: 's', answer: () => Math.PI / Math.sqrt(G), tol: .005, near: [[() => 2 * Math.PI / Math.sqrt(G), 'Twice too long. That is from one side to the other.'], [() => Math.PI / 2 / Math.sqrt(G), t`The bowl swings like a pendulum of length $4R$, not $R$.`]] },
    ],
    hints: [t`The time is $\int\sqrt{\frac{1+y'^2}{2gy}}\,dx$, with $y$ measured downwards. The integrand does not contain $x$.`, t`Then $y'\,\partial F/\partial y'-F$ is constant. That gives $y(1+y'^2)=2R$, which is a cycloid.`, t`$x=R(\theta-\sin\theta)$, $y=R(1-\cos\theta)$, and the time is $\theta\sqrt{R/g}$. Solve $\frac{\theta-\sin\theta}{1-\cos\theta}=3$ by trial.`],
    writeup: [[t`y\,(1+y'^2)=2R`, t`A symmetry again: nothing depends on $x$ itself, so one quantity is constant along the curve. It plays the part of the energy, with $x$ in place of time.`], [t`\theta_{\text{end}}=4.052,\quad R=0.620\ \text{m},\quad t=\theta_{\text{end}}\sqrt{R/g}=1.019\ \text{s}`, t`Since $\theta_{\text{end}}>\pi$, the track passes its lowest point, $2R$ below the start, and climbs back to the finish. Early speed is worth the detour.`], [t`t_{\text{bottom}}=\pi\sqrt{R/g}`, t`Along the curve, a cycloid pulls the ball back in exact proportion to the distance from the bottom. So it is a perfect oscillator, with $\omega^2=g/4R$, however far out it starts.`]],
    texts: [['Taylor, Classical Mechanics', 'the chapter on the calculus of variations, where this problem is a main example'], ['Search for', '“brachistochrone”, “tautochrone” and “Beltrami identity”']],
  },
  {
    id: 'quiet-partner', title: 'The hidden partner', color: '#ffc83d', points: 300, needs: ['beats'], sim: 'partner', lab: ['zoom', 't'],
    hook: 'You see one pendulum. Its partner hangs behind a screen. Find its length without looking.',
    brief: t`The left pendulum is $1.000$ m long. A weak spring ties it to a hidden one of another length $l$. The left angle obeys $\ddot\theta_1=-\frac{g}{1\,\mathrm m}\theta_1-\kappa(\theta_1-\theta_2)$. For the hidden angle $\theta_2$, swap 1 and 2 and put $l$ for 1 m. The left one was let go at $10^\circ$, with the hidden one at rest.`,
    data: [[t`$g$`, t`$9.8$ m/s²`], ['Friction', 'none']],
    make: r => { const kap = pick(r, .9, 1.6), d = kap * pick(r, 1.05, 1.7) * (r() < .5 ? -1 : 1); return { kap, len: G / (G + d) }; },
    flags: [
      { id: 'kap', ask: t`The strength $\kappa$ of the spring, as in the equation`, unit: '1/s²', answer: s => s.kap, tol: .05, near: [[s => { const m = modes(s); return (m.hi ** 2 - m.lo ** 2) / 2; }, t`That would be right for equal pendulums. But the left one never stops dead, so they are not equal.`], [s => 2 * s.kap, t`Twice too large. Look at the off-diagonal entry of $K$.`]] },
      { id: 'len', ask: t`The length $l$ of the hidden pendulum`, unit: 'm', answer: s => s.len, tol: .015, near: [[s => 1 / (2 - 1 / s.len), 'Right difference, wrong direction. The mean frequency tells you whether the partner is faster or slower.']] },
    ],
    hints: [t`Write the matrix $K/m$. Its eigenvalues are $\omega_\pm^2$. The motion of the left one is a sum of two cosines with unequal weights.`, t`The swing varies between $10^\circ$ and $10^\circ\cdot|\cos2\phi|$, where $\cos2\phi=(K_{11}-K_{22})/D$ and $D=\omega_+^2-\omega_-^2$.`, t`Beats give $\omega_+-\omega_-$, and counting swings gives the stronger frequency. Then $2\kappa=D\sin2\phi$, and $\omega_+^2+\omega_-^2=K_{11}+K_{22}$ settles the sign.`],
    writeup: [[t`\frac{K}{m}=\begin{pmatrix}\omega_1^2+\kappa&-\kappa\\-\kappa&\omega_2^2+\kappa\end{pmatrix},\quad D=\sqrt{(\omega_1^2-\omega_2^2)^2+4\kappa^2}`, t`Here $\omega_1^2=g/(1\,\mathrm m)$ and $\omega_2^2=g/l$. Two unequal pendulums, one symmetric matrix, two eigenvalues.`], [t`\theta_1(t)=\theta_0\left(\cos^2\!\phi\,\cos\omega_+t+\sin^2\!\phi\,\cos\omega_-t\right),\quad\tan2\phi=\frac{2\kappa}{\omega_1^2-\omega_2^2}`, 'The weights are the squared components of the modes. Unequal weights never cancel fully, so part of the swing always stays on the left.'], [t`\frac{\theta_{\min}}{\theta_0}=|\cos2\phi|`, 'It is the same algebra as in the two wells of quantum physics, where the tilt between the wells takes the place of the difference in length.']],
    texts: [['Taylor, Classical Mechanics', 'the chapter on coupled oscillators and normal modes'], ['Landau and Lifshitz, Mechanics', 'the chapter on small oscillations'], ['Search for', '“beats of coupled oscillators”, “avoided crossing”']],
  },
  {
    id: 'turning-ellipse', title: 'The turning ellipse', color: '#7cc4ff', points: 300, needs: ['orbit'], sim: 'turning', lab: ['run', 't'],
    hook: 'This planet’s ellipse creeps round. Something besides 1/r² is pulling. How strong is it?',
    brief: t`The star has exactly one solar mass. Besides gravity the planet feels a small extra pull that falls off as $1/r^3$. Per unit mass, its potential energy is $-\frac{GM}{r}-\frac{\beta}{r^2}$. Read distance and angle at any time.`,
    data: [[t`$GM$`, t`$4\pi^2=39.478$ AU³/yr²`], ['Mercury', t`$a=0.3871$ AU, $e=0.2056$, $T=87.97$ days`], [t`$GM_\odot/c^2$`, t`$1.4766$ km, with $1$ AU $=1.4960\times10^8$ km`]],
    make: r => ({ p: pick(r, .8, 1.15), e: pick(r, .3, .5), nu: 1 / (1 + pick(r, .048, .08)), f0: pick(r, 0, 6) }),
    flags: [
      { id: 'adv', ask: 'By what angle does the point nearest to the star move round per orbit?', unit: 'degrees', answer: s => 360 * (1 / s.nu - 1), tol: .03, near: [[s => 360 / s.nu, 'That is the whole angle from near to near. How much is it beyond a full turn?'], [s => 180 * (1 / s.nu - 1), 'That is from the nearest point to the farthest. Go on to the next nearest one.']] },
      { id: 'beta', ask: t`The strength $\beta$ of the extra pull`, unit: 'AU⁴/yr²', answer: s => orbit(s).beta, tol: .03, near: [[s => 2 * orbit(s).beta, t`A factor 2. The force is $2\beta/r^3$, but the flag is the $\beta$ in the potential.`], [s => orbit(s).h ** 2 * (1 / s.nu - 1), t`Close. You used the formula for a tiny effect, but here the exact one is needed.`]] },
      { id: 'gr', ask: t`General relativity adds $-\frac{GMh^2}{c^2r^3}$ to the energy per unit mass, with $h=r^2\dot\varphi$. By how much does Mercury’s ellipse turn per century?`, unit: 'arcseconds', answer: () => mercury(), tol: .01, near: [[() => mercury() / 3, 'A factor 3 is missing. It comes from the slope of $1/r^3$.'], [() => mercury(0), t`You have used $a$ in place of $a(1-e^2)$.`], [() => mercury() / (36525 / 87.969), 'That is per orbit. The flag wants a century.']] },
    ],
    hints: [t`Angular momentum per mass, $h=r^2\dot\varphi$, is constant. An extra $-\beta/r^2$ looks just like a change of the term $h^2/2r^2$.`, t`So $u=1/r$ obeys $u''+\nu^2u=GM/h^2$ with $\nu^2=1-2\beta/h^2$, where the prime is $d/d\varphi$. From near to near takes the angle $2\pi/\nu$.`, t`Get $h$ from two readings close together at the nearest point, and the turning angle from many orbits, not one. For Mercury, $u''+u=GM/h^2+3GMu^2/c^2$: put the unperturbed orbit in the last term, and keep the part that changes $\nu$.`],
    writeup: [[t`u''+\left(1-\frac{2\beta}{h^2}\right)u=\frac{GM}{h^2}`, t`The extra term has the same shape as the centrifugal one, so the problem stays exactly solvable. The orbit is an ellipse in the angle $\nu\varphi$.`], [t`\Delta\varphi=2\pi\left(\frac1\nu-1\right),\qquad\beta=\frac{h^2}{2}(1-\nu^2)`, 'You read one angle and one speed, and got a force.'], [t`\Delta\varphi_{\text{GR}}=\frac{6\pi GM}{c^2a(1-e^2)}\;\Rightarrow\;43''\ \text{per century}`, 'Mercury’s orbit turns by some 574 arcseconds per century against the stars. The other planets explain all but 43 of them. Einstein’s theory gave the rest without any free number.']],
    texts: [['Goldstein, Poole and Safko, Classical Mechanics', 'the chapter on the central force problem, and the part on canonical perturbation theory'], ['Landau and Lifshitz, Mechanics', 'the section on Kepler’s problem'], ['Search for', '“Newton’s theorem of revolving orbits” and “perihelion precession of Mercury”']],
  },
  {
    id: 'sealed-spring', title: 'The sealed spring', color: '#ffa3c7', points: 400, needs: ['map'], sim: 'sealed', lab: ['slow', 'a', 'reset'],
    hook: 'A particle rattles in a closed box. Turn one knob slowly, and the energy tells you the shape inside.',
    brief: t`Inside the box a particle of mass 1 moves in $V(x)=a\,|x|^n$, with $n$ unknown. The knob sets $a$. The lamp flashes when the particle crosses the centre. There is no friction, yet the energy changes when you turn the knob.`,
    data: [['Range of the knob', t`$a=1$ to $64$`]],
    make: r => ({ n: Math.round((r() < .3 ? pick(r, 1.3, 1.65) : pick(r, 2.6, 5.2)) * 100) / 100 }),
    flags: [
      { id: 'n', ask: t`The exponent $n$ in $V(x)$`, answer: s => s.n, tol: .05, near: [[s => 2 / (s.n + 2), t`That is the slope of $\ln E$ against $\ln a$. Now find how it depends on $n$.`], [s => s.n + 2, t`You are one subtraction away.`]] },
      { id: 'far', ask: t`By what factor would $E$ grow if $a$ were turned up slowly by a factor of 1000?`, answer: s => 1000 ** (2 / (s.n + 2)), tol: .08, near: [[() => Math.sqrt(1000), t`That is the rule for a spring with $n=2$. This is not one.`], [() => 1000, 'That would hold if the particle always stood still at its turning point.']] },
      { id: 'kick', ask: t`Now switch the motor off, so that $a$ jumps to $4a$ in an instant, at a random moment. What is the average factor by which $E$ grows?`, answer: s => 1 + 6 / (s.n + 2), tol: .04, near: [[() => 4, 'Only if the jump comes at the turning point. At other moments part of the energy is kinetic.'], [() => 2.5, t`You took half the energy as potential. That is true for $n=2$ only. What does the virial theorem say?`]] },
    ],
    hints: [t`If a parameter changes slowly compared with the motion, the area of the loop in phase space, $J=\oint p\,dx$, stays the same.`, t`Scale $x$ and $p$ to find $J\propto E^{\frac12+\frac1n}\,a^{-\frac1n}$. Constant $J$ then gives $E\propto a^{2/(n+2)}$.`, t`Leave the motor on slow, note $E$ at $a=1$ and at $a=64$, and take logarithms. For the last flag, $\langle V\rangle=\frac{2}{n+2}E$ from the virial theorem.`],
    writeup: [[t`J=\oint p\,dx=\oint\sqrt{2(E-a|x|^n)}\,dx\;\propto\;E^{\frac12+\frac1n}a^{-\frac1n}`, t`Substitute $x=(E/a)^{1/n}y$, and everything that depends on $E$ and $a$ comes out in front.`], [t`J=\text{const}\;\Rightarrow\;E\propto a^{\frac{2}{n+2}}`, t`For a spring, $n=2$ gives $E\propto\sqrt a\propto\omega$. So $E/\omega$ is kept. That is why slow changes leave the quantum number $E/\hbar\omega$ alone, and why early quantum theory was built on $J$.`], [t`2\langle T\rangle=n\langle V\rangle\;\Rightarrow\;\frac{\langle E'\rangle}{E}=1+3\,\frac{\langle V\rangle}{E}=1+\frac{6}{n+2}`, t`A sudden change works on the energy of the moment, a slow one on the whole loop. The two answers for a factor of 4 are not the same: slowly it is only $4^{2/(n+2)}$.`]],
    texts: [['Landau and Lifshitz, Mechanics', 'the section on adiabatic invariants'], ['Goldstein, Poole and Safko, Classical Mechanics', 'the parts on action-angle variables and on adiabatic invariants'], ['Search for', '“adiabatic invariant” and “virial theorem power-law potential”']],
  },
  {
    id: 'last-digit', title: 'The last digit', color: '#ff7350', points: 500, needs: ['chaos', 'map'], sim: 'twinlog', lab: ['run', 'drive', 't'],
    hook: 'A chaotic machine with its label torn off. Find its exponents, and the dimension of its attractor.',
    brief: t`The machine is a damped pendulum with a periodic drive: $\ddot\theta=-\omega_0^2\sin\theta-\gamma\dot\theta+A\cos\Omega t$. Nothing is known but this. With the drive on, it launches pairs of runs that start $10^{-9}$ apart, and records the logarithm of the gap between them. The gap is calculated as if it always stayed tiny. With the drive off, the pendulum swings free.`,
    make: r => ({ k: Math.floor(r() * SETTINGS.length), f: pick(r, .85, 1.6) }),
    flags: [
      { id: 'gam', ask: t`The damping $\gamma$`, unit: '1/s', answer: s => machine(s).gam, tol: .05, near: [[s => machine(s).gam / 2, t`The height of the swing falls as $e^{-\gamma t/2}$. You have the exponent, not yet $\gamma$.`]] },
      { id: 'lam', ask: t`The largest Lyapunov exponent $\lambda_1$`, unit: '1/s', answer: s => machine(s).lam, tol: .1, near: [[s => machine(s).lam / Math.LN10, t`That is the slope of $\log_{10}$. The exponent is defined with the natural logarithm.`]] },
      { id: 'dim', ask: t`The Kaplan–Yorke dimension $1+\lambda_1/|\lambda_2|$ of the attractor, as seen in the strobe section`, answer: s => { const m = machine(s); return 1 + m.lam / (m.lam + m.gam); }, abs: .024, near: [[s => { const m = machine(s); return 1 + m.lam / m.gam; }, t`$\lambda_2$ is not $-\gamma$. Which sum equals $-\gamma$?`], [s => { const m = machine(s); return 2 + m.lam / (m.lam + m.gam); }, 'That is for the full flow, with time as a third direction. The section has one dimension less.']] },
    ],
    hints: [t`Switch the drive off and compare the heights of peaks far apart. With the drive on, a single pair is noisy, so average many.`, t`Take the slope of the mean line after its first few seconds, and multiply by $\ln10$.`, t`The equation shrinks every area of the $(\theta,\dot\theta)$ plane as $e^{-\gamma t}$. Therefore $\lambda_1+\lambda_2=-\gamma$.`],
    writeup: [[t`\theta(t)\sim e^{-\gamma t/2}\cos(\omega t+\varphi)`, 'Energy goes as the square of the swing, so it falls as $e^{-\\gamma t}$.'], [t`\lambda_1=\ln10\,\frac{d}{dt}\langle\log_{10}\delta(t)\rangle`, 'Average the logarithm and not the gap itself. The mean gap is ruled by a few rare, wild pairs.'], [t`\lambda_1+\lambda_2=\frac{\partial\dot\theta}{\partial\theta}+\frac{\partial\ddot\theta}{\partial\dot\theta}=-\gamma`, t`Liouville’s theorem with friction. The divergence of the flow is the same everywhere, so this sum is exact.`], [t`D_{KY}=1+\frac{\lambda_1}{|\lambda_2|}=1+\frac{\lambda_1}{\lambda_1+\gamma}`, 'The attractor is more than a line and less than a surface. Two numbers measured on a strip chart tell you how much more. That this equals the information dimension is a conjecture, well supported for typical attractors.']],
    texts: [['Kaplan and Yorke, “Chaotic behavior of multidimensional difference equations” (1979)', 'where the formula comes from'], ['Strogatz, Nonlinear Dynamics and Chaos', 'the chapters on the Lorenz equations, fractals and strange attractors'], ['Search for', '“Lyapunov dimension”, “Kaplan–Yorke conjecture”']],
  },
];
