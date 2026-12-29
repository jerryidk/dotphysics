const t = String.raw;
const xiOf = A => { const a = ((A - 1) / (A + 1)) ** 2; return 1 + a * Math.log(a) / (1 - a); };
/** Width of the dip at half depth, in units of Γ, for optical depth D at the centre. */
const dipWidth = D => Math.sqrt(D / -Math.log((1 + Math.exp(-D)) / 2) - 1);
const depth = s => 1.5e-4 * 4 * 6.514e5 / s.E0 * .75 * s.Gn / s.G;
const HBAR = 6.582e-16;
/** The star of the last challenge: 30 million kelvin. */
const KT = 8.617333e-8 * 30e6, root = Z => Math.PI / 137.036 * Z * Math.sqrt(2 * 870e3), gamowPeak = Z => (root(Z) * KT / 2) ** (2 / 3);

/** Hidden values come from `make(rand)`, where rand() is 0..1 and fixed for each player. */
export default [
  {
    id: 'old-rock', title: 'How old is this rock?', color: '#ffa3c7', points: 100, needs: ['no-hands'], sim: 'rock', set: { grain: 1 }, lab: ['run', 'grain'],
    hook: 'Five grains from one rock, and nobody knows how much strontium it started with.',
    brief: t`Rubidium-87 decays to strontium-87. When the rock froze, all its minerals had the same $^{87}\mathrm{Sr}/{}^{86}\mathrm{Sr}$, but different amounts of rubidium. Strontium-86 is stable and nothing makes it. Date the rock.`,
    data: [[t`$\lambda$ of $^{87}\mathrm{Rb}$`, t`$1.397\times10^{-11}$ per year`], ['Assumed', 'no rubidium or strontium got in or out']],
    make: r => ({ age: Math.round((1.6 + 2.8 * r()) * 100) / 100, first: Math.round((.7 + .006 * r()) * 1e4) / 1e4, k: .85 + .3 * r() }),
    flags: [
      { id: 'age', ask: 'The age of the rock', unit: 'billion years', answer: s => s.age, tol: .03, near: [[s => s.age * 1000, 'The right digits, but in million years.'], [s => s.age * Math.LN2, t`You used $1/\lambda$ and $T_{1/2}$ as if they were the same. They differ by $\ln2$.`]] },
      { id: 'first', ask: t`The ratio $^{87}\mathrm{Sr}/{}^{86}\mathrm{Sr}$ on the day it froze`, answer: s => s.first, abs: .0008 },
    ],
    hints: ['One grain can’t tell old strontium from new. Compare grains.', t`Today $y=y_0+x\,(e^{\lambda t}-1)$, where $x$ is the first ratio on the display and $y$ the second.`, t`Measure the poorest and the richest grain well. The slope of the line through them is $e^{\lambda t}-1$, and its value at $x=0$ is $y_0$.`],
    writeup: [[t`\left(\frac{{}^{87}\mathrm{Sr}}{{}^{86}\mathrm{Sr}}\right)=\left(\frac{{}^{87}\mathrm{Sr}}{{}^{86}\mathrm{Sr}}\right)_0+\frac{{}^{87}\mathrm{Rb}}{{}^{86}\mathrm{Sr}}\left(e^{\lambda t}-1\right)`, 'All grains of one age lie on one line, the isochron. The rock itself tells you what it started with.'], [t`t=\frac1\lambda\ln(1+\text{slope})`, 'If the points don’t lie on a line, something got in or out, and the method warns you. That is why it is trusted.']],
    texts: [['Krane, Introductory Nuclear Physics', 'the section on radioactive dating'], ['Search for', '“isochron dating” and “rubidium–strontium dating”']],
  },
  {
    id: 'two-clocks', title: 'Two clocks in one box', color: '#7cc4ff', points: 200, needs: ['no-hands'], sim: 'counter', lab: ['run', 'read', 'lead', 'x'],
    hook: 'A sample holds two kinds of radioactive nuclei at once. Tell them apart by counting clicks.',
    brief: t`The sample holds two kinds of radioactive nuclei. The counter clicks when either kind decays, and also from radiation in the room. Both kinds decay into something stable, and the counter catches both equally well. Clicks come at random, so repeat your counts.`,
    make: r => ({ a1: 1500 + 800 * r(), T1: Math.round((9 + 9 * r()) * 10) / 10, a2: 500 + 200 * r(), T2: Math.round(150 + 80 * r()), bg: 25 + 20 * r() }),
    flags: [
      { id: 'slow', ask: 'The longer half-life', unit: 'min', answer: s => s.T2, tol: .035, near: [[s => s.T2 / Math.LN2, t`That is the mean lifetime $1/\lambda$. The half-life is shorter by $\ln2$.`], [s => s.T2 / 60, 'The right value in hours. The flag wants minutes.']] },
      { id: 'fast', ask: 'The shorter half-life', unit: 'min', answer: s => s.T1, tol: .05, near: [[s => s.T1 / Math.LN2, t`That is the mean lifetime $1/\lambda$. The half-life is shorter by $\ln2$.`]] },
      { id: 'mix', ask: 'At the start, how many short-lived nuclei were there for each long-lived one?', answer: s => s.a1 * s.T1 / (s.a2 * s.T2), tol: .08, near: [[s => s.a1 / s.a2, t`That is the ratio of activities. The number of nuclei is $N=\mathcal A/\lambda$.`], [s => s.a2 * s.T2 / (s.a1 * s.T1), 'Upside down.']] },
    ],
    hints: ['The curve never reaches zero. What is left at the end comes from the room, not the sample. You can count the room alone with “Keep the sample outside”.', 'Take the room away from every reading. On a log scale, what remains at late times is a straight line.', t`Fit that line at late times, extend it back to the start and subtract it. The rest is the short-lived kind alone. Its slope gives $T_1$, and $N=\mathcal A\,T_{1/2}/\ln2$.`],
    writeup: [[t`R(t)=\mathcal A_1\,2^{-t/T_1}+\mathcal A_2\,2^{-t/T_2}+R_0`, 'Work from late to early times: first the room, then the long-lived kind, then the short-lived one. Each step removes one unknown.'], [t`\frac{N_1}{N_2}=\frac{\mathcal A_1T_1}{\mathcal A_2T_2}`, 'The kind that clicks most often need not be the most common. It may only decay faster.']],
    texts: [['Krane, Introductory Nuclear Physics', 'the chapter on radioactive decay'], ['Search for', '“decay curve analysis” and “background subtraction”']],
  },
  {
    id: 'too-close', title: 'Too close for Rutherford', color: '#ffc83d', points: 300, needs: ['bounced-back', 'missing-mass'], sim: 'probe', set: { th: 90 }, lab: ['run', 'read', 'E', 'th'],
    hook: 'An unnamed foil. Push alphas closer and closer until the point charge turns out to have a size.',
    brief: t`Alphas scatter off a foil of one unknown kind of nucleus. At low energy they feel only its charge. When they touch the nucleus some are swallowed, and fewer scatter than Rutherford’s formula says. Angles and energies are given in the centre-of-mass frame.`,
    data: [[t`$e^2/4\pi\varepsilon_0$`, '1.44 MeV fm'], ['Contact', 'where the count is half of Rutherford’s'], ['At contact', t`the closest distance is $1.45\,(A^{1/3}+4^{1/3})$ fm`], ['Units', t`$1\ \text{fm}^2=10$ mb`]],
    make: r => { const [Z, A] = [[28, 58], [32, 74], [40, 90], [46, 106], [50, 120], [58, 140], [66, 162]][Math.floor(r() * 7)]; return { Z, A }; },
    flags: [
      { id: 'Z', ask: t`The charge number $Z$ of the foil`, answer: s => s.Z, abs: .8, near: [[s => 2 * s.Z, 'Twice too large. The alpha carries two charges itself.']] },
      { id: 'R', ask: 'The closest distance at contact', unit: 'fm', answer: s => 1.45 * (Math.cbrt(s.A) + Math.cbrt(4)), tol: .03 },
      { id: 'A', ask: t`The mass number $A$ of the foil`, answer: s => s.A, tol: .1, near: [[s => (Math.cbrt(s.A) + Math.cbrt(4)) ** 3, 'You gave all of the distance to the foil. The alpha has a size too.']] },
    ],
    hints: [t`First stay at low energy, where the formula holds. There $\frac{d\sigma}{d\Omega}\,E^2$ is constant, and its value gives $Z$.`, t`At angle $\theta$ the closest distance isn’t $d=2Z\cdot1.44/E$. It is $\frac d2\left(1+\frac{1}{\sin(\theta/2)}\right)$.`, t`Divide each reading by Rutherford’s value. Find the energy where the ratio is $\tfrac12$ and turn it into a distance. Another angle gives another energy, but should give the same distance.`],
    writeup: [[t`Z=\frac{2E}{1.44}\,\sin^2\!\frac\theta2\,\sqrt{\frac{d\sigma}{d\Omega}}`, 'At low energy only the charge matters. This is how scattering first tied the charge of the nucleus to the place in the periodic table. Energy in MeV, and the root in fm.'], [t`r_{\min}=\frac d2\left(1+\frac{1}{\sin(\theta/2)}\right)`, t`Follows from conserving energy and angular momentum on the hyperbola. For $\theta=180^\circ$ it returns $d$.`], [t`A=\left(\frac{r_{\min}}{1.45\ \text{fm}}-4^{1/3}\right)^{3}`, t`The constant 1.45 fm is larger than the 1.2 fm for the charge radius, since the nuclear force reaches a little beyond the surface. $A$ goes with the cube, and the alpha’s share is taken off first, so a small error in distance more than triples.`]],
    texts: [['Krane, Introductory Nuclear Physics', 'the sections on Coulomb scattering and on the nuclear radius'], ['Search for', '“quarter-point recipe”, “grazing angle” and “strong absorption radius”']],
  },
  {
    id: 'one-bounce', title: 'One bounce', color: '#69d391', points: 300, needs: ['slow'], sim: 'kick', lab: ['run', 'm'],
    hook: 'Neutrons bounce once off an unknown nucleus. Say how heavy it is, and how well it would slow them.',
    brief: t`The neutrons in the beam have exactly 1000 keV. Each bounces once off a nucleus in the target. In the centre-of-mass frame the neutrons leave equally in all directions. The detector blurs each energy by about 12 keV. The target contains one kind of nucleus.`,
    data: [['Goal of slowing', 'from 2 MeV to 1 eV'], ['Assumed', 'nuclei at rest, elastic bounces only']],
    make: r => ({ A: [4, 7, 9, 12, 14, 16, 19][Math.floor(r() * 7)] }),
    flags: [
      { id: 'A', ask: t`The mass number $A$ of the target`, answer: s => s.A, abs: .45, near: [[s => { const a = ((s.A - 1) / (s.A + 1)) ** 2; return (1 + a) / (1 - a); }, t`You took the edge to be $\frac{A-1}{A+1}$. That is the ratio of speeds. Energies go as the square.`]] },
      { id: 'n', ask: t`The average number of bounces off this nucleus that slow a neutron from 2 MeV to 1 eV (use the whole number $A$)`, answer: s => Math.log(2e6) / xiOf(s.A), tol: .012, near: [[s => Math.log(2e6) / -Math.log((1 + ((s.A - 1) / (s.A + 1)) ** 2) / 2), t`You took the logarithm of the average energy. You need the average of the logarithm, $\overline{\ln(E/E')}$.`]] },
    ],
    hints: ['The lowest energy a neutron can have after its bounce belongs to a head-on hit.', t`The energies fill the range from $\alpha E$ to $E$ evenly, with $\alpha=\left(\frac{A-1}{A+1}\right)^2$. The edge sits where the count is half of the plateau.`, t`Average over the even spread: $\xi=\frac{1}{1-\alpha}\int_\alpha^1\ln\frac1x\,dx=1+\frac{\alpha\ln\alpha}{1-\alpha}$. Then divide $\ln(E_{\text{start}}/E_{\text{end}})$ by it.`],
    writeup: [[t`\frac{E'}{E}=\frac{A^2+1+2A\cos\theta}{(A+1)^2}`, t`$E'$ is linear in $\cos\theta$, and all values of $\cos\theta$ are equally likely. Hence the flat box.`], [t`\alpha=\left(\frac{A-1}{A+1}\right)^2\Rightarrow A=\frac{1+\sqrt\alpha}{1-\sqrt\alpha}`, 'The left edge of the box weighs the nucleus.'], [t`\bar n=\frac{\ln(2\times10^6)}{\xi},\quad\xi=1+\frac{\alpha\ln\alpha}{1-\alpha}`, 'Each bounce multiplies the energy by a random factor. Products become sums under a logarithm, and sums have simple averages.']],
    texts: [['Krane, Introductory Nuclear Physics', 'the chapter on neutron physics, on moderation'], ['Search for', '“neutron moderation” and “average logarithmic energy decrement”']],
  },
  {
    id: 'sharp-dip', title: 'A lifetime too short to time', color: '#c5b5ff', points: 400, needs: ['slow'], sim: 'dip', lab: ['run', 'read', 'E'],
    hook: 'A nucleus catches a neutron and holds it for femtoseconds. Time it with a foil.',
    brief: t`Slow neutrons pass a foil. Near one energy they form an excited nucleus and vanish from the beam. The foil isn’t thin, so the dip doesn’t have the shape of the cross-section. The target has spin $\tfrac12$ and the excited state has spin 1.`,
    data: [['Foil', t`$1.50\times10^{-4}$ atoms per barn`], [t`$\pi\rlap{\raisebox{0.28em}{-}}\lambda^2$ for a neutron`, t`$6.51\times10^5$ b, divided by $E$ in eV`], [t`$\hbar$`, t`$6.58\times10^{-16}$ eV s`], ['Ignored', 'blur of the instrument, motion of the atoms, other scattering']],
    make: r => { const G = .09 + .08 * r(); return { E0: Math.round((4.3 + 1.4 * r()) * 100) / 100, G, Gn: G * (.09 + .08 * r()) }; },
    flags: [
      { id: 'tau', ask: 'The mean lifetime of the excited nucleus', unit: 'fs', answer: s => HBAR / s.G * 1e15, tol: .05, near: [[s => HBAR / (s.G * dipWidth(depth(s))) * 1e15, t`You used the width of the dip. The dip saturates, so it is wider than the cross-section. Go back to $\sigma$ first.`], [s => 2 * HBAR / s.G * 1e15, t`Twice too long. $\Gamma$ is the full width, not the half width.`]] },
      { id: 'gn', ask: t`The neutron width $\Gamma_n$, the part of $\Gamma$ for decays that send the neutron out again`, unit: 'meV', answer: s => s.Gn * 1000, tol: .06, near: [[s => s.Gn * 750, t`Include the spin factor $g=\frac{2J+1}{2(2I+1)}$.`], [s => s.Gn * 4000, t`At the peak $\frac{\Gamma_n\Gamma}{\Gamma^2/4}=\frac{4\Gamma_n}{\Gamma}$. You lost the 4.`]] },
    ],
    hints: [t`The beam fades as $e^{-n\sigma x}$. Undo that before you look for a width.`, t`$n\sigma x=-\ln(\text{share let through})$. Its full width at half height is $\Gamma$, and $\tau=\hbar/\Gamma$.`, t`The total cross-section peaks at $\sigma_0=4\pi\rlap{\raisebox{0.28em}{-}}\lambda^2\,g\,\Gamma_n/\Gamma$ with $g=\frac{2J+1}{2(2I+1)}=\frac34$. If the bottom of the dip is noisy, fit the sides: $1/\sigma$ is a parabola in $E$, apart from the slow $1/E$ in front.`],
    writeup: [[t`T(E)=e^{-n\sigma(E)x}\;\Rightarrow\;\sigma(E)=-\frac{\ln T}{nx}`, 'Where the foil is nearly black, a large change of the cross-section hardly shows. So the dip has a flat bottom and looks too wide.'], [t`\sigma(E)=\pi\rlap{\raisebox{0.28em}{-}}\lambda^2\,g\,\frac{\Gamma_n\Gamma}{(E-E_0)^2+\Gamma^2/4}`, t`Summed over every way out, $\Gamma_b$ becomes $\Gamma$. This is the total cross-section.`], [t`\tau=\frac\hbar\Gamma,\qquad\Gamma_n=\frac{\sigma_0\,\Gamma}{4\pi\rlap{\raisebox{0.28em}{-}}\lambda^2g}`, 'Width gives the lifetime, height gives the share of decays that return the neutron. Here that is about one in ten. In the other cases the nucleus settles by gamma rays.']],
    texts: [['Krane, Introductory Nuclear Physics', 'the parts on resonance reactions and neutron cross-sections'], ['Search for', '“neutron transmission resonance analysis” and “Breit–Wigner formula”']],
  },
  {
    id: 'star-lab', title: 'Bring a star into the lab', color: '#ff9f45', points: 500, needs: ['stars', 'no-hands'], sim: 'starlab', lab: ['run', 'read', 'E'],
    hook: 'Your accelerator can’t reach the energies of a star. Work out what happens there anyway.',
    brief: t`Protons hit a target of one unknown light nucleus. You can measure the fusion cross-section above 200 keV, but the star works far below, at 30 million kelvin. The S-factor changes slowly, and in a straight line, with energy.`,
    data: [[t`$\mu c^2$`, '870 MeV'], [t`$\alpha$`, '1/137.04'], [t`$k$`, t`$8.617\times10^{-8}$ keV per kelvin`], [t`$\sigma(E)$`, t`$\frac{S(E)}{E}\,e^{-\sqrt{E_G/E}}$, no resonances nearby`]],
    make: r => ({ Z: 3 + Math.floor(5 * r()), S: Math.round((.6 + 4 * r()) * 100) / 100, k: (2 + 3 * r()) * 1e-4 }),
    flags: [
      { id: 'Z', ask: t`The charge number $Z$ of the target`, answer: s => s.Z, abs: .2, near: [[s => s.Z * Math.PI, t`A factor $\pi$ is missing in the exponent.`], [s => s.Z * Math.SQRT2, t`Check the 2 in $E_G=2\mu c^2(\pi\alpha Z)^2$.`]] },
      { id: 'S', ask: t`The S-factor at zero energy, $S(0)$`, unit: 'keV b', answer: s => s.S, tol: .05, near: [[s => s.S * (1 + 500 * s.k), t`That is $S$ in the middle of your range. Follow it down to zero.`], [s => s.S / 1000, 'The right digits, but in MeV b.']] },
      { id: 'E0', ask: 'The energy at which most fusions happen in the star', unit: 'keV', answer: s => gamowPeak(s.Z), tol: .015, near: [[s => root(s.Z) * KT / 2, t`You are at $E_0^{3/2}$. Take the power $\tfrac23$.`], [() => 1.5 * KT, 'That is the average thermal energy. Most of the fusion comes from much rarer, faster pairs.']] },
      { id: 'n', ask: t`Near 30 million kelvin $\langle\sigma v\rangle\propto T^{\,n}$. Find $n$ (Gamow peak approximation, constant $S$)`, answer: s => (3 * gamowPeak(s.Z) / KT - 2) / 3, tol: .02, near: [[s => gamowPeak(s.Z) / KT, t`You have $\tau/3$. The $T^{-3/2}$ in front and the changing width of the peak take off $\tfrac23$.`], [s => 3 * gamowPeak(s.Z) / KT, t`That is $\tau$. How does $e^{-\tau}$ change when $\tau\propto T^{-1/3}$?`]] },
    ],
    hints: [t`Remove the $1/E$ first. Plot $\ln(\sigma E)$ against $1/\sqrt E$. What is the slope?`, t`The slope is close to $-\sqrt{E_G}=-\pi\alpha Z\sqrt{2\mu c^2}$, but the drift of $S$ bends it a little. $Z$ is a whole number, so round, and then use the exact value.`, t`With $Z$ known, compute $S(E)=\sigma E\,e^{\sqrt{E_G/E}}$ for many energies, draw the line and extend it to 0. Then $E_0=(\sqrt{E_G}\,kT/2)^{2/3}$, $\tau=3E_0/kT$ and $n=(\tau-2)/3$.`],
    writeup: [[t`\ln(\sigma E)=\ln S-\frac{\sqrt{E_G}}{\sqrt E}`, t`Over your range $\sigma$ changes by several powers of ten, but nearly all of it is tunnelling. The whole-number $Z$ removes the last doubt.`], [t`S(E)=\sigma E\,e^{\sqrt{E_G/E}}\;\to\;S(0)`, 'Without the steep factor a gentle line is left, and a gentle line can be extended. Doing this for real reactions, deep underground to escape cosmic rays, is a field of its own.'], [t`\langle\sigma v\rangle\propto\frac{\Delta}{(kT)^{3/2}}\,e^{-\tau}\propto T^{-2/3}e^{-\tau},\quad\tau\propto T^{-1/3}`, t`Taking the logarithmic derivative gives $n=\frac{\tau}{3}-\frac23$. The higher the charge, the steeper the burning, and so stars burn their fuels one after another.`]],
    texts: [['Clayton, Principles of Stellar Evolution and Nucleosynthesis', 'the chapter on thermonuclear reaction rates'], ['Krane, Introductory Nuclear Physics', 'the chapter on nuclear astrophysics'], ['Search for', '“astrophysical S-factor extrapolation” and “underground nuclear astrophysics”']],
  },
];
