const t = String.raw;
/** Integral from 0 to R. Gauss-Legendre with three points is exact up to the fifth power. */
const gauss = (f, R) => [[-Math.sqrt(.6), 5], [0, 8], [Math.sqrt(.6), 5]].reduce((s, [x, w]) => s + w * f(R * (1 + x) / 2), 0) * R / 18;

export default {
  id: 'missing-mass', title: 'The missing mass', hook: 'Weigh the parts, then weigh the whole. The scale disagrees with itself.', color: '#8fd6c8', sim: 'balance',
  demo: { pick: 9, glued: true }, lab: ['glued', 'pick'], tryThis: ['Compare helium-4 with lithium-7. Which loses more for its size?', 'Find a nucleus that loses more than one and a half nucleons’ worth of mass.'],
  note: ['Bound things weigh less', 'When nucleons stick together, energy leaves and takes mass with it. The more mass is missing, the tighter the nucleus is held.'],
  glyph: '<path d="M24 8v32M12 40h24M8 18l32-6M8 18l-5 12h10zM40 12l-5 12h10z"/>',
  play: {
    steps: [
      { t: 'guess', set: { pick: 9, glued: false }, title: 'Each pan holds 26 protons and 30 neutrons', text: 'Protons are black, neutrons white. We now glue the right-hand set into one iron nucleus. Nothing is taken away. What will the scale do?', options: ['The nucleus is lighter', 'Nothing, the parts are the same', 'The nucleus is heavier'] },
      { t: 'play', title: 'Glue them together', text: 'The tilt is exaggerated so that you can see it. The numbers are measured.', controls: ['glued'], goal: 'Make one iron nucleus', test: m => m.glued, solve: { glued: true }, win: 'Same particles, less mass. Half a proton’s worth has gone.' },
      { t: 'idea', recall: true, title: 'The mass left as energy', text: 'Pulled together by the nuclear force, the nucleons give off energy, mostly as gamma rays. By $E=mc^2$ that energy has mass, and it left the building. An atomic mass unit (u) is about one proton. One u is worth 931 MeV.' },
      { t: 'play', title: 'Lose a whole unit', text: 'Try other nuclei. The missing mass is what it would cost to take them apart again.', controls: ['pick'], goal: 'Make more than 1 u vanish', test: m => m.missing > 1, progress: m => m.missing, solve: { pick: 12 }, win: 'Tin-120 lacks the mass of a whole nucleon. All 120 are still there.' },
      { t: 'ask', id: 'apart', title: 'How do you take an iron nucleus apart into loose nucleons?', options: ['Put in 492 MeV', 'Wait, it wants to fall apart', 'Cut it, which releases 492 MeV'], why: '492 MeV left when it formed. To undo that, you have to pay the same amount back.' },
      { t: 'play', sim: 'curve', set: { pick: 1 }, title: 'Share it out', text: 'Big nuclei lose more simply because they are big. So divide by the number of nucleons. The higher the hill, the tighter each one is held.', controls: ['pick'], goal: 'Find the top of the hill', test: m => m.best, solve: { pick: 10 }, win: 'Nickel-62, with iron-58 and iron-56 just behind. Nothing is held more tightly.' },
      { t: 'ask', sim: 'curve', id: 'fuse', title: 'Two light nuclei merge into one that is higher up the hill. What happens?', options: ['Energy comes out', 'Energy has to go in', 'Nothing, the nucleons are the same'], why: 'Climbing towards the top always sets energy free. Stars live on the steep left side.' },
      { t: 'ask', sim: 'curve', id: 'split', title: 'And a uranium nucleus that splits into two medium ones?', options: ['Energy comes out here too', 'Energy goes in, since splitting is the opposite of merging', 'It depends only on how fast it splits'], why: 'From the far right, smaller pieces are higher up. Power stations use this side. Each step up the hill pays.' },
    ],
  },
  math: {
    title: 'A formula for every mass', hook: 'Treat the nucleus as a charged drop and predict its mass.', sim: 'drop', demo: { A: 120 },
    lab: { controls: ['A'], tryThis: ['Watch pairing as you step from A = 100 to 101.', 'Which cost grows fastest towards uranium?'] },
    note: { tex: t`\begin{aligned}B={}&a_VA-a_SA^{2/3}-a_C\frac{Z(Z-1)}{A^{1/3}}\\&-a_A\frac{(A-2Z)^2}{A}+\delta\end{aligned}`, text: 'The semi-empirical mass formula: five terms from simple physics, with sizes fitted to measured masses.' },
    texts: [['Krane, Introductory Nuclear Physics', 'the chapter on nuclear properties: binding energy and the semiempirical mass formula'], ['Wong, Introductory Nuclear Physics', 'the sections on binding energies'], ['Search for', '“Atomic Mass Evaluation” and “Bethe–Weizsäcker formula”']],
    steps: [
      { t: 'idea', set: { A: 56 }, title: 'What is missing, as an equation', tex: t`\g{Bnd}{B}=\left[Z\,m_{\text H}+N\,m_n-M(\g{nuclide}{{}^A_ZX})\right]c^2`, text: t`Tables list masses of neutral atoms, electrons included. So we use hydrogen atoms, $m_{\text H}$, for the protons. Then the $Z$ electrons cancel, apart from their tiny binding.` },
      { t: 'word', words: ['nuclide', 'Bnd'], title: 'How nuclei are written', text: 'The picture shows where the binding of one nucleus comes from. You will take it apart in a moment.' },
      { t: 'solve', id: 'deuteron', title: 'Weigh the deuteron', text: t`Deuterium is one proton and one neutron. In u: $m_{\text H}=1.007825$, $m_n=1.008665$, $M=2.014102$. What is its binding energy? Use $1\ \text{u}\,c^2=931.5$ MeV.`, unit: 'MeV', answer: () => (1.007825 + 1.008665 - 2.014102) * 931.5, tol: .01, hint: 'Add the first two, subtract the third, and keep all six decimals.', why: t`$0.002388\times931.5=2.22$ MeV. A gamma ray of at least that energy can split a deuteron.` },
      { t: 'word', words: ['R', 'asym', 'pair'], title: 'A drop of nuclear liquid', text: 'All nuclei have nearly the same density. So $R$ grows as $A^{1/3}$, and each nucleon feels only its neighbours. Inside, everyone has a full set. At the surface some are missing.' },
      { t: 'build', id: 'surface', title: 'Write the first two terms', text: 'Every nucleon gains the same energy, but those on the surface, whose number grows like $R^2$, gain less.', answer: ['B', t`\approx`, 'a_VA', '-', 'a_SA^{2/3}'], extra: ['a_SA^{1/3}', '+', 'a_VA^2'], why: t`$R\propto A^{1/3}$, so $R^2\propto A^{2/3}$. If each nucleon felt all the others, the first term would grow like $A^2$. It doesn’t: the force is short-ranged.` },
      { t: 'derive', id: 'coulomb', title: 'The price of charge', text: t`Build a ball of charge $Q$ and radius $R$ shell by shell. With radius $r$ it holds $q=Qr^3/R^3$. Here $k=1/4\pi\varepsilon_0$.`, start: t`E_C=\int\frac{k\,q}{r}\,dq`, lines: [
        { options: [t`=\int_0^R\frac{k}{r}\,\frac{Qr^3}{R^3}\,\frac{3Qr^2}{R^3}\,dr`, t`=\int_0^R\frac{k}{r}\,\frac{Qr^3}{R^3}\,\frac{Qr^2}{R^3}\,dr`, t`=\int_0^R\frac{k}{r}\,\frac{Qr^2}{R^2}\,\frac{3Qr^2}{R^3}\,dr`], why: t`Insert $q$, and $dq=3Qr^2dr/R^3$ for the next shell.` },
        { options: [t`=\frac{3kQ^2}{R^6}\int_0^Rr^4\,dr`, t`=\frac{3kQ^2}{R^6}\int_0^Rr^5\,dr`, t`=\frac{3kQ^2}{R^3}\int_0^Rr^4\,dr`], why: 'Collect the constants. The powers of $r$ are $3+2-1=4$.' },
        { options: [t`=\frac35\,\frac{kQ^2}{R}`, t`=\frac13\,\frac{kQ^2}{R}`, t`=\frac{kQ^2}{R}`], why: t`The integral is $R^5/5$.` },
      ], equal: [
        // Over the charge q itself, where r = R (q/Q)^(1/3). With q = Q u³ the integrand becomes a polynomial.
        (Q, R, k) => gauss(u => k * (Q * u ** 3) / (R * u) * 3 * Q * u * u, 1),
        (Q, R, k) => gauss(r => k / r * (Q * r ** 3 / R ** 3) * (3 * Q * r * r / R ** 3), R),
        (Q, R, k) => 3 * k * Q * Q / R ** 6 * gauss(r => r ** 4, R),
        (Q, R, k) => .6 * k * Q * Q / R,
      ], done: t`With $Q=Ze$ and $R=r_0A^{1/3}$ this is the charge term. $Z^2$ becomes $Z(Z-1)$, because a proton doesn’t repel itself.` },
      { t: 'solve', id: 'ac', title: 'Predict a coefficient', text: t`Take $r_0=1.2$ fm and $ke^2=1.44$ MeV fm.`, tex: t`a_C=\frac35\,\frac{ke^2}{\g{R}{r_0}}`, unit: 'MeV', answer: () => .6 * 1.44 / 1.2, tol: .01, hint: t`$0.6\times1.44$, then divide by 1.2.`, why: t`0.72 MeV, which is also what a fit to measured masses gives. The drop picture works.` },
      { t: 'play', set: { A: 60 }, title: 'When charge takes over', text: 'The first bar is the gain, the next ones are costs, all per nucleon. For each $A$ we take the best $Z$.', live: m => t`\frac{a_SA^{2/3}}{A}=${(-m.s / m.A).toFixed(2)},\quad\frac{a_CZ(Z-1)}{A^{4/3}}=${(-m.c / m.A).toFixed(2)}`, controls: ['A'], goal: 'Make charge cost more than surface', test: m => m.c < m.s, solve: { A: 180 }, win: 'The force that binds is short-ranged, but repulsion reaches across the whole nucleus. In the end it wins.' },
      { t: 'ask', id: 'top', title: 'Why does the hill of binding have a top?', options: ['Small nuclei have too much surface, large ones too much charge', 'Iron has the strongest nuclear force', 'Large nuclei have too many neutrons to be stable'], why: t`Per nucleon the surface cost falls like $A^{-1/3}$ while the charge cost rises. In between there is a best size.` },
      { t: 'read', id: 'passage', title: 'Now read it like a textbook', passage: t`The liquid-drop model gives $$\g{Bnd}{B}=a_VA-a_SA^{2/3}-a_C\frac{Z(Z-1)}{A^{1/3}}-\g{asym}{a_A\frac{(A-2Z)^2}{A}}+\g{pair}{\delta},$$ where $\delta>0$ for even–even, $\delta<0$ for odd–odd and $\delta=0$ for odd-$A$ nuclei. The linear dependence of the first term on $A$ reflects the saturation of nuclear forces.`, ask: 'What does “saturation” mean here?', options: ['A nucleon binds only to its neighbours, however large the nucleus is', 'Every nucleon binds to every other one', 'No more nucleons can be added'], why: t`If all pairs attracted each other, $B$ would grow like $A(A-1)$, as the number of pairs does. The charge term has that form, since repulsion is long-ranged.` },
    ],
  },
};
