const t = String.raw;
/** Every symbol a learner can tap. say = how to read it aloud. */
export default {
  N: { tex: t`N(t)`, say: 'N of t', means: 'How many atoms are left at time $t$.' },
  lambda: { tex: t`\lambda`, say: 'lambda', means: 'The decay rate: the chance per second that one atom decays.' },
  deriv: { tex: t`\frac{dN}{dt}`, say: 'd N d t', means: 'The derivative: how fast $N$ is changing right now.' },
};
