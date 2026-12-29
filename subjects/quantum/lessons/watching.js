const t = String.raw;

export default {
  id: 'watching', title: 'Caught looking', hook: 'Find out which slit it used, and the pattern vanishes.', color: '#ff7350', sim: 'slits',
  demo: { gap: 4, watch: .8, stream: true }, tryThis: ['Find the point where half the stripes’ contrast is gone.', 'Compare 50% watching with 90%. The change is not even.'], lab: ['stream', 'watch', 'gap'],
  note: ['Knowing the path erases the pattern', 'Any record of which slit was used weakens the stripes, whether or not a person ever reads it.'],
  glyph: '<path d="M5 24q19-24 38 0q-19 24-38 0z"/><circle cx="24" cy="24" r="5" fill="currentColor"/>',
  play: {
    show: 'watch',
    steps: [
      { t: 'guess', set: { gap: 4, watch: 0, stream: true }, title: 'We put a detector at the slits', text: 'It records which slit each electron goes through. What happens to the stripes?', options: ['Nothing changes', 'They fade away', 'They get sharper'] },
      { t: 'play', title: 'Turn the detector up', text: 'Slide from not watching to watching perfectly.', controls: ['watch'], goal: 'Know the path with 98% certainty', test: m => m.watch >= .98 && m.total > 250, progress: m => m.watch / .98, solve: { watch: 1 }, win: 'The stripes are gone. What is left is one plain blur.' },
      { t: 'idea', recall: true, title: 'A recorded path means no overlap', text: 'If something, anywhere, holds a record of the path, the two parts of the wave can no longer cancel or add up. The electron behaves as if it took one slit.' },
      { t: 'ask', id: 'conscious', title: 'Does a person have to look at the detector?', options: ['No, the record alone is enough', 'Yes, a mind has to notice', 'Only if they look in time'], why: '“Observing” here means leaving a trace. A stray air molecule can do it, with nobody in the room.' },
      { t: 'play', title: 'Can you have both?', text: 'Try to learn something about the path and still keep some stripes.', controls: ['watch'], set: { watch: 0 }, goal: 'Know at least 70% and keep at least 60%', test: m => m.watch >= .7 && m.vis >= .595 && m.total > 150, solve: { watch: .75 }, win: 'It is a trade, not a switch. Path squared plus stripes squared is never more than 1.' },
      { t: 'ask', id: 'big', title: 'Why don’t tennis balls make stripes?', options: ['Air and light constantly record where they are', 'They are too heavy to have a wave', 'Nobody has tried it'], why: 'Everything has a wave, but a ball’s is unimaginably short, and its surroundings record its position all the time. Molecules of 2,000 atoms do make stripes, in a very good vacuum.' },
    ],
  },
  math: {
    title: 'Chances add to one', hook: 'Integrals, averages, and what a record does to the formula.', show: 'watch', demo: { gap: 4, watch: .6, stream: true },
    note: { tex: t`\int|\psi(x)|^2\,dx=1`, text: 'The particle is certain to be somewhere. Every wave function has to pass this test.' },
    texts: [['Griffiths and Schroeter, Introduction to Quantum Mechanics', 'chapter 1, on probability and normalisation']],
    steps: [
      { t: 'idea', set: { gap: 4, watch: 1, stream: true }, title: 'With a record, chances add instead', tex: t`\g{P}{P}=\g{mod2}{|\psi_1|^2}+\g{mod2}{|\psi_2|^2}`, text: 'Without a record we added arrows, then squared. If the path is recorded, the arrows never meet. Square each one first, then add. No interference term, no stripes.' },
      { t: 'ask', id: 'order', title: 'Two arrows of length 1 point in opposite directions. The path is recorded.', text: t`What is $P$?`, options: ['2', '0', '4'], why: t`$1^2+1^2=2$. Direction no longer matters. Without the record it would be $|1-1|^2=0$.` },
      { t: 'word', words: ['int', 'mod2'], title: 'Adding up a whole curve', text: 'The screen has endless possible spots. To total their chances we need a sum over thin slices. That is all an integral is.' },
      { t: 'build', id: 'norm', title: 'Write it as a formula', text: 'Dot is certain to be found somewhere.', answer: [t`\int`, t`|\psi(x)|^2`, 'dx', '=', '1'], extra: ['0', t`\psi(x)`], why: 'Add the chance of every slice and you must get 1. A wave function scaled to do this is called normalised.' },
      { t: 'solve', id: 'flat', title: 'Normalise a wave function', text: t`$\psi$ has the same positive value $c$ everywhere from $x=0$ to $x=4$, and is zero outside. What is $c$?`, tex: t`\int_0^4 c^2\,dx=1`, answer: () => 1 / Math.sqrt(4), tol: .01, hint: t`The area of a rectangle: height $c^2$, width 4.`, why: t`$4c^2=1$, so $c=\tfrac12$. The probability per unit length is $c^2=\tfrac14$.` },
      { t: 'word', words: ['avg'], title: 'The average result', tex: t`\g{avg}{\langle x\rangle}=\int x\,|\psi(x)|^2\,dx`, text: 'Weigh each position by its chance, then add. The pointed brackets mean average.' },
      { t: 'ask', id: 'mean', title: t`This pattern is symmetric around $x=0$. What is $\langle x\rangle$?`, options: ['0', '1', 'It depends on how many electrons we fire'], why: 'Each spot on the right is balanced by one on the left. The average can even be a place where Dot rarely lands.' },
      { t: 'play', set: { watch: 0 }, title: 'A partial record', text: 'Between the two extremes, the interference term is turned down by a factor $V$.', tex: t`P\propto1+\g{vis}{V}\cos\g{phi}{\varphi},\qquad \g{dist}{D}^2+V^2=1`, live: m => t`${m.watch.toFixed(2)}^2+${m.vis.toFixed(2)}^2=1`, controls: ['watch'], goal: '$V=0.80$', test: m => Math.abs(m.vis - .8) < .012, solve: { watch: .6 }, win: t`$D=0.6$, since $0.6^2+0.8^2=1$. You can know quite a lot and still see clear stripes.` },
      { t: 'read', id: 'passage', title: 'Now read it like a textbook', passage: t`Coupling the particle to a which-path detector multiplies the interference term by a visibility $\g{vis}{V}\in[0,1]$. Writing $\g{dist}{D}$ for the distinguishability of the paths, one finds $$D^2+V^2\le1,$$ with equality when the detector starts in a pure state.`, ask: t`An experiment reaches $D=1$. What follows?`, options: [t`$V=0$: no stripes at all`, t`$V=1$: perfect stripes`, 'Nothing certain about the stripes'], why: t`$1+V^2\le1$ leaves room only for $V=0$. The symbol $\in[0,1]$ just means “somewhere from 0 to 1”.` },
    ],
  },
};
