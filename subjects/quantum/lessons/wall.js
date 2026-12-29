const t = String.raw;

export default {
  id: 'wall', title: 'Through the wall', hook: 'Too little energy to get over. Sometimes it gets through anyway.', color: '#69d391', sim: 'tunnel',
  demo: { width: .3, height: 1.5 }, tryThis: ['Compare 0.2, 0.4 and 0.6 nm. Each step cuts the odds several times over.', 'Launch at the same wall ten times. The odds stay, the outcomes vary.'], lab: ['launch', 'width', 'height'],
  note: ['Walls are never quite solid', 'A wave fades inside a wall instead of stopping. If the wall is thin, some of it comes out on the other side.'],
  glyph: '<path d="M3 24h13M32 24h13M38 17l7 7-7 7"/><path d="M20 8v32M28 8v32"/>',
  play: {
    steps: [
      { t: 'guess', set: { width: .6, height: 1.5 }, title: 'This wall is higher than Dot’s energy', text: 'A ball with this little energy would roll back every time. And Dot?', options: ['It always bounces back', 'It sometimes gets through', 'It breaks the wall'] },
      { t: 'play', title: 'Launch Dot', text: 'The dark hill is the chance of finding Dot at each place.', controls: ['launch'], goal: 'Launch 2 times', test: m => m.runs >= 2 && m.done, progress: m => m.runs / 2, solveAct: 'launch', win: 'Most of the wave bounces. A sliver goes through: about 5%.' },
      { t: 'play', title: 'Improve the odds', text: 'You can’t give Dot more energy. Change the wall, then launch.', controls: ['width', 'launch'], goal: 'A crossing chance of 30% or more', test: m => m.done && m.through >= .295, progress: m => m.through / .3, solve: { width: .25 }, solveAct: 'launch', win: 'Thin walls leak. The odds drop steeply with every bit of thickness.' },
      { t: 'idea', recall: true, title: 'The wave fades, but doesn’t stop', text: 'Inside the wall the wave shrinks quickly. If the wall ends before the wave does, Dot can turn up on the far side. This is called tunnelling.' },
      { t: 'ask', id: 'split', title: 'The chance of crossing is 5%. What does that mean for one electron?', options: ['We find all of it on one side: beyond the wall 5% of the time', '5% of the electron gets through', 'It arrives with 5% of its energy'], why: 'The wave splits, the electron does not. We always find a whole one, with the same energy it had.' },
      { t: 'ask', id: 'sun', title: 'Which of these needs tunnelling?', options: ['The Sun shining', 'A magnet on a fridge', 'Water boiling'], why: 'Protons in the Sun’s core are too slow to overcome their repulsion. Tunnelling lets a few fuse anyway, and that keeps the Sun lit.' },
    ],
  },
  math: {
    title: 'Inside the wall', hook: 'Change one sign and a wave turns into a fading tail.', demo: { width: .3, height: 1.5 },
    note: { tex: t`T\sim e^{-2\kappa a},\quad\kappa=\frac{\sqrt{2m(V-E)}}{\hbar}`, text: 'Thickness sits in the exponent. That is why tunnelling is so sensitive, and so useful.' },
    texts: [['Griffiths and Schroeter, Introduction to Quantum Mechanics', 'chapters 2 and 9 in the third edition, on barriers and the WKB approximation']],
    steps: [
      { t: 'idea', set: { width: .6, height: 1.5 }, title: 'The same equation, one sign flipped', tex: t`\psi''=\frac{2m(\g{pot}{V}-\g{E}{E})}{\hbar^2}\,\psi=\g{kappa}{\kappa}^2\,\psi`, text: 'In the open, $E$ is larger than $V$ and the wave bends back towards zero: it wiggles. Inside the wall $V$ is larger, the sign flips, and it bends away.' },
      { t: 'word', words: ['kappa', 'T'], title: 'Two symbols for a wall', tex: t`\kappa=\frac{\sqrt{2m(V-E)}}{\hbar}`, text: 'A higher wall or a heavier particle gives a larger kappa, and a faster fade.' },
      { t: 'ask', id: 'decay', title: t`Which function solves $\psi''=\kappa^2\psi$ and fades out?`, options: [t`$e^{-\kappa x}$`, t`$\sin\kappa x$`, t`$e^{-i\kappa x}$`], why: t`Each derivative brings down $-\kappa$, so two bring $+\kappa^2$. The other two give $-\kappa^2$: they wiggle.` },
      { t: 'build', id: 'exp', title: 'Write it as a formula', text: 'The chance of crossing fades exponentially with twice kappa times the thickness a.', answer: ['T', t`\sim`, t`e^{-2\kappa a}`], extra: [t`e^{+2\kappa a}`, t`e^{-2a/\kappa}`, '='], why: t`The amplitude falls by $e^{-\kappa a}$. Squaring it doubles the exponent. The sign $\sim$ means “goes like”.` },
      { t: 'play', set: { width: .3, height: 1.5 }, title: 'Predict, then launch', text: t`For a thick wall the formula has a prefactor. Here $\kappa=3.6$ per nm. Set the wall by the prediction, then test it.`, tex: t`\g{T}{T}\approx\frac{16E(V-E)}{V^2}\,e^{-2\kappa a}`, live: m => t`T_{\text{predicted}}\approx${(1600 * (m.height - 1) / m.height ** 2 * Math.exp(-2 * 5.123 * Math.sqrt(m.height - 1) * m.width)).toFixed(1)}\%`, controls: ['width', 'launch'], goal: 'A measured chance between 1% and 2%', test: m => m.done && m.through > .01 && m.through < .02, solve: { width: .8 }, solveAct: 'launch', win: 'Prediction and simulation agree closely. They differ a little because Dot is a packet with a spread of energies.' },
      { t: 'derive', id: 'ratio', title: 'What does a bit more wall cost?', text: t`Make the wall thicker by $\delta$ and compare.`, start: t`\frac{T(a+\delta)}{T(a)}\approx\frac{e^{-2\kappa(a+\delta)}}{e^{-2\kappa a}}`, lines: [
        { options: [t`=e^{-2\kappa(a+\delta)+2\kappa a}`, t`=e^{-2\kappa(a+\delta)-2\kappa a}`, t`=e^{(a+\delta)/a}`], why: 'Dividing powers subtracts the exponents.' },
        { options: [t`=e^{-2\kappa\delta}`, t`=e^{-2\kappa a}`, t`=-2\kappa\delta`], why: t`The $a$ cancels. The cost is the same wherever you start.` },
      ], equal: [(k, a, d) => Math.exp(-2 * k * (a + d)) / Math.exp(-2 * k * a), (k, a, d) => Math.exp(-2 * k * (a + d) + 2 * k * a), (k, a, d) => Math.exp(-2 * k * d)], done: 'Every extra slice divides the chance by the same factor.' },
      { t: 'solve', id: 'stm', title: 'Seeing atoms', text: t`In a scanning tunnelling microscope $\kappa$ is about 11 per nm. The tip moves $0.1$ nm closer to a metal. By what factor does the current grow?`, tex: t`e^{2\kappa\delta}`, unit: 'times', answer: () => Math.exp(2 * 11 * .1), tol: .03, hint: t`The exponent is $2\times11\times0.1$.`, why: t`$e^{2.2}\approx9$. The height of a single atom changes the current several-fold, so the microscope can feel atoms.` },
      { t: 'read', id: 'passage', title: 'Now read it like a textbook', passage: t`For a barrier $\g{pot}{V(x)}$ that varies slowly on the scale of $1/\kappa$, the WKB approximation gives $$\g{T}{T}\approx\exp\!\left(-\frac{2}{\hbar}\g{int}{\int_{x_1}^{x_2}}\sqrt{2m\,(V(x)-E)}\;dx\right),$$ where $x_1$ and $x_2$ are the classical turning points.`, ask: 'What is the integral doing?', options: [t`Adding up $\kappa$ slice by slice through the wall`, 'Averaging the energy of the particle', 'Counting the waves outside the wall'], why: t`The root divided by $\hbar$ is $\kappa(x)$. For a flat wall it is constant and you get back $e^{-2\kappa a}$. Turning points are where $V(x)=E$.` },
    ],
  },
};
