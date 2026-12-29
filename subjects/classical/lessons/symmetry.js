import { slopeOf } from '../sims/kit.js';
const t = String.raw;
// For the check: an oscillator L = ½mv² − ½kq² on its real motion, shifted by δq = q².
const osc = (m, k, A, s) => { const w = Math.sqrt(k / m), q = x => A * Math.cos(w * x), v = x => -A * w * Math.sin(w * x); return { q: q(s), v: v(s), pK: x => m * v(x) * q(x) ** 2, pdot: -m * w * w * q(s), K: q(s) ** 2, dK: 2 * q(s) * v(s), Lag: (Q, V) => m * V * V / 2 - k * Q * Q / 2 }; };

export default {
  id: 'symmetry', title: 'What never changes', hook: 'Reshape the ground under Dot and decide which quantities last for ever.', color: '#8fd6c8', sim: 'ground',
  demo: { a: .8, b: .8 }, tryThis: ['Make the ground level everywhere. How many gauges hold still?', 'Let level ground heave. Why does nothing change?'], lab: ['a', 'b', 'shake'],
  note: ['Every symmetry protects something', 'If shifting the scene changes nothing, momentum lasts. If turning it changes nothing, spin lasts. If waiting changes nothing, energy lasts.'],
  glyph: '<circle cx="24" cy="24" r="18"/><path d="M24 6v36M8.400 15l31.200 18M39.600 15L8.400 33"/>',
  play: {
    steps: [
      { t: 'idea', set: { a: .6, b: 1, shake: false }, title: 'Dot slides without friction', text: 'You look down on a hollow. The lighter the ground, the lower it is. On the right are four gauges: motion to the east, motion to the north, spin about the centre, and energy.' },
      { t: 'guess', title: 'Most gauges swing about. What decides which ones hold still?', options: ['Where Dot starts, and how fast', 'The shape of the ground alone', 'You must work out the whole path to know'] },
      { t: 'play', title: 'Hold the eastward motion still', text: 'Reshape the ground until the first gauge draws a flat line. Each change starts Dot again.', controls: ['a', 'b'], goal: 'Eastward motion stays constant', test: m => m.east, solve: { a: 0 }, hint: 'What would the ground have to look like so that nothing ever pushes Dot east or west?', win: 'The ground is now the same all the way from west to east. Nothing pushes that way, so that motion lasts.' },
      { t: 'play', set: { a: 0, b: .9 }, title: 'Now hold the spin still', text: 'This time in a real hollow, not on level ground.', controls: ['a', 'b'], goal: 'Spin stays constant in a hollow', test: m => m.spin && m.a > 0 && m.b > 0, solve: { a: .9 }, hint: 'Which shape looks the same after you turn it?', win: 'A round hollow. It pulls Dot towards the centre and never around it.' },
      { t: 'idea', recall: true, title: 'You never looked at the path', text: 'Dot’s route is complicated, and its start was never your concern. It was enough to ask what you can do to the ground without changing it. Shift it, turn it: each symmetry keeps one quantity fixed.' },
      { t: 'play', set: { a: .4, b: .9, shake: false }, title: 'Break the last one', text: 'So far the energy has always held still. The ground can also heave, growing deeper and shallower as time passes.', controls: ['a', 'b', 'shake'], goal: 'Spin holds still while energy drifts', test: m => m.ready && m.spin && !m.energy, solve: { a: .9, shake: true }, win: 'Still round, so spin lasts. But now the ground differs from one moment to the next, and energy is no longer safe.' },
      { t: 'ask', id: 'energy', title: 'Which symmetry stands behind the conservation of energy?', options: ['The rules are the same at every moment', 'The rules are the same at every place', 'The rules are the same in every direction'], why: 'Time is what energy is tied to. Places go with momentum, and directions go with spin.' },
      { t: 'ask', id: 'trench', title: 'A straight trench runs north. What lasts for a puck sliding in it?', options: ['Energy and northward motion', 'Energy and eastward motion', 'Energy and spin'], why: 'You can shift a straight trench along its own length without changing it. Its walls push east and west, so that motion changes.' },
    ],
  },
  math: {
    title: 'Noether’s theorem', hook: 'Read conserved quantities straight off the Lagrangian.', sim: 'string', demo: { r: .7 },
    lab: { controls: ['r'], tryThis: ['Pull the string in quickly. What happens to the shape of the white area, and what to its size?', 'Find the length at which Dot turns twice as fast as at the rim.'] },
    note: { tex: t`\frac{\partial L}{\partial q}=0\;\Rightarrow\;\frac{dp}{dt}=0`, text: 'If a coordinate does not appear in the Lagrangian, its momentum lasts. Each continuous symmetry of the action gives one conserved quantity.' },
    texts: [['Goldstein, Poole and Safko, Classical Mechanics', 'the sections on conservation theorems and symmetry properties'], ['Landau and Lifshitz, Mechanics', 'the chapter on conservation laws'], ['Neuenschwander, Emmy Noether’s Wonderful Theorem', 'a whole book on this one idea, for undergraduates']],
    steps: [
      { t: 'word', set: { r: 1 }, words: ['p', 'ell', 'phi'], title: 'Every coordinate has a momentum', tex: t`\g{p}{p_j}=\frac{\partial\g{L}{L}}{\partial\g{q}{\dot q_j}}`, text: 'Differentiate the Lagrangian by a velocity and you get the momentum that belongs to it. For an angle, that is the angular momentum.' },
      { t: 'build', id: 'cyclic', title: 'Write it as a formula', text: t`The Euler–Lagrange equation says how fast $p$ changes. If $q$ does not appear in $L$, the rate of change of $p$ equals the slope of $L$ along $q$, which is zero.`, answer: [t`\frac{dp}{dt}`, '=', t`\frac{\partial L}{\partial q}`, '=', '0'], extra: [t`\frac{\partial L}{\partial\dot q}`, 'p'], why: t`Such a $q$ is called cyclic, or ignorable. Its momentum never changes.` },
      { t: 'ask', id: 'polar', title: t`A puck obeys $L=\tfrac12m(\dot r^2+r^2\dot\varphi^2)-V(r)$. Which coordinate is cyclic?`, options: [t`$\varphi$`, t`$r$`, 'Both'], why: t`Only $\dot\varphi$ appears, never $\varphi$ itself. So $p_\varphi=mr^2\dot\varphi=\ell$ is constant. In $r$ the Lagrangian is not constant, so $p_r$ changes.` },
      { t: 'play', title: 'Pull the string', text: t`The string only pulls towards the hole, so $\ell$ can’t change. What must $\dot\varphi$ do when $r$ shrinks?`, live: m => t`\frac{\g{ell}{\ell}}{m}=r^2\g{phi}{\dot\varphi}=${m.r.toFixed(2)}^2\times${m.w.toFixed(2)}=${m.l.toFixed(2)}`, controls: ['r'], goal: 'Make Dot turn four times as fast', test: m => Math.abs(m.times - 4) < .15 && Math.abs(m.r - m.set) < .01, progress: m => (m.times - 1) / 3, solve: { r: .5 }, win: 'Half the radius, four times the rate. The white area swept per second has not changed.' },
      { t: 'derive', id: 'noether', title: 'Prove it for any symmetry', text: t`Shift the motion a little by $\g{dq}{\delta q}$, and ask how $p\,\delta q$ changes along a real path.`, start: t`\frac{d}{dt}\left(\g{p}{p}\,\g{dq}{\delta q}\right)`, lines: [
        { options: [t`=\dot p\,\delta q+p\,\delta\dot q`, t`=\dot p\,\delta\dot q`, t`=p\,\delta\dot q`], why: 'The product rule.' },
        { options: [t`=\frac{\partial L}{\partial q}\,\delta q+\frac{\partial L}{\partial\dot q}\,\delta\dot q`, t`=\frac{\partial L}{\partial\dot q}\,\delta q+\frac{\partial L}{\partial q}\,\delta\dot q`, t`=\frac{\partial L}{\partial q}\,\delta q-\frac{\partial L}{\partial\dot q}\,\delta\dot q`], why: t`On a real path $\dot p=\partial L/\partial q$. The other factor is the definition of $p$.` },
        { options: [t`=\delta L`, t`=\delta q`, t`=L`], why: t`That is just the change of $L$ when $q$ and $\dot q$ both shift a little.` },
        { options: [t`=0`, t`=1`, t`=-\dot L`], why: t`A symmetry is a shift that leaves $L$ unchanged.` },
      ], equal: [
        (...x) => slopeOf(osc(...x).pK, x[3]),
        (...x) => { const o = osc(...x), [m] = x; return o.pdot * o.K + m * o.v * o.dK; },
        (...x) => { const o = osc(...x), [m, k] = x; return -k * o.q * o.K + m * o.v * o.dK; },
        (...x) => { const o = osc(...x); return slopeOf(e => o.Lag(o.q + e * o.K, o.v + e * o.dK), 0); },
        null], done: t`So $p\,\delta q$ is conserved. For a shift to the side it is momentum, for a turn it is angular momentum.` },
      { t: 'solve', id: 'skater', title: 'How fast in the end?', text: t`A puck circles at $r_1=0.6$ m with $\dot\varphi_1=2$ rad/s. The string is pulled in to $r_2=0.2$ m. What is the new rate?`, tex: t`r_1^2\,\dot\varphi_1=r_2^2\,\dot\varphi_2`, unit: 'rad/s', answer: () => 2 * (.6 / .2) ** 2, tol: .01, hint: 'The ratio of the radii is 3, and it enters squared.', why: t`$2\times3^2=18$ rad/s.` },
      { t: 'ask', id: 'work', title: 'Its energy of motion has grown ninefold. Where did that come from?', options: ['From the hand that pulled the string', 'From the angular momentum', 'From nowhere, energy need not be conserved here'], why: t`$\tfrac12mr^2\dot\varphi^2=\ell^2/2mr^2$ grows as $r$ shrinks. The string pulls inwards while the puck moves inwards, so the hand does work.` },
      { t: 'read', id: 'passage', title: 'Now read it like a textbook', passage: t`Let the Lagrangian be invariant under $q_j\to q_j+\varepsilon\,\g{dq}{\delta q_j}$ to first order in $\varepsilon$. Then $$Q=\g{sumj}{\sum_j}\g{p}{\frac{\partial L}{\partial\dot q_j}}\,\delta q_j$$ is a constant of the motion. Likewise, if $\partial L/\partial t=0$, the energy function $$h=\sum_j\dot q_j\frac{\partial L}{\partial\dot q_j}-L$$ is conserved.`, ask: t`For $L=\tfrac12m\dot x^2-V(x)$, what is $h$?`, options: [t`$\tfrac12m\dot x^2+V(x)$, the total energy`, t`$\tfrac12m\dot x^2-V(x)$`, t`$m\dot x$, the momentum`], why: t`$\dot x\cdot m\dot x-\tfrac12m\dot x^2+V=\tfrac12m\dot x^2+V$. The plus sign returns, and $h$ is the energy.` },
    ],
  },
};
