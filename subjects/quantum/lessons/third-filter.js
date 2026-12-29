const t = String.raw;

export default {
  id: 'third-filter', title: 'The third filter', hook: 'Block light completely. Then add another filter and get it back.', color: '#7cc4ff', sim: 'filters',
  demo: { on: true, mid: 45, last: 90 }, tryThis: ['With the last filter at 90°, compare the middle at 30° and 60°.', 'Turn the middle filter to 0° or 90°. It stops helping.'], lab: ['on', 'mid', 'last'],
  note: ['Measuring changes what is measured', 'A filter does not just sort light. Each photon that gets through leaves with a new direction.'],
  glyph: '<circle cx="24" cy="24" r="18"/><path d="M14 34L34 14M10 26L26 10M22 38L38 22"/>',
  play: {
    steps: [
      { t: 'idea', set: { on: false, last: 0 }, title: 'Light has a direction to its wiggle', text: 'It is called polarisation. These photons all wiggle up and down. A filter is a question with a yes or no answer: do you line up with my slats?' },
      { t: 'play', title: 'Block the light', text: 'Turn the filter. You can drag it directly.', controls: ['last'], goal: 'Let nothing through', test: m => m.through < .001, progress: m => 1 - m.through, solve: { last: 90 }, win: 'At 90° no photon passes. Sunglasses use this against glare.' },
      { t: 'guess', title: 'It is dark. Now we add another filter in the middle.', text: 'What can one more obstacle do?', options: ['It stays dark', 'Some light comes back'] },
      { t: 'play', title: 'Add the filter and turn it', text: 'The last filter stays at 90°.', controls: ['on', 'mid'], goal: 'Get as much light through as you can', test: m => m.on && m.through >= .2495, progress: m => m.through / .25, solve: { on: true, mid: 45 }, win: '25%, at 45°. An extra obstacle made it brighter.' },
      { t: 'idea', recall: true, title: 'Asking the question changes the photon', text: 'A photon that passes the 45° filter is now a 45° photon. Its old direction is gone. To the last filter it is a coin flip, so half of those get through.' },
      { t: 'ask', id: 'after', title: 'A photon passes a filter set to 30°. How does it wiggle now?', options: ['At 30°', 'The same as before', 'In no direction'], why: 'The measurement gave it a new state. It would now pass a second 30° filter every time.' },
      { t: 'ask', id: 'half', title: 'One photon, wiggling straight up, meets a 45° filter. What happens?', options: ['It passes or it doesn’t, 50:50', 'Half of the photon passes', 'It always passes'], why: 'Photons don’t split at a filter. Each one is all or nothing, and only the odds are fixed.' },
    ],
  },
  math: {
    title: 'States are vectors', hook: 'Kets, bras and the rule that connects them to experiments.', sim: 'project', demo: { state: 0, axis: 45 },
    lab: { controls: ['axis', 'state'], tryThis: ['Make the shadow vanish. What angle is between the two?', 'Find where the chance to pass is exactly 75%.'] },
    note: { tex: t`P=|\langle\theta|\psi\rangle|^2`, text: 'The Born rule: overlap of two states, squared, is the chance of finding one when you had the other.' },
    texts: [['Sakurai and Napolitano, Modern Quantum Mechanics', 'chapter 1'], ['Griffiths and Schroeter, Introduction to Quantum Mechanics', 'chapter 3']],
    steps: [
      { t: 'word', set: { state: 0, axis: 30 }, words: ['ket', 'braket'], title: 'Meet bras and kets', text: 'A photon’s polarisation has a direction, so treat it as a vector of length 1. This notation is Dirac’s, and all of quantum physics is written in it.' },
      { t: 'play', title: 'Measure the overlap', text: 'The thick bar is the shadow of the state on the filter’s direction. Its length is the amplitude to pass.', tex: t`\g{braket}{\langle\theta|\psi\rangle}=\cos\theta`, live: m => t`\cos ${m.axis}^\circ=${m.amp.toFixed(2)}`, controls: ['axis'], goal: 'A shadow half as long as the state', test: m => Math.abs(m.amp - .5) < .01, solve: { axis: 60 }, win: 'At 60° the overlap is one half.' },
      { t: 'ask', id: 'square', title: t`The amplitude $\langle\theta|\psi\rangle$ is $\tfrac12$. How likely is the photon to pass?`, options: [t`$\tfrac14$`, t`$\tfrac12$`, t`$\tfrac{1}{\sqrt2}$`], why: 'Square the amplitude, just as you squared the arrows.' },
      { t: 'build', id: 'born', title: 'Write the Born rule', text: 'The chance to pass is the squared size of the overlap between filter and state.', answer: ['P', '=', '|', t`\langle\theta|`, t`\psi\rangle`, '|^2'], extra: [t`|\psi\rangle`, '+'], why: t`A bra closes on a ket to make a number. $\langle\theta|$ meets $|\psi\rangle$ and the two bars merge into one.` },
      { t: 'idea', set: { axis: 45 }, title: 'A ket is a column of numbers', tex: t`|V\rangle=\begin{pmatrix}1\\0\end{pmatrix}\quad|H\rangle=\begin{pmatrix}0\\1\end{pmatrix}\quad\g{ket}{|\theta\rangle}=\begin{pmatrix}\cos\theta\\\sin\theta\end{pmatrix}`, text: 'Choose two directions as a basis, here vertical and horizontal, and list how much of each you have. To overlap two columns, multiply them row by row and add.' },
      { t: 'derive', id: 'three', title: 'The third filter, on paper', text: 'Vertical light meets a 45° filter, then a horizontal one.', start: t`P=|\langle H|45^\circ\rangle|^2\,|\langle45^\circ|V\rangle|^2`, lines: [
        { options: [t`=\sin^2 45^\circ\,\cos^2 45^\circ`, t`=\cos^2 90^\circ`, t`=\sin 45^\circ+\cos 45^\circ`], why: t`Read the overlaps off the columns: $\langle H|\theta\rangle=\sin\theta$ and $\langle\theta|V\rangle=\cos\theta$.` },
        { options: [t`=\tfrac12\cdot\tfrac12`, t`=\tfrac{1}{\sqrt2}\cdot\tfrac{1}{\sqrt2}`, t`=\tfrac12+\tfrac12`], why: t`Both $\sin45^\circ$ and $\cos45^\circ$ are $1/\sqrt2$, and we need their squares.` },
        { options: [t`=\tfrac14`, t`=\tfrac12`, '=1'], why: 'Two coin flips in a row.' },
      ], equal: [() => Math.sin(Math.PI / 4) ** 2 * Math.cos(Math.PI / 4) ** 2, () => Math.sin(Math.PI / 4) ** 2 * Math.cos(Math.PI / 4) ** 2, () => .5 * .5, () => .25], done: t`25%, just as you measured. Without the middle filter it is $|\langle H|V\rangle|^2=0$.` },
      { t: 'word', words: ['op', 'proj'], title: 'Filters are operators', tex: t`\hat P_\theta=\g{proj}{|\theta\rangle\langle\theta|}`, text: 'Something that turns one state into another is an operator. A filter is the simplest kind: it keeps only the part along its own direction.' },
      { t: 'ask', id: 'twice', title: t`Two identical filters in a row. What is $\hat P_\theta\hat P_\theta$?`, options: [t`$\hat P_\theta$`, t`$2\hat P_\theta$`, '$0$'], why: t`$|\theta\rangle\langle\theta|\theta\rangle\langle\theta|$, and $\langle\theta|\theta\rangle=1$. Asking the same question twice changes nothing more.` },
      { t: 'read', id: 'passage', title: 'Now read it like a textbook', passage: t`To every observable there corresponds a Hermitian operator $\g{op}{\hat A}$ with eigenstates $\hat A|a\rangle=a|a\rangle$. A measurement on the state $\g{ket}{|\psi\rangle}$ yields the eigenvalue $a$ with probability $$\g{braket}{|\langle a|\psi\rangle|^2},$$ and leaves the system in the state $|a\rangle$.`, ask: 'You measure and find $a$. You measure again at once. What do you get?', options: ['$a$, for certain', 'A fresh random result', t`$a$ with probability $|\langle a|\psi\rangle|^2$`], why: t`The state is now $|a\rangle$, and $|\langle a|a\rangle|^2=1$. An eigenstate is one the operator only multiplies by a number, the eigenvalue.` },
    ],
  },
};
