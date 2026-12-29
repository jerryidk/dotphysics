const t = String.raw, E = 1.602176634e-19, sin = d => Math.sin(d * Math.PI / 180);
const first = { 1: 1, 2: 2, 4: 3, 8: 3 }; // h²+k²+l² of the innermost ring

/** Hidden values come from `make(rand)`, where rand() is 0..1 and fixed for each player. */
export default [
  {
    id: 'which-sign', title: 'Who carries the current?', color: '#ffa3c7', points: 100, needs: ['hall'], sim: 'hallbench', set: { B: 0 }, lab: ['B'],
    hook: 'A chip, two side contacts and a magnet. Find the sign and the density of the charges that move inside.',
    brief: t`A current of $10$ mA flows to the right through a semiconductor $0.50$ mm thick. Its carriers are of one kind, positive or negative. The meter shows the voltage of the lower contact minus that of the upper one. A positive magnetic field points towards you. The two contacts don’t sit exactly opposite each other.`,
    data: [[t`Current $I$`, '10 mA'], [t`Thickness of the chip, $d$`, '0.50 mm'], [t`$e$`, t`$1.602\times10^{-19}$ C`]],
    make: r => { const n = (3 + 5 * r()) * 1e21, sign = r() < .5 ? -1 : 1, hall = .01 * 1.5 / (n * E * 5e-4); return { n, sign, slip: (r() < .5 ? -1 : 1) * hall * (.35 + .3 * r()) }; },
    flags: [
      { id: 'sign', ask: 'The sign of the carriers. Type 1 for positive, −1 for negative', answer: s => s.sign, abs: .1, near: [[s => -s.sign, t`The other sign. Which edge does the magnet push all carriers to, when $\mathbf B$ points towards you?`]] },
      { id: 'n', ask: 'The number of carriers per volume', unit: '10²¹ per m³', answer: s => s.n / 1e21, tol: .03, near: [[s => Math.abs(.01 * 1.5 / (E * 5e-4 * (.01 * 1.5 / (s.n * s.sign * E * 5e-4) + s.slip * 1.09))) / 1e21, 'You trusted a single reading. Part of it is there without any magnet.'], [s => s.n / 1e27, 'Right digits, wrong power of ten. The flag counts in units of 10²¹ per m³.'], [s => s.n / 2e21, 'Half the true value. When you reverse the field, the change is twice the Hall voltage.']] },
    ],
    hints: ['Part of the voltage has nothing to do with the magnet. How can you tell the two parts apart?', t`The Hall voltage changes sign with the field. The other part doesn’t. So take $\tfrac12\left[V(B)-V(-B)\right]$.`, t`$V_H=\frac{IB}{nqd}$, and positive carriers make the lower contact positive when $B$ is positive.`],
    writeup: [[t`V(B)=\frac{IB}{nqd}+V_0,\qquad V_H=\tfrac12\left[V(B)-V(-B)\right]`, t`Contacts are never perfectly aligned, so some of the ordinary voltage leaks in. It is even in $B$, the Hall voltage is odd. Reversing the field separates them. Laboratories do this in every Hall measurement.`], [t`n=\frac{IB}{|V_H|\,e\,d}`, 'The largest field gives the largest signal, and so the smallest error.']],
    texts: [['Kittel, Introduction to Solid State Physics', 'chapter 6, on the Hall effect'], ['Search for', '“Hall bar misalignment voltage” and “van der Pauw method”']],
  },
  {
    id: 'powder', title: 'Rings of an unknown metal', color: '#8fd6c8', points: 200, needs: ['stacking', 'diffraction'], sim: 'powder', set: { tt: 60 }, lab: ['tt'],
    hook: 'A pinch of powder makes rings on a film. Work out how its atoms are stacked.',
    brief: t`X-rays hit a powder of tiny crystals, turned every way. Each set of atomic layers reflects a ring, seen here as a white line where it crosses a strip of film. You can move a detector along the film. Only the ring angles matter: real outer rings are fainter than drawn. All atoms are the same element, and the lattice is cubic: simple, body-centred, face-centred, or of the diamond type.`,
    data: [['X-ray wavelength', '0.1541 nm'], ['Angle on the film', t`$2\theta$, between beam and ring`]],
    make: r => { const atoms = [1, 2, 2, 4, 8][Math.floor(5 * r())], [lo, hi] = { 1: [.33, .4], 2: [.33, .4], 4: [.36, .48], 8: [.5, .6] }[atoms]; return { atoms, a: Math.round((lo + (hi - lo) * r()) * 1e4) / 1e4 }; },
    flags: [
      { id: 'atoms', ask: 'The number of atoms in one cube of the crystal', answer: s => s.atoms, abs: .1, near: [[s => ({ 1: 2, 2: 1, 4: 8, 8: 4 })[s.atoms], 'Close. Most rings fit both kinds of cube. List the ratios of $\sin^2\theta$ again and look for the one that is missing.']] },
      { id: 'a', ask: t`The length $a$ of the edge of that cube`, unit: 'nm', answer: s => s.a, tol: .008, near: [[s => s.a / Math.sqrt(first[s.atoms]), t`That is the layer distance of the first ring. Its $h^2+k^2+l^2$ is not 1 here.`], [s => s.a * Math.SQRT2, t`Too large by $\sqrt2$. The first ring of a simple cube is $(100)$.`], [s => .1541 * Math.sqrt(first[s.atoms]) / 2 / sin(2 * Math.asin(.1541 * Math.sqrt(first[s.atoms]) / 2 / s.a) * 180 / Math.PI), t`The film shows $2\theta$. Bragg’s law needs $\theta$.`]] },
    ],
    hints: [t`Layers of a cube are $d=a/\sqrt{h^2+k^2+l^2}$ apart. So $\sin^2\theta$ is proportional to a whole number $N=h^2+k^2+l^2$.`, t`Divide the $\sin^2\theta$ of every ring by that of the first ring. The ratios show which $N$ occur. Simple: all $N$ except 7, 15 and so on. Body-centred: even $N$. Face-centred: 3, 4, 8, 11, 12. Diamond: 3, 8, 11, 16.`, t`No three squares add up to 7. If the ratios run 1 to 6 and then 8, it is simple. If the seventh ring has ratio 7, those numbers are really 2, 4, up to 14.`],
    writeup: [[t`\sin^2\theta=\frac{\lambda^2}{4a^2}\left(h^2+k^2+l^2\right)`, 'Bragg’s law with the layer spacing of a cube. The angles turn into a list of whole numbers.'], [t`S_{hkl}=\sum_jf\,e^{-2\pi i(hx_j+ky_j+lz_j)}`, t`The structure factor strikes out some of them. Two atoms leave only even sums. Four leave $h,k,l$ all even or all odd. Diamond loses even more.`], [t`7\ne h^2+k^2+l^2`, 'Simple and body-centred cubes give the same first six ratios. Only the seventh ring tells them apart, a well-known trap in reading powder patterns.']],
    texts: [['Kittel, Introduction to Solid State Physics', 'chapter 2'], ['Ashcroft and Mermin, Solid State Physics', 'chapter 6'], ['Search for', '“Debye–Scherrer method” and “indexing cubic powder patterns”']],
  },
  {
    id: 'hidden-gap', title: 'The gap in the oven', color: '#ff9f45', points: 200, needs: ['bands', 'doping'], sim: 'oven', set: { T: 300 }, lab: ['T'],
    hook: 'Heat an unknown semiconductor and find its band gap from how well it conducts.',
    brief: t`The oven measures conductivity from 150 to 900 K. The semiconductor inside has an unknown band gap, taken as the same at every temperature. It is doped with an unknown density of donors, and each has given up one electron. Mobility is a carrier’s drift speed per electric field. It is known for electrons, and 0.3 times as large for holes.`,
    data: [['Electron mobility', t`$1400\,(T/300)^{-3/2}$ cm²/Vs`], [t`$\sqrt{N_cN_v}$`, t`grows as $T^{3/2}$`], [t`$k_B$`, t`$8.617\times10^{-5}$ eV/K`]],
    make: r => ({ Eg: Math.round((.5 + .4 * r()) * 1e3) / 1e3, Nd: (1.5 + 6 * r()) * 1e14 }),
    flags: [
      { id: 'gap', ask: t`The band gap $E_g$`, unit: 'eV', answer: s => s.Eg, tol: .025, near: [[s => s.Eg / 2, t`That is the slope itself. Look at the exponent of $n_i$ again: which fraction of the gap stands there?`], [s => s.Eg * 1000, 'Right digits, but in meV.']] },
      { id: 'Nd', ask: t`The donor density $N_d$`, unit: '10¹⁴ per cm³', answer: s => s.Nd / 1e14, tol: .04, near: [[s => s.Nd / 1e14 * 2 ** 1.5, 'You used the mobility for 300 K at a much lower temperature.'], [s => s.Nd / 1e14 / 2, 'Half the true value. When it is cold, every donor gives one electron and there are almost no holes.']] },
    ],
    hints: ['Plotted against 1/T, the conductivity has two parts. In the hot part, heat makes most carriers. In the cold part, their number is fixed.', t`When hot, $\sigma\propto n_i\,\mu$. The factors $T^{3/2}$ and $T^{-3/2}$ cancel, and only the exponential is left.`, t`Take two hot readings: $\ln(\sigma_2/\sigma_1)=\frac{E_g}{2k_B}\left(\frac1{T_1}-\frac1{T_2}\right)$. For the doping use the coldest reading: $\sigma=N_de\mu$.`],
    writeup: [[t`\sigma_{\text{hot}}\propto e^{-E_g/2k_BT}`, t`On a plot of $\ln\sigma$ against $1/T$ this is a straight line with slope $-E_g/2k_B$. The 2 is there because each jump makes two carriers, an electron and a hole. In a real crystal the gap shrinks a little with heat, and the slope gives its value extrapolated to absolute zero.`], [t`\sigma_{\text{cold}}=N_d\,e\,\mu(T)`, 'Cold, only the donors supply electrons. Their number is constant and the conductivity falls slowly as shaking atoms take away mobility.']],
    texts: [['Kittel, Introduction to Solid State Physics', 'chapter 8'], ['Search for', '“intrinsic and extrinsic regime” and “Arrhenius plot of conductivity”']],
  },
  {
    id: 'two-masses', title: 'Weigh an atom by its sound', color: '#7cc4ff', points: 300, needs: ['phonons'], sim: 'neutron', set: { q: .3, E: 20, run: false }, lab: ['run', 'q', 'E'],
    hook: 'Neutrons lose energy to the vibrations of a crystal. From two peaks, find a spring constant and a mass.',
    brief: t`A crystal is a chain with two kinds of atom and equal springs $C$ between neighbours. The cell of length $a$ holds one of each. The lighter atom weighs $24.0$ u. A neutron that starts a vibration of wave number $k$ loses the energy $\hbar\omega(k)$. The spectrometer counts neutrons by the energy they lost. It can’t reach beyond $k=0.7\,\pi/a$.`,
    data: [['1 u', t`$1.6605\times10^{-27}$ kg`], ['1 meV', t`$\hbar\omega$ with $\omega=1.5193\times10^{12}$ per s`]],
    make: r => ({ C: 32 + 45 * r(), r: 1.9 + 2 * r() }),
    flags: [
      { id: 'ratio', ask: 'The mass of the heavy atom divided by that of the light one', answer: s => s.r, tol: .06, near: [[s => { const S = 1 + 1 / s.r, d = Math.sqrt(S * S - 4 * sin(63) ** 2 / s.r); return (S + d) / (S - d); }, t`That is $(\omega_+/\omega_-)^2$ where you measured. It equals the mass ratio only at the zone edge, out of reach here.`], [s => 1 / s.r, 'Upside down. The flag wants heavy over light.']] },
      { id: 'C', ask: t`The spring constant $C$`, unit: 'N/m', answer: s => s.C, tol: .04, near: [[s => s.C * (1 + 1 / s.r), 'You let only the light atom move. On the optical branch both do.'], [s => 2 * s.C, 'Twice the true value. Every atom is held by two springs.']] },
    ],
    hints: ['Write Newton’s law for both atoms and try a wave. You get two equations for two amplitudes.', t`$\omega_\pm^2=C\left(\frac1{M_1}+\frac1{M_2}\right)\pm C\sqrt{\left(\frac1{M_1}+\frac1{M_2}\right)^2-\frac{4\sin^2(ka/2)}{M_1M_2}}$. The upper and lower peak give $\omega_+$ and $\omega_-$. Look at the sum and the product of their squares.`, t`With $r=M_1/M_2$: $\frac{\omega_+^2\,\omega_-^2}{(\omega_+^2+\omega_-^2)^2}=\frac{r}{(1+r)^2}\sin^2\frac{ka}{2}$. Measure at large $k$ and solve for $r$. The sum then gives $C$.`],
    writeup: [[t`\omega_+^2+\omega_-^2=2C\left(\frac1{M_1}+\frac1{M_2}\right)`, t`The sum does not depend on $k$ at all. That is a good test of the model before you trust it.`], [t`\omega_+^2\,\omega_-^2=\frac{4C^2}{M_1M_2}\sin^2\frac{ka}{2}`, 'Sum and product are the trace and the determinant of a 2×2 matrix, the dynamical matrix. Two measured numbers give the two unknowns.']],
    texts: [['Kittel, Introduction to Solid State Physics', 'chapter 4, on two atoms per primitive basis'], ['Ashcroft and Mermin, Solid State Physics', 'chapters 22 and 24, the second on neutron scattering'], ['Search for', '“triple-axis spectrometer” and “dynamical matrix”']],
  },
  {
    id: 'cone', title: 'Electrons without mass', color: '#c5b5ff', points: 400, needs: ['fermi', 'bands', 'hall'], sim: 'tip', set: { E: 0, B: 3 }, lab: ['B', 'E'],
    hook: 'In graphene, an electron’s energy grows in a straight line with its momentum. Measure the slope.',
    brief: t`Near one point the bands of graphene are cones, $E=E_D\pm\hbar v|\mathbf k|$. A magnetic field gathers the states into Landau levels, seen as peaks. At zero voltage the microscope counts the states at the Fermi level of the sheet, at $+1$ mV those 1 meV above it. Find the speed $v$ and the energy $E_D$ of the cone’s tip.`,
    data: [[t`Landau level $n=0,\pm1,\dots$ sits at`, t`$k_n^2=\frac{2eB}{\hbar}|n|$`], [t`$\hbar$`, t`$6.582\times10^{-16}$ eV s`], [t`$2e/\hbar$`, t`$3.0385\times10^{15}$ per T m²`], ['Each k-state', '4 electrons: 2 spins, 2 cones']],
    make: r => ({ v: Math.round((.82 + .36 * r()) * 1e3) / 1e3, D: Math.round((r() < .5 ? -1 : 1) * (70 + 75 * r())) }),
    flags: [
      { id: 'D', ask: t`The energy $E_D$ of the tip of the cone, measured from the Fermi level`, unit: 'meV', answer: s => s.D, abs: 3, near: [[s => -s.D, t`Right distance, wrong side. Zero voltage is the Fermi level, and $E_D$ is where the level $n=0$ sits.`]] },
      { id: 'v', ask: t`The speed $v$`, unit: '10⁶ m/s', answer: s => s.v, tol: .02, near: [[s => s.v * Math.SQRT2, t`Too large by $\sqrt2$. Did you use the level $n=2$ as if it were $n=1$, or lose the 2 in $2eB$?`], [s => s.v / Math.SQRT2, t`Too small by $\sqrt2$. Check the 2 in $k_n^2$, and which level you measured.`]] },
      { id: 'n', ask: 'The extra electrons, or the holes, per area. A sheet filled exactly to the tip of the cone has none', unit: '10¹² per cm²', answer: s => (s.D / 1000 / (.6582119 * s.v)) ** 2 / Math.PI * 100, tol: .06, near: [[s => (s.D / 1000 / (.6582119 * s.v)) ** 2 / Math.PI * 50, 'Half the true value. Each state holds 4 electrons here: two spins and two cones.'], [s => (s.D / 1000 / (.6582119 * s.v)) ** 2 / Math.PI * 25, 'A quarter of the true value. Include two spins and two cones.']] },
    ],
    hints: ['Change the magnetic field and watch the peaks. One stays where it is. Which level $n$ does not depend on $B$?', t`$E_n=E_D\pm v\sqrt{2e\hbar B|n|}$. The levels are not evenly spaced: they go as $0,1,\sqrt2,\sqrt3$.`, t`At 12 T the first peak lies $v\sqrt{2e\hbar B}$ from the one that never moves. For the carriers per area, $k_F=|E_D|/\hbar v$ and $n=4\cdot\pi k_F^2/(2\pi)^2$.`],
    writeup: [[t`E_n=E_D+\mathrm{sgn}(n)\,v\sqrt{2e\hbar B|n|}`, t`Ordinary electrons have evenly spaced levels, $\hbar\omega_c(n+\tfrac12)$. A cone gives a square root and a level at exactly its tip, which no field can move. That level is the fingerprint of massless electrons.`], [t`n_s=\frac{k_F^2}{\pi}=\frac{E_D^2}{\pi\hbar^2v^2}`, t`If the tip lies below the Fermi level, the sheet has extra electrons. If it lies above, it has holes. The count is the area of a circle in k-space, as in the lesson on the Fermi sea.`]],
    texts: [['Castro Neto and others, “The electronic properties of graphene” (2009)', 'a long review, readable in parts after this module'], ['Search for', '“graphene Landau level spectroscopy” and “Dirac cone”']],
  },
  {
    id: 'fermi-shape', title: 'The shape of a Fermi surface', color: '#d8d05a', points: 500, needs: ['diffraction', 'fermi', 'hall'], sim: 'oscillate', set: { B: 10, T: 2, tilt: 0 }, lab: ['B', 'T', 'tilt'],
    hook: 'A crystal’s magnetisation oscillates as the field grows. From the oscillations, find the shape of its Fermi surface.',
    brief: t`In a strong magnetic field $B$, a metal’s magnetisation oscillates as $B$ grows. Here the filled electron states form one ellipsoid in k-space with half-axes $k_\perp,k_\perp,k_z$, where $k_z$ is the longest. The tilt is the angle between the field and the $z$ axis. The crystal turns by 55° at most.`,
    data: [[t`Onsager`, t`$F=\frac{\hbar}{2\pi e}A$, with $A$ the area of the ellipsoid’s largest slice at right angles to $\mathbf B$`], ['Signal', t`$\propto\cos(2\pi F/B+\varphi)$`], ['Heat shrinks it by', t`$\frac{X}{\sinh X},\ X=14.69\,\frac{m}{m_e}\,\frac{T}{B}$ (K, tesla)`], [t`$\hbar/2\pi e$`, t`$1.0476\times10^{-16}$ T m²`]],
    make: r => { const kp = .5 + .28 * r(); return { kp, kz: kp * (1.5 + .9 * r()), m: .12 + .12 * r() }; },
    flags: [
      { id: 'kp', ask: t`The short half-axis $k_\perp$`, unit: 'per nm', answer: s => s.kp, tol: .015, near: [[s => s.kp * Math.sqrt(Math.PI), t`That is $\sqrt A$. The slice is a circle, so $A=\pi k_\perp^2$.`], [s => s.kp * 10, 'Right digits, wrong power of ten. The flag is per nanometre.']] },
      { id: 'm', ask: t`The cyclotron mass at tilt 0, as a share of the electron mass`, answer: s => s.m, tol: .06, near: [[s => s.m / 2, 'Half the true value. Take the ratio of two sizes at the same field, and mind which temperature goes with which.']] },
      { id: 'n', ask: 'The density of electrons', unit: '10¹⁹ per cm³', answer: s => s.kp ** 2 * s.kz / (3 * Math.PI ** 2) * 100, tol: .05, near: [[s => s.kp ** 3 / (3 * Math.PI ** 2) * 100, 'That is for a sphere. Tilt the crystal to find the long axis.'], [s => s.kp ** 2 * s.kz / (6 * Math.PI ** 2) * 100, 'Half the true value. Each state takes two electrons.']] },
    ],
    hints: [t`Note the fields $B$ of many peaks. They crowd together at low field. Against which function of $B$ are they evenly spaced?`, t`$F=\text{(number of periods)}/\Delta(1/B)$. For the mass, compare the height of the same peak at two temperatures. For the long axis, measure $F$ again at a tilt $\theta$ of 55°.`, t`Slice of an ellipsoid: $\left(\frac{F(0)}{F(\theta)}\right)^2=\cos^2\theta+\frac{k_\perp^2}{k_z^2}\sin^2\theta$. The density is $n=\frac{2}{(2\pi)^3}\cdot\frac{4\pi}{3}k_\perp^2k_z$.`],
    writeup: [[t`\Delta\!\left(\frac1B\right)=\frac{2\pi e}{\hbar A}`, t`The field forces electrons onto tubes in k-space. As $B$ grows the tubes widen and leave the Fermi surface one by one. Each exit is one beat, evenly spaced in $1/B$. Size and shape of the surface follow from geometry alone.`], [t`\frac{\text{size}(T_2)}{\text{size}(T_1)}=\frac{X_2\sinh X_1}{X_1\sinh X_2}`, t`Heat blurs the surface by $k_BT$. A heavy electron has closely spaced levels and suffers more, so the damping weighs it. This is the Lifshitz–Kosevich formula.`], [t`n=\frac{k_\perp^2k_z}{3\pi^2}`, 'The volume of the surface counts the electrons. Real metals are studied this way, one tilt at a time, until the whole surface is known.']],
    texts: [['Ashcroft and Mermin, Solid State Physics', 'chapter 14, on measuring the Fermi surface'], ['Kittel, Introduction to Solid State Physics', 'chapter 9, on Fermi surfaces and metals'], ['Shoenberg, Magnetic Oscillations in Metals', 'the standard book on the method'], ['Search for', '“de Haas–van Alphen effect” and “Lifshitz–Kosevich formula”']],
  },
];
