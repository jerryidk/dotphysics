import { K } from '../sims/plate.js';
import { QM, TAU0 } from '../sims/spiral.js';
const t = String.raw, EPS = 8.8541878e-12, MU = 4e-7 * Math.PI;
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(...a);
const steep = s => len(cross(s.E, s.B)) / (dot(s.E, s.E) + dot(s.B, s.B)), delta = (f, sigma) => 1 / Math.sqrt(Math.PI * f * MU * sigma);
const parallel = s => { const a = dot(s.E, s.E) - dot(s.B, s.B), b = dot(s.E, s.B); return Math.sqrt((a + Math.hypot(a, 2 * b)) / 2); };
const proton = m => 1 / (2 * TAU0 * (QM * 5) ** 2) * 1836.15 ** m / 3.15576e7;

/** Hidden values come from `make(rand)`, where rand() is 0..1 and fixed for each player. */
export default [
  {
    id: 'fall-off', title: 'What’s in the box?', color: '#7cc4ff', points: 100, needs: ['field-lines', 'rubber-sheet'], sim: 'meter', lab: ['r'],
    hook: 'A sealed box makes a voltage around it. Tell from the fall-off what kind of source it holds.',
    brief: t`The box is small and holds a pure multipole: a dipole, a quadrupole or an octupole. You move a probe along one straight line away from the box, and $r$ is its distance from the source. The meter works, but nobody has set its zero, so it adds the same unknown voltage to every reading.`,
    data: [['Multipole of order $l$', t`$V\propto1/r^{\,l+1}$`], ['$l$', '1 dipole, 2 quadrupole, 3 octupole']],
    make: r => ({ l: 1 + Math.floor(3 * r()), A: Math.round(400 + 500 * r()) / 100, zero: Math.round((r() < .5 ? -1 : 1) * (300 + 600 * r())) / 1000 }),
    flags: [
      { id: 'l', ask: t`The order $l$`, answer: s => s.l, abs: .1, near: [[s => s.l + 1, t`That is the power of $r$ in the voltage. The order is one less.`], [s => s.l + 2, t`That is the power in the field. The voltage falls one power more slowly.`]] },
      { id: 'far', ask: t`The true voltage of the source at $r=1$ m on this line, without the meter’s false zero`, unit: 'mV', answer: s => s.A * .1 ** (s.l + 1) * 1e3, tol: .03, near: [[s => (s.A * .1 ** (s.l + 1) + s.zero) * 1e3, 'The false zero of the meter is still in there.'], [s => s.A * .1 ** (s.l + 1), 'The right digits, but in volts. The flag wants millivolts.']] },
    ],
    hints: ['Differences between readings don’t contain the unknown zero.', t`Take readings at $r$, $2r$ and $4r$, and compare the two differences.`, t`$\dfrac{V(r)-V(2r)}{V(2r)-V(4r)}=2^{\,l+1}$. Try 10, 20 and 40 cm.`],
    writeup: [[t`\frac{V(r)-V(2r)}{V(2r)-V(4r)}=\frac{1-2^{-n}}{2^{-n}-4^{-n}}=2^{n},\qquad n=l+1`, 'Equal ratios of distance turn a power law into a plain number. The zero drops out, since a potential only means something as a difference.'], [t`V(1\,\mathrm m)=\big[V(0.1)-V_0\big]\,10^{-(l+1)}`, 'Far from any lump of charge, the lowest multipole that isn’t zero wins. That is why the expansion is so useful.']],
    texts: [['Griffiths, Introduction to Electrodynamics', 'the section on the multipole expansion'], ['Search for', '“multipole expansion” and “Richardson extrapolation”']],
  },
  {
    id: 'over-the-plate', title: 'Over the plate', color: '#8fd6c8', points: 200, needs: ['rubber-sheet'], sim: 'plate', lab: ['x'],
    hook: 'A charge hovers in a sealed box above a metal plate. Find its size from the field at the metal.',
    brief: t`The metal plate is very large and held at 0 V. Somewhere above it, at height $d$, one point charge $q$ hangs in a sealed box. It is right above the line along which your probe moves. The probe reads the electric field right at the surface of the metal. Positive means pointing up, out of the metal.`,
    data: [[t`$1/4\pi\epsilon_0$`, t`$8.988\times10^9$ N m²/C²`]],
    make: r => ({ d: Math.round(30 + 45 * r()) / 10, q: Math.round((r() < .5 ? -1 : 1) * (100 + 400 * r())) / 100, x0: Math.round(-60 + 120 * r()) / 10 }),
    flags: [
      { id: 'd', ask: t`The height $d$`, unit: 'cm', answer: s => s.d, tol: .03, near: [[s => .7664 * s.d, t`That is the distance at which the field has halved. It isn’t $d$ yet.`], [s => .7664 * 2 * s.d, 'That is the full width of the peak at half height.']] },
      { id: 'q', ask: t`The charge $q$, with its sign`, unit: 'nC', answer: s => s.q, tol: .06, near: [[s => 2 * s.q, 'Twice too large. The charge in the metal contributes as much field as the hidden one.'], [s => -s.q, 'The right size. Which way do the lines run at the plate?']] },
      { id: 'F', ask: t`The force with which the plate pulls on the charge $q$`, unit: 'µN', answer: s => K * (s.q * 1e-9) ** 2 / (4 * (s.d / 100) ** 2) * 1e6, tol: .08, near: [[s => K * (s.q * 1e-9) ** 2 / (s.d / 100) ** 2 * 1e6, t`The image isn’t at distance $d$ from the charge.`]] },
    ],
    hints: ['Replace the metal by a charge that keeps the plate at zero volts.', t`With the image charge, the field at the surface is $E(x)=\frac{1}{4\pi\epsilon_0}\frac{2qd}{(x^2+d^2)^{3/2}}$, measured from the point below the charge.`, t`Find the peak, then the place where the field has halved. That happens at $x=d\sqrt{2^{2/3}-1}=0.766\,d$.`],
    writeup: [[t`E(x)=\frac{1}{4\pi\epsilon_0}\,\frac{2qd}{(x^2+d^2)^{3/2}}`, t`The charge and its image cancel each other’s sideways field at the plate and add up along the normal. Hence the factor 2.`], [t`x_{1/2}=0.766\,d,\qquad |q|=4\pi\epsilon_0\,\frac{|E|_{\max}\,d^2}{2}`, 'The shape gives the height, the peak gives the charge. A positive charge makes field lines that run down into the metal, so the reading is negative.'], [t`F=\frac{1}{4\pi\epsilon_0}\,\frac{q^2}{(2d)^2}`, 'The pull comes from the induced charge. By uniqueness the image gives its field exactly, everywhere above the plate.']],
    texts: [['Griffiths, Introduction to Electrodynamics', 'the section on the method of images'], ['Jackson, Classical Electrodynamics', 'the chapter on boundary-value problems in electrostatics'], ['Search for', '“method of image charges” and “electric field mill”']],
  },
  {
    id: 'skin', title: 'Unknown metal', color: '#c5b5ff', points: 300, needs: ['light', 'whirls'], sim: 'slab', lab: ['d', 'f'],
    hook: 'Send radio waves through a metal plate and find its conductivity without attaching a wire.',
    brief: t`A wave hits a metal plate head on. You choose the plate’s thickness and the wave’s frequency, and read how much of the electric field’s amplitude comes out behind the plate, in decibels. The metal isn’t magnetic. Much of the loss happens at the two surfaces, not inside.`,
    data: [['Decibels of an amplitude ratio', t`$20\log_{10}(E_{\text{out}}/E_{\text{in}})$`], [t`$\mu_0$`, t`$1.2566\times10^{-6}$ T m/A`]],
    make: r => ({ sigma: Math.round(110 + 480 * r()) * 1e5 }),
    flags: [
      { id: 'sigma', ask: t`The conductivity $\sigma$`, unit: 'MS/m', answer: s => s.sigma / 1e6, tol: .04, near: [[s => 4 * s.sigma / 1e6, 'Four times too large. For an amplitude, 20 dB is a factor of ten.'], [s => 2 * Math.PI * s.sigma / 1e6, t`Too large by $2\pi$. The formula wants $\omega$, not $f$.`], [s => s.sigma / 1e6 / 2, t`Half the true value. Check the 2 in $\delta=\sqrt{2/\mu_0\sigma\omega}$.`]] },
      { id: 'foil', ask: 'A 100 MHz wave travels inside this metal. After what depth has its amplitude fallen by a factor of 100? (Ignore the losses at the surfaces.)', unit: 'µm', answer: s => Math.log(100) * delta(1e8, s.sigma) * 1e6, tol: .03, near: [[s => 2 * delta(1e8, s.sigma) * 1e6, t`The wave falls by $e$ per skin depth, not by 10.`], [s => Math.log(10) * delta(1e8, s.sigma) * 1e6, 'That weakens the power by 100. The question is about the amplitude.']] },
    ],
    hints: [t`Inside the metal the current term in Maxwell’s equations dwarfs the displacement current. What does the wave equation become?`, t`The amplitude falls as $e^{-z/\delta}$ with $\delta=\sqrt{2/\mu_0\sigma\omega}$. In decibels that is 8.686 dB per $\delta$.`, 'Losses at the surfaces are the same for every thick plate. Keep the frequency, compare two thick plates and use only the difference. Thin plates mislead, because waves bounce to and fro inside.'],
    writeup: [[t`\nabla^2\mathbf E=\mu_0\sigma\,\partial_t\mathbf E\;\Rightarrow\;k^2=i\mu_0\sigma\omega,\quad k=\frac{1+i}{\delta}`, t`In a good conductor the wave equation turns into a diffusion equation. The square root of $i$ has equal real and imaginary parts, so the wave dies within about one radian of its own phase.`], [t`\delta=\frac{8.686\,(d_2-d_1)}{L_1-L_2},\qquad\sigma=\frac{2}{\mu_0\omega\delta^2}`, 'A difference between two plates removes what happens at the surfaces. The same trick calibrates cables and antennas.'], [t`d=\delta\ln100=4.61\,\delta`, 'Skin depth falls as one over the root of the frequency. At high frequency a thin foil is as good as a solid block.']],
    texts: [['Griffiths, Introduction to Electrodynamics', 'the section on electromagnetic waves in conductors'], ['Jackson, Classical Electrodynamics', 'on fields at the surface of and within a conductor'], ['Search for', '“skin depth” and “shielding effectiveness”']],
  },
  {
    id: 'waveguide', title: 'The pipe that filters', color: '#d8d05a', points: 400, needs: ['light', 'rubber-sheet'], sim: 'guide', lab: ['f'],
    hook: 'Time short pulses through a sealed metal pipe. Find its two sides and what it is filled with.',
    brief: t`The pipe is 1.000 m long, with a rectangular opening $a\times b$, where $a>b>a/2$. An insulator with relative permittivity $\epsilon_r$ fills it. Each short pulse has a carrier frequency you choose. One pulse can arrive as several: one for each mode, or pattern of the field across the opening, that can travel at this frequency. The stage lists the two earliest arrival times.`,
    data: [[t`$c$`, t`$0.29979$ m/ns`], ['Losses and spreading', 'ignored']],
    make: r => { const a = Math.round(220 + 80 * r()) / 10; return { a, b: Math.round(10 * a * (.65 + .2 * r())) / 10, eps: Math.round(180 + 120 * r()) / 100 }; },
    flags: [
      { id: 'eps', ask: t`The relative permittivity $\epsilon_r$`, answer: s => s.eps, tol: .025, near: [[s => Math.sqrt(s.eps), t`That is the refractive index. Square it.`]] },
      { id: 'a', ask: t`The longer side $a$`, unit: 'mm', answer: s => s.a, tol: .02, near: [[s => s.a * Math.sqrt(s.eps), 'That would be right for an empty pipe. The filling lowers the cutoff.'], [s => 2 * s.a, t`Twice too large. Half a wave fits across the opening, not a whole one.`]] },
      { id: 'b', ask: t`The shorter side $b$`, unit: 'mm', answer: s => s.b, tol: .025, near: [[s => 2 * s.b, t`You took the second mode for one with two half waves along $a$. Since $b>a/2$, another mode opens first.`], [s => s.b * Math.sqrt(s.eps), 'That would be right for an empty pipe.']] },
    ],
    hints: [t`Separate variables: the walls allow whole numbers of half waves across $a$ and $b$. What is left over for travelling along the pipe?`, t`Each mode has a cutoff $f_c=\frac{c}{2\sqrt{\epsilon_r}}\sqrt{(m/a)^2+(n/b)^2}$, and a pulse travels at $v_g=\frac{c}{\sqrt{\epsilon_r}}\sqrt{1-f_c^2/f^2}$.`, t`So $1/t^2=(1/T^2)(1-f_c^2/f^2)$ with $T=L\sqrt{\epsilon_r}/c$. Two frequencies give $T$ and $f_c$ of the first pulse. The second pulse then has only $f_c$ left to find.`],
    writeup: [[t`k_z^2=\frac{\epsilon_r\omega^2}{c^2}-\left(\frac{m\pi}{a}\right)^2-\left(\frac{n\pi}{b}\right)^2`, 'The walls quantise the sideways part of the wave, as a box does with an electron. What remains drives it forwards, and below the cutoff nothing does.'], [t`v_g=\frac{d\omega}{dk_z}=\frac{c}{\sqrt{\epsilon_r}}\sqrt{1-\frac{f_c^2}{f^2}}`, 'Close to the cutoff the wave bounces almost straight from side to side and hardly advances.'], [t`a=\frac{c}{2\sqrt{\epsilon_r}\,f_{10}},\qquad b=\frac{c}{2\sqrt{\epsilon_r}\,f_{01}}`, t`A cutoff alone gives only $a\sqrt{\epsilon_r}$. The travel time far above it separates the two.`]],
    texts: [['Griffiths, Introduction to Electrodynamics', 'the section on guided waves'], ['Jackson, Classical Electrodynamics', 'the chapter on waveguides, resonant cavities and optical fibers'], ['Search for', '“rectangular waveguide cutoff” and “group velocity TE10”']],
  },
  {
    id: 'spiral', title: 'The electron that sings itself to sleep', color: '#ffa3c7', points: 400, needs: ['shake', 'whirls'], sim: 'spiral', lab: ['kick', 'I', 'at'],
    hook: 'A single electron circles in a magnetic field and radiates its energy away. Use it to calibrate the coil that makes the field.',
    brief: t`A coil with current $I$ makes a magnetic field $B=\kappa I$, with unknown $\kappa$. Each kick sets the electron circling again and records its signal for one second. The electron is slow compared with light. Its signal is proportional to the radius of its orbit. Besides radiating, it loses a fixed share $\Gamma_0$ of its energy per second to leftover gas, whatever the field.`,
    data: [[t`$\tau_0=\frac{e^2}{6\pi\epsilon_0m_ec^3}$`, t`$6.266\times10^{-24}$ s`], [t`$e/m_e$`, t`$1.7588\times10^{11}$ C/kg`], [t`$m_p/m_e$`, '1836.15']],
    make: r => ({ kappa: Math.round(800 + 450 * r()) / 1e4, gas: Math.round(80 + 130 * r()) / 100 }),
    flags: [
      { id: 'kappa', ask: t`The coil constant $\kappa$`, unit: 'mT/A', answer: s => s.kappa * 1e3, tol: .04, near: [[s => s.kappa * 1e3 / Math.SQRT2, t`Too small by $\sqrt2$. The signal follows the radius, and the energy goes as its square.`], [s => s.kappa * 1e3 * Math.SQRT2, t`Too large by $\sqrt2$. The kinetic energy is $\tfrac12mv^2$, so $a^2=\omega^2v^2$ brings in a factor 2.`]] },
      { id: 'gas', ask: t`The gas loss $\Gamma_0$, as a share of the energy per second`, unit: '1/s', answer: s => s.gas, tol: .1, near: [[s => s.gas / 2, 'That is the rate for the radius. The energy falls twice as fast.']] },
      { id: 'proton', ask: t`A proton circles in a field of 5.00 T in perfect vacuum. After how long has its kinetic energy fallen to $1/e$ of what it was?`, unit: 'years', answer: () => proton(3), tol: .04, near: [[() => proton(2), t`$\omega^2$ brings in $m^2$. Larmor’s formula, written per unit of energy, brings in one more $m$.`], [() => 2 * proton(3), 'That is the time for the radius, not for the energy.']] },
    ],
    hints: [t`Write Larmor’s formula as $P=\tau_0ma^2$. On a circle $a=\omega v$, and here $\omega=eB/m$.`, t`$P=2\tau_0\omega^2\cdot\tfrac12mv^2$, so the energy decays exponentially at the rate $\Gamma=2\tau_0(e\kappa I/m)^2+\Gamma_0$. The signal falls at half that rate.`, t`Measure $\Gamma$ at two currents, for example 60 A and 20 A. A plot of $\Gamma$ against $I^2$ is a straight line. Average several records before you read off the late, weak signal.`],
    writeup: [[t`P=2\tau_0\omega^2E\;\Rightarrow\;\Gamma=2\tau_0\left(\frac{eB}{m}\right)^2+\Gamma_0`, t`Here $E$ is the energy. A loss in proportion to what is left means an exponential. At 5 T the electron cools in a tenth of a second.`], [t`\Gamma_1-\Gamma_2=2\tau_0\left(\frac{e\kappa}{m}\right)^2(I_1^2-I_2^2)`, 'The slope gives the magnet, the intercept gives the gas. Physicists use this cooling to take the energy out of electrons and positrons in traps.'], [t`\frac{T_p}{T_e}=\left(\frac{m_p}{m_e}\right)^3\approx6.2\times10^9`, 'Two powers of mass from the slower circling, one from Larmor. A tenth of a second becomes about twenty years.']],
    texts: [['Griffiths, Introduction to Electrodynamics', 'the chapter on radiation'], ['Jackson, Classical Electrodynamics', 'the chapter on radiation by moving charges'], ['Search for', '“cyclotron cooling Penning trap” and “geonium”']],
  },
  {
    id: 'parallel-frame', title: 'The simplest view', color: '#ff7350', points: 500, needs: ['two-views'], sim: 'probe', lab: ['run', 'dir', 'beta'],
    hook: 'Two fields cross at an awkward angle. Find the observer for whom they line up.',
    brief: t`Constant fields $\mathbf E$ and $\mathbf B$ fill the lab, neither parallel nor at right angles. Your charged probes fly along one axis at a time and report the force per charge, in kV/m, with noise. They can’t be used at rest. Give fields in kV/m throughout, using $c\mathbf B$ for the magnetic one.`,
    data: [['Force on a probe', t`$\mathbf F/q=\mathbf E+\boldsymbol\beta\times c\mathbf B$`], ['Axes', 'right-handed: $x$ towards you, $y$ right, $z$ up']],
    make: r => {
      const e = 2 + r(), b = 1 + .8 * r(), a = (40 + 28 * r()) * Math.PI / 180, th = r() < .5 ? a : Math.PI - a, unit = () => { const z = 2 * r() - 1, p = 2 * Math.PI * r(), s = Math.sqrt(1 - z * z); return [s * Math.cos(p), s * Math.sin(p), z]; };
      const u = unit(); let w = cross(u, unit()); if (len(w) < .05) w = cross(u, Math.abs(u[2]) < .8 ? [0, 0, 1] : [1, 0, 0]); w = w.map(v => v / len(w));
      return { E: u.map(v => e * v), B: u.map((v, i) => b * (Math.cos(th) * v + Math.sin(th) * w[i])) };
    },
    flags: [
      { id: 'dot', ask: t`The invariant $\mathbf E\cdot c\mathbf B$`, unit: '(kV/m)²', answer: s => dot(s.E, s.B), tol: .04, near: [[s => -dot(s.E, s.B), t`Right size, wrong sign. Go through $\boldsymbol\beta\times c\mathbf B$ component by component.`], [s => dot(s.E, s.E) - dot(s.B, s.B), 'That is the other invariant.']] },
      { id: 'beta', ask: t`The speed $\beta$, at right angles to both fields, of the observer who finds $\mathbf E'$ and $\mathbf B'$ parallel`, answer: s => { const k = steep(s); return (1 - Math.sqrt(1 - 4 * k * k)) / (2 * k); }, tol: .025, near: [[steep, t`That is $\beta/(1+\beta^2)$. Solve for $\beta$.`], [s => len(cross(s.E, s.B)) / dot(s.E, s.E), t`That works if $\mathbf E\perp\mathbf B$, where it makes $\mathbf B$ vanish. Here you need to treat both fields alike.`]] },
      { id: 'E', ask: t`The size of the electric field $\mathbf E'$ that this observer measures`, unit: 'kV/m', answer: parallel, tol: .02, near: [[s => len(s.E), 'That is the field in the lab.'], [s => Math.sqrt(Math.max(0, dot(s.E, s.E) - dot(s.B, s.B))), t`$\mathbf B'$ doesn’t vanish here, since $\mathbf E\cdot\mathbf B$ isn’t zero.`]] },
    ],
    hints: [t`A probe flying one way and one flying the other way feel $\mathbf E\pm\boldsymbol\beta\times c\mathbf B$. Add and subtract. Three pairs give all six components.`, t`For a boost at right angles to both fields, $\mathbf E'=\gamma(\mathbf E+\boldsymbol\beta\times c\mathbf B)$ and $c\mathbf B'=\gamma(c\mathbf B-\boldsymbol\beta\times\mathbf E)$. Demand $\mathbf E'\times\mathbf B'=0$.`, t`This gives $\frac{\beta}{1+\beta^2}=\frac{|\mathbf E\times c\mathbf B|}{E^2+c^2B^2}$. For the last flag use both invariants, with $\mathbf E'\cdot c\mathbf B'=\pm E'\,cB'$.`],
    writeup: [[t`\mathbf E=\tfrac12(\mathbf f_++\mathbf f_-),\qquad\boldsymbol\beta\times c\mathbf B=\tfrac12(\mathbf f_+-\mathbf f_-)`, 'Two directions of flight along each axis are enough, although no probe was ever at rest.'], [t`\frac{\boldsymbol\beta}{1+\beta^2}=\frac{\mathbf E\times c\mathbf B}{E^2+c^2B^2}`, t`The right-hand side is the energy flow divided by twice $c$ times the energy density. In the new view no energy flows, since parallel fields have $\mathbf S=0$. The other root of the equation is faster than light.`], [t`E'^2=\tfrac12\Big(I_1+\sqrt{I_1^2+4I_2^2}\Big),\quad I_1=E^2-c^2B^2,\ I_2=\mathbf E\cdot c\mathbf B`, 'The invariants give the answer without a transformation. Only when both are zero, as for light, does no such observer exist.']],
    texts: [['Landau and Lifshitz, The Classical Theory of Fields', 'the section on the invariants of the field'], ['Jackson, Classical Electrodynamics', 'the chapter on special relativity'], ['Search for', '“Lorentz invariants of the electromagnetic field” and “frame where E and B are parallel”']],
  },
];
