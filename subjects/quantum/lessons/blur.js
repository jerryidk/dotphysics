const t = String.raw;

export default {
  id: 'blur', title: 'The unavoidable blur', hook: 'Pin a particle down and it gets restless.', color: '#ffa3c7', sim: 'uncertain',
  demo: { dx: 1 }, tryThis: ['Squeeze Dot to 0.30, then let go.', 'Make Dot very blurred, then let go. It barely spreads.'], lab: ['dx', 'free'],
  note: ['Position and speed share one budget', 'A particle never has an exact place and an exact speed at once. Sharpen one and the other blurs.'],
  glyph: '<path d="M4 38c12 0 12-28 20-28s8 28 20 28"/>',
  play: {
    steps: [
      { t: 'idea', set: { dx: 1.6 }, title: 'Before you look, Dot is a blur', text: 'The top hill shows where Dot might be. The bottom hill shows how fast it might be going. Narrow means we are sure.' },
      { t: 'guess', title: 'Squeeze the top hill', text: 'We force Dot into a smaller space. What happens to its speed?', options: ['It becomes more certain', 'It becomes less certain', 'It doesn’t change'] },
      { t: 'play', title: 'Pin Dot down', text: 'Drag in the picture or use the slider.', controls: ['dx'], goal: 'Position blur of 0.40 or less', test: m => m.dx <= .4, progress: m => .4 / m.dx, solve: { dx: .38 }, win: 'We know where Dot is, and have almost no idea how fast it is going.' },
      { t: 'play', impossible: true, title: 'Now get both blurs under 0.60', text: 'Take your time. Try the whole range.', controls: ['dx'], set: { dx: 1.6 }, goal: 'Both blurs below 0.60', test: m => m.moved > .9, giveUp: 'This can’t be done', win: 'Correct. Nobody can. The two blurs multiplied never go below 0.50, in the units used here.' },
      { t: 'idea', recall: true, title: 'This is not about clumsy instruments', text: 'A wave squeezed into a small space has to be built from many different speeds. Heisenberg’s uncertainty principle is a fact about waves, and particles travel as waves.' },
      { t: 'play', title: 'Let Dot go', text: 'Make Dot narrow, then release it and watch the top hill.', controls: ['dx', 'free'], set: { dx: 1.2 }, goal: 'Make the blur grow to 5 times its size', test: m => m.freed >= 5, solve: { dx: .45 }, solveAct: 'free', win: 'Many possible speeds means Dot could soon be almost anywhere.' },
      { t: 'ask', id: 'atom', title: 'Why don’t electrons sit still on the nucleus of an atom?', options: ['Pinning one down would give it a lot of speed', 'The nucleus pushes them away', 'They would run out of energy'], why: 'The nucleus attracts electrons. The cost of being squeezed is what holds atoms open, and why matter takes up space.' },
      { t: 'ask', id: 'better', title: 'Would a perfect instrument beat the limit?', options: ['No, there is no exact pair of values to find', 'Yes, with enough precision', 'Yes, by measuring twice'], why: 'The limit describes the particle itself. A better instrument only gets you closer to it.' },
    ],
  },
  math: {
    title: 'Built from waves', hook: 'Fourier, momentum and the most famous inequality in physics.', sim: 'packet', demo: { sk: .6 },
    lab: { controls: ['sk'], tryThis: ['Mix in almost no other waves. Where is Dot now?', 'Multiply the two spreads at several settings.'] },
    note: { tex: t`\sigma_x\sigma_p\ge\frac{\hbar}{2}`, text: t`It follows from $[\hat x,\hat p]=i\hbar$: position and momentum are operators whose order matters.` },
    texts: [['Griffiths and Schroeter, Introduction to Quantum Mechanics', 'chapters 1 to 3'], ['Sakurai and Napolitano, Modern Quantum Mechanics', 'chapter 1']],
    steps: [
      { t: 'word', set: { sk: .08 }, words: ['k', 'hbar'], title: 'One pure wave, one momentum', tex: t`\psi(x)=\g{phase}{e^{ikx}},\qquad \g{p}{p}=\g{hbar}{\hbar}\g{k}{k}`, text: 'A wave whose arrow turns at a steady rate as you move along $x$ has one exact momentum.' },
      { t: 'ask', id: 'where', title: t`For $\psi=e^{ikx}$, where is the particle?`, options: ['Equally likely everywhere', 'At the crests of the wave', 'At $x=0$'], why: t`$|e^{ikx}|^2=1$ at every $x$. The arrow turns but never changes length. Exact momentum, no position at all.` },
      { t: 'play', title: 'Mix in more waves', text: 'Waves of slightly different $k$ agree in the middle and cancel further out.', tex: t`\psi(x)\propto\int\g{phik}{\phi(k)}\,e^{ikx}\,dk`, live: m => t`\sigma_x\sigma_k=${m.sx.toFixed(2)}\times${m.sk.toFixed(2)}=0.50`, controls: ['sk'], goal: t`Squeeze $\sigma_x$ to 0.40`, test: m => m.sx <= .402, progress: m => .4 / m.sx, solve: { sk: 1.25 }, win: 'A narrow packet needs a wide range of waves. The formula is a Fourier transform: a recipe of waves for any shape.' },
      { t: 'word', words: ['phat', 'comm'], title: 'Momentum is an operator', text: 'To get momentum out of a wave function, ask how fast its arrow turns as $x$ changes. That is what a derivative does.' },
      { t: 'derive', id: 'eigen', title: 'Test it on a pure wave', start: t`\g{phat}{\hat p}\,e^{ikx}=-i\hbar\,\frac{d}{dx}\,e^{ikx}`, lines: [
        { options: [t`=-i\hbar\,(ik)\,e^{ikx}`, t`=-i\hbar\,k\,e^{ikx}`, t`=-i\hbar\,e^{ikx}`], why: t`The derivative of $e^{ikx}$ brings down the factor $ik$.` },
        { options: [t`=\hbar k\,e^{ikx}`, t`=-\hbar k\,e^{ikx}`, t`=i\hbar k\,e^{ikx}`], why: t`$-i\cdot i=1$.` },
      ], done: t`The same wave came back, times $\hbar k$. So $e^{ikx}$ is an eigenstate of $\hat p$, and $\hbar k$ is its momentum.` },
      { t: 'derive', id: 'comm', title: 'Does the order matter?', text: t`Apply $\hat x\hat p-\hat p\hat x$ to any $\psi$. A dash means derivative.`, start: t`[\hat x,\hat p]\,\psi=-i\hbar\,\big(x\psi'-(x\psi)'\big)`, lines: [
        { options: [t`=-i\hbar\,(x\psi'-\psi-x\psi')`, t`=-i\hbar\,(x\psi'-x\psi')`, t`=-i\hbar\,(x\psi'-\psi')`], why: t`Product rule: $(x\psi)'=\psi+x\psi'$.` },
        { options: [t`=i\hbar\,\psi`, '=0', t`=-i\hbar\,\psi`], why: 'The two outer terms cancel, and two minus signs make a plus.' },
      ], equal: [(x, a) => -(x * a * Math.exp(a * x) - (1 + a * x) * Math.exp(a * x)), (x, a) => -(x * a - 1 - x * a) * Math.exp(a * x), (x, a) => Math.exp(a * x)], done: t`$[\hat x,\hat p]=i\hbar$. Not zero, and that one fact forces the uncertainty.` },
      { t: 'build', id: 'heis', title: 'Write the uncertainty principle', text: 'The spread in position times the spread in momentum is at least half of h bar.', answer: [t`\sigma_x`, t`\sigma_p`, t`\ge`, t`\hbar/2`], also: [[t`\sigma_p`, t`\sigma_x`, t`\ge`, t`\hbar/2`]], extra: [t`\le`, '+'], why: t`From $\sigma_x\sigma_k\ge\tfrac12$ and $p=\hbar k$. Gaussian packets, like the one on screen, sit exactly at the limit.` },
      { t: 'solve', id: 'atom', title: 'How restless is an electron in an atom?', text: t`It is confined to about $\sigma_x=10^{-10}$ m. For an electron $\hbar/m=1.16\times10^{-4}$ m²/s. Find the smallest spread in speed.`, tex: t`\sigma_v\ge\frac{\hbar}{2m\,\sigma_x}`, unit: 'km/s', answer: () => 1.16e-4 / (2 * 1e-10) / 1e3, tol: .03, hint: t`$1.16\times10^{-4}/(2\times10^{-10})$ m/s, then divide by 1,000.`, why: 'About 580 km/s, just from being confined to the size of an atom.' },
      { t: 'read', id: 'passage', title: 'Now read it like a textbook', passage: t`For any two observables $\hat A$ and $\hat B$, $$\g{sigma}{\sigma_A}\sigma_B\ge\tfrac12\,\big|\g{avg}{\langle}\g{comm}{[\hat A,\hat B]}\rangle\big|.$$ Observables that commute are called compatible, and share a complete set of eigenstates.`, ask: t`If $[\hat A,\hat B]=0$, what does this allow?`, options: ['Both can be known exactly at once', 'Neither can be known exactly', 'One must be zero'], why: t`The right side becomes 0, so both spreads may vanish. Put in $\hat x$ and $\hat p$ instead and you get back $\hbar/2$.` },
    ],
  },
};
