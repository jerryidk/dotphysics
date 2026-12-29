const t = String.raw, k = 1.380649e-23, R = 8.314, TAU = 2 * Math.PI;

/** Hidden values come from `make(rand)`, where rand() is 0..1 and fixed for each player. */

/** Gap over temperature at the top of a Schottky bump, for degeneracy ratio g. */
const top = g => { let lo = 2, hi = 8; for (let i = 0; i < 60; i++) { const x = (lo + hi) / 2; if ((x - 2) / (x + 2) < g * Math.exp(-x)) lo = x; else hi = x; } return lo; };
const H = e => -e * Math.log(e) - (1 - e) * Math.log(1 - e);
/** Critical temperature in nK of N ideal bosons in a round trap of frequency f. */
const tc = (N, f) => 1.054572e-34 * TAU * f / k * (N / 1.2020569) ** (1 / 3) * 1e9;

export default [
  {
    id: 'pressure-cooker', title: 'The pressure cooker', color: '#d8d05a', points: 100, needs: ['bargain'], sim: 'boiler', lab: ['T'], set: { T: 20 },
    hook: 'A gauge on a sealed pot tells you how tightly a liquid holds its molecules.',
    brief: t`An unknown liquid shares a sealed pot with its own vapour. You can heat it to 50 °C and read the pressure. Treat the latent heat $L$ as constant, the vapour as an ideal gas, and the liquid’s volume as negligible.`,
    data: [[t`$R$`, t`$8.314$ J/(K mol)`], ['Normal air pressure', '101.3 kPa']],
    make: r => ({ L: Math.round(300 + 150 * r()) / 10, Tb: Math.round(354 + 32 * r()) }),
    flags: [
      { id: 'L', ask: t`The latent heat $L$`, unit: 'kJ/mol', answer: s => s.L, tol: .02, near: [[s => s.L * 1000, 'Right digits, but in J/mol. The flag wants kJ/mol.'], [s => s.L / Math.LN10, t`A factor $\ln10=2.30$ is missing. The formula needs the natural logarithm.`]] },
      { id: 'boil', ask: 'Its boiling point in open air at normal pressure', unit: '°C', answer: s => s.Tb - 273.15, abs: 1.2, near: [[s => s.Tb, 'That is in kelvin. The flag wants °C.']] },
    ],
    hints: ['Liquid and vapour are in balance when their Gibbs free energies per mole are equal. Move along that line of balance.', t`$\frac{dp}{dT}=\frac{L}{T\,\Delta V}$ with $\Delta V\approx RT/p$ gives $\frac{d\ln p}{dT}=\frac{L}{RT^2}$.`, t`So $\ln(p_2/p_1)=-\frac LR\left(\frac1{T_2}-\frac1{T_1}\right)$, with $T$ in kelvin. Read two pressures far apart. Then set $p_2=101.3$ kPa.`],
    writeup: [[t`\frac{dp}{dT}=\frac{\Delta S}{\Delta V}=\frac{L}{T\,\Delta V}`, t`Along the line of balance $dG_{\text{liquid}}=dG_{\text{vapour}}$. With $dG=-S\,dT+V\,dp$ this gives the slope: the Clausius–Clapeyron equation.`], [t`\ln\frac{p_2}{p_1}=-\frac LR\left(\frac1{T_2}-\frac1{T_1}\right)`, t`The pressure is a Boltzmann factor. $L$ is, up to a small term $RT$, the energy it costs to tear a mole of molecules out of the liquid.`]],
    texts: [['Callen, Thermodynamics and an Introduction to Thermostatistics', 'the chapter on first-order phase transitions'], ['Search for', '“Clausius–Clapeyron equation” and “Antoine equation”']],
  },
  {
    id: 'warm-hiss', title: 'A thermometer made of noise', color: '#7cc4ff', points: 200, needs: ['price'], sim: 'hiss', lab: ['R', 'B'], set: { R: 10, B: 20 },
    hook: 'A resistor whispers its absolute temperature. The amplifier talks over it.',
    brief: t`The resistor $R$ sits in a cold box at an unknown temperature. No current is applied, yet its voltage fluctuates. The meter shows the root mean square of this voltage in a frequency band of width $B$. The amplifier adds noise of its own, independent of the resistor, with a fixed density $e_n$: alone it would show $e_n\sqrt B$.`,
    data: [[t`$k$`, t`$1.381\times10^{-23}$ J/K`], ['Averaging', 'the longer you wait, the steadier the number']],
    make: r => ({ T: Math.round(80 + 190 * r()), en: Math.round(50 + 45 * r()) / 10 }),
    flags: [
      { id: 'T', ask: t`The temperature $T$ of the resistor`, unit: 'K', answer: s => s.T, tol: .035, near: [[s => s.T + (s.en * 1e-9) ** 2 / (4 * k * 2e4), 'Too warm. You blamed the amplifier’s noise on the resistor.'], [s => s.T + (s.en * 1e-9) ** 2 / (4 * k * 1e4), 'Too warm. You blamed the amplifier’s noise on the resistor.'], [s => 2 * s.T, t`A factor 2. The formula has $4kT$, counting positive frequencies only.`]] },
      { id: 'en', ask: t`The amplifier’s noise density $e_n$`, unit: 'nV/√Hz', answer: s => s.en, tol: .05, near: [[s => s.en ** 2, t`That is $e_n^2$. Take the root.`]] },
    ],
    hints: [t`Thermal noise obeys $\langle V^2\rangle=4kTRB$. It is the equipartition theorem, applied to a circuit.`, t`Independent noises add in their squares: $\langle V^2\rangle=(4kTR+e_n^2)\,B$.`, t`Measure at $R=1$ kΩ and at $R=20$ kΩ, with the same $B$. The difference of the squares contains only the resistor. A larger $B$ gives a larger signal.`],
    writeup: [[t`\frac{\langle V^2\rangle}{B}=4kT\,R+e_n^2`, t`Plotted against $R$ this is a straight line. Its slope is the absolute temperature, its intercept the amplifier.`], [t`\langle V^2\rangle=4kTRB`, 'Johnson reported it in 1928 and Nyquist explained it. Whatever turns motion into heat must also turn heat into motion: the fluctuation–dissipation theorem. Because no calibration is needed, noise serves as a primary thermometer.']],
    texts: [['Nyquist, “Thermal Agitation of Electric Charge in Conductors” (1928)', 'four pages, with a very elegant argument'], ['Search for', '“Johnson–Nyquist noise”, “noise thermometry” and “fluctuation–dissipation theorem”']],
  },
  {
    id: 'hidden-gap', title: 'The hidden gap', color: '#ff9f45', points: 300, needs: ['price'], sim: 'bump', lab: ['sweep', 'pulse', 'T'], set: { T: 5 },
    hook: 'A bump in a heat capacity gives away energy levels nobody can see.',
    brief: t`Each ion in this salt has a ground level and one excited level, a gap $\Delta$ higher. For each ground state there are $g$ excited states. The crystal lattice adds a part that grows as $T^3$. The calorimeter shows the heat capacity of both together, for one mole of ions.`,
    data: [[t`$R=N_Ak$`, t`$8.314$ J/(K mol)`], ['Lattice at the bump', 'very small, but check']],
    make: r => ({ D: Math.round(60 + 55 * r()) / 10, g: 2 + Math.floor(3 * r()), a: 2e-4 + 2.5e-4 * r() }),
    flags: [
      { id: 'D', ask: t`The gap, as a temperature $\Delta/k$`, unit: 'K', answer: s => s.D, tol: .035, near: [[s => s.D / top(s.g), t`That is where the bump peaks. The peak lies well below $\Delta/k$.`], [s => 2.3994 * s.D / top(s.g), t`You assumed $g=1$. The height of the bump tells you otherwise.`]] },
      { id: 'g', ask: t`The degeneracy ratio $g$, a whole number`, answer: s => s.g, abs: .1, near: [[s => s.g + 1, 'That counts all states together. The flag wants excited states per ground state.']] },
      { id: 'S', ask: t`The total entropy the ions gain from $T=0$ to very high $T$`, unit: 'J/(K mol)', answer: s => R * Math.log(1 + s.g), tol: .01, near: [[s => R * Math.log(s.g), t`The ground state stays available too. How many states are there in all?`], [() => R * Math.LN2, t`That would be right for $g=1$.`]] },
    ],
    hints: [t`Write $Z=1+g\,e^{-\Delta/kT}$, find $\langle E\rangle$, and differentiate by $T$.`, t`$\frac CR=x^2\frac{g\,e^{-x}}{(1+g\,e^{-x})^2}$ with $x=\Delta/kT$. Set the derivative to zero to locate the peak.`, t`At the peak $g\,e^{-x}=\frac{x-2}{x+2}$, which gives $C_{\max}/R=x^2/4-1$. So the height gives $x$, then the position gives $\Delta$, then $g$ follows.`],
    writeup: [[t`\frac{C_{\max}}{R}=\frac{x^2}{4}-1,\qquad \frac{\Delta}{k}=x\,T_{\max}`, t`One measured height fixes $x$ without knowing $g$. The bump is called a Schottky anomaly.`], [t`g=\frac{x-2}{x+2}\,e^{x}`, 'Rounding to a whole number removes the measuring error.'], [t`\int_0^\infty\frac{C}{T}\,dT=R\ln(1+g)`, t`Entropy counts states, whatever the energies are. The area under $C/T$ is therefore a census of the levels, and a good check on $g$. The lattice part has to be subtracted first.`]],
    texts: [['Pathria and Beale, Statistical Mechanics', 'the sections on paramagnetism and two-level systems'], ['Search for', '“Schottky anomaly” and “magnetic entropy heat capacity”']],
  },
  {
    id: 'demons-eye', title: 'The short-sighted demon', color: '#e3b8ff', points: 300, needs: ['mixing', 'engine'], sim: 'demon', lab: ['x'], set: { x: .7 },
    hook: 'A demon makes work from knowledge alone. Find out how often it looks wrong.',
    brief: t`One particle is in a box at 300 K. A barrier drops in the middle. The demon looks which side the particle is on, and errs with chance $\varepsilon$. The side it chose then expands slowly, pushing the barrier until it fills a share $x$ of the box. Then the barrier is removed, and it starts again.`,
    data: [[t`$k$`, t`$1.381\times10^{-23}$ J/K`], ['Drawing', 'one cycle in which the demon looked right']],
    make: r => ({ eps: Math.round(400 + 1500 * r()) / 1e4 }),
    flags: [
      { id: 'eps', ask: t`The demon’s error rate $\varepsilon$`, answer: s => s.eps, abs: .006, near: [[s => 1 - s.eps, 'That is how often it is right.']] },
      { id: 'W', ask: t`The largest average work per cycle, at the best choice of $x$, in units of $kT$`, answer: s => Math.LN2 - H(s.eps), abs: .008, near: [[() => Math.LN2, t`That is for a demon that never errs.`], [s => 1 - H(s.eps) / Math.LN2, t`That is the information in bits. In units of $kT$ each bit is worth $\ln2$.`]] },
      { id: 'erase', ask: 'The least heat given off when one bit of the demon’s memory is wiped at 300 K', unit: t`10⁻²¹ J`, answer: () => k * 300 * Math.LN2 * 1e21, tol: .01, near: [[() => k * 300 * 1e21, t`That is $kT$. How many states does one bit have?`]] },
    ],
    hints: [t`Slow expansion of a one-particle gas from $V_1$ to $V_2$ gives $W=kT\ln(V_2/V_1)$. The chosen side goes from $\tfrac12$ to $x$. And if the particle is on the other side?`, t`$\frac{\langle W\rangle}{kT}=(1-\varepsilon)\ln2x+\varepsilon\ln2(1-x)$. One good reading at a known $x$ gives $\varepsilon$.`, t`The best choice is $x=1-\varepsilon$. For the last flag: wiping a bit halves the number of memory states, so an entropy $k\ln2$ has to go into the surroundings.`],
    writeup: [[t`\frac{W_{\max}}{kT}=\ln2+\varepsilon\ln\varepsilon+(1-\varepsilon)\ln(1-\varepsilon)`, t`The demon should bet exactly as boldly as it is reliable: $x=1-\varepsilon$. The result is $kT$ times the mutual information between the particle and the record.`], [t`Q_{\text{erase}}\ge kT\ln2`, 'To run in a circle, the demon has to clear its memory, and that costs at least as much as it gained. This is Landauer’s bound, and it saves the second law. Experiments with single trapped beads have come close to it.']],
    texts: [['Bennett, “The thermodynamics of computation, a review” (1982)', 'why the cost lies in forgetting'], ['Sagawa and Ueda, “Second Law of Thermodynamics with Discrete Quantum Feedback Control” (2008)', 'the bound with mutual information'], ['Search for', '“Szilard engine” and “Landauer’s principle”']],
  },
  {
    id: 'edge-of-order', title: 'The edge of order', color: '#ffa3c7', points: 400, needs: ['magnet'], sim: 'critical', lab: ['T', 'H'], set: { T: 360, H: 0 },
    hook: 'Three numbers describe how a new magnet loses its order. Find them.',
    brief: t`There is no theory for this magnet, so trust only data. Without a field, its magnetisation is $m\approx B(1-T/T_c)^\beta$ below $T_c$. Exactly at $T_c$, in a field $H$, it is $m\propto H^{1/\delta}$. Leave the settings alone for a few seconds and the meter averages out its noise.`,
    data: [['Scaling', t`near $T_c$ all data follow one scaling law`], ['Range', t`the power laws hold over the whole range here`]],
    make: r => ({ Tc: Math.round((385 + 26 * r()) * 100) / 100, beta: Math.round(320 + 90 * r()) / 1000, delta: Math.round(440 + 80 * r()) / 100 }),
    flags: [
      { id: 'Tc', ask: t`The critical temperature $T_c$`, unit: 'K', answer: s => s.Tc, abs: .3 },
      { id: 'beta', ask: t`The exponent $\beta$`, answer: s => s.beta, tol: .035, near: [[() => .5, t`That is mean field theory. This magnet disagrees.`], [s => 1 / s.beta, t`That is $1/\beta$. Check which axis is which.`]] },
      { id: 'gamma', ask: t`The exponent $\gamma$ of the susceptibility, $\chi\sim|T-T_c|^{-\gamma}$, from a scaling law`, answer: s => s.beta * (s.delta - 1), tol: .06, near: [[() => 1, 'That is mean field theory. This magnet disagrees.'], [s => s.beta * (s.delta + 1), t`That is $\beta(\delta+1)=2-\alpha$. For $\gamma$ the sign differs.`], [s => s.delta, t`That is $\delta$. One more step.`]] },
    ],
    hints: [t`Find $T_c$ first: at zero field, step down in temperature until $m$ is no longer zero. The curve is very steep there.`, t`Plot $\ln m$ against $\ln(1-T/T_c)$. If $T_c$ is slightly wrong the points bend near the end. Adjust it until they lie on a line of slope $\beta$.`, t`Go to $T_c$, switch the field on, and get $1/\delta$ from the slope of $\ln m$ against $\ln H$. Widom’s law says $\gamma=\beta(\delta-1)$.`],
    writeup: [[t`\ln m=\beta\,\ln(1-T/T_c)+\ln B`, t`A wrong $T_c$ hurts most close to the transition, where the information is. Fitting both at once is the standard method.`], [t`H=m^\delta\,f\!\left(\frac{T/T_c-1}{m^{1/\beta}}\right)`, t`Widom’s scaling hypothesis. Two exponents fix all others. Differentiate at small $m$ above $T_c$, and $\chi=\partial m/\partial H$ must scale with $\gamma=\beta(\delta-1)$.`], [t`\alpha+2\beta+\gamma=2`, 'With this further scaling law you even know how its heat capacity behaves, without a calorimeter. The renormalisation group explains why such laws hold.']],
    texts: [['Kardar, Statistical Physics of Fields', 'the chapter on the scaling hypothesis'], ['Widom, “Equation of State in the Neighborhood of the Critical Point” (1965)', 'the original idea'], ['Search for', '“critical exponents scaling relations” and “Kouvel–Fisher method”']],
  },
  {
    id: 'coldest-cloud', title: 'The coldest cloud', color: '#8fd6c8', points: 500, needs: ['crowds', 'price'], sim: 'cloud', lab: ['knife', 't'], set: { knife: 0, t: 10 },
    hook: 'Drop a cloud of atoms and photograph it. Everything about the trap is in the picture.',
    brief: t`Rubidium-87 atoms sit in a round harmonic trap of unknown frequency. The cooling knob has no scale you can trust. The trap switches off, the atoms fly freely for a time $t$, and a camera measures the thermal cloud and the share of atoms in the dense core, the condensate. Ignore forces between atoms.`,
    data: [[t`Width $\sigma$`, t`spread of the thermal cloud along one axis, taken as Gaussian`], [t`$k/m$`, t`$95.68$ J/(K kg)`], [t`$\hbar/k$`, t`$7.638\times10^{-12}$ K s`], [t`$\zeta(3)$`, '$1.202$']],
    make: r => ({ f: Math.round(380 + 340 * r()) / 10, N: Math.round(120 + 200 * r()) * 1e3, T0: Math.round(380 + 80 * r()) * 1e-9 }),
    flags: [
      { id: 'f', ask: t`The trap frequency $\omega/2\pi$`, unit: 'Hz', answer: s => s.f, tol: .035, near: [[s => s.f * TAU, t`That is $\omega$ in radians per second. Divide by $2\pi$.`]] },
      { id: 'Tc', ask: t`The critical temperature for an ideal gas with this $N$ and $\omega$`, unit: 'nK', answer: s => tc(s.N, s.f), tol: .04, near: [[s => tc(s.N, s.f) * 1.2020569 ** (1 / 3), t`You left out $\zeta(3)$.`], [s => tc(s.N, s.f * TAU), t`Too large by $2\pi$. With $\hbar$ you need $\omega$ in radians per second.`], [s => tc(s.N, s.f / TAU), t`Too small by $2\pi$. With $\hbar$ you need $\omega$ in radians per second.`]] },
      { id: 'a', ask: t`The power $a$ in the condensed share $1-(T/T_c)^a$`, answer: () => 3, abs: .15, near: [[() => 1.5, 'That is for a box with flat walls. In a trap the density of states is different.']] },
    ],
    hints: [t`An atom that starts at $x_0$ with speed $v$ arrives at $x_0+vt$. Position and speed are independent, so their spreads add in squares. Equipartition gives both.`, t`$\sigma^2=\frac{kT}{m}\left(\frac1{\omega^2}+t^2\right)$. Measure at 1 ms and at 30 ms: two equations for $T$ and $\omega$.`, t`In the trap the number of states below $\varepsilon$ grows as $\varepsilon^3$, which gives $kT_c=\hbar\omega\,(N/\zeta(3))^{1/3}$. For the last flag, get $T$ from $\sigma$ at a few knob settings and compare with the core.`],
    writeup: [[t`\sigma^2(t)=\frac{kT}{m\omega^2}+\frac{kT}{m}\,t^2`, t`Plot $\sigma^2$ against $t^2$. The slope is the temperature, and slope over intercept is $\omega^2$. Most cold-atom labs take their temperatures this way.`], [t`N_{\text{exc}}=\int_0^\infty\frac{\varepsilon^2}{2(\hbar\omega)^3}\,\frac{d\varepsilon}{e^{\varepsilon/kT}-1}=\zeta(3)\left(\frac{kT}{\hbar\omega}\right)^3`, t`With $\mu$ at the lowest level, this is all the excited levels can hold. Setting it equal to $N$ gives $T_c$.`], [t`\frac{N_0}{N}=1-\left(\frac{T}{T_c}\right)^3`, t`In a box the density of states goes as $\varepsilon^{1/2}$ and the power is $\tfrac32$. In a round trap it goes as $\varepsilon^2$ and the power is 3. In real gases, forces between atoms lower $T_c$ by a few per cent.`]],
    texts: [['Pethick and Smith, Bose–Einstein Condensation in Dilute Gases', 'the early chapters, on the trapped ideal gas'], ['Dalfovo, Giorgini, Pitaevskii and Stringari, “Theory of Bose–Einstein condensation in trapped gases” (1999)', 'a widely used review'], ['Search for', '“time-of-flight imaging” and “Bose gas in a harmonic trap”']],
  },
];
