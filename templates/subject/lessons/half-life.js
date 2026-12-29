const t = String.raw;

// A complete small lesson. Replace it, or keep it open while you write yours.
export default {
  id: 'half-life', title: 'Half gone', hook: 'No atom knows when it will decay. A crowd of them keeps perfect time.', color: '#8fd6c8', sim: 'decay',
  demo: { rate: .5 }, lab: ['start', 'rate'],
  tryThis: ['Double the rate. What happens to the time until half are left?', 'Run it twice at the same rate. What stays the same?'],
  note: ['Random atoms, steady crowd', 'One decay can’t be predicted. The time for half of many atoms to decay can.'],
  glyph: '<circle cx="16" cy="24" r="9" fill="currentColor"/><path d="M34 15a9 9 0 010 18" stroke-dasharray="2 7"/>',
  play: {
    steps: [
      { t: 'guess', set: { rate: .5 }, title: 'Half of these atoms decay in 1.4 seconds', text: 'What happens in the next 1.4 seconds?', options: ['Half of the rest decay', 'All the rest decay', 'Nothing more happens'] },
      { t: 'play', title: 'Watch them go', text: 'Each dark dot is an atom that hasn’t decayed yet.', controls: ['start'], goal: 'Wait until a quarter are left', test: m => m.left <= .25, progress: m => (1 - m.left) / .75, solve: null, win: 'Half, then half of the half. It takes about as long each time.' },
      { t: 'idea', recall: true, title: 'Atoms don’t age', text: 'Every atom has the same chance to decay in the next second, however long it has already waited. Fewer atoms left means fewer decays.' },
      { t: 'ask', id: 'eighth', set: {}, title: 'What is left after three half-lives?', options: ['An eighth', 'Nothing', 'A third'], why: 'Halve three times: a half, a quarter, an eighth.' },
      { t: 'ask', id: 'old', set: {}, title: 'One atom has survived ten half-lives. Is it due to decay soon?', options: ['No, its chance is the same as ever', 'Yes, it is overdue', 'No, it must be a stable one'], why: 'Atoms keep no record of time. Surviving is luck, not strength.' },
    ],
  },
  math: {
    title: 'The decay law', hook: 'One short equation, and how to solve it.',
    note: { tex: t`N(t)=N_0\,e^{-\lambda t}`, text: 'Whenever something shrinks in proportion to itself, expect an exponential.' },
    texts: [['Any introductory nuclear physics textbook', 'the chapter on radioactive decay']],
    steps: [
      { t: 'bridge', set: { rate: .5 }, title: 'The atoms, in symbols', text: 'In the lab you watched a crowd of atoms shrink. Two numbers describe it: how many atoms are left, and how likely each one is to decay.', map: [['N', 'The number of dark discs that are left.'], ['lambda', 'The decay rate you set with the slider: the chance per second that one atom decays.']] },
      { t: 'word', set: { rate: .5 }, words: ['N', 'lambda', 'deriv'], title: 'Three symbols', tex: t`\g{deriv}{\frac{dN}{dt}}=-\g{lambda}{\lambda}\g{N}{N}`, text: 'Read it as a sentence: the number of atoms falls at a rate proportional to how many are left.' },
      { t: 'derive', id: 'half', title: 'Find the half-life', text: t`Set $N$ to half its starting value in $N=N_0e^{-\lambda t}$.`, start: t`e^{-\lambda t}=\tfrac12`, lines: [
        { options: [t`-\lambda t=\ln\tfrac12`, t`-\lambda t=\tfrac12`, t`\lambda t=e^{1/2}`], why: 'The natural logarithm undoes the exponential.' },
        { options: [t`t_{1/2}=\frac{\ln2}{\lambda}`, t`t_{1/2}=\lambda\ln2`, t`t_{1/2}=\frac{1}{2\lambda}`], why: t`$\ln\tfrac12=-\ln2$, and the minus signs cancel.` },
      ], done: t`$\ln2\approx0.69$, so the half-life is a bit shorter than $1/\lambda$.` },
      { t: 'play', title: 'Set the half-life', text: 'Use the formula, then check it.', live: m => t`t_{1/2}=\frac{0.693}{${m.rate.toFixed(2)}}=${m.half.toFixed(2)}\text{ s}`, controls: ['rate'], goal: 'A half-life of 2 seconds', test: m => Math.abs(m.half - 2) < .06, solve: { rate: .35 }, win: 'A slower rate, a longer half-life.' },
      { t: 'solve', id: 'carbon', title: 'What is left of the carbon-14?', text: 'Its half-life is about 5,730 years. What fraction remains after 11,460 years?', answer: () => .5 ** (11460 / 5730), tol: .01, hint: 'How many half-lives is that?', why: 'Two half-lives, so a quarter: 0.25.' },
      { t: 'read', id: 'passage', title: 'Now read it like a textbook', passage: t`The activity of a sample is $A(t)=-\g{deriv}{\frac{dN}{dt}}=\g{lambda}{\lambda}\g{N}{N(t)}$. It decays with the same constant $\lambda$ as $N$ itself.`, ask: 'What happens to the activity after one half-life?', options: ['It is halved', 'It stays the same', 'It doubles'], why: t`$A$ is $\lambda$ times $N$, and $\lambda$ never changes.` },
    ],
  },
};
