const t = String.raw;

export default {
  id: 'one-dot', title: 'One dot at a time', hook: 'Fire single particles at a wall and watch a pattern nobody aimed for.', color: '#ffc83d', sim: 'slits',
  demo: { gap: 4, stream: true }, tryThis: ['Move the slits closer and watch the stripes spread.', 'Watch the slits at 100%, then slowly stop looking.'], lab: ['fire', 'stream', 'gap', 'watch'],
  note: ['Particles travel as waves of chance', 'Each particle lands in one place. Where it is likely to land is set by a wave that went through both slits.'],
  glyph: '<path d="M12 10v28M24 6v36M36 10v28" stroke-width="5"/>',
  play: {
    steps: [
      { t: 'guess', set: { gap: 4, watch: 0, stream: false }, title: 'Dot is an electron. We fire it at a wall with two slits.', text: 'Thousands of electrons go through, one at a time. What builds up on the screen?', options: ['Two stripes, one behind each slit', 'Many stripes', 'An even smear'] },
      { t: 'play', title: 'Fire a few and see', text: 'Each electron leaves a single mark.', controls: ['fire'], goal: 'Fire 5 electrons', test: m => m.total >= 5, progress: m => m.total / 5, solve: null, win: 'Single marks, in no obvious order. So far.' },
      { t: 'play', title: 'Now fire thousands', text: 'They still go one by one. No electron ever meets another.', controls: ['stream'], goal: 'Land 1,000 electrons', test: m => m.total >= 1000, progress: m => m.total / 1000, solve: { stream: true }, win: 'Stripes. Lots of them, from particles that travelled alone.' },
      { t: 'idea', recall: true, title: 'Each electron goes through as a wave', text: 'The wave passes both slits and overlaps with itself. Where the two parts add up, electrons often land. Where they cancel, almost none do.' },
      { t: 'ask', id: 'dark', title: 'Why are there dark gaps between the stripes?', options: ['The two parts of the wave cancel there', 'Electrons bump each other away', 'The wall blocks those spots'], why: 'Only one electron flies at a time, so nothing bumps. Each one’s own wave cancels itself in the gaps.' },
      { t: 'play', show: 'gap', set: { gap: 5.5, stream: true }, title: 'Spread the stripes out', text: 'Change the distance between the slits and see what the pattern does.', controls: ['gap'], goal: 'Get the stripes 25 mm apart', test: m => m.gap <= 2.4 && m.total > 250, progress: m => 60 / m.gap / 25, solve: { gap: 2.3 }, win: 'Closer slits, wider stripes. That inverse link will come back.' },
      { t: 'ask', id: 'single', title: 'You fire just one electron. What can quantum physics tell you?', options: ['The chance of landing at each spot', 'Exactly where it will land', 'Nothing at all'], why: 'One landing is random. The odds are not, and thousands of landings reveal them.' },
    ],
  },
  math: {
    title: 'Arrows that add', hook: 'Turn the stripes into one line of maths.', sim: 'phasor', demo: { phi: 60 },
    lab: { controls: ['phi', 'size'], tryThis: ['Shorten the second arrow. Can the total still reach zero?', 'Find the two phases where the squared length is exactly 2.'] },
    note: { tex: t`P=|\psi_1+\psi_2|^2`, text: 'Add the amplitudes first, then square. That order is the whole of interference.' },
    texts: [['The Feynman Lectures on Physics, Vol. III', 'chapters 1 and 3 (free to read online)'], ['Griffiths and Schroeter, Introduction to Quantum Mechanics', 'chapter 1']],
    steps: [
      { t: 'idea', set: { phi: 60 }, title: 'Give each path an arrow', tex: t`\g{psi}{\psi}=\g{psi}{\psi_1}+\g{psi}{\psi_2}`, text: 'Each slit contributes an arrow, called an amplitude. Its length says how strong the wave is, its angle where in the wiggle it is. Two slits, two arrows, placed tip to tail. Tap any underlined symbol to look it up.' },
      { t: 'play', title: 'Make the total vanish', text: 'Turn the second arrow. Its angle is the phase.', tex: t`\g{psi}{\psi}=\psi_1+\psi_2`, live: m => t`|\psi|=${m.len.toFixed(2)}`, controls: ['phi'], goal: 'Total length zero', test: m => m.len < .03, progress: m => 1 - m.len / 2, solve: { phi: 180 }, win: 'Half a turn apart, the arrows cancel. This is a dark gap on the screen.' },
      { t: 'word', words: ['i', 'phase'], title: 'An arrow is a complex number', text: 'Write how far it reaches to the right as an ordinary number, and how far up with an $i$. Then one short symbol holds the whole arrow.' },
      { t: 'ask', id: 'euler', title: t`Which number is $e^{i\pi}$?`, text: t`$\pi$ radians is half a turn.`, options: ['$-1$', '$i$', '$0$'], why: 'Start at 1 and turn halfway round: you land on $-1$. The length stays 1, so it can’t be 0.' },
      { t: 'build', id: 'born', title: 'Write it as a formula', text: 'The chance is the squared length of the total amplitude.', answer: ['P', '=', '|', t`\psi_1`, '+', t`\psi_2`, '|^2'], also: [['P', '=', '|', t`\psi_2`, '+', t`\psi_1`, '|^2']], extra: [t`|\psi_1|^2`, t`|\psi_2|^2`], why: 'The arrows meet inside the bars. Squaring each one alone would lose the stripes.' },
      { t: 'derive', id: 'expand', title: 'Work it out', text: t`Two arrows of length 1, a phase $\varphi$ apart. Choose each next line.`, start: t`\g{P}{P}=|1+\g{phase}{e^{i\varphi}}|^2`, lines: [
        { options: [t`=(1+e^{i\varphi})(1+e^{-i\varphi})`, t`=(1+e^{i\varphi})(1+e^{i\varphi})`, t`=1+e^{2i\varphi}`], why: t`A squared length is $z\,z^*$, and the star turns $i$ into $-i$.` },
        { options: [t`=2+e^{i\varphi}+e^{-i\varphi}`, t`=1+e^{i\varphi}+e^{-i\varphi}`, t`=2+2e^{i\varphi}`], why: t`Multiply out. The last product is $e^{i\varphi}e^{-i\varphi}=1$.` },
        { options: [t`=2+2\cos\varphi`, t`=2+2i\sin\varphi`, '=2'], why: 'Mirror-image arrows add up to twice their real part.' },
      ], equal: [f => (1 + Math.cos(f)) ** 2 + Math.sin(f) ** 2, f => (1 + Math.cos(f)) ** 2 + Math.sin(f) ** 2, f => 2 + Math.cos(f) + Math.cos(-f), f => 2 + 2 * Math.cos(f)], done: 'That is the pattern on the screen: from 4 at a bright stripe to 0 in a gap.' },
      { t: 'play', set: { phi: 150 }, title: 'Hit a value on purpose', text: 'Solve it in your head, or find it by turning.', tex: t`P=2+2\cos\g{phi}{\varphi}`, live: m => t`P=2+2\cos(${m.phi}^\circ)=${m.P.toFixed(2)}`, controls: ['phi'], goal: '$P=3$', test: m => Math.abs(m.P - 3) < .05, solve: { phi: 60 }, win: t`$\cos\varphi=\tfrac12$, so $\varphi=60^\circ$, or $300^\circ$ from the other side.` },
      { t: 'solve', id: 'spacing', title: 'How far apart are the stripes?', text: t`Bright stripes come once per full turn of phase. Light with $\lambda=0.6$ µm passes slits $d=50$ µm apart and lands $L=1$ m away.`, tex: t`\Delta x=\frac{\lambda L}{d}`, unit: 'mm', answer: () => .6e-6 * 1 / 50e-6 * 1e3, tol: .01, hint: 'Put everything in metres first, then convert to millimetres.', why: t`$0.6\times10^{-6}/50\times10^{-6}=0.012$ m, which is 12 mm. Halve $d$ and the spacing doubles, as you saw.` },
      { t: 'read', id: 'passage', title: 'Now read it like a textbook', passage: t`Let $\g{psi}{\psi_1}$ and $\g{psi}{\psi_2}$ be the amplitudes for two alternatives. If the alternatives cannot be distinguished, even in principle, then $$\g{P}{P}=|\psi_1+\psi_2|^2=|\psi_1|^2+|\psi_2|^2+2\,\g{re}{\mathrm{Re}}(\g{star}{\psi_1^*}\psi_2).$$ The last term, called the interference term, may have either sign.`, ask: 'Which part makes the stripes?', options: [t`$2\,\mathrm{Re}(\psi_1^*\psi_2)$`, t`$|\psi_1|^2+|\psi_2|^2$`, t`$|\psi_1|^2$ alone`], why: 'Only the last term depends on the phase between the arrows, so only it can rise and fall across the screen.' },
    ],
  },
};
