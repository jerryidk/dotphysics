const t = String.raw;

export default {
  id: 'boxed-light', title: 'Colour from a box', hook: 'Change the size of a crystal and choose the colour it glows.', color: '#c5b5ff', sim: 'box',
  demo: { size: 4.9 }, tryThis: ['Find the size for yellow.', 'Compare a small change near 4 nm with the same change near 8 nm.'], lab: ['size'],
  note: ['Small spaces have energy steps', 'A trapped particle can only have certain energies. The smaller the trap, the bigger the steps.'],
  glyph: '<rect x="7" y="7" width="34" height="34" rx="6"/><path d="M7 24q8.500-16 17 0t17 0"/>',
  play: {
    steps: [
      { t: 'idea', set: { size: 8 }, title: 'Dot is trapped in a tiny crystal', text: 'Like a guitar string, its wave has to fit the box. Only some waves fit, so only some energies are allowed. When Dot drops a step, the lost energy leaves as light.' },
      { t: 'guess', title: 'We make the box smaller', text: 'The light is red now. Where will the colour go?', options: ['Towards blue', 'It stays red, just dimmer', 'Deeper red'] },
      { t: 'play', title: 'Make it glow green', text: 'It is the same material all along. Only the size changes.', controls: ['size'], goal: 'Find green', test: m => m.colour === 'Green', solve: { size: 4.9 }, win: 'About 5 nanometres. A hair is some 80,000 nanometres wide.' },
      { t: 'play', title: 'Now blue', text: 'Look at the two rungs on the right as you go.', controls: ['size'], goal: 'Find blue', test: m => m.colour === 'Blue', solve: { size: 3.8 }, win: 'A tighter box, a bigger step, bluer light.' },
      { t: 'idea', recall: true, title: 'You may own some of these', text: 'They are called quantum dots, and QLED televisions use them for pure colours. Their discovery won the 2023 Nobel Prize in Chemistry. Real sizes differ a little from this simple model.' },
      { t: 'ask', id: 'blue', title: 'What makes blue light different from red light?', options: ['Each photon carries more energy', 'It travels faster', 'It always has more photons'], why: 'All light in empty space goes at the same speed. Colour tells you the energy of each photon.' },
      { t: 'ask', id: 'rungs', title: 'Can Dot have an energy between two rungs?', options: ['No, no wave in the box fits it', 'Yes, briefly, on its way down', 'Yes, if the box is large'], why: 'When we measure its energy, we only ever find a rung. That stepped nature is the “quantum” in quantum physics.' },
    ],
  },
  math: {
    title: 'The Schrödinger equation', hook: 'Fit a wave between two walls and energy levels appear.', sim: 'shoot', demo: { E: 4 },
    lab: { controls: ['E'], tryThis: ['Find all three energies that fit. What is the pattern?', 'Stop just short of a fit. Which way does the curve miss?'] },
    note: { tex: t`-\frac{\hbar^2}{2m}\frac{d^2\psi}{dx^2}+V\psi=E\psi`, text: 'Boundary conditions let only some energies through. That is where quantum levels come from.' },
    texts: [['Griffiths and Schroeter, Introduction to Quantum Mechanics', 'chapter 2, starting with the infinite square well']],
    steps: [
      { t: 'idea', set: { E: .5 }, title: 'The equation behind every atom', tex: t`-\frac{\g{hbar}{\hbar}^2}{2m}\g{d2}{\frac{d^2\psi}{dx^2}}+\g{pot}{V(x)}\,\psi=\g{E}{E}\,\psi`, text: 'Read it as a sentence: bending energy plus potential energy equals total energy, at every point of the wave. More bend means more kinetic energy.' },
      { t: 'word', words: ['H', 'd2'], title: 'The short form', tex: t`\g{H}{\hat H}\psi=\g{E}{E}\psi`, text: 'Physicists pack the left side into one operator. The equation then asks: which waves come back unchanged, apart from a factor?' },
      { t: 'build', id: 'tise', title: 'Write it as a formula', text: 'The energy operator acting on the state gives the energy times the same state.', answer: [t`\hat H`, t`\psi`, '=', 'E', t`\psi`], extra: [t`\hat p`, '0'], why: t`$\hat H$ is an operator, $E$ is a number. You have met this shape before: an eigenvalue equation.` },
      { t: 'ask', id: 'bend', title: t`Inside the box $V=0$. What does a larger $E$ do to the wave?`, options: ['It bends more, so it wiggles faster', 'It gets taller', 'It moves to the right'], why: t`Then $\psi''=-\frac{2mE}{\hbar^2}\,\psi$. A bigger factor means a stronger bend back towards zero.` },
      { t: 'play', title: 'Find an energy that fits', text: 'The wave starts at zero on the left wall. It has to be zero again at the right one.', tex: t`\psi(0)=0,\quad\psi(L)=0`, live: m => t`\psi(L)=${(Math.abs(m.miss) < .005 ? 0 : m.miss).toFixed(2)}`, controls: ['E'], goal: 'Land on zero', test: m => Math.abs(m.miss) < .02, solve: { E: 1 }, win: 'Almost every energy misses. The ones that fit are the energy levels.' },
      { t: 'play', set: { E: 5 }, title: 'Find a higher one', text: 'We measure energy in units of the lowest level.', live: m => t`E=${m.E.toFixed(2)}\,E_1,\quad\psi(L)=${(Math.abs(m.miss) < .005 ? 0 : m.miss).toFixed(2)}`, controls: ['E'], goal: 'Land on zero above $E=5$', test: m => Math.abs(m.miss) < .02 && m.E > 5.5, solve: { E: 9 }, win: 'The levels are 1, 4 and 9: the squares.' },
      { t: 'derive', id: 'levels', title: 'Where do the squares come from?', text: t`Inside the box the solution is $\psi=\sin kx$.`, start: t`\sin kL=0`, lines: [
        { options: [t`k=\frac{n\pi}{L}`, t`k=\frac{\pi}{nL}`, t`k=nL`], why: t`Sine is zero at whole multiples of $\pi$, so $kL=n\pi$.` },
        { options: [t`E_n=\frac{\hbar^2}{2m}\left(\frac{n\pi}{L}\right)^2`, t`E_n=\hbar\,\frac{n\pi}{L}`, t`E_n=\frac{\hbar^2}{2m}\,\frac{n\pi}{L}`], why: t`Kinetic energy is $p^2/2m$ with $p=\hbar k$.` },
        { options: [t`E_n=n^2\,\frac{\pi^2\hbar^2}{2mL^2}`, t`E_n=n\,\frac{\pi^2\hbar^2}{2mL^2}`, t`E_n=n^2\,\frac{\pi^2\hbar^2}{2mL}`], why: 'Square the bracket and collect.' },
      ], equal: [null, null, (h, L) => h * h / 2 * (3 * Math.PI / L) ** 2, (h, L) => 9 * Math.PI ** 2 * h * h / (2 * L * L)], done: t`$n^2$ gives the squares, and $1/L^2$ is why a smaller box glows bluer.` },
      { t: 'solve', id: 'photon', title: 'Which photon comes out?', text: t`In some box $E_1=0.5$ eV. Dot falls from $n=2$ to $n=1$. What energy does the photon carry?`, tex: t`E_{\text{photon}}=E_2-E_1`, unit: 'eV', answer: () => (4 - 1) * .5, tol: .01, hint: t`$E_2=2^2E_1$.`, why: t`$4E_1-E_1=3\times0.5=1.5$ eV.` },
      { t: 'read', id: 'passage', title: 'Now read it like a textbook', passage: t`The eigenfunctions $\g{H}{\hat H}\psi_n=E_n\psi_n$ are orthonormal, $\int\psi_m^*\psi_n\,dx=\g{delta}{\delta_{mn}}$, and complete. Any state may therefore be expanded as $$\Psi=\g{sum}{\sum_n}c_n\psi_n,\qquad c_n=\int\psi_n^*\,\Psi\,dx.$$`, ask: t`What does $|c_n|^2$ tell you?`, options: [t`The chance that an energy measurement gives $E_n$`, t`The energy of level $n$`, t`The chance to find Dot at place $n$`], why: t`$c_n$ is an overlap, $\langle\psi_n|\Psi\rangle$, and squared overlaps are chances. It is the Born rule again.` },
    ],
  },
};
